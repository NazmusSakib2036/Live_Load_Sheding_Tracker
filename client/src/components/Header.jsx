import React from 'react';
import useStore from '../store/useStore';
import { t } from '../utils/translations';

const THEME_CYCLE = ['dark', 'light', 'system'];
const THEME_ICON  = { dark: '🌙', light: '☀️', system: '💻' };
const THEME_LABEL = { dark: 'Dark', light: 'Light', system: 'Auto' };

const Header = () => {
  const { stats, language, isConnected, theme, setTheme } = useStore();

  const cycleTheme = () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length];
    setTheme(next);
  };

  return (
    <header className="header">
      <div className="header-left">
        <div className="logo">
          <span className="logo-icon">⚡</span>
          <div>
            <div className="logo-title">{t(language, 'appTitle')}</div>
            <div className="logo-sub">{t(language, 'appSubtitle')}</div>
          </div>
        </div>
      </div>

      <div className="header-stats">
        <div className="stat-block">
          <div className="stat-label">{t(language, 'activeLoadshedding')}</div>
          <div className="stat-value red">{stats.activeOutages}</div>
        </div>
        <div className="stat-divider" />
        <div className="stat-block">
          <div className="stat-label">{t(language, 'powerOn')}</div>
          <div className="stat-value green">{stats.powerOn}</div>
        </div>
        <div className="stat-divider" />
        <div className="stat-block">
          <div className="stat-label">{t(language, 'reporters')}</div>
          <div className="stat-value white">{stats.total}</div>
        </div>
      </div>

      <div className="header-right">
        {/* Language toggle */}
        <button
          className={`lang-btn ${language === 'en' ? 'active' : ''}`}
          onClick={() => useStore.getState().setLanguageManually('en')}
        >EN</button>
        <button
          className={`lang-btn ${language === 'bn' ? 'active' : ''}`}
          onClick={() => useStore.getState().setLanguageManually('bn')}
        >বাং</button>

        {/* Theme toggle */}
        <button className="theme-btn" onClick={cycleTheme} title={`Theme: ${THEME_LABEL[theme]}`}>
          <span className="theme-icon">{THEME_ICON[theme]}</span>
          <span className="theme-label">{THEME_LABEL[theme]}</span>
        </button>

        {/* Live status */}
        <div className={`live-badge ${isConnected ? 'connected' : 'disconnected'}`}>
          <span className="live-dot" />
          {isConnected ? t(language, 'live') : t(language, 'offline')}
        </div>
      </div>
    </header>
  );
};

export default Header;
