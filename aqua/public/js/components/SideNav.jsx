const SideNav = ({ onNavigate, currentRoute, userRole }) => {
  const { useState } = React;
  const [open, setOpen] = useState(true);
  
  const handleNavClick = (route) => {
    onNavigate(route);
  };
  
  return (
    <nav className={`sidenav ${open ? 'open' : ''}`}>
      <div className="hamburger" onClick={() => setOpen(!open)}>☰</div>
      <div className="nav-links">
        <button className={`nav-btn ${currentRoute === 'dashboard' ? 'active' : ''}`} onClick={() => handleNavClick('dashboard')}>Dashboard</button>
        <button className={`nav-btn ${currentRoute === 'aquariums' ? 'active' : ''}`} onClick={() => handleNavClick('aquariums')}>Aquariums</button>
        <button className={`nav-btn ${currentRoute === 'analytics' ? 'active' : ''}`} onClick={() => handleNavClick('analytics')}>Analytics</button>
        <button className={`nav-btn ${currentRoute === 'maintenance' ? 'active' : ''}`} onClick={() => handleNavClick('maintenance')}>Maintenance</button>
        {userRole === 'employee' && (
          <button className={`nav-btn ${currentRoute === 'employee' ? 'active' : ''}`} onClick={() => handleNavClick('employee')}>My Dashboard</button>
        )}
        {userRole === 'superadmin' && (
          <button className={`nav-btn ${currentRoute === 'user-management' ? 'active' : ''}`} onClick={() => handleNavClick('user-management')}>Users</button>
        )}
      </div>
    </nav>
  );
};
window.SideNav = SideNav;
