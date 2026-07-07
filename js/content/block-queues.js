// World: Queues & Streaming

export const QUEUES_TRICKS = [
  {
    id: 'queues/why-queues',
    name: 'Why a queue at all',
    when: 'Work that doesn’t need to finish inside the user’s request — or arrives in bursts',
    code: [
      'decouple producer speed from {{consumer}} speed',
      'absorb {{bursts}} — queue depth is the shock absorber',
      'retry safely without re-running the user request',
      'fan one event out to N independent consumers',
      'smell: a user-facing request {{waiting}} on a queue → wrong tool',
      'queue depth growing without bound = consumers {{underprovisioned}}',
    ],
    trade: {
      pros: 'Spiky load becomes smooth work; failures become retries, not errors',
      cons: 'Async means eventual — the caller no longer knows it finished',
    },
    gotchas: [
      'Answer "what is async here?" early: notifications, thumbnails, emails, analytics — not the checkout confirmation',
      'Queue depth is the metric to alarm on — say it when you draw the queue',
      'Every queue implies a failure story: retries, DLQ, idempotency (next cards)',
    ],
    quiz: [
      {
        q: 'The clearest sign a queue was the WRONG choice:',
        options: [
          'Depth spikes during bursts',
          'A synchronous user response depends on the queued work completing',
          'Multiple consumer groups',
          'Messages get retried',
        ],
        answer: 1,
        why: 'Queues trade latency-certainty for resilience — user-blocking work needs a direct call.',
      },
    ],
    cases: [
      { title: 'Design a Notification System', diff: 'M' },
      { title: 'Design YouTube', diff: 'H' },
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
    ],
  },
  {
    id: 'queues/kafka-model',
    name: 'Kafka’s mental model',
    when: 'High-throughput event streams, replay, or multiple consumers of the same firehose',
    code: [
      'topic → {{partitions}} — the unit of parallelism AND ordering',
      'ordering holds only {{within}} one partition → key by entity (user_id)',
      'consumer group: each partition owned by exactly {{one}} consumer in the group',
      'offset = the group’s bookmark, committed {{after}} processing',
      'log retained by time/size — consumers can rewind and {{replay}}',
    ],
    trade: {
      pros: 'Replayable ordered log at millions of msgs/s; many readers, one write',
      cons: 'Partition count caps group parallelism; cross-partition order doesn’t exist',
    },
    gotchas: [
      '"Is ordering global?" NO — per partition. Choose the partition key to make that fine.',
      'More consumers than partitions = idle consumers — partitions are the ceiling',
      'Replay is the superpower: rebuild a cache or a new projection by re-reading from offset 0',
    ],
    quiz: [
      {
        q: 'To guarantee a user’s events process in order, you…',
        options: [
          'Use one partition total',
          'Partition by user_id — their events share one partition',
          'Add timestamps and sort later',
          'Use a bigger cluster',
        ],
        answer: 1,
        why: 'Per-key ordering via partition key keeps parallelism AND order where it matters.',
      },
    ],
    cases: [
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
      { title: 'Design a Metrics System', diff: 'M' },
      { title: 'Design Uber trip events', diff: 'H' },
    ],
  },
  {
    id: 'queues/delivery-semantics',
    name: 'Delivery semantics',
    when: 'Anyone says "exactly once" — the follow-up is always coming',
    code: [
      'at-most-once: fire & forget — may {{lose}} messages',
      'at-least-once: retry until ack — may {{duplicate}}   ← the practical default',
      '"exactly-once" in practice = at-least-once + {{idempotent}} consumer',
      '  (dedupe on a message id / idempotency key)',
      'consumer rule: process THEN commit {{offset}} — crash = redelivery, harmless if idempotent',
    ],
    trade: {
      pros: 'Idempotency turns scary duplicates into non-events',
      cons: 'True end-to-end exactly-once across arbitrary systems is folklore',
    },
    gotchas: [
      'Say the catechism: "exactly-once delivery is impossible; exactly-once PROCESSING via idempotency is the goal"',
      'Commit-then-process silently loses messages on crash — the order matters',
      'Dedupe store needs a TTL and its own scale plan (Redis set of recent message ids)',
    ],
    quiz: [
      {
        q: 'A consumer that commits its offset BEFORE processing risks…',
        options: [
          'Duplicates',
          'Silently losing messages when it crashes mid-process',
          'Nothing',
          'Reordering',
        ],
        answer: 1,
        why: 'The bookmark moved past work that never happened — process first, commit after.',
      },
    ],
    cases: [
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design a Notification System', diff: 'M' },
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
    ],
  },
  {
    id: 'queues/retries-dlq',
    name: 'Retries, backoff & the DLQ',
    when: 'Messages fail — designing so one poison message can’t stall the world',
    code: [
      'retry with {{exponential backoff}} + jitter · cap the attempts ({{3-5}})',
      'still failing → park it in the {{dead-letter queue}}',
      'alarm on DLQ depth · build a {{replay}} tool for after the fix',
      'SQS-style visibility timeout: in-flight lease → auto-redelivery on crash',
      'poison message ≠ transient failure — classify before retrying forever',
    ],
    trade: {
      pros: 'Failures become a queue you triage instead of an outage you fight',
      cons: 'DLQ items are silent data loss until someone actually replays them',
    },
    gotchas: [
      'A single malformed message retrying forever blocks FIFO consumers — the DLQ is the escape valve',
      'Backoff without jitter synchronizes retries into waves (same as cache stampede)',
      'Mention the human loop: DLQ alarm → fix bug → replay — tooling is part of the design',
    ],
    quiz: [
      {
        q: 'After N failed attempts, a message should…',
        options: [
          'Retry forever — never lose data',
          'Be dropped',
          'Move to a dead-letter queue with alerting and replay tooling',
          'Crash the consumer',
        ],
        answer: 2,
        why: 'Bounded retries + DLQ preserves both liveness and the data.',
      },
    ],
    cases: [
      { title: 'Design a Notification System', diff: 'M' },
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design a Web Crawler', diff: 'M' },
    ],
  },
  {
    id: 'queues/backpressure',
    name: 'Backpressure',
    when: 'Producers outrun consumers — deciding WHO slows down, on purpose',
    code: [
      'bounded queues everywhere — unbounded = an {{OOM}} scheduled for later',
      'when full, producers: block, {{shed}} (drop + 429), or spill to cheap storage',
      'autoscale consumers on {{lag}} (Kafka consumer-lag is the canonical metric)',
      'end-to-end rule: a slow consumer must eventually slow the {{edge}}',
      'prioritize: shed analytics before user actions',
    ],
    trade: {
      pros: 'Deliberate degradation beats accidental collapse',
      cons: 'Someone must choose what gets dropped — that is a product decision',
    },
    gotchas: [
      '"What if consumers can’t keep up?" — lag-based autoscaling THEN shedding, in that order',
      'Buffering forever just moves the failure to memory — bounded is a feature',
      'Load shedding by priority class shows judgment: drop metrics, keep payments',
    ],
    quiz: [
      {
        q: 'An unbounded in-memory queue under sustained overload leads to…',
        options: [
          'Eventual catch-up',
          'OOM crash — the failure was deferred, not solved',
          'Automatic backpressure',
          'Better throughput',
        ],
        answer: 1,
        why: 'Bounds force the drop/block decision explicitly; unbounded makes memory decide.',
      },
    ],
    cases: [
      { title: 'Design a Metrics System', diff: 'M' },
      { title: 'Design an Ad Click Aggregator', diff: 'M' },
      { title: 'Design a Log Pipeline', diff: 'M' },
    ],
  },
  {
    id: 'queues/webhook-delivery',
    name: 'Webhook delivery (provider side)',
    when: 'Your platform must notify customer servers of events — Stripe-style, at scale',
    code: [
      'event → per-{{endpoint}} queue → delivery workers (HTTP POST)',
      '{{sign}} every payload (HMAC) so receivers can verify authenticity',
      'retry failed deliveries: exponential backoff over {{days}},',
      '  then disable the endpoint + notify the owner',
      'no ordering guarantee — consumers use event {{ids}} + timestamps',
      'give customers: delivery logs, manual {{replay}}, test events',
    ],
    trade: {
      pros: 'Push semantics without customers polling your API',
      cons: 'Customer endpoints are slow/broken/hostile — isolate per endpoint',
    },
    gotchas: [
      'One dead customer endpoint must not clog everyone — per-endpoint queues/bulkheads',
      'Receivers WILL get duplicates (at-least-once) — document idempotent consumption by event id',
      'Timeout tight (~5 s) and never follow redirects — you are calling untrusted servers',
    ],
    quiz: [
      {
        q: 'Per-endpoint delivery queues exist because…',
        options: [
          'HTTP requires it',
          'One slow customer would otherwise block deliveries to everyone',
          'Signatures need isolation',
          'It reduces cost',
        ],
        answer: 1,
        why: 'Bulkheading applied to webhooks — a classic noisy-neighbor defense.',
      },
    ],
    cases: [
      { title: 'Design Stripe Webhooks', diff: 'M' },
      { title: 'Design a Webhook System', diff: 'M' },
      { title: 'Design a Payment System', diff: 'H' },
    ],
  },
];
