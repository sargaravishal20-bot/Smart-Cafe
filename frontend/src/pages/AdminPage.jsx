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
import StaffGate from "../components/StaffGate";

function AdminContent() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [catName, setCatName] = useState("");

  const [newItem, setNewItem] = useState({
    name: "",
    description: "",
    price: "",
    imageUrl: "",
    categoryId: "",
    isVeg: true,
  });

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", description: "", price: "", imageUrl: "" });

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
      setMessage("Menu item deleted.");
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
      <h2 style={{ marginTop: 0 }}>Menu Management</h2>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <h4 style={{ marginTop: 0, marginBottom: 10 }}>Categories</h4>
        <form onSubmit={handleCreateCategory} className="row-gap" style={{ marginBottom: 10 }}>
          <input
            className="input"
            style={{ maxWidth: 240 }}
            placeholder="Category name"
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
                padding: "3px 8px",
                border: "1px solid #d1d5db",
                borderRadius: 4,
              }}
            >
              {cat.name}
              <button
                className="btn btn-sm btn-danger"
                style={{ padding: "1px 5px" }}
                onClick={() => handleDeleteCategory(cat.id)}
              >
                x
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h4 style={{ marginTop: 0, marginBottom: 10 }}>Add New Menu Item</h4>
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
              <label>Price (₹)</label>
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
              <label>Type</label>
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

          <div className="grid">
            <div className="field">
              <label>Description</label>
              <input
                className="input"
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Image URL</label>
              <input
                className="input"
                value={newItem.imageUrl}
                onChange={(e) => setNewItem({ ...newItem, imageUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-sm">
            Create Item
          </button>
        </form>
      </div>

      <h4 style={{ marginBottom: 8 }}>Menu Items ({items.length})</h4>
      {loading && <div className="card">Loading items...</div>}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Price</th>
              <th>Add-ons</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                {editingId === item.id ? (
                  <td colSpan={6}>
                    <div className="grid" style={{ marginBottom: 8 }}>
                      <input
                        className="input"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="Name"
                      />
                      <input
                        className="input"
                        type="number"
                        value={editForm.price}
                        onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                        placeholder="Price"
                      />
                      <input
                        className="input"
                        value={editForm.description}
                        onChange={(e) =>
                          setEditForm({ ...editForm, description: e.target.value })
                        }
                        placeholder="Description"
                      />
                      <input
                        className="input"
                        value={editForm.imageUrl}
                        onChange={(e) => setEditForm({ ...editForm, imageUrl: e.target.value })}
                        placeholder="Image URL"
                      />
                    </div>
                    <div className="row-gap">
                      <button className="btn btn-primary btn-sm" onClick={() => saveEdit(item.id)}>
                        Save
                      </button>
                      <button className="btn btn-sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </td>
                ) : (
                  <>
                    <td>
                      <strong>{item.name}</strong>
                      <div className="muted">{item.description}</div>
                    </td>
                    <td>{item.category?.name}</td>
                    <td>
                      <strong>₹{item.price}</strong>
                    </td>
                    <td>
                      <div className="row-gap">
                        {(item.addons || []).map((addon) => (
                          <span
                            key={addon.id}
                            style={{
                              fontSize: 12,
                              padding: "2px 6px",
                              background: "#f3f4f6",
                              borderRadius: 4,
                            }}
                          >
                            {addon.name} (+₹{addon.price}){" "}
                            <button
                              style={{
                                border: "none",
                                background: "transparent",
                                color: "#b91c1c",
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
                          onClick={() => setAddonForm({ menuItemId: item.id, name: "", price: "" })}
                        >
                          + Add-on
                        </button>
                      </div>

                      {addonForm.menuItemId === item.id && (
                        <form
                          onSubmit={(e) => handleAddAddon(e, item.id)}
                          className="row-gap"
                          style={{ marginTop: 6 }}
                        >
                          <input
                            className="input"
                            style={{ maxWidth: 140 }}
                            placeholder="Add-on name"
                            value={addonForm.name}
                            onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })}
                            required
                          />
                          <input
                            className="input"
                            style={{ maxWidth: 80 }}
                            type="number"
                            min="0"
                            placeholder="Price"
                            value={addonForm.price}
                            onChange={(e) =>
                              setAddonForm({ ...addonForm, price: e.target.value })
                            }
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
                    </td>
                    <td>
                      <span
                        className={`badge ${item.isAvailable ? "badge-veg" : "status-CANCELLED"}`}
                      >
                        {item.isAvailable ? "Available" : "Disabled"}
                      </span>
                    </td>
                    <td>
                      <div className="row-gap">
                        <button
                          className="btn btn-sm"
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
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <StaffGate title="Menu Admin Login">
      <AdminContent />
    </StaffGate>
  );
}
