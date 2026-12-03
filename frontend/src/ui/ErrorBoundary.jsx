import { Component } from "react";

// Catches render errors anywhere below it and shows a recovery screen instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error("UI error:", error, info?.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center", background: "#fff", color: "#111827", fontFamily: "system-ui, sans-serif" }}>
        <div style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: 22, margin: "0 0 8px" }}>Something went wrong</h1>
          <p style={{ color: "#6b7280", margin: "0 0 20px" }}>An unexpected error occurred. Your data is safe. Reload the page to continue.</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()} style={{ padding: "8px 16px", cursor: "pointer" }}>Reload page</button>
        </div>
      </div>
    );
  }
}
