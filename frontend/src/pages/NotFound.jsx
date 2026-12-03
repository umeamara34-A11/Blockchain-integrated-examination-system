import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center", background: "#fff" }}>
      <div>
        <div style={{ fontSize: 64, fontWeight: 700, color: "#9ca3af" }}>404</div>
        <h1 style={{ fontSize: 22, margin: "8px 0" }}>Page not found</h1>
        <p style={{ color: "#6b7280", margin: "0 0 20px" }}>The page you are looking for does not exist or was moved.</p>
        <Link to="/" className="btn btn-primary" style={{ padding: "8px 16px", textDecoration: "none" }}>Go to home</Link>
      </div>
    </div>
  );
}
