const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Report = sequelize.define('Report', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  lat: {
    type: DataTypes.DECIMAL(10, 7),
    allowNull: false,
    validate: { min: 20.0, max: 27.0 }
  },
  lng: {
    type: DataTypes.DECIMAL(11, 7),
    allowNull: false,
    validate: { min: 87.0, max: 93.0 }
  },
  status: { type: DataTypes.ENUM('on', 'off'), allowNull: false },
  ip_address: { type: DataTypes.STRING(45), allowNull: false },
  area_name: { type: DataTypes.STRING(200), allowNull: true },
  district: { type: DataTypes.STRING(100), allowNull: true },
  division: { type: DataTypes.STRING(100), allowNull: true },
  expires_at: { type: DataTypes.DATE, allowNull: false },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true }
}, {
  tableName: 'reports',
  indexes: [
    { fields: ['status'] },
    { fields: ['expires_at'] },
    { fields: ['ip_address'] },
    { fields: ['is_active'] }
  ]
});

module.exports = Report;
