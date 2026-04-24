import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Tooltip, useMap, useMapEvents, GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import useStore from '../store/useStore';
import { t } from '../utils/translations';

const BD_CENTER = [23.685, 90.356];
const BD_ZOOM = 7;
const BD_BOUNDS = [[20.0, 87.0], [27.5, 93.8]];

// Create animated pulsing divIcon
const createPulseIcon = (status, isNew = false) => {
  const cls = status === 'off' ? 'pulse-off' : 'pulse-on';
  return L.divIcon({
    html: `<div class="pulse-marker ${cls}${isNew ? ' pulse-new' : ''}">
      <div class="pulse-ring"></div>
      <div class="pulse-ring pulse-ring-2"></div>
      <div class="pulse-core"></div>
    </div>`,
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    tooltipAnchor: [0, -12],
  });
};

const TILES = {
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  light: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
};

const MapController = ({ onMapClick }) => {
  useMapEvents({ click(e) { onMapClick(e.latlng.lat, e.latlng.lng); } });
  return null;
};

const ZoomAndGPS = ({ isDark }) => {
  const map = useMap();
  const { language, openReportModal } = useStore();

  const handleGPS = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        map.setView([coords.latitude, coords.longitude], 14);
        openReportModal(coords.latitude, coords.longitude, '');
      },
      () => {},
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const recenterBD = () => map.flyTo(BD_CENTER, BD_ZOOM, { duration: 1.2 });

  return (
    <div className="zoom-controls">
      <button className="zoom-btn" onClick={() => map.zoomIn()} title="Zoom In">+</button>
      <button className="zoom-btn" onClick={() => map.zoomOut()} title="Zoom Out">−</button>
      <button className="zoom-btn gps-btn" onClick={handleGPS} title={t(language, 'location')}>◎</button>
      <button className="zoom-btn recenter-btn" onClick={recenterBD} title="Recenter Bangladesh">🇧🇩</button>
    </div>
  );
};

const geoStyleDark  = { color: '#00d4ff', weight: 0.9, opacity: 0.6, fillColor: '#001a2e', fillOpacity: 0.18 };
const geoStyleLight = { color: '#0077cc', weight: 0.9, opacity: 0.7, fillColor: '#c8dff5', fillOpacity: 0.25 };
const geoHoverDark  = { color: '#00ffff', weight: 1.6, opacity: 0.95, fillOpacity: 0.3 };
const geoHoverLight = { color: '#004499', weight: 1.6, opacity: 0.95, fillOpacity: 0.4 };

const getTimeAgo = (dateStr) => {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'just now';
  const m = Math.floor(diff / 60);
  return `${m}m ago`;
};

// Inner component to expose map.flyTo via ref
const FlyToController = ({ flyRef }) => {
  const map = useMap();
  useEffect(() => {
    if (flyRef) flyRef.current = (lat, lng, zoom = 13) => map.flyTo([lat, lng], zoom, { duration: 1.4 });
  }, [map, flyRef]);
  return null;
};

const MapView = ({ onMapClick, geoData, flyRef }) => {
  const { language, theme } = useStore();
  const reports = useStore((s) => s.getFilteredReports());
  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  const tileUrl = isDark ? TILES.dark : TILES.light;
  const geoStyle = isDark ? geoStyleDark : geoStyleLight;
  const geoHoverStyle = isDark ? geoHoverDark : geoHoverLight;

  const onEachFeature = (feature, layer) => {
    layer.on({
      mouseover: (e) => e.target.setStyle(geoHoverStyle),
      mouseout:  (e) => e.target.setStyle(geoStyle),
    });
    const name = feature.properties?.NAME_2 || feature.properties?.name || feature.properties?.ADMIN || '';
    if (name) layer.bindTooltip(name, { permanent: false, direction: 'center', className: 'geo-tooltip' });
  };

  return (
    <MapContainer
      center={BD_CENTER}
      zoom={BD_ZOOM}
      minZoom={6}
      maxZoom={18}
      maxBounds={BD_BOUNDS}
      maxBoundsViscosity={0.85}
      style={{ height: '100%', width: '100%', background: isDark ? '#0a0e1a' : '#dce8f5' }}
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer
        key={tileUrl}
        url={tileUrl}
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
        subdomains="abcd"
        maxZoom={19}
      />

      {geoData && (
        <GeoJSON
          key={`bd-geo-${isDark}`}
          data={geoData}
          style={geoStyle}
          onEachFeature={onEachFeature}
        />
      )}

      {reports.map((report) => (
        <Marker
          key={report.id}
          position={[parseFloat(report.lat), parseFloat(report.lng)]}
          icon={createPulseIcon(report.status)}
        >
          <Tooltip direction="top" offset={[0, -8]} opacity={1} className="marker-tooltip">
            <div className="tooltip-content">
              <span className={`tooltip-status ${report.status === 'off' ? 'red' : 'green'}`}>
                {report.status === 'off'
                  ? (language === 'bn' ? '⚡ লোডশেডিং' : '⚡ Loadshedding')
                  : (language === 'bn' ? '✓ বিদ্যুৎ চালু' : '✓ Power ON')}
              </span>
              {(report.area_name || report.district) && (
                <div className="tooltip-area">📍 {report.area_name || report.district}</div>
              )}
              {report.created_at && (
                <div className="tooltip-time">🕐 {getTimeAgo(report.created_at)}</div>
              )}
            </div>
          </Tooltip>
        </Marker>
      ))}

      <MapController onMapClick={onMapClick} />
      <ZoomAndGPS isDark={isDark} />
      {flyRef && <FlyToController flyRef={flyRef} />}
    </MapContainer>
  );
};

export default MapView;
