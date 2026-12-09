import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '../api/apiError';
import type { CalculationsApi } from '../api/calculationsApi';
import { messageForCode } from '../api/errorMessages';
import type { CalculationItem } from '../api/types';
import Display from './Display';
import {
  appendKey,
  backspace,
  clear,
  toApiExpression,
  type InputState,
} from './expressionInput';
import Keypad from './Keypad';

interface CalculatorProps {
  api: CalculationsApi;
  onCalculated: (item: CalculationItem) => void;
  initialInput?: InputState;
}

const SAVING_MESSAGE = 'Saving…';

function failureMessage(failure: unknown): string {
  return failure instanceof ApiError
    ? failure.message
    : messageForCode('UNKNOWN');
}

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest('input, textarea, select') !== null
  );
}

export default function Calculator({
  api,
  onCalculated,
  initialInput,
}: CalculatorProps) {
  const [input, setInput] = useState<InputState>(initialInput ?? clear());
  const [message, setMessage] = useState('');
  const [isPending, setIsPending] = useState(false);
  const isPendingRef = useRef(false);

  const handleKey = useCallback((key: string) => {
    setInput((current) => appendKey(current, key));
  }, []);

  const handleEquals = useCallback(async () => {
    if (input.expression === '' || isPendingRef.current) return;
    isPendingRef.current = true;
    setIsPending(true);
    setMessage(SAVING_MESSAGE);
    try {
      const item = await api.createCalculation(
        toApiExpression(input.expression),
      );
      setInput({ expression: input.expression, result: item.result });
      setMessage('');
      onCalculated(item);
    } catch (failure) {
      setMessage(failureMessage(failure));
    } finally {
      isPendingRef.current = false;
      setIsPending(false);
    }
  }, [api, input.expression, onCalculated]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTypingTarget(event.target)
      )
        return;
      if (event.key === 'Enter' || event.key === '=') {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        void handleEquals();
      } else if (event.key === 'Backspace') {
        setInput(backspace);
      } else if (event.key === 'Escape') {
        setInput(clear());
      } else if (event.key.length === 1) {
        handleKey(event.key);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [handleEquals, handleKey]);

  return (
    <section aria-label="Calculator">
      <Display
        expression={input.expression}
        result={input.result ?? ''}
        message={message}
      />
      <Keypad
        onKey={handleKey}
        onClear={() => setInput(clear())}
        onBackspace={() => setInput(backspace)}
        onEquals={() => void handleEquals()}
        isEqualsDisabled={isPending}
      />
    </section>
  );
}
