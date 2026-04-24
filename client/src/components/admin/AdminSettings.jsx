import React, { useEffect, useState } from 'react';
import { adminGetSettings, adminUpdateSettings, adminGetBlockedIPs, adminBlockIP, adminUnblockIP } from '../../utils/api';

const AdminSettings = () => {
  const [settings, setSettings] = useState({ report_expiry_minutes: '15', max_reports_per_ip: '3', rate_limit_window_minutes: '5' });
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [newIP, setNewIP] = useState('');
  const [newIPReason, setNewIPReason] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchAll = async () => {
    try {
      const [settingsRes, blockedRes] = await Promise.all([adminGetSettings(), adminGetBlockedIPs()]);
      setSettings(settingsRes.data.settings);
      setBlockedIPs(blockedRes.data.blockedIPs);
    } catch (err) {
      setMessage('Failed to load settings');
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const showMsg = (msg) => { setMessage(msg); setTimeout(() => setMessage(''), 3000); };

  const handleSaveSettings = async () => {
    setLoading(true);
    try {
      await adminUpdateSettings(settings);
      showMsg('✅ Settings saved successfully');
    } catch (err) {
      showMsg('❌ Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const handleBlockIP = async () => {
    if (!newIP.trim()) return;
    try {
      await adminBlockIP({ ip_address: newIP.trim(), reason: newIPReason || 'Manual block' });
      setNewIP(''); setNewIPReason('');
      showMsg(`✅ IP ${newIP} blocked`);
      fetchAll();
    } catch (err) {
      showMsg('❌ Failed to block IP: ' + (err.response?.data?.error || ''));
    }
  };

  const handleUnblock = async (ip) => {
    try {
      await adminUnblockIP(ip);
      showMsg(`✅ IP ${ip} unblocked`);
      fetchAll();
    } catch (err) {
      showMsg('❌ Failed to unblock IP');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Settings</h1>
      </div>

      {message && <div className="admin-message">{message}</div>}

      {/* System Settings */}
      <div className="settings-section">
        <h2>⚙️ System Settings</h2>
        <div className="settings-grid">
          <div className="setting-item">
            <label>Report Expiry (minutes)</label>
            <input
              type="number"
              min="1"
              max="1440"
              className="admin-input"
              value={settings.report_expiry_minutes}
              onChange={(e) => setSettings(s => ({ ...s, report_expiry_minutes: e.target.value }))}
            />
            <span className="setting-hint">How long a report stays active (default: 15 min)</span>
          </div>
          <div className="setting-item">
            <label>Max Reports Per IP (window)</label>
            <input
              type="number"
              min="1"
              max="50"
              className="admin-input"
              value={settings.max_reports_per_ip}
              onChange={(e) => setSettings(s => ({ ...s, max_reports_per_ip: e.target.value }))}
            />
            <span className="setting-hint">Max submissions per IP per window</span>
          </div>
          <div className="setting-item">
            <label>Rate Limit Window (minutes)</label>
            <input
              type="number"
              min="1"
              max="60"
              className="admin-input"
              value={settings.rate_limit_window_minutes}
              onChange={(e) => setSettings(s => ({ ...s, rate_limit_window_minutes: e.target.value }))}
            />
            <span className="setting-hint">Rate limiting time window</span>
          </div>
        </div>
        <button className="admin-btn primary" onClick={handleSaveSettings} disabled={loading}>
          {loading ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* IP Blocking */}
      <div className="settings-section">
        <h2>🚫 IP Blocking / Anti-Spam</h2>

        <div className="block-ip-form">
          <input
            type="text"
            className="admin-input"
            placeholder="IP Address (e.g. 192.168.1.1)"
            value={newIP}
            onChange={(e) => setNewIP(e.target.value)}
          />
          <input
            type="text"
            className="admin-input"
            placeholder="Reason (optional)"
            value={newIPReason}
            onChange={(e) => setNewIPReason(e.target.value)}
          />
          <button className="admin-btn danger" onClick={handleBlockIP}>Block IP</button>
        </div>

        <div className="blocked-ips-list">
          <h3>Blocked IPs ({blockedIPs.length})</h3>
          {blockedIPs.length === 0 ? (
            <div className="no-data">No blocked IPs</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>IP Address</th>
                  <th>Reason</th>
                  <th>Reports</th>
                  <th>Blocked At</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {blockedIPs.map((ip) => (
                  <tr key={ip.id}>
                    <td className="mono">{ip.ip_address}</td>
                    <td>{ip.reason || '—'}</td>
                    <td>{ip.reports_count}</td>
                    <td className="small">{new Date(ip.created_at).toLocaleString()}</td>
                    <td>
                      <button className="action-btn unblock" onClick={() => handleUnblock(ip.ip_address)}>
                        Unblock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
