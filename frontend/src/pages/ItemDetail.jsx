import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircleIcon,
  ImageIcon,
  MapPinIcon,
  ShieldCheckIcon,
  TagIcon,
  UserIcon,
} from "../components/Icons";

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imgFailed, setImgFailed] = useState(false);

  const [proof, setProof] = useState("");
  const [claimMsg, setClaimMsg] = useState("");
  const [claimErr, setClaimErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError("");
    setImgFailed(false);
    apiRequest(`/api/items/${id}`)
      .then((data) => setItem(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, user]);

  async function handleClaimSubmit(e) {
    e.preventDefault();
    setClaimErr("");
    setClaimMsg("");
    setSubmitting(true);
    try {
      await apiRequest("/api/claims", {
        method: "POST",
        body: { item_id: item.id, proof_description: proof },
      });
      setProof("");
      setClaimMsg("Ownership claim submitted! An admin will review your proof shortly.");
    } catch (err) {
      setClaimErr(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this item and any related claims?")) return;
    try {
      await apiRequest(`/api/items/${item.id}`, { method: "DELETE" });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return <div className="container page"><div className="card empty-state">Loading item details...</div></div>;
  }

  if (error || !item) {
    return (
      <div className="container page">
        <div className="card empty-state">
          <h3>Listing Not Found</h3>
          <p>{error || "This item does not exist."}</p>
          <Link to="/" className="btn btn-primary">Back to Browse Items</Link>
        </div>
      </div>
    );
  }

  const isOwner = user && user.id === item.user_id;
  const isAdmin = user && user.role === "admin";
  const canClaim = user && !isOwner && item.type === "found" && item.status === "ACTIVE";

  return (
    <div className="container page">
      <div className="breadcrumb">
        <Link to="/" className="back-link">
          <ArrowLeftIcon size={15} />
          Back to Browse Items
        </Link>
      </div>

      <div className="detail-grid">
        <div className="card detail-media">
          {item.image_url && !imgFailed ? (
            <img
              src={item.image_url}
              alt={item.title}
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="detail-placeholder">
              <ImageIcon size={36} />
              <span>{item.category}</span>
              <small>No photo uploaded</small>
            </div>
          )}
        </div>

        <div className="card detail-body">
          <div className="badge-row">
            <span className={`badge badge-${item.type}`}>{item.type.toUpperCase()}</span>
            <span className={`badge badge-${item.status.toLowerCase()}`}>{item.status}</span>
          </div>

          <h1>{item.title}</h1>
          <p className="detail-desc">{item.description}</p>

          <dl className="detail-list">
            <div>
              <dt><TagIcon size={12} /> Category</dt>
              <dd>{item.category}</dd>
            </div>
            <div>
              <dt><MapPinIcon size={12} /> Location</dt>
              <dd>{item.location}</dd>
            </div>
            <div>
              <dt><UserIcon size={12} /> Reported By</dt>
              <dd>{item.reporter_name}</dd>
            </div>
            <div>
              <dt><CalendarIcon size={12} /> Date Reported</dt>
              <dd>{new Date(item.created_at).toLocaleString()}</dd>
            </div>
            {item.reporter_email && (
              <div style={{ gridColumn: "1 / -1" }}>
                <dt><CheckCircleIcon size={12} /> Verified Contact Email</dt>
                <dd><a href={`mailto:${item.reporter_email}`}>{item.reporter_email}</a></dd>
              </div>
            )}
          </dl>

          {!item.reporter_email && (
            <div className="privacy-note">
              <ShieldCheckIcon size={16} />
              <span>Reporter email stays private and is revealed only to the owner, admin, or an approved claimant.</span>
            </div>
          )}

          {(isOwner || isAdmin) && (
            <div className="action-row">
              {isOwner && (
                <Link to="/dashboard" className="btn btn-outline">Manage in Dashboard</Link>
              )}
              <button type="button" className="btn btn-danger" onClick={handleDelete}>
                Delete Item
              </button>
            </div>
          )}
        </div>
      </div>

      {canClaim && (
        <div className="card claim-box">
          <h2>Submit Ownership Claim</h2>
          <p className="muted">
            Provide specific identifying details (serial number, stickers, contents, or unique marks) so an admin can verify ownership.
          </p>
          {claimErr && <div className="alert alert-error">{claimErr}</div>}
          {claimMsg && (
            <div className="alert alert-success">
              <CheckCircleIcon size={16} />
              <span>{claimMsg}</span>
            </div>
          )}
          <form onSubmit={handleClaimSubmit} className="stack-form">
            <label className="label">
              Proof of Ownership
              <textarea
                className="textarea"
                rows="4"
                required
                placeholder="Describe unique marks, contents, or identifying details..."
                value={proof}
                onChange={(e) => setProof(e.target.value)}
              />
            </label>
            <div className="action-row">
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Ownership Claim"}
              </button>
            </div>
          </form>
        </div>
      )}

      {!user && item.type === "found" && item.status === "ACTIVE" && (
        <div className="card claim-box">
          <h3>Think this item is yours?</h3>
          <p className="muted">
            <Link to="/auth?mode=login">Log in</Link> or <Link to="/auth?mode=register">create a student account</Link> to submit an ownership claim.
          </p>
        </div>
      )}
    </div>
  );
}
