const UserManagement = ({ user }) => {
  const { useState, useEffect } = React;
  const [admins, setAdmins] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ username: '', name: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState('employees');
  const [confirmDialog, setConfirmDialog] = useState({ show: false, title: '', message: '', action: null });
  
  // Audit trail filters
  const [selectedEmployee, setSelectedEmployee] = useState('all');
  const [selectedAction, setSelectedAction] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    fetchAdmins();
    fetchAuditTrail();
  }, []);

  async function fetchAdmins() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admins?role=superadmin&userId=${user.id}`);
      const j = await res.json();
      if (j.ok) setAdmins(j.admins);
    } catch (err) {
      console.error('Fetch admins error:', err);
    }
    setLoading(false);
  }

  async function fetchAuditTrail() {
    try {
      const res = await fetch(`/api/employee-audit-trail?userId=${user.id}&role=${user.role}`);
      const j = await res.json();
      if (j.ok) setAuditLogs(j.activities || []);
    } catch (err) {
      console.error('Fetch audit trail error:', err);
    }
  }

  async function handleAddAdmin(e) {
    e.preventDefault();
    try {
      const res = await fetch('/api/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: newAdmin.username,
          name: newAdmin.name,
          email: newAdmin.email,
          password: newAdmin.password,
          role: 'superadmin',
          userId: user.id
        })
      });
      const j = await res.json();
      if (j.ok) {
        setMessage('Admin created successfully!');
        setNewAdmin({ username: '', name: '', email: '', password: '' });
        setShowAddForm(false);
        fetchAdmins();
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error creating admin');
      }
    } catch (err) {
      setMessage('Error: ' + err.message);
    }
  }

  async function handleDeleteAdmin(adminId) {
    setConfirmDialog({
      show: true,
      title: 'Delete Admin',
      message: 'Are you sure you want to delete this admin permanently? This action cannot be undone.',
      action: async () => {
        try {
          const res = await fetch(`/api/admins/${adminId}?role=superadmin&userId=${user.id}`, {
            method: 'DELETE'
          });
          const j = await res.json();
          if (j.ok) {
            setMessage('Admin deleted successfully!');
            fetchAdmins();
            setTimeout(() => setMessage(''), 3000);
          }
        } catch (err) {
          setMessage('Error deleting admin');
        }
        setConfirmDialog({ show: false, title: '', message: '', action: null });
      }
    });
  }

  async function handleDeactivateAdmin(adminId) {
    setConfirmDialog({
      show: true,
      title: 'Deactivate Admin',
      message: 'Are you sure you want to deactivate this admin? They will not be able to login until reactivated.',
      action: async () => {
        try {
          const res = await fetch(`/api/admins/${adminId}/deactivate?role=superadmin&userId=${user.id}`, {
            method: 'PUT'
          });
          const j = await res.json();
          if (j.ok) {
            setMessage('Admin deactivated successfully!');
            fetchAdmins();
            setTimeout(() => setMessage(''), 3000);
          } else {
            setMessage('Error deactivating admin');
          }
        } catch (err) {
          setMessage('Error deactivating admin');
        }
        setConfirmDialog({ show: false, title: '', message: '', action: null });
      }
    });
  }

  async function handleActivateAdmin(adminId) {
    setConfirmDialog({
      show: true,
      title: 'Activate Admin',
      message: 'Activate this admin account? They will be able to login again.',
      action: async () => {
        try {
          const res = await fetch(`/api/admins/${adminId}/activate?role=superadmin&userId=${user.id}`, {
            method: 'PUT'
          });
          const j = await res.json();
          if (j.ok) {
            setMessage('Admin activated successfully!');
            fetchAdmins();
            setTimeout(() => setMessage(''), 3000);
          } else {
            setMessage('Error activating admin');
          }
        } catch (err) {
          setMessage('Error activating admin');
        }
        setConfirmDialog({ show: false, title: '', message: '', action: null });
      }
    });
  }

  // Get action types for filter
  const actionTypes = [...new Set(auditLogs.map(log => log.action))].filter(Boolean);

  // Get employee name from ID
  const getEmployeeName = (adminId) => {
    const emp = admins.find(e => e.admin_id == adminId);
    return emp ? emp.name : `Employee #${adminId}`;
  };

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

  // Clear filters
  const clearFilters = () => {
    setSelectedEmployee('all');
    setSelectedAction('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="user-management">
      <div className="content-frame">
        <h2 className="page-title">USER MANAGEMENT</h2>

        {/* Confirmation Modal */}
        {confirmDialog.show && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
            <div style={{
              background: '#fff',
              borderRadius: '12px',
              padding: '32px',
              maxWidth: '400px',
              width: '90%',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
              textAlign: 'center'
            }}>
              <h3 style={{ 
                color: '#0a57b8', 
                fontSize: '20px', 
                marginTop: 0, 
                marginBottom: '16px' 
              }}>
                ⚠️ {confirmDialog.title}
              </h3>
              <p style={{ 
                color: '#666', 
                fontSize: '15px', 
                marginBottom: '32px',
                lineHeight: '1.5'
              }}>
                {confirmDialog.message}
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button
                  onClick={() => setConfirmDialog({ show: false, title: '', message: '', action: null })}
                  style={{
                    background: '#95a5a6',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 32px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#7f8c8d'}
                  onMouseLeave={(e) => e.target.style.background = '#95a5a6'}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDialog.action}
                  style={{
                    background: '#e74c3c',
                    color: '#fff',
                    border: 'none',
                    padding: '10px 32px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.background = '#c0392b'}
                  onMouseLeave={(e) => e.target.style.background = '#e74c3c'}
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {message && (
          <div className={`message-box ${message.includes('Error') ? 'error' : 'success'}`}>
            {message}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '30px', borderBottom: '2px solid #e0e0e0' }}>
          <button 
            onClick={() => setActiveTab('employees')}
            style={{
              background: 'none',
              border: 'none',
              padding: '12px 20px',
              fontSize: '16px',
              fontWeight: activeTab === 'employees' ? '700' : '500',
              color: activeTab === 'employees' ? '#0a57b8' : '#666',
              cursor: 'pointer',
              borderBottom: activeTab === 'employees' ? '3px solid #0a57b8' : 'none',
              marginBottom: '-2px'
            }}
          >
            👥 Employees
          </button>
          <button 
            onClick={() => setActiveTab('audit')}
            style={{
              background: 'none',
              border: 'none',
              padding: '12px 20px',
              fontSize: '16px',
              fontWeight: activeTab === 'audit' ? '700' : '500',
              color: activeTab === 'audit' ? '#0a57b8' : '#666',
              cursor: 'pointer',
              borderBottom: activeTab === 'audit' ? '3px solid #0a57b8' : 'none',
              marginBottom: '-2px'
            }}
          >
            📋 Audit Trail
          </button>
        </div>

        {/* Employees Tab */}
        {activeTab === 'employees' && (
          <div>
            <div className="user-mgmt-controls">
              <button className="add-user-btn" onClick={() => setShowAddForm(!showAddForm)}>
                {showAddForm ? 'Cancel' : '+ Add New Employee'}
              </button>
            </div>

        {showAddForm && (
          <div className="add-user-form">
            <h3>Add New Employee</h3>
            <form onSubmit={handleAddAdmin}>
              <div className="form-group">
                <label>Username:</label>
                <input 
                  type="text"
                  value={newAdmin.username}
                  onChange={(e) => setNewAdmin({...newAdmin, username: e.target.value})}
                  required
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label>Name:</label>
                <input 
                  type="text"
                  value={newAdmin.name}
                  onChange={(e) => setNewAdmin({...newAdmin, name: e.target.value})}
                  required
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label>Email:</label>
                <input 
                  type="email"
                  value={newAdmin.email}
                  onChange={(e) => setNewAdmin({...newAdmin, email: e.target.value})}
                  required
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label>Password:</label>
                <input 
                  type="password"
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({...newAdmin, password: e.target.value})}
                  required
                  className="form-input"
                />
              </div>
              <button type="submit" className="save-btn">Create Employee</button>
            </form>
          </div>
        )}

        <div className="users-table">
          <h3>Active Employees</h3>
          {loading ? (
            <p>Loading...</p>
          ) : admins.length === 0 ? (
            <p>No employees found</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((admin) => (
                  <tr key={admin.admin_id} style={{ opacity: admin.is_active ? 1 : 0.6 }}>
                    <td>{admin.admin_id}</td>
                    <td>{admin.username}</td>
                    <td>{admin.name}</td>
                    <td>{admin.email}</td>
                    <td>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: '600',
                        background: admin.is_active ? '#d4edda' : '#f8d7da',
                        color: admin.is_active ? '#155724' : '#721c24'
                      }}>
                        {admin.is_active ? '✓ Active' : '✕ Inactive'}
                      </span>
                    </td>
                    <td>{new Date(admin.created_at).toLocaleDateString()}</td>
                    <td>
                      {admin.is_active ? (
                        <button 
                          className="deactivate-btn"
                          onClick={() => handleDeactivateAdmin(admin.admin_id)}
                          style={{
                            background: '#ff9800',
                            color: '#fff',
                            border: 'none',
                            padding: '6px 12px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: '600',
                            marginRight: '6px'
                          }}
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button 
                          className="activate-btn"
                          onClick={() => handleActivateAdmin(admin.admin_id)}
                          style={{
                            background: '#26a65b',
                            color: '#fff',
                            border: 'none',
                            padding: '6px 12px',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: '600',
                            marginRight: '6px'
                          }}
                        >
                          Activate
                        </button>
                      )}
                      <button 
                        className="delete-btn"
                        onClick={() => handleDeleteAdmin(admin.admin_id)}
                        style={{
                          background: '#e74c3c',
                          color: '#fff',
                          border: 'none',
                          padding: '6px 12px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
          </div>
        )}

        {/* Audit Trail Tab */}
        {activeTab === 'audit' && (
          <div>
            {/* Filter Section */}
            <div style={{ 
              background: '#f8f9fa', 
              border: '1px solid #ddd', 
              borderRadius: '8px', 
              padding: '20px', 
              marginBottom: '30px' 
            }}>
              <h3 style={{ color: '#0a57b8', fontSize: '16px', marginBottom: '16px', marginTop: 0 }}>🔍 Filter Logs</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', color: '#0a57b8', fontWeight: '700', marginBottom: '8px', fontSize: '14px' }}>Employee:</label>
                  <select 
                    value={selectedEmployee}
                    onChange={(e) => setSelectedEmployee(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', fontFamily: 'inherit', fontSize: '14px' }}
                  >
                    <option value="all">-- All Employees --</option>
                    {admins.map(emp => (
                      <option key={emp.admin_id} value={emp.admin_id}>{emp.name}</option>
                    ))}
                  </select>
                </div>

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

                <div>
                  <label style={{ display: 'block', color: '#0a57b8', fontWeight: '700', marginBottom: '8px', fontSize: '14px' }}>From Date:</label>
                  <input 
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', fontFamily: 'inherit', fontSize: '14px' }}
                  />
                </div>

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
                            <details>
                              <summary style={{ cursor: 'pointer', color: '#0a57b8', fontWeight: '600' }}>View Details</summary>
                              <pre style={{ 
                                background: '#f5f5f5', 
                                padding: '8px', 
                                borderRadius: '4px', 
                                marginTop: '8px',
                                fontSize: '12px',
                                overflow: 'auto'
                              }}>
                                {typeof log.details === 'string' ? log.details : JSON.stringify(JSON.parse(log.details), null, 2)}
                              </pre>
                            </details>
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
    'DELETE_AQUARIUM': '#D32F2F'
  };
  return colorMap[action] || '#757575';
}

