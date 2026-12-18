import { useState } from "react";

export default function ItemModal({ item, onClose, onAddToCart }) {
  const [selectedAddonIds, setSelectedAddonIds] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [specialNote, setSpecialNote] = useState("");

  if (!item) return null;

  const availableAddons = (item.addons || []).filter((a) => a.isAvailable);

  function toggleAddon(addonId) {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  }

  const chosenAddons = availableAddons.filter((a) => selectedAddonIds.includes(a.id));
  const addonsTotal = chosenAddons.reduce((sum, a) => sum + a.price, 0);
  const unitTotal = item.price + addonsTotal;
  const lineTotal = unitTotal * quantity;

  function handleAdd() {
    onAddToCart({
      cartKey: `${item.id}-${[...selectedAddonIds].sort().join(",")}-${specialNote.trim()}`,
      menuItemId: item.id,
      name: item.name,
      basePrice: item.price,
      addons: chosenAddons,
      addonIds: selectedAddonIds,
      specialNote: specialNote.trim(),
      quantity,
      unitTotal,
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>{item.name}</h2>
          <button className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <p className="muted" style={{ marginTop: 0 }}>
          {item.description}
        </p>

        <div className="row-between" style={{ marginBottom: 14 }}>
          <span className={`badge ${item.isVeg ? "badge-veg" : "badge-nonveg"}`}>
            {item.isVeg ? "Veg" : "Non-Veg"}
          </span>
          <strong>Base Price: Rs. {item.price}</strong>
        </div>

        {availableAddons.length > 0 && (
          <div className="field">
            <label>Optional Add-ons</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {availableAddons.map((addon) => (
                <label
                  key={addon.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 10px",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    cursor: "pointer",
                  }}
                >
                  <span>
                    <input
                      type="checkbox"
                      checked={selectedAddonIds.includes(addon.id)}
                      onChange={() => toggleAddon(addon.id)}
                      style={{ marginRight: 8 }}
                    />
                    {addon.name}
                  </span>
                  <span>+ Rs. {addon.price}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="field">
          <label>Special Instructions (optional)</label>
          <input
            className="input"
            type="text"
            placeholder="e.g. less sugar, no ice, extra spicy"
            value={specialNote}
            onChange={(e) => setSpecialNote(e.target.value)}
            maxLength={200}
          />
        </div>

        <div className="row-between" style={{ marginTop: 16 }}>
          <div className="row-gap">
            <button
              className="btn btn-sm"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              -
            </button>
            <strong>{quantity}</strong>
            <button
              className="btn btn-sm"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
            >
              +
            </button>
          </div>

          <button className="btn btn-primary" onClick={handleAdd}>
            Add to Cart (Rs. {lineTotal})
          </button>
        </div>
      </div>
    </div>
  );
}
