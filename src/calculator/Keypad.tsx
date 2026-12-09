interface KeypadProps {
  onKey: (key: string) => void;
  onClear: () => void;
  onBackspace: () => void;
  onEquals: () => void;
  isEqualsDisabled: boolean;
}

interface KeyDefinition {
  label: string;
  name: string;
  key: string;
}

const KEY_ROWS: KeyDefinition[][] = [
  [
    { label: '7', name: '7', key: '7' },
    { label: '8', name: '8', key: '8' },
    { label: '9', name: '9', key: '9' },
    { label: '÷', name: 'Divide', key: '/' },
  ],
  [
    { label: '4', name: '4', key: '4' },
    { label: '5', name: '5', key: '5' },
    { label: '6', name: '6', key: '6' },
    { label: '×', name: 'Multiply', key: '*' },
  ],
  [
    { label: '1', name: '1', key: '1' },
    { label: '2', name: '2', key: '2' },
    { label: '3', name: '3', key: '3' },
    { label: '−', name: 'Subtract', key: '-' },
  ],
  [
    { label: '0', name: '0', key: '0' },
    { label: '.', name: 'Decimal point', key: '.' },
    { label: '%', name: 'Percent', key: '%' },
    { label: '+', name: 'Add', key: '+' },
  ],
];

const BUTTON_CLASS =
  'rounded-md bg-slate-200 py-3 text-lg font-medium hover:bg-slate-300 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50';

export default function Keypad({
  onKey,
  onClear,
  onBackspace,
  onEquals,
  isEqualsDisabled,
}: KeypadProps) {
  return (
    <div className="mt-4 grid grid-cols-4 gap-2">
      <button
        type="button"
        aria-label="Clear"
        className={BUTTON_CLASS}
        onClick={onClear}
      >
        C
      </button>
      <button
        type="button"
        aria-label="Backspace"
        className={BUTTON_CLASS}
        onClick={onBackspace}
      >
        ⌫
      </button>
      <button
        type="button"
        aria-label="Equals"
        className={`${BUTTON_CLASS} col-span-2 bg-blue-600 text-white hover:bg-blue-700`}
        disabled={isEqualsDisabled}
        onClick={onEquals}
      >
        =
      </button>
      {KEY_ROWS.flat().map(({ label, name, key }) => (
        <button
          key={name}
          type="button"
          aria-label={name}
          className={BUTTON_CLASS}
          onClick={() => onKey(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
