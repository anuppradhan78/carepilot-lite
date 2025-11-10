/**
 * VALIDATION FEEDBACK COMPONENTS
 * 
 * This module provides UI components for displaying validation errors and API errors
 * to users in a clear, actionable format.
 * 
 * Components:
 * - ValidationFeedback: Displays API/server validation errors
 * - JsonValidationFeedback: Displays client-side JSON parsing errors
 * 
 * Both components provide:
 * - Clear error messages
 * - Detailed field-level error information
 * - Dismissible UI with close button
 * - Consistent styling and formatting
 */

import React from 'react';

/**
 * Interface for a single field validation error.
 * Provides granular information about what went wrong with a specific field.
 */
export interface ValidationError {
  field: string;      // The field path that failed validation (e.g., "patients[0].Age")
  message: string;    // Human-readable error message
  value?: any;        // The invalid value that was provided (optional)
}

/**
 * Interface for API error responses.
 * Standard format for all error responses from the server.
 */
export interface ApiError {
  error: string;                    // High-level error message
  details?: ValidationError[];      // Detailed field-level errors (optional)
  timestamp: string;                // ISO timestamp of when the error occurred
}

/**
 * Props for the ValidationFeedback component
 */
interface ValidationFeedbackProps {
  error: ApiError | null;    // The error to display (null if no error)
  onDismiss: () => void;     // Callback to dismiss/clear the error
}

/**
 * ValidationFeedback Component
 * 
 * Displays API/server validation errors in a user-friendly format.
 * Shows the main error message, detailed field errors, and timestamp.
 * 
 * Features:
 * - Dismissible with X button
 * - Expandable details section
 * - Color-coded for error severity (red)
 * - Timestamp for debugging
 * 
 * @param error - The API error to display
 * @param onDismiss - Callback to clear the error
 */
export function ValidationFeedback({ error, onDismiss }: ValidationFeedbackProps) {
  // Don't render anything if there's no error
  if (!error) return null;

  return (
    <div style={{
      padding: '16px',
      border: '2px solid #ef4444',
      borderRadius: '8px',
      backgroundColor: '#fef2f2',
      margin: '16px 0',
      position: 'relative'
    }}>
      {/* Dismiss button in top-right corner */}
      <button
        onClick={onDismiss}
        style={{
          position: 'absolute',
          top: '8px',
          right: '8px',
          background: 'none',
          border: 'none',
          fontSize: '18px',
          cursor: 'pointer',
          color: '#dc2626'
        }}
        title="Dismiss error"
        aria-label="Dismiss error"
      >
        ×
      </button>
      
      {/* Main error heading */}
      <h4 style={{ color: '#dc2626', margin: '0 0 12px 0' }}>
        Validation Error
      </h4>
      
      {/* High-level error message */}
      <p style={{ margin: '0 0 12px 0', color: '#7f1d1d' }}>
        {error.error}
      </p>

      {/* Detailed field-level errors (if any) */}
      {error.details && error.details.length > 0 && (
        <div>
          <h5 style={{ color: '#dc2626', margin: '0 0 8px 0', fontSize: '14px' }}>
            Details:
          </h5>
          <ul style={{ margin: '0', paddingLeft: '20px', color: '#7f1d1d' }}>
            {error.details.map((detail, index) => (
              <li key={index} style={{ marginBottom: '4px' }}>
                <strong>{detail.field}:</strong> {detail.message}
                {detail.value && (
                  <span style={{ fontSize: '12px', opacity: 0.8 }}>
                    {' '}({detail.value})
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Timestamp for debugging */}
      <p style={{ 
        margin: '12px 0 0 0', 
        fontSize: '12px', 
        color: '#7f1d1d', 
        opacity: 0.8 
      }}>
        Error occurred at: {new Date(error.timestamp).toLocaleString()}
      </p>
    </div>
  );
}

/**
 * Props for the JsonValidationFeedback component
 */
interface JsonValidationProps {
  jsonError: string | null;    // The JSON parsing error message (null if no error)
  onDismiss: () => void;        // Callback to dismiss/clear the error
}

/**
 * JsonValidationFeedback Component
 * 
 * Displays client-side JSON parsing/validation errors.
 * Used for immediate feedback when users enter invalid JSON in the textarea.
 * 
 * Features:
 * - Dismissible with X button
 * - Color-coded for warning severity (yellow/orange)
 * - Simpler format than ValidationFeedback (no detailed breakdown)
 * 
 * @param jsonError - The JSON error message to display
 * @param onDismiss - Callback to clear the error
 */
export function JsonValidationFeedback({ jsonError, onDismiss }: JsonValidationProps) {
  // Don't render anything if there's no error
  if (!jsonError) return null;

  return (
    <div style={{
      padding: '12px',
      border: '2px solid #f59e0b',
      borderRadius: '6px',
      backgroundColor: '#fffbeb',
      margin: '8px 0',
      position: 'relative'
    }}>
      {/* Dismiss button in top-right corner */}
      <button
        onClick={onDismiss}
        style={{
          position: 'absolute',
          top: '4px',
          right: '8px',
          background: 'none',
          border: 'none',
          fontSize: '16px',
          cursor: 'pointer',
          color: '#d97706'
        }}
        title="Dismiss error"
        aria-label="Dismiss error"
      >
        ×
      </button>
      
      {/* Error heading */}
      <h5 style={{ color: '#d97706', margin: '0 0 8px 0', fontSize: '14px' }}>
        JSON Format Error
      </h5>
      
      {/* Error message */}
      <p style={{ margin: '0', color: '#92400e', fontSize: '13px' }}>
        {jsonError}
      </p>
    </div>
  );
}