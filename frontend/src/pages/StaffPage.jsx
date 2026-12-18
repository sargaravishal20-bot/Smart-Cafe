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
      // Refresh orders automatically on version conflict or invalid state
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
      <div className="row-between" style={{ marginBottom: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0 }}>Staff & Kitchen Dashboard</h1>
          <div className="muted">
            Live Stream: {liveConnected ? "Connected (Auto-updating)" : "Disconnected"}
          </div>
        </div>

        <form onSubmit={handleSaveStaffKey} className="row-gap">
          <input
            className="input"
            style={{ width: 170 }}
            value={staffKeyInput}
            onChange={(e) => setStaffKeyInput(e.target.value)}
            placeholder="Staff key"
          />
          <button type="submit" className="btn btn-sm">
            Connect
          </button>
        </form>
      </div>

      {/* Simple Sales & Queue Summary */}
      <div className="stats-row">
        <div className="card">
          <div className="muted">Active Kitchen Orders</div>
          <strong style={{ fontSize: "1.4rem" }}>{activeCount}</strong>
        </div>
        <div className="card">
          <div className="muted">Completed Orders</div>
          <strong style={{ fontSize: "1.4rem" }}>{completedCount}</strong>
        </div>
        <div className="card">
          <div className="muted">Total Revenue (Non-cancelled)</div>
          <strong style={{ fontSize: "1.4rem" }}>Rs. {totalRevenue}</strong>
        </div>
      </div>

      {notice && (
        <div className="alert alert-success row-between">
          <span>{notice}</span>
          <button className="btn btn-sm" onClick={() => setNotice("")}>
            Dismiss
          </button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {/* Filter Tabs */}
      <div className="row-gap" style={{ marginBottom: 16 }}>
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            className={`btn btn-sm ${statusFilter === st ? "btn-primary" : ""}`}
            onClick={() => setStatusFilter(st)}
          >
            {st} ({st === "ALL" ? orders.length : orders.filter((o) => o.status === st).length})
          </button>
        ))}
      </div>

      {loading && <div className="card">Loading kitchen orders...</div>}

      {!loading && visibleOrders.length === 0 && (
        <div className="empty-state">No orders in this status right now.</div>
      )}

      <div className="grid">
        {visibleOrders.map((order) => (
          <div key={order.id} className="card">
            <div className="row-between" style={{ marginBottom: 8 }}>
              <div>
                <strong>{order.orderNumber}</strong>
                <div className="muted" style={{ fontSize: "0.84rem" }}>
                  Table {order.tableNumber} • {order.customerName} ({order.customerPhone})
                </div>
              </div>
              <span className={`badge status-${order.status}`}>{order.status}</span>
            </div>

            <div
              style={{
                borderTop: "1px solid var(--border)",
                borderBottom: "1px solid var(--border)",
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
                    <span>Rs. {item.lineTotal}</span>
                  </div>
                  {item.addons.length > 0 && (
                    <div className="muted" style={{ fontSize: "0.8rem" }}>
                      + {item.addons.map((a) => a.addonName).join(", ")}
                    </div>
                  )}
                  {item.specialNote && (
                    <div style={{ fontSize: "0.8rem", color: "var(--primary)" }}>
                      Note: {item.specialNote}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="row-between" style={{ marginBottom: 10 }}>
              <span className="muted">Total</span>
              <strong>Rs. {order.totalAmount}</strong>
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
                  className="btn btn-primary btn-sm"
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
