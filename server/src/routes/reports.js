const express = require('express');
const rateLimit = require('express-rate-limit');
const { Op } = require('sequelize');
const Report = require('../models/Report');
const BlockedIP = require('../models/BlockedIP');
const Setting = require('../models/Setting');
const { getActiveStats } = require('../utils/cleanup');

const router = express.Router();

// Report submission rate limiter: 3 per 5 min per IP
const reportLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => req.ip,
  message: { error: 'Too many reports. Please wait before submitting again.' },
  standardHeaders: true,
  legacyHeaders: false
});

// GET /api/reports
router.get('/reports', async (req, res) => {
  try {
    const { filter } = req.query;
    const now = new Date();
    const where = { expires_at: { [Op.gt]: now }, is_active: true };
    if (filter === 'on') where.status = 'on';
    else if (filter === 'off') where.status = 'off';

    const reports = await Report.findAll({
      where,
      attributes: ['id', 'lat', 'lng', 'status', 'area_name', 'district', 'division', 'created_at', 'expires_at'],
      order: [['created_at', 'DESC']],
      limit: 500
    });

    const formatted = reports.map(r => ({
      ...r.toJSON(),
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lng)
    }));

    res.json({ success: true, reports: formatted });
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// GET /api/stats
router.get('/stats', async (req, res) => {
  try {
    const stats = await getActiveStats();
    res.json({ success: true, stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// POST /api/report
router.post('/report', reportLimiter, async (req, res) => {
  try {
    const ip = req.ip || '0.0.0.0';

    // Check if IP is blocked
    const blocked = await BlockedIP.findOne({ where: { ip_address: ip } });
    if (blocked) {
      return res.status(403).json({ error: 'Your IP has been blocked from submitting reports.' });
    }

    const { lat, lng, status, area_name, district, division } = req.body;

    if (lat === undefined || lng === undefined || !status) {
      return res.status(400).json({ error: 'lat, lng, and status are required.' });
    }
    if (!['on', 'off'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "on" or "off".' });
    }

    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    if (isNaN(latNum) || isNaN(lngNum) || latNum < 20.0 || latNum > 27.0 || lngNum < 87.0 || lngNum > 93.0) {
      return res.status(400).json({ error: 'Coordinates must be within Bangladesh bounds.' });
    }

    // Get expiry time from settings or env
    let expiryMinutes = parseInt(process.env.REPORT_EXPIRY_MINUTES) || 15;
    try {
      const setting = await Setting.findOne({ where: { key: 'report_expiry_minutes' } });
      if (setting) expiryMinutes = parseInt(setting.value) || expiryMinutes;
    } catch (_) {}

    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    const report = await Report.create({
      lat: latNum,
      lng: lngNum,
      status,
      ip_address: ip,
      area_name: area_name ? String(area_name).slice(0, 200) : null,
      district: district ? String(district).slice(0, 100) : null,
      division: division ? String(division).slice(0, 100) : null,
      expires_at: expiresAt,
      is_active: true
    });

    const reportData = {
      id: report.id,
      lat: parseFloat(report.lat),
      lng: parseFloat(report.lng),
      status: report.status,
      area_name: report.area_name,
      district: report.district,
      division: report.division,
      created_at: report.created_at,
      expires_at: report.expires_at
    };

    const io = req.app.get('io');
    io.emit('new_report', reportData);

    const stats = await getActiveStats();
    io.emit('stats_update', stats);

    res.status(201).json({ success: true, report: reportData });
  } catch (error) {
    console.error('Error creating report:', error);
    res.status(500).json({ error: 'Failed to create report' });
  }
});

module.exports = router;
