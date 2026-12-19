import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { fetchTables } from "../api/api";

const HERO_SLIDES = [
  {
    word: "SMARTCAFE",
    mission:
      "SMART CAFE CREATES WARM, INSPIRING SPACES WHERE COMMUNITY, CREATIVITY, AND QUALITY COFFEE COME TOGETHER.",
    taglineTop: "YOUR COZY CORNER,",
    taglineBottom: "EVERY DAY.",
  },
  {
    word: "COLDCOFFEE",
    mission:
      "SCAN YOUR TABLE QR TO CUSTOMIZE CHILLED COLD COFFEE WITH EXTRA SHOT, CHOCOLATE OR ICE CREAM IN SECONDS.",
    taglineTop: "FRESHLY CHILLED,",
    taglineBottom: "MADE FOR YOU.",
  },
  {
    word: "LIVEORDER",
    mission:
      "EVERY ORDER GOES STRAIGHT TO OUR LIVE KITCHEN DISPLAY BOARD WITH REAL-TIME STATUS UPDATES AT YOUR SEAT.",
    taglineTop: "ORDER AT TABLE,",
    taglineBottom: "TRACK LIVE.",
  },
];

export default function HomePage() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedTable, setCopiedTable] = useState("");
  const [slideIndex, setSlideIndex] = useState(0);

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

  function prevSlide() {
    setSlideIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }

  function nextSlide() {
    setSlideIndex((i) => (i + 1) % HERO_SLIDES.length);
  }

  const currentSlide = HERO_SLIDES[slideIndex];

  return (
    <div>
      {/* Full-Bleed Dark Pine Green Dribbble Hero */}
      <section className="caffora-hero">
        <div className="hero-display-wrap" key={currentSlide.word}>
          <h1 className="hero-display-word">
            {currentSlide.word.split("").map((char, idx) => (
              <span key={idx}>{char}</span>
            ))}
          </h1>
        </div>

        {/* Centerpiece 3D Emerald Coffee Cup overlapping the giant display word */}
        <div className="cup-stage">
          <img
            src="/coffee-cup.png"
            alt="Smart Cafe Emerald Cup"
            className="cup-img"
          />
          <div className="cup-print">
            <div className="cup-tagline">
              YOUR COZY CORNER,
              <br />
              EVERY DAY.
            </div>
            <div className="cup-logo">
              <div>
                SMART
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  style={{ marginLeft: 4, verticalAlign: "middle" }}
                >
                  <path d="M9 2c-1.5 2.5 1.5 4 0 7 2-1.8 2.5-4.3 0-7zm6 1c-1.5 2.5 1.5 4 0 7 2-1.8 2.5-4.3 0-7z" />
                </svg>
              </div>
              <div>CAFE</div>
            </div>
            <div className="cup-url">SCAN TABLE • ORDER LIVE</div>
          </div>
        </div>

        {/* Bottom Left Mission + Carousel Arrows & Bottom Right Tagline */}
        <div className="hero-bottom-bar">
          <div>
            <p className="hero-mission">{currentSlide.mission}</p>
            <div className="hero-arrows">
              <button
                className="circle-arrow-btn"
                onClick={prevSlide}
                aria-label="Previous slide"
              >
                ←
              </button>
              <button
                className="circle-arrow-btn"
                onClick={nextSlide}
                aria-label="Next slide"
              >
                →
              </button>
            </div>
          </div>

          <div className="hero-right-cta">
            <p className="hero-right-tagline">
              {currentSlide.taglineTop}
              <br />
              {currentSlide.taglineBottom}
            </p>
            <Link to="/menu?table=T1" className="btn-cream">
              Start Table T1 Order →
            </Link>
          </div>
        </div>
      </section>

      {/* Cream Table QR Hub below the fold */}
      <div className="container">
        <div className="row-between" style={{ marginBottom: 18, flexWrap: "wrap" }}>
          <div>
            <h2
              style={{
                margin: 0,
                fontFamily: "'Bagel Fat One', cursive",
                fontSize: 30,
                color: "var(--pine)",
                letterSpacing: "0.02em",
              }}
            >
              SCAN YOUR TABLE QR
            </h2>
            <div className="muted">
              Scan any QR code with your phone camera or click Open Menu to place an order
            </div>
          </div>
        </div>

        {loading && <div className="card">Loading tables...</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {!loading && !error && tables.length === 0 && (
          <div className="empty-state">No tables found. Run seed script first.</div>
        )}

        <div className="grid">
          {tables.map((table, idx) => {
            const tableUrl = `${window.location.origin}/menu?table=${table.tableNumber}&code=${table.tableCode}`;
            return (
              <div
                key={table.id}
                className="card animate-in"
                style={{ textAlign: "center", animationDelay: `${Math.min(idx * 45, 250)}ms` }}
              >
                <div className="row-between" style={{ marginBottom: 10 }}>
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
                    marginBottom: 10,
                  }}
                >
                  <QRCodeSVG value={tableUrl} size={135} fgColor="#083b0b" />
                </div>

                <div className="muted" style={{ marginBottom: 12, fontWeight: 700 }}>
                  Table Code: <span style={{ color: "var(--pine)" }}>{table.tableCode}</span>
                </div>

                <div className="row-gap" style={{ justifyContent: "center" }}>
                  <Link
                    to={`/menu?table=${table.tableNumber}&code=${table.tableCode}`}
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

        {/* Subtle Staff & Admin Portal Footer (separate from customer ordering) */}
        <footer
          style={{
            marginTop: 44,
            paddingTop: 18,
            borderTop: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <span className="muted">Smart Cafe • QR Dine-In Ordering</span>
          <div className="row-gap">
            <Link to="/staff" className="muted" style={{ fontWeight: 600 }}>
              Staff Kitchen Login →
            </Link>
            <span className="muted">•</span>
            <Link to="/admin" className="muted" style={{ fontWeight: 600 }}>
              Menu Admin Login →
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
