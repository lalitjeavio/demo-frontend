import type { CalculationItem, CalculationPage } from '../api/types';

export function makeItem(
  id: string,
  expression = '1+1',
  result = '2',
): CalculationItem {
  return { id, expression, result, createdAt: '2026-12-09T11:37:00Z' };
}

export function makePage(
  items: CalculationItem[],
  page: number,
  totalPages: number,
): CalculationPage {
  return {
    items,
    pagination: { page, pageSize: 20, totalItems: items.length, totalPages },
  };
}
