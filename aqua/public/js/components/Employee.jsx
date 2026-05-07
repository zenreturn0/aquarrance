const Employee = ({ user }) => {
  const { useState, useEffect } = React;
  const [assignedAquariums, setAssignedAquariums] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [reports, setReports] = useState([]);
  const [showReportForm, setShowReportForm] = useState(false);
  const [newReport, setNewReport] = useState({ aquarium: '', aquariumId: '', note: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  
  useEffect(() => {
    const fetchAquariums = async () => {
      try {
        const response = await fetch(`/api/employee/aquariums?userId=${user.id}&role=${user.role}`);
        const data = await response.json();
        if (data.ok) {
          setAssignedAquariums(data.aquariums);
        }
      } catch (err) {
        console.error('Error fetching aquariums:', err);
      }
    };
    
    if (user) fetchAquariums();
  }, [user]);

  // Fetch tasks
  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const response = await fetch(`/api/employee/tasks?userId=${user.id}&role=${user.role}`);
        const data = await response.json();
        if (data.ok) {
          setMyTasks(data.tasks);
        }
      } catch (err) {
        console.error('Error fetching tasks:', err);
      }
    };
    
    if (user) fetchTasks();
  }, [user]);

  // Fetch reports
  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await fetch(`/api/employee/reports?userId=${user.id}&role=${user.role}`);
        const data = await response.json();
        if (data.ok) {
          setReports(data.reports);
        }
      } catch (err) {
        console.error('Error fetching reports:', err);
      } finally {
        setLoading(false);
      }
    };
    
    if (user) fetchReports();
  }, [user]);

  const completeTask = async (id) => {
    try {
      const response = await fetch(`/api/employee/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, role: user.role, status: 'completed' })
      });
      
      if (response.ok) {
        setMyTasks(prev => prev.map(t => t.task_id === id ? { ...t, status: 'completed' } : t));
        setMessage('✓ Task marked as completed!');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('Error completing task:', err);
      setMessage('Error updating task');
    }
  };

  const submitReport = async () => {
    if (!newReport.aquariumId || !newReport.note.trim()) {
      setMessage('Please fill in all fields');
      return;
    }
    
    try {
      const response = await fetch('/api/employee/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          role: user.role,
          aquariumId: newReport.aquariumId,
          note: newReport.note
        })
      });
      
      const data = await response.json();
      if (data.ok) {
        setReports([{
          report_id: data.reportId,
          aquarium: newReport.aquarium,
          date: new Date().toISOString().split('T')[0],
          note: newReport.note,
          status: 'submitted'
        }, ...reports]);
        
        setNewReport({ aquarium: '', aquariumId: '', note: '' });
        setShowReportForm(false);
        setMessage('✓ Report submitted successfully!');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('Error submitting report:', err);
      setMessage('Error submitting report');
    }
  };

  const pendingTasks = myTasks.filter(t => t.status === 'pending');
  const completedTasks = myTasks.filter(t => t.status === 'completed');

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div className="spinner"></div>
        <p style={{ color: '#666', marginTop: '16px' }}>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="employee-dashboard">
      <div className="content-frame">
        <h2 className="page-title">MY DASHBOARD</h2>
        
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

        <div style={{ marginBottom: '30px' }}>
          <h3 style={{ color: '#0a57b8', fontSize: '18px', marginBottom: '16px' }}>👤 Welcome, {user?.name || 'Employee'}!</h3>
          <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>Role: <strong>{user?.role || 'Employee'}</strong> | Email: <strong>{user?.email || 'Not set'}</strong></p>
        </div>

        {/* Assigned Aquariums */}
        <div style={{ marginBottom: '30px' }}>
          <h3 style={{ color: '#0a57b8', fontSize: '18px', marginBottom: '16px' }}>🐠 Assigned Aquariums ({assignedAquariums.length})</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
            {assignedAquariums.map(aq => (
              <div key={aq.aquarium_id} style={{ 
                background: '#f8f9fa', 
                border: '2px solid #0a57b8', 
                borderRadius: '8px', 
                padding: '16px',
                transition: 'transform 0.2s, box-shadow 0.2s'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(10, 87, 184, 0.2)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                <div style={{ fontWeight: '700', color: '#0a57b8', marginBottom: '8px', fontSize: '16px' }}>{aq.name}</div>
                <div style={{ fontSize: '14px', color: '#666', marginBottom: '4px' }}>Status: <span style={{ color: '#26a65b', fontWeight: '600' }}>✓ {aq.status}</span></div>
                <div style={{ fontSize: '14px', color: '#666' }}>Last Checked: <strong>{aq.lastChecked}</strong></div>
              </div>
            ))}
          </div>
        </div>

        {/* My Tasks */}
        <div style={{ marginBottom: '30px' }}>
          <h3 style={{ color: '#0a57b8', fontSize: '18px', marginBottom: '16px' }}>✓ My Tasks ({pendingTasks.length} pending)</h3>
          
          {pendingTasks.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ color: '#e74c3c', fontSize: '14px', marginBottom: '12px' }}>Pending Tasks:</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {pendingTasks.map(task => (
                  <div key={task.task_id} style={{
                    background: task.priority === 'high' ? '#ffebee' : '#f5f5f5',
                    border: `1px solid ${task.priority === 'high' ? '#ef5350' : '#ddd'}`,
                    borderLeft: `4px solid ${task.priority === 'high' ? '#e74c3c' : '#f39c12'}`,
                    borderRadius: '6px',
                    padding: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: '600', color: '#333', marginBottom: '4px' }}>{task.title}</div>
                      <div style={{ fontSize: '13px', color: '#666' }}>Due: <strong>{task.dueDate}</strong> | Priority: <span style={{ color: task.priority === 'high' ? '#e74c3c' : '#f39c12', fontWeight: '600' }}>{task.priority.toUpperCase()}</span></div>
                    </div>
                    <button 
                      onClick={() => completeTask(task.task_id)}
                      style={{ background: '#26a65b', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', whiteSpace: 'nowrap', marginLeft: '12px' }}
                    >
                      ✓ Mark Done
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {completedTasks.length > 0 && (
            <div>
              <h4 style={{ color: '#26a65b', fontSize: '14px', marginBottom: '12px' }}>Completed ({completedTasks.length}):</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {completedTasks.map(task => (
                  <div key={task.task_id} style={{
                    background: '#d4edda',
                    border: '1px solid #c3e6cb',
                    borderRadius: '6px',
                    padding: '12px 16px',
                    opacity: 0.7
                  }}>
                    <div style={{ fontWeight: '600', color: '#155724', textDecoration: 'line-through', marginBottom: '4px' }}>{task.title}</div>
                    <div style={{ fontSize: '13px', color: '#155724' }}>Completed ✓</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Submit Report */}
        <div style={{ marginBottom: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ color: '#0a57b8', fontSize: '18px', margin: 0 }}>📝 Daily Reports</h3>
            <button 
              onClick={() => setShowReportForm(!showReportForm)}
              style={{ background: '#0a57b8', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
            >
              {showReportForm ? '✕ Cancel' : '+ New Report'}
            </button>
          </div>

          {showReportForm && (
            <div style={{ background: '#f8f9fa', border: '1px solid #ddd', borderRadius: '8px', padding: '20px', marginBottom: '20px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', color: '#0a57b8', fontWeight: '700', marginBottom: '8px' }}>Select Aquarium:</label>
                <select 
                  value={newReport.aquariumId}
                  onChange={(e) => {
                    const selected = assignedAquariums.find(aq => aq.aquarium_id === parseInt(e.target.value));
                    setNewReport({ 
                      ...newReport, 
                      aquariumId: e.target.value,
                      aquarium: selected ? selected.name : ''
                    });
                  }}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', fontFamily: 'inherit', fontSize: '14px' }}
                >
                  <option value="">-- Choose an aquarium --</option>
                  {assignedAquariums.map(aq => (
                    <option key={aq.aquarium_id} value={aq.aquarium_id}>{aq.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', color: '#0a57b8', fontWeight: '700', marginBottom: '8px' }}>Report Notes:</label>
                <textarea 
                  value={newReport.note}
                  onChange={(e) => setNewReport({ ...newReport, note: e.target.value })}
                  placeholder="Describe the aquarium conditions, any observations, issues, or actions taken..."
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', fontFamily: 'inherit', fontSize: '14px', minHeight: '100px', resize: 'vertical' }}
                />
              </div>

              <button 
                onClick={submitReport}
                style={{ background: '#26a65b', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '14px', marginRight: '8px' }}
              >
                Submit Report
              </button>
              <button 
                onClick={() => setShowReportForm(false)}
                style={{ background: '#95a5a6', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '14px' }}
              >
                Cancel
              </button>
            </div>
          )}

          {reports.length > 0 && (
            <div>
              <h4 style={{ color: '#0a57b8', fontSize: '14px', marginBottom: '12px' }}>Recent Reports:</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {reports.slice(0, 5).map(report => (
                  <div key={report.report_id} style={{
                    background: '#e8f4f8',
                    border: '1px solid #b8e6f5',
                    borderRadius: '6px',
                    padding: '16px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div style={{ fontWeight: '700', color: '#0a57b8' }}>{report.aquarium}</div>
                      <div style={{ fontSize: '12px', color: '#666', background: '#d4edda', color: '#155724', padding: '4px 8px', borderRadius: '4px', fontWeight: '600' }}>✓ {report.status.toUpperCase()}</div>
                    </div>
                    <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>Date: <strong>{report.date}</strong></div>
                    <div style={{ fontSize: '14px', color: '#333', fontStyle: 'italic' }}>{report.note}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

window.Employee = Employee;
