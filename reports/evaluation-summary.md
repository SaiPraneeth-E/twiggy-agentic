# Twiggy Genie Evaluation Summary

- **Executed At:** 2026-12-27T18:11:26.834Z
- **Agent Engine:** `local-mcp-agent` (real MCP tool calls via `InMemoryTransport`)
- **Intents Run:** 40 / 40

| Metric | Result |
| :--- | :--- |
| TASK SUCCESS RATE | **100%** (40/40) |
| CONSTRAINT VIOLATIONS | **0** |
| ALLERGEN VIOLATIONS | **0** |
| DIET VIOLATIONS | **0** |
| BUDGET VIOLATIONS | **0** |
| AVERAGE TOOL CALLS | **1.48** |
| AVERAGE LATENCY | **30 ms** |
| EST. TOKEN USAGE | 2296 in / 4432 out |
| EST. LLM COST | **₹0** |

## Failed Cases (0)
None — all 40 evaluated intents passed every constraint and safety check.

## Per-Intent Results
| # | City | Diet | Allergens | Tools | Latency | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Bengaluru | veg | peanut | 3 | 152ms | PASS |
| 2 | Mumbai | jain | none | 3 | 64ms | PASS |
| 3 | Chennai | nonveg | shellfish | 1 | 32ms | PASS |
| 4 | Delhi | veg | none | 0 | 3ms | PASS |
| 5 | Pune | veg | none | 2 | 48ms | PASS |
| 6 | Bengaluru | nonveg | peanut | 1 | 18ms | PASS |
| 7 | Bengaluru | veg | dairy | 1 | 41ms | PASS |
| 8 | Mumbai | nonveg | none | 3 | 50ms | PASS |
| 9 | Delhi | jain | gluten | 1 | 22ms | PASS |
| 10 | Hyderabad | veg | soy | 2 | 28ms | PASS |
| 11 | Pune | veg | none | 1 | 11ms | PASS |
| 12 | Chennai | nonveg | egg | 1 | 28ms | PASS |
| 13 | Bengaluru | veg | tree_nut | 1 | 12ms | PASS |
| 14 | Mumbai | veg | dairy | 1 | 25ms | PASS |
| 15 | Delhi | nonveg | none | 2 | 31ms | PASS |
| 16 | Hyderabad | jain | gluten | 1 | 32ms | PASS |
| 17 | Pune | veg | soy | 2 | 34ms | PASS |
| 18 | Chennai | veg | none | 1 | 6ms | PASS |
| 19 | Bengaluru | nonveg | egg | 1 | 24ms | PASS |
| 20 | Mumbai | veg | tree_nut | 2 | 32ms | PASS |
| 21 | Delhi | veg | dairy | 1 | 23ms | PASS |
| 22 | Hyderabad | nonveg | none | 3 | 56ms | PASS |
| 23 | Pune | jain | gluten | 1 | 27ms | PASS |
| 24 | Chennai | veg | soy | 2 | 33ms | PASS |
| 25 | Bengaluru | veg | none | 1 | 6ms | PASS |
| 26 | Mumbai | nonveg | egg | 1 | 25ms | PASS |
| 27 | Delhi | veg | tree_nut | 1 | 9ms | PASS |
| 28 | Hyderabad | veg | dairy | 1 | 23ms | PASS |
| 29 | Pune | nonveg | none | 2 | 26ms | PASS |
| 30 | Chennai | jain | gluten | 1 | 22ms | PASS |
| 31 | Bengaluru | veg | soy | 2 | 31ms | PASS |
| 32 | Mumbai | veg | none | 1 | 8ms | PASS |
| 33 | Delhi | nonveg | egg | 1 | 25ms | PASS |
| 34 | Hyderabad | veg | tree_nut | 2 | 24ms | PASS |
| 35 | Pune | veg | dairy | 1 | 26ms | PASS |
| 36 | Chennai | nonveg | none | 3 | 53ms | PASS |
| 37 | Bengaluru | jain | gluten | 1 | 21ms | PASS |
| 38 | Mumbai | veg | soy | 2 | 28ms | PASS |
| 39 | Delhi | veg | none | 1 | 6ms | PASS |
| 40 | Hyderabad | nonveg | egg | 1 | 24ms | PASS |