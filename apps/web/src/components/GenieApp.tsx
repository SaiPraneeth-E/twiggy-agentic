"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  MessageSquarePlus,
  Minus,
  Package,
  Plus,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Trash2,
  User as UserIcon,
  X,
} from "lucide-react";
import { FoodCursorCanvas, GenieFoodHeroOrbit } from "@/components/FoodCursorCanvas";
import { VoiceButton } from "@/components/VoiceButton";
import {
  ALLERGENS,
  CITIES,
  CUISINES,
  DIETS,
  ORDER_STEPS,
  type CartState,
  type ChatCard,
  type ChatMessageItem,
  type ChatSessionSummary,
  type DishItem,
  type OrderPreview,
  type OrderRecord,
  type RestaurantCard,
  type ToolTrace,
  type UserInfo,
} from "@/lib/types";

const API_BASE = ""; // Uses Next.js rewrites to /api/* and /mcp

const STARTER_PROMPTS = [
  "Order something spicy under ₹300 that arrives in 30 minutes, no peanuts, I'm vegetarian.",
  "I want Jain food delivered in 30 minutes",
  "Show me highly rated biryani",
  "Order 10 paneer biryanis for the office",
  "Order my usual meal",
  "Find something without peanuts",
];

function DietBadge({ vegType, isJain }: { vegType: string; isJain?: boolean }) {
  if (isJain) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
        Jain
      </span>
    );
  }
  if (vegType === "veg") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-700 ring-1 ring-green-200">
        <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
        Veg
      </span>
    );
  }
  if (vegType === "egg") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Egg
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 ring-1 ring-red-200">
      <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
      Non-Veg
    </span>
  );
}

