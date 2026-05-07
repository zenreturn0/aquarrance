const Preferences = ({ user, notifications, setNotifications }) => {
  const { useState, useEffect } = React;
  
  // Get the notification storage key based on user
  const getNotificationKey = () => {
    if (!user) return 'notifications_default';
    return `notifications_${user.role}_${user.id}`;
  };
  
  // Initialize dark mode from localStorage
  const getInitialDarkMode = () => {
    const saved = localStorage.getItem('darkMode');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        console.error('Error loading dark mode:', err);
      }
    }
    return false;
  };
  
  const [darkMode, setDarkMode] = useState(getInitialDarkMode());

  useEffect(() => {
    applyTheme(darkMode);
  }, [darkMode]);

  const applyTheme = (isDark) => {
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  };

  const handleToggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('darkMode', JSON.stringify(newMode));
    applyTheme(newMode);
  };

  const handleToggleNotification = (key) => {
    console.log('=== Toggle Notification ===');
    console.log('Before toggle, current notifications:', notifications);
    const updatedNotifications = { ...notifications, [key]: !notifications[key] };
    console.log('After toggle, new notifications:', updatedNotifications);
    setNotifications(updatedNotifications);
    const storageKey = getNotificationKey();
    console.log('Saving to key:', storageKey);
    localStorage.setItem(storageKey, JSON.stringify(updatedNotifications));
    const saved = localStorage.getItem(storageKey);
    console.log('Saved to localStorage:', saved);
    console.log('Verified read back:', JSON.parse(saved));
    
    // Map setting names to readable labels
    const settingLabels = {
      sensorAlerts: 'Sensor Alerts',
      equipmentStatus: 'Equipment Status',
      maintenanceReminders: 'Maintenance Reminders',
      emailNotifications: 'Email Notifications'
    };
    
    // Log to audit trail
    if (user) {
      fetch('/api/audit-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          role: user.role,
          action: 'NOTIFICATION_PREFERENCE_CHANGED',
          details: `${settingLabels[key]} turned ${updatedNotifications[key] ? 'ON' : 'OFF'}`
        })
      }).catch(err => console.error('Error logging to audit trail:', err));
    }
    
    // Dispatch custom event so App.jsx listeners can pick it up
    window.dispatchEvent(new CustomEvent('notificationsChanged', { detail: updatedNotifications }));
  };

  return (
    <div className="preferences">
      <div className="content-frame">
        <h2 className="page-title">PREFERENCES</h2>

        <div className="preferences-section">
          <h3 className="preferences-section-title">Appearance</h3>
          
          <div className="preference-item">
            <div className="preference-label-group">
              <label>Dark Mode</label>
              <p className="preference-description">Enable dark mode for the web application</p>
            </div>
            <div className="toggle-switch">
              <input
                type="checkbox"
                id="darkModeToggle"
                checked={darkMode}
                onChange={handleToggleDarkMode}
                className="toggle-input"
              />
              <label htmlFor="darkModeToggle" className="toggle-label">
                <span className="toggle-switch-inner"></span>
              </label>
            </div>
          </div>

          <div className="preference-item">
            <div className="preference-label-group">
              <label>Current Theme</label>
              <p className="preference-description">You are using {darkMode ? 'Dark Mode' : 'Light Mode'}</p>
            </div>
            <span className="theme-badge">{darkMode ? '🌙 Dark' : '☀️ Light'}</span>
          </div>
        </div>

        <div className="preferences-section">
          <h3 className="preferences-section-title">🔔 Notification Preferences</h3>
          
          <div className="preference-item">
            <div className="preference-label-group">
              <label>Sensor Alerts</label>
              <p className="preference-description">Get notified when sensor readings are abnormal</p>
            </div>
            <div className="toggle-switch">
              <input
                type="checkbox"
                id="sensorAlertsToggle"
                checked={notifications.sensorAlerts}
                onChange={() => handleToggleNotification('sensorAlerts')}
                className="toggle-input"
              />
              <label htmlFor="sensorAlertsToggle" className="toggle-label">
                <span className="toggle-switch-inner"></span>
              </label>
            </div>
          </div>

          <div className="preference-item">
            <div className="preference-label-group">
              <label>Equipment Status</label>
              <p className="preference-description">Get notified about equipment failures or changes</p>
            </div>
            <div className="toggle-switch">
              <input
                type="checkbox"
                id="equipmentStatusToggle"
                checked={notifications.equipmentStatus}
                onChange={() => handleToggleNotification('equipmentStatus')}
                className="toggle-input"
              />
              <label htmlFor="equipmentStatusToggle" className="toggle-label">
                <span className="toggle-switch-inner"></span>
              </label>
            </div>
          </div>

          <div className="preference-item">
            <div className="preference-label-group">
              <label>Maintenance Reminders</label>
              <p className="preference-description">Reminders for scheduled maintenance tasks</p>
            </div>
            <div className="toggle-switch">
              <input
                type="checkbox"
                id="maintenanceRemindersToggle"
                checked={notifications.maintenanceReminders}
                onChange={() => handleToggleNotification('maintenanceReminders')}
                className="toggle-input"
              />
              <label htmlFor="maintenanceRemindersToggle" className="toggle-label">
                <span className="toggle-switch-inner"></span>
              </label>
            </div>
          </div>

          <div className="preference-item">
            <div className="preference-label-group">
              <label>Email Notifications</label>
              <p className="preference-description">Receive alerts via email (requires email configured)</p>
            </div>
            <div className="toggle-switch">
              <input
                type="checkbox"
                id="emailNotificationsToggle"
                checked={notifications.emailNotifications}
                onChange={() => handleToggleNotification('emailNotifications')}
                className="toggle-input"
              />
              <label htmlFor="emailNotificationsToggle" className="toggle-label">
                <span className="toggle-switch-inner"></span>
              </label>
            </div>
          </div>
        </div>


      </div>
    </div>
  );
};

