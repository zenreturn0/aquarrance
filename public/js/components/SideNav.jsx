const SideNav = ({ onNavigate, currentRoute, userRole }) => {
  const { useState, useEffect } = React;
  const [open, setOpen] = useState(true);
  const [settingsDropdown, setSettingsDropdown] = useState(false);
  
  const handleNavClick = (route) => {
    onNavigate(route);
    if (route !== 'settings') {
      setSettingsDropdown(false);
    }
  };

  useEffect(() => {
    if (currentRoute === 'settings' || currentRoute === 'preferences' || currentRoute === 'history') {
      setSettingsDropdown(true);
    } else {
      setSettingsDropdown(false);
    }
  }, [currentRoute]);

  const handleSettingsClick = () => {
    setSettingsDropdown(!settingsDropdown);
    handleNavClick('settings');
  };
  
  return (
    <nav className={`sidenav ${open ? 'open' : ''}`}>
      <div className="hamburger" onClick={() => setOpen(!open)}>☰</div>
      <div className="nav-links">
        <button className={`nav-btn ${currentRoute === 'dashboard' ? 'active' : ''}`} onClick={() => handleNavClick('dashboard')}>📊 Dashboard</button>
        <button className={`nav-btn ${currentRoute === 'aquariums' ? 'active' : ''}`} onClick={() => handleNavClick('aquariums')}>🐠 Aquariums</button>
        <button className={`nav-btn ${currentRoute === 'analytics' ? 'active' : ''}`} onClick={() => handleNavClick('analytics')}>📈 Analytics</button>
        <button className={`nav-btn ${currentRoute === 'maintenance' ? 'active' : ''}`} onClick={() => handleNavClick('maintenance')}>🔧 Maintenance</button>
        {userRole === 'employee' && (
          <button className={`nav-btn ${currentRoute === 'employee' ? 'active' : ''}`} onClick={() => handleNavClick('employee')}>👨‍💼 My Dashboard</button>
        )}
        {userRole === 'superadmin' && (
          <button className={`nav-btn ${currentRoute === 'user-management' ? 'active' : ''}`} onClick={() => handleNavClick('user-management')}>👥 Users</button>
        )}
        <div className="settings-dropdown-container">
          <button className={`nav-btn settings-parent ${currentRoute === 'settings' || currentRoute === 'preferences' || currentRoute === 'history' ? 'active' : ''}`} onClick={handleSettingsClick}>
            ⚙️ Settings
          </button>
          {settingsDropdown && (
            <div className="settings-submenu">
              <button className={`nav-btn sub-btn ${currentRoute === 'preferences' ? 'active' : ''}`} onClick={() => handleNavClick('preferences')}>Preferences</button>
              <button className={`nav-btn sub-btn ${currentRoute === 'history' ? 'active' : ''}`} onClick={() => handleNavClick('history')}>History</button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
