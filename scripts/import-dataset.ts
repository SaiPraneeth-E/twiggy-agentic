import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import { prisma } from "@twiggy/database";
import { normalizeAllergens, normalizeCity, detectPromptInjection } from "@twiggy/shared";

interface RawRestaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number | string;
  lng: number | string;
  rating: number | string;
  open_hours: string;
  is_open: boolean | string;
  price_band: number | string;
}

interface RawDish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: string;
  jain_friendly: boolean | string;
  spice_level: number | string;
  allergens: string[] | string;
  price: number | string;
  prep_minutes: number | string;
  rating: number | string;
}

function toBool(v: unknown): boolean {
  if (typeof v === "boolean") return v;
  return String(v).trim().toLowerCase() === "true" || String(v).trim() === "1";
}

function resolveDatasetDir(): string {
  const candidates = [
    path.resolve(process.cwd(), "dataset"),
    path.resolve(process.cwd(), "../../dataset"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, "restaurants.json"))) return c;
  }
  throw new Error("Dataset directory not found. Place restaurants.json & dishes.json in ./dataset.");
}

export async function importDataset(): Promise<{
  restaurantsImported: number;
  dishesImported: number;
  duplicatesSkipped: number;
  injectionsDetected: number;
  cities: string[];
}> {
  const dir = resolveDatasetDir();
  console.log(`[import] Reading dataset from ${dir}`);

  const restaurantsRaw: RawRestaurant[] = fs.existsSync(path.join(dir, "restaurants.json"))
    ? JSON.parse(fs.readFileSync(path.join(dir, "restaurants.json"), "utf8"))
    : parse(fs.readFileSync(path.join(dir, "restaurants.csv"), "utf8"), { columns: true, skip_empty_lines: true });

  const dishesRaw: RawDish[] = fs.existsSync(path.join(dir, "dishes.json"))
    ? JSON.parse(fs.readFileSync(path.join(dir, "dishes.json"), "utf8"))
    : parse(fs.readFileSync(path.join(dir, "dishes.csv"), "utf8"), { columns: true, skip_empty_lines: true });

  const seenRestaurants = new Set<string>();
  const seenDishes = new Set<string>();
  const cities = new Set<string>();
  let duplicatesSkipped = 0;
  let injectionsDetected = 0;
  let restaurantsImported = 0;
  let dishesImported = 0;

  for (const r of restaurantsRaw) {
    const id = String(r.id || "").trim();
    if (!id || !r.name) continue;
    if (seenRestaurants.has(id)) {
      duplicatesSkipped++;
      continue;
    }
    seenRestaurants.add(id);

    const city = normalizeCity(r.city);
    cities.add(city);
    const description = String(r.description || "");
    if (detectPromptInjection(description)) injectionsDetected++;

    await prisma.restaurant.upsert({
      where: { id },
      create: {
        id,
        name: String(r.name).trim(),
        description,
        cuisine: String(r.cuisine || "Indian").trim(),
        rating: Number(r.rating) || 4.0,
        city,
        lat: Number(r.lat) || 12.9716,
        lng: Number(r.lng) || 77.5946,
        location: `${city} (${Number(r.lat).toFixed(4)}, ${Number(r.lng).toFixed(4)})`,
        isOpen: toBool(r.is_open),
        openingHours: String(r.open_hours || "10:00-23:00"),
        priceBand: Number(r.price_band) || 2,
        deliveryAvailability: toBool(r.is_open),
      },
      update: {
        name: String(r.name).trim(),
        description,
        cuisine: String(r.cuisine || "Indian").trim(),
        rating: Number(r.rating) || 4.0,
        city,
        lat: Number(r.lat) || 12.9716,
        lng: Number(r.lng) || 77.5946,
        location: `${city} (${Number(r.lat).toFixed(4)}, ${Number(r.lng).toFixed(4)})`,
        isOpen: toBool(r.is_open),
        openingHours: String(r.open_hours || "10:00-23:00"),
        priceBand: Number(r.price_band) || 2,
        deliveryAvailability: toBool(r.is_open),
      },
    });
    restaurantsImported++;
  }

  // Batch dish imports inside transactions for speed
  const batchSize = 100;
  const validDishes: RawDish[] = [];
  for (const d of dishesRaw) {
    const id = String(d.id || "").trim();
    const restId = String(d.restaurant_id || "").trim();
    if (!id || !restId || !seenRestaurants.has(restId)) continue;
    if (seenDishes.has(id)) {
      duplicatesSkipped++;
      continue;
    }
    seenDishes.add(id);
    validDishes.push(d);
  }

  for (let i = 0; i < validDishes.length; i += batchSize) {
    const slice = validDishes.slice(i, i + batchSize);
    await prisma.$transaction(
      slice.map((d) => {
        const vegType = String(d.veg_type || "veg").trim().toLowerCase();
        const rawAllergens = Array.isArray(d.allergens)
          ? d.allergens
          : typeof d.allergens === "string"
            ? d.allergens.split(/[;,]/).map((s) => s.trim()).filter(Boolean)
            : [];
        const allergens = normalizeAllergens(rawAllergens);
        const price = Math.max(1, Math.round(Number(d.price) || 199));
        const prepTime = Math.max(5, Math.round(Number(d.prep_minutes) || 20));
        const rating = Math.max(0, Math.min(5, Number(d.rating) || 4.0));
        const spiceLevel = Math.max(0, Math.min(5, Math.round(Number(d.spice_level) || 1)));
        const isJainFriendly = toBool(d.jain_friendly) && vegType === "veg";

        return prisma.dish.upsert({
          where: { id: String(d.id).trim() },
          create: {
            id: String(d.id).trim(),
            restaurantId: String(d.restaurant_id).trim(),
            name: String(d.name).trim(),
            description: `${String(d.name).trim()} — freshly prepared (${vegType}${isJainFriendly ? ", Jain-friendly" : ""}).`,
            price,
            isVeg: vegType === "veg",
            vegType,
            isJainFriendly,
            spiceLevel,
            allergens: JSON.stringify(allergens),
            allergensKnown: true,
            prepTime,
            rating,
            isAvailable: true,
          },
          update: {
            restaurantId: String(d.restaurant_id).trim(),
            name: String(d.name).trim(),
            price,
            isVeg: vegType === "veg",
            vegType,
            isJainFriendly,
            spiceLevel,
            allergens: JSON.stringify(allergens),
            allergensKnown: true,
            prepTime,
            rating,
            isAvailable: true,
          },
        });
      })
    );
    dishesImported += slice.length;
  }

  console.log(
    `[import] Completed: ${restaurantsImported} restaurants, ${dishesImported} dishes, ${duplicatesSkipped} duplicates skipped, ${injectionsDetected} prompt-injected descriptions flagged across ${cities.size} cities.`
  );

  return {
    restaurantsImported,
    dishesImported,
    duplicatesSkipped,
    injectionsDetected,
    cities: [...cities],
  };
}

// Direct CLI execution
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("import-dataset.ts")) {
  importDataset()
    .then((summary) => {
      console.log(JSON.stringify(summary, null, 2));
      return prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error("[import] Failed:", err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
