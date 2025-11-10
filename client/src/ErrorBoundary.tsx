/**
 * ERROR BOUNDARY COMPONENT
 * 
 * React Error Boundary component that catches JavaScript errors anywhere in the
 * child component tree, logs those errors, and displays a fallback UI instead
 * of crashing the entire application.
 * 
 * Error Boundaries catch errors during:
 * - Rendering
 * - Lifecycle methods
 * - Constructors of the whole tree below them
 * 
 * Error Boundaries do NOT catch errors for:
 * - Event handlers (use try/catch instead)
 * - Asynchronous code (e.g., setTimeout, fetch)
 * - Server-side rendering
 * - Errors thrown in the error boundary itself
 * 
 * Usage:
 * <ErrorBoundary>
 *   <YourComponent />
 * </ErrorBoundary>
 * 
 * Or with custom fallback:
 * <ErrorBoundary fallback={<CustomErrorUI />}>
 *   <YourComponent />
 * </ErrorBoundary>
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';

/**
 * Props interface for ErrorBoundary component
 */
interface Props {
  children: ReactNode;      // Child components to wrap and protect
  fallback?: ReactNode;     // Optional custom fallback UI to display on error
}

/**
 * State interface for ErrorBoundary component
 */
interface State {
  hasError: boolean;        // Whether an error has been caught
  error?: Error;            // The error object (if any)
  errorInfo?: ErrorInfo;    // React error info with component stack (if any)
}

/**
 * ErrorBoundary class component.
 * Must be a class component because error boundaries use lifecycle methods
 * that are not available in functional components.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    // Initialize with no error state
    this.state = { hasError: false };
  }

  /**
   * Static lifecycle method called when an error is thrown in a child component.
   * Updates state to trigger a re-render with the fallback UI.
   * 
   * @param error - The error that was thrown
   * @returns New state object with error information
   */
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  /**
   * Lifecycle method called after an error has been thrown by a child component.
   * Used for logging error information.
   * 
   * @param error - The error that was thrown
   * @param errorInfo - React error info with component stack trace
   */
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  /**
   * Render method that displays either the children or the error UI.
   * 
   * If an error has been caught:
   * - Display custom fallback UI if provided
   * - Otherwise display default error UI with error details and retry button
   * 
   * If no error:
   * - Render children normally
   */
  render() {
    if (this.state.hasError) {
      // If a custom fallback UI was provided, use it
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Otherwise, display default error UI
      return (
        <div style={{ 
          padding: '20px', 
          border: '2px solid #ef4444', 
          borderRadius: '8px', 
          backgroundColor: '#fef2f2',
          margin: '16px 0'
        }}>
          <h3 style={{ color: '#dc2626', margin: '0 0 12px 0' }}>
            Something went wrong
          </h3>
          <p style={{ margin: '0 0 12px 0', color: '#7f1d1d' }}>
            An unexpected error occurred. Please try refreshing the page.
          </p>
          
          {/* Collapsible technical details for debugging */}
          <details style={{ marginTop: '12px' }}>
            <summary style={{ cursor: 'pointer', color: '#dc2626' }}>
              Technical Details
            </summary>
            <pre style={{ 
              marginTop: '8px', 
              padding: '8px', 
              backgroundColor: '#ffffff', 
              border: '1px solid #fca5a5',
              borderRadius: '4px',
              fontSize: '12px',
              overflow: 'auto'
            }}>
              {this.state.error?.toString()}
              {this.state.errorInfo?.componentStack}
            </pre>
          </details>
          
          {/* Retry button to reset error state and try rendering again */}
          <button 
            onClick={() => this.setState({ hasError: false, error: undefined, errorInfo: undefined })}
            style={{
              marginTop: '12px',
              padding: '8px 16px',
              backgroundColor: '#dc2626',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Try Again
          </button>
        </div>
      );
    }

    // No error, render children normally
    return this.props.children;
  }
}