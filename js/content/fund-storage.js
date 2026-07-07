// World: Storage Choices

export const STORAGE_TRICKS = [
  {
    id: 'storage/sql-vs-nosql',
    name: 'SQL vs NoSQL decision',
    when: 'Picking the primary datastore — justify by access pattern, not fashion',
    code: [
      'default to {{SQL}} until a specific need says otherwise',
      'reach for NoSQL when: extreme write throughput,',
      '  simple {{key-based}} access, flexible schema, easy geo-distribution',
      'SQL wins: {{ACID}} transactions, joins, ad-hoc queries, maturity',
      'polyglot is normal: SQL core + Redis + Elasticsearch + S3',
    ],
    trade: {
      pros: 'A justified default reads as experience',
      cons: '"NoSQL because scale" without numbers reads as cargo cult',
    },
    gotchas: [
      'Postgres handles ~tens of TB and 10k+ QPS fine — most systems never outgrow it',
      'The question is really "what are my access patterns?" — answer that first, then name a store',
      'Choosing per-component beats one-store-fits-all: payments in SQL, sessions in Redis',
    ],
    quiz: [
      {
        q: 'The strongest justification for NoSQL in an interview is…',
        options: [
          '"It scales better"',
          '"Our access is get/put by key at 500k writes/s — no joins or transactions needed"',
          '"Schemas are annoying"',
          '"Big companies use it"',
        ],
        answer: 1,
        why: 'Access pattern + number = engineering; adjectives = fashion.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a Key-Value Store', diff: 'H' },
      { title: 'Design Instagram', diff: 'M' },
    ],
  },
  {
    id: 'storage/nosql-taxonomy',
    name: 'NoSQL taxonomy',
    when: 'Naming WHICH non-relational store fits — they are four different animals',
    code: [
      'key-value ({{Redis}}, DynamoDB): sessions, carts, caches — get/put by key',
      'document (MongoDB): nested objects, per-document {{atomicity}}',
      'wide-column ({{Cassandra}}): write-heavy time-series, queries by partition key',
      'graph (Neo4j): relationship traversals {{3+}} hops deep',
      'search (Elasticsearch): text relevance + aggregations — a REPLICA, not truth',
    ],
    trade: {
      pros: 'Naming the right family + why is a quick credibility win',
      cons: 'Each family has sharp query limitations — know what you give up',
    },
    gotchas: [
      'Cassandra queries must hit the partition key — design tables FROM queries, one table per query',
      'Elasticsearch is eventually-consistent and lossy under pressure — never the system of record',
      '"Graph problem" ≠ graph DB: one-hop follows are fine in SQL; 4-hop fraud rings are not',
    ],
    quiz: [
      {
        q: 'Best fit for append-heavy sensor readings queried by device + time range?',
        options: ['Document store', 'Wide-column (Cassandra)', 'Graph DB', 'Elasticsearch'],
        answer: 1,
        why: 'Partition by device, cluster by time — the wide-column sweet spot.',
      },
    ],
    cases: [
      { title: 'Design a Metrics System', diff: 'M' },
      { title: 'Design Facebook Social Graph', diff: 'H' },
      { title: 'Design Amazon Shopping Cart', diff: 'M' },
    ],
  },
  {
    id: 'storage/indexes',
    name: 'Indexes without regret',
    when: 'Reads are slow, or you are about to promise a query pattern to the interviewer',
    code: [
      'index = sorted lookup: O(log n) reads, {{slower writes}} (every index updates)',
      'composite (a, b, c) serves a · a,b · a,b,c — the {{leftmost}}-prefix rule',
      'covering index: answer entirely from the index — no row fetch',
      'skip low-{{cardinality}} columns (boolean flags index badly)',
      'claim a query in the interview → name the index that serves it',
    ],
    trade: {
      pros: 'Turns "the DB is slow" hand-waving into concrete design',
      cons: 'Each index taxes every write and eats storage',
    },
    gotchas: [
      '"GET /feed?user=X ordered by time" → index (user_id, created_at DESC) — say it exactly like that',
      'A composite (a,b,c) does NOT serve queries on b alone — the leftmost rule trips people',
      'Write-heavy tables want FEWER indexes — the tension is the interview answer',
    ],
    quiz: [
      {
        q: 'Index (user_id, created_at) serves which query poorly?',
        options: [
          'WHERE user_id = 7',
          'WHERE user_id = 7 ORDER BY created_at',
          'WHERE created_at > yesterday (all users)',
          'WHERE user_id = 7 AND created_at > yesterday',
        ],
        answer: 2,
        why: 'Without the leading user_id, the composite index cannot be used efficiently.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Design Yelp', diff: 'M' },
    ],
  },
  {
    id: 'storage/lsm-vs-btree',
    name: 'LSM trees vs B-trees',
    when: 'Explaining WHY write-heavy stores differ from relational engines under the hood',
    code: [
      'B-tree (Postgres/MySQL): update pages {{in place}} — read-optimized',
      'LSM (Cassandra/RocksDB): writes append to {{memtable}} →',
      '  flush as immutable {{SSTables}} → background compaction merges',
      'LSM reads may check several tables → {{bloom filters}} skip most',
      'rule: write-heavy → LSM · read-heavy / transactional → B-tree',
    ],
    trade: {
      pros: 'LSM turns random writes into sequential appends — the disk’s favorite pattern',
      cons: 'Read + space amplification; compaction burns background I/O',
    },
    gotchas: [
      'This is THE "go deeper" question behind "why is Cassandra fast at writes?"',
      'Compaction stalls are a real ops pain — mentioning them signals production scars',
      'Same idea powers Kafka: append-only logs beat in-place updates',
    ],
    quiz: [
      {
        q: 'LSM stores achieve fast writes primarily by…',
        options: [
          'Better caching',
          'Turning writes into sequential appends instead of in-place page updates',
          'Skipping the WAL',
          'Compressing values',
        ],
        answer: 1,
        why: 'Sequential I/O is orders faster than random — the whole design flows from that.',
      },
    ],
    cases: [
      { title: 'Design a Key-Value Store', diff: 'H' },
      { title: 'Design a Metrics System', diff: 'M' },
      { title: 'Design Facebook Messenger storage', diff: 'H' },
    ],
  },
  {
    id: 'storage/blob-metadata',
    name: 'Blob storage + metadata DB',
    when: 'Anything with files — images, video, documents — the bytes never touch your DB',
    code: [
      'bytes → object store ({{S3}}) · metadata row → DB',
      'upload: client asks API → gets {{presigned URL}} →',
      '  uploads DIRECT to S3 (bytes bypass your servers)',
      'serve: object URL behind a {{CDN}}',
      'metadata row: owner, s3_key, size, status, checksum',
      'S3 event / client callback flips status to {{uploaded}}',
    ],
    trade: {
      pros: 'Your API fleet never carries file bytes — it stays small and fast',
      cons: 'Two systems to keep consistent (orphaned blobs need a sweeper)',
    },
    gotchas: [
      'Presigned URLs are the expected answer to "how do uploads scale?" — say it unprompted',
      'Large files: multipart upload with resumable parts',
      'DB row is the source of truth; a reconciliation job garbage-collects orphan objects',
    ],
    quiz: [
      {
        q: 'Why upload via presigned URL instead of through your API servers?',
        options: [
          'It is more secure',
          'File bytes stream client→S3 directly — your fleet doesn’t scale with file size',
          'S3 requires it',
          'It skips authentication',
        ],
        answer: 1,
        why: 'Moving terabytes through app servers turns them into expensive proxies.',
      },
    ],
    cases: [
      { title: 'Design Dropbox', diff: 'M' },
      { title: 'Design Instagram', diff: 'M' },
      { title: 'Design YouTube', diff: 'H' },
    ],
  },
  {
    id: 'storage/acid-isolation',
    name: 'ACID & isolation levels',
    when: 'Two transactions touch the same rows — what anomalies can users actually see?',
    code: [
      'read committed (PG default): no dirty reads, but two reads may {{differ}}',
      'repeatable read / snapshot: my txn sees one frozen {{snapshot}}',
      'serializable: as if txns ran {{one at a time}} — costs retries/aborts',
      'the classic bug at ANY level below serializable: {{lost update}}',
      '  (read balance → both compute → both write; one vanishes)',
      'fixes: SELECT ... {{FOR UPDATE}} (pessimistic) or',
      '  UPDATE ... WHERE version = v (optimistic, retry on 0 rows)',
    ],
    trade: {
      pros: 'Naming the anomaly + the fix beats reciting the acronym',
      cons: 'Serializable everywhere murders throughput — pay it only where money moves',
    },
    gotchas: [
      'The inventory/balance follow-up is ALWAYS this card: "two buyers, one item" → row lock or version check',
      'Isolation levels are per-transaction — strict for checkout, default for browsing',
      'Optimistic wins under low contention (no lock waits); pessimistic wins under high contention (no retry storms)',
    ],
    quiz: [
      {
        q: 'Two concurrent "read count, add 1, write count" transactions at read-committed produce…',
        options: [
          'count + 2, always',
          'Possibly count + 1 — a lost update, invisible to both writers',
          'A deadlock, always',
          'A dirty read',
        ],
        answer: 1,
        why: 'Both read the same snapshot value; the second write silently overwrites the first.',
      },
    ],
    cases: [
      { title: 'Design Ticketmaster', diff: 'H' },
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design an Inventory System', diff: 'M' },
    ],
  },
  {
    id: 'storage/connection-pooling',
    name: 'Connection pooling (the multiplier trap)',
    when: 'The silent killer behind "we scaled the app tier and the DB fell over"',
    code: [
      'DB connections are EXPENSIVE (memory + process per conn) —',
      '  Postgres tops out around {{a few hundred}} healthy connections',
      'the trap: 200 app pods × 20 conns each = {{4,000}} connections → meltdown',
      'fix: per-service pools sized small + a shared pooler',
      '  ({{PgBouncer}}/RDS Proxy) multiplexing many clients over few conns',
      'pool size rule of thumb: ~{{2×}} DB cores, not hundreds',
      'serverless makes it WORSE (a pool per lambda instance) — pooler mandatory',
    ],
    trade: {
      pros: 'Catching this trap unprompted is a strong production-scars signal',
      cons: 'Transaction-mode pooling breaks session state (prepared stmts, temp tables)',
    },
    gotchas: [
      'More connections ≠ more throughput — beyond core count they just queue inside the DB, slower',
      'Every "autoscale the app tier" answer should mention what that does to DB connections',
      'Exhausted pool symptoms: timeouts at the APP while the DB looks idle — the classic confusing page',
    ],
    quiz: [
      {
        q: 'Scaling from 20 to 200 app instances most immediately threatens…',
        options: [
          'The load balancer',
          'The database’s connection capacity (10× the connections)',
          'DNS',
          'The cache hit rate',
        ],
        answer: 1,
        why: 'Connections multiply with instance count — poolers exist to break that multiplication.',
      },
    ],
    cases: [
      { title: 'Any autoscaling follow-up', diff: 'M' },
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Serverless architecture follow-ups', diff: 'M' },
    ],
  },
  {
    id: 'storage/denormalization',
    name: 'Denormalization & precomputation',
    when: 'The read path can’t afford joins/aggregates — move the work to write time',
    code: [
      'normalize for {{writes}}/integrity · denormalize for {{reads}}/speed',
      'copy hot fields onto rows (author_name on posts) — accept {{update}} fan-out',
      'counter columns (like_count) instead of COUNT(*) — update via {{async}} events',
      'materialized views: precomputed query results, refreshed on schedule/CDC',
      'the feed cache IS denormalization — precomputed per-{{user}} read models',
      'rule: read:write 100:1 means pay once at write, save 100 times at read',
    ],
    trade: {
      pros: 'Reads become O(1) lookups of precomputed answers',
      cons: 'Every copy is a consistency liability — updates must find them all',
    },
    gotchas: [
      '"How do you keep the copies in sync?" — CDC/events, plus a repair job for drift; have the answer ready',
      'COUNT(*) on a hot table in the request path is the smell this card removes',
      'Renames (user changes display name) are the stress test — enumerate where the copies live',
    ],
    quiz: [
      {
        q: 'like_count as a column (vs COUNT(*) at read) trades…',
        options: [
          'Storage for CPU',
          'Write-time update cost + drift risk for O(1) reads',
          'Consistency for security',
          'Nothing — it is strictly better',
        ],
        answer: 1,
        why: 'Precomputation is a loan: reads get rich, writes and consistency pay the interest.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design Instagram', diff: 'M' },
      { title: 'Design a Leaderboard', diff: 'M' },
    ],
  },
  {
    id: 'storage/query-first-modeling',
    name: 'Query-first modeling (wide-column)',
    when: 'Cassandra/DynamoDB schemas — you model the QUERIES, not the entities',
    code: [
      'start from the access patterns, design one {{table}} per query shape',
      'partition key = the {{equality}} filter (user_id) — locates the shard',
      'clustering/sort key = the range/order (created_at {{DESC}}) — order within it',
      '"messages by chat, newest first" → PK: chat_id, SK: {{message_id desc}}',
      'no joins, no ad-hoc queries — need a new access path? {{duplicate}} the data',
      'keep partitions bounded: bucket unbounded streams (chat_id + {{month}})',
    ],
    trade: {
      pros: 'Every query is a single-partition read at predictable single-digit ms',
      cons: 'Rigid — a new query pattern means a new table + backfill',
    },
    gotchas: [
      'The inversion to say out loud: "in SQL I model entities then query; here I list queries then model"',
      'Unbounded partitions (one chat forever) eventually hit partition limits — time-bucketing is the standard fix',
      'DynamoDB single-table + GSIs are this same idea — a GSI is a managed duplicate with different keys',
    ],
    quiz: [
      {
        q: 'In wide-column stores, adding a brand-new query pattern usually means…',
        options: [
          'Adding an index',
          'Writing the data again into a new table/GSI shaped for that query',
          'Using a JOIN',
          'It is impossible',
        ],
        answer: 1,
        why: 'Duplication-by-design replaces query flexibility — storage is the price of speed.',
      },
    ],
    cases: [
      { title: 'Design WhatsApp', diff: 'M' },
      { title: 'Design a Metrics System', diff: 'M' },
      { title: 'Design DynamoDB-backed APIs', diff: 'M' },
    ],
  },
];
