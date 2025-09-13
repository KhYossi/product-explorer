'use client';

import React from 'react';
import { ErrorBoundary } from './ErrorBoundary';

export default function ClientErrorBoundary({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary 
      level="page"
      onError={(error, errorInfo) => {
        // Additional logging for page-level errors
        console.error('[Page Error]', error, errorInfo);
        
        // Could also send to analytics/monitoring service here
      }}
    >
      {children}
    </ErrorBoundary>
  );
}