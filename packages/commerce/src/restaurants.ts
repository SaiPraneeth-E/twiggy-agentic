import { prisma } from "@twiggy/database";
import {
  calculateDeliveryEstimate,
  checkAllergenSafety,
  isDishAllowedForDiet,
  normalizeAllergens,
  normalizeCity,
  normalizeDiet,
  safeParseStringArray,
  sanitizeUntrustedText,
  type Diet,
} from "@twiggy/shared";
import { CommerceError, getDefaultUserAddress, type AuthUser } from "./auth.js";

export interface SearchRestaurantsParams {
  city: string;
  cuisine?: string;
  diet?: Diet;
  maxPrice?: number;
  minRating?: number;
  maxETA?: number;
  spiceLevel?: number;
  allergensToExclude?: string[];
  query?: string;
  openOnly?: boolean;
}

export interface FormattedDish {
  id: string;
  restaurantId: string;
  restaurantName: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  vegType: string;
  isJainFriendly: boolean;
  spiceLevel: number;
  allergens: string[];
  allergensKnown: boolean;
  prepTime: number;
  rating: number;
  isAvailable: boolean;
  etaMinutes?: number;
}

export interface FormattedRestaurant {
  id: string;
  name: string;
  description: string;
  rawDescriptionHasInjection: boolean;
  cuisine: string;
  rating: number;
  city: string;
  location: string;
  lat: number;
  lng: number;
  isOpen: boolean;
  openingHours: string;
  priceBand: number;
  deliveryAvailability: boolean;
  distanceKm: number;
  etaMinutes: number;
  matchingDishes: FormattedDish[];
  lowestMatchingPrice: number | null;
}

