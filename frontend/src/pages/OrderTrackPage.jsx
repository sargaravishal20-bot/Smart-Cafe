import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { fetchOrder, getApiBaseUrl } from "../api/api";

const STATUS_MESSAGES = {
  PENDING: "Order placed! Waiting for kitchen staff to accept.",
  PREPARING: "Kitchen has accepted your order and is preparing it.",
  READY: "Your order is ready! It will be served to your table shortly.",
  COMPLETED: "Order completed. Thank you for visiting Smart Cafe!",
  CANCELLED: "This order was cancelled by the staff.",
};

export default function OrderTrackPage() {
  const { orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const token =
    searchParams.get("token") || localStorage.getItem(`order_token_${orderNumber}`) || "";

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [liveConnected, setLiveConnected] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Missing order access token. Please open this page from your order confirmation.");
      setLoading(false);
      return;
    }

    fetchOrder(orderNumber, token)
      .then((res) => setOrder(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

    // Subscribe to real-time SSE updates for this order
    const streamUrl = `${getApiBaseUrl()}/api/orders/${encodeURIComponent(
      orderNumber
    )}/stream?token=${encodeURIComponent(token)}`;
    const eventSource = new EventSource(streamUrl);

    eventSource.addEventListener("connected", () => {
      setLiveConnected(true);
    });

    eventSource.addEventListener("order_updated", (event) => {
      const updatedOrder = JSON.parse(event.data);
      setOrder(updatedOrder);
    });

    eventSource.onerror = () => {
      setLiveConnected(false);
    };

    return () => {
      eventSource.close();
    };
  }, [orderNumber, token]);

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading order status...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-error">{error}</div>
        <Link to="/menu?table=T1" className="btn btn-primary">
          Back to Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 680 }}>
      <div className="card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div>
            <h1 style={{ margin: 0 }}>{order.orderNumber}</h1>
            <div className="muted">
              Table {order.tableNumber} • {order.customerName} ({order.customerPhone})
            </div>
          </div>
          <span className={`badge status-${order.status}`} style={{ fontSize: "0.9rem" }}>
            {order.status}
          </span>
        </div>

        <div className="alert alert-success" style={{ marginBottom: 16 }}>
          <div>{STATUS_MESSAGES[order.status]}</div>
          <div className="muted" style={{ fontSize: "0.8rem", marginTop: 4 }}>
            Live Updates: {liveConnected ? "Connected (Real-time)" : "Reconnecting..."}
          </div>
        </div>

        <h3 style={{ marginBottom: 8 }}>Order Summary</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {order.items.map((item) => (
            <div
              key={item.id}
              style={{
                borderBottom: "1px solid var(--border)",
                paddingBottom: 8,
              }}
            >
              <div className="row-between">
                <strong>
                  {item.quantity}x {item.itemName} (Rs. {item.unitPrice})
                </strong>
                <strong>Rs. {item.lineTotal}</strong>
              </div>

              {item.addons.length > 0 && (
                <div className="muted" style={{ fontSize: "0.84rem" }}>
                  Add-ons:{" "}
                  {item.addons.map((a) => `${a.addonName} (+Rs. ${a.addonPrice})`).join(", ")}
                </div>
              )}

              {item.specialNote && (
                <div className="muted" style={{ fontSize: "0.84rem" }}>
                  Note: &quot;{item.specialNote}&quot;
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="row-between" style={{ marginTop: 16, fontSize: "1.15rem" }}>
          <strong>Final Total Paid</strong>
          <strong>Rs. {order.totalAmount}</strong>
        </div>

        <div style={{ marginTop: 20 }}>
          <Link to={`/menu?table=${order.tableNumber}`} className="btn">
            Order More Items
          </Link>
        </div>
      </div>
    </div>
  );
}
