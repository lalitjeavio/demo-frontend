export interface InputState {
  expression: string;
  result: string | null;
}

export const MAX_EXPRESSION_LENGTH = 200;
export const MAX_NUMBER_DIGITS = 15;

const OPERATORS = '+-*/';
const DIGITS = '0123456789';
const MULTIPLY_OR_DIVIDE = '*/';
const NUMBER_CHARS = '0123456789.';

function lastChar(expression: string): string {
  return expression.slice(-1);
}

function currentNumber(expression: string): string {
  let start = expression.length;
  while (start > 0 && NUMBER_CHARS.includes(expression[start - 1])) start -= 1;
  return expression.slice(start);
}

function digitCount(numberText: string): number {
  return numberText.replace('.', '').length;
}

function appendDigit(expression: string, key: string): string {
  if (lastChar(expression) === '%') return expression;
  if (digitCount(currentNumber(expression)) >= MAX_NUMBER_DIGITS)
    return expression;
  return expression + key;
}

function appendPoint(expression: string): string {
  if (lastChar(expression) === '%') return expression;
  const numberText = currentNumber(expression);
  if (numberText.includes('.') || digitCount(numberText) >= MAX_NUMBER_DIGITS)
    return expression;
  return expression + '.';
}

function appendPercent(expression: string): string {
  const last = lastChar(expression);
  return last !== '' && DIGITS.includes(last) ? expression + '%' : expression;
}

function stripTrailingOperators(expression: string): string {
  let end = expression.length;
  while (end > 0 && OPERATORS.includes(expression[end - 1])) end -= 1;
  return expression.slice(0, end);
}

function appendOperator(expression: string, key: string): string {
  const last = lastChar(expression);
  if (last === '.') return expression;
  if (key === '-' && MULTIPLY_OR_DIVIDE.includes(last) && last !== '')
    return expression + key;
  const base = stripTrailingOperators(expression);
  if (base === '' && key !== '-') return expression;
  return base + key;
}

function applyKey(expression: string, key: string): string {
  if (expression.length >= MAX_EXPRESSION_LENGTH) return expression;
  if (DIGITS.includes(key)) return appendDigit(expression, key);
  if (key === '.') return appendPoint(expression);
  if (key === '%') return appendPercent(expression);
  return appendOperator(expression, key);
}

function isAcceptedKey(key: string): boolean {
  return key.length === 1 && (NUMBER_CHARS + OPERATORS + '%').includes(key);
}

function isDigitOrPoint(key: string): boolean {
  return NUMBER_CHARS.includes(key);
}

function baseFor(state: InputState, key: string): string {
  if (state.result === null) return state.expression;
  return isDigitOrPoint(key) ? '' : state.result;
}

export function appendKey(state: InputState, key: string): InputState {
  if (!isAcceptedKey(key)) return state;
  const base = baseFor(state, key);
  const next = applyKey(base, key);
  return next === base ? state : { expression: next, result: null };
}

export function backspace(state: InputState): InputState {
  return { expression: state.expression.slice(0, -1), result: null };
}

export function clear(): InputState {
  return { expression: '', result: null };
}

export function fromResult(result: string): InputState {
  return { expression: result, result };
}

export function fromExpression(expression: string): InputState {
  return { expression, result: null };
}

export function toApiExpression(display: string): string {
  return display.replaceAll('×', '*').replaceAll('÷', '/');
}

export function toDisplayExpression(ascii: string): string {
  return ascii.replaceAll('*', '×').replaceAll('/', '÷');
}
