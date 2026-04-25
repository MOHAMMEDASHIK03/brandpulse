import React, { useState, useEffect, useCallback } from 'react';
import { useBrand } from '../App.jsx';
import {
  getMentions, createMention, updateMention, deleteMention, exportMentions,
  getViews, createView, deleteView,
} from '../services/api.jsx';

const SOURCES = ['twitter', 'instagram', 'reddit', 'news'];
const SENTIMENTS = ['positive', 'neutral', 'negative'];

function sentimentBadge(s) {
  return <span className={`badge badge-${s}`}>{s}</span>;
}
function sourceBadge(s) {
  return <span className={`badge badge-${s}`}>{s}</span>;
}

// ── Mention Modal (create / edit / view) ─────────────────────────────────────
function MentionModal({ mention, brands, defaultBrandId, onClose, onSaved }) {
  const isView = !!mention && !mention._isNew;
  const [editing, setEditing] = useState(!mention || mention._isNew);
  const [form, setForm] = useState({
    brandId: mention?.brandId || defaultBrandId || '',
    source: mention?.source || 'twitter',
    author: mention?.author || '',
    body: mention?.body || '',
    url: mention?.url || '',
    posted_at: mention?.posted_at ? mention.posted_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
    sentiment: mention?.sentiment || 'neutral',
    tags: (mention?.tags || []).join(', '),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.body.trim() || !form.url.trim()) return setError('Body and URL are required');
    setLoading(true);
    setError('');
    try {
      const payload = {
        ...form,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      if (mention && !mention._isNew) {
        await updateMention(mention._id, payload);
      } else {
        await createMention(payload);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save mention');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this mention?')) return;
    setLoading(true);
    try {
      await deleteMention(mention._id);
      onSaved();
    } catch (err) {
      setError('Failed to delete mention');
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">
            {mention?._isNew ? 'New Mention' : editing ? 'Edit Mention' : 'Mention Detail'}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            {!mention?._isNew && !editing && (
              <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>✏️ Edit</button>
            )}
            <button className="btn btn-secondary btn-sm btn-icon" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="modal-body">
          {error && <div className="alert alert-error">{error}</div>}

          {!editing && mention ? (
            // View mode
            <div>
              <div className="detail-meta">
                {sourceBadge(mention.source)}
                {sentimentBadge(mention.sentiment)}
                <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                  {mention.author && `@${mention.author} · `}
                  {mention.posted_at ? new Date(mention.posted_at).toLocaleDateString() : ''}
                </span>
              </div>
              <div className="mention-detail-body">{mention.body}</div>
              {mention.tags?.length > 0 && (
                <div className="tags" style={{ marginBottom: 10 }}>
                  {mention.tags.map((t) => <span className="tag" key={t}>#{t}</span>)}
                </div>
              )}
              <a href={mention.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, wordBreak: 'break-all' }}>
                🔗 {mention.url}
              </a>
            </div>
          ) : (
            // Edit / create mode
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Brand *</label>
                  <select value={form.brandId} onChange={set('brandId')}>
                    <option value="">Select brand</option>
                    {brands.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Source *</label>
                  <select value={form.source} onChange={set('source')}>
                    {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Author</label>
                  <input value={form.author} onChange={set('author')} placeholder="@username" />
                </div>
                <div className="form-group">
                  <label className="form-label">Sentiment *</label>
                  <select value={form.sentiment} onChange={set('sentiment')}>
                    {SENTIMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Body *</label>
                <textarea value={form.body} onChange={set('body')} placeholder="Mention content…" rows={4} />
              </div>
              <div className="form-group">
                <label className="form-label">URL * (unique)</label>
                <input value={form.url} onChange={set('url')} placeholder="https://…" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Posted At</label>
                  <input type="date" value={form.posted_at} onChange={set('posted_at')} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tags (comma-separated)</label>
                  <input value={form.tags} onChange={set('tags')} placeholder="product, quality, launch" />
                </div>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          {mention && !mention._isNew && (
            <button className="btn btn-danger btn-sm" onClick={handleDelete} disabled={loading} style={{ marginRight: 'auto' }}>
              🗑️ Delete
            </button>
          )}
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
          {editing && (
            <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
              {loading ? <span className="spinner" /> : 'Save'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Save View Modal ───────────────────────────────────────────────────────────
function SaveViewModal({ brandId, filters, onClose, onSaved }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!name.trim()) return setError('Name required');
    setLoading(true);
    try {
      await createView({ brandId, name: name.trim(), filters });
      onSaved();
    } catch (err) {
      setError('Failed to save view');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 380 }}>
        <div className="modal-header">
          <span className="modal-title">Save Current Filters</span>
          <button className="btn btn-secondary btn-sm btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-group">
            <label className="form-label">View Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Negative Twitter Mentions" autoFocus />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={loading}>
            {loading ? <span className="spinner" /> : '🔖 Save View'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Mentions Page ────────────────────────────────────────────────────────
const DEFAULT_FILTERS = { source: '', sentiment: '', tag: '', startDate: '', endDate: '', search: '' };

export default function MentionsPage() {
  const { activeBrand, brands } = useBrand();
  const [mentions, setMentions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [savedViews, setSavedViews] = useState([]);
  const [showSaveView, setShowSaveView] = useState(false);
  const [showViews, setShowViews] = useState(false);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: pagination.limit,
        ...(activeBrand ? { brandId: activeBrand._id } : {}),
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      };
      const { data } = await getMentions(params);
      setMentions(data.mentions);
      setPagination(data.pagination);
    } catch (err) {
      setError('Failed to load mentions');
    } finally {
      setLoading(false);
    }
  }, [filters, activeBrand, pagination.limit]);

  useEffect(() => { load(1); }, [filters, activeBrand]);

  const loadViews = async () => {
    if (!activeBrand) return;
    try {
      const { data } = await getViews(activeBrand._id);
      setSavedViews(data);
    } catch {}
  };

  useEffect(() => { if (activeBrand) loadViews(); }, [activeBrand]);

  const setFilter = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const clearFilters = () => setFilters(DEFAULT_FILTERS);

  const applyView = (view) => {
    setFilters({ ...DEFAULT_FILTERS, ...view.filters });
    setShowViews(false);
  };

  const handleDeleteView = async (id, e) => {
    e.stopPropagation();
    try {
      await deleteView(id);
      loadViews();
    } catch {}
  };

  const handleExport = () => {
    const params = {
      ...(activeBrand ? { brandId: activeBrand._id } : {}),
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    };
    exportMentions(params);
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Mentions</div>
          <div className="page-subtitle">
            {pagination.total.toLocaleString()} total
            {activeBrand ? ` · ${activeBrand.name}` : ''}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary btn-sm" onClick={handleExport}>📤 Export CSV</button>
          <button className="btn btn-secondary btn-sm" onClick={() => { setShowViews(!showViews); loadViews(); }}>
            🔖 Views {savedViews.length > 0 && `(${savedViews.length})`}
          </button>
          {activeFilterCount > 0 && (
            <button className="btn btn-secondary btn-sm" onClick={() => setShowSaveView(true)}>
              💾 Save Filters
            </button>
          )}
          <button className="btn btn-primary btn-sm" onClick={() => setModal({ _isNew: true })}>
            + New Mention
          </button>
        </div>
      </div>

      {/* Saved Views Panel */}
      {showViews && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-title">Saved Views</div>
          {savedViews.length === 0 ? (
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>No saved views yet. Apply filters and click "Save Filters".</div>
          ) : (
            <div className="views-list">
              {savedViews.map((v) => (
                <div className="view-item" key={v._id} onClick={() => applyView(v)}>
                  <div>
                    <div className="view-name">{v.name}</div>
                    <div className="view-filters">
                      {Object.entries(v.filters || {}).filter(([, val]) => val).map(([k, val]) => `${k}: ${typeof val === 'object' ? JSON.stringify(val) : val}`).join(' · ') || 'No filters'}
                    </div>
                  </div>
                  <button className="btn btn-danger btn-sm btn-icon" onClick={(e) => handleDeleteView(v._id, e)}>🗑️</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="filter-row">
          <div className="form-group" style={{ maxWidth: 200 }}>
            <label className="form-label">Search</label>
            <input value={filters.search} onChange={setFilter('search')} placeholder="Search mentions…" />
          </div>
          <div className="form-group" style={{ maxWidth: 140 }}>
            <label className="form-label">Source</label>
            <select value={filters.source} onChange={setFilter('source')}>
              <option value="">All sources</option>
              {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ maxWidth: 140 }}>
            <label className="form-label">Sentiment</label>
            <select value={filters.sentiment} onChange={setFilter('sentiment')}>
              <option value="">All sentiments</option>
              {SENTIMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ maxWidth: 140 }}>
            <label className="form-label">Tag</label>
            <input value={filters.tag} onChange={setFilter('tag')} placeholder="e.g. product" />
          </div>
          <div className="form-group" style={{ maxWidth: 150 }}>
            <label className="form-label">From</label>
            <input type="date" value={filters.startDate} onChange={setFilter('startDate')} />
          </div>
          <div className="form-group" style={{ maxWidth: 150 }}>
            <label className="form-label">To</label>
            <input type="date" value={filters.endDate} onChange={setFilter('endDate')} />
          </div>
          {activeFilterCount > 0 && (
            <button className="btn btn-secondary btn-sm" onClick={clearFilters} style={{ alignSelf: 'flex-end', marginBottom: 0 }}>
              ✕ Clear ({activeFilterCount})
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="loading-center"><span className="spinner" /> Loading…</div>
        ) : mentions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💬</div>
            <h3>No mentions found</h3>
            <p>Try adjusting your filters or add some mentions.</p>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Author</th>
                    <th style={{ minWidth: 260 }}>Body</th>
                    <th>Sentiment</th>
                    <th>Tags</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {mentions.map((m) => (
                    <tr key={m._id} onClick={() => setModal(m)}>
                      <td>{sourceBadge(m.source)}</td>
                      <td style={{ color: 'var(--muted)', fontSize: 12 }}>{m.author || '—'}</td>
                      <td className="td-truncate" style={{ maxWidth: 300 }}>{m.body}</td>
                      <td>{sentimentBadge(m.sentiment)}</td>
                      <td>
                        <div className="tags">
                          {(m.tags || []).slice(0, 3).map((t) => <span className="tag" key={t}>{t}</span>)}
                          {m.tags?.length > 3 && <span className="tag">+{m.tags.length - 3}</span>}
                        </div>
                      </td>
                      <td style={{ color: 'var(--muted)', fontSize: 12, whiteSpace: 'nowrap' }}>
                        {m.posted_at ? new Date(m.posted_at).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" onClick={() => load(1)} disabled={pagination.page === 1}>«</button>
              <button className="btn btn-secondary btn-sm" onClick={() => load(pagination.page - 1)} disabled={pagination.page === 1}>‹</button>
              <span className="pagination-info">
                Page {pagination.page} / {pagination.pages} · {pagination.total.toLocaleString()} results
              </span>
              <button className="btn btn-secondary btn-sm" onClick={() => load(pagination.page + 1)} disabled={pagination.page >= pagination.pages}>›</button>
              <button className="btn btn-secondary btn-sm" onClick={() => load(pagination.pages)} disabled={pagination.page >= pagination.pages}>»</button>
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      {modal && (
        <MentionModal
          mention={modal}
          brands={brands}
          defaultBrandId={activeBrand?._id}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(pagination.page); }}
        />
      )}

      {showSaveView && activeBrand && (
        <SaveViewModal
          brandId={activeBrand._id}
          filters={filters}
          onClose={() => setShowSaveView(false)}
          onSaved={() => { setShowSaveView(false); loadViews(); }}
        />
      )}
    </div>
  );
}
