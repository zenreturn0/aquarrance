const History = ({ user, userRole }) => {
  const { useState, useEffect } = React;
  const [activities, setActivities] = useState([]);
  const [allActivities, setAllActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableDates, setAvailableDates] = useState([]);

  useEffect(() => {
    fetchAuditTrail();
  }, []);

  async function fetchAuditTrail() {
    setLoading(true);
    try {
      const res = await fetch(`/api/audit-trail?role=${userRole}&userId=${user.id}`);
      const j = await res.json();
      if (j.ok) {
        setAllActivities(j.activities || []);
        setActivities(j.activities || []);
        
        // Extract unique dates from activities (in YYYY-MM-DD format for date input)
        const dates = [...new Set((j.activities || []).map(a => {
          const date = new Date(a.created_at);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        }))];
        setAvailableDates(dates.sort((a, b) => new Date(b) - new Date(a)));
      }
    } catch (err) {
      console.error('Fetch audit trail error:', err);
    }
    setLoading(false);
  }

  const handleDateFilter = (dateString) => {
    if (!dateString) {
      setSelectedDate('');
      setActivities(allActivities);
    } else {
      setSelectedDate(dateString);
      const filtered = allActivities.filter(activity => {
        const activityDate = new Date(activity.created_at);
        // Get the local date (not UTC) in YYYY-MM-DD format
        const year = activityDate.getFullYear();
        const month = String(activityDate.getMonth() + 1).padStart(2, '0');
        const day = String(activityDate.getDate()).padStart(2, '0');
        const activityDateOnly = `${year}-${month}-${day}`;
        return activityDateOnly === dateString;
      });
      setActivities(filtered);
    }
  }

  const getActivityIcon = (action) => {
    const iconMap = {
      'LOGIN': '',
      'CREATE_AQUARIUM': '',
      'DELETE_AQUARIUM': '',
      'CREATE_ADMIN': '',
      'DELETE_ADMIN': '',
      'VIEW_ADMINS': '',
      'PROFILE_UPDATE': '',
      'PASSWORD_CHANGE': '',
      'VIEW_AUDIT_TRAIL': '',
      'ACTIVATE_AQUARIUM': '',
      'DEACTIVATE_AQUARIUM': ''
    };
    return iconMap[action] || '';
  };

  const formatActivityDetails = (action, details) => {
    if (!details) return 'No additional details';
    
    try {
      const data = typeof details === 'string' ? JSON.parse(details) : details;
      
      switch(action) {
        case 'LOGIN':
          return `Logged in using: ${data.emailOrUsername || 'Unknown'}`;
        case 'CREATE_AQUARIUM':
          return `Created aquarium: "${data.name || 'Unnamed'}"`;
        case 'DELETE_AQUARIUM':
          return `Deleted aquarium (ID: ${data.aquariumId || 'Unknown'})`;
        case 'ACTIVATE_AQUARIUM':
          return `Activated aquarium (ID: ${data.aquariumId || 'Unknown'})`;
        case 'DEACTIVATE_AQUARIUM':
          return `Deactivated aquarium (ID: ${data.aquariumId || 'Unknown'})`;
        case 'CREATE_ADMIN':
          return `Created admin user: ${data.email || data.username || 'Unknown'}`;
        case 'DELETE_ADMIN':
          return `Deleted admin user (ID: ${data.userId || 'Unknown'})`;
        case 'VIEW_ADMINS':
          return `Viewed admin list (${data.count || 'multiple'} admins)`;
        case 'PROFILE_UPDATE':
          return `Updated profile information`;
        case 'PASSWORD_CHANGE':
          return `Changed password`;
        case 'VIEW_AUDIT_TRAIL':
          return `Viewed audit trail`;
        default:
          return typeof details === 'string' ? details : JSON.stringify(data).substring(0, 100);
      }
    } catch (e) {
      return details;
    }
  };

  return (
    <div className="history">
      <div className="content-frame">
        <h2 className="page-title">ACTIVITY HISTORY</h2>

        <div className="history-section">
          <h3 className="history-section-title">Recent Activities</h3>
          
          <div className="date-filter-container">
            <label htmlFor="date-input" className="date-filter-label">📅 Filter by Date:</label>
            <input 
              id="date-input"
              type="date"
              className="date-filter-input"
              value={selectedDate}
              onChange={(e) => handleDateFilter(e.target.value)}
            />
            {selectedDate && (
              <button 
                className="date-filter-clear"
                onClick={() => handleDateFilter('')}
              >
                Clear
              </button>
            )}
          </div>
          
          {loading ? (
            <p>Loading...</p>
          ) : activities.length === 0 ? (
            <p>No activities found for the selected date</p>
          ) : (
            <div className="timeline">
              {activities.map((activity, idx) => (
                <div key={idx} className="timeline-item">
                  <div className="timeline-marker">
                    <span className="timeline-icon">{getActivityIcon(activity.action)}</span>
                  </div>
                  <div className="timeline-content">
                    <h4 className="activity-title">{activity.action.replace(/_/g, ' ')}</h4>
                    <p className="activity-description">
                      {formatActivityDetails(activity.action, activity.details)}
                    </p>
                    <div className="activity-date-info">
                      <span className="activity-date-label">📅 Date:</span>
                      <span className="activity-time">{new Date(activity.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

window.History = History;

