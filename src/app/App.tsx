import React from 'react';
import { HashRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppDataProvider } from '@/app/providers/AppDataProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppShell } from '@/components/layout/AppShell';
import { AppRoutes } from '@/app/routes/AppRoutes';

export const App: React.FC = () => (
  <MotionConfig reducedMotion="user">
    <AppDataProvider>
      <ThemeProvider>
        <HashRouter>
          <AppShell>
            <AppRoutes />
          </AppShell>
        </HashRouter>
      </ThemeProvider>
    </AppDataProvider>
  </MotionConfig>
);

export default App;