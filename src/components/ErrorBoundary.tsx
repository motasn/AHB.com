import React from 'react';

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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F9F8F6] text-[#141517] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-black/10 p-8">
            <h2 className="text-xl font-semibold tracking-tight mb-2">
              Unable to complete request
            </h2>
            <p className="text-sm text-[#5A5D64] mb-6 leading-relaxed">
              Something interrupted your session. You can reload the storefront to continue shopping.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#141517] text-white text-sm font-medium hover:bg-[#1C4E4F] transition-colors"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
