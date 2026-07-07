// World: Classic Systems II — the heavyweight designs

export const ARENA2_TRICKS = [
  {
    id: 'arena2/video-platform',
    name: 'Video platform key points',
    when: 'YouTube/Netflix — the upload pipeline and adaptive playback carry the interview',
    code: [
      'upload: presigned {{multipart}} → S3 → event → transcoding queue',
      'transcode to a ladder of resolutions/{{bitrates}} (ABR), plus thumbnails',
      'playback: HLS/DASH — video becomes a playlist of ~{{4 s}} segments',
      '  → segments are static files → the {{CDN}} does the heavy lifting',
      'player switches quality PER {{segment}} based on measured bandwidth',
      'view counts: buffered/async (write-back) — never a sync DB hit',
    ],
    trade: {
      pros: 'Once video = static segments, "streaming" reduces to CDN + metadata',
      cons: 'Transcoding is a compute monster — the queue/worker fleet is its own design',
    },
    gotchas: [
      'The insight interviewers wait for: adaptive streaming is CLIENT-driven over plain HTTP — no magic server',
      'Transcode fan-out: one upload → dozens of rendition jobs → parallelize by segment for speed',
      'Egress cost/offload percentage is the business number — mention 95%+ from CDN',
    ],
    quiz: [
      {
        q: 'Adaptive bitrate works because…',
        options: [
          'Servers throttle streams',
          'The client picks the next 4s segment from whichever quality matches its bandwidth',
          'CDNs re-encode on the fly',
          'TCP handles it',
        ],
        answer: 1,
        why: 'Pre-encoded ladders + client choice per segment — dumb servers, smart players.',
      },
    ],
    cases: [
      { title: 'Design YouTube', diff: 'H' },
      { title: 'Design Netflix', diff: 'H' },
      { title: 'Design TikTok', diff: 'H' },
    ],
  },
  {
    id: 'arena2/web-crawler',
    name: 'Web crawler key points',
    when: 'Billions of pages with politeness, dedupe, and freshness — a queue-discipline problem',
    code: [
      'frontier: priority queue of URLs · {{politeness}} = per-domain',
      '  sub-queues + crawl delay (never hammer one host)',
      'seen-URL check: {{bloom filter}} — billions of URLs in GBs of RAM',
      'content dedupe (mirrors): {{simhash}}/fingerprints',
      'robots.txt + DNS results {{cached}} per domain',
      'freshness: re-crawl priority = change rate × importance',
    ],
    trade: {
      pros: 'Shows queue discipline, probabilistic structures, and etiquette in one design',
      cons: 'Traps everywhere: crawler traps, redirect loops, infinite calendars',
    },
    gotchas: [
      'Politeness is the #1 probe — a distributed crawler must coordinate per-domain rate, not per-worker',
      'Bloom-filter false positives = skipping a few unseen URLs — acceptable, say why',
      'Parsing/rendering (JS pages) is 10× the compute of fetching — separate the fleets',
    ],
    quiz: [
      {
        q: 'Per-domain sub-queues exist primarily to…',
        options: [
          'Speed up DNS',
          'Enforce politeness — bound concurrent requests and delay per host',
          'Compress URLs',
          'Simplify sharding',
        ],
        answer: 1,
        why: 'The frontier’s job is not just order but restraint — you are a guest on their servers.',
      },
    ],
    cases: [
      { title: 'Design a Web Crawler', diff: 'M' },
      { title: 'Design Google Search (crawl side)', diff: 'H' },
      { title: 'Design a Site Archiver', diff: 'M' },
    ],
  },
  {
    id: 'arena2/ride-matching',
    name: 'Ride matching key points',
    when: 'Uber/Lyft — a write-storm of locations meeting a low-latency spatial query',
    code: [
      'drivers ping every ~{{4 s}} → in-memory geo grid ({{geohash}} cells),',
      '  sharded by {{city}} — the natural partition',
      'match: rider’s cell + 8 neighbors → candidates → rank by {{ETA}},',
      '  not straight-line distance',
      'trip = state machine (requested→matched→enroute→done), persisted',
      'location history → Kafka → analytics/surge (not the hot path)',
      'surge pricing = demand/supply per cell, computed on the stream',
    ],
    trade: {
      pros: 'Memory-grid + city sharding tames both the write and query storms',
      cons: 'In-memory state needs replication and city-failover stories',
    },
    gotchas: [
      'Do the write math: 1M drivers ÷ 4 s = 250k location writes/s — THAT is why it is memory, not Postgres',
      'ETA-not-distance is the detail that shows product sense (rivers, one-ways)',
      'Matching contention (two riders, one driver) → short offer-lock with timeout',
    ],
    quiz: [
      {
        q: 'Driver locations live in memory grids rather than a database because…',
        options: [
          'Databases lack geo types',
          '250k+ ephemeral writes/s of instantly-stale data don’t deserve durable storage',
          'Memory is cheaper',
          'GPS is inaccurate',
        ],
        answer: 1,
        why: 'A location is worthless in 8 seconds — durability would buy nothing.',
      },
    ],
    cases: [
      { title: 'Design Uber', diff: 'H' },
      { title: 'Design DoorDash', diff: 'H' },
      { title: 'Design Find My Friends', diff: 'M' },
    ],
  },
  {
    id: 'arena2/ticket-booking',
    name: 'Ticket booking key points',
    when: 'Ticketmaster — contention on scarce inventory plus money, under a stampede',
    code: [
      'seat hold: short {{TTL reservation}} (5-10 min) or optimistic',
      '  {{version}} check at purchase — never long pessimistic locks',
      'flow: reserve → pay → confirm — a {{saga}} with compensation (release on fail)',
      'payment + booking idempotency key stops the {{double-click}} double-charge',
      'on-sale stampede: virtual {{waiting room}} queue admits in batches',
      'the last line of defense: DB {{unique}} constraint per seat',
    ],
    trade: {
      pros: 'Concentrates consistency, contention, and payments — a senior showcase',
      cons: 'Every choice (hold TTL, queue size) is a product tradeoff too',
    },
    gotchas: [
      '"What if they never pay?" — the TTL answers it; expiry releases automatically',
      'Oversell prevention is layered: app logic AND the constraint — belts and suspenders',
      'The waiting room converts a thundering herd into a drip — same shape as load shedding',
    ],
    quiz: [
      {
        q: 'The DB unique constraint on (event, seat) exists because…',
        options: [
          'Indexes need it',
          'It is the final race-proof guarantee even if app-level holds have bugs',
          'It speeds up queries',
          'Regulations require it',
        ],
        answer: 1,
        why: 'Application locks can race; the constraint physically cannot double-sell.',
      },
    ],
    cases: [
      { title: 'Design Ticketmaster', diff: 'H' },
      { title: 'Design Hotel Booking', diff: 'M' },
      { title: 'Design Flash Sales', diff: 'H' },
    ],
  },
  {
    id: 'arena2/collab-editing',
    name: 'Collaborative editing key points',
    when: 'Google Docs / Figma — concurrent edits to one document without a merge dialog',
    code: [
      'OT (operational transform): transform ops against concurrent ones —',
      '  needs a {{central}} server assigning order (Google Docs)',
      'CRDT: operations designed to {{commute}} — merges anywhere,',
      '  works {{offline}}, costs memory/tombstones (Figma-ish, local-first)',
      'transport: websocket sessions per doc · presence/cursors via',
      '  ephemeral {{pub/sub}} (not persisted)',
      'history: periodic snapshots + op log',
    ],
    trade: {
      pros: 'Naming both OT and CRDT with one tradeoff each is exactly senior-level',
      cons: 'Implementing either correctly is a research-grade rabbit hole — scope it',
    },
    gotchas: [
      'The choice hinges on offline: heavy offline/P2P → CRDT; always-connected + server → OT is simpler',
      'Doc sessions are sticky (one doc’s users → same server) — a rare LEGITIMATE sticky-session case',
      'Cursors/presence are throwaway state — never write them to the DB',
    ],
    quiz: [
      {
        q: 'CRDTs beat OT specifically when…',
        options: [
          'Documents are large',
          'Clients edit offline or peer-to-peer — no central sequencer available',
          'Latency is low',
          'The team knows JavaScript',
        ],
        answer: 1,
        why: 'Commutative merges need no authority; OT leans on a server-assigned order.',
      },
    ],
    cases: [
      { title: 'Design Google Docs', diff: 'H' },
      { title: 'Design Figma multiplayer', diff: 'H' },
      { title: 'Design a Collaborative Whiteboard', diff: 'M' },
    ],
  },
  {
    id: 'arena2/file-sync',
    name: 'File sync (Dropbox) key points',
    when: 'Sync gigabyte files across devices without re-uploading gigabytes',
    code: [
      'split files into ~{{4 MB}} chunks · address each by its',
      '  content {{hash}} (chunk id = SHA-256)',
      'delta sync: upload only {{changed}} chunks; a file = list of chunk ids',
      'dedupe: identical chunks stored ONCE — even across {{users}}',
      'metadata DB: file → version → chunk list · blobs in object storage',
      'change notify: server → devices via {{long-poll}}/push, then fetch deltas',
      'conflicts: never merge silently — create a {{conflicted copy}}',
    ],
    trade: {
      pros: 'Chunking turns huge-file sync into small-diff sync + free dedupe',
      cons: 'Chunk bookkeeping and versions make the metadata DB the real system',
    },
    gotchas: [
      'The chunk-hash insight carries the whole interview: storage, bandwidth, AND dedupe fall out of it',
      'Fixed chunk boundaries break on inserts — mention content-defined chunking (rolling hash) as the fix',
      'The "conflicted copy" answer beats clever merging — user files are not CRDTs',
    ],
    quiz: [
      {
        q: 'Content-addressed chunks give deduplication for free because…',
        options: [
          'Hashes are small',
          'Identical content always produces the same chunk id — store once, reference many',
          'Compression works better',
          'S3 requires it',
        ],
        answer: 1,
        why: 'The hash IS the identity — a thousand copies of the same PDF cost one blob.',
      },
    ],
    cases: [
      { title: 'Design Dropbox', diff: 'M' },
      { title: 'Design Google Drive', diff: 'M' },
      { title: 'Design a Backup Service', diff: 'M' },
    ],
  },
  {
    id: 'arena2/payments',
    name: 'Payment system key points',
    when: 'Money moves — idempotency, an immutable ledger, and reconciliation carry the interview',
    code: [
      'idempotency record per key: {{state machine}} (started → succeeded/failed),',
      '  durable + strongly consistent — retry returns the {{stored}} result',
      'double-entry {{ledger}}: immutable credit+debit pairs that sum to zero;',
      '  balances are DERIVED, never edited in place',
      'PSP (Stripe/bank) is async: submit → {{webhook}} result → update saga',
      'reconciliation job: your ledger vs PSP {{reports}}, daily — mismatches alert',
      'exactly-once EFFECT = at-least-once retries + idempotency, everywhere',
    ],
    trade: {
      pros: 'The domain where CP choices, sagas, and idempotency all become mandatory',
      cons: 'Every simplification you make will be probed — money forgives nothing',
    },
    gotchas: [
      'The staff-level detail: idempotency is a durable state machine, not a cache lookup — in-flight keys must block/return, not re-execute',
      '"Why a ledger instead of a balance column?" — auditability, no lost updates, derived balances can be rebuilt',
      'Timeout to the PSP is UNKNOWN, not failed — query or wait for the webhook; never blind-retry a charge',
    ],
    quiz: [
      {
        q: 'A payment request times out at the PSP. The correct next move is…',
        options: [
          'Retry the charge immediately',
          'Mark it failed',
          'Treat it as unknown — poll status / await the webhook before any retry',
          'Refund it',
        ],
        answer: 2,
        why: 'The charge may have succeeded — blind retry is the double-charge bug idempotency exists to stop.',
      },
    ],
    cases: [
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design Stripe', diff: 'H' },
      { title: 'Design a Banking Ledger', diff: 'H' },
    ],
  },
];
