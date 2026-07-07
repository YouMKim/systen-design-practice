// World: Distributed Primitives

export const PRIMITIVES_TRICKS = [
  {
    id: 'primitives/snowflake-ids',
    name: 'Snowflake ID generation',
    when: 'Unique, roughly-sortable IDs at scale without a single bottleneck counter',
    code: [
      '64 bits: {{timestamp}}(41) | datacenter(5) | worker(5) | {{sequence}}(12)',
      '→ k-sortable by time — great for primary keys AND pagination {{cursors}}',
      '4096 ids / ms / worker before the sequence rolls',
      'danger: clock moving {{backwards}} (NTP) — refuse to issue or wait',
      'alternatives: UUIDv7 (time-ordered), DB ticket ranges, per-shard counters',
    ],
    trade: {
      pros: 'Decentralized, sortable, compact — three wins in one layout',
      cons: 'Leaks creation time; clock skew handling is mandatory',
    },
    gotchas: [
      'Why not UUIDv4? random keys shred B-tree locality — time-ordered inserts append',
      'The bit budget IS the answer — recite 41/5/5/12 and what each buys',
      'Cursor pagination often just encodes a snowflake — the two cards connect',
    ],
    quiz: [
      {
        q: 'Random UUIDv4 primary keys hurt because…',
        options: [
          'They are too long to type',
          'Inserts scatter across the index instead of appending — cache/locality dies',
          'They collide often',
          'They cannot be sharded',
        ],
        answer: 1,
        why: 'Time-ordered ids (snowflake/UUIDv7) turn index inserts into appends.',
      },
    ],
    cases: [
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a Unique ID Generator', diff: 'M' },
    ],
  },
  {
    id: 'primitives/distributed-locks',
    name: 'Distributed locks & fencing',
    when: 'Exactly one worker may act (cron leader, migration, inventory hold) across machines',
    code: [
      'Redis: SET lock holder {{NX PX}} ttl — TTL guards crashed holders',
      'release: check-you-own-it + delete atomically ({{Lua}})',
      'the GC-pause trap: lock expires mid-pause → TWO holders →',
      '  {{fencing token}}: monotonically increasing number the RESOURCE validates',
      'need real correctness → {{consensus}}-backed locks (ZooKeeper/etcd)',
    ],
    trade: {
      pros: 'Redis locks are cheap and fine for efficiency (avoid duplicate work)',
      cons: 'For safety-critical mutual exclusion, only consensus + fencing is honest',
    },
    gotchas: [
      'Say the distinction: "lock for efficiency vs lock for correctness" — different tools',
      'Fencing = storage rejects stale-epoch writes; without it TTL locks are advisory',
      'Better still: design AWAY the lock — idempotency or single-writer partitioning',
    ],
    quiz: [
      {
        q: 'A lock-holder pauses (GC) past its TTL, another grabs the lock. What saves the data?',
        options: [
          'Longer TTLs',
          'The resource rejecting writes with a stale fencing token',
          'Faster GC',
          'Retrying the lock',
        ],
        answer: 1,
        why: 'Only the downstream check is immune to the zombie holder waking up.',
      },
    ],
    cases: [
      { title: 'Design a Job Scheduler', diff: 'M' },
      { title: 'Design Ticketmaster', diff: 'H' },
      { title: 'Design a Distributed Cron', diff: 'M' },
    ],
  },
  {
    id: 'primitives/consensus-election',
    name: 'Leader election & Raft, minimally',
    when: 'Someone must be THE one (primary DB, shard owner, scheduler) — and machines disagree',
    code: [
      'Raft: numbered {{terms}} · candidate needs a {{majority}} of votes',
      'log entries commit once replicated to a majority — survivable truth',
      'heartbeats suppress new elections · silence triggers them',
      'cluster of {{2f+1}} tolerates f failures (3→1, 5→2)',
      'in interviews: "use {{etcd/ZooKeeper}}" — never hand-roll consensus',
    ],
    trade: {
      pros: 'Majority quorums make split-brain mathematically impossible',
      cons: 'Coordination costs latency; minority partitions stall (CP by design)',
    },
    gotchas: [
      'Why odd cluster sizes: 4 nodes tolerate the same 1 failure as 3 — majority math',
      'The minority side REFUSING writes is the feature, not the bug — tie to CAP',
      'Name where it hides in your design: "the config store / lock service is Raft-backed etcd"',
    ],
    quiz: [
      {
        q: 'A 5-node Raft cluster keeps working through…',
        options: ['1 failure', '2 failures', '3 failures', 'Any minority partition plus 2 failures'],
        answer: 1,
        why: 'Majority of 5 is 3 — lose 2, still quorate; lose 3, writes stop.',
      },
    ],
    cases: [
      { title: 'Design a Key-Value Store', diff: 'H' },
      { title: 'Design a Job Scheduler', diff: 'M' },
      { title: 'Design a Configuration Service', diff: 'M' },
    ],
  },
  {
    id: 'primitives/ordering-versions',
    name: 'Clocks, versions & idempotency',
    when: 'Ordering or deduplicating events across machines — wall clocks will betray you',
    code: [
      'wall clocks {{skew}} and jump (NTP) — never order cross-node events by timestamp',
      'Lamport clock: counter = max(local, received) + {{1}} — causal-ish order',
      'vector clocks: detect truly {{concurrent}} updates (Dynamo conflicts)',
      'practical 90%: {{idempotency keys}} for dedupe +',
      '  version numbers / optimistic {{CAS}} for lost-update prevention',
    ],
    trade: {
      pros: 'Versions and keys solve most ordering pain without clock theory',
      cons: 'Vector clocks push conflict RESOLUTION to the application',
    },
    gotchas: [
      'Last-write-wins by timestamp silently drops writes under skew — say this when someone proposes it',
      'Optimistic concurrency: UPDATE … WHERE version = 7 — retry on zero rows',
      'Idempotency key + unique constraint = exactly-once effect from at-least-once delivery',
    ],
    quiz: [
      {
        q: 'Two racing profile updates; last-write-wins by wall clock is dangerous because…',
        options: [
          'Databases forbid it',
          'Clock skew can make the older write "win" — silent data loss',
          'It is slow',
          'Timestamps are too large',
        ],
        answer: 1,
        why: 'A node 200ms fast beats writes that happened after it — versions, not clocks.',
      },
    ],
    cases: [
      { title: 'Design a Key-Value Store', diff: 'H' },
      { title: 'Design Google Docs', diff: 'H' },
      { title: 'Design a Payment System', diff: 'H' },
    ],
  },
  {
    id: 'primitives/gossip-failure',
    name: 'Failure detection & gossip',
    when: '"How does the cluster know a node died?" — it doesn’t; it suspects',
    code: [
      'heartbeat timeout = {{suspicion}}, not death (network ≠ crash)',
      'gossip: each node syncs membership state with {{random}} peers/second',
      '  → cluster-wide knowledge in O({{log n}}) rounds, no coordinator',
      'phi-accrual: adaptive suspicion score instead of fixed timeouts',
      'membership CHANGES go through {{quorum}} agreement to avoid split views',
    ],
    trade: {
      pros: 'Gossip scales to thousands of nodes with no single point',
      cons: 'Convergence is eventual — brief disagreement about who is alive',
    },
    gotchas: [
      '"Dead or just slow?" is unanswerable in an async network — design accepts suspicion (tie to fencing)',
      'Cassandra/Dynamo-style clusters run exactly this — name-drop with confidence',
      'Aggressive timeouts cause flapping evictions during GC pauses — the recurring villain',
    ],
    quiz: [
      {
        q: 'A stopped heartbeat proves…',
        options: [
          'The node crashed',
          'Nothing certain — crash, network partition, or a long pause all look identical',
          'The disk failed',
          'The node is overloaded',
        ],
        answer: 1,
        why: 'The impossibility of distinguishing these is WHY fencing and quorums exist.',
      },
    ],
    cases: [
      { title: 'Design a Key-Value Store', diff: 'H' },
      { title: 'Design a Distributed Cache', diff: 'M' },
      { title: 'Design a Service Registry', diff: 'M' },
    ],
  },
  {
    id: 'primitives/2pc-saga-outbox',
    name: 'Distributed transactions: 2PC vs sagas',
    when: 'One business action must update multiple services/databases — and you can’t wrap them in one transaction',
    code: [
      '2PC: coordinator asks all to {{prepare}}, then commit —',
      '  atomic, but blocks everyone if the coordinator {{dies}} · rarely used across services',
      'saga: sequence of LOCAL transactions + {{compensating}} actions on failure',
      '  (reserve seat → charge card → FAIL → release seat)',
      'orchestration (central state machine) vs choreography (events) — prefer {{orchestration}} for clarity',
      'outbox pattern: write business row + event in ONE local txn;',
      '  a relay publishes the {{outbox}} row → no dual-write race',
    ],
    trade: {
      pros: 'Sagas keep services autonomous and available; outbox makes events reliable',
      cons: 'Compensations are business logic — "un-send an email" doesn’t exist',
    },
    gotchas: [
      'The interview line: "avoid distributed transactions; if forced, saga with compensation — 2PC only inside one database cluster"',
      'Sagas are eventually consistent mid-flight — name an intermediate state a user might see',
      'Outbox is the answer to "how do you atomically update the DB AND publish to Kafka?"',
    ],
    quiz: [
      {
        q: 'The core weakness of 2PC across microservices is…',
        options: [
          'It is eventually consistent',
          'Participants hold locks while blocked on a coordinator that may never return',
          'It loses data',
          'It needs Kafka',
        ],
        answer: 1,
        why: 'A stuck coordinator freezes every participant — availability coupled to one box.',
      },
    ],
    cases: [
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design Ticketmaster', diff: 'H' },
      { title: 'Design an Order System', diff: 'M' },
    ],
  },
];
