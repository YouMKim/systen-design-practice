// World: Architecture & Compute

export const ARCHITECTURE_TRICKS = [
  {
    id: 'arch/monolith-vs-microservices',
    name: 'Monolith vs microservices',
    when: 'Deciding service boundaries — and defending NOT splitting things',
    code: [
      'start with a {{modular monolith}} — one deployable, clean internal boundaries',
      'split a service out only for a REASON:',
      '  independent {{scaling}} (video transcoding vs API),',
      '  independent deploys/teams, isolation of {{failure}} or tech stack',
      'every split adds: network hops, partial failure, versioned contracts,',
      '  and kills cross-boundary {{transactions}} (hello, sagas)',
      'the trap has a name: the distributed {{monolith}} — services that must deploy together',
    ],
    trade: {
      pros: 'Splitting by real forces (scale/team/fault isolation) reads as scar tissue, not fashion',
      cons: 'Premature microservices trade compile errors for 3 AM network mysteries',
    },
    gotchas: [
      '"Microservices because Netflix" is the junior tell — Netflix split for team scale, not QPS',
      'Boundary test: can this service change and deploy ALONE? If not, the boundary is wrong',
      'Cross-service joins become API fan-outs — say how the data comes back together (BFF, materialized views)',
    ],
    quiz: [
      {
        q: 'The strongest reason to extract a microservice is…',
        options: [
          'The codebase feels large',
          'A component needs to scale, deploy, or fail independently of the rest',
          'Microservices are industry standard',
          'To use a new language',
        ],
        answer: 1,
        why: 'Independence pressures justify the distributed-systems tax; aesthetics don’t.',
      },
    ],
    cases: [
      { title: 'Any architecture follow-up', diff: 'M' },
      { title: 'Design Uber', diff: 'H' },
      { title: 'Design an E-commerce Platform', diff: 'M' },
    ],
  },
  {
    id: 'arch/compute-models',
    name: 'VMs vs containers vs serverless',
    when: 'Choosing where code runs — each model trades control for operational surface',
    code: [
      'VMs: full isolation, minutes to boot — the {{legacy}}/special-needs tier',
      'containers (+K8s): seconds to start, dense packing — the {{default}} for services',
      'serverless (Lambda): zero idle cost, scales to zero — but {{cold starts}}',
      '  (100ms-seconds), execution limits, and $$ at sustained high load',
      'rule: steady traffic → containers · {{spiky/rare}} → serverless',
      '  · stateful/latency-critical → containers with warm capacity',
    ],
    trade: {
      pros: 'Matching workload shape to compute model saves real money and pages',
      cons: 'Serverless at constant 10k QPS costs multiples of reserved containers',
    },
    gotchas: [
      'Cold starts matter for user-facing p99 — mention provisioned concurrency if you pick Lambda anyway',
      'The queue-consumer fleet is serverless’s sweet spot: bursty, stateless, retry-friendly',
      'Say the boring truth: "the API tier is containers on K8s" and spend your minutes elsewhere',
    ],
    quiz: [
      {
        q: 'Serverless is the WRONG choice for…',
        options: [
          'A nightly report generator',
          'Webhook processing with bursts',
          'A latency-critical API at steady 20k QPS',
          'Image thumbnailing',
        ],
        answer: 2,
        why: 'Sustained load pays the serverless premium forever and eats cold-start p99s.',
      },
    ],
    cases: [
      { title: 'Any "where does this run?" follow-up', diff: 'E' },
      { title: 'Design a Notification System', diff: 'M' },
      { title: 'Design an Image Processing Pipeline', diff: 'M' },
    ],
  },
  {
    id: 'arch/autoscaling',
    name: 'Autoscaling & capacity headroom',
    when: '"It scales automatically" needs a metric, a limit, and a warm-up story to be true',
    code: [
      'scale on the metric that saturates FIRST: CPU for compute,',
      '  {{queue lag}} for consumers, in-flight requests for I/O-bound APIs',
      'headroom: run at ~{{60%}} so failure of a zone/instance doesn’t cascade',
      'scale-up is eager, scale-{{down}} is cautious (avoid flapping)',
      'know the lag: new pods take ~1 min, new VMs take minutes —',
      '  sudden spikes need {{warm pools}} or overprovisioning, not reaction',
      'always set a {{max}} — runaway scaling is a billing incident',
    ],
    trade: {
      pros: 'A concrete scaling policy turns "elastic" from adjective to mechanism',
      cons: 'Autoscaling cannot beat a spike faster than its warm-up lag — only headroom can',
    },
    gotchas: [
      'The DB doesn’t autoscale like the app tier — stateless scales in seconds, stateful in projects',
      'Scaling on CPU when the bottleneck is DB connections just adds more waiting workers',
      'Flash events (ticket on-sale): pre-scale on schedule; autoscaling reacts too late',
    ],
    quiz: [
      {
        q: 'For Kafka consumers, the correct autoscaling signal is…',
        options: ['CPU utilization', 'Consumer lag (messages behind)', 'Memory', 'Pod count'],
        answer: 1,
        why: 'Lag measures the actual backlog of work; CPU can look idle while lag grows.',
      },
    ],
    cases: [
      { title: 'Design Ticketmaster', diff: 'H' },
      { title: 'Any "10× traffic" follow-up', diff: 'M' },
      { title: 'Design a Video Transcoding Fleet', diff: 'M' },
    ],
  },
  {
    id: 'arch/proxies-mesh',
    name: 'Reverse proxies & service mesh',
    when: 'Who terminates TLS, retries, and observes traffic — without every service reimplementing it',
    code: [
      'reverse proxy (nginx/Envoy): TLS termination, routing, buffering,',
      '  compression — the {{front door}} of a fleet',
      'service mesh: an Envoy {{sidecar}} next to every service —',
      '  mTLS, retries/timeouts, traffic splits, metrics — as {{config}}, not code',
      'east-west (service↔service) is where the mesh earns its complexity',
      'alternative: shared client {{libraries}} — simpler, but per-language drift',
    ],
    trade: {
      pros: 'Cross-cutting network policy in one place, uniform across 50 services',
      cons: 'A mesh is real operational weight — overkill below ~dozens of services',
    },
    gotchas: [
      'Retries/timeouts at the mesh layer = consistent policy AND the retry-amplification risk in one place — tune once',
      'mTLS between services is the modern zero-trust default — one sentence, big signal',
      '"We’d start with an ingress proxy and add a mesh when service count demands it" — the calibrated answer',
    ],
    quiz: [
      {
        q: 'The sidecar pattern puts networking logic in…',
        options: [
          'The application code',
          'A proxy process deployed alongside each service instance',
          'The load balancer only',
          'The kernel',
        ],
        answer: 1,
        why: 'Every in/out packet flows through the local proxy — policy without touching app code.',
      },
    ],
    cases: [
      { title: 'Any microservices follow-up', diff: 'M' },
      { title: 'Design an API Platform', diff: 'M' },
      { title: 'Zero-trust security follow-ups', diff: 'H' },
    ],
  },
  {
    id: 'arch/cells-shuffle',
    name: 'Cell architecture & shuffle sharding',
    when: 'Limiting blast radius — the staff-level answer to "how do you contain failures?"',
    code: [
      'cells: N independent full {{stacks}}; each customer pinned to one cell',
      '  → a bad deploy or poison workload takes out {{1/N}} of users, not all',
      'route by customer id at a thin {{cell router}} layer',
      'shuffle sharding: give each customer a random {{subset}} of nodes —',
      '  two customers rarely share ALL nodes → noisy neighbor hits almost no one',
      'test cells independently · deploy {{cell by cell}} (waves)',
    ],
    trade: {
      pros: 'Converts total outages into partial ones by construction',
      cons: 'Per-cell capacity fragmentation and cross-cell features get awkward',
    },
    gotchas: [
      'This is how AWS/Slack actually bound blast radius — name-drop confidently at staff loops',
      'Shuffle sharding math: 8-choose-2 nodes = 28 combinations — two customers share both nodes ~3.6% of the time',
      'Cell size is a dial: smaller cells = smaller blast radius but more overhead',
    ],
    quiz: [
      {
        q: 'Cell-based architecture primarily buys…',
        options: [
          'Lower latency',
          'Bounded blast radius — failures cap at one cell’s share of users',
          'Cheaper compute',
          'Simpler deploys',
        ],
        answer: 1,
        why: 'Independence is the product: bad things stay contained to 1/N.',
      },
    ],
    cases: [
      { title: 'Staff-level reliability follow-ups', diff: 'H' },
      { title: 'Design a Multi-tenant SaaS', diff: 'H' },
      { title: 'Design Slack', diff: 'H' },
    ],
  },
];
