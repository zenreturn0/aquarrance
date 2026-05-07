const AuditTrail = ({ user }) => {
  const { useState, useEffect } = React;
  const [auditLogs, setAuditLogs] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState('all');
  const [selectedAction, setSelectedAction] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await fetch(`/api/admins?userId=${user.id}&role=${user.role}`);
        const data = await response.json();
        if (data.ok) {
          console.log('Employees data from API:', data.admins);
          setEmployees(data.admins);
        }
      } catch (err) {
        console.error('Error fetching employees:', err);
      }
    };
    
    if (user?.role === 'superadmin') {
      fetchEmployees();
    }
  }, [user]);

  // Fetch audit trail logs
  useEffect(() => {
    const fetchAuditTrail = async () => {
      try {
        const response = await fetch(`/api/employee-audit-trail?userId=${user.id}&role=${user.role}`);
        const data = await response.json();
        if (data.ok) {
          setAuditLogs(data.activities || []);
        }
      } catch (err) {
        console.error('Error fetching audit trail:', err);
        setMessage('Error loading audit trail');
      } finally {
        setLoading(false);
      }
    };
    
    if (user?.role === 'superadmin') {
      fetchAuditTrail();
    }
  }, [user]);

  // Filter logs
  const filteredLogs = auditLogs.filter(log => {
    let matchEmployee = true;
    let matchAction = true;
    let matchDate = true;

    if (selectedEmployee !== 'all') {
      matchEmployee = log.admin_id == selectedEmployee;
    }

    if (selectedAction !== 'all') {
      matchAction = log.action === selectedAction;
    }

    if (dateFrom) {
      const logDate = new Date(log.created_at).toISOString().split('T')[0];
      matchDate = logDate >= dateFrom;
    }

    if (dateTo && matchDate) {
      const logDate = new Date(log.created_at).toISOString().split('T')[0];
      matchDate = logDate <= dateTo;
    }

    return matchEmployee && matchAction && matchDate;
  });

  // Get action types for filter
  const actionTypes = [...new Set(auditLogs.map(log => log.action))].filter(Boolean);

  // Get employee name from ID
  const getEmployeeName = (adminId) => {
    const emp = employees.find(e => e.admin_id == adminId);
    console.log('Getting employee name for ID:', adminId, 'Found:', emp);
    return emp ? emp.username : `Employee #${adminId}`;
  };

  const formatDetails = (action, details) => {
    if (!details) return 'N/A';
    
    try {
      const parsed = typeof details === 'string' ? JSON.parse(details) : details;
      
      switch(action) {
        case 'LOGIN':
          return 'User logged in';
        
        case 'PROFILE_UPDATE':
          const changes = [];
          if (parsed.name) changes.push('name');
          if (parsed.email) changes.push('email');
          if (parsed.phone) changes.push('phone');
          if (parsed.position) changes.push('position');
          if (parsed.department) changes.push('department');
          return changes.length > 0 ? `Updated profile: ${changes.join(', ')} changed` : 'Updated profile';
        
        case 'PASSWORD_CHANGE':
          return 'Password changed';
        
        case 'UPDATE_AQUARIUM_NAME':
          return parsed.aquariumName ? `Updated aquarium name to "${parsed.aquariumName}"` : 'Updated aquarium name';
        
        case 'DELETE_AQUARIUM':
          return parsed.aquariumName ? `Deleted aquarium "${parsed.aquariumName}"` : 'Deleted aquarium';
        
        case 'NOTIFICATION_PREFERENCE_CHANGED':
        case 'UPDATE_NOTIFICATIONS':
          return parsed.message || `Notification settings updated`;
        
        default:
          return typeof parsed === 'string' ? parsed : JSON.stringify(parsed, null, 2);
      }
    } catch (err) {
      return typeof details === 'string' ? details : 'Details available';
    }
  };

  // Clear filters
  const clearFilters = () => {
    setSelectedEmployee('all');
    setSelectedAction('all');
    setDateFrom('');
    setDateTo('');
  };

  if (loading) {
    return (
      <div className="flex flex-center p-xl">
        <div className="flex flex-col gap-md">
          <div className="spinner"></div>
          <p className="text-neutral-600">Loading audit trail...</p>
        </div>
      </div>
    );
  }

  if (user?.role !== 'superadmin') {
    return (
      <div className="flex flex-center p-xl">
        <div className="flex flex-col gap-md text-center">
          <h2 className="text-critical text-xl mt-0 mb-0">Access Denied</h2>
          <p className="text-neutral-600 text-base">This page is only accessible to superadmins.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="audit-trail">
      <div className="content-frame">
        <h2 className="page-title mb-xl">EMPLOYEE AUDIT TRAIL</h2>

        {message && (
          <div className={`alert-banner ${message.includes('error') ? 'alert-critical' : 'alert-success'} mb-lg`}>
            <span>{message}</span>
          </div>
        )}

        {/* Filters Section */}
        <div className="card-modern mb-xl p-lg">
          <h3 className="text-lg font-bold text-aqua-700 mb-lg mt-0">Filter Logs</h3>
          
          <div className="grid grid-cols-auto gap-lg mb-lg">
            {/* Employee Filter */}
            <div className="form-group-modern">
              <label className="form-label-modern">Employee</label>
              <select 
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="form-input-modern"
              >
                <option value="all">-- All Employees --</option>
                {employees && employees.length > 0 ? (
                  employees.map(emp => {
                    const displayName = emp.username || emp.name || `Admin #${emp.admin_id}`;
                    console.log(`Option: username=${emp.username}, name=${emp.name}, display=${displayName}`);
                    return (
                      <option key={emp.admin_id} value={emp.admin_id}>{displayName}</option>
                    );
                  })
                ) : (
                  <option disabled>Loading employees...</option>
                )}
              </select>
            </div>

            {/* Action Filter */}
            <div className="form-group-modern">
              <label className="form-label-modern">Action</label>
              <select 
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
                className="form-input-modern"
              >
                <option value="all">-- All Actions --</option>
                {actionTypes.map(action => (
                  <option key={action} value={action}>{action}</option>
                ))}
              </select>
            </div>

            {/* Date From */}
            <div className="form-group-modern">
              <label className="form-label-modern">From Date</label>
              <input 
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="form-input-modern"
              />
            </div>

            {/* Date To */}
            <div className="form-group-modern">
              <label className="form-label-modern">To Date</label>
              <input 
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="form-input-modern"
              />
            </div>
          </div>

          <button 
            onClick={clearFilters}
            className="btn-secondary"
          >
            Clear Filters
          </button>
        </div>

        {/* Results Summary */}
        <div className="stats-panel mb-lg">
          <div className="stat-item">
            <span className="stat-label">Total Records</span>
            <span className="stat-value">{filteredLogs.length}</span>
            <span className="stat-sublabel">of {auditLogs.length}</span>
          </div>
        </div>

        {/* Audit Logs Table */}
        {filteredLogs.length > 0 ? (
          <div className="table-wrapper">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Action</th>
                  <th>Date & Time</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, idx) => (
                  <tr key={idx} className="table-row-hover">
                    <td className="font-semibold text-aqua-700">
                      {getEmployeeName(log.admin_id)}
                    </td>
                    <td>
                      <span className="badge" style={{ background: getActionColor(log.action) + '20', color: getActionColor(log.action) }}>
                        {log.action}
                      </span>
                    </td>
                    <td className="text-neutral-600 text-sm">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="text-neutral-700">
                      {log.details ? (
                        <span>
                          {formatDetails(log.action, log.details)}
                        </span>
                      ) : (
                        <span className="text-neutral-500">N/A</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p className="text-neutral-600">No audit logs found matching your filters.</p>
          </div>
        )}


      </div>
    </div>
  );
};

// Helper function to get action color
function getActionColor(action) {
  const colorMap = {
    'LOGIN': '#2196F3',
    'SUBMIT_REPORT': '#4CAF50',
    'TASK_UPDATE': '#FF9800',
    'PROFILE_UPDATE': '#9C27B0',
    'PASSWORD_CHANGE': '#F44336',
    'VIEW_AQUARIUMS': '#00BCD4',
    'CREATE_AQUARIUM': '#8BC34A',
    'DELETE_AQUARIUM': '#D32F2F',
    'UPDATE_AQUARIUM_NAME': '#1976D2',
    'NOTIFICATION_PREFERENCE_CHANGED': '#E91E63',
    'UPDATE_NOTIFICATIONS': '#E91E63'
  };
  return colorMap[action] || '#757575';
}
