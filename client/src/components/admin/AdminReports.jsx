import React, { useEffect, useState, useCallback } from 'react';
import { adminGetReports, adminDeleteReport, adminBlockIP } from '../../utils/api';

const formatDate = (d) => new Date(d).toLocaleString();

const AdminReports = () => {
  const [reports, setReports] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState({ status: '', ip: '', active: '' });
  const [message, setMessage] = useState('');

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 50, ...filter };
      Object.keys(params).forEach((k) => !params[k] && delete params[k]);
      const res = await adminGetReports(params);
      setReports(res.data.reports);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      setMessage('Failed to fetch reports');
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete report #${id}?`)) return;
    try {
      await adminDeleteReport(id);
      setMessage(`Report #${id} deleted`);
      fetchReports();
    } catch (err) {
      setMessage('Failed to delete report');
    }
  };

  const handleBlockIP = async (ip) => {
    if (!window.confirm(`Block IP ${ip}?`)) return;
    try {
      await adminBlockIP({ ip_address: ip, reason: 'Blocked from reports panel' });
      setMessage(`IP ${ip} blocked`);
    } catch (err) {
      setMessage('Failed to block IP');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Reports Management</h1>
        <span className="admin-total-badge">{total} total</span>
      </div>

      {message && (
        <div className="admin-message" onClick={() => setMessage('')}>{message} ✕</div>
      )}

      {/* Filters */}
      <div className="admin-filters">
        <select
          value={filter.status}
          onChange={(e) => { setFilter(f => ({ ...f, status: e.target.value })); setPage(1); }}
          className="admin-select"
        >
          <option value="">All Status</option>
          <option value="off">Loadshedding</option>
          <option value="on">Power ON</option>
        </select>
        <input
          type="text"
          placeholder="Filter by IP..."
          value={filter.ip}
          onChange={(e) => { setFilter(f => ({ ...f, ip: e.target.value })); setPage(1); }}
          className="admin-input"
        />
        <select
          value={filter.active}
          onChange={(e) => { setFilter(f => ({ ...f, active: e.target.value })); setPage(1); }}
          className="admin-select"
        >
          <option value="">All Reports</option>
          <option value="true">Active Only</option>
        </select>
        <button className="admin-btn" onClick={fetchReports}>Apply</button>
      </div>

      {loading ? (
        <div className="admin-loading">Loading reports...</div>
      ) : (
        <>
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Status</th>
                  <th>Area</th>
                  <th>District</th>
                  <th>Lat, Lng</th>
                  <th>IP</th>
                  <th>Created</th>
                  <th>Expires</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => {
                  const expired = new Date(r.expires_at) < new Date();
                  return (
                    <tr key={r.id} className={expired ? 'expired-row' : ''}>
                      <td className="mono">#{r.id}</td>
                      <td>
                        <span className={`status-badge ${r.status}`}>
                          {r.status === 'off' ? '⚡ Loadshed' : '✓ ON'}
                        </span>
                      </td>
                      <td>{r.area_name || '—'}</td>
                      <td>{r.district || '—'}</td>
                      <td className="mono small">{parseFloat(r.lat).toFixed(4)}, {parseFloat(r.lng).toFixed(4)}</td>
                      <td className="mono small">{r.ip_address}</td>
                      <td className="small">{formatDate(r.created_at)}</td>
                      <td className={`small ${expired ? 'text-red' : ''}`}>{formatDate(r.expires_at)}</td>
                      <td>
                        <div className="action-btns">
                          <button className="action-btn delete" onClick={() => handleDelete(r.id)} title="Delete">🗑</button>
                          <button className="action-btn block" onClick={() => handleBlockIP(r.ip_address)} title="Block IP">🚫</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {reports.length === 0 && (
                  <tr><td colSpan="9" className="no-data">No reports found</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="admin-pagination">
            <button
              className="page-btn"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
            >← Prev</button>
            <span className="page-info">Page {page} / {totalPages}</span>
            <button
              className="page-btn"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >Next →</button>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminReports;
