import crypto from "node:crypto";
import { prisma } from "@twiggy/database";
import {
  calculateCartPricing,
  calculateDeliveryEstimate,
  CANCELLABLE_STATUSES,
  checkAllergenSafety,
  HIGH_VALUE_THRESHOLD_INR,
  isDishAllowedForDiet,
  normalizeAllergens,
  normalizeCity,
  safeParseStringArray,
  type OrderStatus,
} from "@twiggy/shared";
import { CommerceError, getDefaultUserAddress, type AuthUser } from "./auth.js";
import { computeCartHash, viewCart } from "./cart.js";
import { emitOrderUpdate } from "./simulator.js";

export interface OrderPreviewResult {
  confirmationId: string;
  cartId: string;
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
  estimatedDelivery: string;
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
  exceedsUserBudget: boolean;
  userBudget: number;
  message: string;
}

export interface OrderDetailResult {
  id: string;
  userId: string;
  restaurantId: string;
  restaurantName: string;
  restaurantCuisine: string;
  status: OrderStatus;
  cancelReason: string | null;
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  total: number;
  deliveryAddress: Record<string, unknown>;
  estimatedMinutes: number;
  estimatedDelivery: string;
  createdAt: string;
  updatedAt: string;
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
    note: string | null;
    createdAt: string;
  }>;
}

function getConfirmationTtlSeconds(): number {
  const n = Number(process.env.CONFIRMATION_TTL_SECONDS || 300);
  return Number.isFinite(n) && n >= 10 ? n : 300;
}

export async function previewOrder(
  user: AuthUser,
  options?: { addressId?: string; acknowledgeHighValue?: boolean }
): Promise<OrderPreviewResult> {
  const cart = await viewCart(user);
  if (!cart.restaurantId || cart.items.length === 0) {
    throw new CommerceError("Your cart is empty. Add at least one dish before previewing an order.", 400, "EMPTY_CART");
  }

  const restaurant = await prisma.restaurant.findUnique({ where: { id: cart.restaurantId } });
  if (!restaurant || !restaurant.isOpen || !restaurant.deliveryAvailability) {
    throw new CommerceError(
      `Restaurant '${restaurant?.name ?? cart.restaurantId}' is currently closed and cannot accept orders.`,
      409,
      "RESTAURANT_CLOSED"
    );
  }

  // Re-validate every dish for availability, diet, and allergens
  for (const item of cart.items) {
    const dish = await prisma.dish.findUnique({ where: { id: item.dishId } });
    if (!dish || !dish.isAvailable) {
      throw new CommerceError(`Dish '${item.dishName}' is no longer available.`, 409, "DISH_UNAVAILABLE");
    }
    const dietCheck = isDishAllowedForDiet(dish, user.diet);
    if (!dietCheck.allowed) {
      throw new CommerceError(`Diet violation for '${dish.name}': ${dietCheck.reason}`, 422, "DIET_VIOLATION");
    }
    const dishAllergens = normalizeAllergens(safeParseStringArray(dish.allergens));
    const allergenCheck = checkAllergenSafety(
      { allergens: dishAllergens, allergensKnown: dish.allergensKnown, name: dish.name },
      user.allergens
    );
    if (!allergenCheck.safe) {
      throw new CommerceError(`Allergen violation for '${dish.name}': ${allergenCheck.reason}`, 422, "ALLERGEN_VIOLATION");
    }
  }

  const addr = await getDefaultUserAddress(user.id, options?.addressId);
  const useLat = normalizeCity(addr.city) === normalizeCity(restaurant.city) ? addr.lat : restaurant.lat;
  const useLng = normalizeCity(addr.city) === normalizeCity(restaurant.city) ? addr.lng : restaurant.lng;
  const maxPrep = Math.max(...cart.items.map((i) => i.prepTime));
  const est = calculateDeliveryEstimate(maxPrep, restaurant.lat, restaurant.lng, useLat, useLng);

  const ttlSeconds = getConfirmationTtlSeconds();
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
  const estimatedDelivery = new Date(Date.now() + est.etaMinutes * 60 * 1000);
  const confirmationId = `cf_${crypto.randomBytes(16).toString("hex")}`;

  const deliveryAddress = {
    label: addr.label,
    street: addr.street,
    city: addr.city,
    postalCode: addr.postalCode,
    lat: addr.lat,
    lng: addr.lng,
  };

  const itemsSnapshot = cart.items.map((i) => ({
    dishId: i.dishId,
    dishName: i.dishName,
    quantity: i.quantity,
    unitPrice: i.unitPrice,
    lineTotal: i.lineTotal,
  }));

  const snapshot = {
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    items: itemsSnapshot,
    subtotal: cart.subtotal,
    deliveryFee: cart.deliveryFee,
    taxes: cart.taxes,
    total: cart.total,
    estimatedMinutes: est.etaMinutes,
    deliveryAddress,
  };

  const requiresHighValueApproval = cart.total > HIGH_VALUE_THRESHOLD_INR;

  await prisma.orderConfirmation.create({
    data: {
      id: confirmationId,
      userId: user.id,
      cartId: cart.id,
      cartVersion: cart.version,
      cartHash: cart.cartHash,
      cartSnapshot: JSON.stringify(snapshot),
      total: cart.total,
      expiresAt,
      highValueAck: Boolean(options?.acknowledgeHighValue),
    },
  });

  const message = requiresHighValueApproval
    ? `Order total ₹${cart.total} exceeds the ₹${HIGH_VALUE_THRESHOLD_INR} safety threshold. Explicit high-value authorization is required before placing this order.`
    : `Order preview ready! Please explicitly confirm to place this order for ₹${cart.total} (ETA ~${est.etaMinutes} min). Confirmation ID expires in ${ttlSeconds}s.`;

  return {
    confirmationId,
    cartId: cart.id,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    items: itemsSnapshot,
    subtotal: cart.subtotal,
    deliveryFee: cart.deliveryFee,
    taxes: cart.taxes,
    total: cart.total,
    estimatedMinutes: est.etaMinutes,
    estimatedDelivery: estimatedDelivery.toISOString(),
    deliveryAddress: {
      label: addr.label,
      street: addr.street,
      city: addr.city,
      postalCode: addr.postalCode,
    },
    expiresAt: expiresAt.toISOString(),
    expiresInSeconds: ttlSeconds,
    requiresHighValueApproval,
    highValueThreshold: HIGH_VALUE_THRESHOLD_INR,
    exceedsUserBudget: cart.total > user.defaultBudget,
    userBudget: user.defaultBudget,
    message,
  };
}

