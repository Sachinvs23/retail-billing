import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';

import { apiContext, subscribeContextChange } from './api-context';

describe('api context', () => {
  beforeEach(() => {
    apiContext.clearState();
  });

  afterEach(() => {
    apiContext.clearState();
  });

  it('stores selected business and store context', () => {
    apiContext.setBusinessId('business-1');
    apiContext.setStoreId('store-2');

    expect(apiContext.getBusinessId()).toBe('business-1');
    expect(apiContext.getStoreId()).toBe('store-2');
  });

  it('clears store context with business context', () => {
    apiContext.setBusinessId('business-1');
    apiContext.setStoreId('store-2');

    apiContext.clearBusinessId();

    expect(apiContext.getBusinessId()).toBeNull();
    expect(apiContext.getStoreId()).toBeNull();
  });

  it('clears business, store and token together when state is cleared', () => {
    apiContext.setToken('access-token');
    apiContext.setBusinessId('business-1');
    apiContext.setStoreId('store-2');

    apiContext.clearState();

    expect(apiContext.getToken()).toBeNull();
    expect(apiContext.getBusinessId()).toBeNull();
    expect(apiContext.getStoreId()).toBeNull();
  });

  it('invalidates the session generation whenever authentication is cleared', () => {
    const generation = apiContext.getSessionGeneration();

    apiContext.setToken('access-token');
    apiContext.clearSession();

    expect(apiContext.getSessionGeneration()).toBeGreaterThan(generation);
    expect(apiContext.getToken()).toBeNull();
  });

  it('notifies subscribers only when business or store changes and unsubscribes cleanly', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeContextChange(listener);

    apiContext.setBusinessId('business-1');
    apiContext.setBusinessId('business-1');
    apiContext.setStoreId('store-1');
    apiContext.setStoreId('store-1');
    apiContext.clearStoreId();
    apiContext.clearStoreId();
    apiContext.setStoreId('store-2');
    apiContext.clearBusinessId();
    apiContext.clearBusinessId();
    apiContext.setBusinessId('business-2');
    apiContext.clearState();

    expect(listener).toHaveBeenCalledTimes(7);

    unsubscribe();
    apiContext.setBusinessId('business-3');
    apiContext.setStoreId('store-3');

    expect(listener).toHaveBeenCalledTimes(7);
  });

  it('pins active business and store in memory against external localStorage mutation', () => {
    apiContext.setBusinessId('business-1');
    apiContext.setStoreId('store-1');

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        'retail_billing_business_id',
        'business-other',
      );
      window.localStorage.setItem('retail_billing_store_id', 'store-other');
    }

    expect(apiContext.getBusinessId()).toBe('business-1');
    expect(apiContext.getStoreId()).toBe('store-1');
  });
});
