import React from 'react';
import { HashRouter } from 'react-router-dom';
import { AppDataProvider } from '@/app/providers/AppDataProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppShell } from '@/components/layout/AppShell';
import { AppRoutes } from '@/app/routes/AppRoutes';

export const App: React.FC = () => (
  <AppDataProvider>
    <ThemeProvider>
      <HashRouter>
        <AppShell>
          <AppRoutes />
        </AppShell>
      </HashRouter>
    </ThemeProvider>
  </AppDataProvider>
);

export default App;