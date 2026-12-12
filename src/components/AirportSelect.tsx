import { useState } from 'react';

export const AIRPORT_OPTIONS = [
  'Adelaide (ADL)',
  'Brisbane (BNE)',
  'Canberra (CBR)',
  'Launceston (LSN)',
  'Melbourne (MEL)',
  'Perth (PER)',
  'Sydney (SYD)',
] as const;

const OTHER = '__other__';

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  ariaLabel?: string;
  className?: string;
};

export default function AirportSelect({
  id,
  value,
  onChange,
  disabled,
  required,
  ariaLabel,
  className = '',
}: Props) {
  const isKnown = (AIRPORT_OPTIONS as readonly string[]).includes(value);
  const [otherMode, setOtherMode] = useState(value !== '' && !isKnown);

  const selectClass = `${className} ${otherMode ? 'italic text-slate-500' : ''}`;

  return (
    <div className="flex flex-col gap-1">
      <select
        id={id}
        required={required && !otherMode}
        disabled={disabled}
        aria-label={ariaLabel}
        className={selectClass}
        value={otherMode || (value !== '' && !isKnown) ? OTHER : value}
        onChange={(e) => {
          if (e.target.value === OTHER) {
            setOtherMode(true);
            onChange('');
          } else {
            setOtherMode(false);
            onChange(e.target.value);
          }
        }}
      >
        <option value="">Select airport…</option>
        {AIRPORT_OPTIONS.map((airport) => (
          <option key={airport} value={airport}>
            {airport}
          </option>
        ))}
        <option value={OTHER}>Other…</option>
      </select>
      {otherMode && (
        <input
          type="text"
          required
          disabled={disabled}
          value={value}
          placeholder="Enter airport name"
          aria-label={`${ariaLabel ?? 'Airport'} (other)`}
          className="rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none"
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
