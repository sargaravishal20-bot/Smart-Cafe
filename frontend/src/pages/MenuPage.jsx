import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchCategories, fetchMenu } from "../api/api";
import ItemModal from "../components/ItemModal";
import CartDrawer from "../components/CartDrawer";

export default function MenuPage() {
  const [searchParams] = useSearchParams();
  const tableNumber = searchParams.get("table") || "T1";

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [isVeg, setIsVeg] = useState("");
  const [sort, setSort] = useState("");

  const [selectedItem, setSelectedItem] = useState(null);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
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
  }

  const totalCartItems = cart.reduce((sum, i) => sum + i.quantity, 0);
  const totalCartPrice = cart.reduce((sum, i) => sum + i.unitTotal * i.quantity, 0);

  return (
    <div className="container">
      <div className="row-between" style={{ marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0 }}>Menu — Table {tableNumber}</h2>
          <div className="muted">Browse items, select add-ons, and place your order</div>
        </div>

        <button className="btn btn-primary" onClick={() => setIsCartOpen(true)}>
          Cart ({totalCartItems}) — ₹{totalCartPrice}
        </button>
      </div>

      <div className="filters-bar">
        <input
          className="input"
          placeholder="Search menu..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="select"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select className="select" value={isVeg} onChange={(e) => setIsVeg(e.target.value)}>
          <option value="">All (Veg & Non-Veg)</option>
          <option value="true">Veg Only</option>
          <option value="false">Non-Veg Only</option>
        </select>

        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="">Sort by</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {loading && <div className="card">Loading menu...</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && items.length === 0 && (
        <div className="empty-state">No menu items found.</div>
      )}

      <div className="grid">
        {items.map((item) => (
          <div key={item.id} className="card menu-card">
            {item.imageUrl ? (
              <img src={item.imageUrl} alt={item.name} />
            ) : (
              <div
                style={{
                  height: 160,
                  background: "#e5e7eb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#6b7280",
                }}
              >
                No Image
              </div>
            )}

            <div className="menu-card-body">
              <div className="row-between">
                <span className={`badge ${item.isVeg ? "badge-veg" : "badge-nonveg"}`}>
                  {item.isVeg ? "Veg" : "Non-Veg"}
                </span>
                <span className="muted">{item.category?.name}</span>
              </div>

              <div style={{ fontWeight: 700, fontSize: 15 }}>{item.name}</div>
              <div className="muted" style={{ flex: 1 }}>
                {item.description}
              </div>

              <div className="row-between" style={{ marginTop: 6 }}>
                <strong>₹{item.price}</strong>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => setSelectedItem(item)}
                >
                  {item.addons && item.addons.length > 0 ? "Customize" : "Add"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <ItemModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        tableNumber={tableNumber}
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
