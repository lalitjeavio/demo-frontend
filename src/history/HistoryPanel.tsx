import { useState } from 'react';

import type { CalculationItem } from '../api/types';
import HistoryItem from './HistoryItem';

export interface HistoryPanelProps {
  items: CalculationItem[];
  status: 'loading' | 'ready' | 'error';
  hasMore: boolean;
  isLoadingMore: boolean;
  isBusy: boolean;
  message: string | null;
  onShowMore: () => void;
  onRetry: () => void;
  onUseResult: (result: string) => void;
  onEditExpression: (expression: string) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

const BUTTON_CLASS =
  'rounded border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50';
const CANT_REACH_SERVER = "Can't reach the server, try again";

function ClearControl({
  isBusy,
  onClear,
}: {
  isBusy: boolean;
  onClear: () => void;
}) {
  const [isConfirming, setIsConfirming] = useState(false);
  if (!isConfirming) {
    return (
      <button
        type="button"
        className={BUTTON_CLASS}
        disabled={isBusy}
        onClick={() => setIsConfirming(true)}
      >
        Clear history
      </button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span>Delete all history?</span>
      <button
        type="button"
        className={BUTTON_CLASS}
        onClick={() => {
          setIsConfirming(false);
          onClear();
        }}
      >
        Yes
      </button>
      <button
        type="button"
        className={BUTTON_CLASS}
        onClick={() => setIsConfirming(false)}
      >
        Cancel
      </button>
    </div>
  );
}

export default function HistoryPanel(props: HistoryPanelProps) {
  const { items, status, hasMore, isLoadingMore, isBusy, message } = props;
  const isEmpty = status === 'ready' && items.length === 0;
  return (
    <section aria-label="History" className="space-y-3">
      <h2 className="text-xl font-semibold">History</h2>
      <div aria-live="polite" className="min-h-6 text-sm text-red-700">
        {message}
      </div>
      {status === 'loading' && <p>Loading…</p>}
      {status === 'error' && (
        <div className="flex items-center gap-2">
          <p>{CANT_REACH_SERVER}</p>
          <button
            type="button"
            className={BUTTON_CLASS}
            onClick={props.onRetry}
          >
            Retry
          </button>
        </div>
      )}
      {isEmpty && <p>No calculations yet</p>}
      {items.length > 0 && (
        <div
          role="region"
          aria-label="History list"
          tabIndex={0}
          className="max-h-96 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <ul className="space-y-2">
            {items.map((item) => (
              <HistoryItem
                key={item.id}
                item={item}
                isBusy={isBusy}
                onUseResult={props.onUseResult}
                onEditExpression={props.onEditExpression}
                onDelete={props.onDelete}
              />
            ))}
          </ul>
        </div>
      )}
      {hasMore && (
        <button
          type="button"
          className={BUTTON_CLASS}
          disabled={isLoadingMore}
          onClick={props.onShowMore}
        >
          Show more
        </button>
      )}
      {items.length > 0 && (
        <ClearControl isBusy={isBusy} onClear={props.onClear} />
      )}
    </section>
  );
}
