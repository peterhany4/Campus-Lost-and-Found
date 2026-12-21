import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, ITEM_CATEGORIES } from "../api";

export default function BrowseItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  async function fetchItems(filters = {}) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set("q", filters.q);
      if (filters.type) params.set("type", filters.type);
      if (filters.category) params.set("category", filters.category);
      if (filters.status) params.set("status", filters.status);

      const query = params.toString();
      const data = await apiRequest(`/api/items${query ? `?${query}` : ""}`);
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchItems({ q, type, category, status });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, category, status]);

  function handleSearch(e) {
    e.preventDefault();
    fetchItems({ q, type, category, status });
  }

  function clearFilters() {
    setQ("");
    setType("");
    setCategory("");
    setStatus("");
    fetchItems({});
  }

  return (
    <div className="container page">
      <div className="hero-banner">
        <div>
          <h1>Campus Lost &amp; Found</h1>
          <p>Browse reported lost and found items across campus, filter by category, or claim what belongs to you.</p>
        </div>
        <Link to="/report" className="btn btn-primary">
          + Report Lost / Found Item
        </Link>
      </div>

      <form className="filter-bar card" onSubmit={handleSearch}>
        <input
          type="search"
          className="input search-input"
          placeholder="Search by keyword, title, or location..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All Types</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
        <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {ITEM_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="RECOVERED">Recovered</option>
        </select>
        <button type="submit" className="btn btn-primary">Search</button>
        {(q || type || category || status) && (
          <button type="button" className="btn btn-outline" onClick={clearFilters}>
            Clear
          </button>
        )}
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="empty-state card">Loading campus items...</div>
      ) : items.length === 0 ? (
        <div className="empty-state card">
          <h3>No matching items found</h3>
          <p>Try adjusting your search keyword or clearing the filters.</p>
          <button type="button" className="btn btn-outline" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="item-grid">
          {items.map((item) => (
            <Link key={item.id} to={`/items/${item.id}`} className="item-card card">
              <div className="item-thumb">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.title} />
                ) : (
                  <div className="thumb-placeholder">
                    <span>{item.category}</span>
                    <small>No photo</small>
                  </div>
                )}
              </div>
              <div className="item-card-body">
                <div className="badge-row">
                  <span className={`badge badge-${item.type}`}>
                    {item.type.toUpperCase()}
                  </span>
                  <span className={`badge badge-${item.status.toLowerCase()}`}>
                    {item.status}
                  </span>
                </div>
                <h3 className="item-title">{item.title}</h3>
                <p className="item-meta">{item.category} &bull; {item.location}</p>
                <p className="item-desc">{item.description}</p>
                <div className="item-footer">
                  <span>By {item.reporter_name}</span>
                  <span>{new Date(item.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
