import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { CheckCircleIcon, UserIcon } from "../components/Icons";

export default function AdminClaims() {
  const [filter, setFilter] = useState("PENDING");
  const [claims, setClaims] = useState([]);
  const [allClaims, setAllClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);

  async function loadClaims(statusFilter = filter) {
    setLoading(true);
    setError("");
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : "";
      const [filtered, full] = await Promise.all([
        apiRequest(`/api/claims${qs}`),
        apiRequest("/api/claims"),
      ]);
      setClaims(filtered);
      setAllClaims(full);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClaims(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function handleDecision(claimId, decision) {
    setError("");
    setMessage("");
    setBusyId(claimId);
    try {
      await apiRequest(`/api/claims/${claimId}`, {
        method: "PATCH",
        body: { decision },
      });
      setMessage(
        decision === "APPROVED"
          ? "Claim approved and item marked RECOVERED."
          : "Claim rejected. Item remains ACTIVE."
      );
      await loadClaims(filter);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const pendingCount = allClaims.filter((c) => c.status === "PENDING").length;
  const approvedCount = allClaims.filter((c) => c.status === "APPROVED").length;
  const rejectedCount = allClaims.filter((c) => c.status === "REJECTED").length;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Admin Claim Review</h1>
          <p className="muted">Review ownership proof descriptions. Approving a claim marks the item as <strong>RECOVERED</strong> in a single transaction.</p>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab ${filter === "PENDING" ? "active" : ""}`}
            onClick={() => setFilter("PENDING")}
          >
            Pending ({pendingCount})
          </button>
          <button
            type="button"
            className={`tab ${filter === "" ? "active" : ""}`}
            onClick={() => setFilter("")}
          >
            All Claims ({allClaims.length})
          </button>
        </div>
      </div>

      <div className="stat-strip">
        <div className="card stat-tile">
          <span>Total Claims</span>
          <strong>{allClaims.length}</strong>
        </div>
        <div className="card stat-tile tone-pending">
          <span>Pending Review</span>
          <strong>{pendingCount}</strong>
        </div>
        <div className="card stat-tile tone-success">
          <span>Approved</span>
          <strong>{approvedCount}</strong>
        </div>
        <div className="card stat-tile tone-danger">
          <span>Rejected</span>
          <strong>{rejectedCount}</strong>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && (
        <div className="alert alert-success">
          <CheckCircleIcon size={16} />
          <span>{message}</span>
        </div>
      )}

      {loading ? (
        <div className="card empty-state">Loading claims...</div>
      ) : claims.length === 0 ? (
        <div className="card empty-state">
          <h3>No {filter ? filter.toLowerCase() : ""} claims found</h3>
          <p>You're all caught up.</p>
        </div>
      ) : (
        <div className="stack-list">
          {claims.map((claim) => (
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
                  <UserIcon size={12} />
                  Claimant: <strong>{claim.claimant_name}</strong> ({claim.claimant_email}) &bull; Reporter: {claim.reporter_name}
                </p>
                <p className="proof-text"><strong>Proof Submitted:</strong> {claim.proof_description}</p>
              </div>

              {claim.status === "PENDING" && (
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={busyId === claim.id}
                    onClick={() => handleDecision(claim.id, "APPROVED")}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busyId === claim.id}
                    onClick={() => handleDecision(claim.id, "REJECTED")}
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
