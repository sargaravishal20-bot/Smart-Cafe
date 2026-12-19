import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { fetchOrder, getApiBaseUrl } from "../api/api";

const STEPS = ["PENDING", "PREPARING", "READY", "COMPLETED"];

const STATUS_MESSAGES = {
  PENDING: "Order received! Waiting for kitchen staff to accept.",
  PREPARING: "Our barista/kitchen is preparing your order right now.",
  READY: "Your order is ready! It will arrive at your table shortly.",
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
      setError("Missing order access token.");
      setLoading(false);
      return;
    }

    fetchOrder(orderNumber, token)
      .then((res) => setOrder(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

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
        <div className="card">Loading order...</div>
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

  const currentStepIndex = STEPS.indexOf(order.status);
  const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const estimatedMins = Math.min(20, 5 + totalQty * 3);

  return (
    <div className="container" style={{ maxWidth: 680 }}>
      <div className="card animate-in">
        <div className="row-between" style={{ marginBottom: 10, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ margin: 0 }}>{order.orderNumber}</h2>
            <div className="muted">
              Table {order.tableNumber} • {order.customerName} ({order.customerPhone})
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
              Ordered:{" "}
              {new Date(order.createdAt).toLocaleString([], {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </div>
          </div>

          <div className="row-gap">
            {(order.status === "PENDING" || order.status === "PREPARING") && (
              <span className="badge badge-veg">Est. {estimatedMins} mins</span>
            )}
            <span className={`badge status-${order.status}`} style={{ fontSize: 13 }}>
              {order.status}
            </span>
          </div>
        </div>

        {order.status !== "CANCELLED" && (
          <div className="stepper">
            {STEPS.map((step, index) => {
              let cls = "step-box";
              if (index < currentStepIndex || order.status === "COMPLETED") {
                cls += " done";
              } else if (index === currentStepIndex) {
                cls += " current";
              }
              return (
                <div key={step} className={cls}>
                  {index < currentStepIndex || order.status === "COMPLETED" ? "✓ " : ""}
                  {step}
                </div>
              );
            })}
          </div>
        )}

        <div className={`alert ${order.status === "CANCELLED" ? "alert-error" : "alert-success"}`}>
          <div>{STATUS_MESSAGES[order.status]}</div>
          <div className="live-indicator no-print" style={{ marginTop: 6 }}>
            <span className={`live-dot ${liveConnected ? "" : "offline"}`} />
            {liveConnected ? "Live updates active" : "Reconnecting..."}
          </div>
        </div>

        <h4 style={{ marginBottom: 8 }}>Receipt Summary</h4>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {order.items.map((item) => (
            <div
              key={item.id}
              style={{
                borderBottom: "1px solid #f0f2f0",
                paddingBottom: 8,
              }}
            >
              <div className="row-between">
                <span>
                  <strong>
                    {item.quantity}x {item.itemName}
                  </strong>{" "}
                  <span className="muted">(₹{item.unitPrice})</span>
                </span>
                <strong>₹{item.lineTotal}</strong>
              </div>

              {item.addons.length > 0 && (
                <div className="muted">
                  Add-ons: {item.addons.map((a) => `${a.addonName} (+₹${a.addonPrice})`).join(", ")}
                </div>
              )}

              {item.specialNote && <div className="muted">Note: {item.specialNote}</div>}
            </div>
          ))}
        </div>

        <div className="row-between" style={{ marginTop: 14, fontSize: 16 }}>
          <strong>Final Total</strong>
          <strong>₹{order.totalAmount}</strong>
        </div>

        <div className="row-gap no-print" style={{ marginTop: 18 }}>
          <Link to={`/menu?table=${order.tableNumber}`} className="btn btn-dark btn-sm">
            Order More Items
          </Link>
          <button className="btn btn-sm" onClick={() => window.print()}>
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
