import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { fetchTables } from "../api/api";

export default function HomePage() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchTables()
      .then((res) => setTables(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container">
      <div className="table-banner animate-in">
        <div>
          <span className="table-pill">Smart Cafe • QR Table Ordering</span>
          <h2 style={{ margin: "2px 0 4px", fontSize: 22 }}>Select a Cafe Table</h2>
          <div style={{ fontSize: 13, color: "#d4e9e2" }}>
            Scan any table QR code on your phone or click Open Menu below.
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
          const tableUrl = `${window.location.origin}/menu?table=${table.tableNumber}`;
          return (
            <div
              key={table.id}
              className="card animate-in"
              style={{ textAlign: "center", animationDelay: `${idx * 45}ms` }}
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

              <div>
                <Link
                  to={`/menu?table=${table.tableNumber}`}
                  className="btn btn-primary btn-sm"
                  style={{ display: "inline-block", width: "100%" }}
                >
                  Open {table.tableNumber} Menu
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
