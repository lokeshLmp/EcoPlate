import React, { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';

const LandingPage = lazy(() => import('@/pages/LandingPage'));
const PantryPage = lazy(() => import('@/pages/PantryPage'));
const RecipesPage = lazy(() => import('@/pages/RecipesPage'));
const PlannerPage = lazy(() => import('@/pages/PlannerPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const SeasonalPage = lazy(() => import('@/pages/SeasonalPage'));
const SystemPage = lazy(() => import('@/pages/SystemPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

const RouteLoader: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
    <div className="h-40 animate-pulse rounded-2xl bg-sand/70 dark:bg-white/5" />
  </div>
);

export const AppRoutes: React.FC = () => (
  <Suspense fallback={<RouteLoader />}>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/pantry" element={<PantryPage />} />
      <Route path="/recipes" element={<RecipesPage />} />
      <Route path="/planner" element={<PlannerPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/seasonal" element={<SeasonalPage />} />
      <Route path="/system" element={<SystemPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </Suspense>
);