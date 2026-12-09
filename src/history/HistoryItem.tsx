import type { CalculationItem } from '../api/types';
import { toDisplayExpression } from '../calculator/expressionInput';
import { formatDateTime } from './formatDateTime';

interface HistoryItemProps {
  item: CalculationItem;
  isBusy: boolean;
  onUseResult: (result: string) => void;
  onEditExpression: (expression: string) => void;
  onDelete: (id: string) => void;
}

const ACTION_CLASS =
  'rounded border border-slate-300 px-2 py-1 text-sm hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50';

export default function HistoryItem({
  item,
  isBusy,
  onUseResult,
  onEditExpression,
  onDelete,
}: HistoryItemProps) {
  const displayExpression = toDisplayExpression(item.expression);
  return (
    <li className="rounded-md border border-slate-200 p-3">
      <p className="break-all font-medium">{`${displayExpression} = ${item.result}`}</p>
      <time dateTime={item.createdAt} className="text-xs text-slate-500">
        {formatDateTime(item.createdAt)}
      </time>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          className={ACTION_CLASS}
          disabled={isBusy}
          onClick={() => onUseResult(item.result)}
        >
          Use result
        </button>
        <button
          type="button"
          className={ACTION_CLASS}
          disabled={isBusy}
          onClick={() => onEditExpression(item.expression)}
        >
          Edit expression
        </button>
        <button
          type="button"
          aria-label={`Delete calculation ${displayExpression}`}
          className={ACTION_CLASS}
          disabled={isBusy}
          onClick={() => onDelete(item.id)}
        >
          Delete
        </button>
      </div>
    </li>
  );
}
