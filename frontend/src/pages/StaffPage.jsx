import { useEffect, useState } from "react";
import {
  fetchAllOrders,
  getApiBaseUrl,
  getStaffKey,
  setStaffKey,
  updateOrderStatus,
} from "../api/api";

const STATUS_FILTERS = ["ALL", "PENDING", "PREPARING", "READY", "COMPLETED", "CANCELLED"];

export default function StaffPage() {
  const [staffKeyInput, setStaffKeyInput] = useState(getStaffKey());
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [liveConnected, setLiveConnected] = useState(false);

  function loadOrders() {
    setLoading(true);
    setError("");
    fetchAllOrders("ALL")
      .then((res) => setOrders(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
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
  }, [staffKeyInput]);

  function handleSaveStaffKey(e) {
    e.preventDefault();
    setStaffKey(staffKeyInput.trim());
    loadOrders();
  }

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

  const visibleOrders =
    statusFilter === "ALL" ? orders : orders.filter((o) => o.status === statusFilter);

  const activeCount = orders.filter(
    (o) => o.status === "PENDING" || o.status === "PREPARING" || o.status === "READY"
  ).length;
  const completedCount = orders.filter((o) => o.status === "COMPLETED").length;
  const totalRevenue = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div className="container">
      <div className="row-between" style={{ marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0 }}>Staff Kitchen Dashboard</h2>
          <div className="live-indicator">
            <span className={`live-dot ${liveConnected ? "" : "offline"}`} />
            {liveConnected ? "Live Stream Connected" : "Reconnecting..."}
          </div>
        </div>

        <form onSubmit={handleSaveStaffKey} className="row-gap">
          <input
            className="input"
            style={{ width: 165 }}
            value={staffKeyInput}
            onChange={(e) => setStaffKeyInput(e.target.value)}
            placeholder="Staff key"
          />
          <button type="submit" className="btn btn-dark btn-sm">
            Connect
          </button>
        </form>
      </div>

      <div className="stats-row">
        <div className="card">
          <div className="muted">Active Queue</div>
          <strong style={{ fontSize: 22, color: "var(--forest)" }}>{activeCount}</strong>
        </div>
        <div className="card">
          <div className="muted">Completed</div>
          <strong style={{ fontSize: 22, color: "var(--emerald)" }}>{completedCount}</strong>
        </div>
        <div className="card">
          <div className="muted">Total Revenue</div>
          <strong style={{ fontSize: 22, color: "var(--forest)" }}>₹{totalRevenue}</strong>
        </div>
      </div>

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
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            className={`pill-btn ${statusFilter === st ? "active" : ""}`}
            onClick={() => setStatusFilter(st)}
          >
            {st} ({st === "ALL" ? orders.length : orders.filter((o) => o.status === st).length})
          </button>
        ))}
      </div>

      {loading && <div className="card">Loading orders...</div>}

      {!loading && visibleOrders.length === 0 && (
        <div className="empty-state">No orders in this status.</div>
      )}

      <div className="grid">
        {visibleOrders.map((order) => (
          <div key={order.id} className={`card ticket-${order.status} animate-in`}>
            <div className="row-between" style={{ marginBottom: 8 }}>
              <div>
                <strong>{order.orderNumber}</strong>
                <div className="muted">
                  Table {order.tableNumber} • {order.customerName}
                </div>
                <div className="muted" style={{ fontSize: 11.5 }}>
                  {order.customerPhone} •{" "}
                  {new Date(order.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
              <span className={`badge status-${order.status}`}>{order.status}</span>
            </div>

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

            <div className="row-between" style={{ marginBottom: 12 }}>
              <span className="muted">Order Total</span>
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
        ))}
      </div>
    </div>
  );
}
