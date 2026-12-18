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
  onspeechend: (() => void) | null = null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null = null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn(() => {
    this.onstart?.();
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

  emitError(error: string, message?: string) {
    this.onerror?.({ error, message });
    this.onend?.();
  }
}

function renderPantry() {
  return render(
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

    // Ambiguous phrases stay intact without guessing unsupported units
    expect(parseVoiceIngredientTranscript('a handful of spinach')).toEqual({
      rawTranscript: 'a handful of spinach',
      ingredientName: 'A handful of spinach',
    });

    // Non-positive quantities are never extracted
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

  it('supports webkitSpeechRecognition fallback, interim/final transcript insertion, manual edit, and no auto-submit', async () => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = MockSpeechRecognition;

    const user = userEvent.setup();
    renderPantry();

    const addButtons = await screen.findAllByRole('button', { name: /Add Ingredient/i });
    await user.click(addButtons[0]!);

    const dialog = await screen.findByRole('dialog');
    const micBtn = within(dialog).getByRole('button', { name: /Start voice ingredient input/i });
    await user.click(micBtn);

    const instance = MockSpeechRecognition.instances[0]!;
    expect(instance).toBeDefined();
    expect(instance.start).toHaveBeenCalledTimes(1);

    act(() => {
      instance.emitInterim('two kilo');
    });
    expect(within(dialog).getByText(/Hearing: "two kilo"/i)).toBeInTheDocument();

    act(() => {
      instance.emitFinal('Two kilograms of potatoes');
    });

    const nameInput = within(dialog).getByLabelText(/Ingredient Name/i) as HTMLInputElement;
    const qtyInput = within(dialog).getByLabelText(/Quantity/i) as HTMLInputElement;
    const unitSelect = within(dialog).getByLabelText(/Unit/i) as HTMLSelectElement;

    expect(nameInput.value).toBe('Potatoes');
    expect(qtyInput.value).toBe('2');
    expect(unitSelect.value).toBe('kg');

    // Never auto-submits the modal
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // User can manually refine recognized text before submitting
    await user.clear(nameInput);
    await user.type(nameInput, 'Yukon Gold Potatoes');
    await user.click(within(dialog).getByRole('button', { name: /Add to Pantry/i }));

    await waitFor(() => {
      expect(screen.getByText('Yukon Gold Potatoes')).toBeInTheDocument();
    });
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

  it('handles permission denial, recognition errors, stop button, and unmount cleanup safely', async () => {
    (window as unknown as Record<string, unknown>).SpeechRecognition = MockSpeechRecognition;

    const user = userEvent.setup();
    renderPantry();

    const addButtons = await screen.findAllByRole('button', { name: /Add Ingredient/i });
    await user.click(addButtons[0]!);
    const dialog = await screen.findByRole('dialog');

    // Permission denied recovers cleanly
    await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
    act(() => {
      MockSpeechRecognition.instances[0]!.emitError('not-allowed');
    });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/Microphone access was denied/i);

    // Recognition error recovers cleanly
    await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
    act(() => {
      MockSpeechRecognition.instances[1]!.emitError('network');
    });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/network error/i);

    // Explicit stop listening calls recognition.stop()
    await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
    const activeInstance = MockSpeechRecognition.instances[2]!;
    await user.click(within(dialog).getByRole('button', { name: /^Stop$/i }));
    expect(activeInstance.stop).toHaveBeenCalledTimes(1);

    // Closing modal while listening triggers recognition.abort() cleanup
    await user.click(within(dialog).getByRole('button', { name: /Start voice ingredient input/i }));
    const listeningInstance = MockSpeechRecognition.instances[3]!;
    await user.click(within(dialog).getByRole('button', { name: /^Cancel$/i }));
    await waitFor(() => {
      expect(listeningInstance.abort).toHaveBeenCalled();
    });
  });
});
