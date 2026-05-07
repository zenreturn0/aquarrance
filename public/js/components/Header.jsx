const Header = ({ user, onLogout, onNavigate, currentRoute }) => {
  const { useState, useEffect } = React;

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
      <div className="header-left">
        <div className="logo" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img 
            src="/images/logo.svg" 
            alt="Aquarrance logo" 
            style={{ width: '60px', height: '60px', objectFit: 'contain' }}
          />
          <span>Aquarrance</span>
        </div>
      </div>
      <div className="header-center">
        {currentRoute !== 'dashboard' && currentRoute !== 'analytics' && currentRoute !== 'settings' && currentRoute !== 'preferences' && currentRoute !== 'history' && currentRoute !== 'user-management' && currentRoute !== 'maintenance' && (
          <div className="search">
            <span className="magnify">🔍</span>
            <input placeholder="Search Aquarium" />
            <button className="search-close">✕</button>
          </div>
        )}
      </div>
      <div className="header-right">
        <div className="user-circle">👤</div>
        {user ? (
          <div className="user-info">
            <div className="user-text">
              <span className="user-name">{getDisplayName()}</span>
              <span className="user-role">{getDisplayRole()}</span>
            </div>
            <button className="link-btn header-logout-btn" onClick={onLogout}>Logout</button>
          </div>
        ) : (
          <div className="user-info link" onClick={() => onNavigate('login')}>Employee</div>
        )}
      </div>
    </header>
  );
};
