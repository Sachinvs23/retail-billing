const BUSINESS_KEY = 'retail_billing_business_id';
const STORE_KEY = 'retail_billing_store_id';

interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function createMemoryStorage(): KeyValueStorage {
  const values = new Map<string, string>();

  return {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

function resolveStorage(): KeyValueStorage {
  try {
    if (typeof window !== 'undefined') {
      const storage = window.localStorage;
      const probeKey = '__retail_billing_storage_probe__';
      storage.setItem(probeKey, probeKey);
      storage.removeItem(probeKey);
      return storage;
    }
  } catch {
    // Fall back to memory when storage is unavailable or blocked.
  }

  return createMemoryStorage();
}

const storage = resolveStorage();

type ContextListener = () => void;

const contextListeners = new Set<ContextListener>();

let accessToken: string | null = null;
let activeBusinessId: string | null = storage.getItem(BUSINESS_KEY);
let activeStoreId: string | null = storage.getItem(STORE_KEY);
let sessionCleanup: (() => void) | null = null;
let sessionGeneration = 0;

function notifyContextListeners(): void {
  for (const listener of contextListeners) {
    listener();
  }
}

export function subscribeContextChange(listener: ContextListener): () => void {
  contextListeners.add(listener);

  return () => {
    contextListeners.delete(listener);
  };
}

function clearState(): void {
  const changed = activeBusinessId !== null || activeStoreId !== null;
  sessionGeneration += 1;
  accessToken = null;
  activeBusinessId = null;
  activeStoreId = null;
  storage.removeItem(BUSINESS_KEY);
  storage.removeItem(STORE_KEY);

  if (changed) {
    notifyContextListeners();
  }
}

function clearSession(): void {
  clearState();
  sessionCleanup?.();
}

export function onSessionCleared(cleanup: () => void): () => void {
  sessionCleanup = cleanup;

  return () => {
    if (sessionCleanup === cleanup) {
      sessionCleanup = null;
    }
  };
}

export const apiContext = {
  getToken(): string | null {
    return accessToken;
  },

  setToken(token: string): void {
    accessToken = token;
  },

  getSessionGeneration(): number {
    return sessionGeneration;
  },

  clearToken(): void {
    accessToken = null;
  },

  getBusinessId(): string | null {
    return activeBusinessId;
  },

  setBusinessId(businessId: string): void {
    const changed = activeBusinessId !== businessId;
    activeBusinessId = businessId;
    storage.setItem(BUSINESS_KEY, businessId);

    if (changed) {
      notifyContextListeners();
    }
  },

  getStoreId(): string | null {
    return activeStoreId;
  },

  setStoreId(storeId: string): void {
    const changed = activeStoreId !== storeId;
    activeStoreId = storeId;
    storage.setItem(STORE_KEY, storeId);

    if (changed) {
      notifyContextListeners();
    }
  },

  clearStoreId(): void {
    const changed = activeStoreId !== null;
    activeStoreId = null;
    storage.removeItem(STORE_KEY);

    if (changed) {
      notifyContextListeners();
    }
  },

  clearBusinessId(): void {
    const changed = activeBusinessId !== null || activeStoreId !== null;
    activeBusinessId = null;
    activeStoreId = null;
    storage.removeItem(BUSINESS_KEY);
    storage.removeItem(STORE_KEY);

    if (changed) {
      notifyContextListeners();
    }
  },

  clearState,

  clearSession,

  clear: clearSession,
};
