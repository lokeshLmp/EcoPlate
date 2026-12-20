import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppDataProvider } from '@/app/providers/AppDataProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppShell } from '@/components/layout/AppShell';
import { AppRoutes } from '@/app/routes/AppRoutes';
import { storageService } from '@/services/storage/ecoPlateDb';
import { parseVoiceIngredientTranscript } from '@/utils/voiceIngredientParser';
import {
  BrowserSpeechRecognition,
  consolidateTranscriptSegments,
  DEFAULT_SPEECH_LANG,
  SpeechRecognitionErrorEventLike,
  SpeechRecognitionEventLike,
} from '@/hooks/useSpeechRecognition';

class MockSpeechRecognition implements BrowserSpeechRecognition {
  static instances: MockSpeechRecognition[] = [];
  continuous = false;
  interimResults = false;
  lang = 'en-US';
  maxAlternatives = 1;
  onstart: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;
  onspeechstart: (() => void) | null = null;
  onspeechend: (() => void) | null = null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null = null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn(() => {
    this.onstart?.();
    this.onaudiostart?.();
  });
  stop = vi.fn(() => {
    this.onend?.();
  });
  abort = vi.fn(() => {
    this.onend?.();
  });

  constructor() {
    MockSpeechRecognition.instances.push(this);
  }

  emitSpeechStart() {
    this.onspeechstart?.();
  }

  emitInterim(text: string) {
    this.onresult?.({
      resultIndex: 0,
      results: {
        length: 1,
        0: {
          isFinal: false,
          length: 1,
          0: { transcript: text },
        },
      },
    });
  }

  emitFinal(text: string) {
    this.onresult?.({
      resultIndex: 0,
      results: {
        length: 1,
        0: {
          isFinal: true,
          length: 1,
          0: { transcript: text },
        },
      },
    });
    this.onend?.();
  }

  emitMultiSegment(segments: Array<{ text: string; isFinal: boolean }>, resultIndex = 0) {
    const results: Record<number, SpeechRecognitionEventLike['results'][number]> & { length: number } = {
      length: segments.length,
    };
    segments.forEach((seg, idx) => {
      results[idx] = {
        isFinal: seg.isFinal,
        length: 1,
        0: { transcript: seg.text },
      };
    });
    this.onresult?.({ resultIndex, results });
  }

  emitError(error: string, message?: string) {
    this.onerror?.({ error, message });
    this.onend?.();
  }
}

function renderPantry(strictMode = false) {
  const tree = (
    <AppDataProvider>
      <ThemeProvider>
        <MemoryRouter initialEntries={['/pantry']}>
          <AppShell>
            <AppRoutes />
          </AppShell>
        </MemoryRouter>
      </ThemeProvider>
    </AppDataProvider>
  );
  return render(strictMode ? <React.StrictMode>{tree}</React.StrictMode> : tree);
}

