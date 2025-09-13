import {NextRequest, NextResponse} from 'next/server';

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

// In-memory error store for demo purposes
const errorLogs: ErrorLogEntry[] = [];
const MAX_LOGS = 1000;

export async function POST(request: NextRequest) {
    try {
        const errorData: ErrorLogEntry = await request.json();

        // Validate required fields
        if (!errorData.eventId || !errorData.message || !errorData.timestamp) {
            return NextResponse.json(
                {error: 'Missing required fields: eventId, message, timestamp'},
                {status: 400}
            );
        }

        // Add server-side metadata
        const enrichedError: ErrorLogEntry = {
            ...errorData,
            severity: errorData.severity || 'medium',
            server: {
                timestamp: new Date().toISOString(),
                ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
                headers: {
                    'user-agent': request.headers.get('user-agent') || 'unknown',
                    'referer': request.headers.get('referer') || 'unknown',
                },
            },
        } as ErrorLogEntry & { server: Record<string, unknown> };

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

        // In production, we would also:
        // 1. Send to external error tracking service
        // 2. Alert based on severity
        // 3. Store in persistent database
        // 4. Aggregate metrics

        await logToExternalService(enrichedError);

        return NextResponse.json(
            {
                success: true,
                eventId: errorData.eventId,
                received: new Date().toISOString()
            },
            {status: 201}
        );

    } catch (error) {
        console.error('Error logging service failed:', error);

        // Don't fail the original request if logging fails
        return NextResponse.json(
            {
                error: 'Logging service unavailable',
                fallback: true
            },
            {status: 503}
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
            {error: 'Failed to retrieve error logs'},
            {status: 500}
        );
    }
}

async function logToExternalService(errorData: ErrorLogEntry) {
    try {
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