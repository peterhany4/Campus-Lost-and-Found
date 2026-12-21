import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, ITEM_CATEGORIES } from "../api";
import { CheckCircleIcon, MapPinIcon, PlusIcon } from "../components/Icons";

export default function MyDashboard() {
  const [tab, setTab] = useState("items");
  const [myItems, setMyItems] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [itemsRes, claimsRes] = await Promise.all([
        apiRequest("/api/items/mine"),
        apiRequest("/api/claims/my"),
      ]);
      setMyItems(itemsRes);
      setMyClaims(claimsRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function startEdit(item) {
    setEditingId(item.id);
    setEditForm({
      title: item.title,
      description: item.description,
      location: item.location,
      category: item.category,
    });
  }

  async function saveEdit(itemId) {
    setError("");
    try {
      await apiRequest(`/api/items/${itemId}`, {
        method: "PATCH",
        body: editForm,
      });
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleStatus(item) {
    const nextStatus = item.status === "ACTIVE" ? "RECOVERED" : "ACTIVE";
    try {
      await apiRequest(`/api/items/${item.id}`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteItem(itemId) {
    if (!window.confirm("Delete this item and its uploaded photo?")) return;
    try {
      await apiRequest(`/api/items/${itemId}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const activeItems = myItems.filter((i) => i.status === "ACTIVE").length;
  const recoveredItems = myItems.filter((i) => i.status === "RECOVERED").length;
  const pendingClaims = myClaims.filter((c) => c.status === "PENDING").length;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>My Dashboard</h1>
          <p className="muted">Manage your reported items and track the status of your ownership claims.</p>
        </div>
        <Link to="/report" className="btn btn-primary">
          <PlusIcon size={15} />
          Report Item
        </Link>
      </div>

      <div className="stat-strip">
        <div className="card stat-tile">
          <span>My Reports</span>
          <strong>{myItems.length}</strong>
        </div>
        <div className="card stat-tile tone-active">
          <span>Active Items</span>
          <strong>{activeItems}</strong>
        </div>
        <div className="card stat-tile tone-found">
          <span>Recovered</span>
          <strong>{recoveredItems}</strong>
        </div>
        <div className="card stat-tile tone-pending">
          <span>Pending Claims</span>
          <strong>{pendingClaims}</strong>
        </div>
      </div>

      <div className="tabs standalone-tabs">
        <button
          type="button"
          className={`tab ${tab === "items" ? "active" : ""}`}
          onClick={() => setTab("items")}
        >
          My Reported Items ({myItems.length})
        </button>
        <button
          type="button"
          className={`tab ${tab === "claims" ? "active" : ""}`}
          onClick={() => setTab("claims")}
        >
          My Submitted Claims ({myClaims.length})
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card empty-state">Loading dashboard...</div>
      ) : tab === "items" ? (
        myItems.length === 0 ? (
          <div className="card empty-state">
            <h3>You haven't reported any items yet</h3>
            <Link to="/report" className="btn btn-primary">Report Your First Item</Link>
          </div>
        ) : (
          <div className="stack-list">
            {myItems.map((item) => (
              <div key={item.id} className="card row-card">
                <div className="row-thumb">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.title} />
                  ) : (
                    <span>{item.category}</span>
                  )}
                </div>

                <div className="row-main">
                  {editingId === item.id ? (
                    <div className="stack-form">
                      <input
                        className="input"
                        value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      />
                      <div className="two-col">
                        <select
                          className="select"
                          value={editForm.category}
                          onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                        >
                          {ITEM_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        <input
                          className="input"
                          value={editForm.location}
                          onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                        />
                      </div>
                      <textarea
                        className="textarea"
                        rows="2"
                        value={editForm.description}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      />
                      <div className="action-row">
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(item.id)}>
                          Save Changes
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="badge-row">
                        <span className={`badge badge-${item.type}`}>{item.type.toUpperCase()}</span>
                        <span className={`badge badge-${item.status.toLowerCase()}`}>{item.status}</span>
                      </div>
                      <Link to={`/items/${item.id}`} className="row-title">{item.title}</Link>
                      <p className="item-meta">
                        <MapPinIcon size={12} />
                        {item.category} &bull; {item.location}
                      </p>
                      <p className="item-desc">{item.description}</p>
                    </>
                  )}
                </div>

                {editingId !== item.id && (
                  <div className="row-actions">
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(item)}>
                      Edit
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleStatus(item)}>
                      {item.status === "ACTIVE" ? "Mark Recovered" : "Reopen Active"}
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteItem(item.id)}>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : myClaims.length === 0 ? (
        <div className="card empty-state">
          <h3>You haven't submitted any ownership claims yet</h3>
          <Link to="/" className="btn btn-outline">Browse Found Items</Link>
        </div>
      ) : (
        <div className="stack-list">
          {myClaims.map((claim) => (
            <div key={claim.id} className="card row-card">
              <div className="row-thumb">
                {claim.item_image_url ? (
                  <img src={claim.item_image_url} alt={claim.item_title} />
                ) : (
                  <span>{claim.item_category}</span>
                )}
              </div>
              <div className="row-main">
                <div className="badge-row">
                  <span className={`badge badge-${claim.status.toLowerCase()}`}>{claim.status}</span>
                  <span className={`badge badge-${claim.item_status.toLowerCase()}`}>Item: {claim.item_status}</span>
                </div>
                <Link to={`/items/${claim.item_id}`} className="row-title">{claim.item_title}</Link>
                <p className="item-meta">
                  <MapPinIcon size={12} />
                  {claim.item_category} &bull; {claim.item_location}
                </p>
                <p className="proof-text"><strong>Your proof:</strong> {claim.proof_description}</p>
                {claim.status === "APPROVED" && claim.reporter_email && (
                  <div className="alert alert-success compact-alert">
                    <CheckCircleIcon size={15} />
                    <span>
                      Claim approved! Contact <strong>{claim.reporter_name}</strong> at{" "}
                      <a href={`mailto:${claim.reporter_email}`}>{claim.reporter_email}</a> to arrange pickup.
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