describe('Voice ingredient parser and SpeechRecognition UI', () => {
  const originalSpeech = (window as unknown as Record<string, unknown>).SpeechRecognition;
  const originalWebkit = (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

  beforeEach(async () => {
    MockSpeechRecognition.instances = [];
    window.localStorage.clear();
    await storageService.resetAll();
  });

  afterEach(() => {
    if (originalSpeech === undefined) {
      delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    } else {
      (window as unknown as Record<string, unknown>).SpeechRecognition = originalSpeech;
    }
    if (originalWebkit === undefined) {
      delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    } else {
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition = originalWebkit;
    }
  });

  it('consolidates multi-segment results and deduplicates repeated phrases', () => {
    const consolidated = consolidateTranscriptSegments({
      length: 3,
      0: { isFinal: true, length: 1, 0: { transcript: 'two kilograms' } },
      1: { isFinal: true, length: 1, 0: { transcript: 'two kilograms' } },
      2: { isFinal: false, length: 1, 0: { transcript: 'of onions' } },
    });
    expect(consolidated).toEqual({
      finalText: 'two kilograms',
      interimText: 'of onions',
    });

    const repeated = consolidateTranscriptSegments({
      length: 1,
      0: { isFinal: true, length: 1, 0: { transcript: 'fresh spinach fresh spinach' } },
    });
    expect(repeated.finalText).toBe('fresh spinach');
  });

  it('parses ordinary phrases, structured quantities/units, and rejects ambiguous units', () => {
    expect(parseVoiceIngredientTranscript('fresh spinach')).toEqual({
      rawTranscript: 'fresh spinach',
      ingredientName: 'Fresh spinach',
    });

    expect(parseVoiceIngredientTranscript('Two kilograms of potatoes')).toEqual({
      rawTranscript: 'Two kilograms of potatoes',
      ingredientName: 'Potatoes',
      detectedQuantity: 2,
      detectedUnit: 'kg',
    });

    expect(parseVoiceIngredientTranscript('Three pieces of onion')).toEqual({
      rawTranscript: 'Three pieces of onion',
      ingredientName: 'Onion',
      detectedQuantity: 3,
      detectedUnit: 'pcs',
    });

    expect(parseVoiceIngredientTranscript('a handful of spinach')).toEqual({
      rawTranscript: 'a handful of spinach',
      ingredientName: 'A handful of spinach',
    });

    expect(parseVoiceIngredientTranscript('0 kilograms of carrots')).toEqual({
      rawTranscript: '0 kilograms of carrots',
      ingredientName: '0 kilograms of carrots',
    });
  });

  it('falls back cleanly when browser SpeechRecognition is unavailable and preserves manual entry', async () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    const user = userEvent.setup();
    renderPantry();

    const addButtons = await screen.findAllByRole('button', { name: /Add Ingredient/i });
    await user.click(addButtons[0]!);

    const dialog = await screen.findByRole('dialog');
    const voiceBtn = within(dialog).getByRole('button', {
      name: /Voice ingredient input unavailable in this browser/i,
    });
    expect(voiceBtn).toBeDisabled();
    expect(within(dialog).getByText(/Voice input is unavailable in this browser/i)).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/Ingredient Name/i), 'Whole milk');
    await user.click(within(dialog).getByRole('button', { name: /Add to Pantry/i }));
    expect(await screen.findByText('Whole milk')).toBeInTheDocument();
  });

  it('uses en-IN by default, tracks full lifecycle, commits interim transcripts on onend, and works under StrictMode', async () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = MockSpeechRecognition;

    const user = userEvent.setup();
    renderPantry(true);

    const addButtons = await screen.findAllByRole('button', { name: /Add Ingredient/i });
    await user.click(addButtons[0]!);

    const dialog = await screen.findByRole('dialog');
    const micBtn = within(dialog).getByRole('button', { name: /Start voice ingredient input/i });
    await user.click(micBtn);

    const instance = MockSpeechRecognition.instances[0]!;
    expect(instance.lang).toBe(DEFAULT_SPEECH_LANG);
    expect(instance.continuous).toBe(false);
    expect(instance.interimResults).toBe(true);
    expect(instance.maxAlternatives).toBe(1);
    expect(instance.start).toHaveBeenCalledTimes(1);

    // Speech start transitions UI to speech-detected state
    act(() => {
      instance.emitSpeechStart();
    });
    expect(within(dialog).getByText(/Speech detected/i)).toBeInTheDocument();

    // Interim-only result followed directly by onend (Chrome/Edge quirk) must still commit!
    act(() => {
      instance.emitInterim('Two kilograms of potatoes');
    });
    expect(within(dialog).getByText(/Hearing: "Two kilograms of potatoes"/i)).toBeInTheDocument();

    act(() => {
      instance.onend?.();
    });

    const nameInput = within(dialog).getByLabelText(/Ingredient Name/i) as HTMLInputElement;
    const qtyInput = within(dialog).getByLabelText(/Quantity/i) as HTMLInputElement;
    const unitSelect = within(dialog).getByLabelText(/Unit/i) as HTMLSelectElement;

    expect(nameInput.value).toBe('Potatoes');
    expect(qtyInput.value).toBe('2');
    expect(unitSelect.value).toBe('kg');

    // Never auto-submits the modal
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Editable before saving
    await user.clear(nameInput);
    await user.type(nameInput, 'Yukon Gold Potatoes');
    await user.click(within(dialog).getByRole('button', { name: /Add to Pantry/i }));

    await waitFor(() => {
      expect(screen.getByText('Yukon Gold Potatoes')).toBeInTheDocument();
    });
  });

  it('keeps multi-segment transcripts intact without dropping earlier finalized words', async () => {
    (window as unknown as Record<string, unknown>).SpeechRecognition = MockSpeechRecognition;

    const user = userEvent.setup();
    renderPantry();

    const addButtons = await screen.findAllByRole('button', { name: /Add Ingredient/i });
    await user.click(addButtons[0]!);
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
    const instance = MockSpeechRecognition.instances[0]!;
    act(() => {
      instance.emitMultiSegment(
        [
          { text: 'fresh green', isFinal: true },
          { text: 'coriander leaves', isFinal: true },
        ],
        1
      );
    });

    const nameInput = within(dialog).getByLabelText(/Ingredient Name/i) as HTMLInputElement;
    expect(nameInput.value).toBe('Fresh green coriander leaves');
  });

  it('never silently overwrites existing entered values when dictating', async () => {
    (window as unknown as Record<string, unknown>).SpeechRecognition = MockSpeechRecognition;

    const user = userEvent.setup();
    renderPantry();

    const addButtons = await screen.findAllByRole('button', { name: /Add Ingredient/i });
    await user.click(addButtons[0]!);
    const dialog = await screen.findByRole('dialog');

    const nameInput = within(dialog).getByLabelText(/Ingredient Name/i) as HTMLInputElement;
    await user.type(nameInput, 'Heirloom Tomatoes');

    await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
    const instance = MockSpeechRecognition.instances[0]!;
    act(() => {
      instance.emitFinal('Three pieces of onion');
    });

    expect(nameInput.value).toBe('Heirloom Tomatoes');
    expect(within(dialog).getByText(/Existing input values were preserved/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Apply Transcript/i })).toBeInTheDocument();
  });

  it('surfaces all recognition errors cleanly, does not fake success on empty speech, stops cleanly, and aborts on unmount', async () => {
    (window as unknown as Record<string, unknown>).SpeechRecognition = MockSpeechRecognition;

    const user = userEvent.setup();
    renderPantry();

    const addButtons = await screen.findAllByRole('button', { name: /Add Ingredient/i });
    await user.click(addButtons[0]!);
    const dialog = await screen.findByRole('dialog');

    const cases: Array<[string, RegExp]> = [
      ['not-allowed', /Microphone access was denied/i],
      ['service-not-allowed', /service is not allowed/i],
      ['audio-capture', /No working microphone/i],
      ['no-speech', /No speech was detected/i],
      ['network', /network error/i],
      ['aborted', /interrupted before finishing/i],
    ];

    for (let i = 0; i < cases.length; i += 1) {
      const [code, pattern] = cases[i]!;
      await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
      act(() => {
        MockSpeechRecognition.instances[i]!.emitError(code);
      });
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(pattern);
    }

    // Empty session ending shows no misleading success confirmation
    await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
    const emptyInstance = MockSpeechRecognition.instances[cases.length]!;
    act(() => {
      emptyInstance.onend?.();
    });
    expect(within(dialog).queryByText(/Transcription captured/i)).not.toBeInTheDocument();

    // Explicit stop button calls recognition.stop()
    await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
    const activeInstance = MockSpeechRecognition.instances[cases.length + 1]!;
    await user.click(within(dialog).getByRole('button', { name: /^Stop$/i }));
    expect(activeInstance.stop).toHaveBeenCalledTimes(1);

    // Closing modal while listening calls recognition.abort()
    await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
    const unmountInstance = MockSpeechRecognition.instances[cases.length + 2]!;
    await user.click(within(dialog).getByRole('button', { name: /^Cancel$/i }));
    await waitFor(() => {
      expect(unmountInstance.abort).toHaveBeenCalled();
    });
  });
});
