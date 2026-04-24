const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Op, fn, col, literal } = require('sequelize');
const Report = require('../models/Report');
const BlockedIP = require('../models/BlockedIP');
const Setting = require('../models/Setting');
const { authenticate } = require('../middleware/auth');
const { getActiveStats } = require('../utils/cleanup');

const router = express.Router();

// POST /api/admin/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    if (username !== adminUsername) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    let isValid = false;
    if (adminPassword.startsWith('$2')) {
      isValid = await bcrypt.compare(password, adminPassword);
    } else {
      isValid = password === adminPassword;
    }

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { username: adminUsername, role: 'admin' },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    res.json({ success: true, token, username: adminUsername });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// All routes below require auth
router.use(authenticate);

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const now = new Date();
    const last24h = new Date(now - 24 * 60 * 60 * 1000);
    const activeWhere = { expires_at: { [Op.gt]: now }, is_active: true };

    const [total, activeOutages, powerOn, last24hCount, blockedIPs, totalEver] = await Promise.all([
      Report.count({ where: activeWhere }),
      Report.count({ where: { ...activeWhere, status: 'off' } }),
      Report.count({ where: { ...activeWhere, status: 'on' } }),
      Report.count({ where: { created_at: { [Op.gt]: last24h } } }),
      BlockedIP.count(),
      Report.count()
    ]);

    res.json({ success: true, stats: { total, activeOutages, powerOn, last24hCount, blockedIPs, totalEver } });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/admin/reports
router.get('/reports', async (req, res) => {
  try {
    const { page = 1, limit = 50, status, ip, active } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const where = {};
    if (status && ['on', 'off'].includes(status)) where.status = status;
    if (ip) where.ip_address = { [Op.like]: `%${ip}%` };
    if (active === 'true') {
      where.expires_at = { [Op.gt]: new Date() };
      where.is_active = true;
    }

    const { count, rows } = await Report.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit: Math.min(parseInt(limit), 100),
      offset
    });

    res.json({
      success: true,
      reports: rows,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / parseInt(limit))
    });
  } catch (error) {
    console.error('Admin reports error:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// DELETE /api/admin/report/:id
router.delete('/report/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid report ID' });

    const report = await Report.findByPk(id);
    if (!report) return res.status(404).json({ error: 'Report not found' });

    await report.destroy();
    const io = req.app.get('io');
    io.emit('report_deleted', { id });

    const stats = await getActiveStats();
    io.emit('stats_update', stats);

    res.json({ success: true, message: 'Report deleted' });
  } catch (error) {
    console.error('Admin delete error:', error);
    res.status(500).json({ error: 'Failed to delete report' });
  }
});

// GET /api/admin/analytics
router.get('/analytics', async (req, res) => {
  try {
    const { hours = 24 } = req.query;
    const since = new Date(Date.now() - Math.min(parseInt(hours), 168) * 60 * 60 * 1000);

    const reportsByHour = await Report.findAll({
      where: { created_at: { [Op.gt]: since } },
      attributes: [
        [fn('DATE_FORMAT', col('created_at'), '%Y-%m-%d %H:00:00'), 'hour'],
        'status',
        [fn('COUNT', col('id')), 'count']
      ],
      group: ['hour', 'status'],
      order: [[literal('hour'), 'ASC']],
      raw: true
    });

    const topAreas = await Report.findAll({
      where: {
        created_at: { [Op.gt]: since },
        status: 'off',
        district: { [Op.ne]: null }
      },
      attributes: ['district', [fn('COUNT', col('id')), 'count']],
      group: ['district'],
      order: [[literal('count'), 'DESC']],
      limit: 10,
      raw: true
    });

    res.json({ success: true, reportsByHour, topAreas });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// GET /api/admin/blocked-ips
router.get('/blocked-ips', async (req, res) => {
  try {
    const blockedIPs = await BlockedIP.findAll({ order: [['created_at', 'DESC']] });
    res.json({ success: true, blockedIPs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch blocked IPs' });
  }
});

// POST /api/admin/block-ip
router.post('/block-ip', async (req, res) => {
  try {
    const { ip_address, reason } = req.body;
    if (!ip_address) return res.status(400).json({ error: 'IP address required' });

    const reportsCount = await Report.count({ where: { ip_address } });
    const [blockedIP, created] = await BlockedIP.findOrCreate({
      where: { ip_address },
      defaults: { reason: reason || 'Manual block', reports_count: reportsCount }
    });
    if (!created) await blockedIP.update({ reason: reason || blockedIP.reason, reports_count: reportsCount });

    res.json({ success: true, message: `IP ${ip_address} blocked`, blockedIP });
  } catch (error) {
    console.error('Block IP error:', error);
    res.status(500).json({ error: 'Failed to block IP' });
  }
});

// DELETE /api/admin/unblock-ip/:ip
router.delete('/unblock-ip/:ip', async (req, res) => {
  try {
    const ip = req.params.ip;
    const blocked = await BlockedIP.findOne({ where: { ip_address: ip } });
    if (!blocked) return res.status(404).json({ error: 'IP not found in blocked list' });
    await blocked.destroy();
    res.json({ success: true, message: `IP ${ip} unblocked` });
  } catch (error) {
    res.status(500).json({ error: 'Failed to unblock IP' });
  }
});

// GET /api/admin/settings
router.get('/settings', async (req, res) => {
  try {
    const settings = await Setting.findAll();
    const settingsMap = settings.reduce((acc, s) => { acc[s.key] = s.value; return acc; }, {});
    const defaults = {
      report_expiry_minutes: process.env.REPORT_EXPIRY_MINUTES || '15',
      max_reports_per_ip: '3',
      rate_limit_window_minutes: '5'
    };
    res.json({ success: true, settings: { ...defaults, ...settingsMap } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// PUT /api/admin/settings
router.put('/settings', async (req, res) => {
  try {
    const { settings } = req.body;
    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ error: 'Settings object required' });
    }
    for (const [key, value] of Object.entries(settings)) {
      await Setting.upsert({ key, value: String(value) });
    }
    res.json({ success: true, message: 'Settings updated' });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

module.exports = router;
