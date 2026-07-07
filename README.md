# 📐 System Design Grimoire

A browser game that drills **senior-level system design interviews** into memory with real spaced repetition — the third game in the family ([terminal-skills-game](https://github.com/YouMKim/terminal-skills-game), [leetcode-pattern-practice](https://github.com/YouMKim/leetcode-pattern-practice)).

**104 concepts · 17 worlds · 5 exercise types · FSRS scheduling · Google sign-in with cross-device sync.** No build step, no dependencies.

## How it works

1. **Learn** a concept from its card: the one-line "reach for this when…", a reproducible template (pseudo-code, checklist, or formula), the ✅ pros / ⚠️ cons tradeoff, senior-level gotchas, and the classic interview questions it shows up in.
2. A practice rep starts its **FSRS clock** (Anki-family scheduling, ~90% retention target).
3. Due concepts return as rotating exercises — **every other rep is a full type-from-memory reproduction**:
   - ⌨️ **Cloze** — the template with every key term blanked
   - 🧩 **Parsons** — the lines shuffled; restore the order
   - 🔥 **Type the whole template** — reproduce it cold (the estimation formulas, the cache-aside flow, the Raft rules)
   - ❓ **Quiz** — tradeoff and failure-mode questions
   - 🔍 **Which concept?** — a requirement cue → pick the right pattern
4. **🔥 Drill modes** (ungraded): hammer one template in a loop, or a whole world back-to-back before an interview.
5. Objective grading: clean & fast = Easy · clean = Good · retry/hint = Hard · miss = Again (returns same session).

## The curriculum

**The Fundamentals:**
| World | Concepts |
|---|---|
| 📏 Estimation & Numbers | latency ladder · powers & sizes · DAU→QPS math · storage math · bandwidth & 80/20 · cloud cost instincts |
| 🧭 The Interview Framework | requirements interrogation · estimation that earns minutes · API contracts · the high-level pass · deep dives & the senior close |
| 🗄️ Storage Choices | SQL vs NoSQL · NoSQL taxonomy · indexes · LSM vs B-tree · blob + metadata · **ACID & isolation levels** · connection pooling · denormalization · query-first modeling |
| 🔁 Replication & Consistency | leader-follower · quorums (W+R>N) · CAP/PACELC per feature · consistency spectrum · failover traps · multi-region active-active |
| 🧩 Partitioning & Scaling | up vs out · sharding strategies · consistent hashing · hot keys · online resharding |

**The Building Blocks:**
| World | Concepts |
|---|---|
| ⚡ Caching | cache-aside · write-through/back/around · eviction & TTL · **stampede** · CDN · Redis toolbox · local vs distributed tiers |
| 📨 Queues & Streaming | why queues · Kafka model · delivery semantics · retries & DLQ · backpressure · webhook delivery |
| 🌐 Networking & APIs | L4/L7 balancing · DNS/anycast · REST vs gRPC vs GraphQL · WebSocket vs SSE · API gateway · TCP/UDP/QUIC |
| 🛡️ Reliability | rate-limiting algorithms · circuit breaker · timeouts/retries/idempotency · shedding & bulkheads · nines & SLOs · observability · safe deploys |
| 🔐 Auth & Security | sessions vs JWT · OAuth/OIDC · request signing · encryption & secrets · edge protection · RBAC/ABAC & tenancy |
| 🏗️ Architecture & Compute | monolith vs microservices · VM/container/serverless · autoscaling & headroom · proxies & service mesh · cells & shuffle sharding |

**The Deep Cuts:**
| World | Concepts |
|---|---|
| 🧮 Distributed Primitives | Snowflake IDs · locks & fencing · Raft/leader election · clocks vs versions · gossip & failure detection · 2PC vs sagas + outbox |
| 🔎 Search & Specialized Storage | inverted index · typeahead · geospatial · bloom/HLL · time-series · heavy hitters (count-min) · vector search |
| 📊 Data & Analytics | batch vs stream · CDC · event sourcing & CQRS · OLTP/OLAP columnar · windows & watermarks |

**The Arena (case-study key pointers):**
| World | Concepts |
|---|---|
| 🏟️ Classic Systems I | URL shortener · news-feed fan-out · chat · notifications · rate limiter · job scheduler |
| 🏆 Classic Systems II | video platform · web crawler · ride matching · ticket booking · collaborative editing · file sync (Dropbox) · payments & ledger |
| 🏗 Classic Systems III: Infra | distributed cache · Dynamo-style KV store · ad click aggregator · metrics system · stock exchange |

## Play

**Hosted:** https://youmkim.github.io/systen-design-practice/ (auto-deployed from `main`, tests gate the deploy)

**Locally:**
```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

## Cloud sync

Auth-first via Supabase (Google sign-in shared with the sibling apps): progress merges across devices, guarded by Row-Level Security (`supabase/schema.sql`, table `sysdesign_saves`). "Continue as guest" keeps progress device-local.

## Tests

```sh
node tests/smoke.mjs      # engine + full content validation (~850 checks)
node tests/dom-smoke.mjs  # end-to-end learn/review/drill flows
```

Adding a concept = one object in `js/content/*.js`, schema-validated in CI.
