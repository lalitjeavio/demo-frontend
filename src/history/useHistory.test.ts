import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../api/apiError';
import { createFakeApi } from '../test/fakeApi';
import { makeItem, makePage } from '../test/pages';
import { useHistory } from './useHistory';

const a = makeItem('a');
const b = makeItem('b');
const c = makeItem('c');

describe('useHistory', () => {
  it('loads page 1 on mount', async () => {
    const api = createFakeApi({
      listCalculations: vi.fn().mockResolvedValue(makePage([a, b], 1, 1)),
    });
    const { result } = renderHook(() => useHistory(api));
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(api.listCalculations).toHaveBeenCalledWith(1, 20);
    expect(result.current.items).toEqual([a, b]);
    expect(result.current.hasMore).toBe(false);
  });

  it('sets error on a failed first load and reloads', async () => {
    const list = vi
      .fn()
      .mockRejectedValueOnce(new ApiError('NETWORK_ERROR'))
      .mockResolvedValueOnce(makePage([a], 1, 1));
    const api = createFakeApi({ listCalculations: list });
    const { result } = renderHook(() => useHistory(api));
    await waitFor(() => expect(result.current.status).toBe('error'));
    act(() => result.current.reload());
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.items).toEqual([a]);
  });

  it('shows more, skipping rows already shown, and stops at the last page', async () => {
    const list = vi
      .fn()
      .mockResolvedValueOnce(makePage([a, b], 1, 2))
      .mockResolvedValueOnce(makePage([b, c], 2, 2));
    const api = createFakeApi({ listCalculations: list });
    const { result } = renderHook(() => useHistory(api));
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    act(() => result.current.showMore());
    await waitFor(() => expect(result.current.items).toHaveLength(3));
    expect(list).toHaveBeenLastCalledWith(2, 20);
    expect(result.current.items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(result.current.hasMore).toBe(false);
    expect(result.current.isLoadingMore).toBe(false);
  });

  it('shows a message when showing more fails', async () => {
    const list = vi
      .fn()
      .mockResolvedValueOnce(makePage([a], 1, 2))
      .mockRejectedValueOnce(new ApiError('RATE_LIMITED', 429));
    const api = createFakeApi({ listCalculations: list });
    const { result } = renderHook(() => useHistory(api));
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    act(() => result.current.showMore());
    await waitFor(() =>
      expect(result.current.message).toBe(
        'Too many requests, try again in a moment',
      ),
    );
    expect(result.current.items).toEqual([a]);
    expect(result.current.isLoadingMore).toBe(false);
  });

  it('prepends a new item', async () => {
    const api = createFakeApi({
      listCalculations: vi.fn().mockResolvedValue(makePage([a], 1, 1)),
    });
    const { result } = renderHook(() => useHistory(api));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => result.current.prepend(b));
    expect(result.current.items.map((i) => i.id)).toEqual(['b', 'a']);
  });

  it('removes a row on NOT_FOUND without a message', async () => {
    const api = createFakeApi({
      listCalculations: vi.fn().mockResolvedValue(makePage([a, b], 1, 1)),
      deleteCalculation: vi
        .fn()
        .mockRejectedValue(new ApiError('NOT_FOUND', 404)),
    });
    const { result } = renderHook(() => useHistory(api));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(() => result.current.remove('a'));
    expect(result.current.items.map((i) => i.id)).toEqual(['b']);
    expect(result.current.message).toBeNull();
  });

  it('keeps the row and sets a message on another delete error', async () => {
    const api = createFakeApi({
      listCalculations: vi.fn().mockResolvedValue(makePage([a, b], 1, 1)),
      deleteCalculation: vi
        .fn()
        .mockRejectedValue(new ApiError('INTERNAL_ERROR', 500)),
    });
    const { result } = renderHook(() => useHistory(api));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(() => result.current.remove('a'));
    expect(result.current.items).toHaveLength(2);
    expect(result.current.message).toBe("Can't reach the server, try again");
    expect(result.current.isBusy).toBe(false);
  });

  it('removes a row on success', async () => {
    const api = createFakeApi({
      listCalculations: vi.fn().mockResolvedValue(makePage([a, b], 1, 1)),
    });
    const { result } = renderHook(() => useHistory(api));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(() => result.current.remove('a'));
    expect(api.deleteCalculation).toHaveBeenCalledWith('a');
    expect(result.current.items.map((i) => i.id)).toEqual(['b']);
  });

  it('clears everything, and keeps the list with a message when clearing fails', async () => {
    const clear = vi
      .fn()
      .mockRejectedValueOnce(new ApiError('INTERNAL_ERROR', 500))
      .mockResolvedValue(undefined);
    const api = createFakeApi({
      listCalculations: vi.fn().mockResolvedValue(makePage([a, b], 1, 2)),
      clearCalculations: clear,
    });
    const { result } = renderHook(() => useHistory(api));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(() => result.current.clearAll());
    expect(result.current.items).toHaveLength(2);
    expect(result.current.message).toBe("Can't reach the server, try again");
    await act(() => result.current.clearAll());
    expect(result.current.items).toEqual([]);
    expect(result.current.hasMore).toBe(false);
    expect(result.current.message).toBeNull();
  });
});
