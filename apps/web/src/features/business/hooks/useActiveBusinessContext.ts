import { useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';

import {
  apiContext,
  subscribeContextChange,
} from '../../../app/api/api-context';
import { businessKeys } from '../business-keys';
import { businessContext } from '../session/business-context';
import type { BusinessContextData } from '../types/business.types';

export function useActiveBusinessContext() {
  const businessId = useSyncExternalStore(
    subscribeContextChange,
    () => apiContext.getBusinessId(),
    () => null,
  );
  const storeId = useSyncExternalStore(
    subscribeContextChange,
    () => apiContext.getStoreId(),
    () => null,
  );

  const query = useQuery<BusinessContextData | null>({
    queryKey: businessKeys.context(businessId ?? 'none'),
    queryFn: () => businessContext.getActiveContext() ?? null,
    enabled: Boolean(businessId),
    retry: false,
    staleTime: Infinity,
  });

  return { context: query.data ?? undefined, storeId };
}
