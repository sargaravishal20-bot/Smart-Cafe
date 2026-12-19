import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchCategories, fetchMenu } from "../api/api";
import ItemModal from "../components/ItemModal";
import CartDrawer from "../components/CartDrawer";

export default function MenuPage() {
  const [searchParams] = useSearchParams();
  const tableNumber = searchParams.get("table") || "T1";
  const initialTableCode = searchParams.get("code") || "";
  const openCartParam = searchParams.get("cart") === "open";

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [isVeg, setIsVeg] = useState("");
  const [sort, setSort] = useState("");
  const [viewMode, setViewMode] = useState("grid");

  const [selectedItem, setSelectedItem] = useState(null);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(openCartParam);
  const [toastMsg, setToastMsg] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  function resetIdempotencyKey() {
    setIdempotencyKey(crypto.randomUUID());
  }

  useEffect(() => {
    fetchCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  function loadMenu() {
    setLoading(true);
    setError("");
    fetchMenu({ search, categoryId, isVeg, sort })
      .then((res) => setItems(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadMenu();
  }, [search, categoryId, isVeg, sort]);

  function handleAddToCart(newItem) {
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === newItem.cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === newItem.cartKey
            ? { ...i, quantity: i.quantity + newItem.quantity }
            : i
        );
      }
      return [...prev, newItem];
    });
    resetIdempotencyKey();
    setToastMsg(`Added ${newItem.quantity}x ${newItem.name} to cart`);
    setTimeout(() => setToastMsg(""), 2200);
  }

  const totalCartItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const totalCartPrice = cart.reduce((sum, i) => sum + i.unitTotal * i.quantity, 0);

  return (
    <div className="container">
      <div className="table-banner animate-in">
        <div>
          <span className="table-pill">Table {tableNumber} • QR Dine-In</span>
          <h2
            style={{
              margin: "2px 0 4px",
              fontSize: 28,
              fontFamily: "'Bagel Fat One', cursive",
              letterSpacing: "0.02em",
            }}
          >
            FRESHLY BREWED &amp; MADE TO ORDER
          </h2>
          <div style={{ fontSize: 13, color: "#e5dec2" }}>
            Customize items with add-ons or special notes and send straight to the kitchen.
          </div>
        </div>

        <button className="btn btn-accent" onClick={() => setIsCartOpen(true)}>
          View Cart ({totalCartItems}) • ₹{totalCartPrice}
        </button>
      </div>

      <div className="category-pills">
        <button
          className={`pill-btn ${categoryId === "" ? "active" : ""}`}
          onClick={() => setCategoryId("")}
        >
          All Items
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            className={`pill-btn ${String(categoryId) === String(cat.id) ? "active" : ""}`}
            onClick={() => setCategoryId(String(cat.id))}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="filters-bar">
        <input
          className="input"
          placeholder="Search Cold Coffee, Sandwich, Brownie..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select className="select" value={isVeg} onChange={(e) => setIsVeg(e.target.value)}>
          <option value="">Veg & Non-Veg</option>
          <option value="true">Veg Only</option>
          <option value="false">Non-Veg Only</option>
        </select>

        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="">Sort: Default</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>

        <div className="row-gap">
          <button
            className={`btn btn-sm ${viewMode === "grid" ? "btn-primary" : ""}`}
            onClick={() => setViewMode("grid")}
          >
            Grid
          </button>
          <button
            className={`btn btn-sm ${viewMode === "list" ? "btn-primary" : ""}`}
            onClick={() => setViewMode("list")}
          >
            List
          </button>
        </div>
      </div>

      {loading && (
        <div className="grid">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="card menu-card">
              <div className="skeleton" style={{ height: 185, borderRadius: 0 }} />
              <div className="menu-card-body">
                <div className="skeleton" style={{ height: 14, width: "40%" }} />
                <div className="skeleton" style={{ height: 20, width: "75%" }} />
                <div className="skeleton" style={{ height: 14, width: "90%" }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && items.length === 0 && (
        <div className="empty-state">No menu items match your filters.</div>
      )}

      <div className={viewMode === "grid" ? "grid" : "menu-list"}>
        {!loading &&
          items.map((item, idx) => {
            const availableAddonsCount = (item.addons || []).filter((a) => a.isAvailable).length;

            if (viewMode === "list") {
              return (
                <div key={item.id} className="card menu-list-card animate-in">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} />
                  ) : (
                    <div
                      style={{
                        width: 96,
                        height: 84,
                        background: "#ebe4cb",
                        borderRadius: 10,
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <div className="row-gap" style={{ marginBottom: 3 }}>
                      <span className="diet-mark">
                        <span className={`diet-box ${item.isVeg ? "" : "nonveg"}`}>
                          <span className="diet-dot" />
                        </span>
                      </span>
                      <strong>{item.name}</strong>
                      <span className="muted">({item.category?.name})</span>
                    </div>
                    <div className="muted">{item.description}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>
                      ₹{item.price}
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setSelectedItem(item)}
                    >
                      {availableAddonsCount > 0 ? "Customize +" : "Add +"}
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={item.id}
                className="card menu-card animate-in"
                style={{ animationDelay: `${Math.min(idx * 45, 300)}ms` }}
              >
                <div className="menu-img-wrap">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} />
                  ) : (
                    <div
                      style={{
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--muted)",
                      }}
                    >
                      No Image
                    </div>
                  )}
                  {availableAddonsCount > 0 && (
                    <span className="addon-chip">{availableAddonsCount} add-ons</span>
                  )}
                </div>

                <div className="menu-card-body">
                  <div className="row-between">
                    <span className="diet-mark">
                      <span className={`diet-box ${item.isVeg ? "" : "nonveg"}`}>
                        <span className="diet-dot" />
                      </span>
                      {item.isVeg ? "Veg" : "Non-Veg"}
                    </span>
                    <span className="muted">{item.category?.name}</span>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: 16 }}>{item.name}</div>
                  <div className="muted" style={{ flex: 1 }}>
                    {item.description}
                  </div>

                  <div className="row-between" style={{ marginTop: 8 }}>
                    <strong style={{ fontSize: 16 }}>₹{item.price}</strong>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setSelectedItem(item)}
                    >
                      {availableAddonsCount > 0 ? "Customize +" : "Add +"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      {toastMsg && <div className="toast">{toastMsg}</div>}

      {totalCartItems > 0 && (
        <div className="bottom-cart-bar" onClick={() => setIsCartOpen(true)}>
          <span>
            <strong>{totalCartItems}</strong> {totalCartItems === 1 ? "item" : "items"} in cart •{" "}
            <strong>₹{totalCartPrice}</strong>
          </span>
          <strong style={{ color: "#fed7aa" }}>View Cart →</strong>
        </div>
      )}

      <ItemModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        tableNumber={tableNumber}
        initialTableCode={initialTableCode}
        cart={cart}
        setCart={(updater) => {
          setCart(updater);
          resetIdempotencyKey();
        }}
        idempotencyKey={idempotencyKey}
        resetIdempotencyKey={resetIdempotencyKey}
        onRefreshMenu={loadMenu}
      />
    </div>
  );
}
