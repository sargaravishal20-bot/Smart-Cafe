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
      <div style={{ marginBottom: 18 }}>
        <h2 style={{ margin: 0 }}>Cafe Tables</h2>
        <div className="muted">
          Scan a table QR code on mobile or click Open Menu to test ordering for that table.
        </div>
      </div>

      {loading && <div className="card">Loading tables...</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && tables.length === 0 && (
        <div className="empty-state">No tables found. Run seed script first.</div>
      )}

      <div className="grid">
        {tables.map((table) => {
          const tableUrl = `${window.location.origin}/menu?table=${table.tableNumber}`;
          return (
            <div key={table.id} className="card" style={{ textAlign: "center" }}>
              <div className="row-between" style={{ marginBottom: 10 }}>
                <span className="badge status-PREPARING">{table.tableNumber}</span>
                <span className="muted">{table.label}</span>
              </div>

              <div
                style={{
                  display: "inline-block",
                  padding: 10,
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  background: "#ffffff",
                  marginBottom: 12,
                }}
              >
                <QRCodeSVG value={tableUrl} size={135} />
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
