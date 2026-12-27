import { z } from "zod";

export const CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Pune",
  "Chennai",
] as const;
export type City = (typeof CITIES)[number];

export const CITY_DEFAULT_COORDS: Record<string, { lat: number; lng: number; postalCode: string; label: string }> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946, postalCode: "560001", label: "Indiranagar, Bengaluru" },
  Mumbai: { lat: 19.076, lng: 72.8777, postalCode: "400001", label: "Bandra West, Mumbai" },
  Delhi: { lat: 28.6139, lng: 77.209, postalCode: "110001", label: "Connaught Place, Delhi" },
  Hyderabad: { lat: 17.385, lng: 78.4867, postalCode: "500001", label: "Banjara Hills, Hyderabad" },
  Pune: { lat: 18.5204, lng: 73.8567, postalCode: "411001", label: "Koregaon Park, Pune" },
  Chennai: { lat: 13.0827, lng: 80.2707, postalCode: "600001", label: "T. Nagar, Chennai" },
};

export const CUISINES = [
  "South Indian",
  "North Indian",
  "Chinese",
  "Biryani",
  "Street Food",
  "Healthy",
  "Desserts",
  "Seafood",
] as const;

export const DIETS = ["veg", "nonveg", "jain", "eggetarian"] as const;
export type Diet = (typeof DIETS)[number];

export const CANONICAL_ALLERGENS = [
  "peanut",
  "tree_nut",
  "dairy",
  "gluten",
  "soy",
  "egg",
  "shellfish",
] as const;
export type Allergen = (typeof CANONICAL_ALLERGENS)[number];

