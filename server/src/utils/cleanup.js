const { Op } = require('sequelize');
const Report = require('../models/Report');

const cleanupExpiredReports = async () => {
  try {
    const result = await Report.update(
      { is_active: false },
      { where: { expires_at: { [Op.lt]: new Date() }, is_active: true } }
    );
    return result[0];
  } catch (error) {
    console.error('Cleanup error:', error);
    return 0;
  }
};

const getActiveStats = async () => {
  try {
    const now = new Date();
    const activeWhere = { expires_at: { [Op.gt]: now }, is_active: true };
    const [total, activeOutages, powerOn] = await Promise.all([
      Report.count({ where: activeWhere }),
      Report.count({ where: { ...activeWhere, status: 'off' } }),
      Report.count({ where: { ...activeWhere, status: 'on' } })
    ]);
    return { total, activeOutages, powerOn };
  } catch (error) {
    console.error('Stats error:', error);
    return { total: 0, activeOutages: 0, powerOn: 0 };
  }
};

module.exports = { cleanupExpiredReports, getActiveStats };
