import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, ITEM_CATEGORIES } from "../api";
import {
  CalendarIcon,
  ImageIcon,
  MapPinIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
  TagIcon,
  UserIcon,
} from "../components/Icons";

export default function BrowseItems() {
  const [items, setItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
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
      if (!query) {
        setAllItems(data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load unfiltered catalog once for accurate overview KPIs & charts
  useEffect(() => {
    apiRequest("/api/items")
      .then((data) => setAllItems(data))
      .catch(() => {});
  }, []);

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

  // Pure client-side stats derived from real database rows
  const stats = useMemo(() => {
    const source = allItems.length > 0 ? allItems : items;
    const total = source.length;
    const foundCount = source.filter((i) => i.type === "found").length;
    const lostCount = source.filter((i) => i.type === "lost").length;
    const activeCount = source.filter((i) => i.status === "ACTIVE").length;
    const recoveredCount = source.filter((i) => i.status === "RECOVERED").length;
    const activeFound = source.filter((i) => i.type === "found" && i.status === "ACTIVE").length;
    const activeLost = source.filter((i) => i.type === "lost" && i.status === "ACTIVE").length;
    const recoveryPct = total > 0 ? Math.round((recoveredCount / total) * 100) : 0;
    const foundPct = total > 0 ? Math.round((foundCount / total) * 100) : 0;

    const categoryCounts = ITEM_CATEGORIES.map((cat) => ({
      name: cat,
      count: source.filter((i) => i.category === cat).length,
    }));
    const maxCatCount = Math.max(1, ...categoryCounts.map((c) => c.count));

    return {
      total,
      foundCount,
      lostCount,
      activeCount,
      recoveredCount,
      activeFound,
      activeLost,
      recoveryPct,
      foundPct,
      categoryCounts,
      maxCatCount,
    };
  }, [allItems, items]);

  const hasFilters = Boolean(q || type || category || status);
  const donutRadius = 38;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutOffset = donutCirc * (1 - stats.recoveryPct / 100);

  return (
    <div className="container page">
      {/* Hero Banner with Live KPIs */}
      <section className="hero-card">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <ShieldCheckIcon size={13} />
            Campus Recovery Hub
          </div>
          <h1>Lost something on campus? Let&rsquo;s get it back to you.</h1>
          <p>
            Search verified lost &amp; found listings, inspect photos, submit ownership proof privately,
            and track every recovery from report to handover.
          </p>
          <div className="hero-actions">
            <Link to="/report" className="btn btn-hero-light">
              <PlusIcon size={15} />
              Report Lost / Found Item
            </Link>
            <button
              type="button"
              className="btn btn-hero-ghost"
              onClick={() => {
                setType("found");
                setStatus("ACTIVE");
              }}
            >
              View Claimable Found Items
            </button>
          </div>
        </div>

        <div className="hero-kpis">
          <div className="hero-kpi">
            <strong>{stats.total}</strong>
            <span>Total Reports</span>
          </div>
          <div className="hero-kpi">
            <strong>{stats.activeFound}</strong>
            <span>Active Found</span>
          </div>
          <div className="hero-kpi">
            <strong>{stats.activeLost}</strong>
            <span>Active Lost</span>
          </div>
          <div className="hero-kpi">
            <strong>{stats.recoveredCount}</strong>
            <span>Recovered</span>
          </div>
        </div>
      </section>

      {/* Live Catalog Analytics / Visualization */}
      {stats.total > 0 && (
        <section className="analytics-grid" aria-label="Campus recovery overview">
          <div className="card viz-card">
            <div className="viz-header">
              <h3>Recovery &amp; Report Split</h3>
              <span className="viz-sub">{stats.activeCount} active &bull; {stats.recoveredCount} recovered</span>
            </div>
            <div className="recovery-widget">
              <div className="donut-wrap">
                <svg width="96" height="96" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r={donutRadius}
                    fill="none"
                    stroke="#e5edf6"
                    strokeWidth="10"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={donutRadius}
                    fill="none"
                    stroke="url(#clfRecoveryGrad)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={donutCirc}
                    strokeDashoffset={donutOffset}
                    style={{ transition: "stroke-dashoffset 0.5s ease" }}
                  />
                  <defs>
                    <linearGradient id="clfRecoveryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#0d9488" />
                      <stop offset="100%" stopColor="#2563eb" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="donut-center">
                  <strong>{stats.recoveryPct}%</strong>
                  <span>Recovered</span>
                </div>
              </div>

              <div className="split-stats">
                <div className="split-labels">
                  <span className="dot-found">Found: {stats.foundCount}</span>
                  <span className="dot-lost">Lost: {stats.lostCount}</span>
                </div>
                <div className="split-bar" role="img" aria-label={`${stats.foundCount} found, ${stats.lostCount} lost`}>
                  <div className="split-seg-found" style={{ width: `${stats.foundPct}%` }} />
                  <div className="split-seg-lost" style={{ width: `${100 - stats.foundPct}%` }} />
                </div>
                <div className="mini-legend">
                  <span>
                    <i className="legend-swatch" style={{ background: "#0d9488" }} />
                    Found ({stats.foundPct}%)
                  </span>
                  <span>
                    <i className="legend-swatch" style={{ background: "#e11d48" }} />
                    Lost ({100 - stats.foundPct}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="card viz-card">
            <div className="viz-header">
              <h3>Items by Category</h3>
              <span className="viz-sub">Click a bar to filter listings</span>
            </div>
            <div className="cat-bars">
              {stats.categoryCounts.map((c) => {
                const isSelected = category === c.name;
                const widthPct = c.count > 0 ? Math.max(12, Math.round((c.count / stats.maxCatCount) * 100)) : 0;
                return (
                  <button
                    key={c.name}
                    type="button"
                    className={`cat-bar-row ${isSelected ? "is-active" : ""}`}
                    onClick={() => setCategory(isSelected ? "" : c.name)}
                    title={`Filter by ${c.name}`}
                  >
                    <div className="cat-bar-meta">
                      <span>{c.name}</span>
                      <span>{c.count}</span>
                    </div>
                    <div className="cat-bar-track">
                      <div className="cat-bar-fill" style={{ width: `${widthPct}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Search & Filter Shell */}
      <form className="card filter-shell" onSubmit={handleSearch}>
        <div className="filter-bar">
          <div className="search-wrap">
            <span className="search-icon"><SearchIcon size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search by keyword, title, or campus location..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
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
          {hasFilters && (
            <button type="button" className="btn btn-outline" onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>

        <div className="chip-row">
          <span className="chip-label">Quick filters:</span>
          <button
            type="button"
            className={`chip ${!hasFilters ? "active" : ""}`}
            onClick={clearFilters}
          >
            All
          </button>
          {ITEM_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={`chip ${category === c ? "active" : ""}`}
              onClick={() => setCategory(category === c ? "" : c)}
            >
              {c}
            </button>
          ))}
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="results-meta">
        <span>
          Showing <strong>{items.length}</strong> {items.length === 1 ? "item" : "items"}
          {hasFilters ? " matching your filters" : " across campus"}
        </span>
      </div>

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
                  <img src={item.image_url} alt={item.title} loading="lazy" />
                ) : (
                  <div className="thumb-placeholder">
                    <ImageIcon size={28} />
                    <span>{item.category}</span>
                    <small>No photo uploaded</small>
                  </div>
                )}
                <div className="thumb-overlay">
                  <span className={`badge badge-glass-${item.type}`}>
                    {item.type.toUpperCase()}
                  </span>
                  <span className={`badge badge-glass-${item.status.toLowerCase()}`}>
                    {item.status}
                  </span>
                </div>
                <span className="thumb-cat-pill">
                  <TagIcon size={11} />
                  {item.category}
                </span>
              </div>

              <div className="item-card-body">
                <h3 className="item-title">{item.title}</h3>
                <p className="item-meta">
                  <MapPinIcon size={13} />
                  {item.location}
                </p>
                <p className="item-desc">{item.description}</p>
                <div className="item-footer">
                  <span>
                    <UserIcon size={12} />
                    {item.reporter_name}
                  </span>
                  <span>
                    <CalendarIcon size={12} />
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
