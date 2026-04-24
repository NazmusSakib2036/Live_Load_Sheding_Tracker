const { Op } = require('sequelize');
const Report = require('../models/Report');

const initSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`📱 Client connected: ${socket.id} (${socket.handshake.address})`);

    // Send current active reports + stats on connection
    socket.on('request_initial_data', async () => {
      try {
        const now = new Date();
        const activeWhere = { expires_at: { [Op.gt]: now }, is_active: true };

        const [reports, total, activeOutages, powerOn] = await Promise.all([
          Report.findAll({
            where: activeWhere,
            attributes: ['id', 'lat', 'lng', 'status', 'area_name', 'district', 'division', 'created_at', 'expires_at'],
            order: [['created_at', 'DESC']],
            limit: 500
          }),
          Report.count({ where: activeWhere }),
          Report.count({ where: { ...activeWhere, status: 'off' } }),
          Report.count({ where: { ...activeWhere, status: 'on' } })
        ]);

        socket.emit('initial_data', {
          reports: reports.map(r => ({
            ...r.toJSON(),
            lat: parseFloat(r.lat),
            lng: parseFloat(r.lng)
          })),
          stats: { total, activeOutages, powerOn }
        });
      } catch (error) {
        console.error('Socket initial data error:', error);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`📱 Client disconnected: ${socket.id} (${reason})`);
    });
  });
};

module.exports = { initSocket };
