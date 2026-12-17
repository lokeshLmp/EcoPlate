import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppDataProvider } from '@/app/providers/AppDataProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppShell } from '@/components/layout/AppShell';
import { AppRoutes } from '@/app/routes/AppRoutes';
import { storageService } from '@/services/storage/ecoPlateDb';
import {
  addDaysToDateString,
  formatWeekRangeLabel,
  getWeekStartDate,
  toLocalDateString,
} from '@/utils/date';
import { PantryItem } from '@/types';

function renderPlanner() {
  return render(
    <AppDataProvider>
      <ThemeProvider>
        <MemoryRouter initialEntries={['/planner']}>
          <AppShell>
            <AppRoutes />
          </AppShell>
        </MemoryRouter>
      </ThemeProvider>
    </AppDataProvider>
  );
}

describe('Redesigned Weekly Meal Planner', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await storageService.resetAll();
  });

  it('formats month and year week boundary ranges accurately', () => {
    expect(formatWeekRangeLabel('2026-12-14')).toBe('Dec 14 – 20, 2026');
    expect(formatWeekRangeLabel('2026-11-30')).toBe('Nov 30 – Dec 6, 2026');
    expect(formatWeekRangeLabel('2026-12-28')).toBe('Dec 28, 2026 – Jan 3, 2027');
  });

  it('supports week navigation, Today reset, and keyboard day selection', async () => {
    const user = userEvent.setup();
    renderPlanner();

    const currentRange = formatWeekRangeLabel(getWeekStartDate());
    expect(await screen.findByRole('heading', { name: currentRange })).toBeInTheDocument();

    // Navigate next week then back via Today button
    await user.click(screen.getByRole('button', { name: /Next week/i }));
    const nextRange = formatWeekRangeLabel(addDaysToDateString(getWeekStartDate(), 7));
    expect(await screen.findByRole('heading', { name: nextRange })).toBeInTheDocument();
    expect(screen.getByText(/Next Week/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Today$/i }));
    expect(await screen.findByRole('heading', { name: currentRange })).toBeInTheDocument();

    // Select Monday tab and navigate with ArrowRight keyboard control
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(7);
    await user.click(tabs[0]!);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabs[0]!, { key: 'ArrowRight' });
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');

    // Dedicated Breakfast, Lunch, and Dinner sections with empty states
    expect(screen.getByRole('region', { name: /Breakfast schedule/i })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /Lunch schedule/i })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /Dinner schedule/i })).toBeInTheDocument();
    expect(screen.getByText(/No breakfast scheduled yet/i)).toBeInTheDocument();
  });

  it('supports meal creation with pantry priority, serving updates, recipe modal inspection, editing, removal, and shopping integration', async () => {
    const user = userEvent.setup();
    const today = toLocalDateString();
    const seededPantry: PantryItem[] = [
      {
        id: 'p_oats',
        name: 'Rolled Oats',
        quantity: 500,
        unit: 'g',
        category: 'Grains',
        purchaseDate: today,
        expiryDate: addDaysToDateString(today, 30),
        createdAt: '2026-12-16T00:00:00Z',
        updatedAt: '2026-12-16T00:00:00Z',
      },
      {
        id: 'p_milk',
        name: 'Milk',
        quantity: 1000,
        unit: 'ml',
        category: 'Dairy',
        purchaseDate: today,
        expiryDate: addDaysToDateString(today, 2),
        createdAt: '2026-12-16T00:00:00Z',
        updatedAt: '2026-12-16T00:00:00Z',
      },
    ];
    await storageService.savePantry(seededPantry);

    renderPlanner();

    // Open Add Breakfast modal on Monday
    const tabs = await screen.findAllByRole('tab');
    await user.click(tabs[0]!);
    const addBreakfastBtn = screen.getByRole('button', { name: /Add Breakfast for Mon/i });
    await user.click(addBreakfastBtn);

    const dialog = await screen.findByRole('dialog');
    // Search curated recipe and verify pantry match badge
    const searchBox = within(dialog).getByLabelText(/Search recipes/i);
    await user.type(searchBox, 'Rolled Oats');
    const oatsRadio = await within(dialog).findByRole('radio', { name: /Warm Milk & Berry Rolled Oats/i });
    await user.click(oatsRadio);

    await user.click(within(dialog).getByRole('button', { name: /Increase planned servings/i }));
    await user.click(within(dialog).getByRole('button', { name: /Add Meal/i }));

    // Appears in Breakfast schedule & Weekly Overview updates
    const breakfastRegion = await screen.findByRole('region', { name: /Breakfast schedule/i });
    expect(within(breakfastRegion).getByText('Warm Milk & Berry Rolled Oats')).toBeInTheDocument();

    // Inline serving adjustment updates persisted count
    const incBtn = within(breakfastRegion).getByRole('button', {
      name: /Increase servings for Warm Milk & Berry Rolled Oats/i,
    });
    await user.click(incBtn);
    await waitFor(async () => {
      const stored = await storageService.loadAll();
      expect(stored.mealPlans).toHaveLength(1);
      expect(stored.mealPlans[0]?.servings).toBe(4);
    });

    // View Recipe modal opens cleanly
    await user.click(within(breakfastRegion).getByRole('button', { name: /View Recipe/i }));
    const recipeDialog = await screen.findByRole('dialog');
    expect(within(recipeDialog).getByRole('heading', { name: 'Warm Milk & Berry Rolled Oats' })).toBeInTheDocument();
    await user.click(within(recipeDialog).getByRole('button', { name: /Close dialog/i }));

    // Edit planned meal into custom title
    await user.click(
      within(breakfastRegion).getByRole('button', { name: /Edit Warm Milk & Berry Rolled Oats/i })
    );
    const editDialog = await screen.findByRole('dialog');
    await user.click(within(editDialog).getByRole('button', { name: /Custom Meal/i }));
    const customInput = within(editDialog).getByLabelText(/Custom Meal Name/i);
    await user.clear(customInput);
    await user.type(customInput, 'Warm Oatmeal Bowl');
    await user.click(within(editDialog).getByRole('button', { name: /Save Meal/i }));
    expect(await within(breakfastRegion).findByText('Warm Oatmeal Bowl')).toBeInTheDocument();

    // Switch back to curated recipe for pantry-aware shopping generation test
    await user.click(
      within(breakfastRegion).getByRole('button', { name: /Edit Warm Oatmeal Bowl/i })
    );
    const editDialog2 = await screen.findByRole('dialog');
    await user.click(within(editDialog2).getByRole('button', { name: /Choose Curated Recipe/i }));
    const oatsRadio2 = await within(editDialog2).findByRole('radio', { name: /Warm Milk & Berry Rolled Oats/i });
    await user.click(oatsRadio2);
    await user.click(within(editDialog2).getByRole('button', { name: /Save Meal/i }));

    // Weekly summary reflects 1 planned meal & Generate Shopping skips pantry oats/milk
    expect(await screen.findByText(/1 Meal Planned/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Generate Shopping List/i }));
    expect(await screen.findByText(/skipped 2 already covered by pantry/i)).toBeInTheDocument();
    expect(await screen.findByText('Berries')).toBeInTheDocument();

    // Return to Weekly Planner and remove meal
    await user.click(screen.getByRole('button', { name: /Weekly Planner \(/i }));
    const updatedBreakfast = await screen.findByRole('region', { name: /Breakfast schedule/i });
    await user.click(
      within(updatedBreakfast).getByRole('button', { name: /Remove Warm Milk & Berry Rolled Oats from Breakfast/i })
    );
    await waitFor(async () => {
      const stored = await storageService.loadAll();
      expect(stored.mealPlans).toHaveLength(0);
    });
  });
});
