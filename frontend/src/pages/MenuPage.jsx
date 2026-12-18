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

  // Filters
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [isVeg, setIsVeg] = useState("");
  const [sort, setSort] = useState("");

  // Cart & modals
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
      <div className="row-between" style={{ marginBottom: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0 }}>Cafe Menu</h1>
          <div className="muted">Ordering for Table {tableNumber}</div>
        </div>

        <button className="btn btn-primary" onClick={() => setIsCartOpen(true)}>
          Cart ({totalCartItems}) — Rs. {totalCartPrice}
        </button>
      </div>

      {/* Search, Filter & Sort */}
      <div className="filters-bar">
        <input
          className="input"
          placeholder="Search coffee, snacks..."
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
          <option value="">Veg & Non-Veg</option>
          <option value="true">Veg Only</option>
          <option value="false">Non-Veg Only</option>
        </select>

        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="">Sort: Default</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {loading && <div className="card">Loading menu...</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && items.length === 0 && (
        <div className="empty-state">No menu items match your filters.</div>
      )}

      <div className="grid">
        {items.map((item) => (
          <div key={item.id} className="card menu-card">
            {item.imageUrl ? (
              <img src={item.imageUrl} alt={item.name} />
            ) : (
              <div
                style={{
                  height: 170,
                  background: "#ede6dc",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--muted)",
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
                <span className="muted" style={{ fontSize: "0.8rem" }}>
                  {item.category?.name}
                </span>
              </div>

              <h3 style={{ margin: "2px 0" }}>{item.name}</h3>
              <p className="muted" style={{ margin: 0, flex: 1 }}>
                {item.description}
              </p>

              <div className="row-between" style={{ marginTop: 8 }}>
                <strong style={{ fontSize: "1.05rem" }}>Rs. {item.price}</strong>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => setSelectedItem(item)}
                >
                  {item.addons && item.addons.length > 0 ? "Customize & Add" : "Add"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {totalCartItems > 0 && (
        <button
          className="btn btn-primary floating-cart-btn"
          onClick={() => setIsCartOpen(true)}
        >
          View Cart ({totalCartItems}) — Rs. {totalCartPrice}
        </button>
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
