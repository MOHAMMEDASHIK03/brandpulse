import React, { useState, useRef } from 'react';
import { useBrand } from '../App.jsx';
import { bulkImport } from '../services/api.jsx';

function parseCSV(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line) => {
    const vals = [];
    let cur = '';
    let inQuotes = false;
    for (const ch of line) {
      if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === ',' && !inQuotes) { vals.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    vals.push(cur.trim());
    const obj = {};
    headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
    return obj;
  });
}

function normalizeRecord(raw, brandId) {
  return {
    brandId: raw.brandId || brandId || '',
    source: ['twitter', 'instagram', 'reddit', 'news'].includes(raw.source) ? raw.source : 'news',
    author: raw.author || '',
    body: raw.body || raw.text || raw.content || '',
    url: raw.url || `https://import.local/${Date.now()}-${Math.random().toString(36).slice(2)}`,
    posted_at: raw.posted_at || raw.date || raw.createdAt || new Date().toISOString(),
    sentiment: ['positive', 'neutral', 'negative'].includes(raw.sentiment) ? raw.sentiment : 'neutral',
    tags: raw.tags ? (Array.isArray(raw.tags) ? raw.tags : raw.tags.split(',').map((t) => t.trim()).filter(Boolean)) : [],
  };
}

export default function ImportPage() {
  const { activeBrand } = useBrand();
  const fileRef = useRef();
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [rawRecords, setRawRecords] = useState([]);

  const processFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        let records;
        if (file.name.endsWith('.json')) {
          records = JSON.parse(text);
          if (!Array.isArray(records)) records = [records];
        } else if (file.name.endsWith('.csv')) {
          records = parseCSV(text);
        } else {
          setError('Only .json and .csv files are supported');
          return;
        }
        setRawRecords(records);
        setPreview({ count: records.length, fileName: file.name });
        setResult(null);
        setError('');
      } catch (err) {
        setError('Failed to parse file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    processFile(file);
  };

  const handleFileInput = (e) => processFile(e.target.files[0]);

  const handleImport = async () => {
    if (!rawRecords.length) return;
    if (!activeBrand) return setError('Please select an active brand first');
    setLoading(true);
    setError('');
    try {
      const normalized = rawRecords.map((r) => normalizeRecord(r, activeBrand._id));
      const { data } = await bulkImport(normalized);
      setResult(data);
      setRawRecords([]);
      setPreview(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Import Mentions</div>
          <div className="page-subtitle">Bulk import from JSON or CSV</div>
        </div>
      </div>

      {!activeBrand && (
        <div className="alert alert-info">⚠️ Select an active brand from the sidebar before importing.</div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {/* Dropzone */}
      <div
        className={`dropzone${dragging ? ' active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        style={{ marginBottom: 20 }}
      >
        <input ref={fileRef} type="file" accept=".json,.csv" style={{ display: 'none' }} onChange={handleFileInput} />
        <div className="dropzone-icon">📂</div>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Drop a file here or click to browse</div>
        <div style={{ color: 'var(--muted)', fontSize: 13 }}>Supports JSON array or CSV with headers</div>
      </div>

      {/* Format hint */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Expected Format</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>JSON Array</div>
            <pre style={{ background: 'var(--bg)', padding: 12, borderRadius: 6, fontSize: 11, overflow: 'auto', color: 'var(--text)', border: '1px solid var(--border)' }}>{`[
  {
    "source": "twitter",
    "author": "user123",
    "body": "Great product!",
    "url": "https://...",
    "sentiment": "positive",
    "tags": ["product"],
    "posted_at": "2024-01-15"
  }
]`}</pre>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>CSV (with headers)</div>
            <pre style={{ background: 'var(--bg)', padding: 12, borderRadius: 6, fontSize: 11, overflow: 'auto', color: 'var(--text)', border: '1px solid var(--border)' }}>{`source,author,body,url,sentiment,tags,posted_at
twitter,user1,"Great!",https://...,positive,"product,quality",2024-01-15
reddit,user2,"Needs work",https://...,negative,bug,2024-01-16`}</pre>
          </div>
        </div>
      </div>

      {/* Preview */}
      {preview && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-title">Ready to Import</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div>
              <div style={{ fontSize: 32, fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>
                {preview.count.toLocaleString()}
              </div>
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>records in <strong>{preview.fileName}</strong></div>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" onClick={() => { setPreview(null); setRawRecords([]); }}>
                ✕ Cancel
              </button>
              <button className="btn btn-primary" onClick={handleImport} disabled={loading || !activeBrand}>
                {loading ? <><span className="spinner" /> Importing…</> : `📥 Import to ${activeBrand?.name || 'brand'}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div>
          <div className="alert alert-success" style={{ marginBottom: 16 }}>
            ✅ Import complete — {result.total.toLocaleString()} records processed
          </div>
          <div className="result-cards">
            <div className="result-card result-added">
              <div className="label">Added</div>
              <div className="value" style={{ color: 'var(--positive)' }}>{result.added.toLocaleString()}</div>
            </div>
            <div className="result-card result-skipped">
              <div className="label">Skipped (Dupe)</div>
              <div className="value" style={{ color: 'var(--neutral)' }}>{result.skipped.toLocaleString()}</div>
            </div>
            <div className="result-card result-failed">
              <div className="label">Failed</div>
              <div className="value" style={{ color: 'var(--negative)' }}>{result.failed.toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
