import { ApiError } from './apiError';
import type { CalculationItem, CalculationPage } from './types';

export const REQUEST_TIMEOUT_MS = 10_000;

export interface CalculationsApi {
  createCalculation(expression: string): Promise<CalculationItem>;
  listCalculations(page: number, pageSize: number): Promise<CalculationPage>;
  deleteCalculation(id: string): Promise<void>;
  clearCalculations(): Promise<void>;
}

interface Envelope {
  data?: unknown;
  pagination?: unknown;
  error?: { code?: unknown };
}

type RequestFn = (
  path: string,
  init?: { method: string; body?: unknown },
) => Promise<Envelope | null>;

function toApiError(failure: unknown): ApiError {
  if (failure instanceof ApiError) return failure;
  if (failure instanceof DOMException && failure.name === 'TimeoutError') {
    return new ApiError('TIMEOUT');
  }
  return new ApiError('NETWORK_ERROR');
}

async function parseBody(response: Response): Promise<Envelope | null> {
  if (response.status === 204) return null;
  try {
    const body: unknown = await response.json();
    return typeof body === 'object' && body !== null
      ? (body as Envelope)
      : null;
  } catch {
    return null;
  }
}

function makeRequest(baseUrl: string, fetchFn: typeof fetch): RequestFn {
  return async (path, init) => {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        method: init?.method ?? 'GET',
        headers: { 'Content-Type': 'application/json' },
        body: init?.body === undefined ? undefined : JSON.stringify(init.body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (failure) {
      throw toApiError(failure);
    }
    const body = await parseBody(response);
    if (!response.ok) {
      const code = body?.error?.code;
      throw new ApiError(
        typeof code === 'string' ? code : 'INTERNAL_ERROR',
        response.status,
      );
    }
    return body;
  };
}

function isCalculationItem(value: unknown): value is CalculationItem {
  const item = value as Partial<CalculationItem> | null;
  return (
    typeof item === 'object' &&
    item !== null &&
    typeof item.id === 'string' &&
    typeof item.expression === 'string' &&
    typeof item.result === 'string' &&
    typeof item.createdAt === 'string'
  );
}

function requireItem(body: Envelope | null, status: number): CalculationItem {
  if (!isCalculationItem(body?.data))
    throw new ApiError('INTERNAL_ERROR', status);
  const { id, expression, result, createdAt } = body.data;
  return { id, expression, result, createdAt };
}

function requirePage(body: Envelope | null): CalculationPage {
  const pagination = body?.pagination as
    CalculationPage['pagination'] | undefined;
  if (
    !Array.isArray(body?.data) ||
    !body.data.every(isCalculationItem) ||
    !pagination
  ) {
    throw new ApiError('INTERNAL_ERROR');
  }
  return { items: body.data, pagination };
}

export function createCalculationsApi(
  baseUrl: string | undefined = import.meta.env.VITE_API_BASE_URL,
  fetchFn: typeof fetch = (...args) => fetch(...args),
): CalculationsApi {
  if (!baseUrl) {
    throw new Error(
      'VITE_API_BASE_URL is not set: the API base URL is required',
    );
  }
  const request = makeRequest(baseUrl, fetchFn);
  return {
    async createCalculation(expression) {
      return requireItem(
        await request('/calculations', {
          method: 'POST',
          body: { expression },
        }),
        201,
      );
    },
    async listCalculations(page, pageSize) {
      return requirePage(
        await request(`/calculations?page=${page}&pageSize=${pageSize}`),
      );
    },
    async deleteCalculation(id) {
      await request(`/calculations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    },
    async clearCalculations() {
      await request('/calculations', { method: 'DELETE' });
    },
  };
}
