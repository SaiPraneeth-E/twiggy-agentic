# Twiggy Genie — API & MCP Reference

OpenAPI 3.0 spec is served live at `GET /api/openapi.json`.

## REST Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| GET | `/api/health` | No | Service status, dataset counts, MCP tool list |
| POST | `/api/eval/token` | No | Create fresh test user with `{ diet, allergens, city, budget }`, returns `{ token, user }` |
| POST | `/api/auth/signup` | No | Register user and return Bearer JWT |
| POST | `/api/auth/login` | No | Login with email/password and return Bearer JWT |
| POST | `/api/auth/logout` | No | Client logout acknowledgement |
| GET | `/api/auth/me` | Bearer | Current user profile & addresses |
| PUT | `/api/profile` | Bearer | Update city, diet, allergens, budget |
| GET/POST | `/api/addresses` | Bearer | List or add delivery addresses |
| GET | `/api/restaurants` | Optional | Search open restaurants with `city`, `cuisine`, `diet`, `maxPrice`, `minRating`, `maxETA`, `spiceLevel`, `allergens`, `q` |
| GET | `/api/restaurants/:id/menu` | Optional | Restaurant info and menu with ETA & safety counts |
| GET | `/api/cart` | Bearer | View current cart & pricing |
| POST | `/api/cart/items` | Bearer | Add `{ dishId, quantity }` (validates diet, allergens, availability, open status) |
| PATCH | `/api/cart/items/:itemId` | Bearer | Update `{ quantity }` |
| DELETE | `/api/cart/items/:itemId` | Bearer | Remove item |
| DELETE | `/api/cart` | Bearer | Clear cart |
| POST | `/api/orders/preview` | Bearer | Generate single-use `confirmationId` and order snapshot |
| POST | `/api/orders` | Bearer | Atomically place order with `{ confirmationId, acknowledgeHighValue? }` |
| GET | `/api/orders` | Bearer | List user orders |
| GET | `/api/orders/:id` | Bearer | Track order status & history |
| POST | `/api/orders/:id/cancel` | Bearer | Cancel eligible order |
| GET | `/api/orders/:id/stream` | Bearer | Server-Sent Events live status stream |
| GET/POST | `/api/chat/sessions` | Bearer | List or create Genie chat sessions |
| GET | `/api/chat/sessions/:id` | Bearer | Get full chat history with tool traces & cards |
| POST | `/api/chat/stream` | Bearer | Stream Genie AI response & real MCP tool traces via SSE |

## Remote MCP Endpoint (`POST /mcp`)

- **Transport:** Streamable HTTP (`@modelcontextprotocol/sdk`)
- **Auth:** `Authorization: Bearer <token>` (from `/api/eval/token` or `/api/auth/login`)
- **Tools (exact 8 names):**
  1. `search_restaurants`
  2. `get_menu`
  3. `add_to_cart`
  4. `view_cart`
  5. `preview_order`
  6. `place_order`
  7. `track_order`
  8. `cancel_order`

### Example Token + MCP Call

```bash
curl -X POST http://localhost:4000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet":"veg","allergens":["peanuts"],"city":"Bengaluru","budget":500}'

curl -X POST http://localhost:4000/mcp \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```
