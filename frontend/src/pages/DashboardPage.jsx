import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts';
import { useBrand } from '../App.jsx';
import { getDashboard } from '../services/api.jsx';

const SENTIMENT_COLORS = { positive: '#43e97b', neutral: '#f7c948', negative: '#ff6584' };
const SOURCE_COLORS = { twitter: '#1da1f2', instagram: '#e1306c', reddit: '#ff4500', news: '#6c63ff' };
const FALLBACK_COLORS = ['#6c63ff', '#ff6584', '#43e97b', '#f7c948', '#38b2f8'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontSize: 13 }}>
      <div style={{ color: 'var(--muted)', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || 'var(--text)' }}>
          {p.name}: <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  const { activeBrand } = useBrand();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeBrand) return;
    setLoading(true);
    setError('');
    getDashboard(activeBrand._id)
      .then(({ data }) => setData(data))
      .catch(() => setError('Failed to load dashboard data'))
      .finally(() => setLoading(false));
  }, [activeBrand]);

  if (!activeBrand) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📊</div>
        <h3>No brand selected</h3>
        <p>Select a brand from the sidebar to view its dashboard.</p>
      </div>
    );
  }

  if (loading) return <div className="loading-center"><span className="spinner" /> Loading dashboard…</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return null;

  const sentimentData = data.sentimentBreakdown.map((s) => ({
    name: s.label,
    value: s.count,
  }));

  const sourceData = data.sourceBreakdown.map((s) => ({
    name: s.label,
    value: s.count,
  }));

  // Fill in missing days for last 30 days
  const today = new Date();
  const dayMap = {};
  (data.mentionsPerDay || []).forEach((d) => { dayMap[d.date] = d.count; });
  const last30 = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    last30.push({ date: key.slice(5), count: dayMap[key] || 0 });
  }

  const sentimentTotal = sentimentData.reduce((a, b) => a + b.value, 0) || 1;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">{activeBrand.name} · Overview</div>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total Mentions</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>{data.total.toLocaleString()}</div>
        </div>
        {data.sentimentBreakdown.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: SENTIMENT_COLORS[s.label] || 'var(--text)' }}>
              {s.count.toLocaleString()}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
              {((s.count / sentimentTotal) * 100).toFixed(1)}%
            </div>
          </div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="chart-grid">
        <div className="card">
          <div className="card-title">Sentiment Breakdown</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={sentimentData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                {sentimentData.map((entry, i) => (
                  <Cell key={i} fill={SENTIMENT_COLORS[entry.name] || FALLBACK_COLORS[i]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-title">Source Breakdown</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={sourceData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--muted)', fontSize: 11 }} />
              <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" name="mentions" radius={[4, 4, 0, 0]}>
                {sourceData.map((entry, i) => (
                  <Cell key={i} fill={SOURCE_COLORS[entry.name] || FALLBACK_COLORS[i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Mentions per day */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Mentions Per Day — Last 30 Days</div>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={last30} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="date" tick={{ fill: 'var(--muted)', fontSize: 10 }} interval={4} />
            <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="count" name="mentions" stroke="var(--accent)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Top Tags */}
      {data.topTags.length > 0 && (
        <div className="card">
          <div className="card-title">Top Tags</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
            {data.topTags.map((t) => (
              <span key={t.tag} style={{
                background: 'var(--surface2)',
                border: '1px solid var(--border)',
                borderRadius: 20,
                padding: '4px 12px',
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}>
                <span style={{ color: 'var(--muted)' }}>#</span>{t.tag}
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontSize: 11, fontWeight: 700 }}>
                  {t.count}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
