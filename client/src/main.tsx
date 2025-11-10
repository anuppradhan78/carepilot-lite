/**
 * CAREPILOT LITE - CLIENT APPLICATION ENTRY POINT
 * 
 * This is the main entry point for the React frontend application.
 * It sets up global error handlers and renders the root App component
 * wrapped in an ErrorBoundary for robust error handling.
 * 
 * Key Features:
 * - Global error handling for unhandled promise rejections
 * - Global error handling for uncaught JavaScript errors
 * - ErrorBoundary wrapper to catch React component errors
 * - React 18 createRoot API for concurrent rendering
 */

import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./ErrorBoundary";

/**
 * Global error handler for unhandled promise rejections.
 * Catches async errors that aren't handled with .catch() or try/catch.
 * 
 * Example: fetch() calls without error handling
 */
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  // Prevent the default browser behavior (which would show a console warning)
  event.preventDefault();
});

/**
 * Global error handler for uncaught JavaScript errors.
 * Catches synchronous errors that aren't caught by try/catch blocks.
 * 
 * Example: undefined variable access, null reference errors
 */
window.addEventListener('error', (event) => {
  console.error('Uncaught error:', event.error);
});

/**
 * Render the React application.
 * 
 * - Uses React 18's createRoot API for concurrent rendering features
 * - Wraps the App in an ErrorBoundary to catch and display React errors gracefully
 * - Mounts to the #root element in index.html
 */
createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
