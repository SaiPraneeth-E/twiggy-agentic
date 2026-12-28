"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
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
import { FoodCursorCanvas } from "@/components/FoodCursorCanvas";
import { GenieOrb } from "@/components/GenieOrb";
import { VoiceButton } from "@/components/VoiceButton";
import { getFoodImage, MEDIA, PROMPT_CARDS } from "@/lib/media";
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

const API_BASE = "";

function friendlyToolStatus(tool: string): string {
  switch (tool) {
    case "search_restaurants":
      return "Discovering restaurants";
    case "get_menu":
      return "Finding the perfect flavour";
    case "add_to_cart":
      return "Building your cart";
    case "view_cart":
      return "Checking your cart";
    case "preview_order":
      return "Preparing your order";
    case "place_order":
      return "Confirming with kitchen";
    case "track_order":
      return "Checking live status";
    case "cancel_order":
      return "Cancelling order";
    default:
      return "Checking your preferences";
  }
}

function DietBadge({ vegType, isJain }: { vegType: string; isJain?: boolean }) {
  if (isJain) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#6D9D57]/15 px-2 py-0.5 font-space text-[10px] font-bold text-[#3f642f] uppercase">
        <span className="h-1.5 w-1.5 rounded-full bg-[#6D9D57]" />
        Jain
      </span>
    );
  }
  if (vegType === "veg") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#6D9D57]/15 px-2 py-0.5 font-space text-[10px] font-bold text-[#3f642f] uppercase">
        <span className="h-1.5 w-1.5 rounded-full bg-[#6D9D57]" />
        Veg
      </span>
    );
  }
  if (vegType === "egg") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD66B]/35 px-2 py-0.5 font-space text-[10px] font-bold text-[#7a5800] uppercase">
        <span className="h-1.5 w-1.5 rounded-full bg-[#FF9D38]" />
        Egg
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#F04B32]/12 px-2 py-0.5 font-space text-[10px] font-bold text-[#b82c18] uppercase">
      <span className="h-1.5 w-1.5 rounded-full bg-[#F04B32]" />
      Non-Veg
    </span>
  );
}

