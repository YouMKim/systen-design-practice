// World: Data & Analytics

export const DATA_TRICKS = [
  {
    id: 'data/batch-vs-stream',
    name: 'Batch vs stream processing',
    when: 'Analytics or derived data — deciding between hours-later-and-simple vs seconds-and-subtle',
    code: [
      'batch (Spark): huge throughput, {{hours}} of latency, easy to re-run',
      'stream (Flink/Kinesis): {{seconds}}, but late events & state make correctness hard',
      'lambda architecture: batch layer + speed layer — cost: {{two}} codebases',
      'kappa: stream-only — backfill by {{replaying}} the log (Kafka retention)',
      'interview default: "async pipeline = queue + workers" then upgrade if pressed',
    ],
    trade: {
      pros: 'Naming the latency requirement first makes the choice obvious',
      cons: 'Streaming correctness (late data, exactly-once) is a rabbit hole — enter deliberately',
    },
    gotchas: [
      'Ask "how fresh must the dashboard be?" — the answer picks the architecture for you',
      'Kappa’s replay trick is the elegant answer to "what about bugs in the stream job?"',
      'Most "real-time analytics" asks are satisfied by 1-minute micro-batches — say so',
    ],
    quiz: [
      {
        q: 'The main COST of the lambda architecture is…',
        options: [
          'Slow queries',
          'The same logic maintained in both batch and stream code paths',
          'No replay ability',
          'Storage overhead',
        ],
        answer: 1,
        why: 'Dual pipelines drift apart — the pain kappa was invented to remove.',
      },
    ],
    cases: [
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
      { title: 'Design YouTube analytics', diff: 'M' },
      { title: 'Design a Metrics System', diff: 'M' },
    ],
  },
  {
    id: 'data/cdc',
    name: 'Change data capture (CDC)',
    when: 'Keeping caches, search indexes, and warehouses in sync with the database — without dual-write races',
    code: [
      'tail the DB {{WAL/binlog}} → emit ordered change events (Debezium → Kafka)',
      'consumers update: {{search index}}, caches, warehouse, other services',
      'ordering preserved {{per key}} · delivery at-least-once →',
      '  consumers must be {{idempotent}}',
      'this IS the answer to "how does Elasticsearch stay in sync with Postgres?"',
    ],
    trade: {
      pros: 'One truth (the DB), many derived views, no dual-write race conditions',
      cons: 'Adds pipeline lag — derived views are eventually consistent',
    },
    gotchas: [
      'Dual-write (app writes DB then ES) fails the moment one succeeds and the other doesn’t — CDC removes the race by construction',
      'The outbox pattern is CDC’s cousin: write event + row in ONE transaction, relay reads the outbox',
      'Say the lag implication: search shows a new post ~1 s later — usually fine, state it',
    ],
    quiz: [
      {
        q: 'App code writing to Postgres AND Elasticsearch directly is fragile because…',
        options: [
          'It is slow',
          'Partial failure leaves the two stores permanently diverged',
          'Elasticsearch rejects writes',
          'Transactions forbid it',
        ],
        answer: 1,
        why: 'No transaction spans both systems — CDC/outbox derives one from the other instead.',
      },
    ],
    cases: [
      { title: 'Design Twitter Search', diff: 'M' },
      { title: 'Design Yelp', diff: 'M' },
      { title: 'Design a Data Warehouse feed', diff: 'M' },
    ],
  },
  {
    id: 'data/event-sourcing-cqrs',
    name: 'Event sourcing & CQRS',
    when: 'Audit-critical domains or wildly different read/write shapes — used sparingly and on purpose',
    code: [
      'event sourcing: store {{immutable}} events; state = replay/fold them',
      '  wins: audit trail, time travel, retroactive fixes',
      '  needs periodic {{snapshots}} to bound replay time',
      'CQRS: separate write model from denormalized read {{projections}}',
      'projections rebuild from the event log — reads are {{eventually}} consistent',
      'senior move: name where NOT to use it (plain CRUD)',
    ],
    trade: {
      pros: 'Perfect history + read models shaped exactly per query',
      cons: 'Significant complexity tax — schema evolution of old events, eventual reads',
    },
    gotchas: [
      'Payments/ledgers are the honest use case — "the event log IS the ledger"',
      'Interviewers probe overuse: volunteering "this is overkill for X" scores points',
      'Event schema versioning (upcasters) is the ops pain nobody mentions — you should',
    ],
    quiz: [
      {
        q: 'In event sourcing, current state is…',
        options: [
          'The latest row in a table',
          'A fold/replay over the immutable event history (plus snapshots)',
          'Stored in Redis',
          'The last event only',
        ],
        answer: 1,
        why: 'Events are the truth; state is derived and disposable.',
      },
    ],
    cases: [
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design a Banking Ledger', diff: 'H' },
      { title: 'Design an Order System', diff: 'M' },
    ],
  },
  {
    id: 'data/oltp-olap',
    name: 'OLTP vs OLAP & columnar storage',
    when: '"The analysts need to query this" — never point dashboards at the production DB',
    code: [
      'OLTP: many tiny transactions, row storage, your {{production}} DB',
      'OLAP: scans over billions of rows — {{columnar}} storage (Parquet),',
      '  reads only needed columns + compresses ~{{10×}}',
      'flow: OLTP → CDC/ETL → warehouse (Snowflake/BigQuery) or lake (S3+Parquet)',
      'analysts hit the warehouse — production never feels a {{full scan}}',
    ],
    trade: {
      pros: 'Each engine does what its storage layout is built for',
      cons: 'Warehouse data is minutes-to-hours behind — label the dashboards',
    },
    gotchas: [
      'The one-liner that lands: "columnar reads 2 columns of 100, row storage reads all 100"',
      'An analyst’s accidental full-table scan taking down prod is the war story behind this card',
      'Lakehouse (Iceberg/Delta) = files in S3 with table semantics — modern default name-drop',
    ],
    quiz: [
      {
        q: 'Columnar storage crushes analytics because…',
        options: [
          'Rows are compressed',
          'Only queried columns are read, and same-type runs compress extremely well',
          'It caches better',
          'It supports transactions',
        ],
        answer: 1,
        why: 'I/O scales with columns touched, not row width — plus 10× compression.',
      },
    ],
    cases: [
      { title: 'Design a Data Warehouse', diff: 'M' },
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
      { title: 'Any "analytics?" follow-up', diff: 'E' },
    ],
  },
  {
    id: 'data/stream-windows',
    name: 'Windows, watermarks & stream state',
    when: 'Aggregating infinite streams — "clicks per ad per minute" hides three hard problems',
    code: [
      'windows: {{tumbling}} (fixed, no overlap) · sliding · session (gap-based)',
      'late events: {{watermark}} = "probably seen everything before T"',
      '  → emit at watermark, allow late {{updates}} within a grace period',
      'state (counts per key) checkpointed to survive restarts',
      'end-to-end exactly-once = checkpoints + {{idempotent}} sinks',
    ],
    trade: {
      pros: 'Correct-enough real-time aggregates with explicit lateness policy',
      cons: 'Every knob (window, watermark, grace) trades latency vs completeness',
    },
    gotchas: [
      'Event time ≠ processing time — mobile clients upload old events; that gap is WHY watermarks exist',
      '"When do you close the window?" has no perfect answer — you choose a lateness budget aloud',
      'This is deep water: enter when the problem IS aggregation (ad clicks), not before',
    ],
    quiz: [
      {
        q: 'A watermark in stream processing represents…',
        options: [
          'Maximum memory',
          'The claim that events earlier than T have (probably) all arrived',
          'A security stamp',
          'Window size',
        ],
        answer: 1,
        why: 'It is the trigger to finalize windows — with a grace policy for stragglers.',
      },
    ],
    cases: [
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
      { title: 'Design a Metrics System', diff: 'M' },
      { title: 'Design Trending Topics', diff: 'H' },
    ],
  },
];
