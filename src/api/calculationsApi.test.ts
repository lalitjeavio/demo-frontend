import { describe, expect, it, vi } from 'vitest';

import { ApiError } from './apiError';
import { createCalculationsApi } from './calculationsApi';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const BASE = 'https://api.test';

describe('calculations api client', () => {
  it('POSTs the expression and returns the calculation', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      jsonResponse(201, {
        data: {
          id: 'a',
          expression: '2+3',
          result: '5',
          createdAt: '2026-12-09T11:37:00Z',
        },
        meta: { requestId: 'r' },
      }),
    );
    const api = createCalculationsApi(BASE, fetchFn);
    const item = await api.createCalculation('2+3');
    expect(item).toEqual({
      id: 'a',
      expression: '2+3',
      result: '5',
      createdAt: '2026-12-09T11:37:00Z',
    });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.test/calculations');
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(init.body)).toEqual({ expression: '2+3' });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('lists a page of calculations with pagination', async () => {
    const pagination = { page: 2, pageSize: 20, totalItems: 21, totalPages: 2 };
    const data = [
      {
        id: 'b',
        expression: '1+1',
        result: '2',
        createdAt: '2026-12-09T11:37:00Z',
      },
    ];
    const fetchFn = vi
      .fn()
      .mockResolvedValue(
        jsonResponse(200, { data, meta: { requestId: 'r' }, pagination }),
      );
    const page = await createCalculationsApi(BASE, fetchFn).listCalculations(
      2,
      20,
    );
    expect(fetchFn.mock.calls[0][0]).toBe(
      'https://api.test/calculations?page=2&pageSize=20',
    );
    expect(page).toEqual({ items: data, pagination });
  });

  it('DELETEs one calculation and resolves on 204', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    await expect(
      createCalculationsApi(BASE, fetchFn).deleteCalculation('x'),
    ).resolves.toBeUndefined();
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.test/calculations/x');
    expect(init.method).toBe('DELETE');
  });

  it('encodes the id in the delete path', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    await createCalculationsApi(BASE, fetchFn).deleteCalculation('a/b?c');
    expect(fetchFn.mock.calls[0][0]).toBe(
      'https://api.test/calculations/a%2Fb%3Fc',
    );
  });

  it('DELETEs the whole history', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    await createCalculationsApi(BASE, fetchFn).clearCalculations();
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.test/calculations');
    expect(init.method).toBe('DELETE');
  });

  it('turns an error envelope into an ApiError', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      jsonResponse(422, {
        error: { code: 'DIVISION_BY_ZERO', message: 'x', details: [] },
      }),
    );
    const error = await createCalculationsApi(BASE, fetchFn)
      .createCalculation('1/0')
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'DIVISION_BY_ZERO',
      status: 422,
      message: "Can't divide by zero",
    });
  });

  it('reports a 404 on delete as NOT_FOUND', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(
        jsonResponse(404, { error: { code: 'NOT_FOUND', message: 'x' } }),
      );
    await expect(
      createCalculationsApi(BASE, fetchFn).deleteCalculation('x'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
  });

  it('maps a non-JSON or unexpected body to INTERNAL_ERROR', async () => {
    const html = new Response('<html>boom</html>', { status: 502 });
    const unexpected = jsonResponse(200, { nothing: true });
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(html)
      .mockResolvedValueOnce(unexpected);
    const api = createCalculationsApi(BASE, fetchFn);
    await expect(api.createCalculation('1+1')).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
    });
    await expect(api.createCalculation('1+1')).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
    });
  });

  it('maps a fetch TypeError to NETWORK_ERROR', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(
      createCalculationsApi(BASE, fetchFn).listCalculations(1, 20),
    ).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('maps a timeout to TIMEOUT', async () => {
    const fetchFn = vi
      .fn()
      .mockRejectedValue(new DOMException('timed out', 'TimeoutError'));
    await expect(
      createCalculationsApi(BASE, fetchFn).listCalculations(1, 20),
    ).rejects.toMatchObject({
      code: 'TIMEOUT',
    });
  });

  it('throws when the base URL is missing', () => {
    expect(() => createCalculationsApi('', vi.fn())).toThrow(
      /VITE_API_BASE_URL/,
    );
    expect(() => createCalculationsApi(undefined, vi.fn())).toThrow(
      /VITE_API_BASE_URL/,
    );
  });
});
