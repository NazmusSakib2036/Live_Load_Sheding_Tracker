const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BlockedIP = sequelize.define('BlockedIP', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  ip_address: { type: DataTypes.STRING(45), allowNull: false, unique: true },
  reason: { type: DataTypes.STRING(255), allowNull: true },
  reports_count: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 }
}, { tableName: 'blocked_ips' });

module.exports = BlockedIP;
