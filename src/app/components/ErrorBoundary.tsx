'use client';

import React from "react";

type Props = {
    children: React.ReactNode;
    onError?: (error: unknown, errorInfo: React.ErrorInfo) => void;
    fallback?: React.ReactNode;
};

export class ErrorBoundary extends React.Component<Props, { hasError: boolean; error?: unknown }> {
    constructor(props: Props) {
        super(props);
        this.state = {hasError: false};
    }

    static getDerivedStateFromError(error: unknown) {
        return {hasError: true, error};
    }

    componentDidCatch(error: unknown, errorInfo: React.ErrorInfo): void {
        console.error("[ErrorBoundary]", error, errorInfo);
        this.props.onError?.(error, errorInfo);
        // send to logging endpoint
        fetch("/api/metrics", {
            method: "POST",
            body: JSON.stringify({type: "error", error: String(error)}),
        }).catch(() => {
        });
    }

    render(): React.ReactNode {
        if (this.state.hasError) {
            return this.props.fallback ?? (
                <div className="p-4 text-red-700 bg-red-50 border border-red-200 rounded">
                    <h2 className="font-semibold">Something went wrong.</h2>
                    <p>Please try again or adjust your filters.</p>
                </div>
            );
        }
        return this.props.children;
    }
}
