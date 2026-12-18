import { useEffect, useState } from "react";
import {
  addAddon,
  createCategory,
  createMenuItem,
  deleteAddon,
  deleteCategory,
  deleteMenuItem,
  fetchCategories,
  fetchMenu,
  updateMenuItem,
} from "../api/api";

export default function AdminPage() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // New Category form
  const [catName, setCatName] = useState("");

  // New Menu Item form
  const [newItem, setNewItem] = useState({
    name: "",
    description: "",
    price: "",
    imageUrl: "",
    categoryId: "",
    isVeg: true,
  });

  // Inline Edit state for an item
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", description: "", price: "", imageUrl: "" });

  // Inline Add-on form per item
  const [addonForm, setAddonForm] = useState({ menuItemId: null, name: "", price: "" });

  function loadAll() {
    setLoading(true);
    setError("");
    Promise.all([fetchCategories(), fetchMenu({ includeUnavailable: true })])
      .then(([catRes, menuRes]) => {
        const cats = catRes.data || [];
        setCategories(cats);
        setItems(menuRes.data || []);
        if (cats.length > 0 && !newItem.categoryId) {
          setNewItem((prev) => ({ ...prev, categoryId: String(cats[0].id) }));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreateCategory(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await createCategory({ name: catName });
      setCatName("");
      setMessage("Category created.");
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteCategory(id) {
    setError("");
    setMessage("");
    try {
      await deleteCategory(id);
      setMessage("Category deleted.");
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateItem(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await createMenuItem({
        ...newItem,
        price: Number(newItem.price),
        categoryId: Number(newItem.categoryId),
      });
      setNewItem({
        name: "",
        description: "",
        price: "",
        imageUrl: "",
        categoryId: categories[0] ? String(categories[0].id) : "",
        isVeg: true,
      });
      setMessage("Menu item added.");
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleAvailable(item) {
    setError("");
    try {
      await updateMenuItem(item.id, { isAvailable: !item.isAvailable });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(item) {
    setEditingId(item.id);
    setEditForm({
      name: item.name,
      description: item.description,
      price: String(item.price),
      imageUrl: item.imageUrl || "",
    });
  }

  async function saveEdit(id) {
    setError("");
    try {
      await updateMenuItem(id, {
        name: editForm.name,
        description: editForm.description,
        price: Number(editForm.price),
        imageUrl: editForm.imageUrl,
      });
      setEditingId(null);
      setMessage("Menu item updated.");
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteItem(id) {
    setError("");
    try {
      await deleteMenuItem(id);
      setMessage("Menu item deleted (historical orders preserved).");
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddAddon(e, menuItemId) {
    e.preventDefault();
    setError("");
    try {
      await addAddon(menuItemId, {
        name: addonForm.name,
        price: Number(addonForm.price),
      });
      setAddonForm({ menuItemId: null, name: "", price: "" });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteAddon(addonId) {
    setError("");
    try {
      await deleteAddon(addonId);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container">
      <h1 style={{ marginTop: 0 }}>Menu Management</h1>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {/* Categories Section */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Categories</h3>
        <form onSubmit={handleCreateCategory} className="row-gap" style={{ marginBottom: 12 }}>
          <input
            className="input"
            style={{ maxWidth: 260 }}
            placeholder="New category name"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Add Category
          </button>
        </form>

        <div className="row-gap">
          {categories.map((cat) => (
            <span
              key={cat.id}
              className="row-gap"
              style={{
                padding: "4px 10px",
                border: "1px solid var(--border)",
                borderRadius: 8,
              }}
            >
              {cat.name}
              <button
                className="btn btn-sm btn-danger"
                style={{ padding: "1px 6px" }}
                onClick={() => handleDeleteCategory(cat.id)}
              >
                x
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Add New Menu Item */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Add New Menu Item</h3>
        <form onSubmit={handleCreateItem}>
          <div className="grid">
            <div className="field">
              <label>Item Name</label>
              <input
                className="input"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label>Price (Rs.)</label>
              <input
                className="input"
                type="number"
                min="1"
                step="0.5"
                value={newItem.price}
                onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label>Category</label>
              <select
                className="select"
                value={newItem.categoryId}
                onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })}
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Diet Type</label>
              <select
                className="select"
                value={String(newItem.isVeg)}
                onChange={(e) => setNewItem({ ...newItem, isVeg: e.target.value === "true" })}
              >
                <option value="true">Veg</option>
                <option value="false">Non-Veg</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>Description</label>
            <input
              className="input"
              value={newItem.description}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            />
          </div>

          <div className="field">
            <label>Image URL (optional)</label>
            <input
              className="input"
              value={newItem.imageUrl}
              onChange={(e) => setNewItem({ ...newItem, imageUrl: e.target.value })}
              placeholder="https://..."
            />
          </div>

          <button type="submit" className="btn btn-primary">
            Create Menu Item
          </button>
        </form>
      </div>

      {/* Menu Items List */}
      <h3>Existing Menu Items ({items.length})</h3>
      {loading && <div className="card">Loading items...</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {items.map((item) => (
          <div key={item.id} className="card">
            {editingId === item.id ? (
              <div>
                <div className="grid">
                  <div className="field">
                    <label>Name</label>
                    <input
                      className="input"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Price (Rs.)</label>
                    <input
                      className="input"
                      type="number"
                      value={editForm.price}
                      onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Description</label>
                  <input
                    className="input"
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Image URL</label>
                  <input
                    className="input"
                    value={editForm.imageUrl}
                    onChange={(e) => setEditForm({ ...editForm, imageUrl: e.target.value })}
                  />
                </div>
                <div className="row-gap">
                  <button className="btn btn-primary btn-sm" onClick={() => saveEdit(item.id)}>
                    Save Changes
                  </button>
                  <button className="btn btn-sm" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="row-between" style={{ flexWrap: "wrap" }}>
                  <div>
                    <strong>{item.name}</strong> — Rs. {item.price}{" "}
                    <span className="muted">({item.category?.name})</span>
                    {!item.isAvailable && (
                      <span className="badge status-CANCELLED" style={{ marginLeft: 8 }}>
                        Disabled
                      </span>
                    )}
                    <div className="muted">{item.description}</div>
                  </div>

                  <div className="row-gap">
                    <button
                      className={`btn btn-sm ${item.isAvailable ? "" : "btn-success"}`}
                      onClick={() => handleToggleAvailable(item)}
                    >
                      {item.isAvailable ? "Disable" : "Enable"}
                    </button>
                    <button className="btn btn-sm" onClick={() => startEdit(item)}>
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteItem(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Add-ons management for this item */}
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: "1px solid var(--border)",
                  }}
                >
                  <div className="row-gap" style={{ marginBottom: 6 }}>
                    <span className="muted" style={{ fontSize: "0.84rem" }}>
                      Add-ons:
                    </span>
                    {(item.addons || []).map((addon) => (
                      <span
                        key={addon.id}
                        className="row-gap"
                        style={{
                          fontSize: "0.82rem",
                          padding: "2px 8px",
                          background: "#f6f1ea",
                          borderRadius: 6,
                        }}
                      >
                        {addon.name} (+Rs. {addon.price})
                        <button
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "var(--red)",
                            cursor: "pointer",
                            fontWeight: 700,
                          }}
                          onClick={() => handleDeleteAddon(addon.id)}
                        >
                          x
                        </button>
                      </span>
                    ))}

                    <button
                      className="btn btn-sm"
                      onClick={() =>
                        setAddonForm({ menuItemId: item.id, name: "", price: "" })
                      }
                    >
                      + Add-on
                    </button>
                  </div>

                  {addonForm.menuItemId === item.id && (
                    <form
                      onSubmit={(e) => handleAddAddon(e, item.id)}
                      className="row-gap"
                      style={{ marginTop: 8 }}
                    >
                      <input
                        className="input"
                        style={{ maxWidth: 180 }}
                        placeholder="Add-on name"
                        value={addonForm.name}
                        onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })}
                        required
                      />
                      <input
                        className="input"
                        style={{ maxWidth: 110 }}
                        type="number"
                        min="0"
                        placeholder="Price"
                        value={addonForm.price}
                        onChange={(e) => setAddonForm({ ...addonForm, price: e.target.value })}
                        required
                      />
                      <button type="submit" className="btn btn-primary btn-sm">
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setAddonForm({ menuItemId: null, name: "", price: "" })}
                      >
                        Cancel
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
