import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, ITEM_CATEGORIES } from "../api";
import { UploadIcon } from "../components/Icons";

export default function ReportItem() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("found");
  const [category, setCategory] = useState(ITEM_CATEGORIES[0]);
  const [location, setLocation] = useState("");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleFileChange(e) {
    setError("");
    const picked = e.target.files?.[0] || null;
    if (!picked) {
      setFile(null);
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(picked.type)) {
      setError("Only JPEG, PNG, and WebP images are allowed.");
      e.target.value = "";
      return;
    }
    if (picked.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setFile(picked);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("type", type);
      formData.append("category", category);
      formData.append("location", location);
      if (file) {
        formData.append("image", file);
      }

      const created = await apiRequest("/api/items", {
        method: "POST",
        body: formData,
      });
      navigate(`/items/${created.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container page narrow-page">
      <div className="card form-card">
        <h1>Report Lost or Found Item</h1>
        <p className="muted">
          New reports are published immediately with status <strong>ACTIVE</strong>. You may attach one optional photo (JPEG, PNG, or WebP, max 5 MB).
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="stack-form">
          <div className="two-col">
            <label className="label">
              Type
              <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="found">Found Item</option>
                <option value="lost">Lost Item</option>
              </select>
            </label>

            <label className="label">
              Category
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="label">
            Item Title
            <input
              type="text"
              className="input"
              required
              placeholder="e.g., Silver USB-C Laptop Charger"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <label className="label">
            Location
            <input
              type="text"
              className="input"
              required
              placeholder="e.g., Main Library — 2nd Floor"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </label>

          <label className="label">
            Description
            <textarea
              className="textarea"
              rows="4"
              required
              placeholder="Add helpful details without exposing private claim-verification clues if you found it..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <div className="label">
            Optional Photo (JPEG / PNG / WebP, max 5 MB)
            {!previewUrl ? (
              <div className="dropzone">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                />
                <UploadIcon size={24} />
                <strong>Click or drop an item photo here</strong>
                <small>JPEG, PNG, or WebP &bull; Maximum 5 MB</small>
              </div>
            ) : (
              <div className="preview-box">
                <div className="preview-info">
                  <img src={previewUrl} alt="Preview" />
                  <div className="preview-meta">
                    <strong>{file?.name}</strong>
                    <span>{((file?.size || 0) / 1024).toFixed(0)} KB</span>
                  </div>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setFile(null)}>
                  Remove
                </button>
              </div>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? "Publishing..." : "Publish Report"}
          </button>
        </form>
      </div>
    </div>
  );
}
