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
    return emp ? emp.name : `Employee #${adminId}`;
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
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div className="spinner"></div>
        <p style={{ color: '#666', marginTop: '16px' }}>Loading audit trail...</p>
      </div>
    );
  }

  if (user?.role !== 'superadmin') {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <h2 style={{ color: '#e74c3c', fontSize: '24px', marginBottom: '12px' }}>⛔ Access Denied</h2>
        <p style={{ color: '#666', fontSize: '16px' }}>This page is only accessible to superadmins.</p>
      </div>
    );
  }

  return (
    <div className="audit-trail">
      <div className="content-frame">
        <h2 className="page-title">📋 EMPLOYEE AUDIT TRAIL</h2>

        {message && (
          <div style={{ 
            background: message.includes('error') ? '#f8d7da' : '#d4edda', 
            color: message.includes('error') ? '#721c24' : '#155724',
            padding: '12px 16px', 
            borderRadius: '6px', 
            marginBottom: '20px', 
            fontWeight: '600', 
            textAlign: 'center' 
          }}>
            {message}
          </div>
        )}

        {/* Filters Section */}
        <div style={{ 
          background: '#f8f9fa', 
          border: '1px solid #ddd', 
          borderRadius: '8px', 
          padding: '20px', 
          marginBottom: '30px' 
        }}>
          <h3 style={{ color: '#0a57b8', fontSize: '16px', marginBottom: '16px', marginTop: 0 }}>🔍 Filter Logs</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            {/* Employee Filter */}
            <div>
              <label style={{ display: 'block', color: '#0a57b8', fontWeight: '700', marginBottom: '8px', fontSize: '14px' }}>Employee:</label>
              <select 
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', fontFamily: 'inherit', fontSize: '14px' }}
              >
                <option value="all">-- All Employees --</option>
                {employees.map(emp => (
                  <option key={emp.admin_id} value={emp.admin_id}>{emp.name}</option>
                ))}
              </select>
            </div>

            {/* Action Filter */}
            <div>
              <label style={{ display: 'block', color: '#0a57b8', fontWeight: '700', marginBottom: '8px', fontSize: '14px' }}>Action:</label>
              <select 
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', fontFamily: 'inherit', fontSize: '14px' }}
              >
                <option value="all">-- All Actions --</option>
                {actionTypes.map(action => (
                  <option key={action} value={action}>{action}</option>
                ))}
              </select>
            </div>

            {/* Date From */}
            <div>
              <label style={{ display: 'block', color: '#0a57b8', fontWeight: '700', marginBottom: '8px', fontSize: '14px' }}>From Date:</label>
              <input 
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', fontFamily: 'inherit', fontSize: '14px' }}
              />
            </div>

            {/* Date To */}
            <div>
              <label style={{ display: 'block', color: '#0a57b8', fontWeight: '700', marginBottom: '8px', fontSize: '14px' }}>To Date:</label>
              <input 
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', fontFamily: 'inherit', fontSize: '14px' }}
              />
            </div>
          </div>

          <button 
            onClick={clearFilters}
            style={{ background: '#95a5a6', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '14px' }}
          >
            Clear Filters
          </button>
        </div>

        {/* Results Summary */}
        <div style={{ 
          background: '#e3f2fd', 
          border: '1px solid #90caf9', 
          borderRadius: '6px', 
          padding: '16px', 
          marginBottom: '20px' 
        }}>
          <strong style={{ color: '#0a57b8', fontSize: '15px' }}>Total Records:</strong> <span style={{ color: '#0a57b8', fontSize: '18px', fontWeight: '700' }}>{filteredLogs.length}</span> of {auditLogs.length}
        </div>

        {/* Audit Logs Table */}
        {filteredLogs.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '14px'
            }}>
              <thead>
                <tr style={{ background: '#0a57b8', color: '#fff' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '700', borderBottom: '2px solid #0a57b8' }}>Employee</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '700', borderBottom: '2px solid #0a57b8' }}>Action</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '700', borderBottom: '2px solid #0a57b8' }}>Date & Time</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '700', borderBottom: '2px solid #0a57b8' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, idx) => (
                  <tr 
                    key={idx} 
                    style={{ 
                      background: idx % 2 === 0 ? '#f8f9fa' : '#fff',
                      borderBottom: '1px solid #e0e0e0',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#fffacd'}
                    onMouseLeave={(e) => e.currentTarget.style.background = idx % 2 === 0 ? '#f8f9fa' : '#fff'}
                  >
                    <td style={{ padding: '12px', color: '#0a57b8', fontWeight: '600' }}>
                      {getEmployeeName(log.admin_id)}
                    </td>
                    <td style={{ padding: '12px', color: '#333', fontWeight: '700' }}>
                      <span style={{ 
                        background: getActionColor(log.action), 
                        color: '#fff', 
                        padding: '4px 8px', 
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: '700'
                      }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ padding: '12px', color: '#666' }}>
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td style={{ padding: '12px', color: '#555', maxWidth: '300px', wordWrap: 'break-word' }}>
                      {log.details ? (
                        <span style={{ color: '#333' }}>
                          {formatDetails(log.action, log.details)}
                        </span>
                      ) : (
                        'N/A'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ 
            background: '#f5f5f5', 
            border: '1px solid #ddd', 
            borderRadius: '6px', 
            padding: '40px', 
            textAlign: 'center' 
          }}>
            <p style={{ color: '#666', fontSize: '16px', margin: 0 }}>No audit logs found matching your filters.</p>
          </div>
        )}

        {/* Legend */}
        <div style={{ 
          background: '#f8f9fa', 
          border: '1px solid #ddd', 
          borderRadius: '6px', 
          padding: '16px', 
          marginTop: '30px' 
        }}>
          <h4 style={{ color: '#0a57b8', fontSize: '14px', marginTop: 0, marginBottom: '12px' }}>📌 Action Types:</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', fontSize: '13px' }}>
            <div><span style={{ background: '#2196F3', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: '600', fontSize: '11px' }}>LOGIN</span> - User login</div>
            <div><span style={{ background: '#4CAF50', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: '600', fontSize: '11px' }}>SUBMIT_REPORT</span> - Report submission</div>
            <div><span style={{ background: '#FF9800', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: '600', fontSize: '11px' }}>TASK_UPDATE</span> - Task completion</div>
            <div><span style={{ background: '#9C27B0', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: '600', fontSize: '11px' }}>PROFILE_UPDATE</span> - Profile change</div>
            <div><span style={{ background: '#F44336', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: '600', fontSize: '11px' }}>PASSWORD_CHANGE</span> - Password change</div>
          </div>
        </div>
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
