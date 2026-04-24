import React, { useRef } from 'react';
import { useMap } from 'react-leaflet';
import useStore from '../store/useStore';
import { t } from '../utils/translations';

const ZoomControlsInner = () => {
  const map = useMap();
  const { language, openReportModal } = useStore();

  const handleGPS = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        map.setView([latitude, longitude], 13);
        openReportModal(latitude, longitude, '');
      },
      () => {},
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="zoom-controls">
      <button className="zoom-btn" onClick={() => map.zoomIn()} title="Zoom In">+</button>
      <button className="zoom-btn" onClick={() => map.zoomOut()} title="Zoom Out">−</button>
      <button className="zoom-btn gps-btn" onClick={handleGPS} title={t(language, 'location')}>
        ◎
      </button>
    </div>
  );
};

export default ZoomControlsInner;
