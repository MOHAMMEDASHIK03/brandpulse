import React, { useState, useEffect } from 'react';
import { useBrand } from '../App.jsx';
import { getBrands, createBrand, updateBrand, deleteBrand } from '../services/api.jsx';

function BrandModal({ brand, onClose, onSaved }) {
  const [name, setName] = useState(brand?.name || '');
  const [keywords, setKeywords] = useState((brand?.keywords || []).join(', '));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!name.trim()) return setError('Brand name is required');
    setLoading(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        keywords: keywords.split(',').map((k) => k.trim()).filter(Boolean),
      };
      if (brand) {
        await updateBrand(brand._id, payload);
        onSaved();
      } else {
        await createBrand(payload);
        onSaved({ seeding: true, brandName: name.trim() });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save brand');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{brand ? 'Edit Brand' : 'New Brand'}</span>
          <button className="btn btn-secondary btn-sm btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-group">
            <label className="form-label">Brand Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Acme Corp" />
          </div>
          <div className="form-group">
            <label className="form-label">Keywords (comma-separated)</label>
            <input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="acme, #acme, acmecorp" />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? <span className="spinner" /> : (brand ? 'Save Changes' : 'Create Brand')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function BrandsPage() {
  const { refreshBrands } = useBrand();
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState('');
  const [seedingBrand, setSeedingBrand] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await getBrands();
      setBrands(data);
    } catch (err) {
      setError('Failed to load brands');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (brand) => {
    if (!window.confirm(`Delete "${brand.name}" and ALL its mentions? This cannot be undone.`)) return;
    try {
      await deleteBrand(brand._id);
      load();
      refreshBrands();
    } catch (err) {
      setError('Failed to delete brand');
    }
  };

  const handleSaved = (info) => {
    setModal(null);
    load();
    refreshBrands();
    if (info?.seeding) {
      setSeedingBrand(info.brandName);
      setTimeout(() => {
        load();
        refreshBrands();
        setSeedingBrand('');
      }, 12000);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Brands</div>
          <div className="page-subtitle">Manage your tracked brands</div>
        </div>
        <button className="btn btn-primary" onClick={() => setModal('new')}>
          + New Brand
        </button>
      </div>

      {seedingBrand && (
        <div className="alert alert-info" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <span className="spinner" />
          <span>✨ <strong>{seedingBrand}</strong> created! Generating ~700 demo mentions — dashboard will populate in ~10 seconds.</span>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-center"><span className="spinner" /> Loading brands…</div>
      ) : brands.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🏷️</div>
          <h3>No brands yet</h3>
          <p>Create your first brand to start tracking mentions.</p>
        </div>
      ) : (
        <div className="brands-grid">
          {brands.map((brand) => (
            <div className="brand-card" key={brand._id}>
              <div className="brand-name">{brand.name}</div>
              <div style={{ color: 'var(--muted)', fontSize: 12 }}>Mentions</div>
              <div className="brand-count">{brand.mentionCount.toLocaleString()}</div>
              <div className="brand-keywords">
                {(brand.keywords || []).map((kw) => (
                  <span className="tag" key={kw}>{kw}</span>
                ))}
                {(!brand.keywords || brand.keywords.length === 0) && (
                  <span style={{ color: 'var(--muted)', fontSize: 12 }}>No keywords</span>
                )}
              </div>
              <div className="brand-actions">
                <button className="btn btn-secondary btn-sm" onClick={() => setModal(brand)} style={{ flex: 1 }}>
                  ✏️ Edit
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(brand)} style={{ flex: 1 }}>
                  🗑️ Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <BrandModal
          brand={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
