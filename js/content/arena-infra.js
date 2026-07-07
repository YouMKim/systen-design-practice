// World: Classic Systems III — infrastructure you design from the inside

export const ARENA3_TRICKS = [
  {
    id: 'arena3/distributed-cache',
    name: 'Design a distributed cache',
    when: 'Memcached/Redis-cluster from scratch — the components you already know, assembled',
    code: [
      'client library hashes keys onto a {{consistent-hash}} ring of nodes (+vnodes)',
      'each node: hash map + {{LRU}} eviction under a memory cap',
      'replication: async copy to the next node on the ring (or leader per slot)',
      'hot keys: client-side {{local cache}} for the top-K + key salting',
      'thundering herd on node death: consistent hashing limits remaps to {{1/N}}',
      'cluster membership via {{gossip}} + health checks',
    ],
    trade: {
      pros: 'A synthesis question — every component is a card you’ve already drilled',
      cons: 'Consistency is best-effort by design — say cache ≠ source of truth up front',
    },
    gotchas: [
      'Declare the contract first: "it may lose data and serve stale — that is what makes it fast"',
      'Big values fragment memory — cap value size, use slab allocation (memcached’s trick)',
      'The interviewer wants the ring math: node dies → only its arc remaps → no global stampede',
    ],
    quiz: [
      {
        q: 'In a distributed cache, losing one node should cause…',
        options: [
          'A full cache flush',
          'Misses for roughly that node’s share of keys only (≈1/N)',
          'Failover to the database permanently',
          'Rehashing every key',
        ],
        answer: 1,
        why: 'Consistent hashing turns node loss into a bounded miss storm, not a total one.',
      },
    ],
    cases: [
      { title: 'Design a Distributed Cache', diff: 'M' },
      { title: 'Design Memcached', diff: 'M' },
      { title: 'Design Redis Cluster', diff: 'H' },
    ],
  },
  {
    id: 'arena3/kv-store',
    name: 'Design a KV store (Dynamo synthesis)',
    when: 'The all-the-primitives-at-once question — ring, quorums, conflicts, repair',
    code: [
      'partition: consistent hashing + {{vnodes}} · replicate to the next N-1 ring nodes',
      'tunable consistency: {{W + R > N}} quorums per request',
      'conflicts (concurrent writes): {{vector clocks}} surface siblings —',
      '  client or merge-rule resolves (or LWW, admitting loss)',
      'node storage engine: {{LSM}} tree (memtable → SSTables + bloom filters)',
      'repair: {{hinted handoff}} for short outages ·',
      '  {{merkle trees}} anti-entropy for divergent replicas',
    ],
    trade: {
      pros: 'One design exercises half this grimoire — the ultimate synthesis card',
      cons: 'Every knob (N, W, R, conflict rule) must be justified, not just named',
    },
    gotchas: [
      'This IS Alex Xu ch. 6 / the Dynamo paper — walk it in this exact order: partition → replicate → consistency → conflicts → failures',
      'Merkle trees answer "how do two replicas find their diffs without comparing every key?" — compare tree levels, descend only into mismatches',
      'Say what you give up: no transactions, no range scans (unless you add order-preserving partitioning)',
    ],
    quiz: [
      {
        q: 'Merkle trees make anti-entropy cheap because…',
        options: [
          'They compress values',
          'Matching root hashes prove entire subtrees identical — only mismatched branches are walked',
          'They encrypt the comparison',
          'They store the data itself',
        ],
        answer: 1,
        why: 'Divergence localizes in log time instead of a full keyspace scan.',
      },
    ],
    cases: [
      { title: 'Design a Key-Value Store', diff: 'H' },
      { title: 'Design DynamoDB', diff: 'H' },
      { title: 'Design Cassandra', diff: 'H' },
    ],
  },
  {
    id: 'arena3/click-aggregator',
    name: 'Design an ad click aggregator',
    when: 'Count billions of events per day, bill money on the result — streaming correctness under fire',
    code: [
      'clicks → {{Kafka}} (partition by ad_id) → stream aggregator',
      '  (tumbling {{1-min}} windows per ad) → OLAP/TSDB for queries',
      'dedupe: click ids + idempotent sinks — retries must not {{double-bill}}',
      'late events: {{watermark}} + grace period; corrections update the window',
      'reconciliation: nightly {{batch}} job over raw logs — the stream is fast,',
      '  the batch is TRUE (billing uses batch)',
      'raw events kept in cheap storage — the {{replay}} escape hatch',
    ],
    trade: {
      pros: 'Fast-but-approximate stream + slow-but-exact batch is the honest architecture',
      cons: 'Two pipelines to keep in agreement — the reconciliation job is not optional',
    },
    gotchas: [
      'Billing on the stream alone is the trap — money flows from the batch reconciliation, dashboards from the stream',
      'Partition by ad_id makes per-ad ordering and hot celebrity-ad problems — salt the whales',
      'Keep raw immutable logs: every bug becomes "fix code, replay" instead of "apologize to advertisers"',
    ],
    quiz: [
      {
        q: 'Why bill from the nightly batch instead of the real-time stream?',
        options: [
          'Batch is faster',
          'The batch re-derives exact truth from raw logs — stream results absorb lateness/dedupe fuzz',
          'Streams cannot count',
          'Regulations require SQL',
        ],
        answer: 1,
        why: 'Lambda-style split: speed layer for eyes, batch layer for invoices.',
      },
    ],
    cases: [
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
      { title: 'Design YouTube View Counting', diff: 'M' },
      { title: 'Design a Billing Pipeline', diff: 'H' },
    ],
  },
  {
    id: 'arena3/metrics-system',
    name: 'Design a metrics/monitoring system',
    when: 'Millions of servers emitting datapoints — ingest, store, query, alert',
    code: [
      'agents push (or scraper {{pulls}}, Prometheus-style) → Kafka buffer',
      'pre-aggregate in the stream: per series per {{10 s}} → cuts write volume 10×',
      'store: time-partitioned {{TSDB}} (Gorilla compression, hot head in RAM)',
      'downsample tiers for retention · drop whole partitions to expire',
      'alert evaluator: rules run on recent data every {{N s}} —',
      '  needs its own HA (who monitors the monitor?)',
      'the killer risk: label {{cardinality}} explosions (per-user tags)',
    ],
    trade: {
      pros: 'Combines queues, streaming, TSDB, and reliability cards into one narrative',
      cons: 'The monitoring system must be MORE reliable than what it watches',
    },
    gotchas: [
      'Cardinality is the interview depth-check: metrics × label-combinations = series count; a user_id label = millions of series = death',
      'Pull vs push: pull gives liveness for free (scrape fails = target down) but needs discovery; push suits ephemeral jobs',
      'Alerting path must not depend on the ingest path being healthy — separate the pipelines',
    ],
    quiz: [
      {
        q: 'Adding a user_id label to a request-latency metric is dangerous because…',
        options: [
          'Labels are slow to write',
          'Series cardinality explodes to per-user timeseries — memory and index death',
          'It violates privacy laws',
          'Dashboards get cluttered',
        ],
        answer: 1,
        why: 'TSDBs index per unique label-set; unbounded labels mean unbounded series.',
      },
    ],
    cases: [
      { title: 'Design a Metrics System', diff: 'M' },
      { title: 'Design Prometheus', diff: 'H' },
      { title: 'Design an Alerting Platform', diff: 'M' },
    ],
  },
  {
    id: 'arena3/stock-exchange',
    name: 'Design a stock exchange',
    when: 'The staff-level latency question — microseconds, determinism, and fairness',
    code: [
      'order book per symbol: two {{price-ordered}} sides (bids desc, asks asc),',
      '  FIFO queues at each price level',
      'matching engine: {{single-threaded}} per symbol — determinism by construction',
      'a {{sequencer}} stamps every inbound order → one canonical order of events',
      'state = replayable {{event log}} (event sourcing is native here)',
      'HA: hot replicas consume the same sequenced stream — failover = promote',
      'risk checks BEFORE matching · market data fan-out on a separate path',
    ],
    trade: {
      pros: 'Single-threaded determinism + event log = auditability and trivial replicas',
      cons: 'Microsecond latency excludes most generic infra — no Kafka on the hot path',
    },
    gotchas: [
      'The counterintuitive senior insight: ONE thread per symbol beats locks — matching is nanoseconds, coordination is not',
      'Fairness is regulatory: the sequencer’s order IS the truth; everything downstream replays it',
      'Say the latency tiering: matching path in-memory/kernel-bypass; reporting/settlement can be normal infra',
    ],
    quiz: [
      {
        q: 'Matching engines run single-threaded per symbol because…',
        options: [
          'Threads are expensive',
          'Deterministic sequential matching removes locks AND makes replicas/replay exact',
          'Exchanges are legacy systems',
          'Order books are small',
        ],
        answer: 1,
        why: 'Same input order → same output, everywhere — correctness, fairness, and HA in one design choice.',
      },
    ],
    cases: [
      { title: 'Design a Stock Exchange', diff: 'H' },
      { title: 'Design an Order Matching Engine', diff: 'H' },
      { title: 'Design a Crypto Exchange', diff: 'H' },
    ],
  },
];