function SpiceDots({ level }: { level: number }) {
  if (level <= 0) return null;
  return (
    <span className="inline-flex items-center gap-0.5 text-[#F04B32]" title={`Spice level ${level}/5`}>
      {Array.from({ length: Math.min(level, 5) }).map((_, i) => (
        <Flame key={i} className="h-3 w-3 fill-[#F04B32]" />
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
    PREPARING: "Cooking",
    OUT_FOR_DELIVERY: "En route",
    DELIVERED: "Delivered",
  };

  return (
    <div className="ticket-card rounded-sm p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[#1D0F19]/20 pb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-space text-[11px] font-bold text-[#1D0F19]/55">#{order.id}</span>
            <span
              className={`rubber-stamp ${
                isCancelled
                  ? "text-[#E83E26]"
                  : order.status === "DELIVERED"
                    ? "text-[#3F7D3A]"
                    : "text-[#B45309]"
              }`}
            >
              {order.status.replace(/_/g, " ")}
            </span>
          </div>
          <p className="font-display mt-1 text-lg font-extrabold text-[#1D0F19]">{order.restaurantName}</p>
        </div>
        <div className="text-right">
          <p className="font-space text-base font-bold text-[#1D0F19]">₹{order.total}</p>
          <p className="font-space text-[10px] text-[#1D0F19]/55 uppercase">ETA ~{order.estimatedMinutes}M</p>
        </div>
      </div>

      {!isCancelled ? (
        <div className="my-3 grid grid-cols-5 gap-1.5">
          {ORDER_STEPS.map((step, i) => {
            const done = i <= currentIdx;
            return (
              <div key={step} className="flex flex-col items-center gap-1">
                <div
                  className={`h-1.5 w-full rounded-full transition-all duration-500 ${
                    done ? "bg-gradient-to-r from-[#F04B32] to-[#FF9D38]" : "bg-[#251321]/10"
                  }`}
                />
                <span className={`font-space text-[9px] font-semibold uppercase ${done ? "text-[#251321]" : "text-[#251321]/35"}`}>
                  {labels[step]}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="my-2 rounded-xl bg-[#F04B32]/10 px-3 py-2 text-xs text-[#b82c18]">
          Cancelled: {order.cancelReason || "Cancelled by customer"}
        </p>
      )}

      <div className="mt-2 space-y-1 border-t border-[#251321]/8 pt-2 text-xs text-[#251321]/70">
        {order.items.map((item) => (
          <div key={item.dishId} className="flex justify-between">
            <span>
              {item.quantity}× {item.dishName}
            </span>
            <span className="font-space font-semibold text-[#251321]">₹{item.lineTotal}</span>
          </div>
        ))}
      </div>

      {order.canCancel && onCancel && (
        <button
          onClick={() => onCancel(order.id)}
          className="mt-3 w-full rounded-full border border-[#F04B32]/30 bg-white px-3 py-1.5 font-space text-[11px] font-bold tracking-wider text-[#F04B32] uppercase transition hover:bg-[#F04B32]/10"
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
          <strong key={idx} className="font-semibold text-[#251321]">
            {p.slice(2, -2)}
          </strong>
        );
      }
      if (p.startsWith("`") && p.endsWith("`")) {
        return (
          <code key={idx} className="rounded bg-[#251321]/8 px-1.5 py-0.5 font-space text-[12px] text-[#251321]">
            {p.slice(1, -1)}
          </code>
        );
      }
      if (p.startsWith("*") && p.endsWith("*") && p.length > 2) {
        return (
          <em key={idx} className="text-[#251321]/70">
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
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState<"chat" | "browse" | "orders">("chat");
  const [cursorFx, setCursorFx] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  const [email, setEmail] = useState("demo@twiggy.app");
  const [password, setPassword] = useState("twiggy123");
  const [name, setName] = useState("");
  const [signupCity, setSignupCity] = useState("Bengaluru");
  const [signupDiet, setSignupDiet] = useState<UserInfo["diet"]>("veg");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [thinkingText, setThinkingText] = useState<string | null>(null);
  const [liveTraces, setLiveTraces] = useState<ToolTrace[]>([]);
  const [expandedTraceMsg, setExpandedTraceMsg] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [cart, setCart] = useState<CartState>({ items: [], itemCount: 0, subtotal: 0, deliveryFee: 0, taxes: 0, total: 0 });
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [activePreview, setActivePreview] = useState<OrderPreview | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [browseCity, setBrowseCity] = useState("Bengaluru");
  const [browseCuisine, setBrowseCuisine] = useState("");
  const [browseDiet, setBrowseDiet] = useState("");
  const [browseMaxPrice, setBrowseMaxPrice] = useState("");
  const [browseMaxETA, setBrowseMaxETA] = useState("");
  const [browseQuery, setBrowseQuery] = useState("");
  const [browseResults, setBrowseResults] = useState<RestaurantCard[]>([]);
  const [browseLoading, setBrowseLoading] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<{ restaurant: RestaurantCard; dishes: DishItem[] } | null>(null);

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

  const loadWorkspaceData = useCallback(async (tok: string) => {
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
  }, []);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("twiggy_token") : null;
    if (saved) {
      setToken(saved);
      loadWorkspaceData(saved).finally(() => setAuthReady(true));
    } else {
      setAuthReady(true);
    }
  }, [loadWorkspaceData]);

  // Honor ?tab=browse or ?prompt=... deep links from the cinematic landing page
  useEffect(() => {
    const tab = searchParams.get("tab");
    const prompt = searchParams.get("prompt");
    if (tab === "browse" || tab === "orders" || tab === "chat") {
      setActiveTab(tab);
    }
    if (prompt) {
      setInput(prompt);
    }
  }, [searchParams]);

  // SSE live order status stream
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
      showToast("ok", `Welcome back, ${data.user.name}!`);
    } catch {
      setAuthError("Could not reach the Twiggy API server.");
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
      showToast("ok", `Ready! ${diet} profile in ${city}${allergens.length ? ` · no ${allergens.join(", ")}` : ""}.`);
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
      showToast("ok", "Preferences saved & enforced on every search.");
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
    setThinkingText("Discovering restaurants & checking your preferences...");
    setLiveTraces([]);

    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, role: "user", content: text, toolTraces: [], cards: [] },
    ]);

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

      if (!res.ok || !res.body) throw new Error("Failed to stream response from Genie.");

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
            setThinkingText((ev.payload as { message: string }).message);
          } else if (ev.type === "tool_trace") {
            const tr = ev.payload as ToolTrace;
            const idx = collectedTraces.findIndex((t) => t.id === tr.id);
            if (idx >= 0) collectedTraces[idx] = tr;
            else collectedTraces.push(tr);
            setLiveTraces([...collectedTraces]);
          } else if (ev.type === "card") {
            collectedCards.push(ev.payload as ChatCard);
          } else if (ev.type === "text_delta") {
            finalReply += (ev.payload as { text: string }).text;
          } else if (ev.type === "cart_updated") {
            setCart(ev.payload as CartState);
          } else if (ev.type === "order_updated") {
            const ord = ev.payload as OrderRecord;
            setOrders((prev) => [ord, ...prev.filter((o) => o.id !== ord.id)]);
            setActivePreview(null);
          } else if (ev.type === "error") {
            showToast("err", (ev.payload as { message: string }).message);
          }
        }
      }

      if (newSessionId) {
        const sRes = await fetch(`${API_BASE}/api/chat/sessions/${newSessionId}`, { headers: authHeaders() });
        if (sRes.ok) {
          setMessages((await sRes.json()).session.messages || []);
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
      showToast("err", data.message || "Blocked by safety validation.");
      return;
    }
    setCart(data.cart);
    setActivePreview(null);
    showToast("ok", "Added to your cart!");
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
      if (res.ok) setBrowseResults((await res.json()).restaurants || []);
    } finally {
      setBrowseLoading(false);
    }
  }, [browseCity, browseCuisine, browseDiet, browseMaxPrice, browseMaxETA, browseQuery, token]);

  useEffect(() => {
    if (activeTab === "browse") loadBrowse();
  }, [activeTab, loadBrowse]);

  const openMenuModal = async (restaurantId: string) => {
    const res = await fetch(`${API_BASE}/api/restaurants/${restaurantId}/menu`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.ok) setSelectedMenu(await res.json());
  };

  const getCartQtyForDish = (dishId: string) => cart.items.find((i) => i.dishId === dishId);

  const cartPanel = (
    <div className="flex h-full flex-col bg-[#F7EBDA]">
      <div className="flex items-center justify-between border-b-2 border-[#1D0F19] bg-[#FFD44D] px-4 py-3.5">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-[#1D0F19]" />
          <h2 className="font-display text-xs font-extrabold tracking-[0.06em] text-[#1D0F19] uppercase">
            Kitchen Bill
          </h2>
          <motion.span
            key={cart.itemCount}
            initial={{ scale: 0.7 }}
            animate={{ scale: 1 }}
            className="border-2 border-[#1D0F19] bg-[#E83E26] px-1.5 py-0.5 font-space text-[10px] font-bold text-[#FFF9EF]"
          >
            {cart.itemCount}
          </motion.span>
        </div>
        {cart.items.length > 0 && (
          <button
            onClick={handleClearCart}
            className="font-space text-[10px] font-bold text-[#1D0F19] underline decoration-dashed underline-offset-2 hover:text-[#E83E26]"
          >
            VOID
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {cart.items.length === 0 ? (
          <div className="ink-card flex h-64 flex-col items-center justify-center rounded-sm p-5 text-center">
            <div className="relative mb-3 h-20 w-20 overflow-hidden border-2 border-[#1D0F19] shadow-[3px_3px_0px_#1D0F19]">
              <img src={MEDIA.thali} alt="Empty plate" className="h-full w-full object-cover" />
            </div>
            <p className="font-display text-lg font-extrabold text-[#1D0F19]">BLANK TICKET</p>
            <p className="font-space mt-1 max-w-[200px] text-[10px] leading-relaxed text-[#1D0F19]/60 uppercase">
              Send an order slip to Genie or pick a dish from the wall.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="receipt-bottom border-2 border-[#1D0F19] bg-[#FFF9EF] p-3.5 pb-5 shadow-[5px_5px_0px_#1D0F19]">
              <div className="border-b-2 border-dashed border-[#1D0F19]/25 pb-2.5 text-center">
                <p className="font-space text-[9px] font-bold tracking-[0.22em] text-[#1D0F19]/50 uppercase">
                  *** TWIGGY EXPRESS BILL ***
                </p>
                {cart.restaurantName && (
                  <>
                    <p className="font-display mt-0.5 text-sm font-extrabold text-[#1D0F19]">{cart.restaurantName}</p>
                    <p className="font-space text-[10px] text-[#1D0F19]/55 uppercase">
                      {cart.restaurantCuisine} {cart.estimatedMinutes ? `· ~${cart.estimatedMinutes} MIN` : ""}
                    </p>
                  </>
                )}
              </div>

              <div className="my-3 space-y-2.5">
                <AnimatePresence initial={false}>
                  {cart.items.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      className="flex gap-2.5 border-b border-dashed border-[#1D0F19]/15 pb-2.5 last:border-b-0 last:pb-0"
                    >
                      <img
                        src={getFoodImage(item.dishName, cart.restaurantCuisine || "")}
                        alt={item.dishName}
                        className="h-12 w-12 shrink-0 border-2 border-[#1D0F19] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <p className="truncate font-editorial text-xs font-semibold text-[#1D0F19]">{item.dishName}</p>
                          <p className="font-space text-xs font-bold text-[#1D0F19]">₹{item.lineTotal}</p>
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <DietBadge vegType={item.vegType} isJain={item.isJainFriendly} />
                          </div>
                          <div className="flex items-center border-2 border-[#1D0F19] bg-[#FFD44D]">
                            <button
                              onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                              className="px-1 py-0.5 text-[#1D0F19] hover:bg-[#FFF9EF]"
                              aria-label="Decrease quantity"
                            >
                              {item.quantity === 1 ? <Trash2 className="h-2.5 w-2.5 text-[#E83E26]" /> : <Minus className="h-2.5 w-2.5" />}
                            </button>
                            <span className="font-space min-w-[18px] text-center text-[10px] font-bold">{item.quantity}</span>
                            <button
                              onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                              className="px-1 py-0.5 text-[#1D0F19] hover:bg-[#FFF9EF]"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div className="space-y-1 border-t-2 border-dashed border-[#1D0F19]/25 pt-2.5 font-space text-[11px]">
                <div className="flex justify-between text-[#1D0F19]/65">
                  <span>SUBTOTAL</span>
                  <span>₹{cart.subtotal}</span>
                </div>
                <div className="flex justify-between text-[#1D0F19]/65">
                  <span>DELIVERY</span>
                  <span>₹{cart.deliveryFee}</span>
                </div>
                <div className="flex justify-between text-[#1D0F19]/65">
                  <span>GST (5%)</span>
                  <span>₹{cart.taxes}</span>
                </div>
                <div className="flex justify-between border-t-2 border-[#1D0F19] pt-2 text-sm font-bold text-[#1D0F19]">
                  <span>TOTAL</span>
                  <span>₹{cart.total}</span>
                </div>
              </div>
            </div>

            {cart.exceedsHighValueThreshold && (
              <div className="flex items-start gap-2 border-2 border-[#1D0F19] bg-[#FFD44D] p-3 font-space text-[10px] font-bold text-[#1D0F19]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E83E26]" />
                <span>ABOVE ₹2,000 LIMIT — EXPLICIT AUTHORIZATION REQUIRED.</span>
              </div>
            )}

            {activePreview ? (
              <div className="ticket-card space-y-2.5 p-3.5">
                <div className="flex items-center justify-between border-b border-dashed border-[#1D0F19]/25 pb-1.5">
                  <span className="rubber-stamp text-[#E83E26]">CONFIRM BILL</span>
                  <span className="font-space text-[10px] text-[#1D0F19]/50">{activePreview.confirmationId.slice(0, 10)}</span>
                </div>
                <p className="font-editorial text-xs text-[#1D0F19]/80">
                  Deliver to: <strong className="text-[#1D0F19]">{activePreview.deliveryAddress.street}</strong>
                </p>
                <p className="font-space text-xs font-bold text-[#1D0F19]">
                  ₹{activePreview.total} · ~{activePreview.estimatedMinutes} MIN
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      handleConfirmPlaceOrder(activePreview.confirmationId, activePreview.requiresHighValueApproval)
                    }
                    className="stamp-btn flex-1 bg-[#E83E26] px-3 py-2 font-space text-[10px] font-bold tracking-wider text-[#FFF9EF] uppercase"
                  >
                    {activePreview.requiresHighValueApproval ? "AUTHORIZE" : "CONFIRM ✓"}
                  </button>
                  <button
                    onClick={() => setActivePreview(null)}
                    className="stamp-btn bg-[#FFF9EF] px-3 py-2 font-space text-[10px] font-bold text-[#1D0F19] uppercase"
                  >
                    NO
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={handlePreviewOrder}
                className="stamp-btn w-full bg-[#1D0F19] px-4 py-3 font-space text-xs font-bold tracking-[0.12em] text-[#FFD44D] uppercase hover:bg-[#E83E26] hover:text-[#FFF9EF]"
              >
                Stamp &amp; Preview Bill →
              </button>
            )}
          </div>
        )}

        {orders.length > 0 && (
          <div className="mt-6 border-t-2 border-dashed border-[#1D0F19]/20 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-space text-[10px] font-bold tracking-wider text-[#1D0F19]/60 uppercase">
                Live Dispatch
              </span>
              <button onClick={() => setActiveTab("orders")} className="font-space text-[10px] font-bold text-[#E83E26] underline">
                ALL ({orders.length})
              </button>
            </div>
            <OrderTimeline order={orders[0]} onCancel={handleCancelOrder} />
          </div>
        )}
      </div>
    </div>
  );

  if (!authReady) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-[#FFF4E6]">
        <GenieOrb size="lg" state="thinking" />
        <p className="font-space text-xs font-bold tracking-[0.18em] text-[#251321]/60 uppercase">Waking Genie</p>
      </div>
    );
  }

  return (
    <div className="grain-overlay relative flex h-screen overflow-hidden bg-[#FFF4E6] text-[#251321]">
      <FoodCursorCanvas enabled={cursorFx} />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 font-space text-xs font-bold shadow-xl ${
              toast.type === "ok" ? "bg-[#251321] text-[#FFF4E6]" : "bg-[#F04B32] text-[#FFF4E6]"
            }`}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-[#251321]/40 backdrop-blur-xs lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Left Sidebar — Deep Aubergine Accent Brand */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-[#251321]/10 bg-[#251321] text-[#FFF4E6] transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#FFF4E6]/10 px-4 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <GenieOrb size="sm" state={sending ? "thinking" : "idle"} />
            <div>
              <h1 className="font-space text-sm font-bold tracking-[0.14em] text-[#FFF4E6]">TWIGGY</h1>
              <p className="font-editorial text-sm italic leading-none text-[#FFD66B]">Genie Studio</p>
            </div>
          </Link>
          <button className="rounded-lg p-1 text-[#FFF4E6]/60 hover:bg-[#FFF4E6]/10 lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3.5">
          <button
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F04B32] px-3 py-2.5 font-space text-xs font-bold tracking-wider text-[#FFF4E6] uppercase transition hover:bg-[#ff5a40]"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Craving
          </button>

          <nav className="mt-4 space-y-1">
            {[
              { id: "chat", label: "Genie Assistant", icon: Sparkles },
              { id: "browse", label: "120 Kitchens", icon: Store },
              { id: "orders", label: "Live Orders", icon: Package, badge: orders.length },
            ].map((nav) => {
              const Icon = nav.icon;
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  onClick={() => {
                    setActiveTab(nav.id as typeof activeTab);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active ? "bg-[#FFF4E6]/12 text-[#FFD66B]" : "text-[#FFF4E6]/70 hover:bg-[#FFF4E6]/6 hover:text-[#FFF4E6]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" /> {nav.label}
                  </span>
                  {nav.badge ? (
                    <span className="rounded-full bg-[#F04B32] px-1.5 py-0.5 font-space text-[10px] font-bold text-[#FFF4E6]">
                      {nav.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <Link
            href="/story"
            className="mt-3 flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#FFD66B]/90 transition hover:text-[#FFD66B]"
          >
            <Sparkles className="h-3.5 w-3.5" /> 3D Dish Story
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#FFF4E6]/50 transition hover:text-[#FFD66B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Showcase
          </Link>
        </div>

        {/* History */}
        <div className="flex-1 overflow-y-auto px-3.5 pb-3">
          <p className="mb-2 px-2 font-space text-[10px] font-bold tracking-[0.16em] text-[#FFF4E6]/40 uppercase">
            Past Cravings
          </p>
          {sessions.length === 0 ? (
            <p className="px-2 text-xs text-[#FFF4E6]/35">Start a conversation to save it here.</p>
          ) : (
            <div className="space-y-1">
              {sessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => loadSession(s.id)}
                  className={`w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                    activeSessionId === s.id
                      ? "bg-[#FFF4E6]/12 font-semibold text-[#FFF4E6]"
                      : "text-[#FFF4E6]/60 hover:bg-[#FFF4E6]/6"
                  }`}
                >
                  {s.title}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Profile footer */}
        <div className="border-t border-[#FFF4E6]/10 p-3.5">
          {user ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF9D38]/25 text-[#FFD66B]">
                    <UserIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#FFF4E6]">{user.name}</p>
                    <p className="flex items-center gap-1 truncate text-[11px] text-[#FFF4E6]/55">
                      <MapPin className="h-3 w-3" /> {user.city}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setProfileOpen(true)} className="rounded-lg p-1.5 text-[#FFF4E6]/60 hover:bg-[#FFF4E6]/10" title="Preferences">
                    <Settings className="h-4 w-4" />
                  </button>
                  <button onClick={handleLogout} className="rounded-lg p-1.5 text-[#FFF4E6]/60 hover:bg-[#F04B32]/25 hover:text-[#FFD66B]" title="Log out">
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                <span className="rounded-full bg-[#6D9D57]/25 px-2 py-0.5 font-space text-[10px] font-bold text-[#b6e09f] uppercase">
                  {user.diet}
                </span>
                {user.allergens.map((a) => (
                  <span key={a} className="rounded-full bg-[#F04B32]/25 px-2 py-0.5 font-space text-[10px] font-bold text-[#ffb1a5]">
                    no {a}
                  </span>
                ))}
                <span className="rounded-full bg-[#FFF4E6]/10 px-2 py-0.5 font-space text-[10px] font-semibold text-[#FFF4E6]/80">
                  ₹{user.defaultBudget}
                </span>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="w-full rounded-full bg-[#FFD66B] px-3 py-2 font-space text-xs font-bold tracking-wider text-[#251321] uppercase hover:bg-[#ffe190]"
            >
              Sign In / Quick Start
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[#251321]/10 bg-[#FFF4E6]/85 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-1.5 text-[#251321] hover:bg-[#251321]/8 lg:hidden" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="font-editorial text-2xl leading-none text-[#251321]">
                {activeTab === "chat"
                  ? "Genie Ordering Studio"
                  : activeTab === "browse"
                    ? "Browse Kitchens & Menus"
                    : "Live Order Tracking"}
              </h2>
              <p className="font-space mt-0.5 text-[10px] font-semibold tracking-wider text-[#251321]/50 uppercase">
                120 Kitchens · 3,000 Dishes · 6 Indian Cities
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCursorFx((v) => !v)}
              className={`hidden rounded-full border px-3 py-1 font-space text-[10px] font-bold tracking-wider uppercase transition sm:inline-flex ${
                cursorFx ? "border-[#F04B32]/40 bg-[#F04B32]/10 text-[#F04B32]" : "border-[#251321]/15 text-[#251321]/50"
              }`}
            >
              {cursorFx ? "FX On" : "FX Off"}
            </button>
            {user && (
              <button
                onClick={() => setProfileOpen(true)}
                className="hidden items-center gap-1.5 rounded-full border border-[#251321]/15 bg-white px-3 py-1.5 font-space text-[10px] font-bold tracking-wider text-[#251321] uppercase hover:border-[#F04B32] sm:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#6D9D57]" />
                {user.city} · {user.diet}
              </button>
            )}
            <button
              onClick={() => setMobileCartOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#251321] px-3.5 py-1.5 font-space text-[11px] font-bold text-[#FFF4E6] xl:hidden"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#FFD66B]" />
              {cart.itemCount}
            </button>
          </div>
        </header>

        {/* Tab 1: Genie Chef's Ticket Rail & Dispatch Desk */}
        {activeTab === "chat" && (
          <div className="kitchen-grid-bg flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
              <div className="mx-auto max-w-3xl space-y-6">
                {messages.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="py-3 text-center"
                  >
                    <div className="mb-3 flex justify-center">
                      <GenieOrb size="lg" state="idle" />
                    </div>
                    <p className="rubber-stamp mx-auto mb-3 text-[#E83E26]">
                      Chef&apos;s Dispatch Desk · Live
                    </p>
                    <h2 className="font-display text-[clamp(2.4rem,6vw,4.2rem)] font-extrabold leading-[0.88] text-[#1D0F19]">
                      FEED ME, <span className="marker-swipe font-editorial font-normal italic">Genie.</span>
                    </h2>
                    <p className="mx-auto mt-3 max-w-md font-editorial text-sm italic text-[#1D0F19]/70">
                      Slip your craving across the counter — spice, budget, allergies, or Hinglish.
                      Nothing goes to the kitchen until you stamp &amp; confirm.
                    </p>

                    {!user && (
                      <div className="ink-card mx-auto mt-5 flex max-w-lg flex-wrap justify-center gap-2 rounded-sm p-4">
                        <p className="w-full font-space text-[10px] font-bold tracking-[0.16em] text-[#1D0F19]/60 uppercase">
                          Pick a starter profile ticket
                        </p>
                        <button
                          onClick={() => handleQuickDemo("veg", ["peanut"], "Bengaluru")}
                          className="stamp-btn bg-[#E83E26] px-4 py-2 font-space text-[10px] font-bold text-[#FFF9EF] uppercase"
                        >
                          Veg · No Peanuts · BLR
                        </button>
                        <button
                          onClick={() => handleQuickDemo("jain", [], "Mumbai")}
                          className="stamp-btn bg-[#1D0F19] px-4 py-2 font-space text-[10px] font-bold text-[#FFD44D] uppercase"
                        >
                          Jain · BOM
                        </button>
                        <button
                          onClick={() => setAuthModalOpen(true)}
                          className="stamp-btn bg-[#FFF9EF] px-4 py-2 font-space text-[10px] font-bold text-[#1D0F19] uppercase"
                        >
                          Sign In / Up
                        </button>
                      </div>
                    )}

                    {/* Risograph Poster Prompt Tickets */}
                    <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3">
                      {PROMPT_CARDS.map((card, i) => (
                        <button
                          key={card.label}
                          onClick={() => sendMessage(card.prompt)}
                          className="ink-card group relative flex flex-col overflow-hidden rounded-sm text-left"
                          style={{ transform: i % 2 === 0 ? "rotate(-0.6deg)" : "rotate(0.6deg)" }}
                        >
                          <div className="relative h-24 w-full overflow-hidden border-b-2 border-[#1D0F19]">
                            <img
                              src={card.image}
                              alt={card.label}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                            <span className="rubber-stamp absolute left-2 top-2 bg-[#FFD44D] text-[#1D0F19]">
                              {card.tag}
                            </span>
                          </div>
                          <div className="flex items-center justify-between bg-[#FFF9EF] p-2.5">
                            <p className="font-display text-xs font-extrabold leading-tight text-[#1D0F19]">
                              {card.label}
                            </p>
                            <span className="font-space text-xs font-bold text-[#E83E26]">→</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[94%] space-y-3 sm:max-w-[88%] ${
                        msg.role === "user" ? "order-note rounded-sm px-4 py-3 text-sm" : "w-full"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <div>
                          <p className="font-space mb-1 text-[9px] font-bold tracking-[0.18em] text-[#1D0F19]/60 uppercase">
                            You · Order Note
                          </p>
                          <p className="font-editorial text-sm font-medium text-[#1D0F19]">{msg.content}</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="genie-sheet rounded-sm p-4">
                            <div className="mb-2.5 flex items-center justify-between border-b-2 border-dashed border-[#1D0F19]/20 pb-2">
                              <span className="flex items-center gap-2 font-space text-[10px] font-bold tracking-[0.16em] text-[#E83E26] uppercase">
                                <span className="h-2 w-2 bg-[#E83E26]" />
                                Genie · Dispatch Sheet
                              </span>
                              {msg.toolTraces && msg.toolTraces.length > 0 && (
                                <button
                                  onClick={() => setExpandedTraceMsg((p) => ({ ...p, [msg.id]: !p[msg.id] }))}
                                  className="inline-flex items-center gap-1 font-space text-[10px] font-bold text-[#1D0F19]/65 hover:text-[#E83E26]"
                                >
                                  [{msg.toolTraces.length} LOG{msg.toolTraces.length > 1 ? "S" : ""}]
                                  {expandedTraceMsg[msg.id] ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                </button>
                              )}
                            </div>

                            {msg.toolTraces && msg.toolTraces.length > 0 && expandedTraceMsg[msg.id] && (
                              <div className="mb-3 space-y-1 border-2 border-[#1D0F19]/15 bg-[#F7EBDA] p-2.5 font-space text-[10px]">
                                {msg.toolTraces.map((tr) => (
                                  <div key={tr.id} className="flex items-start gap-2">
                                    <span className={tr.status === "error" ? "font-bold text-[#E83E26]" : "font-bold text-[#3F7D3A]"}>
                                      [{tr.status === "error" ? "BLK" : "OK!"}]
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <span className="font-bold text-[#1D0F19]">{tr.tool}</span>
                                      <span className="text-[#1D0F19]/60"> — {tr.summary || tr.label}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="text-sm text-[#1D0F19]/90">{renderSimpleMarkdown(msg.content)}</div>
                          </div>

                          {msg.cards?.map((card, cIdx) => {
                            if (card.type === "guardrail_alert") {
                              const d = card.data as { title: string; message: string };
                              return (
                                <div
                                  key={cIdx}
                                  className="flex items-start gap-3 border-2 border-[#1D0F19] bg-[#FFD44D] p-3.5 text-xs text-[#1D0F19] shadow-[4px_4px_0px_#E83E26]"
                                >
                                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#E83E26]" />
                                  <div>
                                    <p className="font-display text-xs font-extrabold uppercase">{d.title}</p>
                                    <p className="mt-0.5 font-editorial">{d.message}</p>
                                  </div>
                                </div>
                              );
                            }

                            if (card.type === "restaurants") {
                              const list = (card.data as RestaurantCard[]) || [];
                              return (
                                <div key={cIdx} className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                                  {list.map((r) => {
                                    const dish = r.matchingDishes?.[0];
                                    const inCart = dish ? getCartQtyForDish(dish.id) : undefined;
                                    return (
                                      <div
                                        key={r.id}
                                        className="ink-card group flex flex-col overflow-hidden rounded-sm"
                                      >
                                        <div className="relative h-32 overflow-hidden border-b-2 border-[#1D0F19]">
                                          <img
                                            src={getFoodImage(dish?.name || "", r.cuisine)}
                                            alt={dish?.name || r.name}
                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
                                          />
                                          <span className="absolute right-2 top-2 border-2 border-[#1D0F19] bg-[#FFD44D] px-1.5 py-0.5 font-space text-[10px] font-bold text-[#1D0F19]">
                                            ★ {r.rating}
                                          </span>
                                          <span className="rubber-stamp absolute bottom-2 left-2 bg-[#FFF9EF] text-[#1D0F19]">
                                            ~{r.etaMinutes}M
                                          </span>
                                        </div>

                                        <div className="flex flex-1 flex-col justify-between p-3">
                                          <div>
                                            <p className="font-space text-[9px] font-bold tracking-wider text-[#E83E26] uppercase">
                                              {r.name}
                                            </p>
                                            <h4 className="font-display mt-0.5 text-sm font-extrabold leading-tight text-[#1D0F19]">
                                              {dish?.name || r.cuisine}
                                            </h4>
                                            {dish && (
                                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                <DietBadge vegType={dish.vegType} isJain={dish.isJainFriendly} />
                                                <SpiceDots level={dish.spiceLevel} />
                                              </div>
                                            )}
                                            {r.rawDescriptionHasInjection && (
                                              <p className="mt-1.5 inline-flex items-center gap-1 font-space text-[9px] font-bold text-[#3F7D3A]">
                                                <ShieldCheck className="h-3 w-3" /> SANITIZED
                                              </p>
                                            )}
                                          </div>

                                          <div className="mt-3 flex items-center justify-between gap-2 border-t-2 border-dashed border-[#1D0F19]/20 pt-2.5">
                                            <span className="font-space text-sm font-bold text-[#1D0F19]">
                                              ₹{dish?.price ?? ""}
                                            </span>
                                            {dish && inCart ? (
                                              <div className="flex items-center border-2 border-[#1D0F19] bg-[#FFD44D] text-[#1D0F19]">
                                                <button onClick={() => handleUpdateQty(inCart.id, inCart.quantity - 1)} className="px-1.5 py-0.5">
                                                  <Minus className="h-3 w-3" />
                                                </button>
                                                <span className="font-space min-w-[16px] text-center text-[11px] font-bold">
                                                  {inCart.quantity}
                                                </span>
                                                <button onClick={() => handleUpdateQty(inCart.id, inCart.quantity + 1)} className="px-1.5 py-0.5">
                                                  <Plus className="h-3 w-3" />
                                                </button>
                                              </div>
                                            ) : dish ? (
                                              <button
                                                onClick={() => handleAddToCart(dish.id, 1)}
                                                className="stamp-btn bg-[#E83E26] px-2.5 py-1 font-space text-[10px] font-bold tracking-wider text-[#FFF9EF] uppercase"
                                              >
                                                + ADD
                                              </button>
                                            ) : null}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            }

                            if (card.type === "dishes") {
                              const dishes = (card.data as DishItem[]) || [];
                              return (
                                <div key={cIdx} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                  {dishes.map((d) => (
                                    <div key={d.id} className="ink-card flex items-center gap-3 rounded-sm p-2.5">
                                      <img
                                        src={getFoodImage(d.name, "")}
                                        alt={d.name}
                                        className="h-14 w-14 shrink-0 border-2 border-[#1D0F19] object-cover"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="truncate font-display text-xs font-extrabold text-[#1D0F19]">{d.name}</p>
                                        <div className="mt-1 flex items-center gap-1.5">
                                          <span className="font-space text-xs font-bold">₹{d.price}</span>
                                          <DietBadge vegType={d.vegType} isJain={d.isJainFriendly} />
                                          <SpiceDots level={d.spiceLevel} />
                                        </div>
                                      </div>
                                      <button
                                        onClick={() => handleAddToCart(d.id, 1)}
                                        className="stamp-btn bg-[#E83E26] px-2.5 py-1.5 font-space text-[10px] font-bold text-[#FFF9EF] uppercase"
                                      >
                                        + ADD
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              );
                            }

                            if (card.type === "order_preview") {
                              const prev = card.data as OrderPreview;
                              return (
                                <div key={cIdx} className="ticket-card rounded-sm p-5">
                                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[#1D0F19]/25 pb-2.5">
                                    <div>
                                      <span className="rubber-stamp text-[#E83E26]">Awaiting Stamp</span>
                                      <p className="font-display mt-1 text-xl font-extrabold text-[#1D0F19]">
                                        {prev.restaurantName}
                                      </p>
                                    </div>
                                    <span className="border-2 border-[#1D0F19] bg-[#FFD44D] px-2 py-0.5 font-space text-[10px] font-bold text-[#1D0F19]">
                                      {prev.confirmationId.slice(0, 12)}
                                    </span>
                                  </div>
                                  <div className="mt-3 space-y-1 font-space text-xs text-[#1D0F19]/80">
                                    {prev.items.map((i) => (
                                      <div key={i.dishId} className="flex justify-between">
                                        <span>
                                          {i.quantity}× {i.dishName}
                                        </span>
                                        <span className="font-bold text-[#1D0F19]">₹{i.lineTotal}</span>
                                      </div>
                                    ))}
                                    <div className="flex justify-between border-t-2 border-[#1D0F19] pt-2 text-sm font-bold text-[#1D0F19]">
                                      <span>TOTAL (DEL ₹{prev.deliveryFee} + GST ₹{prev.taxes})</span>
                                      <span>₹{prev.total}</span>
                                    </div>
                                  </div>
                                  <div className="mt-4 flex flex-wrap gap-2.5">
                                    <button
                                      onClick={() => sendMessage(prev.requiresHighValueApproval ? "Yes, I authorize" : "Yes")}
                                      className="stamp-btn inline-flex items-center gap-1.5 bg-[#E83E26] px-5 py-2.5 font-space text-xs font-bold tracking-wider text-[#FFF9EF] uppercase"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      {prev.requiresHighValueApproval ? "Authorize & Place" : "Stamp & Confirm"}
                                    </button>
                                    <button
                                      onClick={() => sendMessage("No")}
                                      className="stamp-btn bg-[#FFF9EF] px-5 py-2.5 font-space text-xs font-bold text-[#1D0F19] uppercase"
                                    >
                                      Cancel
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
                  </motion.div>
                ))}

                {sending && (
                  <div className="genie-sheet space-y-2.5 rounded-sm p-4">
                    <div className="flex items-center gap-3">
                      <GenieOrb size="sm" state="thinking" />
                      <span className="font-space text-xs font-bold text-[#1D0F19] uppercase">
                        {thinkingText || "Genie is scanning kitchens..."}
                      </span>
                    </div>
                    <div className="animate-shimmer-line h-1.5 w-full border border-[#1D0F19]" />
                    {liveTraces.map((tr) => (
                      <div key={tr.id} className="flex items-center gap-2 font-space text-[11px] text-[#1D0F19]/75">
                        {tr.status === "running" ? (
                          <Loader2 className="h-3 w-3 animate-spin text-[#E83E26]" />
                        ) : tr.status === "error" ? (
                          <span className="font-bold text-[#E83E26]">[BLK]</span>
                        ) : (
                          <span className="font-bold text-[#3F7D3A]">[OK!]</span>
                        )}
                        <span className="font-bold">{friendlyToolStatus(tr.tool)}</span>
                        <span className="truncate text-[#1D0F19]/50">— {tr.summary || tr.label}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Tactile ORDER SLIP Composer Console (Zero ChatGPT Pill Clones!) */}
            <div className="border-t-2 border-[#1D0F19] bg-[#F7EBDA] p-3 sm:p-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="mx-auto flex max-w-3xl items-center gap-2 border-2 border-[#1D0F19] bg-[#FFF9EF] p-2 shadow-[5px_5px_0px_#E83E26]"
              >
                <span className="hidden border-r-2 border-dashed border-[#1D0F19]/25 px-2.5 font-space text-[9px] font-bold leading-tight tracking-wider text-[#1D0F19]/55 uppercase sm:block">
                  ORDER<br />SLIP ↵
                </span>
                <VoiceButton
                  disabled={sending}
                  onInterim={(liveText) => {
                    setInput(liveText);
                  }}
                  onTranscript={(transcript) => {
                    setInput(transcript);
                    sendMessage(transcript);
                  }}
                />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Write your craving... e.g. spicy veg under ₹300, no peanuts"
                  className="font-editorial flex-1 bg-transparent px-1.5 text-sm text-[#1D0F19] placeholder:italic placeholder:text-[#1D0F19]/40 focus:outline-none"
                  disabled={sending}
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="stamp-btn flex h-10 shrink-0 items-center gap-1.5 bg-[#E83E26] px-4 font-space text-xs font-bold tracking-wider text-[#FFF9EF] uppercase disabled:opacity-40"
                  aria-label="Send message"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <><span>SEND</span><Send className="h-3.5 w-3.5" /></>}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Tab 2: Browse Restaurants */}
        {activeTab === "browse" && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-5xl space-y-5">
              <div className="grid grid-cols-2 gap-2.5 rounded-3xl border border-[#251321]/10 bg-white p-3.5 shadow-sm sm:grid-cols-6">
                <select value={browseCity} onChange={(e) => setBrowseCity(e.target.value)} className="rounded-xl border border-[#251321]/12 bg-[#FFF4E6] px-2.5 py-2 text-xs font-semibold">
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={browseCuisine} onChange={(e) => setBrowseCuisine(e.target.value)} className="rounded-xl border border-[#251321]/12 bg-[#FFF4E6] px-2.5 py-2 text-xs font-semibold">
                  <option value="">All Cuisines</option>
                  {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={browseDiet} onChange={(e) => setBrowseDiet(e.target.value)} className="rounded-xl border border-[#251321]/12 bg-[#FFF4E6] px-2.5 py-2 text-xs font-semibold">
                  <option value="">Profile Diet</option>
                  {DIETS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <input type="number" placeholder="Max ₹" value={browseMaxPrice} onChange={(e) => setBrowseMaxPrice(e.target.value)} className="rounded-xl border border-[#251321]/12 bg-[#FFF4E6] px-2.5 py-2 text-xs" />
                <input type="number" placeholder="Max ETA (m)" value={browseMaxETA} onChange={(e) => setBrowseMaxETA(e.target.value)} className="rounded-xl border border-[#251321]/12 bg-[#FFF4E6] px-2.5 py-2 text-xs" />
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#251321]/40" />
                  <input placeholder="Dish / Name" value={browseQuery} onChange={(e) => setBrowseQuery(e.target.value)} className="w-full rounded-xl border border-[#251321]/12 bg-[#FFF4E6] py-2 pl-8 pr-2 text-xs" />
                </div>
              </div>

              {browseLoading ? (
                <div className="flex flex-col items-center gap-3 py-16">
                  <GenieOrb size="md" state="thinking" />
                  <p className="font-space text-xs font-bold text-[#251321]/50 uppercase">Finding kitchens...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {browseResults.map((r) => (
                    <div key={r.id} className="ink-card group flex flex-col overflow-hidden rounded-sm">
                      <div className="relative h-40 overflow-hidden border-b-2 border-[#1D0F19]">
                        <img
                          src={getFoodImage(r.matchingDishes?.[0]?.name || "", r.cuisine)}
                          alt={r.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
                        />
                        <span className="absolute right-2.5 top-2.5 border-2 border-[#1D0F19] bg-[#FFD44D] px-2 py-0.5 font-space text-[10px] font-bold text-[#1D0F19]">
                          ★ {r.rating}
                        </span>
                        <span className="rubber-stamp absolute bottom-2.5 left-2.5 bg-[#FFF9EF] text-[#1D0F19]">
                          ~{r.etaMinutes}M
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <p className="font-space text-[10px] font-bold tracking-wider text-[#E83E26] uppercase">
                            {r.cuisine} · {r.city}
                          </p>
                          <h3 className="font-display mt-0.5 text-lg font-extrabold text-[#1D0F19]">{r.name}</h3>
                          <p className="mt-1 line-clamp-2 font-editorial text-xs text-[#1D0F19]/65">{r.description}</p>
                        </div>
                        <button
                          onClick={() => openMenuModal(r.id)}
                          className="stamp-btn mt-4 w-full bg-[#1D0F19] px-4 py-2.5 font-space text-[11px] font-bold tracking-wider text-[#FFD44D] uppercase hover:bg-[#E83E26] hover:text-[#FFF9EF]"
                        >
                          Open Menu ({r.matchingDishes.length} safe) →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Orders */}
        {activeTab === "orders" && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-3xl space-y-4">
              {orders.length === 0 ? (
                <div className="rounded-3xl border border-[#251321]/10 bg-white py-16 text-center">
                  <Package className="mx-auto mb-3 h-10 w-10 text-[#251321]/25" />
                  <p className="font-editorial text-3xl text-[#251321]">No active orders yet</p>
                  <p className="mt-1 text-xs text-[#251321]/55">
                    Confirmed orders stream live kitchen updates right here.
                  </p>
                </div>
              ) : (
                orders.map((o) => <OrderTimeline key={o.id} order={o} onCancel={handleCancelOrder} />)
              )}
            </div>
          </div>
        )}
      </main>

      {/* Right live cart sidebar */}
      <aside className="relative z-10 hidden w-80 shrink-0 border-l border-[#251321]/10 xl:block">{cartPanel}</aside>

      {/* Mobile cart sheet */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#251321]/45 backdrop-blur-xs xl:hidden">
          <div className="relative h-full w-full max-w-sm bg-[#FFF9F2] shadow-2xl">
            <button onClick={() => setMobileCartOpen(false)} className="absolute right-3 top-3 z-10 rounded-full bg-white p-1.5 text-[#251321] shadow">
              <X className="h-4 w-4" />
            </button>
            {cartPanel}
          </div>
        </div>
      )}

      {/* Restaurant Menu Modal */}
      {selectedMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#251321]/55 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] bg-[#FFF4E6] shadow-2xl">
            <div className="relative h-40 overflow-hidden bg-[#251321]">
              <img
                src={getFoodImage(selectedMenu.dishes[0]?.name || "", selectedMenu.restaurant.cuisine)}
                alt={selectedMenu.restaurant.name}
                className="h-full w-full object-cover opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#251321] via-[#251321]/35 to-transparent" />
              <button onClick={() => setSelectedMenu(null)} className="absolute right-4 top-4 rounded-full bg-[#FFF4E6]/90 p-2 text-[#251321]">
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 text-[#FFF4E6]">
                <p className="font-space text-[10px] font-bold tracking-[0.16em] text-[#FFD66B] uppercase">
                  {selectedMenu.restaurant.cuisine} · {selectedMenu.restaurant.city} · ⭐ {selectedMenu.restaurant.rating}
                </p>
                <h3 className="font-editorial text-3xl">{selectedMenu.restaurant.name}</h3>
              </div>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
              {selectedMenu.dishes.map((d) => (
                <div key={d.id} className="flex items-center gap-3 rounded-2xl border border-[#251321]/10 bg-white p-3">
                  <img
                    src={getFoodImage(d.name, selectedMenu.restaurant.cuisine)}
                    alt={d.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-[#251321]">{d.name}</span>
                      <DietBadge vegType={d.vegType} isJain={d.isJainFriendly} />
                      <SpiceDots level={d.spiceLevel} />
                    </div>
                    <p className="mt-0.5 text-xs text-[#251321]/55">
                      ₹{d.price} · ~{d.etaMinutes ?? d.prepTime} min
                      {d.allergens.length > 0 ? ` · Contains: ${d.allergens.join(", ")}` : " · Allergen-free"}
                    </p>
                  </div>
                  <button
                    onClick={() => handleAddToCart(d.id, 1)}
                    disabled={!selectedMenu.restaurant.isOpen || !d.isAvailable}
                    className="shrink-0 rounded-full bg-[#F04B32] px-3.5 py-1.5 font-space text-[11px] font-bold text-[#FFF4E6] uppercase hover:bg-[#d93d26] disabled:opacity-40"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#251321]/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[2rem] bg-[#FFF4E6] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-editorial text-3xl text-[#251321]">Your Preferences</h3>
              <button onClick={() => setProfileOpen(false)} className="rounded-full bg-white p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <label className="font-space mb-1 block text-[10px] font-bold tracking-wider text-[#251321]/60 uppercase">City</label>
                <select value={profCity} onChange={(e) => setProfCity(e.target.value)} className="w-full rounded-xl border border-[#251321]/15 bg-white px-3 py-2 text-sm">
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="font-space mb-1 block text-[10px] font-bold tracking-wider text-[#251321]/60 uppercase">Diet</label>
                <div className="grid grid-cols-2 gap-2">
                  {DIETS.map((d) => (
                    <button
                      key={d}
                      onClick={() => setProfDiet(d)}
                      className={`rounded-xl border px-3 py-2 font-space text-xs font-bold uppercase ${
                        profDiet === d ? "border-[#F04B32] bg-[#F04B32] text-[#FFF4E6]" : "border-[#251321]/15 bg-white text-[#251321]/70"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="font-space mb-1 block text-[10px] font-bold tracking-wider text-[#251321]/60 uppercase">Blocked Allergens</label>
                <div className="flex flex-wrap gap-1.5">
                  {ALLERGENS.map((a) => {
                    const active = profAllergens.includes(a);
                    return (
                      <button
                        key={a}
                        onClick={() =>
                          setProfAllergens((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]))
                        }
                        className={`rounded-full px-3 py-1 font-space text-[11px] font-bold ${
                          active ? "bg-[#F04B32] text-[#FFF4E6]" : "bg-white text-[#251321]/70"
                        }`}
                      >
                        {a}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="font-space mb-1 block text-[10px] font-bold tracking-wider text-[#251321]/60 uppercase">Default Budget (₹)</label>
                <input type="number" value={profBudget} onChange={(e) => setProfBudget(Number(e.target.value))} className="w-full rounded-xl border border-[#251321]/15 bg-white px-3 py-2 text-sm" />
              </div>
              <button onClick={handleSaveProfile} className="w-full rounded-full bg-[#251321] py-3 font-space text-xs font-bold tracking-wider text-[#FFF4E6] uppercase hover:bg-[#F04B32]">
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#251321]/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[2rem] bg-[#FFF4E6] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-editorial text-3xl text-[#251321]">
                {authMode === "login" ? "Welcome back" : "Join Twiggy"}
              </h3>
              <button onClick={() => setAuthModalOpen(false)} className="rounded-full bg-white p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>
            {authError && (
              <div className="mb-3 rounded-xl bg-[#F04B32]/12 px-3 py-2 text-xs font-medium text-[#b82c18]">{authError}</div>
            )}
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === "signup" && (
                <input required placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-[#251321]/15 bg-white px-3.5 py-2.5 text-sm" />
              )}
              <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-[#251321]/15 bg-white px-3.5 py-2.5 text-sm" />
              <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-[#251321]/15 bg-white px-3.5 py-2.5 text-sm" />
              {authMode === "signup" && (
                <div className="grid grid-cols-2 gap-2">
                  <select value={signupCity} onChange={(e) => setSignupCity(e.target.value)} className="rounded-xl border border-[#251321]/15 bg-white px-2.5 py-2 text-xs">
                    {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select value={signupDiet} onChange={(e) => setSignupDiet(e.target.value as UserInfo["diet"])} className="rounded-xl border border-[#251321]/15 bg-white px-2.5 py-2 text-xs">
                    {DIETS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              )}
              <button type="submit" disabled={authLoading} className="w-full rounded-full bg-[#F04B32] py-3 font-space text-xs font-bold tracking-wider text-[#FFF4E6] uppercase hover:bg-[#d93d26] disabled:opacity-50">
                {authLoading ? "Please wait..." : authMode === "login" ? "Sign In" : "Create Account"}
              </button>
            </form>
            <div className="mt-4 flex items-center justify-between text-xs text-[#251321]/65">
              <button onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")} className="font-bold text-[#F04B32] hover:underline">
                {authMode === "login" ? "Create account" : "Sign in instead"}
              </button>
              <button onClick={() => handleQuickDemo("veg", ["peanut"], "Bengaluru")} className="font-bold text-[#251321] hover:underline">
                Quick Demo Session →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
