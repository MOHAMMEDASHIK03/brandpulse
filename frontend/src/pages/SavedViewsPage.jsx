import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBrand } from '../App.jsx';
import { getViews, deleteView } from '../services/api.jsx';

export default function SavedViewsPage() {
  const { activeBrand } = useBrand();
  const [views, setViews] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    if (!activeBrand) return;
    setLoading(true);
    try {
      const { data } = await getViews(activeBrand._id);
      setViews(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [activeBrand]);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this saved view?')) return;
    try {
      await deleteView(id);
      load();
    } catch {}
  };

  const handleApply = (view) => {
    // Encode filters into query string and navigate to mentions
    const params = new URLSearchParams();
    const f = view.filters || {};
    Object.entries(f).forEach(([k, v]) => {
      if (v && typeof v !== 'object') params.set(k, v);
    });
    navigate('/mentions');
    // Store in sessionStorage so MentionsPage can pick it up
    sessionStorage.setItem('applyFilters', JSON.stringify(view.filters));
  };

  const formatFilters = (filters) => {
    if (!filters) return 'No filters';
    const parts = [];
    if (filters.source) parts.push(`source: ${filters.source}`);
    if (filters.sentiment) parts.push(`sentiment: ${filters.sentiment}`);
    if (filters.tag) parts.push(`tag: ${filters.tag}`);
    if (filters.search) parts.push(`search: "${filters.search}"`);
    if (filters.startDate) parts.push(`from: ${filters.startDate}`);
    if (filters.endDate) parts.push(`to: ${filters.endDate}`);
    return parts.join(' · ') || 'No filters';
  };

  if (!activeBrand) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🔖</div>
        <h3>No brand selected</h3>
        <p>Select a brand from the sidebar to view its saved views.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Saved Views</div>
          <div className="page-subtitle">{activeBrand.name} · {views.length} saved view{views.length !== 1 ? 's' : ''}</div>
        </div>
      </div>

      <div className="alert alert-info" style={{ marginBottom: 20 }}>
        💡 To save a view, go to <strong>Mentions</strong>, apply your filters, and click <strong>"Save Filters"</strong>.
      </div>

      {loading ? (
        <div className="loading-center"><span className="spinner" /> Loading views…</div>
      ) : views.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔖</div>
          <h3>No saved views</h3>
          <p>Go to Mentions, apply filters, and click "Save Filters" to create a view.</p>
        </div>
      ) : (
        <div className="views-list">
          {views.map((v) => (
            <div className="view-item" key={v._id} onClick={() => handleApply(v)}>
              <div style={{ flex: 1 }}>
                <div className="view-name">{v.name}</div>
                <div className="view-filters">{formatFilters(v.filters)}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
                  Created {new Date(v.createdAt).toLocaleDateString()}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={(e) => { e.stopPropagation(); handleApply(v); }}
                >
                  ▶ Apply
                </button>
                <button
                  className="btn btn-danger btn-sm btn-icon"
                  onClick={(e) => handleDelete(v._id, e)}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
