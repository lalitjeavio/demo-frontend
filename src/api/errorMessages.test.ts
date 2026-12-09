import { expect, it } from 'vitest';

import { messageForCode } from './errorMessages';

const CANT_REACH = "Can't reach the server, try again";

it.each([
  ['DIVISION_BY_ZERO', "Can't divide by zero"],
  ['INVALID_EXPRESSION', 'Invalid expression'],
  ['VALIDATION_ERROR', 'Invalid expression'],
  ['RESULT_OUT_OF_RANGE', 'Number too large'],
  ['RATE_LIMITED', 'Too many requests, try again in a moment'],
  ['NETWORK_ERROR', CANT_REACH],
  ['TIMEOUT', CANT_REACH],
  ['INTERNAL_ERROR', CANT_REACH],
  ['SOMETHING_ELSE', CANT_REACH],
])('maps %s to a generic message', (code, message) => {
  expect(messageForCode(code)).toBe(message);
});
