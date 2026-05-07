/**
 * SensorCard Component - Reusable sensor display card
 */

const { memo } = React;
import { getSensorStatus, getSensorNormalRange } from '../../utils/sensorUtils.js';
import { THEME_COLORS, WATER_TYPES } from '../../constants/config.js';

const SensorCard = memo(({ 
  title, 
  value, 
  unit, 
  displayValue, 
  waterType = WATER_TYPES.FRESH,
  sensorKey,
  normalRange 
}) => {
  const status = getSensorStatus(sensorKey, parseFloat(value), waterType);
  const displayRange = normalRange || getSensorNormalRange(sensorKey, waterType);
  
  const statusColor = THEME_COLORS[status];

  return (
    <div className={`sensor-meter-card ${status}`}>
      <div className="sensor-meter-top">
        <div className="flex-between w-100">
          <span className="sensor-meter-title">{title}</span>
          <span className={`status-dot ${status}`}></span>
        </div>
      </div>
      <div className="sensor-meter-value font-mono">
        {displayValue(value)}
      </div>
      <div className="sensor-meter-bar">
        <div className={`sensor-meter-fill status-${status}`}></div>
      </div>
      <div className="sensor-meter-range mt-md text-sm text-neutral-600">
        Normal Range: {displayRange}
      </div>
    </div>
  );
});

SensorCard.displayName = 'SensorCard';

export default SensorCard;
