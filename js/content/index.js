// World registry: order, names, icons — and a flat concept index.

import { NUMBERS_TRICKS } from './fund-numbers.js';
import { FRAMEWORK_TRICKS } from './fund-framework.js';
import { STORAGE_TRICKS } from './fund-storage.js';
import { REPLICATION_TRICKS } from './fund-replication.js';
import { PARTITIONING_TRICKS } from './fund-partitioning.js';
import { CACHING_TRICKS } from './block-caching.js';
import { QUEUES_TRICKS } from './block-queues.js';
import { NETWORK_TRICKS } from './block-network.js';
import { RELIABILITY_TRICKS } from './block-reliability.js';
import { SECURITY_TRICKS } from './block-security.js';
import { PRIMITIVES_TRICKS } from './deep-primitives.js';
import { SEARCH_TRICKS } from './deep-search.js';
import { DATA_TRICKS } from './deep-data.js';
import { ARCHITECTURE_TRICKS } from './block-architecture.js';
import { ARENA1_TRICKS } from './arena-classics.js';
import { ARENA2_TRICKS } from './arena-advanced.js';
import { ARENA3_TRICKS } from './arena-infra.js';

export const WORLDS = [
  // The Fundamentals — the spine of every interview
  { id: 'numbers', name: 'Estimation & Numbers', icon: '📏', group: 'The Fundamentals', tricks: NUMBERS_TRICKS },
  { id: 'framework', name: 'The Interview Framework', icon: '🧭', group: 'The Fundamentals', tricks: FRAMEWORK_TRICKS },
  { id: 'storage', name: 'Storage Choices', icon: '🗄️', group: 'The Fundamentals', tricks: STORAGE_TRICKS },
  { id: 'replication', name: 'Replication & Consistency', icon: '🔁', group: 'The Fundamentals', tricks: REPLICATION_TRICKS },
  { id: 'partitioning', name: 'Partitioning & Scaling', icon: '🧩', group: 'The Fundamentals', tricks: PARTITIONING_TRICKS },
  // The Building Blocks — the boxes you draw
  { id: 'caching', name: 'Caching', icon: '⚡', group: 'The Building Blocks', tricks: CACHING_TRICKS },
  { id: 'queues', name: 'Queues & Streaming', icon: '📨', group: 'The Building Blocks', tricks: QUEUES_TRICKS },
  { id: 'network', name: 'Networking & APIs', icon: '🌐', group: 'The Building Blocks', tricks: NETWORK_TRICKS },
  { id: 'reliability', name: 'Reliability Patterns', icon: '🛡️', group: 'The Building Blocks', tricks: RELIABILITY_TRICKS },
  { id: 'security', name: 'Auth & Security', icon: '🔐', group: 'The Building Blocks', tricks: SECURITY_TRICKS },
  { id: 'arch', name: 'Architecture & Compute', icon: '🏗️', group: 'The Building Blocks', tricks: ARCHITECTURE_TRICKS },
  // The Deep Cuts — where senior loops go
  { id: 'primitives', name: 'Distributed Primitives', icon: '🧮', group: 'The Deep Cuts', tricks: PRIMITIVES_TRICKS },
  { id: 'search', name: 'Search & Specialized Storage', icon: '🔎', group: 'The Deep Cuts', tricks: SEARCH_TRICKS },
  { id: 'data', name: 'Data & Analytics', icon: '📊', group: 'The Deep Cuts', tricks: DATA_TRICKS },
  // The Arena — classic questions' key pointers
  { id: 'arena1', name: 'Classic Systems I', icon: '🏟️', group: 'The Arena', tricks: ARENA1_TRICKS },
  { id: 'arena2', name: 'Classic Systems II', icon: '🏆', group: 'The Arena', tricks: ARENA2_TRICKS },
  { id: 'arena3', name: 'Classic Systems III: Infra', icon: '🏗', group: 'The Arena', tricks: ARENA3_TRICKS },
];

export const ALL_TRICKS = WORLDS.flatMap((w) => w.tricks);

const BY_ID = new Map(ALL_TRICKS.map((t) => [t.id, t]));

export function trickById(id) {
  return BY_ID.get(id) || null;
}

export function worldOf(trickId) {
  const wid = trickId.split('/')[0];
  return WORLDS.find((w) => w.id === wid) || null;
}