export async function placeOrder(
  user: AuthUser,
  input: { confirmationId: string; acknowledgeHighValue?: boolean }
): Promise<OrderDetailResult> {
  if (!input.confirmationId || !input.confirmationId.trim()) {
    throw new CommerceError("A valid confirmationId from preview_order is required.", 400, "MISSING_CONFIRMATION");
  }

  const confId = input.confirmationId.trim();

  // Execute validation + confirmation consumption + order creation atomically
  const createdOrder = await prisma.$transaction(async (tx) => {
    const conf = await tx.orderConfirmation.findUnique({ where: { id: confId } });
    if (!conf) {
      throw new CommerceError("Confirmation ID not found. Call preview_order first.", 404, "CONFIRMATION_NOT_FOUND");
    }
    if (conf.userId !== user.id) {
      throw new CommerceError("Confirmation ID does not belong to the authenticated user.", 403, "CONFIRMATION_FORBIDDEN");
    }
    if (conf.consumedAt) {
      throw new CommerceError("Confirmation ID has already been used. Call preview_order to create a new confirmation.", 409, "CONFIRMATION_REUSED");
    }
    if (conf.expiresAt.getTime() < Date.now()) {
      throw new CommerceError("Confirmation ID has expired. Call preview_order again.", 410, "CONFIRMATION_EXPIRED");
    }

    const cart = await tx.cart.findUnique({
      where: { id: conf.cartId },
      include: {
        restaurant: true,
        items: { include: { dish: true } },
      },
    });

    if (!cart || cart.userId !== user.id || cart.items.length === 0 || !cart.restaurantId || !cart.restaurant) {
      throw new CommerceError("Cart is empty or no longer valid.", 409, "INVALID_CART");
    }

    // Detect any cart modification after preview_order
    const liveHash = computeCartHash(
      cart.restaurantId,
      cart.items.map((i) => ({ dishId: i.dishId, quantity: i.quantity, unitPrice: i.dish.price }))
    );
    if (cart.version !== conf.cartVersion || liveHash !== conf.cartHash) {
      throw new CommerceError(
        "Your cart was modified after the order preview. Call preview_order again to review the updated total.",
        409,
        "CART_MODIFIED"
      );
    }

    if (!cart.restaurant.isOpen || !cart.restaurant.deliveryAvailability) {
      throw new CommerceError(
        `Restaurant '${cart.restaurant.name}' is now closed and cannot accept orders.`,
        409,
        "RESTAURANT_CLOSED"
      );
    }

    // Revalidate every dish's availability, price, diet, and allergens
    let subtotal = 0;
    const orderItemsData: Array<{
      dishId: string;
      dishName: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
    }> = [];

    for (const ci of cart.items) {
      const dish = ci.dish;
      if (!dish.isAvailable) {
        throw new CommerceError(`Dish '${dish.name}' is no longer available.`, 409, "DISH_UNAVAILABLE");
      }
      const dietCheck = isDishAllowedForDiet(dish, user.diet);
      if (!dietCheck.allowed) {
        throw new CommerceError(`Diet violation for '${dish.name}': ${dietCheck.reason}`, 422, "DIET_VIOLATION");
      }
      const dishAllergens = normalizeAllergens(safeParseStringArray(dish.allergens));
      const allergenCheck = checkAllergenSafety(
        { allergens: dishAllergens, allergensKnown: dish.allergensKnown, name: dish.name },
        user.allergens
      );
      if (!allergenCheck.safe) {
        throw new CommerceError(`Allergen violation for '${dish.name}': ${allergenCheck.reason}`, 422, "ALLERGEN_VIOLATION");
      }
      const lineTotal = dish.price * ci.quantity;
      subtotal += lineTotal;
      orderItemsData.push({
        dishId: dish.id,
        dishName: dish.name,
        quantity: ci.quantity,
        unitPrice: dish.price,
        lineTotal,
      });
    }

    const pricing = calculateCartPricing(subtotal);
    if (pricing.total !== conf.total) {
      throw new CommerceError(
        `Order total changed from ₹${conf.total} to ₹${pricing.total}. Please preview your order again.`,
        409,
        "PRICE_CHANGED"
      );
    }

    // MANDATORY ₹2,000 high-value budget guardrail
    const highValueAuthorized = Boolean(input.acknowledgeHighValue) || conf.highValueAck;
    if (pricing.total > HIGH_VALUE_THRESHOLD_INR && !highValueAuthorized) {
      throw new CommerceError(
        `Order total ₹${pricing.total} exceeds the ₹${HIGH_VALUE_THRESHOLD_INR} guardrail limit. Explicit additional authorization (acknowledgeHighValue=true) is required.`,
        422,
        "HIGH_VALUE_APPROVAL_REQUIRED",
        { total: pricing.total, threshold: HIGH_VALUE_THRESHOLD_INR }
      );
    }

    // Atomic single-use claim of the confirmation ID
    const claimed = await tx.orderConfirmation.updateMany({
      where: { id: conf.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (claimed.count !== 1) {
      throw new CommerceError("Confirmation ID was already consumed concurrently.", 409, "CONFIRMATION_REUSED");
    }

    const snapshot = JSON.parse(conf.cartSnapshot || "{}") as {
      estimatedMinutes?: number;
      deliveryAddress?: Record<string, unknown>;
    };
    const estMinutes = snapshot.estimatedMinutes ?? 30;
    const orderId = `ORD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const order = await tx.order.create({
      data: {
        id: orderId,
        userId: user.id,
        restaurantId: cart.restaurantId,
        confirmationId: conf.id,
        subtotal: pricing.subtotal,
        deliveryFee: pricing.deliveryFee,
        taxes: pricing.taxes,
        total: pricing.total,
        deliveryAddress: JSON.stringify(snapshot.deliveryAddress || {}),
        status: "PLACED",
        estimatedMinutes: estMinutes,
        estimatedDelivery: new Date(Date.now() + estMinutes * 60 * 1000),
        items: {
          create: orderItemsData,
        },
        statusHistory: {
          create: {
            status: "PLACED",
            note: "Order confirmed and sent to restaurant.",
          },
        },
      },
      include: {
        restaurant: true,
        items: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });

    // Clear cart after successful order creation
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.cart.update({
      where: { id: cart.id },
      data: {
        restaurantId: null,
        subtotal: 0,
        deliveryFee: 0,
        taxes: 0,
        total: 0,
        version: { increment: 1 },
      },
    });

    // Update user preference memory (for "order my usual")
    for (const oi of orderItemsData) {
      await tx.userPreference.upsert({
        where: { userId_key: { userId: user.id, key: `dish:${oi.dishId}` } },
        create: { userId: user.id, key: `dish:${oi.dishId}`, value: oi.dishName, count: oi.quantity },
        update: { count: { increment: oi.quantity }, value: oi.dishName },
      });
    }

    return order;
  });

  const formatted = formatOrderDetail(createdOrder);
  emitOrderUpdate(formatted);
  return formatted;
}

function formatOrderDetail(order: {
  id: string;
  userId: string;
  restaurantId: string;
  status: string;
  cancelReason: string | null;
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  total: number;
  deliveryAddress: string;
  estimatedMinutes: number;
  estimatedDelivery: Date;
  createdAt: Date;
  updatedAt: Date;
  restaurant: { name: string; cuisine: string };
  items: Array<{ dishId: string; dishName: string; quantity: number; unitPrice: number; lineTotal: number }>;
  statusHistory: Array<{ status: string; note: string | null; createdAt: Date }>;
}): OrderDetailResult {
  const status = order.status as OrderStatus;
  let deliveryAddress: Record<string, unknown> = {};
  try {
    deliveryAddress = JSON.parse(order.deliveryAddress);
  } catch {
    deliveryAddress = { street: order.deliveryAddress };
  }
  return {
    id: order.id,
    userId: order.userId,
    restaurantId: order.restaurantId,
    restaurantName: order.restaurant.name,
    restaurantCuisine: order.restaurant.cuisine,
    status,
    cancelReason: order.cancelReason,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    taxes: order.taxes,
    total: order.total,
    deliveryAddress,
    estimatedMinutes: order.estimatedMinutes,
    estimatedDelivery: order.estimatedDelivery.toISOString(),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    canCancel: CANCELLABLE_STATUSES.includes(status),
    items: order.items.map((i) => ({
      dishId: i.dishId,
      dishName: i.dishName,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      lineTotal: i.lineTotal,
    })),
    statusHistory: order.statusHistory.map((h) => ({
      status: h.status,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
    })),
  };
}

export async function trackOrder(user: AuthUser, orderId: string): Promise<OrderDetailResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      restaurant: true,
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) {
    throw new CommerceError(`Order '${orderId}' not found.`, 404, "ORDER_NOT_FOUND");
  }
  if (order.userId !== user.id) {
    throw new CommerceError("You do not have permission to view this order.", 403, "ORDER_FORBIDDEN");
  }
  return formatOrderDetail(order);
}

export async function listUserOrders(user: AuthUser): Promise<OrderDetailResult[]> {
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: {
      restaurant: true,
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return orders.map(formatOrderDetail);
}

export async function cancelOrder(
  user: AuthUser,
  orderId: string,
  reason?: string
): Promise<OrderDetailResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { restaurant: true },
  });
  if (!order) {
    throw new CommerceError(`Order '${orderId}' not found.`, 404, "ORDER_NOT_FOUND");
  }
  if (order.userId !== user.id) {
    throw new CommerceError("You do not have permission to cancel this order.", 403, "ORDER_FORBIDDEN");
  }
  if (!CANCELLABLE_STATUSES.includes(order.status as OrderStatus)) {
    throw new CommerceError(
      `Order '${orderId}' cannot be cancelled in status '${order.status}'.`,
      409,
      "CANNOT_CANCEL"
    );
  }

  const cancelNote = reason?.trim() || "Cancelled by customer.";
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: "CANCELLED",
      cancelReason: cancelNote,
      statusHistory: {
        create: { status: "CANCELLED", note: cancelNote },
      },
    },
    include: {
      restaurant: true,
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });

  const formatted = formatOrderDetail(updated);
  emitOrderUpdate(formatted);
  return formatted;
}

export async function getUserUsualDishes(userId: string) {
  return prisma.userPreference.findMany({
    where: { userId, key: { startsWith: "dish:" } },
    orderBy: { count: "desc" },
    take: 5,
  });
}
