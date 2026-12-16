import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-xl rounded-2xl border border-spoil/30 bg-white p-8 text-center shadow-sm dark:bg-[#17291F]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-spoil/10 text-spoil">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-serif text-2xl text-forest-dark dark:text-cream">
            Something went wrong
          </h2>
          <p className="mt-2 text-sm text-forest-dark/70 dark:text-cream/70">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream transition hover:bg-forest-mid"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reload EcoPlate
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}