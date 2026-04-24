import React, { useEffect, useState } from 'react';
import { adminGetStats } from '../../utils/api';
import useSocket from '../../hooks/useSocket';
import useStore from '../../store/useStore';

const StatCard = ({ label, value, color, icon }) => (
  <div className={`admin-stat-card ${color}`}>
    <div className="stat-card-icon">{icon}</div>
    <div className="stat-card-value">{value ?? '—'}</div>
    <div className="stat-card-label">{label}</div>
  </div>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { stats: liveStats } = useStore();

  useSocket();

  const fetchStats = async () => {
    try {
      const res = await adminGetStats();
      setStats(res.data.stats);
    } catch (err) {
      console.error('Failed to fetch admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const displayStats = stats ? {
    ...stats,
    total: liveStats.total || stats.total,
    activeOutages: liveStats.activeOutages || stats.activeOutages,
    powerOn: liveStats.powerOn || stats.powerOn
  } : liveStats;

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Dashboard</h1>
        <button className="admin-refresh-btn" onClick={fetchStats}>↻ Refresh</button>
      </div>

      {loading ? (
        <div className="admin-loading">Loading stats...</div>
      ) : (
        <>
          <div className="admin-stats-grid">
            <StatCard label="Active Loadshedding" value={displayStats?.activeOutages} color="red" icon="⚡" />
            <StatCard label="Power ON Reports" value={displayStats?.powerOn} color="green" icon="✓" />
            <StatCard label="Active Reports" value={displayStats?.total} color="cyan" icon="📍" />
            <StatCard label="Reports (24h)" value={stats?.last24hCount} color="blue" icon="🕐" />
            <StatCard label="Total Reports Ever" value={stats?.totalEver} color="gray" icon="📊" />
            <StatCard label="Blocked IPs" value={stats?.blockedIPs} color="orange" icon="🚫" />
          </div>

          <div className="admin-live-section">
            <h2>Live Status</h2>
            <div className="live-status-bar">
              <div className="live-bar-item">
                <span className="live-bar-dot red" />
                <span>Loadshedding: {displayStats?.activeOutages}</span>
              </div>
              <div className="live-bar-item">
                <span className="live-bar-dot green" />
                <span>Power ON: {displayStats?.powerOn}</span>
              </div>
              <div className="live-bar-item">
                <span className="live-bar-dot cyan" />
                <span>Total Active: {displayStats?.total}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
