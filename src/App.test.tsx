import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from './api/apiError';
import App from './App';
import { createFakeApi } from './test/fakeApi';
import { makeItem, makePage } from './test/pages';

const itemA = makeItem('a', '200+10%', '220');
const itemB = makeItem('b', '2*3', '6');

describe('App', () => {
  it('renders the calculator heading', () => {
    render(<App api={createFakeApi()} />);
    expect(
      screen.getByRole('heading', { level: 1, name: /calculator/i }),
    ).toBeInTheDocument();
  });

  it('loads history on start and shows date and time', async () => {
    const api = createFakeApi({
      listCalculations: vi
        .fn()
        .mockResolvedValue(makePage([itemA, itemB], 1, 1)),
    });
    render(<App api={api} />);
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
    expect(
      document.querySelectorAll('time[datetime="2026-12-09T11:37:00Z"]'),
    ).toHaveLength(2);
  });

  it('shows the empty state', async () => {
    render(<App api={createFakeApi()} />);
    expect(await screen.findByText('No calculations yet')).toBeInTheDocument();
  });

  it('shows the result and prepends the new row after =', async () => {
    const user = userEvent.setup();
    const created = makeItem('n', '5+5', '10');
    const api = createFakeApi({
      listCalculations: vi.fn().mockResolvedValue(makePage([itemA], 1, 1)),
      createCalculation: vi.fn().mockResolvedValue(created),
    });
    render(<App api={api} />);
    await screen.findAllByRole('listitem');
    await user.keyboard('5+5{Enter}');
    expect(await screen.findByText('5+5 = 10')).toBeInTheDocument();
    expect(screen.getByLabelText('Result')).toHaveTextContent('10');
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('5+5 = 10')).toBeInTheDocument();
  });

  it('Use result and Edit expression fill the calculator', async () => {
    const user = userEvent.setup();
    const api = createFakeApi({
      listCalculations: vi
        .fn()
        .mockResolvedValue(makePage([itemA, itemB], 1, 1)),
    });
    render(<App api={api} />);
    const rows = await screen.findAllByRole('listitem');
    await user.click(
      within(rows[0]).getByRole('button', { name: 'Use result' }),
    );
    expect(screen.getByLabelText('Expression')).toHaveTextContent(/^220$/);
    await user.click(
      within(rows[1]).getByRole('button', { name: 'Edit expression' }),
    );
    expect(screen.getByLabelText('Expression')).toHaveTextContent('2×3');
    expect(screen.getByLabelText('Result')).toBeEmptyDOMElement();
  });

  it('deletes a row; a 404 still removes it with no error', async () => {
    const user = userEvent.setup();
    const remove = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new ApiError('NOT_FOUND', 404));
    const api = createFakeApi({
      listCalculations: vi
        .fn()
        .mockResolvedValue(makePage([itemA, itemB], 1, 1)),
      deleteCalculation: remove,
    });
    render(<App api={api} />);
    await screen.findAllByRole('listitem');
    await user.click(
      screen.getByRole('button', { name: 'Delete calculation 200+10%' }),
    );
    await waitFor(() =>
      expect(screen.getAllByRole('listitem')).toHaveLength(1),
    );
    await user.click(
      screen.getByRole('button', { name: 'Delete calculation 2×3' }),
    );
    await waitFor(() =>
      expect(screen.queryAllByRole('listitem')).toHaveLength(0),
    );
    expect(screen.queryByText("Can't reach the server, try again")).toBeNull();
  });

  it('keeps the row and shows a message on another delete error', async () => {
    const user = userEvent.setup();
    const api = createFakeApi({
      listCalculations: vi.fn().mockResolvedValue(makePage([itemA], 1, 1)),
      deleteCalculation: vi
        .fn()
        .mockRejectedValue(new ApiError('INTERNAL_ERROR', 500)),
    });
    render(<App api={api} />);
    await screen.findAllByRole('listitem');
    await user.click(
      screen.getByRole('button', { name: 'Delete calculation 200+10%' }),
    );
    expect(
      await screen.findByText("Can't reach the server, try again"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('shows more pages without duplicates and hides the button at the end', async () => {
    const user = userEvent.setup();
    const itemC = makeItem('c', '3+3', '6');
    const list = vi
      .fn()
      .mockResolvedValueOnce(makePage([itemA, itemB], 1, 2))
      .mockResolvedValueOnce(makePage([itemB, itemC], 2, 2));
    render(<App api={createFakeApi({ listCalculations: list })} />);
    await screen.findAllByRole('listitem');
    await user.click(screen.getByRole('button', { name: 'Show more' }));
    await waitFor(() =>
      expect(screen.getAllByRole('listitem')).toHaveLength(3),
    );
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
  });

  it('clears the history only after confirmation', async () => {
    const user = userEvent.setup();
    const api = createFakeApi({
      listCalculations: vi
        .fn()
        .mockResolvedValue(makePage([itemA, itemB], 1, 1)),
    });
    render(<App api={api} />);
    await screen.findAllByRole('listitem');
    await user.click(screen.getByRole('button', { name: 'Clear history' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(api.clearCalculations).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Clear history' }));
    await user.click(screen.getByRole('button', { name: 'Yes' }));
    expect(api.clearCalculations).toHaveBeenCalledOnce();
    expect(await screen.findByText('No calculations yet')).toBeInTheDocument();
  });

  it('offers Retry after a failed load', async () => {
    const user = userEvent.setup();
    const list = vi
      .fn()
      .mockRejectedValueOnce(new ApiError('NETWORK_ERROR'))
      .mockResolvedValueOnce(makePage([itemA], 1, 1));
    render(<App api={createFakeApi({ listCalculations: list })} />);
    await user.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findAllByRole('listitem')).toHaveLength(1);
  });
});
