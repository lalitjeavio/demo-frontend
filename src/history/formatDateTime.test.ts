import { expect, it } from 'vitest';

import { formatDateTime } from './formatDateTime';

it('formats an ISO timestamp with the date and the time', () => {
  const text = formatDateTime('2026-12-09T11:37:00Z', {
    locale: 'en-US',
    timeZone: 'UTC',
  });
  expect(text).toContain('Dec 9, 2026');
  expect(text).toMatch(/11:37/);
});
