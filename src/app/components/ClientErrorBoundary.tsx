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
        
        // Could send to analytics/monitoring service here
        if (typeof window !== 'undefined') {
          (window as typeof window & { gtag?: (...args: unknown[]) => void }).gtag?.('event', 'exception', {
            description: error.message,
            fatal: true,
          });
        }
      }}
    >
      {children}
    </ErrorBoundary>
  );
}