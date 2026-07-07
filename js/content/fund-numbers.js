// World: Estimation & Numbers — the mental math that makes designs credible

export const NUMBERS_TRICKS = [
  {
    id: 'numbers/latency-ladder',
    name: 'The latency ladder',
    when: 'Sanity-check any design instantly — is that lookup nanoseconds, micros, or millis?',
    code: [
      'L1 cache ..................... {{0.5}} ns',
      'main memory (RAM) ............ 100 ns',
      'SSD random read .............. {{100}} µs   (~1000× RAM)',
      'read 1 MB sequentially, RAM .. 250 µs',
      'same-datacenter round trip ... {{0.5}} ms',
      'read 1 MB sequentially, SSD .. 1 ms',
      'HDD seek ..................... 10 ms',
      'cross-continent round trip ... {{100}} ms',
    ],
    trade: {
      pros: 'Instant BS-detector for every design decision you make aloud',
      cons: 'Orders of magnitude only — hardware keeps shifting the constants',
    },
    gotchas: [
      'RAM → SSD → cross-region: each step is roughly 1000× — say the ratios, not just numbers',
      'Disks are fine SEQUENTIALLY — it is random access that kills (hence LSM trees, append-only logs)',
      'A 100 ms inter-region hop means "chatty cross-region calls" is never the answer',
    ],
    quiz: [
      {
        q: 'Random read from SSD vs RAM is roughly…',
        options: ['2× slower', '10× slower', '1000× slower', 'the same'],
        answer: 2,
        why: '~100 µs vs ~100 ns — three orders of magnitude, the reason caches exist.',
      },
    ],
    cases: [
      { title: 'Every capacity estimation', diff: 'E' },
      { title: 'Design a Distributed Cache', diff: 'M' },
      { title: 'Design a CDN', diff: 'M' },
    ],
  },
  {
    id: 'numbers/powers-bytes',
    name: 'Powers of two & object sizes',
    when: 'Convert between item counts and storage without a calculator',
    code: [
      '2^10 ≈ 10^3 = 1 {{KB}} (thousand)',
      '2^20 ≈ 10^6 = 1 MB (million)',
      '2^30 ≈ 10^9 = 1 {{GB}} (billion)',
      '2^40 ≈ 10^12 = 1 TB (trillion)',
      'char 1 B · int/timestamp 4-8 B · UUID {{16}} B',
      'tweet ~300 B · DB row ~1 KB · photo ~{{200 KB}}-2 MB · 1 min HD video ~50 MB',
    ],
    trade: {
      pros: 'Counts ↔ bytes conversions become instant',
      cons: 'Media sizes vary 10× with codecs — state assumptions',
    },
    gotchas: [
      'The ≈ between 2^10 and 10^3 is what makes mental math possible — use powers of 10',
      'Metadata is tiny, media is everything: 1B text rows ≈ 1 TB, but 1B photos ≈ 200+ TB',
    ],
    quiz: [
      {
        q: 'A billion 1 KB rows is roughly…',
        options: ['1 GB', '100 GB', '1 TB', '100 TB'],
        answer: 2,
        why: '10^9 × 10^3 B = 10^12 B = 1 TB.',
      },
    ],
    cases: [
      { title: 'Design Instagram', diff: 'M' },
      { title: 'Design Dropbox', diff: 'M' },
      { title: 'Every capacity estimation', diff: 'E' },
    ],
  },
  {
    id: 'numbers/qps-math',
    name: 'DAU → QPS in your head',
    when: 'Turn "100M daily users" into request rates in ten seconds flat',
    code: [
      'seconds per day = 86,400 ≈ {{10^5}}   (round for math)',
      'avg QPS = DAU × actions/day ÷ 10^5',
      'peak QPS ≈ {{2-3×}} average (rule of thumb)',
      'example: 100M DAU × 10 reads = 10^9 ÷ 10^5 = {{10,000}} QPS avg',
      'state the read:write ratio — often {{10:1}} to 100:1',
    ],
    trade: {
      pros: 'Ten-second math that anchors every scaling decision after it',
      cons: 'Averages hide hot spots — peak factor and hot keys still bite',
    },
    gotchas: [
      'Round 86,400 to 10^5 OUT LOUD — precision theater wastes interview minutes',
      '10k QPS is a handful of servers; 1M QPS is an architecture — know which regime you are in',
      'Reads and writes scale differently — split them before designing',
    ],
    quiz: [
      {
        q: '50M DAU, 20 requests each — average QPS ≈',
        options: ['1,000', '10,000', '100,000', '1,000,000'],
        answer: 1,
        why: '10^9 requests/day ÷ 10^5 s = 10^4.',
      },
    ],
    cases: [
      { title: 'Design Twitter', diff: 'M' },
      { title: 'Design a URL Shortener', diff: 'E' },
      { title: 'Every capacity estimation', diff: 'E' },
    ],
  },
  {
    id: 'numbers/storage-math',
    name: 'Storage estimation template',
    when: 'Size the database and decide if sharding is needed before drawing boxes',
    code: [
      'storage/day = items/day × item size',
      'example: 100M posts × 1 KB = {{100 GB}}/day',
      '5 years ≈ {{2,000}} days → ×2000 → 200 TB',
      '× replication factor {{3}} → 600 TB raw',
      'media check: 10M photos × 2 MB = {{20 TB}}/day — media dwarfs text',
    ],
    trade: {
      pros: 'Tells you single-box vs sharded vs object-store in one line of math',
      cons: 'Ignores indexes/overhead (~2×) — pad and say so',
    },
    gotchas: [
      'End with the "so what": 600 TB → "we shard from day one, ~100 shards of 6 TB"',
      'Always multiply by replication (3×) — interviewers notice when you forget',
      'Text goes in the DB, media goes to object storage — different math entirely',
    ],
    quiz: [
      {
        q: '1M new 1 KB records/day for 3 years (~1000 days), 3× replicated ≈',
        options: ['~3 GB', '~30 GB', '~3 TB', '~300 TB'],
        answer: 2,
        why: '1 GB/day × 1000 × 3 = 3 TB.',
      },
    ],
    cases: [
      { title: 'Design YouTube', diff: 'H' },
      { title: 'Design Instagram', diff: 'M' },
      { title: 'Every capacity estimation', diff: 'E' },
    ],
  },
  {
    id: 'numbers/bandwidth-8020',
    name: 'Bandwidth & the 80/20 rule',
    when: 'Size the cache and the pipes — traffic is never uniform',
    code: [
      'bandwidth = QPS × payload size',
      'example: 10k QPS × 100 KB = {{1 GB/s}} — CDN territory',
      '80/20: {{20%}} of items get 80% of traffic → cache that 20%',
      'cache size ≈ daily volume × 0.2 × object size',
      'websockets: plan ~{{100k}} concurrent connections per gateway box',
    ],
    trade: {
      pros: 'Justifies cache sizes and fleet counts with one line each',
      cons: 'Skew varies — viral events break the 80/20 assumption',
    },
    gotchas: [
      'Egress bandwidth is often the REAL cost at video/image scale — mention CDN offload %',
      'Connections ≠ QPS: a million idle websockets is a memory problem, not a CPU one',
    ],
    quiz: [
      {
        q: '10M concurrent websocket users at ~100k conns/box needs roughly…',
        options: ['10 gateways', '100 gateways', '1,000 gateways', '1 big gateway'],
        answer: 1,
        why: '10M ÷ 100k = 100 boxes (plus headroom for failover).',
      },
    ],
    cases: [
      { title: 'Design WhatsApp', diff: 'M' },
      { title: 'Design YouTube', diff: 'H' },
      { title: 'Design a CDN', diff: 'M' },
    ],
  },
  {
    id: 'numbers/cost-awareness',
    name: 'Cloud cost instincts',
    when: 'The staff-flavored follow-up: "roughly what does this cost, and what dominates?"',
    code: [
      'egress {{bandwidth}} dominates media systems (~$0.05-0.09/GB) —',
      '  CDN offload is a COST feature, not just latency',
      'storage tiers: hot SSD DB ~$0.10+/GB-mo · S3 ~{{$0.02}} · glacier ~$0.004',
      '  → lifecycle old data {{downward}} automatically',
      'compute: reserved/committed ≈ {{half}} of on-demand — for steady load',
      'a cache isn’t only speed: 90% hit rate = 10× fewer DB {{replicas}}',
      'quick sanity: 1 PB in S3 ≈ ${{20k}}/mo before egress',
    ],
    trade: {
      pros: 'Cost-shaped thinking separates staff answers from correct-but-expensive ones',
      cons: 'Exact prices drift — reason in ratios and orders of magnitude',
    },
    gotchas: [
      '"Store video in the DB vs S3" is a 5-10× cost error before it is an architecture error — say both',
      'Cross-AZ/region traffic is billed too — chatty microservices have a literal price',
      'The senior close: "I’d also lifecycle cold data to object storage — cuts storage cost ~5×"',
    ],
    quiz: [
      {
        q: 'For a video platform, the dominating cloud cost is usually…',
        options: [
          'Compute for the API tier',
          'Egress bandwidth serving video bytes',
          'DNS queries',
          'The metadata database',
        ],
        answer: 1,
        why: 'Petabytes leaving the network dwarf everything — hence CDN economics.',
      },
    ],
    cases: [
      { title: 'Design YouTube', diff: 'H' },
      { title: 'Design Dropbox', diff: 'M' },
      { title: 'Any staff-level cost follow-up', diff: 'H' },
    ],
  },
];
