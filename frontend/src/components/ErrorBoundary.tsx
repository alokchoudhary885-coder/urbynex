"use client";

import React from "react";

/**
 * ErrorBoundary.tsx
 * Global React error boundary — catches client-side render exceptions and
 * renders a command-center styled fallback instead of a blank screen.
 */

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackMessage?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[Urbynex ErrorBoundary]", error, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex flex-col items-center justify-center w-full h-full gap-4"
          style={{ background: "#06111C", minHeight: "200px" }}
        >
          <div
            className="flex flex-col items-center gap-3 p-6 rounded-lg max-w-md text-center"
            style={{
              background: "rgba(239,83,80,0.08)",
              border: "1px solid rgba(239,83,80,0.3)",
            }}
          >
            <span className="text-2xl">⚠️</span>
            <h3 className="text-sm font-bold" style={{ color: "#EF5350" }}>
              Component Runtime Error
            </h3>
            <p className="text-xs" style={{ color: "#8DA5B5" }}>
              {this.props.fallbackMessage ??
                "A panel failed to render. Ensure the FastAPI backend is running at http://localhost:8000."}
            </p>
            {this.state.error && (
              <code
                className="text-[9px] px-2 py-1 rounded w-full text-left overflow-auto max-h-20"
                style={{
                  background: "rgba(0,0,0,0.4)",
                  color: "#F5A623",
                  fontFamily: "monospace",
                }}
              >
                {this.state.error.message}
              </code>
            )}
            <button
              onClick={this.handleRetry}
              className="px-4 py-1.5 rounded text-xs font-bold"
              style={{
                background: "rgba(0,184,217,0.15)",
                border: "1px solid rgba(0,184,217,0.4)",
                color: "#00B8D9",
              }}
            >
              ↺ Retry
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
