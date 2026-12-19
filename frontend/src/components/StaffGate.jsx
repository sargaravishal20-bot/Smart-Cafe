import { useEffect, useState } from "react";
import { clearStaffKey, getStaffKey, setStaffKey, verifyStaffKey } from "../api/api";

export default function StaffGate({ title, children }) {
  const [passcode, setPasscode] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const savedKey = getStaffKey();
    if (!savedKey) {
      setChecking(false);
      return;
    }

    verifyStaffKey(savedKey)
      .then(() => setAuthorized(true))
      .catch(() => {
        clearStaffKey();
        setAuthorized(false);
      })
      .finally(() => setChecking(false));
  }, []);

  async function handleUnlock(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const trimmed = passcode.trim();
      await verifyStaffKey(trimmed);
      setStaffKey(trimmed);
      setAuthorized(true);
    } catch (err) {
      setError(err.message || "Invalid staff passcode.");
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <div className="container" style={{ maxWidth: 440 }}>
        <div className="card">Checking staff session...</div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="container" style={{ maxWidth: 440 }}>
        <div className="card animate-in" style={{ marginTop: 28, padding: 24 }}>
          <span className="badge badge-veg" style={{ marginBottom: 10 }}>
            Staff Only
          </span>
          <h2 style={{ margin: "0 0 6px" }}>{title || "Staff Portal Login"}</h2>
          <p className="muted" style={{ marginTop: 0, marginBottom: 16 }}>
            Enter your staff passcode to access kitchen orders and menu management. Customers do
            not need to sign in to order.
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleUnlock}>
            <div className="field">
              <label>Staff Passcode</label>
              <input
                className="input"
                type="password"
                placeholder="Enter staff passcode"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%" }}
              disabled={submitting}
            >
              {submitting ? "Verifying..." : "Unlock Staff Portal"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return children;
}
