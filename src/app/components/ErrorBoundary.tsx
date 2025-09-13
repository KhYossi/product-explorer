'use client';

import React, { Component, ReactNode, ErrorInfo } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, RefreshCw, Bug, Home, Copy, Check } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  resetOnPropsChange?: boolean;
  resetKeys?: Array<string | number>;
  level?: 'page' | 'component' | 'section';
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  eventId: string | null;
  retryCount: number;
  isRetrying: boolean;
  copied: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  private resetTimeoutId: number | null = null;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      eventId: null,
      retryCount: 0,
      isRetrying: false,
      copied: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const eventId = this.logErrorToService(error, errorInfo);
    
    this.setState({
      errorInfo,
      eventId,
    });

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  componentDidUpdate(prevProps: Props) {
    const { resetKeys, resetOnPropsChange } = this.props;
    const { hasError } = this.state;
    
    if (hasError && prevProps.resetKeys !== resetKeys) {
      if (resetKeys?.some((resetKey, idx) => resetKey !== prevProps.resetKeys?.[idx])) {
        this.resetErrorBoundary();
      }
    }

    if (hasError && resetOnPropsChange && prevProps.children !== this.props.children) {
      this.resetErrorBoundary();
    }
  }

  resetErrorBoundary = () => {
    if (this.resetTimeoutId) {
      window.clearTimeout(this.resetTimeoutId);
    }
    
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      eventId: null,
      retryCount: this.state.retryCount + 1,
      isRetrying: false,
    });
  };

  retryAfterDelay = (delay: number = 2000) => {
    this.setState({ isRetrying: true });
    this.resetTimeoutId = window.setTimeout(() => {
      this.resetErrorBoundary();
    }, delay);
  };

  copyErrorId = async () => {
    if (this.state.eventId) {
      try {
        await navigator.clipboard.writeText(this.state.eventId);
        this.setState({ copied: true });
        setTimeout(() => this.setState({ copied: false }), 2000);
      } catch {
        console.warn('Failed to copy error ID');
      }
    }
  };

  private logErrorToService = (error: Error, errorInfo: ErrorInfo): string => {
    const eventId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Enhanced error logging
    const errorPayload = {
      eventId,
      message: error.message,
      stack: error.stack,
      name: error.name,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      level: this.props.level || 'component',
      retryCount: this.state.retryCount,
      url: typeof window !== 'undefined' ? window.location.href : 'unknown',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      viewport: typeof window !== 'undefined' ? {
        width: window.innerWidth,
        height: window.innerHeight
      } : null,
      severity: this.getErrorSeverity(error),
    };

    // Log to console for development
    console.error('Error Boundary caught an error:', errorPayload);

    // Send to error tracking service
    this.sendErrorToTrackingService(errorPayload);

    return eventId;
  };

  private sendErrorToTrackingService = async (errorData: Record<string, unknown>) => {
    try {
      const response = await fetch('/api/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(errorData),
      });

      if (!response.ok) {
        // Fallback to metrics endpoint
        await fetch('/api/metrics', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ type: 'error', ...errorData }),
        });
      }
    } catch (err) {
      // Silently fail - don't throw errors in error boundary
      console.warn('Failed to send error to tracking service:', err);
    }
  };

  private getErrorSeverity = (error: Error): 'low' | 'medium' | 'high' | 'critical' => {
    const message = error.message?.toLowerCase() || '';
    const stack = error.stack?.toLowerCase() || '';

    if (message.includes('network') || message.includes('fetch')) {
      return 'medium';
    }
    if (message.includes('chunk') || message.includes('loading')) {
      return 'low';
    }
    if (stack.includes('react') || stack.includes('component')) {
      return 'high';
    }
    return 'critical';
  };

  render() {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { error, errorInfo, eventId, isRetrying, copied } = this.state;
      const severity = error ? this.getErrorSeverity(error) : 'medium';
      const isDevelopment = process.env.NODE_ENV === 'development';
      const level = this.props.level || 'component';

      // Component-level error (simpler UI)
      if (level === 'component' || level === 'section') {
        return (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-destructive">Something went wrong</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {level === 'section' ? 'This section encountered an error.' : 'This component failed to render.'}
                  </p>
                  <div className="flex gap-2 mt-3">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={this.resetErrorBoundary}
                      disabled={isRetrying}
                    >
                      {isRetrying ? <RefreshCw className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                      {isRetrying ? 'Retrying...' : 'Retry'}
                    </Button>
                    {eventId && (
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={this.copyErrorId}
                        className="text-xs"
                      >
                        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copied ? 'Copied!' : eventId.slice(-6)}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      }

      // Page-level error (full UI)
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-background">
          <Card className="w-full max-w-2xl">
            <CardHeader className="text-center">
              <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 rounded-full bg-destructive/10">
                <AlertTriangle className="w-8 h-8 text-destructive" />
              </div>
              <CardTitle className="text-2xl">Something went wrong</CardTitle>
              <CardDescription>
                We encountered an unexpected error. Don&apos;t worry - this has been logged and our team will investigate.
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-6">
              <div className="text-center space-y-4">
                <div className="flex justify-center gap-3">
                  <Button onClick={this.resetErrorBoundary} disabled={isRetrying}>
                    {isRetrying ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    {isRetrying ? 'Retrying...' : 'Try Again'}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => this.retryAfterDelay(2000)}
                    disabled={isRetrying}
                  >
                    <RefreshCw className="w-4 h-4" />
                    Retry in 2s
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => window.location.href = '/'}
                  >
                    <Home className="w-4 h-4" />
                    Go Home
                  </Button>
                </div>

                {eventId && (
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <span>Error ID:</span>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={this.copyErrorId}
                      className="h-auto p-1 font-mono text-xs"
                    >
                      {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
                      {eventId}
                    </Button>
                  </div>
                )}
              </div>

              {isDevelopment && error && (
                <details className="mt-6">
                  <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground flex items-center gap-2">
                    <Bug className="w-4 h-4" />
                    Developer Details (Development Only)
                  </summary>
                  <div className="mt-4 space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-destructive mb-2">Error Message:</h4>
                      <pre className="text-xs bg-muted p-3 rounded overflow-auto">
                        {error.message}
                      </pre>
                    </div>
                    
                    {error.stack && (
                      <div>
                        <h4 className="text-sm font-medium text-destructive mb-2">Stack Trace:</h4>
                        <pre className="text-xs bg-muted p-3 rounded overflow-auto max-h-48">
                          {error.stack}
                        </pre>
                      </div>
                    )}
                    
                    {errorInfo?.componentStack && (
                      <div>
                        <h4 className="text-sm font-medium text-destructive mb-2">Component Stack:</h4>
                        <pre className="text-xs bg-muted p-3 rounded overflow-auto max-h-48">
                          {errorInfo.componentStack}
                        </pre>
                      </div>
                    )}

                    <div className="text-xs text-muted-foreground">
                      Severity: <span className={`font-medium ${
                        severity === 'critical' ? 'text-red-500' :
                        severity === 'high' ? 'text-orange-500' :
                        severity === 'medium' ? 'text-yellow-500' : 'text-green-500'
                      }`}>{severity.toUpperCase()}</span>
                    </div>
                  </div>
                </details>
              )}
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

// Hook version for functional components
export const useErrorHandler = () => {
  const [error, setError] = React.useState<Error | null>(null);

  const resetError = React.useCallback(() => {
    setError(null);
  }, []);

  const captureError = React.useCallback((error: Error | string, errorInfo?: Record<string, unknown>) => {
    const errorObj = typeof error === 'string' ? new Error(error) : error;
    
    // Log the error
    console.error('useErrorHandler caught error:', errorObj, errorInfo);
    
    setError(errorObj);
    
    // Send to error tracking
    fetch('/api/errors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId: `hook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        message: errorObj.message,
        stack: errorObj.stack,
        timestamp: new Date().toISOString(),
        context: errorInfo,
        url: typeof window !== 'undefined' ? window.location.href : 'unknown',
        source: 'useErrorHandler',
      }),
    }).catch(() => {
      // Silently fail
    });
  }, []);

  React.useEffect(() => {
    if (error) {
      throw error; // This will be caught by the nearest error boundary
    }
  }, [error]);

  return { captureError, resetError, error };
};

export default ErrorBoundary;
