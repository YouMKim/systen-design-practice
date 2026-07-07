// World: The Interview Framework — how seniors run the room

export const FRAMEWORK_TRICKS = [
  {
    id: 'framework/requirements',
    name: 'Requirements interrogation',
    when: 'The first five minutes — turn a vague prompt into a scoped, measurable problem',
    code: [
      'functional: top {{3}} use cases only — explicitly park the rest',
      'non-functional checklist:',
      '  scale: DAU? peak QPS? read:write? data size?',
      '  latency: p{{99}} target per operation (e.g. feed < 200 ms)',
      '  consistency vs availability: decide PER {{feature}}',
      '  durability / security / cost — name them, don’t drown',
      'never assume silently — "how many users?" is YOUR question to ask',
    ],
    trade: {
      pros: 'Scoping is the #1 senior signal — it drives everything after',
      cons: 'Over-scoping burns clock — timebox to ~5 minutes',
    },
    gotchas: [
      'Saying "out of scope: analytics, moderation" earns points; ignoring them loses points',
      'Numbers you extract here ARE the capacity section — write them in a corner of the board',
      'Ask "what does success look like at p99?" — latency targets separate seniors from mids',
    ],
    quiz: [
      {
        q: 'The strongest opener for a vague prompt like "design Twitter" is…',
        options: [
          'Start drawing the load balancer',
          'List every feature Twitter has',
          'Agree on 2-3 core use cases and the scale numbers',
          'Choose the database',
        ],
        answer: 2,
        why: 'Scope + scale first — every later decision cites them.',
      },
    ],
    cases: [
      { title: 'Every interview, minute zero', diff: 'E' },
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a Payment System', diff: 'H' },
    ],
  },
  {
    id: 'framework/capacity-story',
    name: 'Estimation that earns its minutes',
    when: 'Deciding how much math to show — and making each number change the design',
    code: [
      'estimate ONLY what changes the design:',
      '  QPS → how many servers / do we shard reads?',
      '  storage → single DB vs {{sharded}} vs object store?',
      '  bandwidth → do we need a {{CDN}}?',
      'say assumptions aloud: "assume 100M DAU, {{10:1}} read:write"',
      'round hard: 86,400 s ≈ 10^5 · end every number with "{{so}}…"',
    ],
    trade: {
      pros: 'Numbers that drive decisions read as senior; numbers for show read as junior',
      cons: 'Skipping it entirely makes later choices look arbitrary',
    },
    gotchas: [
      '"…so a single Postgres handles this for year one" is a GREAT outcome — don’t over-build',
      'If the interviewer gives numbers, USE them later by name — they planted them on purpose',
    ],
    quiz: [
      {
        q: 'The point of capacity estimation in the interview is…',
        options: [
          'Showing arithmetic skill',
          'Justifying design choices with the numbers',
          'Filling five minutes',
          'Impressing with memorized constants',
        ],
        answer: 1,
        why: 'Every estimate should end in a design consequence — "so we need X".',
      },
    ],
    cases: [
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Design YouTube', diff: 'H' },
      { title: 'Every interview, minutes 5-10', diff: 'E' },
    ],
  },
  {
    id: 'framework/api-contract',
    name: 'API design conventions',
    when: 'Sketching the interface before the boxes — resources, verbs, pagination, idempotency',
    code: [
      'REST: nouns for resources, verbs come from {{HTTP methods}}',
      '  POST /v1/tweets · GET /v1/feed?cursor=abc&limit=50',
      'pagination: {{cursor}}-based — offset breaks when rows insert mid-scroll',
      'every mutating call carries an {{idempotency key}} (client UUID)',
      'version from day one (/v1/) · 4xx = caller’s fault, 5xx = mine',
    ],
    trade: {
      pros: 'A crisp contract makes the rest of the design concrete',
      cons: 'Deep REST pedantry wastes time — 3-4 endpoints is enough',
    },
    gotchas: [
      'Cursor pagination is a favorite probe: "what happens on page 2 when new items arrive?"',
      'Mention the idempotency key BEFORE they ask "what if the client retries the payment?"',
      'Don’t enumerate 15 endpoints — the 3 that carry the core flows',
    ],
    quiz: [
      {
        q: 'Offset pagination breaks because…',
        options: [
          'It is slow to parse',
          'Inserts shift rows, so pages skip or repeat items',
          'HTTP forbids it',
          'Cursors are shorter strings',
        ],
        answer: 1,
        why: 'OFFSET 50 means "50 rows from now", not "where you left off" — cursors pin position.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design Instagram', diff: 'M' },
    ],
  },
  {
    id: 'framework/high-level-pass',
    name: 'The high-level diagram pass',
    when: 'Drawing the first full picture — simple, end-to-end, and narrated',
    code: [
      'left → right: client → {{DNS/CDN}} → LB → API gateway',
      '  → stateless services → cache → DB (+ {{queue}} for async work)',
      'start SIMPLE — one DB — scale only when your numbers demand it',
      'narrate one {{read}} path AND one write path end-to-end',
      'label the arrows: HTTP? gRPC? WebSocket? — protocols are design',
    ],
    trade: {
      pros: 'A complete simple system beats a fancy incomplete one',
      cons: 'Staying too long at high level starves the deep dives',
    },
    gotchas: [
      'Stateless services are what make "add more servers" a real answer — say the word stateless',
      'Every box you draw is a promise to discuss it — don’t draw Kafka unless you mean it',
      'The walk-through catches missing arrows before the interviewer does',
    ],
    quiz: [
      {
        q: 'Why insist app servers stay stateless?',
        options: [
          'Stateless code is faster',
          'Any server can serve any request — scaling and failover become trivial',
          'It saves memory',
          'Load balancers require it',
        ],
        answer: 1,
        why: 'State lives in cache/DB; the fleet becomes interchangeable cattle.',
      },
    ],
    cases: [
      { title: 'Every interview, minutes 10-20', diff: 'E' },
      { title: 'Design WhatsApp', diff: 'M' },
      { title: 'Design a News Feed', diff: 'M' },
    ],
  },
  {
    id: 'framework/deep-dive-close',
    name: 'Deep dives & the senior close',
    when: 'The back half — you pick the battles, weigh options, and land the plane',
    code: [
      'YOU propose 2-3 deep dives — the {{bottleneck}} components',
      'per dive: 2+ options → tradeoffs → {{commit}} to one with reasons',
      'quantify the villain: "fan-out: 100M followers × 1 write = hot spot"',
      'failure pass: kill each box aloud — hunt {{single points of failure}}',
      'close: 10× growth story + what you’d {{monitor}} in production',
    ],
    trade: {
      pros: 'Driving the agenda is THE difference between senior and mid loops',
      cons: 'Going deep on a non-bottleneck reads as poor judgment',
    },
    gotchas: [
      '"I see two options… I’d choose A here because our read:write is 100:1" — that sentence is the job',
      'Never leave a stated problem unresolved — park it explicitly or solve it',
      'Monitoring mention (p99 dashboards, queue depth alarms) lands operational maturity',
    ],
    quiz: [
      {
        q: 'When the interviewer stays silent after your high-level design, a senior should…',
        options: [
          'Wait for direction',
          'Re-explain the diagram',
          'Propose the deep dives: "the interesting problems here are X and Y — start with X?"',
          'Add more boxes',
        ],
        answer: 2,
        why: 'Seniors drive. Silence is the invitation to lead.',
      },
    ],
    cases: [
      { title: 'Every interview, minutes 20-40', diff: 'M' },
      { title: 'Design Uber', diff: 'H' },
      { title: 'Design Google Docs', diff: 'H' },
    ],
  },
];
