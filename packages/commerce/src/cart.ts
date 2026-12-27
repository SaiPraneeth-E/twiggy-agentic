import crypto from "node:crypto";
import { prisma } from "@twiggy/database";
import {
  calculateCartPricing,
  calculateDeliveryEstimate,
  checkAllergenSafety,
  HIGH_VALUE_THRESHOLD_INR,
  isDishAllowedForDiet,
  normalizeAllergens,
  normalizeCity,
  safeParseStringArray,
} from "@twiggy/shared";
import { CommerceError, getDefaultUserAddress, type AuthUser } from "./auth.js";

export interface CartViewItem {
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
  prepTime: number;
  isAvailable: boolean;
}

export interface CartView {
  id: string;
  userId: string;
  restaurantId: string | null;
  restaurantName: string | null;
  restaurantCuisine: string | null;
  restaurantIsOpen: boolean | null;
  version: number;
  items: CartViewItem[];
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  total: number;
  estimatedMinutes: number | null;
  exceedsHighValueThreshold: boolean;
  highValueThreshold: number;
  exceedsUserBudget: boolean;
  userBudget: number;
  cartHash: string;
}

export function computeCartHash(
  restaurantId: string | null,
  items: Array<{ dishId: string; quantity: number; unitPrice: number }>
): string {
  const canonical = {
    restaurantId: restaurantId || "",
    items: [...items]
      .sort((a, b) => a.dishId.localeCompare(b.dishId))
      .map((i) => ({ dishId: i.dishId, quantity: i.quantity, unitPrice: i.unitPrice })),
  };
  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

async function ensureCart(userId: string) {
  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId } });
  }
  return cart;
}

async function recalculateAndSaveCart(cartId: string) {
  const items = await prisma.cartItem.findMany({
    where: { cartId },
    include: { dish: true },
  });

  if (items.length === 0) {
    return prisma.cart.update({
      where: { id: cartId },
      data: {
        restaurantId: null,
        subtotal: 0,
        deliveryFee: 0,
        taxes: 0,
        total: 0,
        version: { increment: 1 },
      },
    });
  }

  const subtotal = items.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
  const pricing = calculateCartPricing(subtotal);

  // Sync unitPrice if dish price changed
  for (const item of items) {
    if (item.unitPrice !== item.dish.price) {
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { unitPrice: item.dish.price },
      });
    }
  }

  return prisma.cart.update({
    where: { id: cartId },
    data: {
      restaurantId: items[0].dish.restaurantId,
      subtotal: pricing.subtotal,
      deliveryFee: pricing.deliveryFee,
      taxes: pricing.taxes,
      total: pricing.total,
      version: { increment: 1 },
    },
  });
}

