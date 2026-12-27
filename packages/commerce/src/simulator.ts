import { EventEmitter } from "node:events";
import { prisma } from "@twiggy/database";
import { ACTIVE_ORDER_FLOW, VALID_ORDER_TRANSITIONS, type OrderStatus } from "@twiggy/shared";
import type { OrderDetailResult } from "./orders.js";

const ORDER_STATUS_NOTES: Record<OrderStatus, string> = {
  PLACED: "Order confirmed and sent to restaurant.",
  ACCEPTED: "Restaurant accepted your order and assigned a chef.",
  PREPARING: "Your food is being freshly prepared in the kitchen.",
  OUT_FOR_DELIVERY: "Delivery partner picked up your order and is on the way.",
  DELIVERED: "Order delivered! Enjoy your meal.",
  CANCELLED: "Order cancelled.",
};

export const orderEvents = new EventEmitter();
orderEvents.setMaxListeners(200);

export function emitOrderUpdate(order: OrderDetailResult) {
  orderEvents.emit(`order:${order.id}`, order);
  orderEvents.emit(`user:${order.userId}`, order);
}

let simulatorTimer: NodeJS.Timeout | null = null;

/**
 * Advances one order along the valid lifecycle state machine.
 */
export async function advanceOrderStatus(orderId: string): Promise<OrderDetailResult | null> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      restaurant: true,
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) return null;

  const current = order.status as OrderStatus;
  const idx = ACTIVE_ORDER_FLOW.indexOf(current);
  if (idx === -1 || idx >= ACTIVE_ORDER_FLOW.length - 1) return null;

  const next = ACTIVE_ORDER_FLOW[idx + 1];
  if (!VALID_ORDER_TRANSITIONS[current].includes(next)) return null;

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: next,
      statusHistory: {
        create: {
          status: next,
          note: ORDER_STATUS_NOTES[next],
        },
      },
    },
    include: {
      restaurant: true,
      items: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
    },
  });

  let deliveryAddress: Record<string, unknown> = {};
  try {
    deliveryAddress = JSON.parse(updated.deliveryAddress);
  } catch {
    deliveryAddress = { street: updated.deliveryAddress };
  }

  const formatted: OrderDetailResult = {
    id: updated.id,
    userId: updated.userId,
    restaurantId: updated.restaurantId,
    restaurantName: updated.restaurant.name,
    restaurantCuisine: updated.restaurant.cuisine,
    status: updated.status as OrderStatus,
    cancelReason: updated.cancelReason,
    subtotal: updated.subtotal,
    deliveryFee: updated.deliveryFee,
    taxes: updated.taxes,
    total: updated.total,
    deliveryAddress,
    estimatedMinutes: updated.estimatedMinutes,
    estimatedDelivery: updated.estimatedDelivery.toISOString(),
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
    canCancel: ["PLACED", "ACCEPTED", "PREPARING"].includes(updated.status),
    items: updated.items.map((i) => ({
      dishId: i.dishId,
      dishName: i.dishName,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      lineTotal: i.lineTotal,
    })),
    statusHistory: updated.statusHistory.map((h) => ({
      status: h.status,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
    })),
  };

  emitOrderUpdate(formatted);
  return formatted;
}

export async function tickOrderSimulator() {
  const activeOrders = await prisma.order.findMany({
    where: {
      status: { in: ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY"] },
    },
    select: { id: true, updatedAt: true },
    take: 25,
  });

  const now = Date.now();
  const minAgeMs = Number(process.env.SIMULATOR_STEP_MIN_AGE_MS || 6000);
  for (const o of activeOrders) {
    if (now - o.updatedAt.getTime() >= minAgeMs) {
      await advanceOrderStatus(o.id).catch((err) => {
        console.error(`[simulator] Failed advancing order ${o.id}:`, err);
      });
    }
  }
}

export function startOrderSimulator(intervalMs = Number(process.env.SIMULATOR_INTERVAL_MS || 8000)) {
  if (simulatorTimer) return;
  if (process.env.SIMULATOR_ENABLED === "false") {
    console.log("[simulator] Disabled via SIMULATOR_ENABLED=false");
    return;
  }
  simulatorTimer = setInterval(() => {
    tickOrderSimulator().catch((err) => console.error("[simulator] tick error:", err));
  }, intervalMs);
  simulatorTimer.unref?.();
  console.log(`[simulator] Started background order lifecycle simulator (${intervalMs}ms interval)`);
}

export function stopOrderSimulator() {
  if (simulatorTimer) {
    clearInterval(simulatorTimer);
    simulatorTimer = null;
  }
}
