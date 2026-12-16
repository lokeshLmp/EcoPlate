import React from 'react';
import { HashRouter } from 'react-router-dom';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppDataProvider } from '@/app/providers/AppDataProvider';
import { AppShell } from '@/components/layout/AppShell';
import { AppRoutes } from '@/app/routes/AppRoutes';

export const App: React.FC = () => (
  <ThemeProvider>
    <AppDataProvider>
      <HashRouter>
        <AppShell>
          <AppRoutes />
        </AppShell>
      </HashRouter>
    </AppDataProvider>
  </ThemeProvider>
);

export default App;