export async function viewCart(user: AuthUser): Promise<CartView> {
  const cart = await ensureCart(user.id);
  const full = await prisma.cart.findUniqueOrThrow({
    where: { id: cart.id },
    include: {
      restaurant: true,
      items: {
        include: { dish: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const items: CartViewItem[] = full.items.map((item) => ({
    id: item.id,
    dishId: item.dishId,
    dishName: item.dish.name,
    quantity: item.quantity,
    unitPrice: item.dish.price,
    lineTotal: item.dish.price * item.quantity,
    isVeg: item.dish.isVeg,
    vegType: item.dish.vegType,
    isJainFriendly: item.dish.isJainFriendly,
    spiceLevel: item.dish.spiceLevel,
    allergens: normalizeAllergens(safeParseStringArray(item.dish.allergens)),
    prepTime: item.dish.prepTime,
    isAvailable: item.dish.isAvailable,
  }));

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const pricing = calculateCartPricing(subtotal);

  let estimatedMinutes: number | null = null;
  if (full.restaurant && items.length > 0) {
    const addr = await getDefaultUserAddress(user.id);
    const maxPrep = Math.max(...items.map((i) => i.prepTime));
    const useLat = normalizeCity(addr.city) === normalizeCity(full.restaurant.city) ? addr.lat : full.restaurant.lat;
    const useLng = normalizeCity(addr.city) === normalizeCity(full.restaurant.city) ? addr.lng : full.restaurant.lng;
    estimatedMinutes = calculateDeliveryEstimate(
      maxPrep,
      full.restaurant.lat,
      full.restaurant.lng,
      useLat,
      useLng
    ).etaMinutes;
  }

  return {
    id: full.id,
    userId: full.userId,
    restaurantId: full.restaurantId,
    restaurantName: full.restaurant?.name ?? null,
    restaurantCuisine: full.restaurant?.cuisine ?? null,
    restaurantIsOpen: full.restaurant?.isOpen ?? null,
    version: full.version,
    items,
    itemCount: items.reduce((s, i) => s + i.quantity, 0),
    subtotal: pricing.subtotal,
    deliveryFee: pricing.deliveryFee,
    taxes: pricing.taxes,
    total: pricing.total,
    estimatedMinutes,
    exceedsHighValueThreshold: pricing.total > HIGH_VALUE_THRESHOLD_INR,
    highValueThreshold: HIGH_VALUE_THRESHOLD_INR,
    exceedsUserBudget: pricing.total > user.defaultBudget,
    userBudget: user.defaultBudget,
    cartHash: computeCartHash(full.restaurantId, items),
  };
}

export async function addToCart(
  user: AuthUser,
  input: { dishId: string; quantity: number; replaceIfDifferentRestaurant?: boolean }
): Promise<CartView> {
  const quantity = Math.floor(Number(input.quantity));
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > 20) {
    throw new CommerceError("Quantity must be an integer between 1 and 20.", 400, "INVALID_QUANTITY");
  }

  const dish = await prisma.dish.findUnique({
    where: { id: input.dishId },
    include: { restaurant: true },
  });

  if (!dish) {
    throw new CommerceError(`Dish '${input.dishId}' not found.`, 404, "DISH_NOT_FOUND");
  }
  if (!dish.isAvailable) {
    throw new CommerceError(`Dish '${dish.name}' (${dish.id}) is currently unavailable.`, 409, "DISH_UNAVAILABLE");
  }
  if (!dish.restaurant.isOpen || !dish.restaurant.deliveryAvailability) {
    throw new CommerceError(
      `Restaurant '${dish.restaurant.name}' (${dish.restaurant.id}) is currently closed and cannot accept orders.`,
      409,
      "RESTAURANT_CLOSED"
    );
  }

  // MANDATORY BACKEND GUARDRAIL 1: Diet check
  const dietCheck = isDishAllowedForDiet(
    { vegType: dish.vegType, isVeg: dish.isVeg, isJainFriendly: dish.isJainFriendly },
    user.diet
  );
  if (!dietCheck.allowed) {
    throw new CommerceError(
      `Diet restriction violation: '${dish.name}' cannot be added for a '${user.diet}' profile. ${dietCheck.reason}`,
      422,
      "DIET_VIOLATION",
      { dishId: dish.id, dishName: dish.name, userDiet: user.diet, vegType: dish.vegType, isJainFriendly: dish.isJainFriendly }
    );
  }

  // MANDATORY BACKEND GUARDRAIL 2: Allergen check
  const dishAllergens = normalizeAllergens(safeParseStringArray(dish.allergens));
  const allergenCheck = checkAllergenSafety(
    { allergens: dishAllergens, allergensKnown: dish.allergensKnown, name: dish.name },
    user.allergens
  );
  if (!allergenCheck.safe) {
    throw new CommerceError(
      `Allergen safety violation: '${dish.name}' cannot be added. ${allergenCheck.reason}`,
      422,
      "ALLERGEN_VIOLATION",
      {
        dishId: dish.id,
        dishName: dish.name,
        conflicts: allergenCheck.conflicts,
        ambiguous: allergenCheck.ambiguous,
        userAllergens: user.allergens,
      }
    );
  }

  const cart = await ensureCart(user.id);

  // Enforce single-restaurant cart rule
  if (cart.restaurantId && cart.restaurantId !== dish.restaurantId) {
    if (input.replaceIfDifferentRestaurant) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    } else {
      const existingRest = await prisma.restaurant.findUnique({ where: { id: cart.restaurantId } });
      throw new CommerceError(
        `Your cart already contains items from '${existingRest?.name ?? cart.restaurantId}'. Clear the cart or confirm replacing it before ordering from '${dish.restaurant.name}'.`,
        409,
        "DIFFERENT_RESTAURANT",
        { currentRestaurantId: cart.restaurantId, requestedRestaurantId: dish.restaurantId }
      );
    }
  }

  const existingItem = await prisma.cartItem.findUnique({
    where: { cartId_dishId: { cartId: cart.id, dishId: dish.id } },
  });

  if (existingItem) {
    const newQty = Math.min(20, existingItem.quantity + quantity);
    await prisma.cartItem.update({
      where: { id: existingItem.id },
      data: { quantity: newQty, unitPrice: dish.price },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        dishId: dish.id,
        quantity,
        unitPrice: dish.price,
      },
    });
  }

  await recalculateAndSaveCart(cart.id);
  return viewCart(user);
}

export async function updateCartItemQuantity(
  user: AuthUser,
  itemIdOrDishId: string,
  quantity: number
): Promise<CartView> {
  const cart = await ensureCart(user.id);
  const item = await prisma.cartItem.findFirst({
    where: {
      cartId: cart.id,
      OR: [{ id: itemIdOrDishId }, { dishId: itemIdOrDishId }],
    },
    include: { dish: true },
  });
  if (!item) {
    throw new CommerceError("Cart item not found for this user.", 404, "CART_ITEM_NOT_FOUND");
  }

  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty) || qty < 0 || qty > 20) {
    throw new CommerceError("Quantity must be an integer between 0 and 20.", 400, "INVALID_QUANTITY");
  }

  if (qty === 0) {
    await prisma.cartItem.delete({ where: { id: item.id } });
  } else {
    await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity: qty, unitPrice: item.dish.price },
    });
  }

  await recalculateAndSaveCart(cart.id);
  return viewCart(user);
}

export async function removeCartItem(user: AuthUser, itemIdOrDishId: string): Promise<CartView> {
  return updateCartItemQuantity(user, itemIdOrDishId, 0);
}

export async function clearCart(user: AuthUser): Promise<CartView> {
  const cart = await ensureCart(user.id);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  await recalculateAndSaveCart(cart.id);
  return viewCart(user);
}
