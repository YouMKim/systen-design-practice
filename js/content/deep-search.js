// World: Search & Specialized Storage

export const SEARCH_TRICKS = [
  {
    id: 'search/inverted-index',
    name: 'Inverted index',
    when: 'Text search over millions of documents — LIKE %term% will never survive',
    code: [
      'term → {{posting list}} of doc ids (sorted)',
      'query = intersect/union posting lists',
      'rank by {{TF-IDF}} / BM25 (term rarity × frequency)',
      'kept in sync from the DB via {{CDC}} — search is a replica,',
      '  the database stays the source of {{truth}}',
      'near-real-time: docs visible after refresh (~1 s), not instantly',
    ],
    trade: {
      pros: 'Sub-second relevance-ranked search over huge corpora',
      cons: 'Eventually consistent replica; reindexing is a batch project',
    },
    gotchas: [
      '"Just use Elasticsearch" needs the follow-through: HOW it stays in sync (CDC) and what happens when it lags',
      'ES is not a primary store — losing it should mean reindexing, not data loss',
      'Sharding by document; queries scatter-gather across shards — deep pagination hurts',
    ],
    quiz: [
      {
        q: 'An inverted index maps…',
        options: [
          'Doc id → its terms',
          'Term → the sorted list of documents containing it',
          'Query → cached results',
          'User → their documents',
        ],
        answer: 1,
        why: 'Inverting doc→terms into term→docs is what makes lookup O(terms), not O(corpus).',
      },
    ],
    cases: [
      { title: 'Design Twitter Search', diff: 'M' },
      { title: 'Design Yelp', diff: 'M' },
      { title: 'Design a Log Search System', diff: 'M' },
    ],
  },
  {
    id: 'search/typeahead',
    name: 'Typeahead / autocomplete',
    when: 'Suggestions under 100 ms for every keystroke at massive QPS',
    code: [
      'trie where each node CACHES its top-{{k}} completions',
      '→ lookup = walk the prefix, return the {{precomputed}} list: O(prefix)',
      'build offline (daily batch from query logs) + overlay {{trending}} deltas',
      'shard by prefix range · replicate hot shards',
      'client: {{debounce}} ~150 ms + cancel stale requests',
    ],
    trade: {
      pros: 'Precomputation turns the hardest latency budget into a hash-walk',
      cons: 'Freshness lags the batch; trending overlay adds a second path',
    },
    gotchas: [
      'The insight to say out loud: top-k is PRECOMPUTED per node, not searched at query time',
      'QPS math: every keystroke is a query — 10× your search volume',
      'Personalization: re-rank the cached top-k client/edge-side, don’t explode the trie',
    ],
    quiz: [
      {
        q: 'Typeahead latency stays low because…',
        options: [
          'Tries are small',
          'Each prefix node already stores its top-k answers — zero search at query time',
          'CDNs cache everything',
          'Queries are batched',
        ],
        answer: 1,
        why: 'All the work moved offline; the query path is a pointer walk + return.',
      },
    ],
    cases: [
      { title: 'Design Typeahead', diff: 'M' },
      { title: 'Design Google Search suggestions', diff: 'M' },
      { title: 'Design a Search Bar', diff: 'E' },
    ],
  },
  {
    id: 'search/geospatial',
    name: 'Geospatial indexing',
    when: '"Find things near me" — lat/lon needs a spatial index, not two B-trees',
    code: [
      'geohash: encode lat/lon → base32 string; shared {{prefix}} ≈ nearby',
      'quadtree: recursively split cells until ≤ K points each',
      'query: target cell + {{8 neighbors}} (prefix match misses edge-adjacent points!)',
      'moving objects: {{in-memory}} grid per city, updated every ~4 s',
      'name-drops: PostGIS · Redis GEO · Uber {{H3}} / Google S2',
    ],
    trade: {
      pros: 'Turns 2-D nearness into 1-D prefix/tree operations',
      cons: 'Cell-boundary effects; non-uniform density needs adaptive cells',
    },
    gotchas: [
      'The 8-neighbors detail is the depth check — two points can touch across a cell edge with different prefixes',
      'Static places (restaurants) → DB index; moving drivers → memory grid + periodic writes',
      'Ranking is by ETA, not raw distance, in ride-hailing — say it for Uber',
    ],
    quiz: [
      {
        q: 'Why must a geohash range query also check the 8 neighbor cells?',
        options: [
          'For redundancy',
          'Nearby points across a cell boundary share NO prefix',
          'Geohashes collide',
          'To balance load',
        ],
        answer: 1,
        why: 'Proximity ≠ prefix at boundaries — the classic geohash trap.',
      },
    ],
    cases: [
      { title: 'Design Uber', diff: 'H' },
      { title: 'Design Yelp', diff: 'M' },
      { title: 'Design Find My Friends', diff: 'M' },
    ],
  },
  {
    id: 'search/bloom-hll',
    name: 'Bloom filters & HyperLogLog',
    when: 'Set membership or distinct-counting at scales where exact answers cost too much',
    code: [
      'bloom filter: "definitely {{not}} present" or "probably present"',
      '  ~{{10 bits}}/key → 1% false positives · no deletes (counting variant exists)',
      'uses: skip SSTable reads (LSM), crawler seen-{{URLs}}, username-taken pre-check',
      'HyperLogLog: distinct count in ~{{12 KB}} at ±2% (Redis PFADD/PFCOUNT)',
      'uses: unique views/visitors per video/day',
    ],
    trade: {
      pros: 'Kilobytes doing the work of gigabytes, at known error rates',
      cons: 'Probabilistic — never for correctness-critical membership',
    },
    gotchas: [
      'Direction matters: bloom filters never lie about ABSENCE — that is the side you build on',
      '"Count unique viewers of 100M videos" — HLL per video is the expected answer',
      'State the error rate out loud; it shows you know it is approximate',
    ],
    quiz: [
      {
        q: 'A bloom filter can NEVER…',
        options: [
          'Say "present" for an absent key',
          'Say "absent" for a present key',
          'Be resized',
          'Use multiple hashes',
        ],
        answer: 1,
        why: 'False negatives are impossible — every inserted key set its bits.',
      },
    ],
    cases: [
      { title: 'Design a Web Crawler', diff: 'M' },
      { title: 'Design YouTube view counts', diff: 'M' },
      { title: 'Design a Key-Value Store', diff: 'H' },
    ],
  },
  {
    id: 'search/time-series',
    name: 'Time-series storage',
    when: 'Metrics, logs, events — append-heavy, time-windowed reads, ruthless retention',
    code: [
      'partition by {{time}} window (hour/day) + entity',
      'retention = drop whole {{partitions}} — deletes become O(1)',
      'downsample tiers: raw {{7d}} → 1-min rollups 30d → 1-hr forever',
      'compress: delta-of-delta timestamps + XOR values (Gorilla) ~{{10×}}',
      'reads are recent-heavy → keep the head in memory',
    ],
    trade: {
      pros: 'The partition-and-drop trick makes petabyte retention manageable',
      cons: 'Old data loses resolution — pick rollup granularity with consumers',
    },
    gotchas: [
      'Deleting billions of expired rows one-by-one is the anti-pattern this world exists to kill',
      'Metrics pipeline shape: agents → Kafka → stream aggregator → TSDB → dashboards',
      'Cardinality explosions (per-user labels) are what kill real TSDBs — mention label discipline',
    ],
    quiz: [
      {
        q: 'Time-partitioned tables make retention cheap because…',
        options: [
          'Compression improves',
          'Expiry = DROP PARTITION — a metadata operation, not row deletes',
          'Indexes shrink',
          'Queries avoid old data',
        ],
        answer: 1,
        why: 'Dropping a partition is instant; deleting 10⁹ rows is an outage.',
      },
    ],
    cases: [
      { title: 'Design a Metrics System', diff: 'M' },
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
      { title: 'Design a Log Pipeline', diff: 'M' },
    ],
  },
  {
    id: 'search/heavy-hitters',
    name: 'Heavy hitters & top-K (count-min sketch)',
    when: 'Trending topics / most-played / top searches — exact counting of everything is off the table',
    code: [
      'count-min sketch: fixed {{KBs}} of counters, d hash rows —',
      '  overestimates only (never under) · width trades memory vs error',
      'top-K: sketch counts + a min-{{heap}} of the current K leaders',
      'windowing: one sketch per {{time bucket}} (e.g. minute), merge last N',
      'exact-when-it-matters: shortlist from the sketch, verify hot ones exactly',
      'shard by item hash → each node tracks local top-K → {{merge}} centrally',
    ],
    trade: {
      pros: 'Bounded memory over unbounded streams, tunable error',
      cons: 'Approximate — collisions inflate rare items; not for billing',
    },
    gotchas: [
      'Say the direction of error: counts can only be OVERestimated — safe for "is this trending?"',
      'The per-minute-bucket trick gives sliding windows without decaying counters',
      'This is the expected core of "Design Trending Topics" — sketch + heap + windows',
    ],
    quiz: [
      {
        q: 'Count-min sketch errors are always…',
        options: [
          'Underestimates',
          'Overestimates — hash collisions only ADD phantom counts',
          'Random in both directions',
          'Zero for hot items',
        ],
        answer: 1,
        why: 'Each cell is a sum over colliding keys; taking the min across rows bounds but never reverses it.',
      },
    ],
    cases: [
      { title: 'Design Trending Topics', diff: 'H' },
      { title: 'Design Top-K Songs', diff: 'M' },
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
    ],
  },
  {
    id: 'search/vector-ann',
    name: 'Vector search (embeddings + ANN)',
    when: 'Semantic search, recommendations, RAG — the 2026-era follow-up to keyword search',
    code: [
      'embed items/queries → high-dim {{vectors}} (an ML model does this)',
      'exact nearest-neighbor is O(n) per query → use {{ANN}} indexes:',
      '  HNSW (graph, fast + memory-hungry) or IVF (cluster then probe)',
      'stores: {{pgvector}} (start here), or dedicated (Pinecone/Milvus) at scale',
      'hybrid search: keyword (BM25) + vector scores {{fused}}, then rerank',
      'index rebuilds/updates lag — treat like any derived replica ({{CDC}})',
    ],
    trade: {
      pros: 'Finds "similar meaning" where inverted indexes only find matching words',
      cons: 'ANN is approximate; recall/latency/memory form a three-way dial',
    },
    gotchas: [
      '"Just use pgvector until the math says otherwise" mirrors the SQL-first instinct — reviewers like it',
      'Filters + vector search interact badly (filter first or search first?) — name the tension',
      'Embedding model changes invalidate the whole index — version your embeddings',
    ],
    quiz: [
      {
        q: 'ANN indexes like HNSW exist because…',
        options: [
          'Exact vector comparison is impossible',
          'Exact nearest-neighbor scans every vector — linear per query at any scale',
          'They compress vectors',
          'SQL cannot store arrays',
        ],
        answer: 1,
        why: 'Approximate graphs/clusters turn O(n) scans into sub-linear hops at slight recall cost.',
      },
    ],
    cases: [
      { title: 'Design Semantic Search', diff: 'M' },
      { title: 'Design a Recommendation System', diff: 'H' },
      { title: 'Design a RAG Pipeline', diff: 'M' },
    ],
  },
];
