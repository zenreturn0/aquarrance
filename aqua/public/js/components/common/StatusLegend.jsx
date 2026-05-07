/**
 * StatusLegend Component - Display status indicator legend
 */

const { memo } = React;
import { STATUS_TYPES, THEME_COLORS } from '../../constants/config.js';

const StatusLegend = memo(() => {
  const legendItems = [
    {
      status: STATUS_TYPES.GOOD,
      label: 'Good',
      description: 'Within normal parameters',
    },
    {
      status: STATUS_TYPES.WARNING,
      label: 'Warning',
      description: 'Out of acceptable range',
    },
    {
      status: STATUS_TYPES.CRITICAL,
      label: 'Critical',
      description: 'Requires immediate action',
    },
  ];

  return (
    <div className="status-legend">
      <div className="legend-title">Status Legend</div>
      <div className="legend-items">
        {legendItems.map((item) => (
          <div key={item.status} className="legend-item">
            <div 
              className={`legend-color ${item.status}`}
              style={{ backgroundColor: THEME_COLORS[item.status] }}
            ></div>
            <div className="legend-text">
              <div className="legend-label">{item.label}</div>
              <div className="legend-description">{item.description}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

StatusLegend.displayName = 'StatusLegend';

export default StatusLegend;
