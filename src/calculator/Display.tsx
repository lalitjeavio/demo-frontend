import { toDisplayExpression } from './expressionInput';

interface DisplayProps {
  expression: string;
  result: string;
  message: string;
}

export default function Display({ expression, result, message }: DisplayProps) {
  return (
    <div className="rounded-lg bg-slate-900 p-4 text-right text-white">
      <p aria-label="Expression" className="min-h-6 break-all text-slate-300">
        {toDisplayExpression(expression)}
      </p>
      <div aria-live="polite">
        <p
          aria-label="Result"
          className="min-h-12 break-all text-4xl font-semibold"
        >
          {result}
        </p>
        <p aria-label="Message" className="h-6 text-sm text-amber-300">
          {message}
        </p>
      </div>
    </div>
  );
}
