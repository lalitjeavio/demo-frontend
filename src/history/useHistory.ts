import { useCallback, useEffect, useState } from 'react';

import { ApiError } from '../api/apiError';
import type { CalculationsApi } from '../api/calculationsApi';
import { messageForCode } from '../api/errorMessages';
import type { CalculationItem, CalculationPage } from '../api/types';

export const HISTORY_PAGE_SIZE = 20;

export interface UseHistory {
  items: CalculationItem[];
  status: 'loading' | 'ready' | 'error';
  hasMore: boolean;
  isLoadingMore: boolean;
  isBusy: boolean;
  message: string | null;
  reload: () => void;
  showMore: () => void;
  prepend: (item: CalculationItem) => void;
  remove: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

interface Paging {
  page: number;
  totalItems: number;
  totalPages: number;
}

const NO_PAGING: Paging = { page: 1, totalItems: 0, totalPages: 0 };

function messageFor(failure: unknown): string {
  return failure instanceof ApiError
    ? failure.message
    : messageForCode('UNKNOWN');
}

function appendNew(
  current: CalculationItem[],
  incoming: CalculationItem[],
): CalculationItem[] {
  const shown = new Set(current.map((item) => item.id));
  return [...current, ...incoming.filter((item) => !shown.has(item.id))];
}

export function useHistory(api: CalculationsApi): UseHistory {
  const [items, setItems] = useState<CalculationItem[]>([]);
  const [status, setStatus] = useState<UseHistory['status']>('loading');
  const [paging, setPaging] = useState<Paging>(NO_PAGING);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const applyFirstPage = useCallback((loaded: CalculationPage) => {
    setItems(loaded.items);
    setPaging({
      page: loaded.pagination.page,
      totalItems: loaded.pagination.totalItems,
      totalPages: loaded.pagination.totalPages,
    });
    setStatus('ready');
  }, []);

  useEffect(() => {
    let isActive = true;
    api
      .listCalculations(1, HISTORY_PAGE_SIZE)
      .then((loaded) => {
        if (isActive) applyFirstPage(loaded);
      })
      .catch(() => {
        if (isActive) setStatus('error');
      });
    return () => {
      isActive = false;
    };
  }, [api, applyFirstPage]);

  const reload = useCallback(() => {
    setStatus('loading');
    setMessage(null);
    api
      .listCalculations(1, HISTORY_PAGE_SIZE)
      .then(applyFirstPage)
      .catch(() => setStatus('error'));
  }, [api, applyFirstPage]);

  const showMore = useCallback(() => {
    if (isLoadingMore) return;
    setIsLoadingMore(true);
    setMessage(null);
    api
      .listCalculations(paging.page + 1, HISTORY_PAGE_SIZE)
      .then((loaded) => {
        setItems((current) => appendNew(current, loaded.items));
        setPaging((current) => ({
          ...current,
          page: loaded.pagination.page,
          totalPages: loaded.pagination.totalPages,
        }));
      })
      .catch((failure: unknown) => setMessage(messageFor(failure)))
      .finally(() => setIsLoadingMore(false));
  }, [api, isLoadingMore, paging.page]);

  const prepend = useCallback((item: CalculationItem) => {
    setItems((current) => [
      item,
      ...current.filter((existing) => existing.id !== item.id),
    ]);
    setPaging((current) => {
      const totalItems = current.totalItems + 1;
      const totalPages = Math.max(
        current.totalPages,
        Math.ceil(totalItems / HISTORY_PAGE_SIZE),
      );
      return { ...current, totalItems, totalPages };
    });
  }, []);

  const remove = useCallback(
    async (id: string) => {
      setIsBusy(true);
      setMessage(null);
      try {
        await api.deleteCalculation(id);
        setItems((current) => current.filter((item) => item.id !== id));
      } catch (failure) {
        if (failure instanceof ApiError && failure.code === 'NOT_FOUND') {
          setItems((current) => current.filter((item) => item.id !== id));
        } else {
          setMessage(messageFor(failure));
        }
      } finally {
        setIsBusy(false);
      }
    },
    [api],
  );

  const clearAll = useCallback(async () => {
    setIsBusy(true);
    setMessage(null);
    try {
      await api.clearCalculations();
      setItems([]);
      setPaging(NO_PAGING);
    } catch (failure) {
      setMessage(messageFor(failure));
    } finally {
      setIsBusy(false);
    }
  }, [api]);

  return {
    items,
    status,
    hasMore: paging.page < paging.totalPages,
    isLoadingMore,
    isBusy,
    message,
    reload,
    showMore,
    prepend,
    remove,
    clearAll,
  };
}
