import path from "node:path";
import dotenv from "dotenv";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { prisma } from "@twiggy/database";
import {
  addToCart,
  cancelOrder,
  clearCart,
  CommerceError,
  createEvalUserAndToken,
  getDefaultUserAddress,
  getRestaurantMenu,
  getUserFromToken,
  listRestaurantsCatalog,
  listUserOrders,
  loginUser,
  orderEvents,
  placeOrder,
  previewOrder,
  removeCartItem,
  searchRestaurants,
  signupUser,
  startOrderSimulator,
  trackOrder,
  updateCartItemQuantity,
  updateUserProfile,
  viewCart,
  type AuthUser,
} from "@twiggy/commerce";
import { handleMcpHttpRequest, MCP_TOOL_NAMES } from "@twiggy/mcp-server";
import { runGenieAgent, type AgentSessionContext } from "@twiggy/agent";
import {
  AddressInputSchema,
  CITIES,
  CUISINES,
  EvalTokenSchema,
  getCityCoords,
  LoginSchema,
  normalizeCity,
  SignupSchema,
  UpdateProfileSchema,
} from "@twiggy/shared";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

interface AuthedRequest extends Request {
  user?: AuthUser;
}

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin) || origin.endsWith(".vercel.app")) {
        return cb(null, true);
      }
      return cb(null, true);
    },
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "Mcp-Session-Id"],
    exposedHeaders: ["Mcp-Session-Id"],
  })
);
app.use(express.json({ limit: "2mb" }));

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const tokenQuery = typeof req.query.token === "string" ? req.query.token : undefined;
    const token = authHeader || (tokenQuery ? `Bearer ${tokenQuery}` : undefined);
    req.user = await getUserFromToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

async function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    if (req.headers.authorization) {
      req.user = await getUserFromToken(req.headers.authorization);
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

// ---------- Health & Metadata ----------
app.get("/api/health", async (_req, res) => {
  const [restaurants, dishes] = await Promise.all([
    prisma.restaurant.count(),
    prisma.dish.count(),
  ]);
  res.json({
    ok: true,
    service: "twiggy-genie-api",
    mcpEndpoint: "/mcp",
    mcpTools: MCP_TOOL_NAMES,
    dataset: { restaurants, dishes, cities: CITIES, cuisines: CUISINES },
    timestamp: new Date().toISOString(),
  });
});

// ---------- Mandatory Evaluation Token Endpoint ----------
app.post("/api/eval/token", async (req, res, next) => {
  try {
    const parsed = EvalTokenSchema.parse(req.body ?? {});
    const { token, user } = await createEvalUserAndToken(parsed);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
});

// ---------- Authentication ----------
app.post("/api/auth/signup", async (req, res, next) => {
  try {
    const parsed = SignupSchema.parse(req.body);
    const result = await signupUser(parsed);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const parsed = LoginSchema.parse(req.body);
    const result = await loginUser(parsed);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.post("/api/auth/logout", (_req, res) => {
  res.json({ ok: true, message: "Logged out. Discard bearer token on client." });
});

app.get("/api/auth/me", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const addresses = await prisma.address.findMany({ where: { userId: req.user!.id }, orderBy: { isDefault: "desc" } });
    res.json({ user: req.user, addresses });
  } catch (err) {
    next(err);
  }
});

// ---------- Profile & Addresses ----------
app.put("/api/profile", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const parsed = UpdateProfileSchema.parse(req.body);
    const user = await updateUserProfile(req.user!.id, parsed);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

app.get("/api/addresses", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    res.json({ addresses });
  } catch (err) {
    next(err);
  }
});

app.post("/api/addresses", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const parsed = AddressInputSchema.parse(req.body);
    const city = normalizeCity(parsed.city);
    const coords = getCityCoords(city);
    if (parsed.isDefault) {
      await prisma.address.updateMany({ where: { userId: req.user!.id }, data: { isDefault: false } });
    }
    const addr = await prisma.address.create({
      data: {
        userId: req.user!.id,
        label: parsed.label,
        street: parsed.street,
        city,
        postalCode: parsed.postalCode,
        lat: parsed.lat ?? coords.lat,
        lng: parsed.lng ?? coords.lng,
        isDefault: Boolean(parsed.isDefault),
      },
    });
    res.status(201).json({ address: addr });
  } catch (err) {
    next(err);
  }
});

