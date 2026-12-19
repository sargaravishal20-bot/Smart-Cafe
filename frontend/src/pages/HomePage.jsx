import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { fetchTables } from "../api/api";

const MARQUEE_ITEMS = [
  "SINGLE ORIGIN ESPRESSO",
  "•",
  "QR TABLE ORDERING",
  "•",
  "LIVE KITCHEN SYNC",
  "•",
  "ZERO ACCOUNT CHECKOUT",
  "•",
  "FRESHLY BAKED DAILY",
  "•",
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
    <div>
      <div className="container" style={{ paddingBottom: 0 }}>
        {/* Asymmetric Dribbble Editorial Hero */}
        <section className="editorial-hero animate-in">
          <div>
            <div className="eyebrow">
              <span className="live-dot" />
              Est. 2026 • QR Dine-In &amp; Kitchen Sync
            </div>

            <h1 className="editorial-title">
              Brewed slow, ordered from your <em>table.</em>
            </h1>

            <p className="editorial-copy">
              Scan your table QR code to explore handcrafted coffees and fresh bites, customize
              add-ons, and watch your order move live from our kitchen to your seat.
            </p>

            <div className="row-gap">
              <Link to="/menu?table=T1" className="btn btn-primary">
                Explore Table T1 Menu →
              </Link>
              <Link to="/staff" className="btn">
                Open Kitchen Board
              </Link>
            </div>

            <div className="hero-meta-row">
              <div className="hero-meta-item">
                <strong>{tables.length || 6} Tables</strong>
                <span>Unique QR menus</span>
              </div>
              <div className="hero-meta-item">
                <strong>Live SSE</strong>
                <span>Instant status updates</span>
              </div>
              <div className="hero-meta-item">
                <strong>100% Verified</strong>
                <span>Server-side totals</span>
              </div>
            </div>
          </div>

          {/* Right Editorial Coffee Photo + Floating Live Ticket */}
          <div className="hero-photo-frame">
            <img
              src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&q=85"
              alt="Fresh pour over coffee at Smart Cafe"
            />
            <div className="hero-photo-overlay" />

            <div className="floating-ticket">
              <div className="row-between" style={{ marginBottom: 6 }}>
                <div>
                  <strong style={{ fontSize: 13.5 }}>ORD-4821 • Table T1</strong>
                  <div className="muted">Live Kitchen Ticket</div>
                </div>
                <span className="badge status-PREPARING">PREPARING</span>
              </div>

              <div className="row-between" style={{ fontSize: 13, padding: "4px 0" }}>
                <span>1x Cold Coffee (Extra Shot, Ice Cream)</span>
                <strong>₹185</strong>
              </div>
              <div className="muted" style={{ fontSize: 11.5 }}>
                Note: &quot;less sugar, no ice&quot; • Est. 8 mins
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Moving Editorial Marquee Strip */}
      <div className="marquee-strip">
        <div className="marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((text, idx) => (
            <span key={idx} className="marquee-item">
              {text}
            </span>
          ))}
        </div>
      </div>

      <div className="container" style={{ paddingTop: 4 }}>
        {/* 3-Step Bento Strip */}
        <div className="bento-grid animate-in">
          <div className="bento-card">
            <span className="step-num">STEP 01</span>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Scan Your Table QR</div>
            <div className="muted">
              Each table opens a dedicated menu URL (`?table=T1`) with zero app download needed.
            </div>
          </div>
          <div className="bento-card">
            <span className="step-num">STEP 02</span>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
              Customize &amp; Checkout
            </div>
            <div className="muted">
              Choose add-ons, write prep notes, and checkout safely with duplicate-click protection.
            </div>
          </div>
          <div className="bento-card">
            <span className="step-num">STEP 03</span>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
              Track Live Kitchen Status
            </div>
            <div className="muted">
              Kitchen receives tickets immediately via SSE and updates your live order progress bar.
            </div>
          </div>
        </div>

        {/* Table QR Code Hub */}
        <div className="row-between" style={{ marginBottom: 14, flexWrap: "wrap" }}>
          <div>
            <h2 className="font-editorial" style={{ margin: 0, fontSize: 26 }}>
              Table QR Codes
            </h2>
            <div className="muted">Scan on mobile or open any table menu directly</div>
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
                  <QRCodeSVG value={tableUrl} size={135} fgColor="#1a1412" />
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
    </div>
  );
}
