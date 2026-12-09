import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../api/apiError';
import type { CalculationItem } from '../api/types';
import { createFakeApi } from '../test/fakeApi';
import Calculator from './Calculator';
import { fromResult } from './expressionInput';

const item: CalculationItem = {
  id: 'a',
  expression: '2*3',
  result: '6',
  createdAt: '2026-12-09T11:37:00Z',
};

describe('Calculator', () => {
  it('builds the expression from button clicks', async () => {
    const user = userEvent.setup();
    render(<Calculator api={createFakeApi()} onCalculated={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: '2' }));
    await user.click(screen.getByRole('button', { name: 'Multiply' }));
    await user.click(screen.getByRole('button', { name: '3' }));
    expect(screen.getByLabelText('Expression')).toHaveTextContent('2×3');
  });

  it('calls the API with the ASCII expression and shows the result', async () => {
    const user = userEvent.setup();
    const api = createFakeApi({
      createCalculation: vi.fn().mockResolvedValue(item),
    });
    const onCalculated = vi.fn();
    render(<Calculator api={api} onCalculated={onCalculated} />);
    await user.keyboard('2*3{Enter}');
    expect(api.createCalculation).toHaveBeenCalledWith('2*3');
    expect(await screen.findByLabelText('Result')).toHaveTextContent('6');
    expect(onCalculated).toHaveBeenCalledWith(item);
  });

  it('supports the keyboard: typing, backspace and escape', async () => {
    const user = userEvent.setup();
    render(<Calculator api={createFakeApi()} onCalculated={vi.fn()} />);
    await user.keyboard('2+3');
    expect(screen.getByLabelText('Expression')).toHaveTextContent('2+3');
    await user.keyboard('{Backspace}');
    expect(screen.getByLabelText('Expression')).toHaveTextContent('2+');
    await user.keyboard('{Escape}');
    expect(screen.getByLabelText('Expression')).toBeEmptyDOMElement();
  });

  it('renders three labelled lines with a message line that keeps its space', () => {
    render(<Calculator api={createFakeApi()} onCalculated={vi.fn()} />);
    expect(screen.getByLabelText('Expression')).toBeInTheDocument();
    expect(screen.getByLabelText('Result')).toBeInTheDocument();
    const message = screen.getByLabelText('Message');
    expect(message).toBeEmptyDOMElement();
    expect(message).toHaveClass('h-6');
    expect(
      screen.getByLabelText('Result').closest('[aria-live="polite"]'),
    ).not.toBeNull();
    expect(message.closest('[aria-live="polite"]')).not.toBeNull();
  });

  it('sends exactly one request while pending and shows Saving…', async () => {
    const user = userEvent.setup();
    let resolve: (value: CalculationItem) => void = () => {};
    const pending = new Promise<CalculationItem>((r) => {
      resolve = r;
    });
    const api = createFakeApi({
      createCalculation: vi.fn().mockReturnValue(pending),
    });
    render(<Calculator api={api} onCalculated={vi.fn()} />);
    await user.keyboard('2*3{Enter}');
    expect(screen.getByRole('button', { name: 'Equals' })).toBeDisabled();
    expect(screen.getByLabelText('Message')).toHaveTextContent('Saving…');
    await user.keyboard('{Enter}');
    await user.click(screen.getByRole('button', { name: 'Equals' }));
    expect(api.createCalculation).toHaveBeenCalledTimes(1);
    resolve(item);
    expect(
      await screen.findByText('6', { selector: '[aria-label="Result"]' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Message')).toBeEmptyDOMElement();
  });

  it.each([
    ['DIVISION_BY_ZERO', "Can't divide by zero"],
    ['INVALID_EXPRESSION', 'Invalid expression'],
    ['VALIDATION_ERROR', 'Invalid expression'],
    ['RESULT_OUT_OF_RANGE', 'Number too large'],
    ['RATE_LIMITED', 'Too many requests, try again in a moment'],
    ['NETWORK_ERROR', "Can't reach the server, try again"],
  ])(
    'shows the message for %s and keeps the expression',
    async (code, text) => {
      const user = userEvent.setup();
      const api = createFakeApi({
        createCalculation: vi.fn().mockRejectedValue(new ApiError(code, 422)),
      });
      const onCalculated = vi.fn();
      render(<Calculator api={api} onCalculated={onCalculated} />);
      await user.keyboard('1/0{Enter}');
      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(screen.getByLabelText('Message')).toHaveTextContent(text);
      expect(screen.getByLabelText('Expression')).toHaveTextContent('1÷0');
      expect(screen.getByLabelText('Result')).toBeEmptyDOMElement();
      expect(onCalculated).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Equals' })).toBeEnabled();
    },
  );

  it('shows a generic message when the failure is not an ApiError', async () => {
    const user = userEvent.setup();
    const api = createFakeApi({
      createCalculation: vi.fn().mockRejectedValue(new Error('boom')),
    });
    render(<Calculator api={api} onCalculated={vi.fn()} />);
    await user.keyboard('1+1{Enter}');
    expect(
      await screen.findByText("Can't reach the server, try again"),
    ).toBeInTheDocument();
  });

  it('does nothing on = with an empty expression', async () => {
    const user = userEvent.setup();
    const api = createFakeApi();
    render(<Calculator api={api} onCalculated={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Equals' }));
    expect(api.createCalculation).not.toHaveBeenCalled();
  });

  it('starts from an initial input and continues it with an operator', async () => {
    const user = userEvent.setup();
    render(
      <Calculator
        api={createFakeApi()}
        onCalculated={vi.fn()}
        initialInput={fromResult('220')}
      />,
    );
    expect(screen.getByLabelText('Expression')).toHaveTextContent('220');
    await user.keyboard('+');
    expect(screen.getByLabelText('Expression')).toHaveTextContent('220+');
  });

  it('starts a fresh entry on a digit after a successful result', async () => {
    const user = userEvent.setup();
    const api = createFakeApi({
      createCalculation: vi.fn().mockResolvedValue(item),
    });
    render(<Calculator api={api} onCalculated={vi.fn()} />);
    await user.keyboard('2*3{Enter}');
    await screen.findByText('6', { selector: '[aria-label="Result"]' });
    await user.keyboard('7');
    expect(screen.getByLabelText('Expression')).toHaveTextContent(/^7$/);
    expect(screen.getByLabelText('Result')).toBeEmptyDOMElement();
  });

  it('sends one request when Enter is pressed on the focused Equals button', async () => {
    const user = userEvent.setup();
    const api = createFakeApi({
      createCalculation: vi.fn().mockResolvedValue(item),
    });
    render(<Calculator api={api} onCalculated={vi.fn()} />);
    await user.keyboard('2*3');
    screen.getByRole('button', { name: 'Equals' }).focus();
    await user.keyboard('{Enter}');
    await screen.findByText('6', { selector: '[aria-label="Result"]' });
    expect(api.createCalculation).toHaveBeenCalledTimes(1);
  });

  it('ignores keys pressed together with Ctrl', async () => {
    const user = userEvent.setup();
    render(<Calculator api={createFakeApi()} onCalculated={vi.fn()} />);
    await user.keyboard('{Control>}5{/Control}');
    expect(screen.getByLabelText('Expression')).toBeEmptyDOMElement();
  });
});
