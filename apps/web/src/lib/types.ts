export interface UserInfo {
  id: string;
  name: string;
  email: string;
  city: string;
  diet: "veg" | "nonveg" | "jain" | "eggetarian";
  allergens: string[];
  defaultBudget: number;
  isEvalUser?: boolean;
}

export interface ToolTrace {
  id: string;
  tool: string;
  label: string;
  status: "running" | "done" | "error";
  args?: Record<string, unknown>;
  summary?: string;
  durationMs?: number;
}

export interface DishItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  name: string;
  description?: string;
  price: number;
  isVeg: boolean;
  vegType: string;
  isJainFriendly: boolean;
  spiceLevel: number;
  allergens: string[];
  prepTime?: number;
  rating?: number;
  isAvailable: boolean;
  etaMinutes?: number;
}

export interface RestaurantCard {
  id: string;
  name: string;
  description: string;
  cuisine: string;
  rating: number;
  city: string;
  isOpen: boolean;
  openingHours?: string;
  distanceKm?: number;
  etaMinutes: number;
  rawDescriptionHasInjection?: boolean;
  matchingDishes: DishItem[];
}

export interface CartItem {
  id: string;
  dishId: string;
  dishName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  isVeg: boolean;
  vegType: string;
  isJainFriendly: boolean;
  spiceLevel: number;
  allergens: string[];
}

export interface CartState {
  id?: string;
  restaurantId?: string | null;
  restaurantName?: string | null;
  restaurantCuisine?: string | null;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  total: number;
  estimatedMinutes?: number | null;
  exceedsHighValueThreshold?: boolean;
  exceedsUserBudget?: boolean;
  userBudget?: number;
}

export interface OrderPreview {
  confirmationId: string;
  restaurantId: string;
  restaurantName: string;
  items: Array<{
    dishId: string;
    dishName: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  total: number;
  estimatedMinutes: number;
  deliveryAddress: {
    label: string;
    street: string;
    city: string;
    postalCode: string;
  };
  expiresAt: string;
  expiresInSeconds: number;
  requiresHighValueApproval: boolean;
  highValueThreshold: number;
  message: string;
}

export interface OrderRecord {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantCuisine: string;
  status: "PLACED" | "ACCEPTED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
  cancelReason?: string | null;
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  total: number;
  estimatedMinutes: number;
  createdAt: string;
  canCancel: boolean;
  items: Array<{
    dishId: string;
    dishName: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  statusHistory: Array<{
    status: string;
    note?: string | null;
    createdAt: string;
  }>;
}

export interface ChatCard {
  type: "restaurants" | "dishes" | "cart" | "order_preview" | "order_tracking" | "guardrail_alert";
  data: unknown;
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolTraces: ToolTrace[];
  cards: ChatCard[];
}

export interface ChatSessionSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Pune", "Chennai"] as const;
export const ALLERGENS = ["peanut", "tree_nut", "dairy", "gluten", "soy", "egg", "shellfish"] as const;
export const DIETS = ["veg", "nonveg", "jain", "eggetarian"] as const;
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

export const ORDER_STEPS = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"] as const;
