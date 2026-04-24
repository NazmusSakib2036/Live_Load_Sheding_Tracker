import React from 'react';
import useStore from '../store/useStore';
import { t } from '../utils/translations';

const FilterPanel = () => {
  const { filter, setFilter, language } = useStore();

  return (
    <div className="filter-panel">
      <div className="filter-title">
        {language === 'bn' ? 'চিহ্ন' : 'Legend'}
      </div>
      <div className="legend-item">
        <span className="legend-dot red" />
        <span>{t(language, 'loadshedding')}</span>
      </div>
      <div className="legend-item">
        <span className="legend-dot green" />
        <span>{t(language, 'powerOn')}</span>
      </div>

      <div className="filter-divider" />
      <div className="filter-btns">
        {['all', 'off', 'on'].map((f) => (
          <button
            key={f}
            className={`filter-btn ${filter === f ? 'active' : ''} ${f}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? t(language, 'all')
              : f === 'off' ? t(language, 'loadshedding')
              : t(language, 'powerOn')}
          </button>
        ))}
      </div>
    </div>
  );
};

export default FilterPanel;
