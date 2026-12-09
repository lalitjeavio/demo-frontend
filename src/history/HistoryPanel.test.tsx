import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { CalculationItem } from '../api/types';
import HistoryPanel, { type HistoryPanelProps } from './HistoryPanel';

const rowA: CalculationItem = {
  id: 'a',
  expression: '200+10%',
  result: '220',
  createdAt: '2026-12-09T11:37:00Z',
};
const rowB: CalculationItem = {
  id: 'b',
  expression: '2*3/1',
  result: '6',
  createdAt: '2026-12-09T11:40:00Z',
};

function renderPanel(overrides: Partial<HistoryPanelProps> = {}) {
  const props: HistoryPanelProps = {
    items: [rowA, rowB],
    status: 'ready',
    hasMore: false,
    isLoadingMore: false,
    isBusy: false,
    message: null,
    onShowMore: vi.fn(),
    onRetry: vi.fn(),
    onUseResult: vi.fn(),
    onEditExpression: vi.fn(),
    onDelete: vi.fn(),
    onClear: vi.fn(),
    ...overrides,
  };
  render(<HistoryPanel {...props} />);
  return props;
}

describe('HistoryPanel', () => {
  it('shows each row as expression = result with its date and time', () => {
    renderPanel();
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('200+10% = 220')).toBeInTheDocument();
    expect(within(rows[1]).getByText('2×3÷1 = 6')).toBeInTheDocument();
    const time = rows[0].querySelector('time');
    expect(time).toHaveAttribute('datetime', '2026-12-09T11:37:00Z');
    expect(time?.textContent).toMatch(/2026/);
  });

  it('wires the row buttons to their callbacks', async () => {
    const user = userEvent.setup();
    const props = renderPanel();
    const [first, second] = screen.getAllByRole('listitem');
    await user.click(within(first).getByRole('button', { name: 'Use result' }));
    expect(props.onUseResult).toHaveBeenCalledWith('220');
    await user.click(
      within(second).getByRole('button', { name: 'Edit expression' }),
    );
    expect(props.onEditExpression).toHaveBeenCalledWith('2*3/1');
    await user.click(
      screen.getByRole('button', { name: 'Delete calculation 2×3÷1' }),
    );
    expect(props.onDelete).toHaveBeenCalledWith('b');
  });

  it('disables the row buttons while busy', () => {
    renderPanel({ isBusy: true });
    expect(
      screen.getAllByRole('button', { name: 'Use result' })[0],
    ).toBeDisabled();
    expect(
      screen.getAllByRole('button', { name: /Delete calculation/ })[0],
    ).toBeDisabled();
  });

  it('shows Show more only when there are more pages', async () => {
    const user = userEvent.setup();
    const props = renderPanel({ hasMore: true });
    await user.click(screen.getByRole('button', { name: 'Show more' }));
    expect(props.onShowMore).toHaveBeenCalledOnce();
  });

  it('hides Show more when there is no more, and disables it while loading more', () => {
    renderPanel({ hasMore: false });
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
  });

  it('disables Show more while loading more', () => {
    renderPanel({ hasMore: true, isLoadingMore: true });
    expect(screen.getByRole('button', { name: 'Show more' })).toBeDisabled();
  });

  it('shows the empty state and no Clear history', () => {
    renderPanel({ items: [] });
    expect(screen.getByText('No calculations yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear history' })).toBeNull();
  });

  it('shows Loading… while loading', () => {
    renderPanel({ items: [], status: 'loading' });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText('No calculations yet')).toBeNull();
  });

  it('asks for confirmation before clearing; Cancel does nothing', async () => {
    const user = userEvent.setup();
    const props = renderPanel();
    await user.click(screen.getByRole('button', { name: 'Clear history' }));
    expect(screen.getByText('Delete all history?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(props.onClear).not.toHaveBeenCalled();
    expect(screen.queryByText('Delete all history?')).toBeNull();
  });

  it('clears after the user confirms with Yes', async () => {
    const user = userEvent.setup();
    const props = renderPanel();
    await user.click(screen.getByRole('button', { name: 'Clear history' }));
    await user.click(screen.getByRole('button', { name: 'Yes' }));
    expect(props.onClear).toHaveBeenCalledOnce();
    expect(screen.queryByText('Delete all history?')).toBeNull();
  });

  it('shows Retry on a failed load', async () => {
    const user = userEvent.setup();
    const props = renderPanel({ items: [], status: 'error' });
    expect(
      screen.getByText("Can't reach the server, try again"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(props.onRetry).toHaveBeenCalledOnce();
  });

  it('renders the message inside a polite live region', () => {
    renderPanel({ message: 'Too many requests, try again in a moment' });
    const text = screen.getByText('Too many requests, try again in a moment');
    expect(text.closest('[aria-live="polite"]')).not.toBeNull();
  });

  it('renders markup in an expression as literal text', () => {
    const hostile = { ...rowA, expression: '<img src=x onerror=alert(1)>' };
    renderPanel({ items: [hostile] });
    expect(document.querySelector('img')).toBeNull();
    expect(
      screen.getByText(/<img src=x onerror=alert\(1\)>/),
    ).toBeInTheDocument();
  });

  it('keeps a long history inside a scrollable, keyboard-focusable area', () => {
    renderPanel();
    const area = screen.getByRole('region', { name: 'History list' });
    expect(area).toHaveClass('overflow-y-auto');
    expect(area).toHaveClass('max-h-96');
    expect(area).toHaveAttribute('tabindex', '0');
    expect(within(area).getAllByRole('listitem')).toHaveLength(2);
  });
});
