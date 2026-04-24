import React, { useState } from 'react';
import useStore from '../store/useStore';
import { t } from '../utils/translations';
import { submitReport } from '../utils/api';

const ReportModal = () => {
  const { reportModal, closeReportModal, language } = useStore();
  const [status, setStatus] = useState('off');
  const [areaName, setAreaName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  if (!reportModal.open) return null;

  const handleSubmit = async (selectedStatus) => {
    setLoading(true);
    setMessage('');
    try {
      // Try reverse geocode
      let district = null;
      let division = null;
      let area = areaName;

      try {
        const resp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${reportModal.lat}&lon=${reportModal.lng}&format=json&accept-language=en`,
          { headers: { 'User-Agent': 'LoadShedTracker/1.0' } }
        );
        const geo = await resp.json();
        if (geo?.address) {
          district = geo.address.state_district || geo.address.county || null;
          division = geo.address.state || null;
          if (!area) area = geo.address.suburb || geo.address.village || geo.address.city || '';
        }
      } catch (_) {}

      await submitReport({
        lat: reportModal.lat,
        lng: reportModal.lng,
        status: selectedStatus,
        area_name: area || null,
        district,
        division
      });

      setMessage(t(language, 'success'));
      setTimeout(() => {
        closeReportModal();
        setMessage('');
        setAreaName('');
      }, 1200);
    } catch (err) {
      const errMsg = err.response?.data?.error || t(language, 'error');
      setMessage(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const coords = reportModal.lat
    ? `${parseFloat(reportModal.lat).toFixed(4)}, ${parseFloat(reportModal.lng).toFixed(4)}`
    : '';

  return (
    <div className="modal-overlay" onClick={closeReportModal}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-icon">📍</span>
          <span>{t(language, 'reportPowerStatus')}</span>
          <button className="modal-close" onClick={closeReportModal}>✕</button>
        </div>

        {coords && <div className="modal-coords">{coords}</div>}

        <div className="modal-area-input">
          <input
            type="text"
            className="area-input"
            placeholder={t(language, 'areaName')}
            value={areaName}
            onChange={(e) => setAreaName(e.target.value)}
            maxLength={100}
            disabled={loading}
          />
        </div>

        <div className="modal-buttons">
          <button
            className="report-btn off"
            onClick={() => handleSubmit('off')}
            disabled={loading}
          >
            <span className="btn-dot red-dot" />
            {t(language, 'currentlyLoadshedding')}
          </button>
          <button
            className="report-btn on"
            onClick={() => handleSubmit('on')}
            disabled={loading}
          >
            <span className="btn-dot green-dot" />
            {t(language, 'powerNormal')}
          </button>
        </div>

        {loading && <div className="modal-msg loading">{t(language, 'submitting')}</div>}
        {message && !loading && (
          <div className={`modal-msg ${message.includes(t(language, 'success').slice(0, 5)) ? 'success' : 'error'}`}>
            {message}
          </div>
        )}

        <div className="modal-hint">
          {t(language, 'clickToReport')}
        </div>
      </div>
    </div>
  );
};

export default ReportModal;
