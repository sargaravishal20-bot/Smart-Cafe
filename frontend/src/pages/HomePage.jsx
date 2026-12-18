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
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ marginBottom: 6 }}>Smart Cafe Table QR Codes</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          Scan any table QR code on your phone (or click a table card below) to open that
          table&apos;s digital menu and place an order without creating an account.
        </p>
      </div>

      {loading && <div className="card">Loading cafe tables...</div>}
      {error && <div className="alert alert-error">Could not load tables: {error}</div>}

      {!loading && !error && tables.length === 0 && (
        <div className="empty-state">No tables found. Run the database seed script first.</div>
      )}

      <div className="grid">
        {tables.map((table) => {
          const tableUrl = `${window.location.origin}/menu?table=${table.tableNumber}`;
          return (
            <div key={table.id} className="card" style={{ textAlign: "center" }}>
              <h3 style={{ marginTop: 0, marginBottom: 4 }}>Table {table.tableNumber}</h3>
              <p className="muted" style={{ marginTop: 0, marginBottom: 14 }}>
                {table.label}
              </p>

              <div
                style={{
                  background: "#fff",
                  display: "inline-block",
                  padding: 10,
                  borderRadius: 8,
                  border: "1px solid var(--border)",
                  marginBottom: 14,
                }}
              >
                <QRCodeSVG value={tableUrl} size={140} />
              </div>

              <div>
                <Link to={`/menu?table=${table.tableNumber}`} className="btn btn-primary">
                  Open Table {table.tableNumber} Menu
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
