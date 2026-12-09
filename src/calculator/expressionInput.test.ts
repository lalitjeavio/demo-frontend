import { expect, it } from 'vitest';

import {
  appendKey,
  backspace,
  clear,
  fromExpression,
  fromResult,
  toApiExpression,
  toDisplayExpression,
  type InputState,
} from './expressionInput';

const typed = (expression: string): InputState => ({
  expression,
  result: null,
});

it.each([
  ['', '5', '5'],
  ['5', '.', '5.'],
  ['5.2', '.', '5.2'],
  ['5+2', '.', '5+2.'],
  ['', '.', '.'],
  ['5%', '3', '5%'],
  ['5%', '.', '5%'],
  ['5+', '*', '5*'],
  ['5*', '-', '5*-'],
  ['5*-', '+', '5+'],
  ['5-', '-', '5-'],
  ['', '+', ''],
  ['', '-', '-'],
  ['-', '+', '-'],
  ['', '%', ''],
  ['5', '%', '5%'],
  ['5%', '%', '5%'],
  ['5+', '%', '5+'],
  ['5.', '+', '5.'],
  ['5.', '%', '5.'],
  ['5%', '+', '5%+'],
  ['123456789012345', '6', '123456789012345'],
  ['123456789012345', '.', '123456789012345'],
  ['1234567890123.45', '6', '1234567890123.45'],
  ['12', 'x', '12'],
  ['1'.repeat(198) + '+', '1', '1'.repeat(198) + '+1'],
  ['1+'.repeat(100), '1', '1+'.repeat(100)],
  ['1+'.repeat(99) + '1', '+', '1+'.repeat(99) + '1+'],
])('appendKey(%j, %j) -> %j', (expression, key, expected) => {
  expect(appendKey(typed(expression), key).expression).toBe(expected);
});

it('ignores every key at the 200-character limit', () => {
  const full = '1+'.repeat(100);
  for (const key of ['1', '.', '+', '-', '%']) {
    expect(appendKey(typed(full), key)).toEqual(typed(full));
  }
});

it('starts fresh on a digit after a result and continues on an operator', () => {
  const answered = { expression: '2+3', result: '5' };
  expect(appendKey(answered, '7')).toEqual({ expression: '7', result: null });
  expect(appendKey(answered, '.')).toEqual({ expression: '.', result: null });
  expect(appendKey(answered, '*')).toEqual({ expression: '5*', result: null });
  expect(appendKey(answered, '%')).toEqual({ expression: '5%', result: null });
  expect(appendKey({ expression: '1-6', result: '-5' }, '+')).toEqual({
    expression: '-5+',
    result: null,
  });
});

it('keeps the state unchanged when a key is blocked after a result', () => {
  const answered = { expression: '2+3', result: '5' };
  expect(appendKey(answered, 'x')).toBe(answered);
});

it('backspace removes the last character and clears the result', () => {
  expect(backspace(typed('12'))).toEqual(typed('1'));
  expect(backspace(typed(''))).toEqual(typed(''));
  expect(backspace({ expression: '2+3', result: '5' })).toEqual(typed('2+'));
});

it('clear, fromResult, fromExpression and the display mapping', () => {
  expect(clear()).toEqual(typed(''));
  expect(fromResult('220')).toEqual({ expression: '220', result: '220' });
  expect(fromExpression('2*3')).toEqual(typed('2*3'));
  expect(toApiExpression('5×3÷2')).toBe('5*3/2');
  expect(toDisplayExpression('5*3/2')).toBe('5×3÷2');
});
