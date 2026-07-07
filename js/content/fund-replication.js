// World: Replication & Consistency

export const REPLICATION_TRICKS = [
  {
    id: 'replication/leader-follower',
    name: 'Leader-follower replication',
    when: 'One write stream, many read replicas — the default scaling move for read-heavy SQL',
    code: [
      'writes → {{leader}} → ship WAL to followers (usually async)',
      'reads → followers — read scaling is {{horizontal}}',
      'replication lag → user misses own write:',
      '  fix: {{read-your-writes}} — own-profile reads go to the leader',
      'failover = promote a follower — async lag means possible {{lost writes}}',
    ],
    trade: {
      pros: 'Simple mental model; scales the 90%+ of traffic that is reads',
      cons: 'Lag, failover data loss, and the leader is still a write bottleneck',
    },
    gotchas: [
      '"User posts then refreshes and it’s gone" — the lag question WILL come; have read-your-writes ready',
      'Sync replication fixes loss but couples write latency to the slowest replica — semi-sync is the compromise',
      'Failover: who promotes, how clients find the new leader, and split-brain prevention',
    ],
    quiz: [
      {
        q: 'A user edits their profile and immediately sees the old value. Cleanest fix?',
        options: [
          'Make all replication synchronous',
          'Route that user’s own reads to the leader briefly',
          'Add more followers',
          'Cache the profile',
        ],
        answer: 1,
        why: 'Read-your-writes for the writer only — global sync would punish every write.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Design Instagram', diff: 'M' },
    ],
  },
  {
    id: 'replication/quorums',
    name: 'Quorum reads & writes (N/W/R)',
    when: 'Leaderless stores (Dynamo-style) — tune consistency per request with three knobs',
    code: [
      'N replicas · W write acks · R read checks',
      'read sees newest write when {{W + R > N}}',
      'common: N=3, W=2, R=2',
      'W=1: fastest writes, risk {{lost}} data · R=1: fastest reads, risk stale',
      'partition mode: {{sloppy}} quorum + hinted handoff keeps accepting writes',
    ],
    trade: {
      pros: 'Per-request consistency dial — pay latency only where it matters',
      cons: 'W+R>N still isn’t linearizable under concurrent conflicts (need versions)',
    },
    gotchas: [
      'Say the inequality and the N=3/W=2/R=2 default — it is the expected incantation',
      'Conflicting concurrent writes need resolution: last-write-wins (lossy) or vector clocks/app merge',
      'Cassandra exposes this as consistency levels ONE/QUORUM/ALL per query',
    ],
    quiz: [
      {
        q: 'N=3, W=1, R=1 gives you…',
        options: [
          'Strong consistency',
          'Fast ops but possibly stale reads and lost writes on failure',
          'No availability',
          'Exactly-once semantics',
        ],
        answer: 1,
        why: 'W+R = 2 ≤ N — the read replica may not have seen the write.',
      },
    ],
    cases: [
      { title: 'Design a Key-Value Store', diff: 'H' },
      { title: 'Design Amazon Shopping Cart', diff: 'M' },
      { title: 'Design a Distributed Cache', diff: 'M' },
    ],
  },
  {
    id: 'replication/cap-pacelc',
    name: 'CAP & PACELC, per feature',
    when: 'Any distributed data conversation — but applied to features, not whole systems',
    code: [
      'partition happens → choose {{C or A}} (CAP)',
      '  CP: refuse/stall writes to stay correct (payments, inventory)',
      '  AP: serve possibly-stale data (feeds, likes, counts)',
      'PACELC: Else (no partition) → trade {{latency}} vs consistency',
      'senior move: choose per {{feature}} — checkout CP, timeline AP',
    ],
    trade: {
      pros: 'Per-feature CAP choices sound like someone who has shipped',
      cons: 'Reciting the theorem without a decision is filler',
    },
    gotchas: [
      '"This system is AP" is a smell — systems contain both kinds of features',
      'PACELC explains why strong consistency costs latency even on sunny days (coordination)',
      'Say the consequence: "AP here means a like-count may be briefly wrong — acceptable"',
    ],
    quiz: [
      {
        q: 'During a partition, a CP system…',
        options: [
          'Serves stale data',
          'Rejects or delays requests it cannot serve consistently',
          'Loses data',
          'Splits into two clusters that both accept writes',
        ],
        answer: 1,
        why: 'Consistency preserved at the price of availability — some requests fail.',
      },
    ],
    cases: [
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design Ticketmaster', diff: 'H' },
      { title: 'Design a News Feed', diff: 'M' },
    ],
  },
  {
    id: 'replication/consistency-spectrum',
    name: 'The consistency spectrum',
    when: 'Choosing how much staleness each read path can tolerate',
    code: [
      'strong / linearizable: every read sees the latest write — costs {{coordination}}',
      'read-your-writes: I always see MY updates — the UX minimum',
      'monotonic reads: my reads never go {{backwards}} in time',
      'causal: cause precedes effect (reply never before its post)',
      'eventual: replicas converge… {{eventually}} (likes, view counts)',
    ],
    trade: {
      pros: 'Weaker levels buy latency and availability where users can’t tell',
      cons: 'Anomalies are subtle — name the one each level prevents',
    },
    gotchas: [
      'Anchor each level to an anomaly story: monotonic = "message vanishes on refresh"',
      'Sticky sessions (same replica per user) cheaply buy monotonic + read-your-writes',
      'Strong consistency everywhere is a latency decision, not a safety default',
    ],
    quiz: [
      {
        q: 'A reply appearing before the post it answers violates…',
        options: ['Eventual consistency', 'Causal consistency', 'Read-your-writes', 'Durability'],
        answer: 1,
        why: 'Cause (post) must be visible before effect (reply) — the definition of causal.',
      },
    ],
    cases: [
      { title: 'Design Facebook Messenger', diff: 'M' },
      { title: 'Design Google Docs', diff: 'H' },
      { title: 'Design a News Feed', diff: 'M' },
    ],
  },
  {
    id: 'replication/failover-traps',
    name: 'Failover traps',
    when: 'The "what if the leader dies?" follow-up — where mid-level answers fall apart',
    code: [
      'split brain: two leaders after a partition →',
      '  require a {{quorum}} to elect + {{fencing}} tokens on writes',
      'async lag: un-replicated writes die with the old leader',
      'flappy failover: timeout too tight → promotions during GC pauses',
      'client discovery: how do writers find the {{new leader}}? (service registry/proxy)',
    ],
    trade: {
      pros: 'Naming split-brain + fencing unprompted is a strong senior tell',
      cons: 'Fully automated failover that is TOO eager causes the outages it prevents',
    },
    gotchas: [
      'A node that cannot reach the quorum must STOP serving writes — that rule prevents split brain',
      'Fencing token = monotonically increasing epoch the storage layer validates',
      '"Promote the freshest follower" — how do you know which is freshest? (replication positions)',
    ],
    quiz: [
      {
        q: 'The core defense against split brain is…',
        options: [
          'Faster heartbeats',
          'Majority quorum for leadership + fencing old leaders',
          'More replicas',
          'Synchronous replication',
        ],
        answer: 1,
        why: 'Only one side of a partition can hold a majority; fencing stops zombies.',
      },
    ],
    cases: [
      { title: 'Design a Key-Value Store', diff: 'H' },
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design a Job Scheduler', diff: 'M' },
    ],
  },
  {
    id: 'replication/multi-region',
    name: 'Multi-region: active-passive vs active-active',
    when: 'Global latency targets or region-level disaster recovery — the follow-up after any single-region design',
    code: [
      'active-passive: one region writes, standby replicates —',
      '  simple, but failover loses async-lag writes and takes {{minutes}}',
      'active-active: every region accepts writes —',
      '  low latency everywhere, but concurrent cross-region writes {{conflict}}',
      'conflict strategies: partition users by {{home region}} (best),',
      '  CRDTs/merge rules, or last-write-wins (lossy — say so)',
      'data residency (GDPR): some data may not {{leave}} its region',
      'static stability: each region sized to absorb another’s traffic',
    ],
    trade: {
      pros: 'Survives region loss and serves users at local latency',
      cons: 'Active-active turns every write into a distributed-conflict question',
    },
    gotchas: [
      'The senior default: active-active for stateless tiers, home-region partitioning for data — full multi-master is rarely worth it',
      'Failover drills: an untested passive region is a hope, not a plan',
      'Cross-region replication ~100 ms — synchronous cross-region writes murder latency; async is the norm, lag is the cost',
    ],
    quiz: [
      {
        q: 'The cleanest way to avoid write conflicts in active-active is…',
        options: [
          'Faster replication',
          'Partition each user’s writes to a single home region',
          'Last-write-wins everywhere',
          'Synchronous global commits',
        ],
        answer: 1,
        why: 'No concurrent writers per key = no conflicts — geography becomes the shard key.',
      },
    ],
    cases: [
      { title: 'Design Netflix', diff: 'H' },
      { title: 'Any "what about a region outage?" follow-up', diff: 'H' },
      { title: 'Design a Global Payment System', diff: 'H' },
    ],
  },
];
