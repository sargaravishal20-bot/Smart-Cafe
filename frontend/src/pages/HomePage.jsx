import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { fetchTables } from "../api/api";

const DEMO_STEPS = [
  { label: "Order Placed", active: false, done: true },
  { label: "Preparing", active: true, done: false },
  { label: "Ready", active: false, done: false },
];

export default function HomePage() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedTable, setCopiedTable] = useState("");

  useEffect(() => {
    fetchTables()
      .then((res) => setTables(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function handleCopyLink(tableNumber, url) {
    navigator.clipboard.writeText(url);
    setCopiedTable(tableNumber);
    setTimeout(() => setCopiedTable(""), 1800);
  }

  return (
    <div className="container">
      {/* Split Hero Section */}
      <section className="hero-section animate-in">
        <div>
          <span className="hero-tag">
            <span className="live-dot" /> Smart QR Ordering & Live Kitchen
          </span>
          <h1 className="hero-title">Scan at Your Table. Track Live From Our Kitchen.</h1>
          <p className="hero-subtitle">
            Customers browse the digital menu, customize drinks with add-ons, and place orders
            without signing up—while kitchen staff manage tickets in real time.
          </p>

          <div className="row-gap">
            <Link to="/menu?table=T1" className="btn btn-primary">
              Try Customer Menu (Table T1)
            </Link>
            <Link to="/staff" className="btn btn-outline-light">
              Open Staff Kitchen Board
            </Link>
          </div>

          <div className="hero-stats">
            <div className="hero-stat">
              <strong>{tables.length || 6} QR Tables</strong>
              <span>Instant table detection</span>
            </div>
            <div className="hero-stat">
              <strong>Real-Time SSE</strong>
              <span>Zero-refresh kitchen updates</span>
            </div>
            <div className="hero-stat">
              <strong>Server Verified</strong>
              <span>Safe pricing & idempotency</span>
            </div>
          </div>
        </div>

        {/* Floating Live Order Ticket Preview */}
        <div className="hero-preview-card">
          <div className="row-between" style={{ marginBottom: 10 }}>
            <div>
              <strong style={{ fontSize: 14 }}>ORD-4821 • Table T1</strong>
              <div className="muted">Live Order Preview</div>
            </div>
            <span className="badge status-PREPARING">PREPARING</span>
          </div>

          <div className="preview-item-row">
            <span>
              <strong>1x</strong> Cold Coffee (Extra Chocolate, Ice Cream)
            </span>
            <strong>₹190</strong>
          </div>
          <div className="preview-item-row">
            <span>
              <strong>1x</strong> Paneer Tikka Sandwich
            </span>
            <strong>₹160</strong>
          </div>

          <div className="row-between" style={{ marginTop: 10, marginBottom: 12 }}>
            <span className="muted">Note: &quot;less sugar, no ice&quot;</span>
            <strong>Total: ₹350</strong>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
            {DEMO_STEPS.map((st) => (
              <div
                key={st.label}
                className={`step-box ${st.done ? "done" : ""} ${st.active ? "current" : ""}`}
                style={{ padding: "6px 4px", fontSize: 11 }}
              >
                {st.label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow Strip */}
      <div className="steps-grid animate-in" style={{ animationDelay: "80ms" }}>
        <div className="step-card">
          <div className="step-num">01</div>
          <div>
            <strong>Scan Table QR</strong>
            <div className="muted">Opens the menu automatically tagged with your table number.</div>
          </div>
        </div>
        <div className="step-card">
          <div className="step-num">02</div>
          <div>
            <strong>Customize & Place Order</strong>
            <div className="muted">Add toppings, special notes, and checkout with zero login.</div>
          </div>
        </div>
        <div className="step-card">
          <div className="step-num">03</div>
          <div>
            <strong>Live Kitchen Sync</strong>
            <div className="muted">Staff updates status and your screen updates automatically.</div>
          </div>
        </div>
      </div>

      {/* Table QR Hub */}
      <div className="row-between" style={{ marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0 }}>Cafe Table QR Codes</h2>
          <div className="muted">Scan with your phone camera or click Open Menu to test</div>
        </div>
      </div>

      {loading && <div className="card">Loading tables...</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && tables.length === 0 && (
        <div className="empty-state">No tables found. Run seed script first.</div>
      )}

      <div className="grid">
        {tables.map((table, idx) => {
          const tableUrl = `${window.location.origin}/menu?table=${table.tableNumber}`;
          return (
            <div
              key={table.id}
              className="card animate-in"
              style={{ textAlign: "center", animationDelay: `${Math.min(idx * 45, 250)}ms` }}
            >
              <div className="row-between" style={{ marginBottom: 12 }}>
                <span className="badge badge-veg">{table.tableNumber}</span>
                <span className="muted">{table.label}</span>
              </div>

              <div
                style={{
                  display: "inline-block",
                  padding: 12,
                  borderRadius: 10,
                  border: "1px solid var(--border)",
                  background: "#ffffff",
                  marginBottom: 14,
                }}
              >
                <QRCodeSVG value={tableUrl} size={135} fgColor="#1e3932" />
              </div>

              <div className="row-gap" style={{ justifyContent: "center" }}>
                <Link
                  to={`/menu?table=${table.tableNumber}`}
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                >
                  Open Menu
                </Link>
                <button
                  className="btn btn-sm"
                  onClick={() => handleCopyLink(table.tableNumber, tableUrl)}
                >
                  {copiedTable === table.tableNumber ? "Copied!" : "Copy Link"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
