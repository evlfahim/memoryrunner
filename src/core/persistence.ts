// Persistence adapter — IndexedDB save/load of memory graph and high scores.
// Framework-free: the adapter takes an IDBFactory-like object (defaults to
// globalThis.indexedDB) so it can be tested with fake-indexeddb or any
// compatible implementation.

export interface MemoryGraphSnapshot {
  visitedSeeds: number[];
  totalCuesCollected: number;
  totalDoorsOpened: number;
}

export interface HighScoreEntry {
  seed: number;
  score: number;
  distance: number;
  cuesCollected: number;
  doorsOpened: number;
  date: string; // ISO timestamp
}

export interface PersistenceAdapter {
  saveMemoryGraph(snapshot: MemoryGraphSnapshot): Promise<void>;
  loadMemoryGraph(): Promise<MemoryGraphSnapshot | null>;
  saveHighScore(entry: HighScoreEntry): Promise<void>;
  loadHighScores(limit?: number): Promise<HighScoreEntry[]>;
}

const DB_NAME = 'memoryrunner';
const DB_VERSION = 1;
const MEMORY_STORE = 'memory';
const SCORES_STORE = 'scores';
const MEMORY_KEY = 'graph';

type IDBFactoryLike = {
  open(name: string, version?: number): IDBOpenDBRequestLike;
};
type IDBOpenDBRequestLike = {
  onupgradeneeded: ((event: unknown) => void) | null;
  onsuccess: ((event: unknown) => void) | null;
  onerror: ((event: unknown) => void) | null;
  result: IDBDatabaseLike;
};
type IDBDatabaseLike = {
  createObjectStore(name: string, opts?: { keyPath?: string }): void;
  transaction(storeNames: string | string[], mode?: string): IDBTransactionLike;
  close(): void;
};
type IDBTransactionLike = {
  objectStore(name: string): IDBObjectStoreLike;
  oncomplete: ((event: unknown) => void) | null;
  onerror: ((event: unknown) => void) | null;
};
type IDBObjectStoreLike = {
  put(value: unknown, key?: unknown): IDBRequestLike;
  get(key: unknown): IDBRequestLike;
  getAll(): IDBRequestLike;
};
type IDBRequestLike = {
  onsuccess: ((event: unknown) => void) | null;
  onerror: ((event: unknown) => void) | null;
  result: unknown;
};

function requestToPromise<T>(req: IDBRequestLike): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(new Error('IndexedDB request failed'));
  });
}

function openDb(factory: IDBFactoryLike): Promise<IDBDatabaseLike> {
  return new Promise((resolve, reject) => {
    const req = factory.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      try { db.createObjectStore(MEMORY_STORE); } catch { /* already exists */ }
      try { db.createObjectStore(SCORES_STORE, { keyPath: 'id' }); } catch { /* already exists */ }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error('Failed to open IndexedDB'));
  });
}

export class IndexedDBPersistence implements PersistenceAdapter {
  private factory: IDBFactoryLike;

  constructor(factory?: IDBFactoryLike) {
    const f = factory ?? (globalThis as { indexedDB?: IDBFactoryLike }).indexedDB;
    if (!f) throw new Error('IndexedDB is not available');
    this.factory = f;
  }

  async saveMemoryGraph(snapshot: MemoryGraphSnapshot): Promise<void> {
    const db = await openDb(this.factory);
    try {
      const tx = db.transaction(MEMORY_STORE, 'readwrite');
      const store = tx.objectStore(MEMORY_STORE);
      await requestToPromise(store.put(snapshot, MEMORY_KEY));
    } finally {
      db.close();
    }
  }

  async loadMemoryGraph(): Promise<MemoryGraphSnapshot | null> {
    const db = await openDb(this.factory);
    try {
      const tx = db.transaction(MEMORY_STORE, 'readonly');
      const store = tx.objectStore(MEMORY_STORE);
      const result = await requestToPromise<MemoryGraphSnapshot | undefined>(store.get(MEMORY_KEY));
      if (!result) return null;
      return {
        visitedSeeds: Array.isArray(result.visitedSeeds) ? [...result.visitedSeeds] : [],
        totalCuesCollected: Number(result.totalCuesCollected) || 0,
        totalDoorsOpened: Number(result.totalDoorsOpened) || 0,
      };
    } finally {
      db.close();
    }
  }

  async saveHighScore(entry: HighScoreEntry): Promise<void> {
    const db = await openDb(this.factory);
    try {
      const tx = db.transaction(SCORES_STORE, 'readwrite');
      const store = tx.objectStore(SCORES_STORE);
      const id = `${entry.date}-${entry.seed}-${entry.score}`;
      await requestToPromise(store.put({ ...entry, id }));
    } finally {
      db.close();
    }
  }

  async loadHighScores(limit = 10): Promise<HighScoreEntry[]> {
    const db = await openDb(this.factory);
    try {
      const tx = db.transaction(SCORES_STORE, 'readonly');
      const store = tx.objectStore(SCORES_STORE);
      const all = await requestToPromise<Array<HighScoreEntry & { id?: string }>>(store.getAll());
      return (all ?? [])
        .filter(e => typeof e?.score === 'number')
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ id: _id, ...rest }) => rest);
    } finally {
      db.close();
    }
  }
}

/** In-memory adapter for tests/SSR. */
export class MemoryPersistence implements PersistenceAdapter {
  private graph: MemoryGraphSnapshot | null = null;
  private scores: HighScoreEntry[] = [];

  async saveMemoryGraph(snapshot: MemoryGraphSnapshot): Promise<void> {
    this.graph = {
      visitedSeeds: [...snapshot.visitedSeeds],
      totalCuesCollected: snapshot.totalCuesCollected,
      totalDoorsOpened: snapshot.totalDoorsOpened,
    };
  }

  async loadMemoryGraph(): Promise<MemoryGraphSnapshot | null> {
    return this.graph ? { ...this.graph, visitedSeeds: [...this.graph.visitedSeeds] } : null;
  }

  async saveHighScore(entry: HighScoreEntry): Promise<void> {
    this.scores.push({ ...entry });
  }

  async loadHighScores(limit = 10): Promise<HighScoreEntry[]> {
    return [...this.scores].sort((a, b) => b.score - a.score).slice(0, limit);
  }
}
