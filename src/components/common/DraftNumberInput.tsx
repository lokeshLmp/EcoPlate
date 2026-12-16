import React, { useState } from 'react';

interface DraftNumberInputProps {
  id?: string;
  ariaLabel?: string;
  value: number;
  min: number;
  max?: number;
  step?: string | number;
  integer?: boolean;
  className?: string;
  onCommit: (nextValue: number) => void;
}

export const DraftNumberInput: React.FC<DraftNumberInputProps> = ({
  id,
  ariaLabel,
  value,
  min,
  max,
  step = 'any',
  integer = false,
  className = '',
  onCommit,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<string>(() => String(value));
  const [validationError, setValidationError] = useState<string | null>(null);

  const commitDraft = (endEditing: boolean) => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setValidationError(`Value must be at least ${min}.`);
      setDraft(String(value));
      if (endEditing) setIsEditing(false);
      return;
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setValidationError('Enter a valid number.');
      setDraft(String(value));
      if (endEditing) setIsEditing(false);
      return;
    }

    const normalized = integer ? Math.round(parsed) : parsed;
    if (normalized < min) {
      setValidationError(`Must be at least ${min}.`);
      setDraft(String(value));
      if (endEditing) setIsEditing(false);
      return;
    }
    if (max !== undefined && normalized > max) {
      setValidationError(`Must be ${max} or less.`);
      setDraft(String(value));
      if (endEditing) setIsEditing(false);
      return;
    }

    setValidationError(null);
    setDraft(String(normalized));
    if (endEditing) setIsEditing(false);
    if (normalized !== value) {
      onCommit(normalized);
    }
  };

  return (
    <div className="inline-flex flex-col">
      <input
        id={id}
        aria-label={ariaLabel}
        aria-invalid={Boolean(validationError)}
        type="number"
        min={min}
        max={max}
        step={step}
        value={isEditing ? draft : String(value)}
        onFocus={() => {
          setDraft(String(value));
          setIsEditing(true);
        }}
        onChange={(e) => {
          if (!isEditing) setIsEditing(true);
          setDraft(e.target.value);
          if (validationError) setValidationError(null);
        }}
        onBlur={() => commitDraft(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitDraft(false);
          } else if (e.key === 'Escape') {
            setDraft(String(value));
            setValidationError(null);
            setIsEditing(false);
          }
        }}
        className={className}
      />
      {validationError ? (
        <span role="alert" className="mt-1 text-[11px] font-medium text-spoil">
          {validationError}
        </span>
      ) : null}
    </div>
  );
};