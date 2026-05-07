const Dashboard = ({ user, onAquariumChange, alerts = [], notifications = {} }) => {
  const { useState, useEffect } = React;
  const [currentSlide, setCurrentSlide] = useState(0);
  const [aquariums, setAquariums] = useState([]);
  const [arrowAnimation, setArrowAnimation] = useState({ left: false, right: false });
  const [slideDirection, setSlideDirection] = useState('none');
  const [sensorData, setSensorData] = useState({
    pH: null,
    TDS: null,
    ammonia: null,
    turbidity: null,
    temperature: null
  });
  const [sensorUpdatedAt, setSensorUpdatedAt] = useState(null);
  const [notificationDismissed, setNotificationDismissed] = useState(false);
  const [upcomingTasks, setUpcomingTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskImages, setTaskImages] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState('');

  
  const getStatus = (sensor, value, waterType = 'Fresh Water') => {
    // Don't generate alerts if there's no data
    if (value === null || value === undefined || Number.isNaN(value)) return 'good';
    
    const isSaltWater = waterType === 'Salt Water';

    if (sensor === 'pH') {
      if (isSaltWater) {
        if (value >= 8.0 && value <= 8.4) return 'good';
        if (value >= 7.5 && value <= 8.6) return 'warning';
        return 'critical';
      } else {
        if (value >= 6.5 && value <= 7.5) return 'good';
        if (value >= 6.0 && value <= 8.0) return 'warning';
        return 'critical';
      }
    }
    
    if (sensor === 'ammonia') {
      if (isSaltWater) {
        if (value <= 0) return 'good';
        if (value <= 0.2) return 'warning';
        return 'critical';
      } else {
        if (value <= 0) return 'good';
        if (value <= 0.05) return 'warning';
        return 'critical';
      }
    }
    
    if (sensor === 'turbidity') {
      // For turbidity: LOWER is BETTER (clearer water is good)
      if (isSaltWater) {
        if (value >= 0 && value <= 1) return 'good';
        if (value > 1 && value <= 5) return 'warning';
        return 'critical';
      } else {
        if (value >= 0 && value <= 5) return 'good';
        if (value > 5 && value <= 10) return 'warning';
        return 'critical';
      }
    }
    
    if (sensor === 'temperature') {
      if (isSaltWater) {
        if (value >= 24 && value <= 28) return 'good';
        if (value >= 22 && value <= 30) return 'warning';
        return 'critical';
      } else {
        if (value >= 22 && value <= 28) return 'good';
        if (value >= 20 && value <= 30) return 'warning';
        return 'critical';
      }
    }
    
    if (sensor === 'TDS') {
      if (isSaltWater) {
        if (value >= 30000 && value <= 40000) return 'good';
        if (value >= 25000 && value <= 45000) return 'warning';
        return 'critical';
      } else {
        if (value >= 50 && value <= 300) return 'good';
        if (value >= 30 && value <= 500) return 'warning';
        return 'critical';
      }
    }
    
    return 'good';
  };

  const getSensorTypes = (waterType = 'Fresh Water') => {
    const isSaltWater = waterType === 'Salt Water';
    
    return [
      { 
        title: 'pH', 
        key: 'pH', 
        unit: '', 
        normalRange: isSaltWater ? '8.0 - 8.4' : '6.5 - 7.5',
        displayValue: (val) => val !== null && val !== undefined ? ` ${val}` : '—'
      },
      { 
        title: 'Ammonia', 
        key: 'ammonia', 
        unit: 'mg/L', 
        normalRange: isSaltWater ? '0 mg/L' : '0 ppm',
        displayValue: (val) => val !== null && val !== undefined ? ` ${val} mg/L` : '—'
      },
      { 
        title: 'Turbidity', 
        key: 'turbidity', 
        unit: 'NTU', 
        normalRange: isSaltWater ? '0 - 1 NTU' : ' 5 NTU',
        displayValue: (val) => val !== null && val !== undefined ? ` ${val} NTU` : '—'
      },
      { 
        title: 'Temperature', 
        key: 'temperature', 
        unit: '°c', 
        normalRange: isSaltWater ? '24 - 28°c' : '22 - 28°c',
        displayValue: (val) => val !== null && val !== undefined ? ` ${val}°c` : '—'
      },
      { 
        title: 'TDS', 
        key: 'TDS', 
        unit: 'ppm', 
        normalRange: isSaltWater ? '30,000 - 40,000 ppm' : '50 - 300 ppm',
        displayValue: (val) => val !== null && val !== undefined ? ` ${val} ppm` : '—'
      }
    ];
  };

  useEffect(() => {
    const fetchAquariums = async () => {
      try {
        // Pass user ID and role to get user-specific aquariums
        const userId = user?.id;
        const userRole = user?.role || 'superadmin';
        const params = new URLSearchParams({
          includeInactive: 'true',
          userId: userId,
          userRole: userRole
        });
        const r = await fetch(`/api/aquariums?${params}`);
        const j = await r.json();
        if (j.ok && j.aquariums) {
          setAquariums(j.aquariums);
        } else {
          setAquariums([]);
        }
      } catch (err) {
        console.error('Error fetching aquariums:', err);
        setAquariums([]);
      }
    };
    fetchAquariums();
    const interval = setInterval(fetchAquariums, 5000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (aquariums.length > 0 && onAquariumChange) {
      onAquariumChange(aquariums[currentSlide]?.name || 'Aquarium');
    }
  }, [currentSlide, aquariums, onAquariumChange]);

  useEffect(() => {
    if (!aquariums.length) return;
    const aquariumId = aquariums[currentSlide]?.aquarium_id;
    if (!aquariumId) return;

    let cancelled = false;

    const fetchLatest = async () => {
      try {
        // ⚠️ REQUIRED: Pass userId and userRole to prevent data leakage
        let url = `/api/sensors/latest?aquarium_id=${encodeURIComponent(aquariumId)}`;
        if (user && user.id) {
          url += `&userId=${encodeURIComponent(user.id)}&userRole=${encodeURIComponent(user.role || 'admin')}`;
        }
        const r = await fetch(url);
        const j = await r.json();
        if (!cancelled && j && j.ok) {
          setSensorData({
            pH: j.sensors?.pH ?? null,
            TDS: j.sensors?.TDS ?? null,
            ammonia: j.sensors?.ammonia ?? null,
            turbidity: j.sensors?.turbidity ?? null,
            temperature: j.sensors?.temperature ?? null
          });
          setSensorUpdatedAt(j.updated_at || null);
        }
      } catch (err) {
        console.error('Error fetching latest sensors:', err);
      }
    };

    fetchLatest();
    const interval = setInterval(fetchLatest, 3000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [aquariums, currentSlide]);

  const currentAquarium = aquariums[currentSlide];
  const sensorTypes = getSensorTypes(currentAquarium?.water_type);

  // Reset notification dismissed state when aquarium changes
  useEffect(() => {
    setNotificationDismissed(false);
  }, [currentSlide]);

  // Fetch task images when task is selected
  useEffect(() => {
    if (selectedTask) {
      fetchTaskImages(selectedTask.id || selectedTask.taskId);
    }
  }, [selectedTask]);

  // Fetch upcoming maintenance tasks
  useEffect(() => {
    const fetchUpcomingTasks = async () => {
      try {
        if (!aquariums.length) return;
        
        const currentAquarium = aquariums[currentSlide];
        const aquariumId = currentAquarium?.aquarium_id;
        
        // ⚠️ REQUIRED: Pass both userId and role to prevent data leakage
        const params = new URLSearchParams();
        if (user?.role) params.append('role', user.role);
        if (user?.id) params.append('userId', user.id);
        
        const res = await fetch(`/api/maintenance/tasks?${params}`);
        const data = await res.json();
        if (data.ok && data.tasks && data.tasks.length > 0) {
          // Filter tasks: only show tasks for current aquarium OR tasks for all aquariums
          const filteredByAquarium = data.tasks.filter(t => 
            !t.completed && (t.aquariumId === null || t.aquariumId === aquariumId)
          );
          const sortedTasks = filteredByAquarium.sort((a, b) => new Date(a.nextDue) - new Date(b.nextDue));
          
          // Store upcoming tasks for current aquarium
          setUpcomingTasks(sortedTasks);
        } else {
          setUpcomingTasks([]);
        }
      } catch (err) {
        console.error('Error fetching upcoming tasks:', err);
        setUpcomingTasks([]);
      }
    };

    fetchUpcomingTasks();
    // Refresh every 30 seconds
    const interval = setInterval(fetchUpcomingTasks, 30000);
    return () => clearInterval(interval);
  }, [currentSlide, aquariums, user?.role]);

  // Fetch task images
  const fetchTaskImages = async (taskId) => {
    try {
      const res = await fetch(`/api/maintenance/tasks/${taskId}/images`);
      const data = await res.json();
      if (data.ok && data.images) {
        setTaskImages(data.images);
      } else {
        setTaskImages([]);
      }
    } catch (err) {
      console.error('Error fetching task images:', err);
      setTaskImages([]);
    }
  };

  // Handle image upload
  const handleImageUpload = async (e, taskId) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setImageUploadError('Please select a valid image file');
      setTimeout(() => setImageUploadError(''), 3000);
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      setImageUploadError('Image size must be less than 5MB');
      setTimeout(() => setImageUploadError(''), 3000);
      return;
    }

    setUploadingImage(true);
    setImageUploadError('');

    const formData = new FormData();
    formData.append('image', file);
    formData.append('uploadedBy', user?.id || 1);

    try {
      const res = await fetch(`/api/maintenance/tasks/${taskId}/upload-image`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      
      if (data.ok) {
        fetchTaskImages(taskId);
        e.target.value = ''; // Reset file input
      } else {
        setImageUploadError(data.error || 'Failed to upload image');
        setTimeout(() => setImageUploadError(''), 3000);
      }
    } catch (err) {
      console.error('Error uploading image:', err);
      setImageUploadError('Error uploading image: ' + err.message);
      setTimeout(() => setImageUploadError(''), 3000);
    } finally {
      setUploadingImage(false);
    }
  };

  // Delete task image
  const deleteTaskImage = async (taskId, imageId) => {
    if (!confirm('Are you sure you want to delete this image?')) return;

    try {
      const res = await fetch(`/api/maintenance/tasks/${taskId}/images/${imageId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id || user?.admin_id || 1,
          role: user?.role || 'admin'
        })
      });
      const data = await res.json();
      
      if (data.ok) {
        fetchTaskImages(taskId);
      } else {
        setImageUploadError('Failed to delete image');
        setTimeout(() => setImageUploadError(''), 3000);
      }
    } catch (err) {
      console.error('Error deleting image:', err);
      setImageUploadError('Error deleting image');
      setTimeout(() => setImageUploadError(''), 3000);
    }
  };

  // Mark task as complete
  const handleCompleteTask = async (taskId) => {
    if (!confirm('Mark this task as completed?')) return;

    try {
      const res = await fetch(`/api/maintenance/tasks/${taskId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id || user?.admin_id || 1,
          role: user?.role || 'admin'
        })
      });
      const data = await res.json();
      
      if (data.ok) {
        // Remove task from upcoming tasks
        setUpcomingTasks(upcomingTasks.filter(t => t.id !== taskId && t.taskId !== taskId));
        setSelectedTask(null);
      } else {
        alert('Failed to complete task: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      console.error('Error completing task:', err);
      alert('Error completing task');
    }
  };

  // Check if task is overdue
  const isTaskOverdue = (dueDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    return due < today;
  };

  
  const activeAquariums = aquariums.filter(aq => {
    const status = aq.is_active;
    return status !== false && status !== 0 && status !== '0';
  }).length;
  const inactiveAquariums = aquariums.filter(aq => {
    const status = aq.is_active;
    return status === false || status === 0 || status === '0';
  }).length;

  
  const filteredAlerts = alerts.filter(alert => {
    // Never include sensor-type alerts from props - only use real-time statusIssues
    if (alert.type === 'sensor') return false;
    
    if (!notifications) return true;
    
    if (alert.type === 'equipment' && !notifications.equipmentStatus) return false;
    if (alert.type === 'maintenance' && !notifications.maintenanceReminders) return false;
    
    return true;
  });

  
  const statusIssues = [];
  const alertMessages = {
    pH: {
      warning: 'pH is out of acceptable range. Check buffers.',
      critical: 'pH is critically out of range. Immediate action required.'
    },
    Ammonia: {
      warning: 'Ammonia levels are elevated! Consider a water change.',
      critical: 'Ammonia levels are dangerously high! Perform emergency water change immediately.'
    },
    Turbidity: {
      warning: 'Water turbidity is elevated. Check filtration system.',
      critical: 'Water turbidity is critically high! Check filtration and consider cleaning.'
    },
    Temperature: {
      warning: 'Temperature is outside optimal range. Check heating/cooling system.',
      critical: 'Temperature is critically out of range! Check equipment immediately.'
    },
    TDS: {
      warning: 'TDS levels are elevated. Consider water change.',
      critical: 'TDS levels are critically high! Perform water change immediately.'
    }
  };

  sensorTypes.forEach(sensor => {
    const val = sensorData[sensor.key];
    if (val !== null && val !== undefined) {
      const numVal = parseFloat(val);
      const status = getStatus(sensor.key, numVal, currentAquarium?.water_type);
      if (status === 'warning' || status === 'critical') {
        const message = alertMessages[sensor.title]?.[status] || `${sensor.title} is ${status === 'warning' ? 'out of normal range' : 'critically out of range'}.`;
        statusIssues.push({ 
          type: status, 
          sensor: sensor.title,
          message: message
        });
      }
    }
  });

  // Combine sensor-based alerts with app-level alerts
  const allAlerts = [
    ...statusIssues.map(issue => ({
      type: issue.type === 'critical' ? 'critical' : 'warning',
      message: issue.message,
      source: 'sensor'
    })),
    ...filteredAlerts.map(alert => ({
      type: alert.type === 'sensor' ? 'warning' : 'warning',
      message: alert.message,
      source: 'app'
    }))
  ];

  // Linear Progress Bar Component
  const LinearGauge = ({ value, min, max, status }) => {
    const percentage = value !== null && value !== undefined ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;
    
    const statusColors = {
      good: '#2ecc71',
      warning: '#f1c40f',
      critical: '#e74c3c'
    };
    const color = statusColors[status] || '#95a5a6';

    return (
      <div style={{ width: '100%' }}>
        <div style={{
          width: '100%',
          height: '8px',
          background: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '10px',
          overflow: 'hidden',
          border: '1px solid rgba(255, 255, 255, 0.15)'
        }}>
          <div style={{
            width: `${percentage}%`,
            height: '100%',
            background: `linear-gradient(90deg, ${color} 0%, ${color}dd 100%)`,
            borderRadius: '10px',
            transition: 'width 0.4s cubic-bezier(0.23, 1, 0.320, 1)',
            boxShadow: `0 0 12px ${color}80`
          }}></div>
        </div>
      </div>
    );
  };

  // Calculate gauge ranges
  const getGaugeRange = (sensor) => {
    const isSaltWater = currentAquarium?.water_type === 'Salt Water';
    
    const ranges = {
      pH: { min: 0, max: 14 },
      ammonia: { min: 0, max: isSaltWater ? 1 : 50 },
      turbidity: { min: 0, max: 50 },
      temperature: { min: 0, max: 40 },
      TDS: { min: 0, max: isSaltWater ? 50000 : 5000 }
    };
    return ranges[sensor] || { min: 0, max: 100 };
  };

  // If no aquariums, show onboarding/empty state
  if (aquariums.length === 0) {
    return (
      <div className="dashboard">
        <div className="content-frame">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 'calc(100vh - 200px)',
            flexDirection: 'column',
            gap: '20px',
            textAlign: 'center',
            color: '#94a3b8'
          }}>
            <div style={{ fontSize: '48px', opacity: 0.3 }}>🐠</div>
            <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#cbd5e1', margin: '0' }}>
              Welcome to Aquarrance!
            </h2>
            <p style={{ fontSize: '16px', margin: '0', maxWidth: '400px', lineHeight: '1.5' }}>
              No aquariums yet. Create your first aquarium in the <strong>Aquariums</strong> section to get started monitoring your water parameters.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="content-frame">
        <div className={`dashboard-grid ${slideDirection}`}>
          {/* Top Row */}
          <div className="dashboard-top-row">
            {/* Aquarium Sensors Section - Large Left Section */}
            <div className="aquarium-info-section">
              <div className="aquarium-sensors-label">Aquarium Sensors</div>
              <div className="aquarium-name-large">{currentAquarium?.name || 'Aquarium 1'}</div>
              <div className="aquarium-id">ID: {currentAquarium?.aquarium_id || '12345'}</div>
              <div className="aquarium-water-type">{currentAquarium?.water_type || 'Fresh Water'}</div>
              <div className="aquarium-fish-type">{currentAquarium?.fish_type || 'Tilapia'}</div>
            </div>

            {/* Right Side Cards - 4 Equal Cards in 2x2 Grid */}
            <div className="dashboard-cards-group">
              {/* Top-Right: Sensor Notification Card */}
              {!notificationDismissed && (allAlerts.length > 0 ? (
                <div className="dashboard-card sensor-notification-card">
                  <div className="notification-header">
                    <div className="notification-title-wrapper">
                      <div className="notification-icon">
                        <div className="notification-icon-inner"></div>
                      </div>
                      <div className="notification-aquarium-title">
                        {currentAquarium?.name?.toUpperCase() || 'AQUARIUM 1'}
                      </div>
                    </div>
                    <button 
                      className="notification-close-btn"
                      onClick={() => setNotificationDismissed(true)}
                      title="Close notifications"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="notification-alerts-list">
                    {allAlerts.map((alert, idx) => (
                      <div key={idx} className="notification-alert-item">
                        <span className={`alert-icon ${alert.type === 'critical' ? 'critical-icon' : 'warning-icon'}`}>
                          {alert.type === 'critical' ? '🔴' : '⚠️'}
                        </span>
                        <div className={`notification-alert-text ${alert.type}`}>
                          {alert.message}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="dashboard-card sensor-notification-card">
                  <div className="notification-header">
                    <div className="notification-title-wrapper">
                      <div className="notification-icon">
                        <div className="notification-icon-inner"></div>
                      </div>
                      <div className="notification-aquarium-title">
                        {currentAquarium?.name?.toUpperCase() || 'AQUARIUM 1'}
                      </div>
                    </div>
                  </div>
                  <div className="notification-status-box good">
                    <div className="notification-status-text good">All systems normal</div>
                  </div>
                </div>
              ))}


              {/* Bottom-Right: Upcoming Tasks Card */}
              <div className="dashboard-card due-task-card">
                <div className="card-title">Task</div>
                {upcomingTasks.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {upcomingTasks.map((task, idx) => {
                      const overdue = isTaskOverdue(task.nextDue);
                      return (
                        <div 
                          key={idx}
                          className="task-card-modern"
                          onClick={() => setSelectedTask(task)}
                          style={{ borderLeft: overdue ? '3px solid #ef4444' : '3px solid transparent' }}
                        >
                          <div className="task-card-header">
                            <div className="flex-col">
                              <p style={{ fontSize: '18px', color: '#333', margin: '0 0 8px 0', fontWeight: '600' }}>
                                Task for {new Date(task.nextDue).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </p>
                              <h4 className="task-card-title">{task.title}</h4>
                              <p className="task-card-description">
                                {task.description ? task.description.substring(0, 60) + (task.description.length > 60 ? '...' : '') : 'No description'}
                              </p>
                            </div>
                          </div>
                          
                          <div className="task-card-meta">
                            <span className="task-meta-badge">{task.frequency}</span>
                            {task.aquariumName && (
                              <span className="task-aquarium-badge">{task.aquariumName}</span>
                            )}
                            {overdue && (
                              <span style={{ fontSize: '11px', color: '#ef4444', fontWeight: 'bold', padding: '2px 6px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '4px' }}>
                                OVERDUE
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="task-description">No tasks available</div>
                )}
              </div>
            </div>
          </div>

          {/* Status Legend */}
          <div className="status-legend">
            <div className="legend-title">Status Legend</div>
            <div className="legend-items">
              <div className="legend-item">
                <div className="legend-color good"></div>
                <div className="legend-text">
                  <div className="legend-label">Good</div>
                  <div className="legend-description">Within normal parameters</div>
                </div>
              </div>
              <div className="legend-item">
                <div className="legend-color warning"></div>
                <div className="legend-text">
                  <div className="legend-label">Warning</div>
                  <div className="legend-description">Out of acceptable range</div>
                </div>
              </div>
              <div className="legend-item">
                <div className="legend-color critical"></div>
                <div className="legend-text">
                  <div className="legend-label">Critical</div>
                  <div className="legend-description">Requires immediate action</div>
                </div>
              </div>
            </div>
          </div>

          {/* Sensor Reading Cards with Gauges - 5 Cards */}
          <div className="sensors-grid mt-xl mb-xl">
            {sensorTypes.map((sensor, i) => {
              const raw = sensorData[sensor.key];
              const numeric = raw === null || raw === undefined ? NaN : parseFloat(raw);
              const status = getStatus(sensor.key, numeric, currentAquarium?.water_type);
              const gaugeRange = getGaugeRange(sensor.key);
              
              return (
                <div key={i} className="sensor-meter-card">
                  <div className="sensor-meter-top">
                    <div className="flex-between w-100">
                      <span className={`sensor-meter-title`}>{sensor.title}</span>
                    </div>
                  </div>
                  <div className="sensor-meter-value font-mono">
                    {sensor.displayValue(raw)}
                  </div>
                  <div className="sensor-meter-bar">
                    <div className={`sensor-meter-fill status-${status}`}></div>
                  </div>
                  <div className="sensor-meter-range mt-md text-sm text-neutral-600">
                    Normal Range: {sensor.normalRange}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="dashboard-pagination">
            <div className="pagination-dots">
              {aquariums.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentSlide(i)}
                  className={`pagination-dot ${currentSlide === i ? 'active' : ''}`}
                  title={aquariums[i].name}
                />
              ))}
            </div>
            <div className="pagination-arrows">
              <button
                onClick={() => {
                  setArrowAnimation({ ...arrowAnimation, left: true });
                  setSlideDirection('slide-left');
                  setTimeout(() => {
                    setArrowAnimation({ ...arrowAnimation, left: false });
                    setCurrentSlide(prev => (prev - 1 + aquariums.length) % aquariums.length);
                    setTimeout(() => setSlideDirection('none'), 300);
                  }, 50);
                }}
                className={`pagination-arrow ${arrowAnimation.left ? 'animate-click' : ''}`}
              >
                ←
              </button>
              <button
                onClick={() => {
                  setArrowAnimation({ ...arrowAnimation, right: true });
                  setSlideDirection('slide-right');
                  setTimeout(() => {
                    setArrowAnimation({ ...arrowAnimation, right: false });
                    setCurrentSlide(prev => (prev + 1) % aquariums.length);
                    setTimeout(() => setSlideDirection('none'), 300);
                  }, 50);
                }}
                className={`pagination-arrow ${arrowAnimation.right ? 'animate-click' : ''}`}
              >
                →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Task Detail Modal */}
      {selectedTask && (
        <div 
          className="task-modal-overlay"
          onClick={() => setSelectedTask(null)}
        >
          <div 
            className="task-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="task-modal-header">
              <h3 className="task-modal-title">{selectedTask.title}</h3>
              <button 
                className="task-modal-close"
                onClick={() => setSelectedTask(null)}
                title="Close"
              >
                ✕
              </button>
            </div>

            <div className="task-modal-divider"></div>

            <div className="task-modal-section">
              <label className="task-modal-label"> Due Date</label>
              <div className="task-modal-value">
                {new Date(selectedTask.nextDue).toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </div>
            </div>

            {selectedTask.description && (
              <div className="task-modal-section">
                <label className="task-modal-label"> Description</label>
                <div className="task-modal-value">
                  {selectedTask.description}
                </div>
              </div>
            )}

            <div className="task-modal-section">
              <label className="task-modal-label"> Frequency</label>
              <div className="task-modal-value">
                {selectedTask.frequency || 'Not specified'}
              </div>
            </div>

            {selectedTask.aquariumName && (
              <div className="task-modal-section">
                <label className="task-modal-label"> Aquarium</label>
                <div className="task-modal-value">
                  {selectedTask.aquariumName}
                </div>
              </div>
            )}

            <div className="task-modal-divider"></div>

            <div className="task-modal-section">
              <label className="task-modal-label"> Status</label>
              <div className="task-modal-value">
                {selectedTask.completed ? '✓ Completed' : ' Pending'}
              </div>
              {isTaskOverdue(selectedTask.nextDue) && !selectedTask.completed && (
                <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#dc2626', padding: '12px', borderRadius: '6px', marginTop: '12px', fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>⚠️</span>
                  <span>This task is OVERDUE! Staff did not complete it on time.</span>
                </div>
              )}
            </div>

            <div className="task-modal-divider"></div>

            {!selectedTask.completed && (
              <div style={{ marginBottom: '16px' }}>
                <button 
                  onClick={() => handleCompleteTask(selectedTask.id || selectedTask.taskId)}
                  style={{ width: '100%', padding: '12px 16px', background: 'var(--gradient-aqua)', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '14px', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => e.target.style.opacity = '0.9'}
                  onMouseLeave={(e) => e.target.style.opacity = '1'}
                >
                  ✓ Mark Task as Complete
                </button>
              </div>
            )}

            {/* Image Upload Section */}
            <div className="task-modal-section">
              <label className="task-modal-label"> Proof Photo</label>
              
              {imageUploadError && (
                <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626', padding: '12px', borderRadius: '6px', marginBottom: '12px', fontSize: '13px', fontWeight: '600' }}>
                  {imageUploadError}
                </div>
              )}

              {user?.role !== 'superadmin' && (
                <div style={{ marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', background: 'var(--gradient-aqua)', color: 'white', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', transition: 'all 0.2s' }}>
                    {uploadingImage ? 'Uploading...' : 'Upload Photo'}
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => handleImageUpload(e, selectedTask.id || selectedTask.taskId)}
                      disabled={uploadingImage}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <span style={{ fontSize: '12px', color: '#666' }}>Max 5MB</span>
                </div>
              )}

              {taskImages && taskImages.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '12px' }}>
                  {taskImages.map((img, idx) => (
                    <div key={idx} style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(14, 165, 233, 0.2)', background: '#f9fafb' }}>
                      <img 
                        src={img.image_path || `/uploads/${img.image_filename}`} 
                        alt={`Proof ${idx + 1}`}
                        style={{ width: '100%', height: '100px', objectFit: 'cover', cursor: 'pointer' }}
                        onClick={() => window.open(img.image_path || `/uploads/${img.image_filename}`, '_blank')}
                      />
                      {user?.role !== 'superadmin' && (
                        <button 
                          onClick={() => deleteTaskImage(selectedTask.id || selectedTask.taskId, img.id || img.image_id)}
                          style={{ position: 'absolute', top: '4px', right: '4px', width: '24px', height: '24px', background: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Delete image"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ color: '#999', fontSize: '13px', padding: '16px', textAlign: 'center', background: '#f9fafb', borderRadius: '6px', border: '1px dashed rgba(0,0,0,0.1)' }}>
                  No proof photos yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Make the component globally available for inline script loading
window.Dashboard = Dashboard;
