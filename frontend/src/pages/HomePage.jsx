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
      <h2 style={{ marginTop: 0, marginBottom: 4 }}>Cafe Tables (QR Codes)</h2>
      <p className="muted" style={{ marginTop: 0, marginBottom: 16 }}>
        Scan a table QR code or click Open Menu to place an order for that table.
      </p>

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
              <div style={{ fontWeight: 700, fontSize: 16 }}>{table.tableNumber}</div>
              <div className="muted" style={{ marginBottom: 10 }}>
                {table.label}
              </div>

              <div style={{ marginBottom: 12 }}>
                <QRCodeSVG value={tableUrl} size={130} />
              </div>

              <Link to={`/menu?table=${table.tableNumber}`} className="btn btn-primary btn-sm">
                Open Menu
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
