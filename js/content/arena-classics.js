// World: Classic Systems I — the key pointers interviewers actually probe

export const ARENA1_TRICKS = [
  {
    id: 'arena1/url-shortener',
    name: 'URL shortener key points',
    when: 'The classic warm-up — the differentiators hide in the details',
    code: [
      'key generation: counter + {{base62}} → 7 chars ≈ 3.5 {{trillion}} ids',
      '  (or hash + collision check; pre-generated key pool also fine)',
      'redirect with {{302}}, not 301 — 301 lets browsers cache,',
      '  and your analytics go dark',
      'read:write ~100:1 → {{cache-aside}} on hot slugs',
      'custom aliases: unique constraint, first-write-wins',
    ],
    trade: {
      pros: 'Small surface — perfect for showing crisp fundamentals fast',
      cons: 'Everyone knows it — the 301/302 and id-generation details are the differentiators',
    },
    gotchas: [
      'The 301 vs 302 question is nearly guaranteed — 302 keeps clicks observable',
      'Counter → base62 leaks volume/order; random-looking pool or bijective scramble if that matters',
      'This system fits ONE Postgres + Redis for years — say it, then scale on request',
    ],
    quiz: [
      {
        q: 'Permanent (301) redirects hurt a URL shortener because…',
        options: [
          'They are slower',
          'Browsers cache them — repeat clicks never reach you, killing analytics and edits',
          'SEO penalties',
          'They break HTTPS',
        ],
        answer: 1,
        why: '302/307 keeps every click on your servers — countable and re-targetable.',
      },
    ],
    cases: [
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Design Pastebin', diff: 'E' },
      { title: 'Design a QR Code Service', diff: 'E' },
    ],
  },
  {
    id: 'arena1/news-feed',
    name: 'News feed fan-out',
    when: 'The timeline problem — push, pull, and the celebrity hybrid',
    code: [
      'fan-out on {{write}} (push): post → insert id into each follower’s',
      '  feed cache (Redis list) → reads are O(1)',
      'celebrity problem: 100M followers × 1 write = {{fan-out storm}}',
      'hybrid: normal users pushed · celebrities {{pulled}} at read and merged',
      'feed cache stores {{ids}} only — hydrate content on read',
      'ranking: fetch candidates → score in a ranking service',
    ],
    trade: {
      pros: 'The hybrid answer IS the interview — both extremes fail alone',
      cons: 'Two code paths and a merge step at read time',
    },
    gotchas: [
      'Do the math aloud: avg 200 followers × 10k posts/s = 2M cache inserts/s — fine; celebrity breaks it',
      'Inactive users: don’t fan out to accounts dormant 30+ days — lazy-build on return',
      'Ids-only caching dodges the "edit a post" invalidation nightmare',
    ],
    quiz: [
      {
        q: 'Pure fan-out-on-write breaks at the celebrity because…',
        options: [
          'Reads get slow',
          'One post triggers ~100M feed-cache writes',
          'Redis cannot store lists',
          'Ranking fails',
        ],
        answer: 1,
        why: 'Write amplification scales with followers — hence pull for the mega-accounts.',
      },
    ],
    cases: [
      { title: 'Design a News Feed', diff: 'M' },
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design Instagram', diff: 'M' },
    ],
  },
  {
    id: 'arena1/chat-system',
    name: 'Chat system key points',
    when: 'WhatsApp/Messenger — connection state, ordering, and offline delivery',
    code: [
      'websocket {{gateway}} fleet · registry maps user → gateway ({{Redis}})',
      'send: msg → chat service → {{persist first}} → route to recipient’s gateway',
      'offline: push notification + inbox {{pull}} on reconnect',
      'ordering: per-conversation {{sequence numbers}} — also your dedupe key',
      'delivery states: sent → delivered → read, as events',
      'groups: fan out to each member’s gateway; shard messages by {{chat_id}}',
    ],
    trade: {
      pros: 'Touches realtime transport, storage, and consistency in one problem',
      cons: 'Connection registry and multi-device sync are easy to hand-wave — don’t',
    },
    gotchas: [
      'Persist BEFORE routing — a gateway crash must not lose an acked message',
      'Multi-device: per-device cursors into the conversation log',
      'Presence (online dots) = registry heartbeat with TTL — cheap once the registry exists',
    ],
    quiz: [
      {
        q: 'Message IDs per conversation are monotonic mainly so that…',
        options: [
          'They compress well',
          'Clients can order, dedupe, and detect gaps for re-sync',
          'Encryption works',
          'Sharding is possible',
        ],
        answer: 1,
        why: 'Sequence numbers are ordering + idempotency + sync-checkpoint in one.',
      },
    ],
    cases: [
      { title: 'Design WhatsApp', diff: 'M' },
      { title: 'Design Slack', diff: 'M' },
      { title: 'Design Facebook Messenger', diff: 'M' },
    ],
  },
  {
    id: 'arena1/notifications',
    name: 'Notification system key points',
    when: 'Multi-channel delivery with dedupe, preferences, and third-party flakiness',
    code: [
      'event → notification service → per-channel {{queues}} (push/email/SMS)',
      'respect user {{preferences}} + quiet hours + per-user rate caps',
      'dedupe key: (user, event id) — retries stay {{idempotent}}',
      'providers (APNs/FCM/Twilio) fail → retries + {{DLQ}} + fallback channel',
      'delivery receipts via provider {{webhooks}} → status updates',
    ],
    trade: {
      pros: 'A queue-shaped problem — everything async, everything retryable',
      cons: 'Third-party rate limits and flakiness dominate the failure modes',
    },
    gotchas: [
      'The spam question is really a rate-limit question: cap per user per hour, collapse similar events',
      'Templates render at SEND time (localization, latest data), not enqueue time',
      'iOS/Android tokens go stale — handle provider "invalid token" feedback by pruning',
    ],
    quiz: [
      {
        q: 'The dedupe key (user_id, event_id) protects against…',
        options: [
          'Slow providers',
          'The same notification sent twice under at-least-once retries',
          'Wrong templates',
          'Token expiry',
        ],
        answer: 1,
        why: 'Queues redeliver; idempotency at the send step keeps phones from double-buzzing.',
      },
    ],
    cases: [
      { title: 'Design a Notification System', diff: 'M' },
      { title: 'Design Email Campaigns', diff: 'M' },
      { title: 'Design Price Alerts', diff: 'M' },
    ],
  },
  {
    id: 'arena1/rate-limiter-system',
    name: 'Rate limiter as a SYSTEM',
    when: 'The algorithm is a card; this is the service around it',
    code: [
      'sits in the {{gateway}} middleware path — adds <1 ms or it is a bug',
      'counters in Redis: INCR + EXPIRE, made atomic with {{Lua}}',
      'scale path: local {{token buckets}} per node, async sync to Redis',
      '  (slightly loose limits, zero hot-path hop)',
      'rules hot-reload from config service · respond {{429}} + Retry-After',
      'Redis down: fail-{{open}} for most APIs, fail-closed for auth/money',
    ],
    trade: {
      pros: 'Small, well-bounded — perfect for showing production judgment',
      cons: 'Strict global accuracy and low latency fight each other — say which you chose',
    },
    gotchas: [
      'The fail-open/fail-closed question is the senior probe — answer per endpoint class',
      'Race condition in read-then-write counters → Lua/atomic ops; volunteer it',
      'Sharding counters by key across Redis nodes handles the QPS math',
    ],
    quiz: [
      {
        q: 'Local buckets synced asynchronously trade away…',
        options: [
          'Latency',
          'Strict global accuracy — brief over-admission is possible',
          'Availability',
          'Burst handling',
        ],
        answer: 1,
        why: 'You accept ±small% enforcement error to remove the per-request network hop.',
      },
    ],
    cases: [
      { title: 'Design a Rate Limiter', diff: 'M' },
      { title: 'Design an API Gateway', diff: 'M' },
      { title: 'Design a Public API', diff: 'M' },
    ],
  },
  {
    id: 'arena1/job-scheduler',
    name: 'Job scheduler key points',
    when: 'Delayed jobs, cron at scale, "send this in 24 h" — deceptively simple, senior favorite',
    code: [
      'due-time index: Redis {{ZSET}} scored by run_at, or SQL',
      '  WHERE run_at <= now() ... FOR UPDATE {{SKIP LOCKED}} (poll each second)',
      'ready jobs → {{queue}} → worker fleet (scheduling ≠ execution)',
      'exactly-once attempt: claim with a {{lease}} (visibility timeout);',
      '  crash → lease expires → retried — so handlers must be {{idempotent}}',
      'cron syntax → materialize the NEXT run only, reschedule after firing',
      'misfire policy (scheduler was down): run once now vs skip — per job',
    ],
    trade: {
      pros: 'Covers leases, idempotency, and queue separation in one tidy design',
      cons: 'Second-precision at 100M jobs needs sharded pollers — say how (partition by time bucket)',
    },
    gotchas: [
      'SKIP LOCKED is the SQL magic that lets many pollers share one table without stampeding',
      'Separate "due" from "run": the scheduler enqueues; workers execute — scale independently',
      'Recurring jobs: never materialize infinite futures — compute next-run lazily',
    ],
    quiz: [
      {
        q: 'FOR UPDATE SKIP LOCKED lets multiple pollers…',
        options: [
          'Read faster',
          'Each claim different due rows without blocking or double-claiming',
          'Avoid transactions',
          'Delete jobs safely',
        ],
        answer: 1,
        why: 'Locked rows are skipped, not waited on — parallel consumers, zero contention.',
      },
    ],
    cases: [
      { title: 'Design a Job Scheduler', diff: 'M' },
      { title: 'Design a Distributed Cron', diff: 'M' },
      { title: 'Design Reminder Notifications', diff: 'M' },
    ],
  },
];
