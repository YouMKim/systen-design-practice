// World: Caching

export const CACHING_TRICKS = [
  {
    id: 'caching/cache-aside',
    name: 'Cache-aside (lazy loading)',
    when: 'Read-heavy data where a short staleness window is acceptable — the default pattern',
    code: [
      'read(key):',
      '  val = cache.get(key)',
      '  if val is None:                    # miss',
      '    val = {{db.read(key)}}',
      '    cache.set(key, val, ttl={{300}})   # populate on the way out',
      '  return val',
      'write(key, val):',
      '  db.write(key, val)',
      '  cache.{{delete}}(key)               # invalidate — do NOT set',
    ],
    trade: {
      pros: 'Only requested data gets cached; cache death ≠ outage (just slow)',
      cons: 'Miss penalty + a staleness window between write and next read',
    },
    gotchas: [
      'Invalidate (delete) on write instead of set — two racing writers can strand a stale SET forever',
      'TTL is the safety net for missed invalidations — everything gets one',
      'State the hit-rate assumption: "at 90% hits the DB sees 10% of reads"',
    ],
    quiz: [
      {
        q: 'On write, why DELETE the cache key rather than SET the new value?',
        options: [
          'Deletes are faster',
          'Racing writers can interleave so the cache keeps an older value forever',
          'SET is not atomic',
          'To save memory',
        ],
        answer: 1,
        why: 'Write A→B racing on DB and cache can leave cache=A, DB=B until TTL. Delete sidesteps it.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Design Instagram', diff: 'M' },
    ],
  },
  {
    id: 'caching/write-strategies',
    name: 'Write-through / back / around',
    when: 'Deciding what happens to the cache when data changes',
    code: [
      'write-through: write cache + DB {{synchronously}}',
      '  → always-fresh reads, slower writes',
      'write-back: write cache, flush DB {{async}}',
      '  → fastest writes, data-loss risk on crash (counters, not money)',
      'write-around: write DB only, cache fills on next {{read}}',
      '  → best for write-once / rarely-read data',
    ],
    trade: {
      pros: 'Naming the right variant per data type is an easy senior signal',
      cons: 'Write-back needs replication/WAL in the cache tier to be safe',
    },
    gotchas: [
      'Write-back is how view-counters survive 1M writes/s — batch flush every N seconds',
      'Write-through pairs with read-through libraries for coherence-by-construction',
      'Ask of every datum: "what breaks if the cache dies mid-flight?" — that picks the strategy',
    ],
    quiz: [
      {
        q: 'View counts incrementing 100k/s with tolerable loss want…',
        options: ['Write-through', 'Write-back (buffered flush)', 'Write-around', 'No cache'],
        answer: 1,
        why: 'Absorb the write storm in memory, flush aggregates — losing a few seconds of counts is fine.',
      },
    ],
    cases: [
      { title: 'Design YouTube', diff: 'H' },
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
      { title: 'Design a Leaderboard', diff: 'M' },
    ],
  },
  {
    id: 'caching/eviction-ttl',
    name: 'Eviction & TTL discipline',
    when: 'The cache is full, or you must bound staleness — the two forcing functions',
    code: [
      'eviction: {{LRU}} default · LFU for stable popularity · random is fine at scale',
      'TTL on EVERYTHING — infinite keys become {{zombies}} after missed invalidations',
      'add {{jitter}} to TTLs: ttl = base ± rand(10%) — avoids synchronized expiry',
      'memory bound → eviction policy · staleness bound → TTL: different jobs',
      'negative caching: cache "not found" briefly ({{30}}s) to stop miss storms',
    ],
    trade: {
      pros: 'TTL+jitter+negative-caching covers most cache bugs before they exist',
      cons: 'Tight TTLs shift load back to the DB — hit rate is the budget',
    },
    gotchas: [
      'Negative caching is the forgotten one — "user not found" hammered 10k/s still melts the DB',
      'LRU dies on scans (one crawl evicts the working set) — mention scan resistance',
      'Redis maxmemory-policy allkeys-lru is the practical answer to "what do you configure?"',
    ],
    quiz: [
      {
        q: 'Thousands of keys expiring at the same instant causes…',
        options: [
          'Nothing — Redis handles it',
          'A synchronized stampede of DB reads (fix: TTL jitter)',
          'Memory leaks',
          'Faster reads',
        ],
        answer: 1,
        why: 'Deploy-time SETs share a death-time; jitter de-synchronizes the herd.',
      },
    ],
    cases: [
      { title: 'Design a Distributed Cache', diff: 'M' },
      { title: 'Design Yelp', diff: 'M' },
      { title: 'Design a News Feed', diff: 'M' },
    ],
  },
  {
    id: 'caching/stampede',
    name: 'Cache stampede (thundering herd)',
    when: 'A hot key expires and 10,000 concurrent requests all charge the database',
    code: [
      'single-flight / per-key {{lock}}: ONE request rebuilds, others wait or serve stale',
      'TTL {{jitter}}: de-synchronize expirations',
      'early refresh: probabilistically rebuild {{before}} expiry on hot keys',
      'serve-stale-while-revalidate: return old value, refresh in background',
      'cold start: {{warm}} the cache before taking traffic',
    ],
    trade: {
      pros: 'The classic deep-dive question — a layered answer closes it',
      cons: 'Locks add latency on the unlucky request; stale-serving trades freshness',
    },
    gotchas: [
      'This question is nearly guaranteed after you draw a cache — rehearse the four fixes',
      'The same herd hits on deploy/restart — cache warming is part of the answer',
      'Redis single-flight: SET lock NX PX; losers poll or serve stale',
    ],
    quiz: [
      {
        q: '"What happens when your hottest key expires under load?" — the strongest answer leads with…',
        options: [
          'Add more DB replicas',
          'Per-key single-flight rebuild + TTL jitter + stale-while-revalidate',
          'Longer TTLs everywhere',
          'Bigger cache',
        ],
        answer: 1,
        why: 'One rebuilder + desynchronized expiry + graceful staleness — defense in depth.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design Ticketmaster', diff: 'H' },
      { title: 'Design a Distributed Cache', diff: 'M' },
    ],
  },
  {
    id: 'caching/cdn',
    name: 'CDN & edge caching',
    when: 'Static assets, media, or any cacheable response consumed far from your origin',
    code: [
      'content cached at edge {{POPs}} near users — origin only on miss',
      'control via {{Cache-Control}} headers (max-age, s-maxage, immutable)',
      'invalidate by VERSIONING urls: /app.{{hash}}.js — purge APIs are slow/limited',
      'private media: {{signed URLs}} with expiry',
      'dynamic too: whole-page or API caching for anonymous traffic',
    ],
    trade: {
      pros: 'Offloads the majority of bandwidth and slashes global latency',
      cons: 'Invalidation and private content need explicit design',
    },
    gotchas: [
      'Versioned URLs make "how do you invalidate the CDN?" trivial — never rely on purges',
      'Quantify offload: "95% of bytes from edge → origin egress drops 20×"',
      'Video = CDN by definition (segments are static files — see the streaming card)',
    ],
    quiz: [
      {
        q: 'The cleanest CDN invalidation strategy is…',
        options: [
          'Purge API on every deploy',
          'Short TTLs on everything',
          'Content-hashed URLs — new content is a new URL, cached forever',
          'Restart the CDN',
        ],
        answer: 2,
        why: 'Immutable versioned assets never need invalidating — the URL is the version.',
      },
    ],
    cases: [
      { title: 'Design YouTube', diff: 'H' },
      { title: 'Design Instagram', diff: 'M' },
      { title: 'Design a CDN', diff: 'M' },
    ],
  },
  {
    id: 'caching/redis-toolbox',
    name: 'Redis pattern toolbox',
    when: 'You said "we’ll use Redis" — now name the exact structure per job',
    code: [
      'counters: {{INCR}} (atomic) · rate limits: INCR + EXPIRE',
      'leaderboard: {{sorted set}} — ZADD score, ZREVRANGE top-k, ZRANK position',
      'session store: hash per user + TTL',
      'distributed lock: SET key holder {{NX PX}} ttl (+ fencing for correctness)',
      'queues: lists/streams · presence: key w/ TTL heartbeat · pub/sub: {{fire-and-forget}}',
    ],
    trade: {
      pros: 'Concrete structures beat "put it in Redis" hand-waving',
      cons: 'Single-threaded per shard; big keys and hot keys still hurt',
    },
    gotchas: [
      'Sorted-set leaderboard is a complete interview answer in one structure — know ZADD/ZRANK cold',
      'Redis pub/sub does NOT persist — miss it if you’re offline; use Streams/Kafka when it matters',
      'Say the memory math: 100M user sessions × 1 KB = 100 GB — shard or trim',
    ],
    quiz: [
      {
        q: 'Real-time game leaderboard with ranks — which Redis structure?',
        options: ['Hash', 'List', 'Sorted set (ZSET)', 'Set'],
        answer: 2,
        why: 'ZADD/ZRANK/ZRANGE give O(log n) scored inserts and instant rank queries.',
      },
    ],
    cases: [
      { title: 'Design a Leaderboard', diff: 'M' },
      { title: 'Design a Rate Limiter', diff: 'M' },
      { title: 'Design WhatsApp presence', diff: 'M' },
    ],
  },
  {
    id: 'caching/cache-tiers',
    name: 'Cache tiers: local vs distributed',
    when: 'One Redis hop is still 1 ms — sometimes you need nanoseconds, or Redis needs relief',
    code: [
      'L1: {{in-process}} memory (map/Caffeine) — ns access, per-instance,',
      '  small, and {{inconsistent}} across the fleet (each pod its own copy)',
      'L2: {{Redis/memcached}} — ms access, shared, bigger, one source',
      'L1 for: hot configs, feature flags, top-{{100}} celebrity objects',
      'invalidation for L1: short TTLs (seconds) or a {{pub/sub}} broadcast bust',
      'browser/CDN above, DB below — count your cache LAYERS out loud',
    ],
    trade: {
      pros: 'L1 absorbs the hottest keys for free and shields Redis from hot-key melt',
      cons: 'N pods = N possibly-different L1 values — bound the staleness window explicitly',
    },
    gotchas: [
      'The hot-key endgame: when one Redis key takes 500k reads/s, per-pod L1 with a 1-2 s TTL is THE fix',
      'State the layers when asked "where is this cached?" — browser → CDN → L1 → L2 → DB buffer pool',
      'Feature flags are the canonical L1 case: read every request, changed rarely, seconds of staleness fine',
    ],
    quiz: [
      {
        q: 'A single celebrity-profile key overwhelming Redis is best absorbed by…',
        options: [
          'A bigger Redis box',
          'Per-instance in-process caches with a short TTL in front of Redis',
          'Moving it to the database',
          'Longer Redis TTLs',
        ],
        answer: 1,
        why: 'The fleet answers from local memory; Redis sees one read per pod per TTL instead of the world.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a Feature Flag Service', diff: 'M' },
      { title: 'Design a Configuration Service', diff: 'M' },
    ],
  },
];
