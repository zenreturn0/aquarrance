const Header = ({ user, onLogout, onNavigate, currentRoute }) => {
  const { useState, useEffect, useRef } = React;
  const [showEditLabel, setShowEditLabel] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [companyLogo, setCompanyLogo] = useState(null);
  const [companyName, setCompanyName] = useState('Aquarrance');
  const menuRef = useRef(null);

  // Fetch company settings (logo and name)
  useEffect(() => {
    if (user && user.id) {
      fetchCompanySettings();
    }
  }, [user?.id]);

  const fetchCompanySettings = async () => {
    try {
      // For superadmins, fetch their own settings; for staff, fetch their superadmin's settings
      const queryParam = user.role === 'superadmin' 
        ? `superadminId=${user.id}`
        : `adminId=${user.id}`;
      
      const response = await fetch(`/api/company-settings?${queryParam}`);
      const data = await response.json();
      if (data.ok && data.settings) {
        if (data.settings.company_logo) {
          setCompanyLogo(data.settings.company_logo);
        }
        // Set company name to fetched value or default to 'Aquarrance'
        setCompanyName(data.settings.company_name || 'Aquarrance');
      }
    } catch (err) {
      console.error('Error fetching company settings:', err);
    }
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowSettingsMenu(false);
      }
    };

    if (showSettingsMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showSettingsMenu]);

  const getDisplayName = () => {
    if (!user) return '';
    return user.username || user.name || '';
  };

  const getDisplayRole = () => {
    if (!user || !user.role) return '';
    if (user.role === 'superadmin') return 'Admin';
    if (user.role === 'admin') return 'Staff';
    return user.role.charAt(0).toUpperCase() + user.role.slice(1);
  };

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-left">
          <div className="logo" onClick={() => onNavigate('dashboard')}>
            <div className="logo-circle">
              {companyLogo ? (
                <img
                  src={companyLogo}
                  alt="Company logo"
                  className="logo-image"
                />
              ) : (
                <div className="logo-placeholder" aria-hidden="true">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" fill="#0a57b8" opacity="0.95" />
                    <path d="M7 12c2-3 6-3 8 0-2 3-6 3-8 0z" fill="#fff" opacity="0.95" />
                  </svg>
                </div>
              )}
            </div>
            <span className="logo-text">{companyName || 'Aquarrance'}</span>
          </div>
        </div>
        
        <div className="header-center">
          {currentRoute !== 'dashboard' && currentRoute !== 'analytics' && currentRoute !== 'settings' && currentRoute !== 'preferences' && currentRoute !== 'history' && currentRoute !== 'user-management' && currentRoute !== 'maintenance' && (
            <div className="search">
              <svg className="search-icon" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 17C13.4183 17 17 13.4183 17 9C17 4.58172 13.4183 1 9 1C4.58172 1 1 4.58172 1 9C1 13.4183 4.58172 17 9 17Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M19 19L14.65 14.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <input placeholder="Search Aquarium" />
              <button className="search-close">×</button>
            </div>
          )}
        </div>
        
        <div className="header-right">
          {user ? (
            <div className="header-user-section">
              <div 
                className="user-avatar-container"
                onClick={() => onNavigate('settings')}
                onMouseEnter={() => setShowEditLabel(true)}
                onMouseLeave={() => setShowEditLabel(false)}
              >
                {user.profile_image ? (
                  <img src={user.profile_image} alt="avatar" className="user-avatar" />
                ) : (
                  <div className="user-avatar-placeholder">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                )}
                {showEditLabel && (
                  <div className="edit-label-tooltip">✎ Edit</div>
                )}
              </div>
              <div className="user-details">
                <span className="user-name">{getDisplayName()}</span>
                <span className="user-role">{getDisplayRole()}</span>
              </div>
              <div className={`header-hamburger-menu ${showSettingsMenu ? 'active' : ''}`} ref={menuRef}>
                <button 
                  className="header-hamburger-btn" 
                  title="Menu"
                  onClick={() => setShowSettingsMenu(!showSettingsMenu)}
                  aria-label="Menu"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M2.5 5H17.5M2.5 10H17.5M2.5 15H17.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </button>
                {showSettingsMenu && (
                  <div className="header-settings-dropdown">
                    <button 
                      className={`header-dropdown-item ${currentRoute === 'settings' ? 'active' : ''}`}
                      onClick={() => {
                        onNavigate('settings');
                        setShowSettingsMenu(false);
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 10C9.10457 10 10 9.10457 10 8C10 6.89543 9.10457 6 8 6C6.89543 6 6 6.89543 6 8C6 9.10457 6.89543 10 8 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M12.6667 8C12.6667 7.06997 12.6667 6.60496 12.6667 6.33333C12.6667 4.49238 11.1743 3 9.33333 3H6.66667C4.82572 3 3.33333 4.49238 3.33333 6.33333C3.33333 6.60496 3.33333 7.06997 3.33333 8C3.33333 8.93003 3.33333 9.39504 3.33333 9.66667C3.33333 11.5076 4.82572 13 6.66667 13H9.33333C11.1743 13 12.6667 11.5076 12.6667 9.66667C12.6667 9.39504 12.6667 8.93003 12.6667 8Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Settings
                    </button>
                    <button 
                      className={`header-dropdown-item ${currentRoute === 'preferences' ? 'active' : ''}`}
                      onClick={() => {
                        onNavigate('preferences');
                        setShowSettingsMenu(false);
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 10V8M8 6H8.00667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Preferences
                    </button>
                    <button 
                      className={`header-dropdown-item ${currentRoute === 'history' ? 'active' : ''}`}
                      onClick={() => {
                        onNavigate('history');
                        setShowSettingsMenu(false);
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 2V8L11 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      History
                    </button>
                    <div className="header-dropdown-divider"></div>
                    <button 
                      className="header-dropdown-item header-dropdown-logout"
                      onClick={() => {
                        onLogout();
                        setShowSettingsMenu(false);
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M6 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V3.33333C2 2.97971 2.14048 2.64057 2.39052 2.39052C2.64057 2.14048 2.97971 2 3.33333 2H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M10.6667 11.3333L14 8L10.6667 4.66667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M14 8H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="user-info link" onClick={() => onNavigate('login')}>Employee</div>
          )}
        </div>
      </div>
    </header>
  );
};
window.Header = Header;
