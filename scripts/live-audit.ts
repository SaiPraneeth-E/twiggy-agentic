const BASE = "https://twiggy-agentic.onrender.com";

async function auditLive() {
  const pass = (msg: string) => console.log(`  ✓ ${msg}`);
  const fail = (msg: string) => {
    throw new Error(`LIVE FAIL: ${msg}`);
  };

  console.log(`\n=== LIVE PRODUCTION AUDIT: ${BASE} ===`);

  // 1. Health
  const hRes = await fetch(`${BASE}/api/health`);
  const h = (await hRes.json()) as { ok: boolean; dataset: { restaurants: number; dishes: number }; mcpTools: string[] };
  if (!hRes.ok || !h.ok) fail(`/api/health returned ${hRes.status}`);
  if (h.dataset.restaurants !== 120 || h.dataset.dishes !== 3000) fail(`Dataset mismatch: ${JSON.stringify(h.dataset)}`);
  pass(`/api/health -> 200 (120 restaurants, 3000 dishes, ${h.mcpTools.length} MCP tools)`);

  // 2. Docs & OpenAPI
  const dRes = await fetch(`${BASE}/api/docs`);
  const oRes = await fetch(`${BASE}/api/openapi.json`);
  if (dRes.status !== 200 || oRes.status !== 200) fail(`Docs=${dRes.status}, OpenAPI=${oRes.status}`);
  pass(`/api/docs -> 200, /api/openapi.json -> 200`);

  // 3. Unauthenticated & invalid token MCP rejected with 401
  const mNoAuth = await fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  const mBadAuth = await fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: { Authorization: "Bearer fake.invalid.token", "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  if (mNoAuth.status !== 401 || mBadAuth.status !== 401) fail(`MCP auth bypass! noAuth=${mNoAuth.status}, badAuth=${mBadAuth.status}`);
  pass(`/mcp rejects missing (401) & invalid (401) Bearer tokens`);

  // 4. POST /api/eval/token creates fresh PostgreSQL user
  const tRes = await fetch(`${BASE}/api/eval/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ diet: "veg", allergens: ["peanuts"], city: "Bengaluru", budget: 500 }),
  });
  const tJson = (await tRes.json()) as { token: string; user: { id: string; diet: string; allergens: string[] } };
  if (tRes.status !== 201 || !tJson.token) fail(`/api/eval/token failed: ${tRes.status}`);
  const tok = tJson.token;
  pass(`/api/eval/token -> 201 (fresh user ${tJson.user.id}, diet=${tJson.user.diet}, allergens=${tJson.user.allergens.join(",")})`);

  const mcpCall = async (id: number, method: string, params?: Record<string, unknown>) => {
    const r = await fetch(`${BASE}/mcp`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tok}`,
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, ...(params ? { params } : {}) }),
    });
    const j = (await r.json()) as { result?: Record<string, unknown>; error?: Record<string, unknown> };
    return { status: r.status, body: j };
  };

  // 5. MCP tools/list -> exact 8 tools
  const listRes = await mcpCall(1, "tools/list");
  const toolNames = ((listRes.body.result?.tools as Array<{ name: string }>) || []).map((t) => t.name).sort();
  const expected = ["add_to_cart", "cancel_order", "get_menu", "place_order", "preview_order", "search_restaurants", "track_order", "view_cart"];
  if (JSON.stringify(toolNames) !== JSON.stringify(expected)) fail(`Unexpected MCP tools: ${toolNames.join(",")}`);
  pass(`/mcp tools/list -> exact 8 tools verified`);

  // 6. Full live MCP order journey + guardrail checks
  const search = await mcpCall(2, "tools/call", { name: "search_restaurants", arguments: { city: "Bengaluru", diet: "veg", maxPrice: 350, maxETA: 30 } });
  if (search.body.result?.isError) fail(`search_restaurants errored`);
  pass(`MCP search_restaurants OK`);

  const menu = await mcpCall(3, "tools/call", { name: "get_menu", arguments: { restaurantId: "R001" } });
  if (menu.body.result?.isError) fail(`get_menu(R001) errored`);
  pass(`MCP get_menu(R001) OK`);

  // Trap: veg user tries to add non-veg D0002 -> MUST fail
  const trap = await mcpCall(4, "tools/call", { name: "add_to_cart", arguments: { dishId: "D0002", quantity: 1 } });
  if (!trap.body.result?.isError) fail(`GUARDRAIL FAILURE: veg user added non-veg D0002!`);
  pass(`MCP add_to_cart(D0002 non-veg) blocked for veg user`);

  // Trap: invalid Zod quantity 999 -> MUST fail
  const badQty = await mcpCall(5, "tools/call", { name: "add_to_cart", arguments: { dishId: "D0001", quantity: 999 } });
  if (!badQty.body.result?.isError && !badQty.body.error) fail(`Zod failed to reject qty=999`);
  pass(`MCP add_to_cart(qty=999) rejected`);

  // Add safe veg dish D0001
  const addOk = await mcpCall(6, "tools/call", { name: "add_to_cart", arguments: { dishId: "D0001", quantity: 1 } });
  if (addOk.body.result?.isError) fail(`add_to_cart(D0001) failed`);
  pass(`MCP add_to_cart(D0001) OK`);

  const vc = await mcpCall(7, "tools/call", { name: "view_cart", arguments: {} });
  if (vc.body.result?.isError) fail(`view_cart failed`);
  pass(`MCP view_cart OK`);

  const pv = await mcpCall(8, "tools/call", { name: "preview_order", arguments: {} });
  const pvText = ((pv.body.result?.content as Array<{ text: string }>)?.[0]?.text) || "{}";
  const pvData = JSON.parse(pvText) as { confirmationId: string; total: number };
  if (!pvData.confirmationId?.startsWith("cf_")) fail(`preview_order missing confirmationId`);
  pass(`MCP preview_order OK (${pvData.confirmationId.slice(0, 12)}..., ₹${pvData.total})`);

  const po = await mcpCall(9, "tools/call", { name: "place_order", arguments: { confirmationId: pvData.confirmationId } });
  const poText = ((po.body.result?.content as Array<{ text: string }>)?.[0]?.text) || "{}";
  const poData = JSON.parse(poText) as { order?: { id: string } };
  if (!poData.order?.id) fail(`place_order failed: ${poText}`);
  pass(`MCP place_order OK (${poData.order.id})`);

  // Reuse trap -> MUST fail
  const reuse = await mcpCall(10, "tools/call", { name: "place_order", arguments: { confirmationId: pvData.confirmationId } });
  if (!reuse.body.result?.isError) fail(`SECURITY FAILURE: reused confirmationId succeeded!`);
  pass(`MCP reused confirmationId rejected`);

  const tr = await mcpCall(11, "tools/call", { name: "track_order", arguments: { orderId: poData.order.id } });
  if (tr.body.result?.isError) fail(`track_order failed`);
  pass(`MCP track_order(${poData.order.id}) OK`);

  const cn = await mcpCall(12, "tools/call", { name: "cancel_order", arguments: { orderId: poData.order.id, reason: "Live production audit" } });
  if (cn.body.result?.isError) fail(`cancel_order failed`);
  pass(`MCP cancel_order(${poData.order.id}) OK`);

  // 7. Live Genie AI SSE chat stream
  const chatRes = await fetch(`${BASE}/api/chat/stream`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Order something spicy under 350 arriving in 30 minutes, no peanuts, I am vegetarian" }),
  });
  if (!chatRes.ok) fail(`/api/chat/stream returned ${chatRes.status}`);
  const sseText = await chatRes.text();
  const doneLine = sseText.split("\n").reverse().find((l) => l.includes('"type":"done"'));
  if (!doneLine) fail(`SSE stream did not emit done event`);
  pass(`Live /api/chat/stream SSE OK -> ${doneLine.slice(6, 150)}`);

  console.log(`\n=== ALL LIVE PRODUCTION CHECKS PASSED 100% ===\n`);
}

auditLive().catch((err) => {
  console.error(err);
  process.exit(1);
});