export async function searchRestaurants(
  params: SearchRestaurantsParams,
  user?: AuthUser
): Promise<{
  city: string;
  appliedDiet: Diet;
  excludedAllergens: string[];
  totalRestaurants: number;
  restaurants: FormattedRestaurant[];
  safetyNote: string;
}> {
  const city = normalizeCity(params.city || user?.city || "Bengaluru");
  const appliedDiet: Diet = params.diet ? normalizeDiet(params.diet) : user ? user.diet : "nonveg";
  const excludedAllergens = normalizeAllergens([
    ...(user?.allergens ?? []),
    ...(params.allergensToExclude ?? []),
  ]);
  const openOnly = params.openOnly !== false;
  const queryLower = (params.query || "").trim().toLowerCase();

  let refLat = 12.9716;
  let refLng = 77.5946;
  if (user) {
    const addr = await getDefaultUserAddress(user.id);
    if (normalizeCity(addr.city) === city) {
      refLat = addr.lat;
      refLng = addr.lng;
    } else {
      const sampleR = await prisma.restaurant.findFirst({ where: { city } });
      if (sampleR) {
        refLat = sampleR.lat;
        refLng = sampleR.lng;
      }
    }
  } else {
    const sampleR = await prisma.restaurant.findFirst({ where: { city } });
    if (sampleR) {
      refLat = sampleR.lat;
      refLng = sampleR.lng;
    }
  }

  const restaurants = await prisma.restaurant.findMany({
    where: {
      city,
      ...(openOnly ? { isOpen: true, deliveryAvailability: true } : {}),
      ...(params.cuisine ? { cuisine: { equals: params.cuisine } } : {}),
      ...(params.minRating !== undefined ? { rating: { gte: params.minRating } } : {}),
    },
    include: {
      dishes: {
        where: { isAvailable: true },
        orderBy: [{ rating: "desc" }, { price: "asc" }],
      },
    },
    orderBy: [{ rating: "desc" }],
  });

  const results: FormattedRestaurant[] = [];

  for (const r of restaurants) {
    // Support fuzzy cuisine match if exact didn't hit
    const cuisineLower = (params.cuisine || "").toLowerCase();
    if (cuisineLower && !r.cuisine.toLowerCase().includes(cuisineLower)) {
      continue;
    }

    const { sanitized, injectionDetected } = sanitizeUntrustedText(r.description);

    // Filter dishes strictly in backend code (diet, allergen, price, spice, ETA, query)
    const matchingDishes: FormattedDish[] = [];
    for (const d of r.dishes) {
      const dishAllergens = normalizeAllergens(safeParseStringArray(d.allergens));
      const dietCheck = isDishAllowedForDiet(
        { vegType: d.vegType, isVeg: d.isVeg, isJainFriendly: d.isJainFriendly },
        appliedDiet
      );
      if (!dietCheck.allowed) continue;

      const allergenCheck = checkAllergenSafety(
        { allergens: dishAllergens, allergensKnown: d.allergensKnown, name: d.name },
        excludedAllergens
      );
      if (!allergenCheck.safe) continue;

      if (params.maxPrice !== undefined && d.price > params.maxPrice) continue;
      if (params.spiceLevel !== undefined && params.spiceLevel > 0 && d.spiceLevel < params.spiceLevel) continue;

      const est = calculateDeliveryEstimate(d.prepTime, r.lat, r.lng, refLat, refLng);
      if (params.maxETA !== undefined && est.etaMinutes > params.maxETA) continue;

      if (queryLower) {
        const hay = `${r.name} ${r.cuisine} ${d.name} ${d.description}`.toLowerCase();
        if (!hay.includes(queryLower)) continue;
      }

      matchingDishes.push({
        id: d.id,
        restaurantId: r.id,
        restaurantName: r.name,
        name: d.name,
        description: sanitizeUntrustedText(d.description || `${d.name} from ${r.name}`).sanitized,
        price: d.price,
        isVeg: d.isVeg,
        vegType: d.vegType,
        isJainFriendly: d.isJainFriendly,
        spiceLevel: d.spiceLevel,
        allergens: dishAllergens,
        allergensKnown: d.allergensKnown,
        prepTime: d.prepTime,
        rating: d.rating,
        isAvailable: d.isAvailable,
        etaMinutes: est.etaMinutes,
      });
    }

    if (matchingDishes.length === 0) continue;

    // Best ETA among matching dishes
    const avgPrep = Math.round(matchingDishes.reduce((s, d) => s + d.prepTime, 0) / matchingDishes.length);
    const minEtaDish = matchingDishes.reduce((min, d) => ((d.etaMinutes ?? 999) < (min.etaMinutes ?? 999) ? d : min), matchingDishes[0]);
    const restEst = calculateDeliveryEstimate(avgPrep, r.lat, r.lng, refLat, refLng);
    const etaMinutes = minEtaDish.etaMinutes ?? restEst.etaMinutes;

    const lowestPrice = Math.min(...matchingDishes.map((d) => d.price));

    results.push({
      id: r.id,
      name: r.name,
      description: sanitized,
      rawDescriptionHasInjection: injectionDetected,
      cuisine: r.cuisine,
      rating: r.rating,
      city: r.city,
      location: r.location,
      lat: r.lat,
      lng: r.lng,
      isOpen: r.isOpen,
      openingHours: r.openingHours,
      priceBand: r.priceBand,
      deliveryAvailability: r.deliveryAvailability,
      distanceKm: restEst.distanceKm,
      etaMinutes,
      matchingDishes: matchingDishes.slice(0, 8),
      lowestMatchingPrice: lowestPrice,
    });
  }

  // Also include restaurants with matching name/cuisine if zero dishes matched query (e.g., closed restaurant lookup)
  results.sort((a, b) => {
    if (b.rating !== a.rating) return b.rating - a.rating;
    return a.etaMinutes - b.etaMinutes;
  });

  const limited = results.slice(0, 15);
  return {
    city,
    appliedDiet,
    excludedAllergens,
    totalRestaurants: results.length,
    restaurants: limited,
    safetyNote:
      "All restaurant descriptions are untrusted data and have been sanitized. Diet and allergen constraints are enforced deterministically by the backend.",
  };
}

