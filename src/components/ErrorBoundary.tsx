import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('The Farming Foundation ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F9F8F6] px-6 py-12 text-center">
          <div className="max-w-md rounded-3xl border border-[#ECEAE4] bg-white p-8 shadow-sm">
            <h1 className="font-serif text-2xl font-bold text-[#1A1A1A]">
              Something interrupted your reading
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#6B6B6B]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-[#1A1A1A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#333333]"
            >
              Reload The Farming Foundation
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
