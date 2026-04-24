import React, { useEffect, useState, useCallback, useRef } from 'react';
import useSocket from '../hooks/useSocket';
import useStore from '../store/useStore';
import Header from '../components/Header';
import MapView from '../components/MapView';
import ReportModal from '../components/ReportModal';
import LiveFeed from '../components/LiveFeed';
import FilterPanel from '../components/FilterPanel';
import AreaInfo from '../components/AreaInfo';
import { t } from '../utils/translations';

// GeoJSON URLs to try in order
const GEO_URLS = [
  '/bd-districts.geojson',
  'https://raw.githubusercontent.com/Rifat-The-Dev/Bangladesh-District-GeoJSON/main/bangladesh-districts.geojson',
  'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson'
];

// Reverse-geocode lat/lng to a place name using Nominatim (no API key needed)
const getAreaName = async (lat, lng) => {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=12&addressdetails=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return (
      data.address?.suburb ||
      data.address?.neighbourhood ||
      data.address?.town ||
      data.address?.city_district ||
      data.address?.city ||
      data.address?.county ||
      data.address?.state_district ||
      null
    );
  } catch {
    return null;
  }
};

const HomePage = () => {
  const { openReportModal, language, reports } = useStore();
  const [geoData, setGeoData] = useState(null);
  const [uptime, setUptime] = useState(0);

  // Auto-location state
  const [locStatus, setLocStatus] = useState(null); // null | 'detecting' | { lat, lng, area, status }
  const [showLocPanel, setShowLocPanel] = useState(false);
  const mapFlyRef = useRef(null); // ref to fly-to function provided by MapView

  useSocket();

  // ── Auto-detect location on mount ──────────────────────
  useEffect(() => {
    if (!navigator.geolocation) return;
    setLocStatus('detecting');
    setShowLocPanel(true);

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        // Only act if within Bangladesh bounds
        if (lat < 20.0 || lat > 27.5 || lng < 87.0 || lng > 93.8) {
          setShowLocPanel(false);
          return;
        }

        const area = await getAreaName(lat, lng);

        // Fly map to user's location
        if (mapFlyRef.current) mapFlyRef.current(lat, lng, 13);

        setLocStatus({ lat, lng, area });
        setShowLocPanel(true);
      },
      () => { setShowLocPanel(false); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  // ── Update nearby power status whenever reports change ──
  useEffect(() => {
    if (!locStatus || locStatus === 'detecting' || !reports?.length) return;
    const { lat, lng } = locStatus;
    // Find nearest report within ~3km
    const THRESHOLD = 0.027; // ~3km in degrees
    const nearby = reports
      .filter((r) => {
        const dlat = parseFloat(r.lat) - lat;
        const dlng = parseFloat(r.lng) - lng;
        return Math.sqrt(dlat * dlat + dlng * dlng) < THRESHOLD;
      })
      .sort((a, b) => {
        const da = Math.hypot(parseFloat(a.lat) - lat, parseFloat(a.lng) - lng);
        const db = Math.hypot(parseFloat(b.lat) - lat, parseFloat(b.lng) - lng);
        return da - db;
      });
    if (nearby.length > 0) {
      setLocStatus((prev) => ({ ...prev, status: nearby[0].status }));
    }
  }, [reports, locStatus]);

  // Load Bangladesh GeoJSON
  useEffect(() => {
    const loadGeoJSON = async () => {
      for (const url of GEO_URLS) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const data = await res.json();
          if (data?.features?.length > 200) {
            const bd = {
              ...data,
              features: data.features.filter(
                (f) => f.properties?.ISO_A2 === 'BD' || f.properties?.ADMIN === 'Bangladesh'
              )
            };
            if (bd.features.length > 0) { setGeoData(bd); return; }
          } else {
            setGeoData(data);
            return;
          }
        } catch (_) {
          continue;
        }
      }
    };
    loadGeoJSON();
  }, []);

  // Uptime counter
  useEffect(() => {
    const interval = setInterval(() => setUptime((u) => u + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (secs) => {
    const h = String(Math.floor(secs / 3600)).padStart(2, '0');
    const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const handleMapClick = useCallback((lat, lng) => {
    openReportModal(lat, lng, '');
  }, [openReportModal]);

  // Location panel rendering
  const renderLocPanel = () => {
    if (!showLocPanel) return null;
    if (locStatus === 'detecting') {
      return (
        <div className="location-status-panel">
          <span className="loc-dot gray" />
          <span className="loc-text">Detecting your location...</span>
          <button className="loc-close" onClick={() => setShowLocPanel(false)}>✕</button>
        </div>
      );
    }
    if (locStatus && locStatus.lat) {
      const hasStatus = locStatus.status != null;
      const isOff = locStatus.status === 'off';
      return (
        <div className="location-status-panel">
          <span className={`loc-dot ${hasStatus ? (isOff ? 'red' : 'green') : 'gray'}`} />
          <span className="loc-text">
            {hasStatus
              ? (isOff ? '⚡ Loadshedding near you' : '✓ Power ON near you')
              : '📍 Your location'}
          </span>
          {locStatus.area && <span className="loc-area">— {locStatus.area}</span>}
          <button className="loc-close" onClick={() => setShowLocPanel(false)}>✕</button>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="app-container">
      <Header />

      <div className="map-wrapper">
        <MapView onMapClick={handleMapClick} geoData={geoData} flyRef={mapFlyRef} />

        {/* Auto-location status panel */}
        {renderLocPanel()}

        {/* Overlay UI */}
        <AreaInfo />
        <FilterPanel />
        <LiveFeed />

        {/* Click to report hint */}
        <div className="map-hint">
          {t(language, 'clickToReport')}
        </div>

        {/* Status bar */}
        <div className="status-bar">
          <span className="status-left">
            <span className="status-dot green" />
            {language === 'bn'
              ? `চালু: ${formatUptime(uptime)} • ১৫ মিনিট পর রিপোর্ট মেয়াদ শেষ`
              : `Active: ${formatUptime(uptime)} • Reports expire in 15min`}
          </span>
          <span className="status-right">
            {language === 'bn' ? '[⚡] বাংলাদেশে তৈরি' : '[⚡] Made in Bangladesh'}
          </span>
        </div>
      </div>

      <ReportModal />
    </div>
  );
};

export default HomePage;
