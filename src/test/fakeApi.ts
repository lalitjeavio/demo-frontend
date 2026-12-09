import { vi } from 'vitest';

import type { CalculationsApi } from '../api/calculationsApi';

const EMPTY_PAGE = {
  items: [],
  pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 },
};

export function createFakeApi(
  overrides: Partial<CalculationsApi> = {},
): CalculationsApi {
  return {
    createCalculation: vi.fn(),
    listCalculations: vi.fn().mockResolvedValue(EMPTY_PAGE),
    deleteCalculation: vi.fn().mockResolvedValue(undefined),
    clearCalculations: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}
