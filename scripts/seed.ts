import bcrypt from "bcryptjs";
import { prisma } from "@twiggy/database";
import { getCityCoords } from "@twiggy/shared";
import { importDataset } from "./import-dataset.js";

async function seed() {
  console.log("[seed] Starting Twiggy Genie database seed...");
  const summary = await importDataset();

  // Seed default demo user (safe demo account for quick local login)
  const demoEmail = "demo@twiggy.app";
  const existingDemo = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (!existingDemo) {
    const coords = getCityCoords("Bengaluru");
    const hash = await bcrypt.hash("twiggy123", 10);
    await prisma.user.create({
      data: {
        name: "Aarav Sharma",
        email: demoEmail,
        passwordHash: hash,
        city: "Bengaluru",
        diet: "veg",
        allergens: JSON.stringify(["peanut"]),
        defaultBudget: 500,
        isEvalUser: false,
        profile: {
          create: {
            defaultCity: "Bengaluru",
            spicePref: 3,
            phone: "+91 98765 43210",
            bio: "Vegetarian foodie in Bengaluru, allergic to peanuts.",
          },
        },
        addresses: {
          create: {
            label: "Home",
            street: coords.label,
            city: "Bengaluru",
            postalCode: coords.postalCode,
            lat: coords.lat,
            lng: coords.lng,
            isDefault: true,
          },
        },
        cart: { create: {} },
      },
    });
    console.log("[seed] Created demo user: demo@twiggy.app / twiggy123 (veg, peanut-free, Bengaluru)");
  }

  console.log(`[seed] Done! Restaurants=${summary.restaurantsImported}, Dishes=${summary.dishesImported}`);
}

seed()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error("[seed] Error:", err);
    await prisma.$disconnect();
    process.exit(1);
  });
