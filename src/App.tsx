import { useState } from 'react';

import type { CalculationsApi } from './api/calculationsApi';
import Calculator from './calculator/Calculator';
import {
  fromExpression,
  fromResult,
  type InputState,
} from './calculator/expressionInput';
import HistoryPanel from './history/HistoryPanel';
import { useHistory } from './history/useHistory';

interface LoadRequest {
  id: number;
  input: InputState;
}

export default function App({ api }: { api: CalculationsApi }) {
  const history = useHistory(api);
  const [loadRequest, setLoadRequest] = useState<LoadRequest | null>(null);

  function load(input: InputState) {
    setLoadRequest((current) => ({ id: (current?.id ?? 0) + 1, input }));
  }

  return (
    <main className="mx-auto max-w-4xl p-4">
      <h1 className="mb-4 text-2xl font-bold">Calculator</h1>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Calculator
          key={loadRequest?.id ?? 0}
          api={api}
          initialInput={loadRequest?.input}
          onCalculated={history.prepend}
        />
        <HistoryPanel
          items={history.items}
          status={history.status}
          hasMore={history.hasMore}
          isLoadingMore={history.isLoadingMore}
          isBusy={history.isBusy}
          message={history.message}
          onShowMore={history.showMore}
          onRetry={history.reload}
          onUseResult={(result) => load(fromResult(result))}
          onEditExpression={(expression) => load(fromExpression(expression))}
          onDelete={(id) => void history.remove(id)}
          onClear={() => void history.clearAll()}
        />
      </div>
    </main>
  );
}
