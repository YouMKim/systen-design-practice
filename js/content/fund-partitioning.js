// World: Partitioning & Scaling

export const PARTITIONING_TRICKS = [
  {
    id: 'partitioning/up-vs-out',
    name: 'Scale up vs scale out',
    when: 'The first scaling decision — and knowing when NOT to distribute',
    code: [
      'vertical (bigger box): zero code change, buys {{time}} — has a ceiling',
      'horizontal (more boxes): needs {{stateless}} services or partitioned data',
      'modern ceiling is HIGH: 128 cores / TBs of RAM — say it',
      'the senior order: optimize → cache → replicate reads → {{shard}} last',
      'sharding is a one-way door — cross-shard queries get painful',
    ],
    trade: {
      pros: 'Deferring distribution is often the most senior answer in the room',
      cons: 'Waiting too long makes the eventual migration a crisis project',
    },
    gotchas: [
      '"A single Postgres on a big box serves year one" defuses over-engineering probes',
      'Shard when the MATH says so (storage or write QPS), not when it sounds impressive',
      'Horizontal scaling of the APP tier is cheap; of the DATA tier is where the pain lives',
    ],
    quiz: [
      {
        q: 'The correct order of scaling moves is roughly…',
        options: [
          'Shard first, then cache',
          'Optimize → cache → read replicas → shard',
          'Buy the biggest box forever',
          'Microservices, then measure',
        ],
        answer: 1,
        why: 'Each earlier step is 10× cheaper in complexity than the next.',
      },
    ],
    cases: [
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Every scaling discussion', diff: 'E' },
    ],
  },
  {
    id: 'partitioning/shard-strategies',
    name: 'Sharding strategies',
    when: 'One database can’t hold the data or absorb the writes — how to split it',
    code: [
      'hash(key): even spread — but plain hash % N reshuffles {{everything}} on resize',
      'range (A-M / N-Z, or by time): great {{range scans}}, risks hot ends',
      'directory: lookup service maps key → shard — flexible, extra hop + SPOF',
      'shard key = your dominant {{access pattern}} (user_id for user-centric apps)',
      'cross-shard joins → {{denormalize}} or scatter-gather (avoid on hot paths)',
    ],
    trade: {
      pros: 'Splits both storage and write throughput near-linearly',
      cons: 'Transactions, joins and unique constraints stop at the shard boundary',
    },
    gotchas: [
      'Pick the shard key FIRST and defend it — changing it later is a re-shard project',
      'Time-range sharding sends ALL new writes to the newest shard — the classic hot-end trap',
      '"How do you count all users?" — scatter-gather or a pre-aggregated counter; say which',
    ],
    quiz: [
      {
        q: 'Sharding messages by chat_id (not user_id) is smart because…',
        options: [
          'chat_id is shorter',
          'A conversation’s messages land on ONE shard — the hot query never fans out',
          'user_id is private',
          'It compresses better',
        ],
        answer: 1,
        why: 'Shard key should co-locate what your dominant query reads together.',
      },
    ],
    cases: [
      { title: 'Design WhatsApp', diff: 'M' },
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a Metrics System', diff: 'M' },
    ],
  },
  {
    id: 'partitioning/consistent-hashing',
    name: 'Consistent hashing',
    when: 'Nodes join and leave (caches, KV stores) and you can’t afford to remap the world',
    code: [
      'hash ring 0..2^32 — nodes AND keys hash onto it',
      'key → first node {{clockwise}} from its position',
      'add/remove a node → only ~{{1/N}} of keys move',
      'virtual nodes ({{100-200}} per server): smooth the load, weight big boxes',
      'users: Dynamo, Cassandra, Memcached clients, LB affinity',
    ],
    trade: {
      pros: 'Elastic membership with minimal data movement',
      cons: 'Plain consistent hashing still needs vnodes to avoid lumpy load',
    },
    gotchas: [
      'Contrast with hash % N out loud — "resize moves everything" is the motivation',
      'Without virtual nodes, one dead server dumps its ENTIRE range on one neighbor',
      'Replication on the ring = also store on the next R-1 clockwise nodes',
    ],
    quiz: [
      {
        q: 'With consistent hashing, removing one of 10 nodes remaps about…',
        options: ['100% of keys', '50%', '10%', '1%'],
        answer: 2,
        why: 'Only the departed node’s arc (≈1/N) reassigns — the entire selling point.',
      },
    ],
    cases: [
      { title: 'Design a Distributed Cache', diff: 'M' },
      { title: 'Design a Key-Value Store', diff: 'H' },
      { title: 'Design a CDN', diff: 'M' },
    ],
  },
  {
    id: 'partitioning/hot-keys',
    name: 'Hot partitions & celebrity keys',
    when: 'Perfectly sharded — and one key still melts a node (Bieber posts, flash sale SKU)',
    code: [
      'detect: per-key/per-partition {{p99}} metrics, top-K trackers',
      'fixes:',
      '  key salting: key#{{0..9}} splits one hot key into 10 sub-keys',
      '  dedicated {{cache}} tier / local in-process cache for the top-K',
      '  isolate: move the hot entity to its own shard',
      'reads: cache aggressively · writes: {{batch/aggregate}} before the DB',
    ],
    trade: {
      pros: 'Shows you know uniform hashing ≠ uniform LOAD',
      cons: 'Salting spreads writes but reads must now fan to all salt buckets',
    },
    gotchas: [
      'This is the standard follow-up to any sharding answer — pre-empt it',
      'Flash-sale inventory: single row + 100k buyers → queue the writes or shard the counter',
      'Celebrity fan-out is the same disease in the feed domain (hybrid push/pull)',
    ],
    quiz: [
      {
        q: 'Salting a hot counter key into 10 sub-keys means reads must…',
        options: [
          'Read any one sub-key',
          'Sum all 10 sub-keys',
          'Use a different database',
          'Nothing changes for reads',
        ],
        answer: 1,
        why: 'Write load spreads; read aggregates — you traded one cost for another. Say that.',
      },
    ],
    cases: [
      { title: 'Design Ticketmaster', diff: 'H' },
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
    ],
  },
  {
    id: 'partitioning/resharding',
    name: 'Resharding without downtime',
    when: 'The shards you picked two years ago are full — and the system can’t stop',
    code: [
      'grow by {{2×}} (split each shard) — modulo math stays friendly',
      'migration dance: {{dual-write}} old+new → backfill history →',
      '  verify counts/checksums → cut {{reads}} over → drop old',
      'consistent hashing: add nodes = automatic ~1/N movement',
      'keep a {{rollback}} path until the very last step',
    ],
    trade: {
      pros: 'Online migration story = someone who has actually done it',
      cons: 'Dual-write windows risk divergence — verification is not optional',
    },
    gotchas: [
      'The order matters: writes first, reads LAST — reads are the safe thing to flip',
      'Backfill while dual-writing, then reconcile — expect and handle conflicts',
      'This same dance answers "how do you migrate to a new database" generally',
    ],
    quiz: [
      {
        q: 'During re-sharding, reads cut over to the new shards…',
        options: [
          'First, to test them',
          'Last, after dual-write + backfill + verification',
          'At the same time as writes',
          'Never — old shards stay',
        ],
        answer: 1,
        why: 'Reads flip only when the new side is provably complete — and can flip back.',
      },
    ],
    cases: [
      { title: 'Design Instagram', diff: 'M' },
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Any "how would this evolve?" close', diff: 'M' },
    ],
  },
];
