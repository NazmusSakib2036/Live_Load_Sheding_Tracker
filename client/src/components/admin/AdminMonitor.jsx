import React, { useEffect, useRef } from 'react';
import useSocket from '../../hooks/useSocket';
import useStore from '../../store/useStore';

const getTimeAgo = (dateStr) => {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'just now';
  const mins = Math.floor(diff / 60);
  return `${mins}m ago`;
};

const AdminMonitor = () => {
  const { feedItems, stats, isConnected } = useStore();
  useSocket();
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [feedItems]);

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Live Monitor</h1>
        <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
          <span className="conn-dot" />
          {isConnected ? 'LIVE' : 'Reconnecting...'}
        </div>
      </div>

      <div className="monitor-stats">
        <div className="monitor-stat red">
          <span className="ms-value">{stats.activeOutages}</span>
          <span className="ms-label">Loadshedding</span>
        </div>
        <div className="monitor-stat green">
          <span className="ms-value">{stats.powerOn}</span>
          <span className="ms-label">Power ON</span>
        </div>
        <div className="monitor-stat cyan">
          <span className="ms-value">{stats.total}</span>
          <span className="ms-label">Total Active</span>
        </div>
      </div>

      <div className="monitor-feed-section">
        <h2>Real-time Feed <span className="feed-count-badge">{feedItems.length}</span></h2>
        <div className="monitor-feed" ref={listRef}>
          {feedItems.length === 0 ? (
            <div className="no-data">Waiting for reports...</div>
          ) : (
            feedItems.map((item) => (
              <div key={item.feedId} className={`monitor-item ${item.status}`}>
                <div className="monitor-item-left">
                  <span className={`monitor-dot ${item.status === 'off' ? 'red' : 'green'}`} />
                  <div>
                    <div className="monitor-status">
                      {item.status === 'off' ? '⚡ Loadshedding' : '✓ Power ON'}
                    </div>
                    <div className="monitor-meta">
                      {item.area_name || item.district || 'Unknown Area'}
                      {item.district && item.area_name && ` • ${item.district}`}
                    </div>
                    <div className="monitor-coords">
                      {parseFloat(item.lat).toFixed(4)}, {parseFloat(item.lng).toFixed(4)}
                    </div>
                  </div>
                </div>
                <div className="monitor-time">{getTimeAgo(item.created_at)}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminMonitor;
