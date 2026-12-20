import React from 'react';
import { CheckCircle2, Loader2, Mic, MicOff, ShieldAlert, Volume2 } from 'lucide-react';
import { SpeechRecognitionStatus } from '@/hooks/useSpeechRecognition';

interface VoiceIngredientInputProps {
  inputId: string;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  error?: string;
  speechStatus: SpeechRecognitionStatus;
  isSpeechSupported: boolean;
  interimTranscript: string;
  speechError: string | null;
  speechLang?: string;
  onStartVoice: () => void;
  onStopVoice: () => void;
}

export const VoiceIngredientInput: React.FC<VoiceIngredientInputProps> = ({
  inputId,
  label,
  value,
  onChange,
  placeholder = 'e.g. Fresh Spinach, Whole Milk, Rolled Oats',
  error,
  speechStatus,
  isSpeechSupported,
  interimTranscript,
  speechError,
  speechLang = 'en-IN',
  onStartVoice,
  onStopVoice,
}) => {
  const isActive =
    speechStatus === 'requesting-permission' ||
    speechStatus === 'starting' ||
    speechStatus === 'listening' ||
    speechStatus === 'speech-detected' ||
    speechStatus === 'processing';
  const isProcessing = speechStatus === 'processing';
  const isSpeechDetected = speechStatus === 'speech-detected';
  const isSuccess = speechStatus === 'success';
  const isDenied = speechStatus === 'permission-denied';
  const isError = speechStatus === 'error' || isDenied;
  const errorId = `${inputId}-error`;
  const statusId = `${inputId}-voice-status`;

  const handleToggleVoice = () => {
    if (!isSpeechSupported) return;
    if (isActive) {
      onStopVoice();
    } else {
      onStartVoice();
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold uppercase tracking-wider text-forest-dark/80 dark:text-cream/80"
        >
          {label}
        </label>
        <span className="text-[11px] text-forest-dark/55 dark:text-cream/55">
          {isSpeechSupported ? `Type or dictate (${speechLang})` : 'Manual entry'}
        </span>
      </div>

      <div className="relative mt-1.5">
        <input
          id={inputId}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${errorId} ${statusId}` : statusId}
          required
          className={`w-full rounded-xl border bg-cream/60 py-2.5 pr-12 pl-3.5 text-sm text-forest-dark transition focus:border-forest dark:bg-[#101C15] dark:text-cream ${
            isSpeechDetected
              ? 'border-lime-deep ring-2 ring-lime/60 dark:border-lime'
              : isActive
                ? 'border-forest/60 ring-2 ring-lime/35 dark:border-lime/70'
                : error
                  ? 'border-spoil/70'
                  : 'border-forest/20 dark:border-white/15'
          }`}
        />

        <button
          type="button"
          onClick={handleToggleVoice}
          disabled={!isSpeechSupported}
          aria-pressed={isActive}
          aria-label={
            !isSpeechSupported
              ? 'Voice ingredient input unavailable in this browser'
              : isActive
                ? 'Stop listening'
                : 'Start voice ingredient input'
          }
          title={
            !isSpeechSupported
              ? 'Speech recognition not supported in this browser'
              : isActive
                ? 'Stop voice input'
                : 'Dictate ingredient'
          }
          className={`absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg transition focus-visible:outline-2 focus-visible:outline-lime ${
            !isSpeechSupported
              ? 'cursor-not-allowed bg-sand/60 text-forest-dark/35 dark:bg-white/5 dark:text-cream/30'
              : isSpeechDetected
                ? 'bg-lime text-forest-dark shadow-sm'
                : isActive
                  ? 'bg-forest text-cream dark:bg-lime dark:text-forest-dark'
                  : isDenied
                    ? 'bg-red-100 text-spoil hover:bg-red-200 dark:bg-red-950/60 dark:text-red-300'
                    : 'bg-forest/10 text-forest hover:bg-forest hover:text-cream dark:bg-white/10 dark:text-lime dark:hover:bg-lime dark:hover:text-forest-dark'
          }`}
        >
          {isProcessing ? (
            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : isActive ? (
            <span className="relative flex items-center justify-center">
              <span
                className="absolute inline-flex h-7 w-7 animate-ping rounded-lg bg-lime/60 motion-reduce:hidden"
                aria-hidden="true"
              />
              <MicOff className="relative h-4 w-4" aria-hidden="true" />
            </span>
          ) : !isSpeechSupported || isDenied ? (
            <MicOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Mic className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-spoil">
          {error}
        </p>
      ) : null}

      <div id={statusId} aria-live="polite" className="mt-2 space-y-1.5">
        {speechStatus === 'requesting-permission' ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sprout/50 px-3 py-2 text-xs text-forest-dark dark:bg-forest/45 dark:text-cream"
          >
            <span className="flex items-center gap-2">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-forest dark:text-lime" aria-hidden="true" />
              Requesting microphone permission...
            </span>
            <button
              type="button"
              onClick={onStopVoice}
              className="rounded-md bg-forest px-2 py-0.5 text-[11px] font-semibold text-cream dark:bg-lime dark:text-forest-dark"
            >
              Stop
            </button>
          </div>
        ) : null}

        {speechStatus === 'starting' ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sprout/55 px-3 py-2 text-xs text-forest-dark dark:bg-forest/45 dark:text-cream"
          >
            <span className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Starting speech recognition...
            </span>
            <button
              type="button"
              onClick={onStopVoice}
              className="rounded-md bg-forest px-2 py-0.5 text-[11px] font-semibold text-cream dark:bg-lime dark:text-forest-dark"
            >
              Stop
            </button>
          </div>
        ) : null}

        {speechStatus === 'listening' ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-forest/20 bg-sprout/65 px-3 py-2 text-xs text-forest-dark dark:border-lime/30 dark:bg-forest/50 dark:text-cream"
          >
            <span className="flex items-center gap-2 font-medium">
              <span
                className="inline-block h-2 w-2 rounded-full bg-forest dark:bg-lime"
                aria-hidden="true"
              />
              Listening... speak an ingredient (e.g. &ldquo;Two kilograms of potatoes&rdquo;)
            </span>
            <button
              type="button"
              onClick={onStopVoice}
              className="rounded-md bg-forest px-2 py-0.5 text-[11px] font-semibold text-cream dark:bg-lime dark:text-forest-dark"
            >
              Stop
            </button>
          </div>
        ) : null}

        {speechStatus === 'speech-detected' ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-lime-deep/50 bg-lime/20 px-3 py-2 text-xs text-forest-dark dark:border-lime/60 dark:bg-lime/15 dark:text-cream"
          >
            <span className="flex items-center gap-2 font-semibold">
              <span
                className="inline-block h-2 w-2 animate-pulse rounded-full bg-lime-deep motion-reduce:animate-none dark:bg-lime"
                aria-hidden="true"
              />
              {interimTranscript
                ? `Speech detected — Hearing: "${interimTranscript}"`
                : 'Speech detected... listening'}
            </span>
            <button
              type="button"
              onClick={onStopVoice}
              className="rounded-md bg-forest px-2 py-0.5 text-[11px] font-semibold text-cream dark:bg-lime dark:text-forest-dark"
            >
              Stop
            </button>
          </div>
        ) : null}

        {speechStatus === 'processing' ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sand/70 px-3 py-2 text-xs text-forest-dark dark:bg-white/10 dark:text-cream"
          >
            <span className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              {interimTranscript
                ? `Processing: "${interimTranscript}"`
                : 'Processing transcription...'}
            </span>
            <button
              type="button"
              onClick={onStopVoice}
              className="rounded-md bg-forest px-2 py-0.5 text-[11px] font-semibold text-cream dark:bg-lime dark:text-forest-dark"
            >
              Stop
            </button>
          </div>
        ) : null}

        {isSuccess ? (
          <p
            role="status"
            className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Transcription captured. Review and edit the field before adding to pantry.
          </p>
        ) : null}

        {isError && speechError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-spoil dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{speechError}</span>
          </p>
        ) : null}

        {speechStatus === 'unsupported' && speechError ? (
          <p
            role="status"
            className="rounded-lg bg-sand/70 px-3 py-2 text-[11px] text-forest-dark/75 dark:bg-white/5 dark:text-cream/75"
          >
            {speechError}
          </p>
        ) : null}

        {isSpeechSupported && !isError ? (
          <p className="text-[11px] text-forest-dark/55 dark:text-cream/55">
            Audio is never recorded or saved by EcoPlate; your browser handles speech recognition via its built-in service.
          </p>
        ) : null}
      </div>
    </div>
  );
};