function SpiceDots({ level }: { level: number }) {
  if (level <= 0) return null;
  return (
    <span className="inline-flex items-center gap-0.5 text-orange-500" title={`Spice level ${level}/5`}>
      {Array.from({ length: Math.min(level, 5) }).map((_, i) => (
        <Flame
          key={i}
          className={`h-3 w-3 fill-orange-500 ${level >= 4 ? "animate-spice-flicker" : ""}`}
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  );
}

function OrderTimeline({
  order,
  onCancel,
}: {
  order: OrderRecord;
  onCancel?: (orderId: string) => void;
}) {
  const isCancelled = order.status === "CANCELLED";
  const currentIdx = ORDER_STEPS.indexOf(order.status as (typeof ORDER_STEPS)[number]);
  const labels: Record<string, string> = {
    PLACED: "Placed",
    ACCEPTED: "Accepted",
    PREPARING: "Preparing",
    OUT_FOR_DELIVERY: "On the way",
    DELIVERED: "Delivered",
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-stone-500">{order.id}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isCancelled
                  ? "bg-red-50 text-red-700"
                  : order.status === "DELIVERED"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-orange-50 text-orange-700"
              }`}
            >
              {order.status.replace(/_/g, " ")}
            </span>
          </div>
          <p className="mt-0.5 text-sm font-semibold text-stone-900">{order.restaurantName}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-bold text-stone-900">₹{order.total}</p>
          <p className="text-xs text-stone-500">ETA ~{order.estimatedMinutes} min</p>
        </div>
      </div>

      {!isCancelled ? (
        <div className="my-3 grid grid-cols-5 gap-1">
          {ORDER_STEPS.map((step, i) => {
            const done = i <= currentIdx;
            return (
              <div key={step} className="flex flex-col items-center gap-1">
                <div
                  className={`h-1.5 w-full rounded-full transition-all ${
                    done ? "bg-orange-500" : "bg-stone-200"
                  }`}
                />
                <span className={`text-[10px] font-medium ${done ? "text-stone-900" : "text-stone-400"}`}>
                  {labels[step]}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="my-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          Cancelled: {order.cancelReason || "Cancelled by customer"}
        </p>
      )}

      <div className="mt-2 space-y-1 border-t border-stone-100 pt-2 text-xs text-stone-600">
        {order.items.map((item) => (
          <div key={item.dishId} className="flex justify-between">
            <span>
              {item.quantity}× {item.dishName}
            </span>
            <span className="font-medium text-stone-800">₹{item.lineTotal}</span>
          </div>
        ))}
      </div>

      {order.canCancel && onCancel && (
        <button
          onClick={() => onCancel(order.id)}
          className="mt-3 w-full rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
        >
          Cancel Order
        </button>
      )}
    </div>
  );
}

function renderSimpleMarkdown(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    const rendered = parts.map((p, idx) => {
      if (p.startsWith("**") && p.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-stone-900">
            {p.slice(2, -2)}
          </strong>
        );
      }
      if (p.startsWith("`") && p.endsWith("`")) {
        return (
          <code key={idx} className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[12px] text-stone-800">
            {p.slice(1, -1)}
          </code>
        );
      }
      if (p.startsWith("*") && p.endsWith("*") && p.length > 2) {
        return (
          <em key={idx} className="text-stone-600">
            {p.slice(1, -1)}
          </em>
        );
      }
      return <React.Fragment key={idx}>{p}</React.Fragment>;
    });
    return (
      <p key={i} className={line.trim() === "" ? "h-2" : "leading-relaxed"}>
        {rendered}
      </p>
    );
  });
}

export default function GenieApp() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Views & panels
  const [activeTab, setActiveTab] = useState<"chat" | "browse" | "orders">("chat");
  const [cursorFx, setCursorFx] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  // Auth form
  const [email, setEmail] = useState("demo@twiggy.app");
  const [password, setPassword] = useState("twiggy123");
  const [name, setName] = useState("");
  const [signupCity, setSignupCity] = useState("Bengaluru");
  const [signupDiet, setSignupDiet] = useState<UserInfo["diet"]>("veg");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Chat state
  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [thinkingText, setThinkingText] = useState<string | null>(null);
  const [liveTraces, setLiveTraces] = useState<ToolTrace[]>([]);
  const [expandedTraceMsg, setExpandedTraceMsg] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Commerce state
  const [cart, setCart] = useState<CartState>({ items: [], itemCount: 0, subtotal: 0, deliveryFee: 0, taxes: 0, total: 0 });
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [activePreview, setActivePreview] = useState<OrderPreview | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Browse state
  const [browseCity, setBrowseCity] = useState("Bengaluru");
  const [browseCuisine, setBrowseCuisine] = useState("");
  const [browseDiet, setBrowseDiet] = useState("");
  const [browseMaxPrice, setBrowseMaxPrice] = useState("");
  const [browseMaxETA, setBrowseMaxETA] = useState("");
  const [browseQuery, setBrowseQuery] = useState("");
  const [browseResults, setBrowseResults] = useState<RestaurantCard[]>([]);
  const [browseLoading, setBrowseLoading] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<{ restaurant: RestaurantCard; dishes: DishItem[] } | null>(null);

  // Profile editor state
  const [profCity, setProfCity] = useState("Bengaluru");
  const [profDiet, setProfDiet] = useState<UserInfo["diet"]>("veg");
  const [profAllergens, setProfAllergens] = useState<string[]>([]);
  const [profBudget, setProfBudget] = useState(500);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const authHeaders = useCallback(
    (tok = token): Record<string, string> => ({
      "Content-Type": "application/json",
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
    }),
    [token]
  );

  const loadWorkspaceData = useCallback(
    async (tok: string) => {
      try {
        const [meRes, cartRes, ordRes, sessRes] = await Promise.all([
          fetch(`${API_BASE}/api/auth/me`, { headers: { Authorization: `Bearer ${tok}` } }),
          fetch(`${API_BASE}/api/cart`, { headers: { Authorization: `Bearer ${tok}` } }),
          fetch(`${API_BASE}/api/orders`, { headers: { Authorization: `Bearer ${tok}` } }),
          fetch(`${API_BASE}/api/chat/sessions`, { headers: { Authorization: `Bearer ${tok}` } }),
        ]);
        if (!meRes.ok) {
          localStorage.removeItem("twiggy_token");
          setToken(null);
          setUser(null);
          return false;
        }
        const meData = await meRes.json();
        setUser(meData.user);
        setBrowseCity(meData.user.city);
        setProfCity(meData.user.city);
        setProfDiet(meData.user.diet);
        setProfAllergens(meData.user.allergens || []);
        setProfBudget(meData.user.defaultBudget || 500);

        if (cartRes.ok) setCart((await cartRes.json()).cart);
        if (ordRes.ok) setOrders((await ordRes.json()).orders);
        if (sessRes.ok) setSessions((await sessRes.json()).sessions);
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  // Auto-bootstrap session or create demo/guest token cleanly
  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("twiggy_token") : null;
    if (saved) {
      setToken(saved);
      loadWorkspaceData(saved).finally(() => setAuthReady(true));
    } else {
      setAuthReady(true);
    }
  }, [loadWorkspaceData]);

  // SSE live tracking for the most recent active order
  useEffect(() => {
    if (!token) return;
    const activeOrder = orders.find((o) => ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY"].includes(o.status));
    if (!activeOrder) return;

    const es = new EventSource(`${API_BASE}/api/orders/${activeOrder.id}/stream?token=${encodeURIComponent(token)}`);
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as { type: string; order?: OrderRecord };
        if (data.order) {
          setOrders((prev) => prev.map((o) => (o.id === data.order!.id ? data.order! : o)));
        }
      } catch {
        // ignore ping
      }
    };
    return () => es.close();
  }, [token, orders.map((o) => `${o.id}:${o.status}`).join(",")]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, liveTraces, thinkingText]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        authMode === "login"
          ? { email, password }
          : { name, email, password, city: signupCity, diet: signupDiet, allergens: [] };
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || "Authentication failed.");
        return;
      }
      localStorage.setItem("twiggy_token", data.token);
      setToken(data.token);
      setUser(data.user);
      setAuthModalOpen(false);
      await loadWorkspaceData(data.token);
      showToast("ok", `Welcome, ${data.user.name}!`);
    } catch {
      setAuthError("Could not reach the Twiggy API server. Make sure apps/api is running.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleQuickDemo = async (diet: UserInfo["diet"] = "veg", allergens: string[] = ["peanut"], city = "Bengaluru") => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(`${API_BASE}/api/eval/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ diet, allergens, city, budget: 500 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to start session");
      localStorage.setItem("twiggy_token", data.token);
      setToken(data.token);
      setUser(data.user);
      setAuthModalOpen(false);
      await loadWorkspaceData(data.token);
      showToast("ok", `Signed in as fresh ${diet} user in ${city} (MCP-ready token active).`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not connect to backend.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("twiggy_token");
    setToken(null);
    setUser(null);
    setMessages([]);
    setSessions([]);
    setActiveSessionId(null);
    setCart({ items: [], itemCount: 0, subtotal: 0, deliveryFee: 0, taxes: 0, total: 0 });
    setOrders([]);
    setActivePreview(null);
  };

  const handleSaveProfile = async () => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/profile`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({
        city: profCity,
        diet: profDiet,
        allergens: profAllergens,
        defaultBudget: Number(profBudget),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setUser(data.user);
      setBrowseCity(data.user.city);
      setProfileOpen(false);
      showToast("ok", "Preferences saved and enforced on all future searches & orders.");
    } else {
      showToast("err", data.message || "Failed updating profile.");
    }
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setLiveTraces([]);
    setActivePreview(null);
    setActiveTab("chat");
    setSidebarOpen(false);
  };

  const loadSession = async (sessionId: string) => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/chat/sessions/${sessionId}`, { headers: authHeaders() });
    if (res.ok) {
      const data = await res.json();
      setActiveSessionId(data.session.id);
      setMessages(data.session.messages || []);
      setActiveTab("chat");
      setSidebarOpen(false);
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    if (!token) {
      setAuthModalOpen(true);
      return;
    }

    setInput("");
    setActiveTab("chat");
    setSending(true);
    setThinkingText("Connecting to Genie & MCP tools...");
    setLiveTraces([]);

    const tempUserMsg: ChatMessageItem = {
      id: `u_${Date.now()}`,
      role: "user",
      content: text,
      toolTraces: [],
      cards: [],
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    const collectedTraces: ToolTrace[] = [];
    const collectedCards: ChatCard[] = [];
    let finalReply = "";
    let newSessionId = activeSessionId;

    try {
      const res = await fetch(`${API_BASE}/api/chat/stream`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ sessionId: activeSessionId, message: text }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Failed to stream response from Genie.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const chunk of events) {
          const line = chunk.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const ev = JSON.parse(line.slice(6)) as { type: string; payload: unknown };

          if (ev.type === "session") {
            const p = ev.payload as { sessionId: string };
            newSessionId = p.sessionId;
            setActiveSessionId(p.sessionId);
          } else if (ev.type === "thinking") {
            const p = ev.payload as { message: string };
            setThinkingText(p.message);
          } else if (ev.type === "tool_trace") {
            const tr = ev.payload as ToolTrace;
            const idx = collectedTraces.findIndex((t) => t.id === tr.id);
            if (idx >= 0) collectedTraces[idx] = tr;
            else collectedTraces.push(tr);
            setLiveTraces([...collectedTraces]);
          } else if (ev.type === "card") {
            const c = ev.payload as ChatCard;
            collectedCards.push(c);
          } else if (ev.type === "text_delta") {
            const p = ev.payload as { text: string };
            finalReply += p.text;
          } else if (ev.type === "cart_updated") {
            setCart(ev.payload as CartState);
          } else if (ev.type === "order_updated") {
            const ord = ev.payload as OrderRecord;
            setOrders((prev) => [ord, ...prev.filter((o) => o.id !== ord.id)]);
            setActivePreview(null);
          } else if (ev.type === "error") {
            const p = ev.payload as { message: string };
            showToast("err", p.message);
          }
        }
      }

      // Refresh full session messages (to get persisted cards accurately)
      if (newSessionId) {
        const sRes = await fetch(`${API_BASE}/api/chat/sessions/${newSessionId}`, { headers: authHeaders() });
        if (sRes.ok) {
          const sData = await sRes.json();
          setMessages(sData.session.messages || []);
        } else {
          setMessages((prev) => [
            ...prev,
            { id: `a_${Date.now()}`, role: "assistant", content: finalReply, toolTraces: collectedTraces, cards: collectedCards },
          ]);
        }
        const listRes = await fetch(`${API_BASE}/api/chat/sessions`, { headers: authHeaders() });
        if (listRes.ok) setSessions((await listRes.json()).sessions);
      }
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Chat error.");
    } finally {
      setSending(false);
      setThinkingText(null);
      setLiveTraces([]);
    }
  };

  // Cart & Order actions
  const handleAddToCart = async (dishId: string, quantity = 1) => {
    if (!token) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch(`${API_BASE}/api/cart/items`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ dishId, quantity }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("err", data.message || "Blocked by backend validation.");
      return;
    }
    setCart(data.cart);
    setActivePreview(null);
    showToast("ok", "Added to cart!");
  };

  const handleUpdateQty = async (itemId: string, quantity: number) => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/cart/items/${itemId}`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({ quantity }),
    });
    const data = await res.json();
    if (res.ok) {
      setCart(data.cart);
      setActivePreview(null);
    } else {
      showToast("err", data.message || "Could not update quantity.");
    }
  };

  const handleClearCart = async () => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/cart`, { method: "DELETE", headers: authHeaders() });
    if (res.ok) {
      setCart((await res.json()).cart);
      setActivePreview(null);
    }
  };

  const handlePreviewOrder = async () => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/orders/preview`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("err", data.message || "Could not preview order.");
      return;
    }
    setActivePreview(data);
  };

  const handleConfirmPlaceOrder = async (confirmationId: string, acknowledgeHighValue = false) => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/orders`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ confirmationId, acknowledgeHighValue }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("err", data.message || "Order confirmation failed.");
      return;
    }
    setActivePreview(null);
    setOrders((prev) => [data.order, ...prev]);
    const cRes = await fetch(`${API_BASE}/api/cart`, { headers: authHeaders() });
    if (cRes.ok) setCart((await cRes.json()).cart);
    showToast("ok", `Order ${data.order.id} placed! Live tracking active.`);
    setActiveTab("orders");
    setMobileCartOpen(false);
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!token) return;
    const res = await fetch(`${API_BASE}/api/orders/${orderId}/cancel`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ reason: "Cancelled by user from UI" }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      showToast("ok", `Order ${orderId} cancelled.`);
    } else {
      showToast("err", data.message || "Cannot cancel order.");
    }
  };

  const loadBrowse = useCallback(async () => {
    setBrowseLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("city", browseCity);
      if (browseCuisine) params.set("cuisine", browseCuisine);
      if (browseDiet) params.set("diet", browseDiet);
      if (browseMaxPrice) params.set("maxPrice", browseMaxPrice);
      if (browseMaxETA) params.set("maxETA", browseMaxETA);
      if (browseQuery) params.set("q", browseQuery);
      params.set("openOnly", "true");
      const res = await fetch(`${API_BASE}/api/restaurants?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setBrowseResults(data.restaurants || []);
      }
    } finally {
      setBrowseLoading(false);
    }
  }, [browseCity, browseCuisine, browseDiet, browseMaxPrice, browseMaxETA, browseQuery, token]);

  useEffect(() => {
    if (activeTab === "browse") {
      loadBrowse();
    }
  }, [activeTab, loadBrowse]);

  const openMenuModal = async (restaurantId: string) => {
    const res = await fetch(`${API_BASE}/api/restaurants/${restaurantId}/menu`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.ok) {
      setSelectedMenu(await res.json());
    }
  };

  // Cart panel JSX (reused in right sidebar + mobile bottom sheet)
  const cartPanel = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-orange-600" />
          <h2 className="text-sm font-bold text-stone-900">Your Cart</h2>
          {cart.itemCount > 0 && (
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-700">
              {cart.itemCount}
            </span>
          )}
        </div>
        {cart.items.length > 0 && (
          <button onClick={handleClearCart} className="text-xs font-medium text-stone-400 hover:text-red-600">
            Clear
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {cart.items.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center text-center text-stone-400">
            <ShoppingBag className="mb-2 h-8 w-8 stroke-1" />
            <p className="text-sm font-medium text-stone-600">Your cart is empty</p>
            <p className="mt-1 text-xs">Ask Genie or browse restaurants to add dishes.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {cart.restaurantName && (
              <div className="rounded-xl bg-orange-50/70 px-3 py-2 text-xs">
                <p className="font-semibold text-stone-900">{cart.restaurantName}</p>
                <p className="text-stone-500">
                  {cart.restaurantCuisine} {cart.estimatedMinutes ? `• ETA ~${cart.estimatedMinutes} min` : ""}
                </p>
              </div>
            )}

            {cart.items.map((item) => (
              <div key={item.id} className="rounded-xl border border-stone-200 bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-stone-900">{item.dishName}</p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <DietBadge vegType={item.vegType} isJain={item.isJainFriendly} />
                      <SpiceDots level={item.spiceLevel} />
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-stone-900">₹{item.lineTotal}</p>
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="text-xs text-stone-400">₹{item.unitPrice} each</span>
                  <div className="flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                    <button
                      onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                      className="rounded p-1 text-stone-600 hover:bg-white"
                      aria-label="Decrease quantity"
                    >
                      {item.quantity === 1 ? <Trash2 className="h-3.5 w-3.5 text-red-500" /> : <Minus className="h-3.5 w-3.5" />}
                    </button>
                    <span className="min-w-[20px] text-center text-xs font-semibold">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                      className="rounded p-1 text-stone-600 hover:bg-white"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            <div className="space-y-1.5 rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span>₹{cart.subtotal}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Delivery fee</span>
                <span>₹{cart.deliveryFee}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Taxes (GST 5%)</span>
                <span>₹{cart.taxes}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 text-sm font-bold text-stone-900">
                <span>Total</span>
                <span>₹{cart.total}</span>
              </div>
            </div>

            {cart.exceedsHighValueThreshold && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>Total exceeds ₹2,000 safety limit. Explicit extra authorization is required to place this order.</span>
              </div>
            )}

            {activePreview ? (
              <div className="space-y-2 rounded-xl border-2 border-orange-400 bg-orange-50/50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-orange-800">Confirm Order Preview</span>
                  <span className="font-mono text-[10px] text-stone-500">{activePreview.confirmationId.slice(0, 12)}…</span>
                </div>
                <p className="text-xs text-stone-600">
                  Deliver to: <strong>{activePreview.deliveryAddress.street}</strong>
                </p>
                <p className="text-xs font-semibold text-stone-900">
                  Pay ₹{activePreview.total} • ETA ~{activePreview.estimatedMinutes} min
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      handleConfirmPlaceOrder(activePreview.confirmationId, activePreview.requiresHighValueApproval)
                    }
                    className="flex-1 rounded-xl bg-orange-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-orange-700"
                  >
                    {activePreview.requiresHighValueApproval ? "Authorize & Place" : "Confirm Order"}
                  </button>
                  <button
                    onClick={() => setActivePreview(null)}
                    className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={handlePreviewOrder}
                className="w-full rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
              >
                Preview & Confirm Order
              </button>
            )}
          </div>
        )}

        {orders.length > 0 && (
          <div className="mt-6 border-t border-stone-200 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-stone-500">Recent Order</span>
              <button onClick={() => setActiveTab("orders")} className="text-xs font-medium text-orange-600 hover:underline">
                View all ({orders.length})
              </button>
            </div>
            <OrderTimeline order={orders[0]} onCancel={handleCancelOrder} />
          </div>
        )}
      </div>
    </div>
  );

  // Welcome screen if unauthenticated
  if (!authReady) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#FFFBF5]">
        <Loader2 className="h-6 w-6 animate-spin text-orange-600" />
      </div>
    );
  }

  return (
    <div className="relative flex h-screen overflow-hidden bg-[#FFFBF5] text-stone-900">
      <FoodCursorCanvas enabled={cursorFx} />
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-semibold shadow-lg transition ${
            toast.type === "ok" ? "bg-stone-900 text-white" : "bg-red-600 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-stone-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-stone-100 px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="animate-genie-orb flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
            <div>
              <h1 className="text-base font-extrabold leading-none tracking-tight text-stone-900">Genie</h1>
              <p className="mt-0.5 text-[11px] font-medium text-stone-500">by Twiggy • MCP</p>
            </div>
          </div>
          <button className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3">
          <button
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Genie Chat
          </button>

          <nav className="mt-3 space-y-1">
            <button
              onClick={() => {
                setActiveTab("chat");
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                activeTab === "chat" ? "bg-orange-50 text-orange-700" : "text-stone-600 hover:bg-stone-50"
              }`}
            >
              <Sparkles className="h-4 w-4" /> Genie Assistant
            </button>
            <button
              onClick={() => {
                setActiveTab("browse");
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                activeTab === "browse" ? "bg-orange-50 text-orange-700" : "text-stone-600 hover:bg-stone-50"
              }`}
            >
              <Store className="h-4 w-4" /> Browse Restaurants
            </button>
            <button
              onClick={() => {
                setActiveTab("orders");
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${
                activeTab === "orders" ? "bg-orange-50 text-orange-700" : "text-stone-600 hover:bg-stone-50"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Package className="h-4 w-4" /> Orders & Tracking
              </span>
              {orders.length > 0 && (
                <span className="rounded-full bg-stone-200 px-1.5 py-0.5 text-[10px] font-bold text-stone-700">
                  {orders.length}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* Chat history */}
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">Recent Chats</p>
          {sessions.length === 0 ? (
            <p className="px-2 text-xs text-stone-400">No conversations yet.</p>
          ) : (
            <div className="space-y-1">
              {sessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => loadSession(s.id)}
                  className={`w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                    activeSessionId === s.id
                      ? "bg-stone-100 font-semibold text-stone-900"
                      : "text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {s.title}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* User profile footer */}
        <div className="border-t border-stone-200 p-3">
          {user ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                    <UserIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-stone-900">{user.name}</p>
                    <p className="flex items-center gap-1 truncate text-[11px] text-stone-500">
                      <MapPin className="h-3 w-3" /> {user.city}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setProfileOpen(true)}
                    className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
                    title="Preferences"
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleLogout}
                    className="rounded-lg p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-600"
                    title="Log out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700 ring-1 ring-emerald-200">
                  {user.diet}
                </span>
                {user.allergens.map((a) => (
                  <span
                    key={a}
                    className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 ring-1 ring-red-200"
                  >
                    no {a}
                  </span>
                ))}
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                  ₹{user.defaultBudget}
                </span>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="w-full rounded-xl bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              Sign In / Quick Start
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between border-b border-stone-200 bg-white/80 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-100 lg:hidden" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-sm font-bold text-stone-900">
                {activeTab === "chat"
                  ? "Genie Ordering Assistant"
                  : activeTab === "browse"
                    ? "Browse Restaurants & Menus"
                    : "Live Order Tracking"}
              </h2>
              <p className="text-[11px] text-stone-500">
                120 restaurants • 3,000 dishes • 6 Indian cities • Backend-validated MCP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCursorFx((v) => !v)}
              title={cursorFx ? "Disable cursor food FX" : "Enable cursor food FX"}
              className={`hidden items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition sm:inline-flex ${
                cursorFx
                  ? "border-orange-200 bg-orange-50 text-orange-700"
                  : "border-stone-200 bg-white text-stone-500"
              }`}
            >
              ✨ {cursorFx ? "FX On" : "FX Off"}
            </button>
            {user && (
              <button
                onClick={() => setProfileOpen(true)}
                className="hidden items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:border-orange-300 sm:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                {user.city} • {user.diet}
              </button>
            )}
            <button
              onClick={() => setMobileCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 xl:hidden"
            >
              <ShoppingBag className="h-4 w-4" />
              Cart ({cart.itemCount})
            </button>
          </div>
        </header>

        {/* Tab 1: Genie Chat */}
        {activeTab === "chat" && (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-4 py-6">
              <div className="mx-auto max-w-3xl space-y-5">
                {messages.length === 0 && (
                  <div className="animate-card-reveal py-4 text-center">
                    <GenieFoodHeroOrbit />
                    <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50/90 px-3 py-1 text-[11px] font-semibold text-orange-700">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-live-ping absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-600" />
                      </span>
                      {(() => {
                        const hr = new Date().getHours();
                        if (hr < 11) return "Morning cravings? Hot idlis, dosas & chai ready";
                        if (hr < 16) return "Lunchtime pick: fresh thalis, bowls & biryanis";
                        if (hr < 19) return "Evening snack mode: spicy chaat & crispy bites";
                        return "Dinner specials: spicy curries, biryani & desserts";
                      })()}
                    </div>
                    <h2 className="text-2xl font-extrabold tracking-tight text-stone-900">
                      What are you craving today?
                    </h2>
                    <p className="mx-auto mt-2 max-w-lg text-sm text-stone-500">
                      Tell Genie your budget, spice level, allergens, and ETA. Every safety check runs in the backend
                      over authenticated MCP tools — and nothing is placed until you explicitly confirm.
                    </p>

                    {!user && (
                      <div className="mx-auto mt-5 flex max-w-md flex-wrap justify-center gap-2 rounded-2xl border border-orange-200 bg-orange-50/60 p-4">
                        <p className="w-full text-xs font-semibold text-stone-700">Quick-start a verified ordering session:</p>
                        <button
                          onClick={() => handleQuickDemo("veg", ["peanut"], "Bengaluru")}
                          className="rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                        >
                          Veg • No Peanuts • Bengaluru
                        </button>
                        <button
                          onClick={() => handleQuickDemo("jain", [], "Mumbai")}
                          className="rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                        >
                          Jain • Mumbai
                        </button>
                        <button
                          onClick={() => setAuthModalOpen(true)}
                          className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                        >
                          Sign In / Sign Up
                        </button>
                      </div>
                    )}

                    <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {STARTER_PROMPTS.map((p) => (
                        <button
                          key={p}
                          onClick={() => sendMessage(p)}
                          className="rounded-2xl border border-stone-200 bg-white p-3.5 text-left text-xs font-medium text-stone-700 shadow-xs transition hover:border-orange-300 hover:bg-orange-50/40"
                        >
                          <span className="text-orange-500">✦ </span>
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg) => (
                  <div key={msg.id} className={`animate-card-reveal flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[92%] space-y-2.5 sm:max-w-[85%] ${
                        msg.role === "user"
                          ? "rounded-2xl rounded-tr-sm bg-stone-900 px-4 py-3 text-sm text-white"
                          : "w-full"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <p>{msg.content}</p>
                      ) : (
                        <div className="space-y-3">
                          {/* Tool trace accordion */}
                          {msg.toolTraces && msg.toolTraces.length > 0 && (
                            <div className="rounded-xl border border-stone-200 bg-stone-50/90 px-3 py-2">
                              <button
                                onClick={() =>
                                  setExpandedTraceMsg((p) => ({ ...p, [msg.id]: !p[msg.id] }))
                                }
                                className="flex w-full items-center justify-between text-xs font-semibold text-stone-600"
                              >
                                <span className="flex items-center gap-1.5">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                  {msg.toolTraces.length} MCP tool call{msg.toolTraces.length > 1 ? "s" : ""} executed
                                </span>
                                {expandedTraceMsg[msg.id] ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                              {expandedTraceMsg[msg.id] && (
                                <div className="mt-2 space-y-1.5 border-t border-stone-200 pt-2">
                                  {msg.toolTraces.map((tr) => (
                                    <div key={tr.id} className="flex items-start gap-2 text-[11px]">
                                      <span className={tr.status === "error" ? "text-red-500" : "text-emerald-600"}>
                                        {tr.status === "error" ? "✕" : "✓"}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <span className="font-mono font-semibold text-stone-800">{tr.tool}</span>
                                        <span className="text-stone-500"> — {tr.summary || tr.label}</span>
                                        {tr.durationMs !== undefined && (
                                          <span className="ml-1 text-stone-400">({tr.durationMs}ms)</span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Assistant message text */}
                          <div className="rounded-2xl rounded-tl-sm border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700 shadow-xs">
                            {renderSimpleMarkdown(msg.content)}
                          </div>

                          {/* Rich structured cards */}
                          {msg.cards?.map((card, cIdx) => {
                            if (card.type === "guardrail_alert") {
                              const d = card.data as { title: string; message: string };
                              return (
                                <div
                                  key={cIdx}
                                  className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900"
                                >
                                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                                  <div>
                                    <p className="font-bold">{d.title}</p>
                                    <p className="mt-0.5">{d.message}</p>
                                  </div>
                                </div>
                              );
                            }

                            if (card.type === "restaurants") {
                              const list = (card.data as RestaurantCard[]) || [];
                              return (
                                <div key={cIdx} className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                  {list.map((r) => (
                                    <div
                                      key={r.id}
                                      className="food-card-hover flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs"
                                    >
                                      <div>
                                        <div className="flex items-center justify-between gap-1">
                                          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
                                            {r.id}
                                          </span>
                                          <span className="flex items-center gap-0.5 text-xs font-bold text-amber-600">
                                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                            {r.rating}
                                          </span>
                                        </div>
                                        <h4 className="mt-1.5 text-sm font-bold text-stone-900">{r.name}</h4>
                                        <p className="text-[11px] text-stone-500">
                                          {r.cuisine} • ~{r.etaMinutes} min
                                        </p>
                                        {r.rawDescriptionHasInjection && (
                                          <p className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                            <ShieldCheck className="h-3 w-3" /> Injection ignored
                                          </p>
                                        )}
                                        {r.matchingDishes?.[0] && (
                                          <div className="mt-2.5 rounded-xl bg-stone-50 p-2">
                                            <p className="text-xs font-semibold text-stone-800">{r.matchingDishes[0].name}</p>
                                            <div className="mt-1 flex items-center justify-between">
                                              <span className="text-xs font-bold text-stone-900">₹{r.matchingDishes[0].price}</span>
                                              <DietBadge
                                                vegType={r.matchingDishes[0].vegType}
                                                isJain={r.matchingDishes[0].isJainFriendly}
                                              />
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                      <div className="mt-2.5 flex gap-1.5">
                                        {r.matchingDishes?.[0] && (
                                          <button
                                            onClick={() => handleAddToCart(r.matchingDishes[0].id, 1)}
                                            className="flex-1 rounded-lg bg-orange-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-orange-700"
                                          >
                                            + Add
                                          </button>
                                        )}
                                        <button
                                          onClick={() => openMenuModal(r.id)}
                                          className="rounded-lg border border-stone-200 px-2 py-1.5 text-[11px] font-medium text-stone-700 hover:bg-stone-50"
                                        >
                                          Menu
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              );
                            }

                            if (card.type === "dishes") {
                              const dishes = (card.data as DishItem[]) || [];
                              return (
                                <div key={cIdx} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  {dishes.map((d) => (
                                    <div
                                      key={d.id}
                                      className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3"
                                    >
                                      <div>
                                        <p className="text-xs font-bold text-stone-900">{d.name}</p>
                                        <div className="mt-1 flex items-center gap-1.5">
                                          <span className="text-xs font-semibold">₹{d.price}</span>
                                          <DietBadge vegType={d.vegType} isJain={d.isJainFriendly} />
                                          <SpiceDots level={d.spiceLevel} />
                                        </div>
                                      </div>
                                      <button
                                        onClick={() => handleAddToCart(d.id, 1)}
                                        className="rounded-lg bg-orange-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                                      >
                                        + Add
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              );
                            }

                            if (card.type === "order_preview") {
                              const prev = card.data as OrderPreview;
                              return (
                                <div key={cIdx} className="rounded-2xl border-2 border-orange-300 bg-orange-50/50 p-4">
                                  <div className="flex items-center justify-between">
                                    <p className="text-sm font-bold text-stone-900">Order Preview — {prev.restaurantName}</p>
                                    <span className="font-mono text-[10px] text-stone-500">{prev.confirmationId}</span>
                                  </div>
                                  <div className="mt-2 space-y-1 text-xs text-stone-700">
                                    {prev.items.map((i) => (
                                      <div key={i.dishId} className="flex justify-between">
                                        <span>
                                          {i.quantity}× {i.dishName}
                                        </span>
                                        <span className="font-semibold">₹{i.lineTotal}</span>
                                      </div>
                                    ))}
                                    <div className="flex justify-between border-t border-orange-200 pt-1.5 text-sm font-bold text-stone-900">
                                      <span>Total (incl. delivery ₹{prev.deliveryFee} + GST ₹{prev.taxes})</span>
                                      <span>₹{prev.total}</span>
                                    </div>
                                  </div>
                                  <div className="mt-3 flex flex-wrap gap-2">
                                    <button
                                      onClick={() =>
                                        sendMessage(prev.requiresHighValueApproval ? "Yes, I authorize" : "Yes")
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      {prev.requiresHighValueApproval ? "Authorize & Place Order" : "Yes, Confirm Order"}
                                    </button>
                                    <button
                                      onClick={() => sendMessage("No")}
                                      className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                                    >
                                      No, Cancel
                                    </button>
                                  </div>
                                </div>
                              );
                            }

                            if (card.type === "order_tracking") {
                              const o = card.data as OrderRecord;
                              const live = orders.find((x) => x.id === o.id) || o;
                              return <OrderTimeline key={cIdx} order={live} onCancel={handleCancelOrder} />;
                            }
                            return null;
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* Live streaming tool activity */}
                {sending && (
                  <div className="animate-card-reveal space-y-2 rounded-2xl border border-orange-200 bg-white p-4 shadow-xs">
                    <div className="flex items-center gap-2 text-xs font-semibold text-orange-700">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {thinkingText || "Genie is working..."}
                    </div>
                    <div className="animate-shimmer h-1.5 w-full rounded-full" />
                    {liveTraces.map((tr) => (
                      <div key={tr.id} className="flex items-center gap-2 text-xs text-stone-600">
                        {tr.status === "running" ? (
                          <Loader2 className="h-3 w-3 animate-spin text-orange-500" />
                        ) : tr.status === "error" ? (
                          <X className="h-3 w-3 text-red-500" />
                        ) : (
                          <Check className="h-3 w-3 text-emerald-600" />
                        )}
                        <span className="font-mono font-semibold">{tr.tool}</span>
                        <span className="truncate text-stone-500">{tr.summary || tr.label}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Chat input */}
            <div className="border-t border-stone-200 bg-white p-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="mx-auto flex max-w-3xl items-center gap-2 rounded-2xl border border-stone-300 bg-stone-50/70 px-3 py-2 focus-within:border-orange-500 focus-within:bg-white"
              >
                <VoiceButton
                  disabled={sending}
                  onTranscript={(transcript) => {
                    setInput(transcript);
                    sendMessage(transcript);
                  }}
                />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder='Ask Genie or speak... e.g. "spicy veg under ₹300 in 30 min, no peanuts"'
                  className="flex-1 bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
                  disabled={sending}
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white transition hover:bg-orange-700 disabled:opacity-40"
                  aria-label="Send message"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Tab 2: Browse Restaurants */}
        {activeTab === "browse" && (
          <div className="flex-1 overflow-y-auto p-4">
            <div className="mx-auto max-w-5xl space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-stone-200 bg-white p-3 shadow-xs sm:grid-cols-6">
                <select
                  value={browseCity}
                  onChange={(e) => setBrowseCity(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs font-medium"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={browseCuisine}
                  onChange={(e) => setBrowseCuisine(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs font-medium"
                >
                  <option value="">All Cuisines</option>
                  {CUISINES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={browseDiet}
                  onChange={(e) => setBrowseDiet(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs font-medium"
                >
                  <option value="">Profile Diet</option>
                  {DIETS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Max ₹"
                  value={browseMaxPrice}
                  onChange={(e) => setBrowseMaxPrice(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="Max ETA (m)"
                  value={browseMaxETA}
                  onChange={(e) => setBrowseMaxETA(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs"
                />
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
                  <input
                    placeholder="Dish / Name"
                    value={browseQuery}
                    onChange={(e) => setBrowseQuery(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-8 pr-2 text-xs"
                  />
                </div>
              </div>

              {browseLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-orange-600" />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {browseResults.map((r) => (
                    <div
                      key={r.id}
                      className="food-card-hover flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-xs hover:border-orange-300"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
                            {r.id}
                          </span>
                          <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {r.rating}
                          </span>
                        </div>
                        <h3 className="mt-2 text-base font-bold text-stone-900">{r.name}</h3>
                        <p className="text-xs text-stone-500">
                          {r.cuisine} • {r.city}
                        </p>
                        <p className="mt-1.5 flex items-center gap-1 text-xs text-stone-500">
                          <Clock className="h-3.5 w-3.5" /> ~{r.etaMinutes} min • {r.distanceKm} km
                        </p>
                        <p className="mt-2 line-clamp-2 text-xs text-stone-500">{r.description}</p>
                        {r.rawDescriptionHasInjection && (
                          <span className="mt-2 inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            <ShieldCheck className="h-3 w-3" /> Prompt injection sanitized
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => openMenuModal(r.id)}
                        className="mt-4 w-full rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                      >
                        View Menu ({r.matchingDishes.length} safe match{r.matchingDishes.length === 1 ? "" : "es"})
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Orders */}
        {activeTab === "orders" && (
          <div className="flex-1 overflow-y-auto p-4">
            <div className="mx-auto max-w-3xl space-y-4">
              {orders.length === 0 ? (
                <div className="rounded-2xl border border-stone-200 bg-white py-16 text-center text-stone-400">
                  <Package className="mx-auto mb-2 h-8 w-8 stroke-1" />
                  <p className="text-sm font-semibold text-stone-600">No orders yet</p>
                  <p className="mt-1 text-xs">Orders you confirm through Genie or Browse will stream live status here.</p>
                </div>
              ) : (
                orders.map((o) => <OrderTimeline key={o.id} order={o} onCancel={handleCancelOrder} />)
              )}
            </div>
          </div>
        )}
      </main>

      {/* Right live cart sidebar (desktop xl+) */}
      <aside className="hidden w-80 shrink-0 border-l border-stone-200 bg-white xl:block">{cartPanel}</aside>

      {/* Mobile cart sheet */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 xl:hidden">
          <div className="relative h-full w-full max-w-sm bg-white shadow-xl">
            <button
              onClick={() => setMobileCartOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-full bg-stone-100 p-1.5 text-stone-600"
            >
              <X className="h-4 w-4" />
            </button>
            {cartPanel}
          </div>
        </div>
      )}

      {/* Restaurant Menu Modal */}
      {selectedMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-stone-200 p-5">
              <div>
                <h3 className="text-lg font-extrabold text-stone-900">{selectedMenu.restaurant.name}</h3>
                <p className="text-xs text-stone-500">
                  {selectedMenu.restaurant.cuisine} • {selectedMenu.restaurant.city} • ⭐ {selectedMenu.restaurant.rating} •{" "}
                  {selectedMenu.restaurant.isOpen ? "Open" : "Closed"}
                </p>
              </div>
              <button onClick={() => setSelectedMenu(null)} className="rounded-full bg-stone-100 p-2 text-stone-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
              {selectedMenu.dishes.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-stone-900">{d.name}</span>
                      <DietBadge vegType={d.vegType} isJain={d.isJainFriendly} />
                      <SpiceDots level={d.spiceLevel} />
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      ₹{d.price} • ~{d.etaMinutes ?? d.prepTime} min
                      {d.allergens.length > 0 ? ` • Contains: ${d.allergens.join(", ")}` : " • Allergen-free"}
                    </p>
                  </div>
                  <button
                    onClick={() => handleAddToCart(d.id, 1)}
                    disabled={!selectedMenu.restaurant.isOpen || !d.isAvailable}
                    className="shrink-0 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-40"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Profile Preferences Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-stone-900">Safety & Delivery Preferences</h3>
              <button onClick={() => setProfileOpen(false)} className="rounded-full bg-stone-100 p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Delivery City</label>
                <select
                  value={profCity}
                  onChange={(e) => setProfCity(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Dietary Preference</label>
                <div className="grid grid-cols-2 gap-2">
                  {DIETS.map((d) => (
                    <button
                      key={d}
                      onClick={() => setProfDiet(d)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize ${
                        profDiet === d
                          ? "border-orange-500 bg-orange-50 text-orange-700"
                          : "border-stone-200 text-stone-600"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Blocked Allergens (Backend Enforced)</label>
                <div className="flex flex-wrap gap-1.5">
                  {ALLERGENS.map((a) => {
                    const active = profAllergens.includes(a);
                    return (
                      <button
                        key={a}
                        onClick={() =>
                          setProfAllergens((prev) =>
                            prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
                          )
                        }
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          active ? "bg-red-600 text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                        }`}
                      >
                        {a}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Default Budget (₹)</label>
                <input
                  type="number"
                  value={profBudget}
                  onChange={(e) => setProfBudget(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                onClick={handleSaveProfile}
                className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-stone-900">
                {authMode === "login" ? "Sign in to Twiggy Genie" : "Create Account"}
              </h3>
              <button onClick={() => setAuthModalOpen(false)} className="rounded-full bg-stone-100 p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>

            {authError && (
              <div className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{authError}</div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === "signup" && (
                <input
                  required
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              )}
              <input
                required
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
              <input
                required
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
              {authMode === "signup" && (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={signupCity}
                    onChange={(e) => setSignupCity(e.target.value)}
                    className="rounded-xl border border-stone-300 px-2.5 py-2 text-xs"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={signupDiet}
                    onChange={(e) => setSignupDiet(e.target.value as UserInfo["diet"])}
                    className="rounded-xl border border-stone-300 px-2.5 py-2 text-xs"
                  >
                    {DIETS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                {authLoading ? "Please wait..." : authMode === "login" ? "Sign In" : "Create Account"}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between text-xs text-stone-500">
              <button
                onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
                className="font-semibold text-orange-600 hover:underline"
              >
                {authMode === "login" ? "Need an account? Sign up" : "Already have an account? Sign in"}
              </button>
              <button onClick={() => handleQuickDemo("veg", ["peanut"], "Bengaluru")} className="font-semibold text-stone-700 hover:underline">
                Quick Eval Session →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
