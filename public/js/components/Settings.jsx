const Settings = ({ user, onUserUpdate, onLogout }) => {
  const { useState, useEffect } = React;
  const [editMode, setEditMode] = useState(false);
  const [passwordMode, setPasswordMode] = useState(false);
  const [theme, setTheme] = useState('light');
  const [tempUnit, setTempUnit] = useState('celsius');
  const [notifications, setNotifications] = useState({
    sensorAlerts: true,
    equipmentStatus: true,
    maintenanceReminders: true,
    emailNotifications: true
  });
  
  const defaultUser = {
    username: 'username',
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+1-555-0000',
    role: 'Employee'
  };
  
  const [formData, setFormData] = useState(user || defaultUser);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [message, setMessage] = useState('');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    const savedTempUnit = localStorage.getItem('tempUnit') || 'celsius';
    const savedNotifications = localStorage.getItem('notifications');
    
    setTheme(savedTheme);
    setTempUnit(savedTempUnit);
    if (savedNotifications) {
      setNotifications(JSON.parse(savedNotifications));
    }
    
    // Update formData when user changes
    if (user) {
      setFormData({
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      });
    }
    
    // Fetch notification preferences from server
    if (user?.id) {
      fetchNotificationPreferences();
    }
  }, [user]);

  const fetchNotificationPreferences = async () => {
    try {
      const response = await fetch(`/api/notification-preferences?userId=${user.id}&role=${user.role}`);
      const data = await response.json();
      if (data.ok && data.preferences) {
        setNotifications(data.preferences);
        localStorage.setItem('notifications', JSON.stringify(data.preferences));
      }
    } catch (err) {
      console.error('Error fetching notification preferences:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    try {
      // Always use the actual user role, not the form value
      const actualRole = user?.role || 'admin';
      console.log('Saving profile with data:', { userId: user.id, role: actualRole, username: formData.username, name: formData.name, email: formData.email, phone: formData.phone });
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          role: actualRole,
          username: formData.username,
          name: formData.name,
          email: formData.email,
          phone: formData.phone
        })
      });
      
      const responseText = await res.text();
      console.log('Profile update raw response:', { status: res.status, statusText: res.statusText, body: responseText });
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        console.error('Failed to parse response as JSON:', e);
        setMessage('✗ Server returned invalid response: ' + responseText);
        return;
      }
      
      console.log('Profile update parsed response:', data);
      
      if (!res.ok) {
        setMessage('✗ Error updating profile: ' + (data.message || data.error || 'Unknown error'));
        return;
      }
      
      // Update the user object with new data
      const updatedUser = {
        ...user,
        username: formData.username,
        name: formData.name,
        email: formData.email,
        phone: formData.phone
      };
      
      // Update localStorage
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      setMessage('✓ Profile updated successfully!');
      if (onUserUpdate) onUserUpdate(updatedUser);
      setEditMode(false);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('Error saving profile:', err);
      setMessage('✗ Error updating profile: ' + err.message);
    }
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      });
    } else {
      setFormData(defaultUser);
    }
    setEditMode(false);
    setMessage('');
  };

  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePasswordChange = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage('New passwords do not match!');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setMessage('Password must be at least 6 characters long!');
      return;
    }
    
    try {
      const res = await fetch('/api/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          role: user.role,
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });
      
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setMessage(j.message || 'Error changing password');
        return;
      }
      
      setMessage('✓ Password changed successfully! Logging out in 5 seconds...');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setPasswordMode(false);
      
      // Log out after 5 seconds
      setTimeout(() => {
        onLogout();
      }, 5000);
    } catch (err) {
      setMessage('Error changing password: ' + err.message);
    }
  };

  const handlePasswordCancel = () => {
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setPasswordMode(false);
    setMessage('');
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    setMessage(`✓ Theme changed to ${newTheme} mode!`);
    setTimeout(() => setMessage(''), 2000);
  };

  const handleTempUnitChange = (unit) => {
    setTempUnit(unit);
    localStorage.setItem('tempUnit', unit);
    setMessage(`✓ Temperature unit changed to ${unit === 'celsius' ? 'Celsius' : 'Fahrenheit'}!`);
    setTimeout(() => setMessage(''), 2000);
  };

  const handleNotificationChange = (key) => {
    const updated = { ...notifications, [key]: !notifications[key] };
    console.log('Notification changed:', { key, newValue: !notifications[key], allNotifications: updated });
    setNotifications(updated);
    localStorage.setItem('notifications', JSON.stringify(updated));
    
    // Log to audit trail
    try {
      fetch('/api/notification-preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          role: user.role,
          preferences: updated
        })
      }).then(res => res.json()).then(data => {
        if (data.ok) {
          setMessage('✓ Preference updated!');
          setTimeout(() => setMessage(''), 2000);
        }
      });
    } catch (err) {
      console.error('Error updating preferences:', err);
    }
  };

  return (
    <div className="settings">
      <div className="content-frame">
        <h2 className="page-title">SETTINGS</h2>

        <div className="settings-section">
          <h3 className="settings-section-title">📋 Edit Profile</h3>
          
          {message && (
            <div className={`settings-message ${message.includes('Error') ? 'error' : 'success'}`}>
              {message}
            </div>
          )}

          {!editMode && !passwordMode ? (
            <div className="profile-view">
              <div className="profile-item">
                <label>Username:</label>
                <span>{formData.username || 'Not set'}</span>
              </div>
              <div className="profile-item">
                <label>Name:</label>
                <span>{formData.name || 'Not set'}</span>
              </div>
              <div className="profile-item">
                <label>Email:</label>
                <span>{formData.email || 'Not set'}</span>
              </div>
              <div className="profile-item">
                <label>Phone:</label>
                <span>{formData.phone || 'Not set'}</span>
              </div>
              <div className="profile-item">
                <label>Role:</label>
                <span>{formData.role || 'Not set'}</span>
              </div>
              <div className="profile-buttons">
                <button className="edit-btn" onClick={() => setEditMode(true)}>Edit Profile</button>
                <button className="change-password-btn" onClick={() => setPasswordMode(true)}>Change Password</button>
              </div>
            </div>
          ) : passwordMode ? (
            <div className="password-change">
              <div className="form-group">
                <label htmlFor="currentPassword">Current Password:</label>
                <input
                  type="password"
                  id="currentPassword"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordInputChange}
                  className="form-input"
                  placeholder="Enter your current password"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="newPassword">New Password:</label>
                <input
                  type="password"
                  id="newPassword"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordInputChange}
                  className="form-input"
                  placeholder="Enter new password"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password:</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordInputChange}
                  className="form-input"
                  placeholder="Confirm new password"
                />
              </div>
              
              <div className="form-actions">
                <button className="save-btn" onClick={handlePasswordChange}>Change Password</button>
                <button className="cancel-btn" onClick={handlePasswordCancel}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="profile-edit">
              <div className="form-group">
                <label htmlFor="username">Username:</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username || ''}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter username"
                />
              </div>
              <div className="form-group">
                <label htmlFor="name">Name:</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="form-input"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="email">Email:</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="form-input"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="phone">Phone:</label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="form-input"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="role">Role:</label>
                <input
                  type="text"
                  id="role"
                  name="role"
                  value={formData.role || 'admin'}
                  disabled={true}
                  className="form-input"
                  style={{ backgroundColor: '#ccc', cursor: 'not-allowed' }}
                />
                <small style={{ color: '#999', marginTop: '4px' }}>Role cannot be changed</small>
              </div>
              
              <div className="form-actions">
                <button className="save-btn" onClick={handleSave}>Save Changes</button>
                <button className="cancel-btn" onClick={handleCancel}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

