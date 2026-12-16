import { useContext } from 'react';
import { AppDataContext, AppDataContextValue } from '@/app/providers/appDataContext';

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}