import React from 'react';
import { ErrorDisplay } from './ErrorDisplay';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  variant?: 'page' | 'card';
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <ErrorDisplay
          variant={this.props.variant || 'page'}
          error={this.state.error}
          title="Something went wrong"
          message="The application encountered an error. Please refresh the page to continue."
          showRefresh={true}
          onRefresh={() => window.location.reload()}
        />
      );
    }

    return this.props.children;
  }
}