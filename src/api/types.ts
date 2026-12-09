export interface CalculationItem {
  id: string;
  expression: string;
  result: string;
  createdAt: string;
}

export interface Pagination {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface CalculationPage {
  items: CalculationItem[];
  pagination: Pagination;
}
