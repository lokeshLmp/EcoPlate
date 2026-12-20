import { useCallback, useEffect, useRef, useState } from 'react';

export const DEFAULT_SPEECH_LANG = 'en-IN';
const START_TIMEOUT_MS = 12000;
const STOP_TIMEOUT_MS = 2500;

export type SpeechRecognitionStatus =
  | 'idle'
  | 'requesting-permission'
  | 'starting'
  | 'listening'
  | 'speech-detected'
  | 'processing'
  | 'success'
  | 'unsupported'
  | 'permission-denied'
  | 'error';

export interface SpeechAlternativeLike {
  transcript: string;
  confidence?: number;
}

export interface SpeechResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechAlternativeLike | undefined;
}

export interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: {
    length: number;
    [index: number]: SpeechResultLike | undefined;
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives?: number;
  onstart: (() => void) | null;
  onaudiostart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
  onspeechend?: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as WindowWithSpeech;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

/**
 * Collapses exact duplicate consecutive phrase repetitions produced by some
 * mobile/desktop Web Speech API engines (e.g. "fresh spinach fresh spinach").
 */
function collapseExactRepeatedPhrase(text: string): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  const words = normalized.split(' ');
  if (words.length >= 2 && words.length % 2 === 0) {
    const half = words.length / 2;
    const first = words.slice(0, half).join(' ').toLowerCase();
    const second = words.slice(half).join(' ').toLowerCase();
    if (first === second) {
      return words.slice(0, half).join(' ');
    }
  }
  return normalized;
}

/**
 * Consolidates all entries in a SpeechRecognitionResultList (from index 0)
 * without losing earlier finalized segments or duplicating repeated chunks.
 */
export function consolidateTranscriptSegments(
  results: SpeechRecognitionEventLike['results']
): { finalText: string; interimText: string } {
  const finalParts: string[] = [];
  const interimParts: string[] = [];

  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    const raw = result?.[0]?.transcript;
    if (typeof raw !== 'string') continue;
    const cleaned = collapseExactRepeatedPhrase(raw);
    if (!cleaned) continue;

    if (result?.isFinal) {
      const prev = finalParts[finalParts.length - 1];
      if (!prev || prev.toLowerCase() !== cleaned.toLowerCase()) {
        // Avoid Android Chrome cumulative-segment duplication
        if (prev && cleaned.toLowerCase().startsWith(prev.toLowerCase() + ' ')) {
          finalParts[finalParts.length - 1] = cleaned;
        } else {
          finalParts.push(cleaned);
        }
      }
    } else {
      const prev = interimParts[interimParts.length - 1];
      if (!prev || prev.toLowerCase() !== cleaned.toLowerCase()) {
        interimParts.push(cleaned);
      }
    }
  }

  return {
    finalText: collapseExactRepeatedPhrase(finalParts.join(' ')),
    interimText: collapseExactRepeatedPhrase(interimParts.join(' ')),
  };
}

interface UseSpeechRecognitionOptions {
  lang?: string;
  onFinalTranscript?: (transcript: string) => void;
}

export interface UseSpeechRecognitionResult {
  isSupported: boolean;
  status: SpeechRecognitionStatus;
  interimTranscript: string;
  finalTranscript: string;
  errorMessage: string | null;
  speechDetected: boolean;
  lang: string;
  startListening: () => void;
  stopListening: () => void;
  reset: () => void;
}

