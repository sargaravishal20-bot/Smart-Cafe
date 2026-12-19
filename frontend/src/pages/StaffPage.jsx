import { useEffect, useState } from "react";
import {
  fetchAllOrders,
  fetchTables,
  getApiBaseUrl,
  getStaffKey,
  rotateTableCode,
  updateOrderStatus,
} from "../api/api";
import StaffGate from "../components/StaffGate";

function formatElapsed(createdAt, nowMs) {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return {
    mins,
    label: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
  };
}

function StaffDashboardContent() {
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [viewMode, setViewMode] = useState("BOARD"); // BOARD | HISTORY
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [liveConnected, setLiveConnected] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Tick every second so active kitchen ticket timers stay live
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  function loadOrders() {
    setLoading(true);
    setError("");
    Promise.all([fetchAllOrders("ALL"), fetchTables()])
      .then(([ordersRes, tablesRes]) => {
        setOrders(ordersRes.data || []);
        setTables(tablesRes.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  async function handleRotateTableCode(tableNumber) {
    setError("");
    try {
      const res = await rotateTableCode(tableNumber);
      setTables((prev) => prev.map((t) => (t.tableNumber === tableNumber ? res.data : t)));
      setNotice(`Table ${tableNumber} code updated to ${res.data.tableCode}`);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadOrders();

    const currentKey = getStaffKey();
    const streamUrl = `${getApiBaseUrl()}/api/orders/stream?staffKey=${encodeURIComponent(
      currentKey
    )}`;
    const eventSource = new EventSource(streamUrl);

    eventSource.addEventListener("connected", () => {
      setLiveConnected(true);
    });

    eventSource.addEventListener("new_order", (event) => {
      const incoming = JSON.parse(event.data);
      setOrders((prev) => {
        if (prev.some((o) => o.id === incoming.id)) return prev;
        return [incoming, ...prev];
      });
      setNotice(`New order received: ${incoming.orderNumber} (Table ${incoming.tableNumber})`);
    });

    eventSource.addEventListener("order_updated", (event) => {
      const updated = JSON.parse(event.data);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    });

    eventSource.onerror = () => {
      setLiveConnected(false);
    };

    return () => {
      eventSource.close();
    };
  }, []);

  async function handleStatusChange(order, nextStatus) {
    setError("");
    try {
      const res = await updateOrderStatus(order.id, nextStatus, order.version);
      const updated = res.data;
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err) {
      setError(err.message);
      loadOrders();
    }
  }

  const pendingOrders = orders.filter((o) => o.status === "PENDING");
  const preparingOrders = orders.filter((o) => o.status === "PREPARING");
  const readyOrders = orders.filter((o) => o.status === "READY");
  const historyOrders = orders.filter(
    (o) => o.status === "COMPLETED" || o.status === "CANCELLED"
  );

  const activeCount = pendingOrders.length + preparingOrders.length + readyOrders.length;
  const completedCount = orders.filter((o) => o.status === "COMPLETED").length;
  const totalRevenue = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const customerList = Object.values(
    orders.reduce((acc, o) => {
      const key = o.customerPhone;
      if (!acc[key]) {
        acc[key] = {
          name: o.customerName,
          phone: o.customerPhone,
          orderCount: 0,
          totalSpent: 0,
          lastOrderAt: o.createdAt,
        };
      }
      acc[key].orderCount += 1;
      if (o.status !== "CANCELLED") {
        acc[key].totalSpent += o.totalAmount;
      }
      return acc;
    }, {})
  );

  function renderOrderTicket(order, showTimer = true) {
    const elapsed = formatElapsed(order.createdAt, nowMs);
    const timerClass = elapsed.mins >= 10 ? "late" : elapsed.mins >= 5 ? "warn" : "";
    const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
    const needsTableVerify =
      (order.status === "PENDING" || order.status === "PREPARING") &&
      (order.totalAmount >= 500 || itemCount >= 4);

    return (
      <div
        key={order.id}
        className={`card ticket-${order.status} animate-in`}
        style={{ marginBottom: 12 }}
      >
        <div className="row-between" style={{ marginBottom: 8 }}>
          <div>
            <strong>{order.orderNumber}</strong>
            <div className="muted">
              Table {order.tableNumber} • {order.customerName}
            </div>
            <div className="muted" style={{ fontSize: 11.5 }}>
              {order.customerPhone} •{" "}
              {new Date(order.createdAt).toLocaleString([], {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            {showTimer && <div className={`timer-badge ${timerClass}`}>{elapsed.label}</div>}
            <span className={`badge status-${order.status}`} style={{ marginTop: 4 }}>
              {order.status}
            </span>
          </div>
        </div>

        {needsTableVerify && (
          <div
            className="alert alert-warning"
            style={{ padding: "6px 10px", marginBottom: 8, fontSize: 12, fontWeight: 600 }}
          >
            High-value / large order — Verify at Table {order.tableNumber} before preparing
          </div>
        )}

        <div
          style={{
            borderTop: "1px solid #f0f2f0",
            borderBottom: "1px solid #f0f2f0",
            padding: "8px 0",
            margin: "8px 0",
          }}
        >
          {order.items.map((item) => (
            <div key={item.id} style={{ marginBottom: 6 }}>
              <div className="row-between">
                <span>
                  <strong>{item.quantity}x</strong> {item.itemName}
                </span>
                <span>₹{item.lineTotal}</span>
              </div>
              {item.addons.length > 0 && (
                <div className="muted">+ {item.addons.map((a) => a.addonName).join(", ")}</div>
              )}
              {item.specialNote && (
                <div style={{ fontSize: 12, color: "#b45309", fontWeight: 600 }}>
                  Note: {item.specialNote}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="row-between" style={{ marginBottom: 10 }}>
          <span className="muted">Total</span>
          <strong>₹{order.totalAmount}</strong>
        </div>

        <div className="row-gap">
          {order.status === "PENDING" && (
            <>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => handleStatusChange(order, "PREPARING")}
              >
                Accept & Prepare
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => handleStatusChange(order, "CANCELLED")}
              >
                Cancel
              </button>
            </>
          )}

          {order.status === "PREPARING" && (
            <>
              <button
                className="btn btn-success btn-sm"
                onClick={() => handleStatusChange(order, "READY")}
              >
                Mark Ready
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => handleStatusChange(order, "CANCELLED")}
              >
                Cancel
              </button>
            </>
          )}

          {order.status === "READY" && (
            <button
              className="btn btn-dark btn-sm"
              onClick={() => handleStatusChange(order, "COMPLETED")}
            >
              Mark Completed
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="row-between" style={{ marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0 }}>Staff Kitchen Display (KDS)</h2>
          <div className="live-indicator">
            <span className={`live-dot ${liveConnected ? "" : "offline"}`} />
            {liveConnected ? "Live SSE Connected" : "Reconnecting..."}
          </div>
        </div>

        <button className="btn btn-sm" onClick={loadOrders}>
          Refresh
        </button>
      </div>

      <div className="stats-row">
        <div className="card">
          <div className="muted">Active Kitchen Queue</div>
          <strong style={{ fontSize: 22, color: "var(--pine)" }}>{activeCount}</strong>
        </div>
        <div className="card">
          <div className="muted">Completed Orders</div>
          <strong style={{ fontSize: 22, color: "var(--sage)" }}>{completedCount}</strong>
        </div>
        <div className="card">
          <div className="muted">Total Revenue</div>
          <strong style={{ fontSize: 22, color: "var(--pine)" }}>₹{totalRevenue}</strong>
        </div>
      </div>

      {tables.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="row-between" style={{ marginBottom: 8, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 13 }}>Table Verification Codes (Anti-Prank)</strong>
            <span className="muted">Rotate a table&apos;s 4-digit PIN anytime if needed</span>
          </div>
          <div className="row-gap">
            {tables.map((t) => (
              <div
                key={t.id}
                className="row-gap"
                style={{
                  padding: "5px 10px",
                  border: "1px solid var(--border)",
                  borderRadius: 999,
                  background: "var(--ivory)",
                }}
              >
                <strong>{t.tableNumber}:</strong>
                <span>{t.tableCode}</span>
                <button
                  className="btn btn-sm"
                  style={{ padding: "2px 8px", fontSize: 11 }}
                  onClick={() => handleRotateTableCode(t.tableNumber)}
                >
                  Rotate
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {notice && (
        <div className="alert alert-success row-between animate-in">
          <span>{notice}</span>
          <button className="btn btn-sm" onClick={() => setNotice("")}>
            Dismiss
          </button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <div className="category-pills">
        <button
          className={`pill-btn ${viewMode === "BOARD" ? "active" : ""}`}
          onClick={() => setViewMode("BOARD")}
        >
          Live Kitchen Board ({activeCount})
        </button>
        <button
          className={`pill-btn ${viewMode === "HISTORY" ? "active" : ""}`}
          onClick={() => setViewMode("HISTORY")}
        >
          Completed &amp; Cancelled ({historyOrders.length})
        </button>
        <button
          className={`pill-btn ${viewMode === "CUSTOMERS" ? "active" : ""}`}
          onClick={() => setViewMode("CUSTOMERS")}
        >
          Customers ({customerList.length})
        </button>
      </div>

      {loading && <div className="card">Loading kitchen orders...</div>}

      {!loading && viewMode === "BOARD" && (
        <div className="kds-board">
          <div className="kds-column">
            <div className="kds-col-header">
              <span>New Orders</span>
              <span className="badge status-PENDING">{pendingOrders.length}</span>
            </div>
            {pendingOrders.length === 0 ? (
              <div className="muted">No pending orders.</div>
            ) : (
              pendingOrders.map((o) => renderOrderTicket(o, true))
            )}
          </div>

          <div className="kds-column">
            <div className="kds-col-header">
              <span>Preparing</span>
              <span className="badge status-PREPARING">{preparingOrders.length}</span>
            </div>
            {preparingOrders.length === 0 ? (
              <div className="muted">Nothing preparing right now.</div>
            ) : (
              preparingOrders.map((o) => renderOrderTicket(o, true))
            )}
          </div>

          <div className="kds-column">
            <div className="kds-col-header">
              <span>Ready to Serve</span>
              <span className="badge status-READY">{readyOrders.length}</span>
            </div>
            {readyOrders.length === 0 ? (
              <div className="muted">No orders waiting for pickup.</div>
            ) : (
              readyOrders.map((o) => renderOrderTicket(o, true))
            )}
          </div>
        </div>
      )}

      {!loading && viewMode === "HISTORY" && (
        <>
          {historyOrders.length === 0 ? (
            <div className="empty-state">No completed or cancelled orders yet.</div>
          ) : (
            <div className="grid">
              {historyOrders.map((o) => renderOrderTicket(o, false))}
            </div>
          )}
        </>
      )}

      {!loading && viewMode === "CUSTOMERS" && (
        <>
          {customerList.length === 0 ? (
            <div className="empty-state">No customer orders recorded yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer Name</th>
                    <th>Phone</th>
                    <th>Orders</th>
                    <th>Total Spend</th>
                    <th>Last Visit</th>
                  </tr>
                </thead>
                <tbody>
                  {customerList.map((c) => (
                    <tr key={c.phone}>
                      <td>
                        <strong>{c.name}</strong>
                      </td>
                      <td>{c.phone}</td>
                      <td>{c.orderCount}</td>
                      <td>
                        <strong>₹{c.totalSpent}</strong>
                      </td>
                      <td className="muted">{new Date(c.lastOrderAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function StaffPage() {
  return (
    <StaffGate title="Staff Kitchen Login">
      <StaffDashboardContent />
    </StaffGate>
  );
}
