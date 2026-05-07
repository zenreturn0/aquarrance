const Settings = ({ user, onUserUpdate, onLogout }) => {
  const { useState, useEffect } = React;
  const [editMode, setEditMode] = useState(false);
  const [passwordMode, setPasswordMode] = useState(false);
  const [companyBrandingMode, setCompanyBrandingMode] = useState(false);
  const [theme, setTheme] = useState('light');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(user?.profile_image || null);
  const [companyLogoFile, setCompanyLogoFile] = useState(null);
  const [companyLogoPreview, setCompanyLogoPreview] = useState(null);
  const [companySettings, setCompanySettings] = useState({
    company_name: '',
    company_logo: ''
  });
  const [notifications, setNotifications] = useState({
    sensorAlerts: true,
    equipmentStatus: true,
    maintenanceReminders: true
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
    const savedNotifications = localStorage.getItem('notifications');
    
    setTheme(savedTheme);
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
        role: user.role,
        iot_pin: user.iot_pin || null
      });
      setImagePreview(user.profile_image || null);
      
      // Load company settings for both superadmins and staff
      // Superadmins see their own settings (editable), staff see their superadmin's settings (read-only)
      if (user.role === 'SuperAdmin' || user.role === 'superadmin' || user.role === 'admin' || user.role === 'Admin') {
        fetchCompanySettings();
      }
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

  const fetchCompanySettings = async () => {
    try {
      // For superadmins, fetch their own settings; for staff, fetch their superadmin's settings
      const queryParam = user.role === 'superadmin' || user.role === 'SuperAdmin' 
        ? `superadminId=${user.id}`
        : `adminId=${user.id}`;
      
      const response = await fetch(`/api/company-settings?${queryParam}`);
      const data = await response.json();
      if (data.ok && data.settings) {
        setCompanySettings(data.settings);
        setCompanyLogoPreview(data.settings.company_logo || null);
      }
    } catch (err) {
      console.error('Error fetching company settings:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUsernameBlur = (e) => {
    // Capitalize first letter when user leaves the field
    const value = e.target.value;
    if (value.length > 0) {
      const capitalized = value.charAt(0).toUpperCase() + value.slice(1);
      setFormData(prev => ({
        ...prev,
        username: capitalized
      }));
    }
  };

  const handleImageChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setImageFile(f);
    const url = URL.createObjectURL(f);
    setImagePreview(url);
  };

  const handleSave = async () => {
    try {
      if (!user || !user.id || !user.role) {
        setMessage('✗ Error: User information is not available');
        return;
      }

      // Always use the actual user role, not the form value
      const actualRole = user.role;
      const userId = String(user.id);
      console.log('Saving profile with data:', { userId, role: actualRole, username: formData.username, name: formData.name, email: formData.email, phone: formData.phone, hasImage: !!imageFile });
      
      // If there's an image file, use FormData for multipart upload
      if (imageFile) {
        const form = new FormData();
        form.append('id', userId);
        form.append('role', actualRole);
        form.append('name', formData.name || '');
        form.append('email', formData.email || '');
        form.append('phone', formData.phone || '');
        form.append('picture', imageFile);

        console.log('FormData entries:', { id: userId, role: actualRole });

        const res = await fetch('/api/profile', {
          method: 'POST',
          body: form
        });

        const data = await res.json();
        if (!data.ok) {
          setMessage('✗ Error updating profile: ' + (data.message || 'Unknown error'));
          return;
        }

        // Update user with new profile data
        const updatedUser = {
          ...user,
          username: formData.username,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          profile_image: data.user?.profile_image || imagePreview
        };
        
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setMessage('✓ Profile updated successfully!');
        if (onUserUpdate) onUserUpdate(updatedUser);
        setEditMode(false);
        setImageFile(null);
        setTimeout(() => setMessage(''), 3000);
        return;
      }

      // Otherwise use regular JSON update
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
        role: user.role,
        iot_pin: user.iot_pin || null
      });
      setImagePreview(user.profile_image || null);
    } else {
      setFormData(defaultUser);
    }
    setImageFile(null);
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

  const handleCompanyLogoChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setCompanyLogoFile(f);
    const url = URL.createObjectURL(f);
    setCompanyLogoPreview(url);
  };

  const handleCompanySettingChange = (field, value) => {
    setCompanySettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveCompanySettings = async () => {
    try {
      if (!companySettings.company_name || !companySettings.company_name.trim()) {
        setMessage('✗ Company name is required');
        return;
      }

      if (companyLogoFile) {
        const form = new FormData();
        form.append('superadminId', user.id);
        form.append('company_name', companySettings.company_name);
        form.append('company_logo', companyLogoFile);

        const res = await fetch('/api/company-settings', {
          method: 'POST',
          body: form
        });

        const data = await res.json();
        if (!data.ok) {
          setMessage('✗ Error updating company settings: ' + (data.message || 'Unknown error'));
          return;
        }

        setCompanySettings(data.settings);
        setCompanyLogoPreview(data.settings.company_logo);
        setCompanyLogoFile(null);
        setMessage('✓ Company branding updated successfully!');
        setCompanyBrandingMode(false);
        setTimeout(() => {
          setMessage('🔄 Page is reloading...');
          setTimeout(() => window.location.reload(), 500);
        }, 2000);
      }

      const res = await fetch('/api/company-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          superadminId: user.id,
          company_name: companySettings.company_name
        })
      });

      const data = await res.json();
      if (!data.ok) {
        setMessage('✗ Error updating company settings: ' + (data.message || 'Unknown error'));
        return;
      }

      setCompanySettings(data.settings);
      setMessage('✓ Company branding updated successfully!');
      setCompanyBrandingMode(false);
      setTimeout(() => {
        setMessage('🔄 Page is reloading...');
        setTimeout(() => window.location.reload(), 500);
      }, 2000);
    } catch (err) {
      console.error('Error saving company settings:', err);
      setMessage('✗ Error updating company settings: ' + err.message);
    }
  };

  const handleCancelCompanyBranding = () => {
    setCompanyBrandingMode(false);
    setCompanyLogoFile(null);
    fetchCompanySettings();
    setMessage('');
  };

  return (
    <div className="settings">
      <div className="content-frame">
        <h2 className="page-title">SETTINGS</h2>

        <div className="settings-section">
          <h3 className="settings-section-title">Edit Profile</h3>
          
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
              <div className="profile-item">
                <label>IoT PIN:</label>
                <span>{formData.iot_pin || 'Not set'}</span>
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
                <label>Profile Picture</label>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
                  <div style={{ width: 96, height: 96, borderRadius: 8, overflow: 'hidden', background: '#f2f2f2' }}>
                    {imagePreview ? <img src={imagePreview} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>👤</div>}
                  </div>
                  <input type="file" accept="image/*" onChange={handleImageChange} className="form-input" />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="username">Username:</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username || ''}
                  onChange={handleInputChange}
                  onBlur={handleUsernameBlur}
                  className="form-input"
                  placeholder="Enter username"
                  autocapitalize="off"
                  autocorrect="off"
                  spellCheck="false"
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
                  readOnly
                />
                <small style={{ color: '#999', marginTop: '4px' }}>Role cannot be changed</small>
              </div>
              
              <div className="form-group">
                <label htmlFor="iot_pin">IoT PIN:</label>
                <input
                  type="text"
                  id="iot_pin"
                  name="iot_pin"
                  value={formData.iot_pin || 'Not set'}
                  disabled={true}
                  className="form-input"
                  readOnly
                  title="IoT PIN is not editable"
                />
              </div>
              
              <div className="form-actions">
                <button className="save-btn" onClick={handleSave}>Save Changes</button>
                <button className="cancel-btn" onClick={handleCancel}>Cancel</button>
              </div>
            </div>
          )}
        </div>

        {/* Company Branding Section - For Superadmins (editable) and Staff (read-only) */}
        {(user?.role === 'SuperAdmin' || user?.role === 'superadmin' || user?.role === 'admin' || user?.role === 'Admin') && (
          <div className="settings-section">
            <h3 className="settings-section-title">
              Company Branding
              {(user?.role === 'admin' || user?.role === 'Admin') && <span style={{ fontSize: '12px', color: '#999', marginLeft: '8px' }}>(Read-only - managed by Super Admin)</span>}
            </h3>
            
            {/* Only allow editing for superadmins */}
            {(user?.role === 'SuperAdmin' || user?.role === 'superadmin') ? (
              !companyBrandingMode ? (
                <div className="profile-view">
                  <div className="profile-item">
                    <label>Company Name:</label>
                    <span>{companySettings.company_name || 'Not set'}</span>
                  </div>
                  <div className="profile-item">
                    <label>Company Logo:</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                      <div style={{ width: 96, height: 96, borderRadius: 8, overflow: 'hidden', background: '#f2f2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {companyLogoPreview ? <img src={companyLogoPreview} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <div style={{ fontSize: '32px' }}></div>}
                      </div>
                    </div>
                  </div>
                  <div className="profile-buttons">
                    <button className="edit-btn" onClick={() => setCompanyBrandingMode(true)}>Edit Branding</button>
                  </div>
                </div>
              ) : (
                <div className="profile-edit">
                  <div className="form-group">
                    <label>Company Logo</label>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
                      <div style={{ width: 96, height: 96, borderRadius: 8, overflow: 'hidden', background: '#f2f2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {companyLogoPreview ? <img src={companyLogoPreview} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <div style={{ fontSize: '32px' }}>🏢</div>}
                      </div>
                      <input type="file" accept="image/*" onChange={handleCompanyLogoChange} className="form-input" />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="company_name">Company Name:</label>
                    <input
                      type="text"
                      id="company_name"
                      value={companySettings.company_name}
                      onChange={(e) => handleCompanySettingChange('company_name', e.target.value)}
                      className="form-input"
                      placeholder="Enter company name"
                    />
                  </div>

                  <div className="form-actions">
                    <button className="save-btn" onClick={handleSaveCompanySettings}>Save Changes</button>
                    <button className="cancel-btn" onClick={handleCancelCompanyBranding}>Cancel</button>
                  </div>
                </div>
              )
            ) : (
              // Read-only view for staff members
              <div className="profile-view">
                <div className="profile-item">
                  <label>Company Name:</label>
                  <span>{companySettings.company_name || 'Not set'}</span>
                </div>
                <div className="profile-item">
                  <label>Company Logo:</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                    <div style={{ width: 96, height: 96, borderRadius: 8, overflow: 'hidden', background: '#f2f2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {companyLogoPreview ? <img src={companyLogoPreview} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <div style={{ fontSize: '32px' }}></div>}
                    </div>
                  </div>
                </div>
                <p style={{ fontSize: '12px', color: '#999', marginTop: '12px' }}>
                  This branding is managed by your Super Admin. Any changes made by your Super Admin will be reflected here automatically.
                </p>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

window.Settings = Settings;

