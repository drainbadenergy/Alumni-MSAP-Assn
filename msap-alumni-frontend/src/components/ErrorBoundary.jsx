import React from 'react';

/**
 * Global Error Boundary Component
 *
 * Prevents React from unmounting the entire component tree and displaying
 * a blank white screen if an unhandled rendering error occurs.
 * Displays a dignified, user-friendly fallback with recovery options.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log error cleanly for debugging without crashing the user's browser
    console.error('ErrorBoundary caught an unhandled rendering error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-parchment flex items-center justify-center p-6 text-stone font-sans">
          <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-main p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-lavender/10 flex items-center justify-center text-3xl">
              🏛️
            </div>
            <h1 className="font-display text-2xl font-bold text-ink mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-stone/80 mb-6 leading-relaxed">
              We encountered an unexpected issue while displaying this page. Your data is safe. Please refresh the page to continue.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={this.handleReload}
                className="px-5 py-2.5 bg-lavender hover:bg-lavender-dark text-white rounded-md font-semibold text-sm shadow transition-colors cursor-pointer"
              >
                ↻ Reload Page
              </button>
              <button
                onClick={this.handleGoHome}
                className="px-5 py-2.5 bg-card hover:bg-stone/10 text-ink border border-main rounded-md font-semibold text-sm transition-colors cursor-pointer"
              >
                Go to Homepage
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