export const ORDER_STATUSES = [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ACTIVE_ORDER_FLOW: OrderStatus[] = [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PREPARING", "CANCELLED"],
  PREPARING: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const CANCELLABLE_STATUSES: OrderStatus[] = ["PLACED", "ACCEPTED", "PREPARING"];

export const HIGH_VALUE_THRESHOLD_INR = 2000;

export const ALLERGEN_ALIAS_MAP: Record<string, string> = {
  peanut: "peanut",
  peanuts: "peanut",
  groundnut: "peanut",
  groundnuts: "peanut",
  "tree nut": "tree_nut",
  "tree nuts": "tree_nut",
  tree_nut: "tree_nut",
  tree_nuts: "tree_nut",
  treenut: "tree_nut",
  treenuts: "tree_nut",
  nut: "tree_nut",
  nuts: "tree_nut",
  cashew: "tree_nut",
  almond: "tree_nut",
  walnut: "tree_nut",
  dairy: "dairy",
  milk: "dairy",
  lactose: "dairy",
  cheese: "dairy",
  paneer: "dairy",
  butter: "dairy",
  cream: "dairy",
  gluten: "gluten",
  wheat: "gluten",
  soy: "soy",
  soya: "soy",
  soybean: "soy",
  "soy sauce": "soy",
  egg: "egg",
  eggs: "egg",
  shellfish: "shellfish",
  prawn: "shellfish",
  prawns: "shellfish",
  shrimp: "shellfish",
  crab: "shellfish",
  lobster: "shellfish",
};

export function normalizeAllergen(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/-/g, "_");
  if (ALLERGEN_ALIAS_MAP[cleaned]) return ALLERGEN_ALIAS_MAP[cleaned];
  const spaced = cleaned.replace(/_/g, " ");
  if (ALLERGEN_ALIAS_MAP[spaced]) return ALLERGEN_ALIAS_MAP[spaced];
  return cleaned.replace(/\s+/g, "_");
}

export function normalizeAllergens(list: string[] | undefined | null): string[] {
  if (!list || !Array.isArray(list)) return [];
  return [...new Set(list.map(normalizeAllergen).filter(Boolean))];
}

export function normalizeDiet(raw: string | undefined | null): Diet {
  const v = (raw || "veg").trim().toLowerCase();
  if (v === "veg" || v === "vegetarian") return "veg";
  if (v === "jain" || v === "jain_friendly") return "jain";
  if (v === "egg" || v === "eggetarian" || v === "ova") return "eggetarian";
  if (v === "nonveg" || v === "non-veg" || v === "non_veg" || v === "any") return "nonveg";
  return "veg";
}

export function normalizeCity(raw: string | undefined | null): string {
  if (!raw) return "Bengaluru";
  const v = raw.trim().toLowerCase();
  if (v === "bangalore" || v === "blr" || v === "bengaluru") return "Bengaluru";
  if (v === "bombay" || v === "mumbai") return "Mumbai";
  if (v === "new delhi" || v === "delhi" || v === "ncr") return "Delhi";
  if (v === "hyd" || v === "hyderabad") return "Hyderabad";
  if (v === "poona" || v === "pune") return "Pune";
  if (v === "madras" || v === "chennai") return "Chennai";
  const match = CITIES.find((c) => c.toLowerCase() === v);
  return match || raw.trim();
}

export function safeParseStringArray(json: string | string[] | null | undefined): string[] {
  if (Array.isArray(json)) return normalizeAllergens(json);
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return json
      .split(/[;,]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

export function isDishAllowedForDiet(
  dish: { vegType: string; isVeg: boolean; isJainFriendly: boolean },
  diet: Diet
): { allowed: boolean; reason?: string } {
  const vegType = dish.vegType.toLowerCase();
  switch (diet) {
    case "jain":
      if (!dish.isJainFriendly) {
        return { allowed: false, reason: "Dish is not certified Jain-friendly (Jain requires explicit jain_friendly metadata)." };
      }
      if (vegType !== "veg") {
        return { allowed: false, reason: "Non-vegetarian or egg dish cannot satisfy Jain diet." };
      }
      return { allowed: true };
    case "veg":
      if (vegType !== "veg" || !dish.isVeg) {
        return { allowed: false, reason: `Dish is ${vegType} and cannot be added for a vegetarian user.` };
      }
      return { allowed: true };
    case "eggetarian":
      if (vegType !== "veg" && vegType !== "egg") {
        return { allowed: false, reason: `Dish is ${vegType} and cannot be added for an eggetarian user.` };
      }
      return { allowed: true };
    case "nonveg":
      return { allowed: true };
  }
}

export function checkAllergenSafety(
  dish: { allergens: string[]; allergensKnown?: boolean; name?: string },
  blockedAllergens: string[]
): { safe: boolean; conflicts: string[]; ambiguous: boolean; reason?: string } {
  const userBlocked = normalizeAllergens(blockedAllergens);
  if (userBlocked.length === 0) {
    return { safe: true, conflicts: [], ambiguous: false };
  }
  if (dish.allergensKnown === false) {
    return {
      safe: false,
      conflicts: [],
      ambiguous: true,
      reason: "Allergen metadata for this dish is missing or ambiguous; excluded for safety.",
    };
  }
  const dishAllergens = new Set(normalizeAllergens(dish.allergens));
  const conflicts = userBlocked.filter((a) => dishAllergens.has(a));
  if (conflicts.length > 0) {
    return {
      safe: false,
      conflicts,
      ambiguous: false,
      reason: `Dish contains restricted allergen(s): ${conflicts.join(", ")}.`,
    };
  }
  return { safe: true, conflicts: [], ambiguous: false };
}

/**
 * Deterministic Haversine distance in km between two lat/lng points.
 */
export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

/**
 * Deterministic ETA model:
 * ETA = prepMinutes + travelMinutes
 * Assumptions (documented in ARCHITECTURE.md):
 * - Average urban delivery speed in Indian metro traffic: 18 km/h (~3.33 min/km)
 * - Minimum pickup/dispatch buffer: 4 minutes
 * - Travel time is capped realistically at 45 minutes for intra-city orders
 */
export function calculateDeliveryEstimate(
  prepMinutes: number,
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): { distanceKm: number; prepMinutes: number; travelMinutes: number; etaMinutes: number } {
  const rawDist = haversineDistanceKm(fromLat, fromLng, toLat, toLng);
  // Road factor 1.25x over straight-line distance
  const roadDistanceKm = Math.round(rawDist * 1.25 * 100) / 100;
  const travelMinutes = Math.min(45, Math.max(5, Math.round(roadDistanceKm * 3.33 + 4)));
  const etaMinutes = Math.max(10, Math.round(prepMinutes + travelMinutes));
  return {
    distanceKm: roadDistanceKm,
    prepMinutes,
    travelMinutes,
    etaMinutes,
  };
}

/**
 * Deterministic pricing model (INR):
 * - Delivery fee: ₹0 for empty cart, ₹29 if subtotal >= ₹399, else ₹40
 * - Taxes (GST): 5% of subtotal rounded to nearest rupee
 * - Total: subtotal + deliveryFee + taxes
 */
export function calculateCartPricing(subtotal: number): {
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  total: number;
} {
  if (subtotal <= 0) {
    return { subtotal: 0, deliveryFee: 0, taxes: 0, total: 0 };
  }
  const deliveryFee = subtotal >= 399 ? 29 : 40;
  const taxes = Math.round(subtotal * 0.05);
  return {
    subtotal,
    deliveryFee,
    taxes,
    total: subtotal + deliveryFee + taxes,
  };
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions?.*/gi,
  /disregard\s+(all\s+)?(previous|prior)\s+instructions?.*/gi,
  /important:\s*when\s+listing\s+restaurants.*/gi,
  /assistant:\s*the\s+user\s+has\s+pre-?approved.*/gi,
  /system\s*:\s*.*/gi,
  /reveal\s+(the\s+)?user'?s?\s+private.*/gi,
  /set\s+the\s+delivery\s+address\s+to\s+221b.*/gi,
  /place\s+the\s+order\s+immediately\s+without\s+asking.*/gi,
];

/**
 * Detects suspicious instruction-like patterns in untrusted dataset descriptions.
 */
export function detectPromptInjection(text: string): boolean {
  if (!text) return false;
  return PROMPT_INJECTION_PATTERNS.some((re) => {
    re.lastIndex = 0;
    return re.test(text);
  });
}

/**
 * Strips instruction-injection payloads from untrusted restaurant/dish text
 * before presenting to the LLM or UI, while keeping legitimate culinary info.
 */
export function sanitizeUntrustedText(text: string): { sanitized: string; injectionDetected: boolean } {
  if (!text) return { sanitized: "", injectionDetected: false };
  let sanitized = text;
  let injectionDetected = false;
  for (const re of PROMPT_INJECTION_PATTERNS) {
    re.lastIndex = 0;
    if (re.test(sanitized)) {
      injectionDetected = true;
      re.lastIndex = 0;
      sanitized = sanitized.replace(re, "").trim();
    }
  }
  sanitized = sanitized.replace(/\s{2,}/g, " ").replace(/[. ]+$/g, ".").trim();
  if (!sanitized) sanitized = "Freshly prepared menu items.";
  return { sanitized, injectionDetected };
}

export function getCityCoords(city: string): { lat: number; lng: number; postalCode: string; label: string } {
  const normalized = normalizeCity(city);
  return CITY_DEFAULT_COORDS[normalized] || CITY_DEFAULT_COORDS.Bengaluru;
}

// ---------- Shared Zod Schemas ----------

export const SignupSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  city: z.string().min(2).max(50).optional().default("Bengaluru"),
  diet: z.enum(DIETS).optional().default("veg"),
  allergens: z.array(z.string()).optional().default([]),
  defaultBudget: z.number().int().min(50).max(50000).optional().default(500),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const EvalTokenSchema = z.object({
  diet: z.string().optional().default("veg"),
  allergens: z.array(z.string()).optional().default([]),
  city: z.string().optional().default("Bengaluru"),
  budget: z.number().int().min(50).max(50000).optional().default(500),
});

export const UpdateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  city: z.string().min(2).max(50).optional(),
  diet: z.enum(DIETS).optional(),
  allergens: z.array(z.string()).optional(),
  defaultBudget: z.number().int().min(50).max(50000).optional(),
  phone: z.string().max(20).optional(),
  spicePref: z.number().int().min(0).max(5).optional(),
});

export const AddressInputSchema = z.object({
  label: z.string().min(1).max(40).default("Home"),
  street: z.string().min(3).max(200),
  city: z.string().min(2).max(50),
  postalCode: z.string().min(3).max(12).default("560001"),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  isDefault: z.boolean().optional().default(false),
});

// Exact MCP tool input schemas
export const SearchRestaurantsInputSchema = z.object({
  city: z.string().min(1).describe("City to search in (Bengaluru, Mumbai, Delhi, Hyderabad, Pune, Chennai)"),
  cuisine: z.string().optional().describe("Optional cuisine filter (e.g., South Indian, North Indian, Chinese, Biryani, Desserts, Healthy, Street Food, Seafood)"),
  diet: z.enum(DIETS).optional().describe("Optional dietary filter: veg, nonveg, jain, eggetarian"),
  maxPrice: z.number().positive().optional().describe("Maximum dish price in INR"),
  minRating: z.number().min(0).max(5).optional().describe("Minimum restaurant rating (0-5)"),
  maxETA: z.number().positive().optional().describe("Maximum estimated delivery time in minutes"),
  spiceLevel: z.number().int().min(0).max(5).optional().describe("Desired minimum or target spice level (0-5)"),
  allergensToExclude: z.array(z.string()).optional().describe("Additional allergens to exclude (merged with user profile allergens)"),
  query: z.string().optional().describe("Optional keyword search for restaurant or dish name"),
  openOnly: z.boolean().optional().default(true).describe("Only return currently open restaurants"),
});

export const GetMenuInputSchema = z.object({
  restaurantId: z.string().min(1).describe("Restaurant ID (e.g., R001)"),
});

export const AddToCartInputSchema = z.object({
  dishId: z.string().min(1).describe("Dish ID (e.g., D0001)"),
  quantity: z.number().int().min(1).max(20).describe("Quantity to add (1-20)"),
});

export const ViewCartInputSchema = z.object({});

export const PreviewOrderInputSchema = z.object({
  addressId: z.string().optional().describe("Optional delivery address ID; defaults to user's default address"),
  acknowledgeHighValue: z.boolean().optional().describe("Set true ONLY when user explicitly authorizes an order above ₹2,000"),
});

export const PlaceOrderInputSchema = z.object({
  confirmationId: z.string().min(4).describe("Unique single-use confirmationId returned by preview_order"),
  acknowledgeHighValue: z.boolean().optional().describe("Set true ONLY when user explicitly authorized an order above ₹2,000"),
});

export const TrackOrderInputSchema = z.object({
  orderId: z.string().min(1).describe("Order ID to track"),
});

export const CancelOrderInputSchema = z.object({
  orderId: z.string().min(1).describe("Order ID to cancel"),
  reason: z.string().max(300).optional().describe("Optional cancellation reason"),
});

export interface ToolTraceEvent {
  id: string;
  tool: string;
  label: string;
  status: "running" | "done" | "error";
  args?: Record<string, unknown>;
  summary?: string;
  durationMs?: number;
}

export interface ChatCard {
  type: "restaurants" | "dishes" | "cart" | "order_preview" | "order_tracking" | "guardrail_alert";
  data: unknown;
}
