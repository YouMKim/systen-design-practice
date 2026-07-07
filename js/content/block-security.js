// World: Auth & Security

export const SECURITY_TRICKS = [
  {
    id: 'security/sessions-vs-jwt',
    name: 'Sessions vs JWT',
    when: 'Deciding how users stay logged in — the tradeoff is revocation vs statelessness',
    code: [
      'session: random id in a cookie → server-side store lookup',
      '  → instant {{revocation}}, one extra lookup per request',
      'JWT: signed claims held by the client — {{stateless}} verification',
      '  → revocation is hard: short TTL ({{15 min}}) + refresh-token rotation',
      'JWT payload is only {{base64}} — readable, never put secrets in it',
      'default: sessions for web apps, JWTs for APIs/service-to-service',
    ],
    trade: {
      pros: 'Either scales; knowing WHY you chose is what is being tested',
      cons: 'JWT logout/ban requires a denylist — quietly reintroducing state',
    },
    gotchas: [
      '"How do you log someone out instantly with JWTs?" — you mostly don’t; short TTL + refresh revocation is the honest answer',
      'Cookie flags matter: HttpOnly, Secure, SameSite — one breath, big signal',
      'Session store = Redis with TTL; it is on the hot path, size it',
    ],
    quiz: [
      {
        q: 'The fundamental JWT weakness vs sessions is…',
        options: [
          'Size on the wire',
          'A signed token stays valid until expiry — instant revocation needs server state again',
          'Weak cryptography',
          'Browser support',
        ],
        answer: 1,
        why: 'Statelessness cuts both ways: nothing to look up, nothing to delete.',
      },
    ],
    cases: [
      { title: 'Design an Auth Service', diff: 'M' },
      { title: 'Design a Public API', diff: 'M' },
      { title: 'Any login flow follow-up', diff: 'E' },
    ],
  },
  {
    id: 'security/oauth-flow',
    name: 'OAuth2 + OIDC in one breath',
    when: '"Sign in with Google" or third-party API access — narrate the code flow',
    code: [
      'authorization-code flow (+ {{PKCE}} for public clients):',
      'app → auth server: user consents → redirect back with a {{code}}',
      'app exchanges code (+ secret / PKCE verifier) for {{access token}}',
      '  + refresh token',
      'access token: short-lived, carries {{scopes}} · refresh: rotates',
      'OIDC = OAuth2 + id_token (who the user IS)',
    ],
    trade: {
      pros: 'Users never hand your app their password; blast radius is scoped',
      cons: 'Many moving parts — redirect bugs are the classic implementation hole',
    },
    gotchas: [
      'Why the code indirection? tokens never transit the browser URL — say it',
      'OAuth = authorization (what you may do); OIDC = authentication (who you are)',
      'PKCE exists because mobile/SPA clients can’t keep a secret',
    ],
    quiz: [
      {
        q: 'The authorization CODE exists so that…',
        options: [
          'Users type less',
          'The access token is fetched server-to-server, never exposed in browser redirects',
          'It expires faster',
          'Google requires it',
        ],
        answer: 1,
        why: 'The front channel (browser) only sees a one-time code; tokens ride the back channel.',
      },
    ],
    cases: [
      { title: 'Design an Auth Service', diff: 'M' },
      { title: 'Design "Sign in with X"', diff: 'M' },
      { title: 'Design an API Platform', diff: 'M' },
    ],
  },
  {
    id: 'security/api-signing',
    name: 'API keys & request signing',
    when: 'Machine-to-machine auth — beyond "put a key in the header"',
    code: [
      'plain API key: identify + bill the caller — rotate, scope, never in {{URLs}} (logs!)',
      'HMAC signing (AWS-style): sign method+path+body+timestamp with a {{secret}}',
      '  server recomputes → tamper-proof',
      'replay defense: signed {{timestamp}} (±5 min) + nonce cache',
      'webhooks: the PROVIDER signs the payload; you {{verify}} before trusting',
    ],
    trade: {
      pros: 'HMAC gives integrity + authenticity without TLS-client-cert complexity',
      cons: 'Clock skew and canonicalization bugs are the classic failure modes',
    },
    gotchas: [
      'Keys in query strings end up in access logs and browser history — header or bust',
      '"How do you know the webhook is really from Stripe?" — signature verification, always',
      'Per-client keys enable per-client rate limits and revocation',
    ],
    quiz: [
      {
        q: 'Signing requests with a timestamp defends against…',
        options: ['SQL injection', 'Replay of captured requests', 'DDoS', 'Phishing'],
        answer: 1,
        why: 'A captured signed request expires in minutes — replays fail the freshness check.',
      },
    ],
    cases: [
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design a Webhook System', diff: 'M' },
      { title: 'Design a Public API', diff: 'M' },
    ],
  },
  {
    id: 'security/encryption-secrets',
    name: 'Encryption & secrets hygiene',
    when: 'The "how is data protected?" sweep — cover it in four lines and move on',
    code: [
      'in transit: {{TLS}} everywhere — including service-to-service (mTLS in meshes)',
      'at rest: disk/volume encryption + {{envelope}} encryption via KMS for fields',
      'passwords: {{bcrypt/argon2}} (slow, salted) — never reversible encryption',
      'secrets: vault/KMS + rotation — never in code, configs, or {{logs}}',
      'PII: minimize, mask in logs, plan deletion (GDPR asks!)',
    ],
    trade: {
      pros: 'A crisp sweep here closes the security box confidently',
      cons: 'Field-level encryption complicates search and indexing — mention it if relevant',
    },
    gotchas: [
      'Hashing vs encryption for passwords is a filter question — bcrypt/argon2, salted, slow on purpose',
      'Envelope encryption one-liner: data key encrypts data; KMS master key encrypts the data key',
      '"Delete my account" touching backups is the trick lurking behind GDPR mentions',
    ],
    quiz: [
      {
        q: 'Passwords are stored with bcrypt rather than AES because…',
        options: [
          'bcrypt is faster',
          'You never need the plaintext back — and slow hashing throttles brute force',
          'AES is broken',
          'bcrypt compresses better',
        ],
        answer: 1,
        why: 'One-way + deliberately expensive = stolen table stays expensive to crack.',
      },
    ],
    cases: [
      { title: 'Design an Auth Service', diff: 'M' },
      { title: 'Design a Payment System', diff: 'H' },
      { title: 'Design Dropbox', diff: 'M' },
    ],
  },
  {
    id: 'security/edge-protection',
    name: 'Edge protection (DDoS & abuse)',
    when: 'The "what about attacks?" follow-up — layered, mostly commodity answers',
    code: [
      'volumetric DDoS: absorb at the {{CDN/anycast}} edge (Cloudflare-class capacity)',
      'L7 floods: {{rate limits}} + WAF rules + bot heuristics',
      'expensive endpoints (login, search): stricter limits + {{CAPTCHA}} on anomaly',
      'validate input at the edge; {{allowlist}} > denylist',
      'internal services: never internet-routable — private subnets, security groups',
    ],
    trade: {
      pros: 'Layered commodity defenses — you rarely build these, you configure them',
      cons: 'False positives on aggressive rules lock out real users',
    },
    gotchas: [
      'The honest senior answer: "volumetric DDoS is solved with a vendor’s edge, not our servers"',
      'Login endpoints get credential-stuffed — per-IP AND per-account limits',
      'Scrapers vs users is a product call — mention it rather than pretending tech solves it',
    ],
    quiz: [
      {
        q: 'A 500 Gbps volumetric attack is absorbed by…',
        options: [
          'Autoscaling app servers',
          'The anycast CDN edge with massive aggregate capacity',
          'Database replicas',
          'Retry logic',
        ],
        answer: 1,
        why: 'You cannot out-scale a botnet at origin — soak it at the edge.',
      },
    ],
    cases: [
      { title: 'Design a Rate Limiter', diff: 'M' },
      { title: 'Design a Public API', diff: 'M' },
      { title: 'Any security follow-up', diff: 'E' },
    ],
  },
  {
    id: 'security/authorization-models',
    name: 'Authorization: RBAC, ABAC & tenancy',
    when: 'AuthN said who they are — now WHAT may they touch, and how is that enforced?',
    code: [
      'RBAC: user → {{roles}} → permissions — coarse, easy to audit',
      'ABAC: rules over {{attributes}} (owner == user, doc.org == user.org) — fine-grained',
      'resource-ownership check on EVERY object access:',
      '  WHERE id = ? AND {{owner_id}} = ?   ← the missing clause behind most breaches (IDOR)',
      'multi-tenant isolation: tenant_id on every row + every query',
      '  (or RLS policies / DB-per-tenant for hard isolation)',
      'enforce at the {{service}} layer — the gateway can’t know object ownership',
    ],
    trade: {
      pros: 'Concrete enforcement points beat "we’ll add permissions later"',
      cons: 'ABAC/policy engines (relationship-based, Zanzibar-style) are their own subsystem at scale',
    },
    gotchas: [
      'IDOR (change the id in the URL, get someone else’s data) is the #1 real-world authz bug — the WHERE clause is the fix',
      'Gateway does authentication + coarse roles; object-level checks MUST live where the data is',
      'Google Zanzibar / relationship tuples is the name-drop for "docs shared with folders shared with groups"',
    ],
    quiz: [
      {
        q: 'GET /invoices/12345 returning another customer’s invoice is a failure of…',
        options: [
          'Authentication',
          'Object-level authorization (ownership/tenancy check on the query)',
          'Encryption',
          'Rate limiting',
        ],
        answer: 1,
        why: 'The caller was authenticated fine — nobody checked the invoice was THEIRS.',
      },
    ],
    cases: [
      { title: 'Design a Multi-tenant SaaS', diff: 'H' },
      { title: 'Design Google Drive sharing', diff: 'H' },
      { title: 'Design an Auth Service', diff: 'M' },
    ],
  },
];