// ---------- Restaurants & Menus ----------
app.get("/api/restaurants", optionalAuth, async (req: AuthedRequest, res, next) => {
  try {
    const { city, cuisine, diet, maxPrice, minRating, maxETA, spiceLevel, allergens, q, openOnly, mode } = req.query;
    if (mode === "catalog") {
      const catalog = await listRestaurantsCatalog({
        city: typeof city === "string" ? city : undefined,
        cuisine: typeof cuisine === "string" ? cuisine : undefined,
        openOnly: openOnly === "true",
        minRating: minRating ? Number(minRating) : undefined,
        query: typeof q === "string" ? q : undefined,
      });
      res.json({ restaurants: catalog, total: catalog.length });
      return;
    }

    const result = await searchRestaurants(
      {
        city: typeof city === "string" && city ? city : req.user?.city || "Bengaluru",
        cuisine: typeof cuisine === "string" && cuisine ? cuisine : undefined,
        diet: typeof diet === "string" && diet ? (diet as "veg" | "nonveg" | "jain" | "eggetarian") : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        minRating: minRating ? Number(minRating) : undefined,
        maxETA: maxETA ? Number(maxETA) : undefined,
        spiceLevel: spiceLevel ? Number(spiceLevel) : undefined,
        allergensToExclude: typeof allergens === "string" && allergens ? allergens.split(",") : undefined,
        query: typeof q === "string" && q ? q : undefined,
        openOnly: openOnly !== "false",
      },
      req.user
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.get("/api/restaurants/:id", optionalAuth, async (req: AuthedRequest, res, next) => {
  try {
    const data = await getRestaurantMenu(String(req.params.id), req.user);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

app.get("/api/restaurants/:id/menu", optionalAuth, async (req: AuthedRequest, res, next) => {
  try {
    const data = await getRestaurantMenu(String(req.params.id), req.user);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// ---------- Cart ----------
app.get("/api/cart", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    res.json({ cart: await viewCart(req.user!) });
  } catch (err) {
    next(err);
  }
});

app.post("/api/cart/items", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const { dishId, quantity, replaceIfDifferentRestaurant } = req.body ?? {};
    const cart = await addToCart(req.user!, {
      dishId: String(dishId),
      quantity: Number(quantity ?? 1),
      replaceIfDifferentRestaurant: Boolean(replaceIfDifferentRestaurant),
    });
    res.status(201).json({ cart });
  } catch (err) {
    next(err);
  }
});

app.patch("/api/cart/items/:itemId", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const cart = await updateCartItemQuantity(req.user!, String(req.params.itemId), Number(req.body?.quantity));
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

app.delete("/api/cart/items/:itemId", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const cart = await removeCartItem(req.user!, String(req.params.itemId));
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

app.delete("/api/cart", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const cart = await clearCart(req.user!);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

// ---------- Orders & SSE Live Tracking ----------
app.post("/api/orders/preview", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const preview = await previewOrder(req.user!, {
      addressId: req.body?.addressId,
      acknowledgeHighValue: Boolean(req.body?.acknowledgeHighValue),
    });
    res.json(preview);
  } catch (err) {
    next(err);
  }
});

app.post("/api/orders", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const order = await placeOrder(req.user!, {
      confirmationId: String(req.body?.confirmationId ?? ""),
      acknowledgeHighValue: Boolean(req.body?.acknowledgeHighValue),
    });
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

app.get("/api/orders", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const orders = await listUserOrders(req.user!);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

app.get("/api/orders/:id", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const order = await trackOrder(req.user!, String(req.params.id));
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

app.post("/api/orders/:id/cancel", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const order = await cancelOrder(req.user!, String(req.params.id), req.body?.reason);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

app.get("/api/orders/:id/stream", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const order = await trackOrder(req.user!, String(req.params.id));
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const send = (data: unknown) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    send({ type: "snapshot", order });

    const handler = (updated: unknown) => {
      send({ type: "update", order: updated });
    };
    const channel = `order:${order.id}`;
    orderEvents.on(channel, handler);

    const keepAlive = setInterval(() => {
      res.write(`: ping\n\n`);
    }, 15000);

    req.on("close", () => {
      clearInterval(keepAlive);
      orderEvents.off(channel, handler);
      res.end();
    });
  } catch (err) {
    next(err);
  }
});

// ---------- Genie Chat Sessions & SSE Streaming ----------
app.get("/api/chat/sessions", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const sessions = await prisma.chatSession.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: "desc" },
      take: 25,
      select: { id: true, title: true, createdAt: true, updatedAt: true },
    });
    res.json({ sessions });
  } catch (err) {
    next(err);
  }
});

app.post("/api/chat/sessions", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const session = await prisma.chatSession.create({
      data: {
        userId: req.user!.id,
        title: String(req.body?.title || "New Genie Chat").slice(0, 80),
      },
    });
    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
});

app.get("/api/chat/sessions/:id", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const session = await prisma.chatSession.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!session) throw new CommerceError("Chat session not found.", 404, "SESSION_NOT_FOUND");
    res.json({
      session: {
        id: session.id,
        title: session.title,
        context: JSON.parse(session.context || "{}"),
        messages: session.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          toolTraces: JSON.parse(m.toolTraces || "[]"),
          cards: JSON.parse(m.cards || "[]"),
          createdAt: m.createdAt.toISOString(),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

app.post("/api/chat/stream", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const user = req.user!;
    const message = String(req.body?.message || "").trim();
    if (!message) throw new CommerceError("Message cannot be empty.", 400, "EMPTY_MESSAGE");

    let session = req.body?.sessionId
      ? await prisma.chatSession.findFirst({
          where: { id: String(req.body.sessionId), userId: user.id },
          include: { messages: { orderBy: { createdAt: "asc" }, take: 12 } },
        })
      : null;

    if (!session) {
      session = await prisma.chatSession.create({
        data: {
          userId: user.id,
          title: message.slice(0, 48),
        },
        include: { messages: true },
      });
    }

    await prisma.chatMessage.create({
      data: { sessionId: session.id, role: "user", content: message },
    });

    const prevCtx = JSON.parse(session.context || "{}") as AgentSessionContext;
    const history = session.messages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const send = (type: string, payload: unknown) => {
      res.write(`data: ${JSON.stringify({ type, payload })}\n\n`);
    };

    send("session", { sessionId: session.id });

    const result = await runGenieAgent(user, message, prevCtx, history, (ev) => {
      send(ev.type, ev.payload);
    });

    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: "assistant",
        content: result.reply,
        toolTraces: JSON.stringify(result.toolTraces),
        cards: JSON.stringify(result.cards),
      },
    });

    await prisma.chatSession.update({
      where: { id: session.id },
      data: {
        context: JSON.stringify(result.context),
        ...(session.messages.length === 0 ? { title: message.slice(0, 48) } : {}),
      },
    });

    const liveCart = await viewCart(user);
    send("cart_updated", liveCart);
    send("done", {
      sessionId: session.id,
      provider: result.provider,
      latencyMs: result.latencyMs,
      awaitingConfirmation: result.awaitingConfirmation,
      awaitingHighValueApproval: result.awaitingHighValueApproval,
      placedOrderId: result.placedOrderId,
    });
    res.end();
  } catch (err) {
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ type: "error", payload: { message: err instanceof Error ? err.message : "Agent error" } })}\n\n`);
      res.end();
      return;
    }
    next(err);
  }
});

// ---------- OpenAPI Spec ----------
app.get("/api/openapi.json", (_req, res) => {
  res.json({
    openapi: "3.0.3",
    info: { title: "Twiggy Genie Commerce & MCP API", version: "1.0.0" },
    paths: {
      "/api/health": { get: { summary: "Service health and dataset stats" } },
      "/api/eval/token": { post: { summary: "Create fresh eval user and return Bearer token for REST & MCP" } },
      "/api/auth/signup": { post: { summary: "Register user account" } },
      "/api/auth/login": { post: { summary: "Sign in and obtain Bearer token" } },
      "/api/auth/me": { get: { summary: "Get authenticated user and addresses" } },
      "/api/profile": { put: { summary: "Update dietary, allergen, city, and budget preferences" } },
      "/api/restaurants": { get: { summary: "Search open restaurants and safe dishes with ETA calculation" } },
      "/api/restaurants/{id}/menu": { get: { summary: "Get restaurant details and menu" } },
      "/api/cart": { get: { summary: "View authenticated user's cart" }, delete: { summary: "Clear cart" } },
      "/api/cart/items": { post: { summary: "Add dish to cart (backend validates diet/allergens/open)" } },
      "/api/cart/items/{itemId}": { patch: { summary: "Update cart item quantity" }, delete: { summary: "Remove item" } },
      "/api/orders/preview": { post: { summary: "Generate single-use confirmationId and order snapshot" } },
      "/api/orders": { post: { summary: "Place order atomically using confirmationId" }, get: { summary: "List orders" } },
      "/api/orders/{id}": { get: { summary: "Track order status and history" } },
      "/api/orders/{id}/cancel": { post: { summary: "Cancel eligible order" } },
      "/api/orders/{id}/stream": { get: { summary: "SSE live order status stream" } },
      "/api/chat/stream": { post: { summary: "SSE streaming Genie AI agent backed by MCP tools" } },
      "/mcp": { post: { summary: "Authenticated Streamable HTTP MCP server (8 tools)" } },
    },
  });
});

// ---------- Interactive API Docs (HTML) ----------
app.get("/api/docs", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Twiggy Genie API & MCP Docs</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #fffbf5; color: #1c1917; max-width: 900px; margin: 40px auto; padding: 0 20px; }
    h1 { color: #ea580c; }
    code { background: #f5f5f4; padding: 2px 6px; border-radius: 6px; font-size: 13px; }
    .card { background: #fff; border: 1px solid #e7e5e4; border-radius: 14px; padding: 16px 20px; margin: 12px 0; }
    .badge { display: inline-block; background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; margin-right: 8px; }
  </style>
</head>
<body>
  <h1>Twiggy Genie Commerce API & MCP</h1>
  <p>OpenAPI 3.0 JSON: <a href="/api/openapi.json"><code>/api/openapi.json</code></a> · Authenticated MCP endpoint: <code>POST /mcp</code> (Streamable HTTP)</p>
  <div class="card"><span class="badge">POST</span><code>/api/eval/token</code> — Create fresh isolated test user &amp; Bearer token for REST + MCP.</div>
  <div class="card"><span class="badge">POST</span><code>/api/auth/signup</code> &amp; <code>/api/auth/login</code> — Account signup &amp; login.</div>
  <div class="card"><span class="badge">GET</span><code>/api/restaurants</code> &amp; <code>/api/restaurants/:id/menu</code> — Search with diet, allergen, price, spice &amp; ETA filters.</div>
  <div class="card"><span class="badge">CRUD</span><code>/api/cart</code>, <code>/api/cart/items</code> — Single-restaurant cart with backend safety enforcement.</div>
  <div class="card"><span class="badge">POST</span><code>/api/orders/preview</code> → <code>/api/orders</code> — Cryptographic single-use confirmationId + atomic order placement.</div>
  <div class="card"><span class="badge">SSE</span><code>/api/orders/:id/stream</code> &amp; <code>/api/chat/stream</code> — Live tracking &amp; streaming Genie agent traces.</div>
  <div class="card"><span class="badge">MCP</span><code>POST /mcp</code> — Tools: ${MCP_TOOL_NAMES.map((t) => `<code>${t}</code>`).join(" · ")}</div>
</body>
</html>`);
});