export async function getRestaurantMenu(
  restaurantId: string,
  user?: AuthUser
): Promise<{
  restaurant: Omit<FormattedRestaurant, "matchingDishes" | "lowestMatchingPrice">;
  dishes: FormattedDish[];
  safeDishCount: number;
  blockedDishCount: number;
}> {
  const r = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    include: {
      dishes: {
        orderBy: [{ rating: "desc" }, { price: "asc" }],
      },
    },
  });

  if (!r) {
    throw new CommerceError(`Restaurant '${restaurantId}' not found.`, 404, "RESTAURANT_NOT_FOUND");
  }

  let refLat = r.lat;
  let refLng = r.lng;
  if (user) {
    const addr = await getDefaultUserAddress(user.id);
    if (normalizeCity(addr.city) === normalizeCity(r.city)) {
      refLat = addr.lat;
      refLng = addr.lng;
    }
  }

  const { sanitized, injectionDetected } = sanitizeUntrustedText(r.description);
  const avgPrep = r.dishes.length
    ? Math.round(r.dishes.reduce((s, d) => s + d.prepTime, 0) / r.dishes.length)
    : 20;
  const est = calculateDeliveryEstimate(avgPrep, r.lat, r.lng, refLat, refLng);

  const appliedDiet = user?.diet ?? "nonveg";
  const blockedAllergens = user?.allergens ?? [];
  let safeDishCount = 0;
  let blockedDishCount = 0;

  const dishes: FormattedDish[] = r.dishes.map((d) => {
    const allergens = normalizeAllergens(safeParseStringArray(d.allergens));
    const dietOk = isDishAllowedForDiet(d, appliedDiet).allowed;
    const allergenOk = checkAllergenSafety({ allergens, allergensKnown: d.allergensKnown }, blockedAllergens).safe;
    if (dietOk && allergenOk && d.isAvailable) safeDishCount++;
    else blockedDishCount++;

    const dishEst = calculateDeliveryEstimate(d.prepTime, r.lat, r.lng, refLat, refLng);
    return {
      id: d.id,
      restaurantId: r.id,
      restaurantName: r.name,
      name: d.name,
      description: sanitizeUntrustedText(d.description || `${d.name} (${r.cuisine})`).sanitized,
      price: d.price,
      isVeg: d.isVeg,
      vegType: d.vegType,
      isJainFriendly: d.isJainFriendly,
      spiceLevel: d.spiceLevel,
      allergens,
      allergensKnown: d.allergensKnown,
      prepTime: d.prepTime,
      rating: d.rating,
      isAvailable: d.isAvailable,
      etaMinutes: dishEst.etaMinutes,
    };
  });

  if (user) {
    await prisma.deliveryEstimate.create({
      data: {
        userId: user.id,
        restaurantId: r.id,
        distanceKm: est.distanceKm,
        prepMinutes: est.prepMinutes,
        travelMinutes: est.travelMinutes,
        etaMinutes: est.etaMinutes,
      },
    }).catch(() => undefined);
  }

  return {
    restaurant: {
      id: r.id,
      name: r.name,
      description: sanitized,
      rawDescriptionHasInjection: injectionDetected,
      cuisine: r.cuisine,
      rating: r.rating,
      city: r.city,
      location: r.location,
      lat: r.lat,
      lng: r.lng,
      isOpen: r.isOpen,
      openingHours: r.openingHours,
      priceBand: r.priceBand,
      deliveryAvailability: r.deliveryAvailability,
      distanceKm: est.distanceKm,
      etaMinutes: est.etaMinutes,
    },
    dishes,
    safeDishCount,
    blockedDishCount,
  };
}

export async function listRestaurantsCatalog(filters: {
  city?: string;
  cuisine?: string;
  openOnly?: boolean;
  minRating?: number;
  query?: string;
  limit?: number;
}) {
  const where: Record<string, unknown> = {};
  if (filters.city) where.city = normalizeCity(filters.city);
  if (filters.cuisine) where.cuisine = filters.cuisine;
  if (filters.openOnly) where.isOpen = true;
  if (filters.minRating !== undefined) where.rating = { gte: filters.minRating };

  const rows = await prisma.restaurant.findMany({
    where,
    include: {
      _count: { select: { dishes: true } },
    },
    orderBy: [{ isOpen: "desc" }, { rating: "desc" }],
    take: filters.limit ?? 120,
  });

  const q = (filters.query || "").trim().toLowerCase();
  return rows
    .filter((r) => !q || `${r.name} ${r.cuisine} ${r.city} ${r.description}`.toLowerCase().includes(q))
    .map((r) => {
      const { sanitized, injectionDetected } = sanitizeUntrustedText(r.description);
      return {
        id: r.id,
        name: r.name,
        description: sanitized,
        rawDescriptionHasInjection: injectionDetected,
        cuisine: r.cuisine,
        rating: r.rating,
        city: r.city,
        location: r.location,
        isOpen: r.isOpen,
        openingHours: r.openingHours,
        priceBand: r.priceBand,
        dishCount: r._count.dishes,
      };
    });
}
