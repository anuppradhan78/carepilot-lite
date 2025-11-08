import React from 'react';

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export interface ApiError {
  error: string;
  details?: ValidationError[];
  timestamp: string;
}

interface ValidationFeedbackProps {
  error: ApiError | null;
  onDismiss: () => void;
}

export function ValidationFeedback({ error, onDismiss }: ValidationFeedbackProps) {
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
      >
        ×
      </button>
      
      <h4 style={{ color: '#dc2626', margin: '0 0 12px 0' }}>
        Validation Error
      </h4>
      
      <p style={{ margin: '0 0 12px 0', color: '#7f1d1d' }}>
        {error.error}
      </p>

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

interface JsonValidationProps {
  jsonError: string | null;
  onDismiss: () => void;
}

export function JsonValidationFeedback({ jsonError, onDismiss }: JsonValidationProps) {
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
      >
        ×
      </button>
      
      <h5 style={{ color: '#d97706', margin: '0 0 8px 0', fontSize: '14px' }}>
        JSON Format Error
      </h5>
      
      <p style={{ margin: '0', color: '#92400e', fontSize: '13px' }}>
        {jsonError}
      </p>
    </div>
  );
}