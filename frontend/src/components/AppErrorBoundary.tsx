"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Surfaces boot crashes instead of a silent white screen. */
export default class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App crash:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: "100vh",
            padding: 24,
            background: "#111",
            color: "#fff",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <h1 style={{ fontSize: 18, marginBottom: 8 }}>Something went wrong</h1>
          <pre style={{ whiteSpace: "pre-wrap", color: "#f88", fontSize: 13 }}>
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={() => window.location.assign("/")}
            style={{
              marginTop: 16,
              padding: "8px 14px",
              background: "#2d8cff",
              color: "#fff",
              border: 0,
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
            Go home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
