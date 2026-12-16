import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppDataProvider } from '@/app/providers/AppDataProvider';
import { AppShell } from '@/components/layout/AppShell';
import { AppRoutes } from '@/app/routes/AppRoutes';
import { storageService } from '@/services/storage/ecoPlateDb';

function renderAtRoute(route: string) {
  return render(
    <ThemeProvider>
      <AppDataProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppShell>
            <AppRoutes />
          </AppShell>
        </MemoryRouter>
      </AppDataProvider>
    </ThemeProvider>
  );
}

describe('EcoPlate routing and interactive flows', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await storageService.resetAll();
  });

  it('renders LandingPage with EcoPlate branding and navigation', async () => {
    renderAtRoute('/');
    expect(
      await screen.findByRole('heading', {
        name: /Turn what is in your kitchen into meals before it goes to waste/i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText('EcoPlate').length).toBeGreaterThan(0);
  });

  it('renders NotFoundPage for unknown routes', async () => {
    renderAtRoute('/does-not-exist');
    expect(await screen.findByRole('heading', { name: /Page not found/i })).toBeInTheDocument();
  });

  it('allows adding a valid ingredient on PantryPage and validates negative quantity', async () => {
    const user = userEvent.setup();
    renderAtRoute('/pantry');

    const addButtons = await screen.findAllByRole('button', { name: /Add Ingredient/i });
    await user.click(addButtons[0]!);

    const nameInput = await screen.findByLabelText(/Ingredient Name/i);
    const qtyInput = screen.getByLabelText(/Quantity/i);

    await user.type(nameInput, 'Organic Kale');
    await user.clear(qtyInput);
    await user.type(qtyInput, '-2');

    await user.click(screen.getByRole('button', { name: /Add to Pantry/i }));
    expect(await screen.findByText(/Quantity must be greater than zero/i)).toBeInTheDocument();

    await user.clear(qtyInput);
    await user.type(qtyInput, '300');
    await user.click(screen.getByRole('button', { name: /Add to Pantry/i }));

    await waitFor(() => {
      expect(screen.getByText('Organic Kale')).toBeInTheDocument();
    });
  });

  it('searches recipes and opens recipe detail modal on RecipesPage', async () => {
    const user = userEvent.setup();
    renderAtRoute('/recipes');

    const searchInput = await screen.findByLabelText(/Search recipes or ingredients/i);
    await user.type(searchInput, 'Shakshuka');

    const viewButtons = await screen.findAllByRole('button', {
      name: /View Recipe & Substitutes/i,
    });
    expect(viewButtons.length).toBe(1);
    await user.click(viewButtons[0]!);

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('loads seasonal food guide with regional disclosure', async () => {
    renderAtRoute('/seasonal');
    expect(
      await screen.findByRole('heading', { name: /Seasonal Produce & Storage Tips/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Temperate Northern Hemisphere/i).length).toBeGreaterThan(0);
  });
});