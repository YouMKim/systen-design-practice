// World: Networking & APIs

export const NETWORK_TRICKS = [
  {
    id: 'network/load-balancing',
    name: 'Load balancing layers',
    when: 'More than one server exists — the entry point of nearly every diagram',
    code: [
      'L4 (TCP): blazing fast, routes by IP/port — content-{{blind}}',
      'L7 (HTTP): routes by {{path/header/cookie}}, terminates TLS, retries',
      'algorithms: round-robin · least-{{connections}} · consistent-hash (sticky)',
      'health checks evict bad targets automatically',
      'the LB itself: redundant pair + {{DNS}}/anycast above it',
    ],
    trade: {
      pros: 'Stateless fleets + LB = the basic unit of horizontal scale',
      cons: 'Sticky sessions reintroduce state — push state to Redis instead',
    },
    gotchas: [
      '"What about the LB as a single point of failure?" — active/passive pair, DNS failover, anycast',
      'L7 buys smart routing (canaries, path-based) at some latency; L4 for raw websocket throughput',
      'Least-connections beats round-robin when request costs vary wildly',
    ],
    quiz: [
      {
        q: 'Routing /api/video/* to the video fleet needs at least…',
        options: ['L4 balancing', 'L7 balancing', 'DNS round-robin', 'Anycast'],
        answer: 1,
        why: 'Path-based routing requires reading HTTP — layer 7.',
      },
    ],
    cases: [
      { title: 'Every high-level diagram', diff: 'E' },
      { title: 'Design WhatsApp', diff: 'M' },
      { title: 'Design a CDN', diff: 'M' },
    ],
  },
  {
    id: 'network/dns-geo',
    name: 'DNS, anycast & geo-routing',
    when: 'Users on multiple continents — getting them to the NEAREST healthy region',
    code: [
      'GeoDNS: resolve the same name to the {{closest}} region’s IPs',
      'anycast: one IP advertised from many POPs — BGP routes to nearest (CDNs, DNS itself)',
      'failover: health-checked DNS with LOW {{TTL}} (30-60s) to shift traffic',
      'client stickiness: DNS caching means moves are {{slow}} — not for instant failover',
      'inside a region, the LB takes over',
    ],
    trade: {
      pros: 'Global latency drops from 300ms to regional ~30ms',
      cons: 'DNS caching disobeys TTLs; anycast needs network ownership',
    },
    gotchas: [
      'Multi-region designs start here — "how does a user in Tokyo reach the Tokyo stack?"',
      'DNS failover is minutes-grade; in-region LB failover is seconds-grade — layer them',
      'Data gravity follows: geo-routed users need geo-local reads (replicas) too',
    ],
    quiz: [
      {
        q: 'Anycast gives CDNs…',
        options: [
          'Encryption',
          'One IP that lands each user at their nearest POP via BGP',
          'Faster TLS',
          'Sticky sessions',
        ],
        answer: 1,
        why: 'The network itself does the geo-routing — no per-client logic.',
      },
    ],
    cases: [
      { title: 'Design a CDN', diff: 'M' },
      { title: 'Design Netflix', diff: 'H' },
      { title: 'Multi-region follow-ups', diff: 'H' },
    ],
  },
  {
    id: 'network/rest-grpc-graphql',
    name: 'REST vs gRPC vs GraphQL',
    when: 'Choosing the API style — one sentence of justification each',
    code: [
      'REST + JSON: the {{public}} default — cacheable, debuggable, universal',
      'gRPC: {{internal}} service-to-service — protobuf (small/typed),',
      '  HTTP/2 multiplexing + streaming, codegen clients',
      'GraphQL: many client shapes (mobile vs web) — beware {{N+1}} resolvers,',
      '  caching pain, and unbounded queries',
      'default combo: REST at the edge, {{gRPC}} inside',
    ],
    trade: {
      pros: 'A one-liner per choice keeps the interview moving with credibility',
      cons: 'GraphQL gateways need query cost limits or clients will DoS you politely',
    },
    gotchas: [
      'Don’t litigate this long — name the choice, the reason, move on',
      'gRPC through browsers needs a proxy (grpc-web) — hence REST at the edge',
      'Protobuf schema evolution (field numbers, no renumbering) is the depth question behind gRPC',
    ],
    quiz: [
      {
        q: 'The strongest case for GraphQL is…',
        options: [
          'It is newer than REST',
          'Diverse clients need different shapes of the same data without N custom endpoints',
          'It is faster on the wire',
          'Easier caching',
        ],
        answer: 1,
        why: 'Client-declared shapes solve the mobile-vs-web over/under-fetch problem.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Any microservices follow-up', diff: 'M' },
      { title: 'Design a Public API', diff: 'M' },
    ],
  },
  {
    id: 'network/realtime-transports',
    name: 'WebSocket vs SSE vs long-polling',
    when: 'The server must push — chat, feeds, live scores — pick the lightest tool that works',
    code: [
      'long-polling: request parks until data/timeout — works {{everywhere}}, chatty',
      'SSE: one-way server→client stream over HTTP — feeds/notifications,',
      '  auto-{{reconnect}} built in',
      'WebSocket: {{full-duplex}} — chat, games, collab editors',
      'WS at scale: gateway fleet (~{{100k}} conns/box), conn registry, heartbeats',
      'rule: only pushing? prefer {{SSE}} — simpler than WS',
    ],
    trade: {
      pros: 'Right-sizing the transport avoids running a websocket fleet for a news ticker',
      cons: 'WS state (which user on which box) is a whole subsystem — the registry',
    },
    gotchas: [
      '"Why not WebSocket for everything?" — connection state, LB affinity, and ops cost; SSE piggybacks on plain HTTP',
      'The conn registry (user → gateway) in Redis is the crux of chat designs',
      'Heartbeat/ping-pong intervals detect dead connections — mention ~30s',
    ],
    quiz: [
      {
        q: 'Live sports scores to a read-only web page — lightest fit?',
        options: ['WebSocket', 'Server-Sent Events', 'Long-polling', 'gRPC streaming'],
        answer: 1,
        why: 'One-way push over plain HTTP with free reconnect — WS buys nothing here.',
      },
    ],
    cases: [
      { title: 'Design WhatsApp', diff: 'M' },
      { title: 'Design a Live Leaderboard', diff: 'M' },
      { title: 'Design Google Docs', diff: 'H' },
    ],
  },
  {
    id: 'network/api-gateway',
    name: 'API gateway & service discovery',
    when: 'Many services, one front door — where cross-cutting concerns live',
    code: [
      'gateway centralizes: {{authN/authZ}}, rate limiting, routing,',
      '  TLS termination, request logging, response shaping',
      'services register in a {{discovery}} registry (etcd/Consul/K8s DNS)',
      'gateway/mesh resolves names → healthy instances',
      'keep business logic {{out}} of the gateway — thin edge, smart services',
    ],
    trade: {
      pros: 'One place for the boring-but-critical concerns; services stay clean',
      cons: 'A fat gateway becomes a shared bottleneck and a deploy chokepoint',
    },
    gotchas: [
      'Rate limiting and auth at the gateway is where those deep-dives attach',
      'The gateway scales horizontally like any stateless tier — say so before asked',
      '"How does service A find service B?" — registry + client/mesh load balancing, not hardcoded IPs',
    ],
    quiz: [
      {
        q: 'Auth checks belong at the gateway because…',
        options: [
          'Services can’t do auth',
          'One enforcement point — unauthenticated junk never reaches internal services',
          'It is faster there',
          'JWTs require it',
        ],
        answer: 1,
        why: 'Centralized policy + defense in depth; services then trust verified identity headers.',
      },
    ],
    cases: [
      { title: 'Design a Rate Limiter', diff: 'M' },
      { title: 'Any microservices follow-up', diff: 'M' },
      { title: 'Design an API Platform', diff: 'M' },
    ],
  },
  {
    id: 'network/tcp-udp-quic',
    name: 'TCP vs UDP vs QUIC',
    when: 'Latency-sensitive transports — handshakes and head-of-line blocking decide it',
    code: [
      'TCP: reliable, ordered — costs a {{handshake}} RTT (+TLS ≈ 1-2 more)',
      '  → keep-alive / connection {{reuse}} matters at scale',
      'UDP: fire-and-forget — for traffic where late = {{worthless}}',
      '  (live video, game state, VoIP) — app handles loss itself',
      'TCP head-of-line blocking: one lost packet stalls {{everything}} behind it',
      'QUIC (HTTP/3): UDP + TLS built-in, independent {{streams}} —',
      '  0/1-RTT setup, no cross-stream HOL blocking, connection migration (mobile!)',
    ],
    trade: {
      pros: 'Right transport per traffic class — reliability is not always a feature',
      cons: 'UDP means you own retransmission/ordering wherever you DO need it',
    },
    gotchas: [
      'The one-liner: "for live media, a retransmitted frame arrives too late to matter — UDP + FEC beats TCP"',
      'HTTP/2 multiplexes streams but still shares ONE TCP pipe — QUIC is what actually fixes HOL blocking',
      'QUIC connection migration = wifi→cellular without reconnect — the mobile-app detail worth naming',
    ],
    quiz: [
      {
        q: 'Live video streaming favors UDP-based transport because…',
        options: [
          'UDP is encrypted',
          'A retransmitted late frame is useless — better to drop than to stall',
          'TCP costs more money',
          'UDP compresses video',
        ],
        answer: 1,
        why: 'Freshness beats completeness for realtime media; TCP insists on completeness.',
      },
    ],
    cases: [
      { title: 'Design Zoom', diff: 'H' },
      { title: 'Design a Multiplayer Game Backend', diff: 'H' },
      { title: 'Design Live Streaming', diff: 'H' },
    ],
  },
];
