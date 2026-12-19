import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createOrder } from "../api/api";

export default function CartDrawer({
  isOpen,
  onClose,
  tableNumber,
  initialTableCode = "",
  cart,
  setCart,
  idempotencyKey,
  resetIdempotencyKey,
  onRefreshMenu,
}) {
  const navigate = useNavigate();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [tableCode, setTableCode] = useState(initialTableCode);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [priceWarning, setPriceWarning] = useState(null);
  const [unavailableNames, setUnavailableNames] = useState([]);

  useEffect(() => {
    if (initialTableCode) {
      setTableCode(initialTableCode);
    }
  }, [initialTableCode]);

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unitTotal * item.quantity, 0);

  function updateQuantity(cartKey, delta) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
    setPriceWarning(null);
  }

  function updateNote(cartKey, specialNote) {
    setCart((prev) =>
      prev.map((item) => (item.cartKey === cartKey ? { ...item, specialNote } : item))
    );
  }

  function removeUnavailableItems() {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !unavailableNames.some((u) => u.toLowerCase().includes(item.name.toLowerCase()))
      )
    );
    setUnavailableNames([]);
    setErrorMsg("");
    onRefreshMenu();
  }

  async function handleCheckout(confirmPriceChange = false) {
    setErrorMsg("");

    if (cart.length === 0) {
      setErrorMsg("Your cart is empty.");
      return;
    }
    const cleanName = customerName.trim().toLowerCase();
    const dummyNames = ["test", "testing", "fake", "asdf", "qwerty", "demo", "admin", "abc"];
    const lettersOnly = cleanName.replace(/[^a-z]/g, "");
    if (lettersOnly.length < 2 || dummyNames.includes(cleanName) || /^(.)\1+$/.test(lettersOnly)) {
      setErrorMsg("Please enter your real name (at least 2 letters).");
      return;
    }
    const phoneDigits = customerPhone.replace(/\D/g, "");
    if (
      phoneDigits.length < 10 ||
      phoneDigits.length > 15 ||
      /^(\d)\1+$/.test(phoneDigits) ||
      phoneDigits === "1234567890" ||
      phoneDigits === "0123456789" ||
      (phoneDigits.length === 10 && !/^[6-9]\d{9}$/.test(phoneDigits))
    ) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!/^\d{4}$/.test(tableCode.trim())) {
      setErrorMsg("Please enter the 4-digit Table Code shown on your table QR card.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await createOrder({
        tableNumber,
        tableCode: tableCode.trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        idempotencyKey,
        expectedTotal: subtotal,
        confirmPriceChange,
        items: cart.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          addonIds: item.addonIds,
          specialNote: item.specialNote,
        })),
      });

      const order = response.data;
      localStorage.setItem(`order_token_${order.orderNumber}`, order.accessToken);

      setCart([]);
      setPriceWarning(null);
      resetIdempotencyKey();
      onClose();
      navigate(`/order/${order.orderNumber}?token=${order.accessToken}`);
    } catch (err) {
      if (err.code === "PRICE_CHANGED") {
        if (Array.isArray(err.preparedItems)) {
          setCart((prev) =>
            prev.map((cartItem, idx) => {
              const latest = err.preparedItems[idx];
              if (!latest) return cartItem;
              return {
                ...cartItem,
                basePrice: latest.unitPrice,
                unitTotal: latest.lineTotal / latest.quantity,
              };
            })
          );
        }
        setPriceWarning({
          message: err.message,
          serverTotal: err.serverTotal,
        });
        onRefreshMenu();
      } else if (err.code === "ITEM_UNAVAILABLE") {
        setUnavailableNames(err.unavailableItems || []);
        setErrorMsg(err.message);
        onRefreshMenu();
      } else {
        setErrorMsg(err.message || "Failed to place order.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Cart (Table {tableNumber})</h3>
          <button className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {errorMsg && (
          <div className="alert alert-error">
            <div>{errorMsg}</div>
            {unavailableNames.length > 0 && (
              <button
                className="btn btn-sm btn-danger"
                style={{ marginTop: 8 }}
                onClick={removeUnavailableItems}
              >
                Remove Unavailable Items
              </button>
            )}
          </div>
        )}

        {priceWarning && (
          <div className="alert alert-warning">
            <div>{priceWarning.message}</div>
            <div>
              <strong>Updated Total: ₹{priceWarning.serverTotal}</strong>
            </div>
            <button
              className="btn btn-sm btn-primary"
              style={{ marginTop: 8 }}
              disabled={submitting}
              onClick={() => handleCheckout(true)}
            >
              Confirm Updated Price & Place Order
            </button>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="empty-state">Your cart is empty.</div>
        ) : (
          <>
            <div style={{ flex: 1, overflowY: "auto", marginBottom: 14 }}>
              {cart.map((item) => (
                <div
                  key={item.cartKey}
                  style={{
                    borderBottom: "1px solid #e5e7eb",
                    paddingBottom: 10,
                    marginBottom: 10,
                  }}
                >
                  <div className="row-between">
                    <strong>{item.name}</strong>
                    <strong>₹{item.unitTotal * item.quantity}</strong>
                  </div>

                  {item.addons.length > 0 && (
                    <div className="muted">
                      Add-ons: {item.addons.map((a) => `${a.name} (+₹${a.price})`).join(", ")}
                    </div>
                  )}

                  <input
                    className="input"
                    style={{ marginTop: 6, padding: "5px 8px", fontSize: 12.5 }}
                    placeholder="Special instruction (e.g. less sugar)"
                    value={item.specialNote}
                    onChange={(e) => updateNote(item.cartKey, e.target.value)}
                  />

                  <div className="row-between" style={{ marginTop: 8 }}>
                    <div className="row-gap">
                      <button
                        className="btn btn-sm"
                        onClick={() => updateQuantity(item.cartKey, -1)}
                      >
                        -
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        className="btn btn-sm"
                        onClick={() => updateQuantity(item.cartKey, 1)}
                      >
                        +
                      </button>
                    </div>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => updateQuantity(item.cartKey, -item.quantity)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ borderTop: "1px solid #d1d5db", paddingTop: 12 }}>
              <div className="row-between" style={{ marginBottom: 10 }}>
                <span>Total Amount</span>
                <strong style={{ fontSize: 16 }}>₹{subtotal}</strong>
              </div>

              <div className="field">
                <label>Name</label>
                <input
                  className="input"
                  placeholder="Enter your name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>

              <div className="field">
                <label>Phone Number</label>
                <input
                  className="input"
                  placeholder="10-digit mobile number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>

              <div className="field">
                <label>4-Digit Table Code (printed on Table {tableNumber} QR)</label>
                <input
                  className="input"
                  maxLength={4}
                  placeholder="e.g. 4109"
                  value={tableCode}
                  onChange={(e) => setTableCode(e.target.value)}
                />
              </div>

              <button
                className="btn btn-primary"
                style={{ width: "100%" }}
                disabled={submitting}
                onClick={() => handleCheckout(false)}
              >
                {submitting ? "Placing Order..." : `Place Order (₹${subtotal})`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
