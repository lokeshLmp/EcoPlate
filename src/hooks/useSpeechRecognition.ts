import { useCallback, useEffect, useRef, useState } from 'react';

export type SpeechRecognitionStatus =
  | 'idle'
  | 'requesting-permission'
  | 'listening'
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
  startListening: () => void;
  stopListening: () => void;
  reset: () => void;
}

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionResult {
  const { lang, onFinalTranscript } = options;
  const isSupported = getSpeechRecognitionConstructor() !== null;

  const [status, setStatus] = useState<SpeechRecognitionStatus>(() =>
    isSupported ? 'idle' : 'unsupported'
  );
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    isSupported
      ? null
      : 'Voice input is unavailable in this browser. Supported browsers include desktop Chrome and Edge; you can type ingredients manually below.'
  );

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const manualAbortRef = useRef(false);
  const hasFinalResultRef = useRef(false);
  const hasErrorStatusRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinalRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  const clearSafetyTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const cleanupRecognition = useCallback(
    (abortSession: boolean) => {
      clearSafetyTimer();
      const instance = recognitionRef.current;
      if (!instance) return;
      instance.onstart = null;
      instance.onspeechend = null;
      instance.onresult = null;
      instance.onerror = null;
      instance.onend = null;
      if (abortSession) {
        try {
          instance.abort();
        } catch {
          // Ignore already-ended recognition session errors
        }
      }
      recognitionRef.current = null;
    },
    [clearSafetyTimer]
  );

  useEffect(() => {
    return () => {
      manualAbortRef.current = true;
      cleanupRecognition(true);
    };
  }, [cleanupRecognition]);

  const reset = useCallback(() => {
    manualAbortRef.current = true;
    cleanupRecognition(true);
    setInterimTranscript('');
    setFinalTranscript('');
    setErrorMessage(
      isSupported
        ? null
        : 'Voice input is unavailable in this browser. Supported browsers include desktop Chrome and Edge; you can type ingredients manually below.'
    );
    setStatus(isSupported ? 'idle' : 'unsupported');
  }, [cleanupRecognition, isSupported]);

  const stopListening = useCallback(() => {
    clearSafetyTimer();
    const instance = recognitionRef.current;
    if (!instance) {
      setStatus((prev) =>
        prev === 'listening' || prev === 'requesting-permission' ? 'idle' : prev
      );
      return;
    }
    setStatus((prev) => (prev === 'listening' ? 'processing' : prev));
    try {
      instance.stop();
    } catch {
      cleanupRecognition(false);
      setStatus(hasFinalResultRef.current ? 'success' : 'idle');
    }
  }, [cleanupRecognition, clearSafetyTimer]);

  const startListening = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setStatus('unsupported');
      setErrorMessage(
        'Voice input is unavailable in this browser. Supported browsers include desktop Chrome and Edge; you can type ingredients manually below.'
      );
      return;
    }

    manualAbortRef.current = false;
    hasFinalResultRef.current = false;
    hasErrorStatusRef.current = false;
    cleanupRecognition(true);

    setInterimTranscript('');
    setFinalTranscript('');
    setErrorMessage(null);
    setStatus('requesting-permission');

    try {
      const recognition = new RecognitionCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang =
        lang ?? (typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en-US');

      // Prevent the UI from remaining stuck if a browser never settles permission/start events
      timeoutRef.current = setTimeout(() => {
        if (recognitionRef.current === recognition) {
          cleanupRecognition(true);
          setStatus('error');
          setErrorMessage('Speech recognition timed out before starting. Please try again or type manually.');
        }
      }, 15000);

      recognition.onstart = () => {
        clearSafetyTimer();
        setStatus('listening');
      };

      recognition.onspeechend = () => {
        setStatus((prev) => (prev === 'listening' ? 'processing' : prev));
      };

      recognition.onresult = (event) => {
        clearSafetyTimer();
        let interim = '';
        let finalized = '';
        const startIdx = event.resultIndex ?? 0;

        for (let i = startIdx; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result?.[0]?.transcript ?? '';
          if (!text) continue;
          if (result?.isFinal) {
            finalized += (finalized ? ' ' : '') + text;
          } else {
            interim += (interim ? ' ' : '') + text;
          }
        }

        if (interim.trim()) {
          setInterimTranscript(interim.trim());
        }

        const cleanFinal = finalized.trim();
        if (cleanFinal) {
          hasFinalResultRef.current = true;
          setInterimTranscript('');
          setFinalTranscript(cleanFinal);
          setStatus('success');
          onFinalRef.current?.(cleanFinal);
        }
      };

      recognition.onerror = (event) => {
        clearSafetyTimer();
        if (manualAbortRef.current && event.error === 'aborted') {
          return;
        }
        hasErrorStatusRef.current = true;

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setStatus('permission-denied');
          setErrorMessage(
            'Microphone access was denied. Enable microphone permission in your browser settings or enter the ingredient manually.'
          );
          return;
        }

        if (event.error === 'no-speech') {
          setStatus('error');
          setErrorMessage('No speech was detected. Try speaking again or enter the ingredient manually.');
          return;
        }

        if (event.error === 'audio-capture') {
          setStatus('error');
          setErrorMessage('No working microphone was detected on this device.');
          return;
        }

        if (event.error === 'network') {
          setStatus('error');
          setErrorMessage('Speech recognition service failed due to a network error. Please type manually.');
          return;
        }

        setStatus('error');
        setErrorMessage(event.message || 'Voice recognition encountered an error. Manual entry remains available.');
      };

      recognition.onend = () => {
        clearSafetyTimer();
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
        if (manualAbortRef.current) {
          setStatus('idle');
          return;
        }
        if (!hasErrorStatusRef.current) {
          setStatus(hasFinalResultRef.current ? 'success' : 'idle');
        }
        setInterimTranscript('');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      cleanupRecognition(false);
      setStatus('error');
      setErrorMessage('Could not start browser speech recognition. Please enter the ingredient manually.');
    }
  }, [cleanupRecognition, clearSafetyTimer, lang]);

  return {
    isSupported,
    status,
    interimTranscript,
    finalTranscript,
    errorMessage,
    startListening,
    stopListening,
    reset,
  };
}
