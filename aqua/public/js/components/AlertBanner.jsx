const AlertBanner = ({ alerts, aquariumName, notifications }) => {
  const { useState } = React;
  const [dismissed, setDismissed] = useState(false);

  // Filter alerts based on notification preferences
  const filteredAlerts = alerts.filter(alert => {
    if (!notifications) return true; // Show all if no preferences provided
    
    if (alert.type === 'sensor' && !notifications.sensorAlerts) return false;
    if (alert.type === 'equipment' && !notifications.equipmentStatus) return false;
    if (alert.type === 'maintenance' && !notifications.maintenanceReminders) return false;
    
    return true;
  });

  if (!filteredAlerts || filteredAlerts.length === 0 || dismissed) return null;

  return (
    <div style={{ padding: '16px 36px', backgroundColor: '#fff3cd', borderBottom: '3px solid #ffc107', display: 'flex', gap: '16px', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
      <span style={{ fontSize: '20px', minWidth: '24px' }}>⚠️</span>
      <div style={{ flex: 1 }}>
        {aquariumName && (
          <div style={{ color: '#856404', fontWeight: '700', fontSize: '14px', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            🐠 {aquariumName}
          </div>
        )}
        {filteredAlerts.map((alert, i) => (
          <div key={i} style={{ color: '#856404', fontWeight: '600', fontSize: '14px', marginBottom: i === filteredAlerts.length - 1 ? '0' : '6px' }}>
            {alert.message}
          </div>
        ))}
      </div>
      <button 
        onClick={() => setDismissed(true)}
        style={{ background: 'transparent', border: 'none', fontSize: '20px', cursor: 'pointer', padding: '4px 8px', color: '#856404', transition: 'opacity 0.2s' }}
        onMouseEnter={(e) => e.target.style.opacity = '0.7'}
        onMouseLeave={(e) => e.target.style.opacity = '1'}
      >
        ✕
      </button>
    </div>
  );
};
window.AlertBanner = AlertBanner;
