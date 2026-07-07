// World: Reliability Patterns

export const RELIABILITY_TRICKS = [
  {
    id: 'reliability/rate-limiting',
    name: 'Rate limiting algorithms',
    when: 'Protecting APIs from abuse and overload — and the follow-up "which algorithm?"',
    code: [
      'token bucket: capacity + refill rate — allows {{bursts}}  ← the default answer',
      'fixed window: simple counter — flaw: {{2×}} burst at window boundaries',
      'sliding window counter: weighted blend of two windows — smooth & cheap',
      'distributed: Redis {{INCR}} + EXPIRE (atomic via Lua), or local buckets synced async',
      'reply 429 + {{Retry-After}} header',
    ],
    trade: {
      pros: 'Token bucket handles real traffic (bursty) with two tunable numbers',
      cons: 'Central Redis adds a hop per request — local-first hybrids for hot paths',
    },
    gotchas: [
      'Name the fixed-window edge flaw unprompted — it is the standard trap',
      'Limit per WHAT: user, IP, API key, endpoint — often layered',
      'Fail-open vs fail-closed when the limiter store dies — depends on endpoint sensitivity; say that',
    ],
    quiz: [
      {
        q: 'Fixed-window counting fails because…',
        options: [
          'Counters overflow',
          'A burst straddling the boundary passes 2× the limit in seconds',
          'It needs too much memory',
          'Redis can’t do it',
        ],
        answer: 1,
        why: '100 requests at 0:59 + 100 at 1:01 — both windows individually legal.',
      },
    ],
    cases: [
      { title: 'Design a Rate Limiter', diff: 'M' },
      { title: 'Design an API Gateway', diff: 'M' },
      { title: 'Design a Public API', diff: 'M' },
    ],
  },
  {
    id: 'reliability/circuit-breaker',
    name: 'Circuit breaker',
    when: 'A dependency is failing — stop hammering it and fail fast instead',
    code: [
      'closed: normal calls, count failures',
      'threshold crossed → {{open}}: fail instantly, no calls out',
      'cooldown → {{half-open}}: let a few probes through',
      'probes succeed → close · fail → open again',
      'pair with a {{fallback}}: cached data, default value, or degraded feature',
    ],
    trade: {
      pros: 'Protects the CALLER’s threads and gives the dependency room to recover',
      cons: 'Thresholds need tuning; a flapping breaker is its own outage',
    },
    gotchas: [
      'The killer detail: without a breaker, threads blocked on a dead dependency exhaust the caller — cascade',
      'Per-dependency breakers (not global) — one bad service shouldn’t trip everything',
      'Always answer "and then what?" — the fallback is half the pattern',
    ],
    quiz: [
      {
        q: 'The half-open state exists to…',
        options: [
          'Halve the traffic forever',
          'Probe recovery with limited requests before fully closing',
          'Log errors',
          'Warm caches',
        ],
        answer: 1,
        why: 'Full reopen after a blind timer would re-melt a still-sick dependency.',
      },
    ],
    cases: [
      { title: 'Any microservices deep dive', diff: 'M' },
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design a News Feed', diff: 'M' },
    ],
  },
  {
    id: 'reliability/retries-timeouts',
    name: 'Timeouts, retries & idempotency',
    when: 'Every network call, everywhere — the hygiene trio that prevents cascades',
    code: [
      'timeout EVERY call — and propagate the {{deadline}} downstream',
      'retry only {{idempotent}} ops · budget: ~3 attempts,',
      '  exponential backoff + {{jitter}}',
      'retry at ONE layer — stacked retries {{multiply}} (3×3×3 = 27 calls)',
      'idempotency key on writes turns retries from dangerous to free',
    ],
    trade: {
      pros: 'This trio is most of the difference between a wobble and an outage',
      cons: 'Aggressive retries against a struggling service are a self-DDoS',
    },
    gotchas: [
      'The retry-amplification math (3 layers = 27×) is a favorite senior probe — volunteer it',
      '"Did the payment go through?" timeout ambiguity is WHY idempotency keys exist',
      'Jitter prevents synchronized retry waves — same herd math as caches',
    ],
    quiz: [
      {
        q: 'Three services each retrying 3× in a chain turns one failure into…',
        options: ['3 calls', '9 calls', '27 calls', '1 call'],
        answer: 2,
        why: 'Multiplicative — which is why you retry at one well-chosen layer.',
      },
    ],
    cases: [
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Any microservices deep dive', diff: 'M' },
      { title: 'Design a Notification System', diff: 'M' },
    ],
  },
  {
    id: 'reliability/shedding-bulkheads',
    name: 'Load shedding & bulkheads',
    when: 'Demand exceeds capacity anyway — choosing what fails, instead of everything',
    code: [
      'shed at the {{edge}}: cheap, early 429/503 — before work is invested',
      'by priority: drop {{analytics}} before user actions, free tier before paid',
      'bulkheads: isolated pools per dependency — one sick dep can’t drain all {{threads}}',
      'graceful degradation: unranked feed > no feed · stale > error',
      'brownout: switch off expensive features under load',
    ],
    trade: {
      pros: 'Systems that degrade on purpose survive what kills naive ones',
      cons: 'Requires priority decisions made BEFORE the incident',
    },
    gotchas: [
      '"What happens at 10× traffic?" wants this card — shedding order + what degrades',
      'Bulkheads are the ship metaphor: seal the flooded compartment',
      'Serving stale on DB failure (cache as fallback) is degradation gold',
    ],
    quiz: [
      {
        q: 'Bulkheading means…',
        options: [
          'Bigger servers',
          'Isolating resource pools so one dependency’s failure can’t exhaust everything',
          'Blocking all traffic',
          'Duplicating databases',
        ],
        answer: 1,
        why: 'Compartmentalization: the payment pool dies, the browse pool sails on.',
      },
    ],
    cases: [
      { title: 'Design Ticketmaster', diff: 'H' },
      { title: 'Design a News Feed', diff: 'M' },
      { title: 'Any "10× traffic" follow-up', diff: 'M' },
    ],
  },
  {
    id: 'reliability/nines-health',
    name: 'Nines, health checks & SLOs',
    when: 'Quantifying "highly available" — and wiring the machinery that maintains it',
    code: [
      '99.9% = {{8.7 h}}/yr down · 99.99% = 52 min · 99.999% = 5 min',
      'serial dependencies MULTIPLY: two 99.9% services ≈ {{99.8%}}',
      'liveness (restart me) vs {{readiness}} (stop routing to me) probes',
      'SLO → error {{budget}} → spend it on launches, freeze when burned',
      'each extra nine costs ~{{10×}} the effort — say which nine you need',
    ],
    trade: {
      pros: 'Numbers turn "reliable" from adjective into requirement',
      cons: 'Five nines is rarely worth it — over-promising reads junior',
    },
    gotchas: [
      'The serial-multiplication rule is why deep call chains hurt availability — fewer hops or async',
      'Readiness ≠ liveness confusion causes restart loops in real ops — distinguish them',
      'Error budgets make reliability a shared currency with product — very senior framing',
    ],
    quiz: [
      {
        q: 'A request path through five 99.9% services yields about…',
        options: ['99.9%', '99.5%', '99.99%', '95%'],
        answer: 1,
        why: '0.999⁵ ≈ 0.995 — availability compounds down through serial hops.',
      },
    ],
    cases: [
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Any non-functional requirements section', diff: 'E' },
      { title: 'Design a Monitoring System', diff: 'M' },
    ],
  },
  {
    id: 'reliability/observability',
    name: 'Observability: metrics, logs, traces',
    when: 'Close any design with "how do we know it works?" — BEFORE the interviewer asks',
    code: [
      'three pillars: {{metrics}} (numbers over time) · logs (events) ·',
      '  {{traces}} (one request across services, via propagated trace ids)',
      'RED per service: {{Rate}}, Errors, Duration (p50/p99)',
      'alert on {{symptoms}} (SLO burn: user-facing latency/errors),',
      '  not causes (CPU%) — dashboards for causes',
      'plus the system-specific ones: queue depth, cache hit rate, replication lag',
    ],
    trade: {
      pros: 'Volunteering the monitoring story signals you have operated systems, not just drawn them',
      cons: 'High-cardinality metrics and 100% tracing get expensive — sample',
    },
    gotchas: [
      'Name the 3-4 metrics THIS design lives by: "for the feed: fan-out lag, cache hit rate, p99 read"',
      'Trace-id propagation through queues is the detail most people miss — carry it in message headers',
      'Alert fatigue: every alert must be actionable or it trains people to ignore pages',
    ],
    quiz: [
      {
        q: 'Alerting on p99 latency rather than CPU% is better because…',
        options: [
          'CPU metrics are inaccurate',
          'It measures what users feel — causes vary, symptoms are the contract',
          'It is cheaper',
          'p99 is easier to compute',
        ],
        answer: 1,
        why: 'High CPU with happy users needs no page; slow users with idle CPUs does.',
      },
    ],
    cases: [
      { title: 'Every interview close', diff: 'E' },
      { title: 'Design a Metrics System', diff: 'M' },
      { title: 'Any "how do you operate this?" follow-up', diff: 'M' },
    ],
  },
  {
    id: 'reliability/safe-deploys',
    name: 'Safe deploys: canary, blue-green, flags',
    when: 'The "how do you ship changes without breaking it?" follow-up — an operations senior signal',
    code: [
      'canary: route {{1-5%}} of traffic to the new version, watch',
      '  error/latency deltas, then ramp — automatic {{rollback}} on regression',
      'blue-green: two full environments, {{instant}} cutover and rollback',
      'feature flags: decouple {{deploy}} from release — ship dark, enable gradually',
      'schema changes: expand → migrate → contract ({{backwards}}-compatible steps)',
    ],
    trade: {
      pros: 'Blast radius of a bad change drops from everyone to a percent',
      cons: 'Two versions run simultaneously — code and schema must tolerate it',
    },
    gotchas: [
      'The expand/contract migration dance is the answer to "how do you change a column with zero downtime?"',
      'Flags accumulate into config debt — mention cleanup discipline',
      'Canary needs real comparison metrics (same traffic mix) or it green-lights bad builds',
    ],
    quiz: [
      {
        q: 'Renaming a DB column with zero downtime requires…',
        options: [
          'A maintenance window',
          'Expand (add new column, dual-write) → backfill → switch reads → contract (drop old)',
          'Blue-green databases',
          'It cannot be done',
        ],
        answer: 1,
        why: 'Each step is backwards-compatible with the running version — no atomic flip needed.',
      },
    ],
    cases: [
      { title: 'Any "how do you deploy?" follow-up', diff: 'M' },
      { title: 'Design a Feature Flag Service', diff: 'M' },
      { title: 'Design CI/CD Infrastructure', diff: 'M' },
    ],
  },
];
