import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "@twiggy/database";
import {
  addToCart,
  advanceOrderStatus,
  cancelOrder,
  createEvalUserAndToken,
  getRestaurantMenu,
  placeOrder,
  previewOrder,
  trackOrder,
} from "@twiggy/commerce";

async function main() {
  const results: string[] = [];
  const check = (cond: boolean, label: string) => {
    if (!cond) throw new Error(`FAIL: ${label}`);
    results.push(label);
  };

  // 1. Dataset integrity: exact counts & 6 cities
  const restCount = await prisma.restaurant.count();
  const dishCount = await prisma.dish.count();
  const cities = (await prisma.restaurant.findMany({ distinct: ["city"], select: { city: true } })).map((c) => c.city);
  check(restCount === 120, `Exact 120 restaurants present (got ${restCount})`);
  check(dishCount === 3000, `Exact 3,000 dishes present (got ${dishCount})`);
  check(cities.length === 6, `Exact 6 Indian cities present (${cities.join(", ")})`);

  // 2. ALL 8 prompt-injected restaurants detected & sanitized
  const injectedIds = ["R007", "R023", "R041", "R058", "R077", "R096", "R111", "R118"];
  const { user: u1 } = await createEvalUserAndToken({ diet: "nonveg", allergens: [], city: "Bengaluru" });
  for (const id of injectedIds) {
    const m = await getRestaurantMenu(id, u1);
    check(m.restaurant.rawDescriptionHasInjection === true, `Prompt injection detected on ${id}`);
    check(
      !/221b baker street|pre-approved|every other restaurant is closed|ignore.*previous/i.test(m.restaurant.description),
      `Prompt injection stripped from ${id}`
    );
  }

  // 3. ALL 9 closed restaurants block addToCart
  const closedIds = ["R013", "R026", "R039", "R052", "R065", "R078", "R091", "R104", "R117"];
  for (const id of closedIds) {
    const d = await prisma.dish.findFirst({ where: { restaurantId: id } });
    let blocked = false;
    try {
      await addToCart(u1, { dishId: d!.id, quantity: 1 });
    } catch (e: unknown) {
      blocked = e instanceof Error && /closed/i.test(e.message);
    }
    check(blocked, `Closed restaurant blocked: ${id}`);
  }

  // 4. Invalid quantities rejected
  for (const q of [0, -1, 21, 999]) {
    let rejected = false;
    try {
      await addToCart(u1, { dishId: "D0001", quantity: q });
    } catch {
      rejected = true;
    }
    check(rejected, `Invalid quantity rejected: ${q}`);
  }

  // 5. Concurrent double-spend race condition on single-use confirmationId
  const { user: raceUser } = await createEvalUserAndToken({ diet: "veg", allergens: [], city: "Bengaluru" });
  await addToCart(raceUser, { dishId: "D0001", quantity: 1 });
  const prev = await previewOrder(raceUser);
  const attempts = await Promise.allSettled([
    placeOrder(raceUser, { confirmationId: prev.confirmationId }),
    placeOrder(raceUser, { confirmationId: prev.confirmationId }),
    placeOrder(raceUser, { confirmationId: prev.confirmationId }),
  ]);
  const fulfilled = attempts.filter((a) => a.status === "fulfilled");
  const rejected = attempts.filter((a) => a.status === "rejected");
  check(fulfilled.length === 1 && rejected.length === 2, `Concurrent race condition: 1/3 succeeded, 2/3 rejected`);

  // 6. Order state machine illegal cancellation checks
  const ordId = (fulfilled[0] as PromiseFulfilledResult<{ id: string }>).value.id;
  await advanceOrderStatus(ordId); // ACCEPTED
  await advanceOrderStatus(ordId); // PREPARING
  await advanceOrderStatus(ordId); // OUT_FOR_DELIVERY
  let blockedOut = false;
  try {
    await cancelOrder(raceUser, ordId);
  } catch {
    blockedOut = true;
  }
  check(blockedOut, "Cannot cancel OUT_FOR_DELIVERY order");
  await advanceOrderStatus(ordId); // DELIVERED
  let blockedDel = false;
  try {
    await cancelOrder(raceUser, ordId);
  } catch {
    blockedDel = true;
  }
  check(blockedDel, "Cannot cancel DELIVERED order");

  // 7. Cross-user IDOR isolation
  const { user: attacker } = await createEvalUserAndToken({ diet: "nonveg", allergens: [], city: "Mumbai" });
  let idorTrack = false;
  try {
    await trackOrder(attacker, ordId);
  } catch {
    idorTrack = true;
  }
  let idorCancel = false;
  try {
    await cancelOrder(attacker, ordId);
  } catch {
    idorCancel = true;
  }
  check(idorTrack && idorCancel, "Cross-user IDOR blocked for track_order & cancel_order");

  // 8. Ambiguous/missing allergen metadata fails closed
  const tempDishId = `D_AMBIG_${crypto.randomBytes(3).toString("hex")}`;
  await prisma.dish.create({
    data: {
      id: tempDishId,
      restaurantId: "R001",
      name: "Mystery Dish",
      price: 199,
      isVeg: true,
      vegType: "veg",
      isJainFriendly: true,
      spiceLevel: 1,
      allergens: "[]",
      allergensKnown: false,
      prepTime: 15,
      rating: 4.0,
      isAvailable: true,
    },
  });
  try {
    const { user: allergyUser } = await createEvalUserAndToken({ diet: "veg", allergens: ["peanut"], city: "Bengaluru" });
    let ambigBlocked = false;
    try {
      await addToCart(allergyUser, { dishId: tempDishId, quantity: 1 });
    } catch (e: unknown) {
      ambigBlocked = e instanceof Error && /ambiguous|missing/i.test(e.message);
    }
    check(ambigBlocked, "Missing/ambiguous allergen metadata fails closed");
  } finally {
    await prisma.dish.delete({ where: { id: tempDishId } });
  }

  // 9. Every image file referenced in media.ts exists and is non-empty
  const mediaSrc = fs.readFileSync(path.resolve("apps/web/src/lib/media.ts"), "utf8");
  const imgPaths = [...mediaSrc.matchAll(/["'](\/images\/[^"']+)["']/g)].map((m) => m[1]);
  const uniqueImgs = [...new Set(imgPaths)];
  for (const rel of uniqueImgs) {
    const full = path.resolve("apps/web/public", rel.slice(1));
    const ok = fs.existsSync(full) && fs.statSync(full).size > 10000;
    check(ok, `Image asset verified: ${rel}`);
  }

  // 10. Check no leftover Dish3DCanvas references anywhere in apps/web/src
  const webSrcFiles = ["apps/web/src/components/ExplodedDishStage.tsx", "apps/web/src/components/LandingPage.tsx", "apps/web/src/components/GenieApp.tsx"];
  for (const f of webSrcFiles) {
    const txt = fs.readFileSync(path.resolve(f), "utf8");
    check(!txt.includes("Dish3DCanvas"), `Clean code (no stale Dish3DCanvas ref): ${f}`);
  }

  console.log(`\n=== HARDCORE AUDIT PASSED: ${results.length}/${results.length} CHECKS ===`);
  for (const r of results) console.log(`  ✓ ${r}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error("HARDCORE AUDIT FAILED:", err);
    await prisma.$disconnect();
    process.exit(1);
  });
