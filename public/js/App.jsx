const { useState, useEffect } = React;

function App() {
  const [user, setUser] = useState(null);
  const [route, setRoute] = useState('login');
  const [alerts, setAlerts] = useState([]);
  const [currentAquarium, setCurrentAquarium] = useState('Dashboard');
  
  // Get the notification storage key based on user
  const getNotificationKey = (currentUser) => {
    if (!currentUser) return 'notifications_default';
    return `notifications_${currentUser.role}_${currentUser.id}`;
  };
  
  // Initialize notifications from localStorage immediately
  const getInitialNotifications = (currentUser) => {
    const key = getNotificationKey(currentUser);
    console.log('=== App Init Notifications ===');
    console.log('Using storage key:', key);
    try {
      const saved = localStorage.getItem(key);
      console.log('Saved notifications string:', saved);
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log('Parsed from localStorage:', parsed);
        return parsed;
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
    }
    // Default if nothing found
    const defaults = {
      sensorAlerts: true,
      equipmentStatus: true,
      maintenanceReminders: true,
      emailNotifications: true
    };
    console.log('Using defaults:', defaults);
    return defaults;
  };

  const [notifications, setNotifications] = useState(() => getInitialNotifications(user));

  // Load user from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('user');
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch (err) {
        localStorage.removeItem('user');
      }
    }
    
    // Apply dark mode on mount
    const darkMode = localStorage.getItem('darkMode');
    if (darkMode) {
      try {
        const isDark = JSON.parse(darkMode);
        if (isDark) {
          document.documentElement.setAttribute('data-theme', 'dark');
        }
      } catch (err) {
        console.error('Error loading dark mode:', err);
      }
    }
  }, []);

  // Reload notifications when user changes
  useEffect(() => {
    const userNotifications = getInitialNotifications(user);
    setNotifications(userNotifications);
    console.log('=== User changed, reloading notifications ===');
    console.log('User:', user);
    console.log('Notifications:', userNotifications);
  }, [user]);

  // Listen for notification changes from Preferences component
  useEffect(() => {
    const handleNotificationsChanged = (event) => {
      setNotifications(event.detail);
    };
    
    const handleStorageChange = (event) => {
      const currentKey = getNotificationKey(user);
      if (event.key === currentKey && event.newValue) {
        try {
          setNotifications(JSON.parse(event.newValue));
        } catch (err) {
          console.error('Error parsing notifications from storage:', err);
        }
      }
    };
    
    window.addEventListener('notificationsChanged', handleNotificationsChanged);
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('notificationsChanged', handleNotificationsChanged);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [user]);

  useEffect(() => {
    if (user) {
      setRoute('dashboard');
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      setRoute('login');
      localStorage.removeItem('user');
    }
  }, [user]);

  function handleLogout() {
    setUser(null);
    setRoute('login');
  }

  // add/remove body class so login page can use full-screen background styles
  useEffect(() => {
    if (route === 'login') document.body.classList.add('login-mode');
    else document.body.classList.remove('login-mode');
  }, [route]);

  // Simulate alerts based on sensor data - respect notification preferences
  useEffect(() => {
    const interval = setInterval(() => {
      const ammonia = Math.random() * 0.15;
      const pH = Math.random() * 1.4 + 6.5;
      const newAlerts = [];

      // Only generate alerts if sensor alerts are enabled
      if (notifications.sensorAlerts) {
        if (ammonia > 0.1) {
          newAlerts.push({ message: 'Ammonia levels are elevated! Consider a water change.', type: 'sensor' });
        }
        if (pH > 7.5 || pH < 6.5) {
          newAlerts.push({ message: 'pH is out of acceptable range. Check buffers.', type: 'sensor' });
        }
      }

      setAlerts(newAlerts);
    }, 10000);

    return () => clearInterval(interval);
  }, [notifications.sensorAlerts]);

  return (
    <div className="app-root">
      {route !== 'login' && <AlertBanner alerts={alerts} aquariumName={currentAquarium} notifications={notifications} />}
      {route !== 'login' && <Header user={user} onLogout={handleLogout} onNavigate={setRoute} currentRoute={route} />}
      <div className="main-layout">
        {route !== 'login' && <SideNav onNavigate={setRoute} currentRoute={route} userRole={user?.role} />}
        <div className={"page-area" + (route === 'login' ? ' login-area' : '')}>
          {route === 'login' && <LoginPage onLogin={setUser} onNavigate={setRoute} />}
          {route === 'dashboard' && <Dashboard onAquariumChange={setCurrentAquarium} />}
          {route === 'aquariums' && <Aquariums user={user} />}
          {route === 'analytics' && <Analytics />}
          {route === 'employee' && user?.role === 'employee' && <Employee user={user} />}
          {route === 'employee' && user?.role !== 'employee' && (
            <div style={{ padding: '40px', textAlign: 'center' }}>
              <h2 style={{ color: '#e74c3c', fontSize: '24px', marginBottom: '12px' }}>⛔ Access Denied</h2>
              <p style={{ color: '#666', fontSize: '16px' }}>This page is only accessible to employees.</p>
              <button onClick={() => setRoute('dashboard')} style={{ background: '#0a57b8', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', marginTop: '16px' }}>
                Back to Dashboard
              </button>
            </div>
          )}
          {route === 'settings' && <Settings user={user} onUserUpdate={setUser} onLogout={handleLogout} />}
          {route === 'preferences' && <Preferences user={user} notifications={notifications} setNotifications={setNotifications} />}
          {route === 'maintenance' && <Maintenance user={user} />}
          {route === 'history' && <History user={user} userRole={user?.role} />}
          {route === 'user-management' && user?.role === 'superadmin' && <UserManagement user={user} />}
        </div>
      </div>
    </div>
  );
}

// Render
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
