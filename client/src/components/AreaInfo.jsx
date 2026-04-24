import React from 'react';
import useStore from '../store/useStore';
import { t } from '../utils/translations';

const AreaInfo = () => {
  const { stats, language } = useStore();

  return (
    <div className="area-info">
      <div className="area-label">
        {language === 'bn' ? 'অঞ্চল :: বাংলাদেশ' : 'Area :: Bangladesh'}
      </div>
      <div className="area-stat">
        {language === 'bn' ? `লোডশেডিং :: ${stats.activeOutages}` : `Loadshed :: ${stats.activeOutages}`}
      </div>
    </div>
  );
};

export default AreaInfo;
