import React, { useEffect, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { adminGetAnalytics } from '../../utils/api';

const COLORS = { off: '#ff3366', on: '#00ff88' };

const AdminAnalytics = () => {
  const [data, setData] = useState(null);
  const [hours, setHours] = useState(24);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await adminGetAnalytics(hours);
      setData(res.data);
    } catch (err) {
      console.error('Analytics error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [hours]);

  // Process hourly data for chart
  const chartData = (() => {
    if (!data?.reportsByHour) return [];
    const map = {};
    data.reportsByHour.forEach(({ hour, status, count }) => {
      if (!map[hour]) map[hour] = { hour: hour.slice(11, 16), off: 0, on: 0 };
      map[hour][status] = parseInt(count);
    });
    return Object.values(map);
  })();

  const pieData = [
    { name: 'Loadshedding', value: chartData.reduce((s, d) => s + d.off, 0) },
    { name: 'Power ON', value: chartData.reduce((s, d) => s + d.on, 0) }
  ];

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <h1>Analytics</h1>
        <select
          value={hours}
          onChange={(e) => setHours(Number(e.target.value))}
          className="admin-select"
        >
          <option value={6}>Last 6 hours</option>
          <option value={24}>Last 24 hours</option>
          <option value={48}>Last 48 hours</option>
          <option value={168}>Last 7 days</option>
        </select>
      </div>

      {loading ? (
        <div className="admin-loading">Loading analytics...</div>
      ) : (
        <>
          {/* Reports Over Time */}
          <div className="chart-section">
            <h2>Reports Over Time</h2>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.1)" />
                <XAxis dataKey="hour" stroke="#6af" tick={{ fontSize: 11, fill: '#6af' }} />
                <YAxis stroke="#6af" tick={{ fontSize: 11, fill: '#6af' }} />
                <Tooltip
                  contentStyle={{ background: '#0d1224', border: '1px solid #00d4ff', borderRadius: 6, color: '#e0f7ff' }}
                />
                <Legend />
                <Area type="monotone" dataKey="off" stackId="1" stroke="#ff3366" fill="rgba(255,51,102,0.3)" name="Loadshedding" />
                <Area type="monotone" dataKey="on" stackId="1" stroke="#00ff88" fill="rgba(0,255,136,0.3)" name="Power ON" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-row">
            {/* Bar Chart */}
            <div className="chart-section half">
              <h2>Reports by Hour (Bar)</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.1)" />
                  <XAxis dataKey="hour" stroke="#6af" tick={{ fontSize: 10, fill: '#6af' }} />
                  <YAxis stroke="#6af" tick={{ fontSize: 10, fill: '#6af' }} />
                  <Tooltip
                    contentStyle={{ background: '#0d1224', border: '1px solid #00d4ff', borderRadius: 6, color: '#e0f7ff' }}
                  />
                  <Bar dataKey="off" fill="#ff3366" name="Loadshedding" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="on" fill="#00ff88" name="Power ON" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Pie Chart */}
            <div className="chart-section half">
              <h2>Status Distribution</h2>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#ff3366' : '#00ff88'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#0d1224', border: '1px solid #00d4ff', borderRadius: 6, color: '#e0f7ff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Affected Districts */}
          {data?.topAreas?.length > 0 && (
            <div className="chart-section">
              <h2>Top Affected Districts</h2>
              <div className="top-areas-list">
                {data.topAreas.map((area, i) => (
                  <div key={area.district} className="top-area-item">
                    <span className="area-rank">#{i + 1}</span>
                    <span className="area-name">{area.district}</span>
                    <div className="area-bar-wrap">
                      <div
                        className="area-bar"
                        style={{ width: `${(area.count / data.topAreas[0].count) * 100}%` }}
                      />
                    </div>
                    <span className="area-count">{area.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AdminAnalytics;