const UNSUPPORTED_MESSAGE =
  'Voice input is unavailable in this browser. Supported browsers include desktop Chrome and Edge over HTTPS; you can type ingredients manually below.';

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionResult {
  const { lang = DEFAULT_SPEECH_LANG, onFinalTranscript } = options;
  const isSupported = getSpeechRecognitionConstructor() !== null;

  const [status, setStatus] = useState<SpeechRecognitionStatus>(() =>
    isSupported ? 'idle' : 'unsupported'
  );
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    isSupported ? null : UNSUPPORTED_MESSAGE
  );
  const [speechDetected, setSpeechDetected] = useState(false);

  const mountedRef = useRef(true);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const manualAbortRef = useRef(false);
  const committedRef = useRef(false);
  const hasErrorStatusRef = useRef(false);
  const latestFinalRef = useRef('');
  const latestInterimRef = useRef('');
  const startTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinalRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  const clearTimers = useCallback(() => {
    if (startTimerRef.current !== null) {
      clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    if (stopTimerRef.current !== null) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
  }, []);

  const detachAndClearInstance = useCallback(
    (instance: BrowserSpeechRecognition | null, abortSession: boolean) => {
      clearTimers();
      if (!instance) return;
      instance.onstart = null;
      instance.onaudiostart = null;
      instance.onspeechstart = null;
      instance.onspeechend = null;
      instance.onresult = null;
      instance.onerror = null;
      instance.onend = null;
      if (abortSession) {
        try {
          instance.abort();
        } catch {
          // Ignore already-terminated recognition session errors
        }
      }
      if (recognitionRef.current === instance) {
        recognitionRef.current = null;
      }
    },
    [clearTimers]
  );

  const commitTranscript = useCallback((rawText: string): boolean => {
    const cleaned = collapseExactRepeatedPhrase(rawText);
    if (!cleaned || committedRef.current || !mountedRef.current) {
      return false;
    }
    committedRef.current = true;
    latestFinalRef.current = cleaned;
    latestInterimRef.current = '';
    setInterimTranscript('');
    setFinalTranscript(cleaned);
    setStatus('success');
    onFinalRef.current?.(cleaned);
    return true;
  }, []);

  useEffect(() => {
    // Re-enable mountedRef on React 19 StrictMode remount
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      manualAbortRef.current = true;
      detachAndClearInstance(recognitionRef.current, true);
    };
  }, [detachAndClearInstance]);

  const reset = useCallback(() => {
    manualAbortRef.current = true;
    detachAndClearInstance(recognitionRef.current, true);
    committedRef.current = false;
    hasErrorStatusRef.current = false;
    latestFinalRef.current = '';
    latestInterimRef.current = '';
    if (!mountedRef.current) return;
    setInterimTranscript('');
    setFinalTranscript('');
    setSpeechDetected(false);
    setErrorMessage(isSupported ? null : UNSUPPORTED_MESSAGE);
    setStatus(isSupported ? 'idle' : 'unsupported');
  }, [detachAndClearInstance, isSupported]);

  const stopListening = useCallback(() => {
    const instance = recognitionRef.current;
    if (!instance) {
      clearTimers();
      if (mountedRef.current) {
        setStatus((prev) =>
          prev === 'requesting-permission' ||
          prev === 'starting' ||
          prev === 'listening' ||
          prev === 'speech-detected' ||
          prev === 'processing'
            ? committedRef.current
              ? 'success'
              : 'idle'
            : prev
        );
      }
      return;
    }

    if (mountedRef.current) {
      setStatus('processing');
    }

    // Safety timer: if a browser never fires onend after stop(), finalize or recover cleanly
    if (stopTimerRef.current !== null) {
      clearTimeout(stopTimerRef.current);
    }
    stopTimerRef.current = setTimeout(() => {
      if (recognitionRef.current === instance) {
        detachAndClearInstance(instance, true);
        if (!mountedRef.current) return;
        const fallback = latestFinalRef.current || latestInterimRef.current;
        if (!fallback || !commitTranscript(fallback)) {
          setInterimTranscript('');
          setStatus(hasErrorStatusRef.current ? 'error' : committedRef.current ? 'success' : 'idle');
        }
      }
    }, STOP_TIMEOUT_MS);

    try {
      instance.stop();
    } catch {
      detachAndClearInstance(instance, false);
      if (!mountedRef.current) return;
      const fallback = latestFinalRef.current || latestInterimRef.current;
      if (!fallback || !commitTranscript(fallback)) {
        setInterimTranscript('');
        setStatus(committedRef.current ? 'success' : 'idle');
      }
    }
  }, [clearTimers, commitTranscript, detachAndClearInstance]);

  const startListening = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setStatus('unsupported');
      setErrorMessage(UNSUPPORTED_MESSAGE);
      return;
    }

    // Guard against duplicate overlapping sessions from double-clicks
    if (recognitionRef.current !== null) {
      return;
    }

    manualAbortRef.current = false;
    committedRef.current = false;
    hasErrorStatusRef.current = false;
    latestFinalRef.current = '';
    latestInterimRef.current = '';

    setInterimTranscript('');
    setFinalTranscript('');
    setErrorMessage(null);
    setSpeechDetected(false);
    setStatus('requesting-permission');

    try {
      const recognition = new RecognitionCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = lang;

      startTimerRef.current = setTimeout(() => {
        if (recognitionRef.current === recognition) {
          hasErrorStatusRef.current = true;
          detachAndClearInstance(recognition, true);
          if (!mountedRef.current) return;
          setInterimTranscript('');
          setStatus('error');
          setErrorMessage(
            'Speech recognition timed out before starting. Check microphone permissions and try again.'
          );
        }
      }, START_TIMEOUT_MS);

      recognition.onstart = () => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return;
        if (startTimerRef.current !== null) {
          clearTimeout(startTimerRef.current);
          startTimerRef.current = null;
        }
        setStatus('starting');
      };

      recognition.onaudiostart = () => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return;
        if (startTimerRef.current !== null) {
          clearTimeout(startTimerRef.current);
          startTimerRef.current = null;
        }
        setStatus((prev) => (prev === 'speech-detected' || prev === 'processing' ? prev : 'listening'));
      };

      recognition.onspeechstart = () => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return;
        setSpeechDetected(true);
        setStatus('speech-detected');
      };

      recognition.onspeechend = () => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return;
        setStatus((prev) => (prev === 'success' || prev === 'error' ? prev : 'processing'));
      };

      recognition.onresult = (event) => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return;
        if (startTimerRef.current !== null) {
          clearTimeout(startTimerRef.current);
          startTimerRef.current = null;
        }

        const { finalText, interimText } = consolidateTranscriptSegments(event.results);

        if (interimText || finalText) {
          setSpeechDetected(true);
        }

        if (finalText) {
          latestFinalRef.current = finalText;
        }
        latestInterimRef.current = interimText;

        if (interimText) {
          setInterimTranscript(interimText);
          setStatus((prev) => (prev === 'processing' ? prev : 'speech-detected'));
        }

        // Commit immediately once finalized text is ready and no trailing interim remains
        if (finalText && !interimText) {
          commitTranscript(finalText);
        }
      };

      recognition.onerror = (event) => {
        if (!mountedRef.current || recognitionRef.current !== recognition) return;
        clearTimers();

        if (manualAbortRef.current && event.error === 'aborted') {
          return;
        }

        // Preserve any speech already captured if a trailing no-speech/aborted arrives
        const captured = latestFinalRef.current || latestInterimRef.current;
        if (event.error === 'no-speech' && captured) {
          commitTranscript(captured);
          return;
        }

        hasErrorStatusRef.current = true;
        setInterimTranscript('');

        if (event.error === 'not-allowed') {
          setStatus('permission-denied');
          setErrorMessage(
            'Microphone access was denied. Enable microphone permission for this site in your browser settings or type the ingredient manually.'
          );
          return;
        }

        if (event.error === 'service-not-allowed') {
          setStatus('permission-denied');
          setErrorMessage(
            'Speech recognition service is not allowed in this browser or context. Manual entry remains available.'
          );
          return;
        }

        if (event.error === 'audio-capture') {
          setStatus('error');
          setErrorMessage(
            'No working microphone was detected. Check that a microphone is connected and not blocked by your OS.'
          );
          return;
        }

        if (event.error === 'no-speech') {
          setStatus('error');
          setErrorMessage(
            'No speech was detected. Speak clearly closer to the microphone or enter the ingredient manually.'
          );
          return;
        }

        if (event.error === 'network') {
          setStatus('error');
          setErrorMessage(
            'Speech recognition encountered a network error. Check your connection or enter the ingredient manually.'
          );
          return;
        }

        if (event.error === 'aborted') {
          setStatus('error');
          setErrorMessage(
            'Voice recognition was interrupted before finishing. Press the microphone button to try again or type manually.'
          );
          return;
        }

        setStatus('error');
        setErrorMessage(
          event.message || 'Voice recognition encountered an error. Manual entry remains available.'
        );
      };

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
        detachAndClearInstance(recognition, false);
        if (!mountedRef.current) return;

        if (manualAbortRef.current) {
          setInterimTranscript('');
          setStatus('idle');
          return;
        }

        if (!hasErrorStatusRef.current) {
          // Crucial Chrome/Edge fix: commit interim transcript if engine ended without isFinal=true
          const bestTranscript = latestFinalRef.current || latestInterimRef.current;
          if (bestTranscript && !committedRef.current) {
            commitTranscript(bestTranscript);
            return;
          }
          setStatus(committedRef.current ? 'success' : 'idle');
        }
        setInterimTranscript('');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      detachAndClearInstance(recognitionRef.current, false);
      if (!mountedRef.current) return;
      setStatus('error');
      setErrorMessage(
        'Could not start browser speech recognition. Please enter the ingredient manually.'
      );
    }
  }, [clearTimers, commitTranscript, detachAndClearInstance, lang]);

  return {
    isSupported,
    status,
    interimTranscript,
    finalTranscript,
    errorMessage,
    speechDetected,
    lang,
    startListening,
    stopListening,
    reset,
  };
}
