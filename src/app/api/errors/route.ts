import { NextRequest, NextResponse } from 'next/server';

interface ErrorLogEntry {
  eventId: string;
  message: string;
  stack?: string;
  name?: string;
  componentStack?: string;
  timestamp: string;
  level?: string;
  retryCount?: number;
  url?: string;
  userAgent?: string;
  viewport?: { width: number; height: number } | null;
  severity: 'low' | 'medium' | 'high' | 'critical';
  source?: string;
  context?: Record<string, unknown>;
}

// In-memory error store for demonstration (use a proper database in production)
const errorLogs: ErrorLogEntry[] = [];
const MAX_LOGS = 1000;

export async function POST(request: NextRequest) {
  try {
    const errorData: ErrorLogEntry = await request.json();

    // Validate required fields
    if (!errorData.eventId || !errorData.message || !errorData.timestamp) {
      return NextResponse.json(
        { error: 'Missing required fields: eventId, message, timestamp' },
        { status: 400 }
      );
    }

    // Add server-side metadata
    const enrichedError: ErrorLogEntry = {
      ...errorData,
      severity: errorData.severity || 'medium',
      server: {
        timestamp: new Date().toISOString(),
        ip: request.ip || 'unknown',
        headers: {
          'user-agent': request.headers.get('user-agent') || 'unknown',
          'referer': request.headers.get('referer') || 'unknown',
        },
      },
    } as ErrorLogEntry & { server: Record<string, unknown> };

    // Store error (in production, this would go to a database or logging service)
    errorLogs.unshift(enrichedError);
    
    // Keep only the most recent errors
    if (errorLogs.length > MAX_LOGS) {
      errorLogs.splice(MAX_LOGS);
    }

    // Log to server console for development
    console.error('[ERROR API]', {
      eventId: enrichedError.eventId,
      message: enrichedError.message,
      severity: enrichedError.severity,
      url: enrichedError.url,
      timestamp: enrichedError.timestamp,
    });

    // In production, you would also:
    // 1. Send to external error tracking service (Sentry, LogRocket, etc.)
    // 2. Alert based on severity
    // 3. Store in persistent database
    // 4. Aggregate metrics

    await Promise.all([
      // Simulate external error tracking
      logToExternalService(enrichedError),
      
      // Check if alert is needed
      checkErrorThresholds(),
    ]);

    return NextResponse.json(
      { 
        success: true, 
        eventId: errorData.eventId,
        received: new Date().toISOString()
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Error logging service failed:', error);
    
    // Don't fail the original request if logging fails
    return NextResponse.json(
      { 
        error: 'Logging service unavailable',
        fallback: true 
      },
      { status: 503 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const severity = url.searchParams.get('severity') as ErrorLogEntry['severity'];
    const eventId = url.searchParams.get('eventId');

    let filteredLogs = errorLogs;

    // Filter by event ID
    if (eventId) {
      filteredLogs = errorLogs.filter(log => log.eventId === eventId);
    }

    // Filter by severity
    if (severity) {
      filteredLogs = filteredLogs.filter(log => log.severity === severity);
    }

    // Limit results
    const results = filteredLogs.slice(0, limit);

    return NextResponse.json({
      errors: results,
      total: filteredLogs.length,
      stats: getErrorStats(),
    });

  } catch (error) {
    console.error('Error retrieving logs:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve error logs' },
      { status: 500 }
    );
  }
}

async function logToExternalService(errorData: ErrorLogEntry) {
  try {
    // Example: Send to Sentry, LogRocket, or other error tracking service
    // await fetch('https://api.sentry.io/...', {
    //   method: 'POST',
    //   headers: { 'Authorization': 'Bearer token' },
    //   body: JSON.stringify(errorData)
    // });
    
    // For now, just simulate the call
    if (process.env.NODE_ENV === 'development') {
      console.log('[EXTERNAL ERROR TRACKING] Would send:', {
        eventId: errorData.eventId,
        severity: errorData.severity,
        message: errorData.message,
      });
    }
  } catch (error) {
    console.warn('External error service unavailable:', error);
  }
}

async function checkErrorThresholds() {
  try {
    const recentErrors = errorLogs.filter(
      log => new Date(log.timestamp).getTime() > Date.now() - 5 * 60 * 1000 // Last 5 minutes
    );

    const criticalErrors = recentErrors.filter(log => log.severity === 'critical');
    const highErrors = recentErrors.filter(log => log.severity === 'high');

    // Alert thresholds
    if (criticalErrors.length >= 3) {
      await sendAlert('CRITICAL', `${criticalErrors.length} critical errors in 5 minutes`);
    } else if (highErrors.length >= 10) {
      await sendAlert('HIGH', `${highErrors.length} high-severity errors in 5 minutes`);
    } else if (recentErrors.length >= 50) {
      await sendAlert('MEDIUM', `${recentErrors.length} total errors in 5 minutes`);
    }
  } catch (error) {
    console.warn('Error threshold check failed:', error);
  }
}

async function sendAlert(severity: string, message: string) {
  try {
    console.warn(`[ERROR ALERT ${severity}] ${message}`);
    
    // In production, send to Slack, email, PagerDuty, etc.
    // await fetch('https://hooks.slack.com/...', {
    //   method: 'POST',
    //   body: JSON.stringify({ text: `🚨 ${severity}: ${message}` })
    // });
  } catch (error) {
    console.error('Alert sending failed:', error);
  }
}

function getErrorStats() {
  const last24Hours = errorLogs.filter(
    log => new Date(log.timestamp).getTime() > Date.now() - 24 * 60 * 60 * 1000
  );

  const severityCounts = last24Hours.reduce((acc, log) => {
    acc[log.severity] = (acc[log.severity] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const uniqueErrors = new Set(last24Hours.map(log => log.message)).size;
  const affectedUrls = new Set(last24Hours.map(log => log.url)).size;

  return {
    last24Hours: last24Hours.length,
    severityCounts,
    uniqueErrors,
    affectedUrls,
    averagePerHour: Math.round(last24Hours.length / 24),
  };
}