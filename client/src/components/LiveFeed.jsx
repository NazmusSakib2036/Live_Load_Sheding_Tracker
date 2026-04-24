import React from 'react';
import useStore from '../store/useStore';
import { t } from '../utils/translations';

const getTimeAgo = (dateStr, lang) => {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return lang === 'bn' ? 'এইমাত্র' : 'just now';
  const mins = Math.floor(diff / 60);
  if (lang === 'bn') return `${mins} মিনিট আগে`;
  return `${mins}m ago`;
};

const LiveFeed = () => {
  const { feedItems, showFeed, toggleFeed, feedCount, language } = useStore();

  return (
    <div className={`feed-panel ${showFeed ? 'open' : 'closed'}`}>
      <button className="feed-toggle" onClick={toggleFeed}>
        <span className="feed-icon">💬</span>
        <span>{t(language, 'feed')}</span>
        {feedCount > 0 && !showFeed && (
          <span className="feed-badge">{feedCount > 99 ? '99+' : feedCount}</span>
        )}
      </button>

      {showFeed && (
        <div className="feed-content">
          <div className="feed-header">
            <span className="feed-live-dot" />
            {t(language, 'liveFeed')}
          </div>
          <div className="feed-list">
            {feedItems.length === 0 ? (
              <div className="feed-empty">{t(language, 'noReports')}</div>
            ) : (
              feedItems.map((item) => (
                <div key={item.feedId} className={`feed-item ${item.status}`}>
                  <div className="feed-item-left">
                    <span className={`feed-dot ${item.status === 'off' ? 'red' : 'green'}`} />
                    <div>
                      <div className="feed-status">
                        {item.status === 'off'
                          ? (language === 'bn' ? 'লোডশেডিং' : 'Loadshedding')
                          : (language === 'bn' ? 'বিদ্যুৎ চালু' : 'Power ON')}
                      </div>
                      {item.area_name && (
                        <div className="feed-area">{item.area_name}</div>
                      )}
                      {!item.area_name && item.district && (
                        <div className="feed-area">{item.district}</div>
                      )}
                    </div>
                  </div>
                  <div className="feed-time">
                    {getTimeAgo(item.created_at, language)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveFeed;