// ---------- Mandatory Remote MCP Endpoint (Streamable HTTP) ----------
app.all("/mcp", (req, res) => {
  handleMcpHttpRequest(req, res).catch((err) => {
    console.error("[api] Unhandled /mcp error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal MCP error" });
    }
  });
});

// Ensure default address lookup helper stays tree-shaken cleanly
void getDefaultUserAddress;

// ---------- Error Handler ----------
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof CommerceError) {
    res.status(err.statusCode).json({
      error: true,
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }
  if (err && typeof err === "object" && "name" in err && (err as { name: string }).name === "ZodError") {
    res.status(400).json({
      error: true,
      code: "VALIDATION_ERROR",
      message: "Invalid request payload.",
      details: err,
    });
    return;
  }
  console.error("[api] Error:", err);
  res.status(500).json({
    error: true,
    code: "INTERNAL_ERROR",
    message: err instanceof Error ? err.message : "Internal server error",
  });
});

const port = Number(process.env.API_PORT || process.env.PORT || 4000);

export function createApp() {
  return app;
}

if (process.env.NODE_ENV !== "test") {
  startOrderSimulator();
  app.listen(port, () => {
    console.log(`[twiggy-api] Commerce API listening on http://localhost:${port}`);
    console.log(`[twiggy-api] Authenticated MCP endpoint ready at http://localhost:${port}/mcp`);
  });
}
