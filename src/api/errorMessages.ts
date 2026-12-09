const CANT_REACH_SERVER = "Can't reach the server, try again";

const MESSAGES: Record<string, string> = {
  DIVISION_BY_ZERO: "Can't divide by zero",
  INVALID_EXPRESSION: 'Invalid expression',
  VALIDATION_ERROR: 'Invalid expression',
  RESULT_OUT_OF_RANGE: 'Number too large',
  RATE_LIMITED: 'Too many requests, try again in a moment',
};

export function messageForCode(code: string): string {
  return Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : CANT_REACH_SERVER;
}
