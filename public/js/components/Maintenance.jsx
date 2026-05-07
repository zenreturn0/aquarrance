const Maintenance = ({ user }) => {
  const { useState, useEffect } = React;
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState({ title: '', description: '', frequency: 'Weekly' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Only superadmin can create tasks
  const isSuperAdmin = user?.role === 'superadmin';

  // Fetch tasks on component mount
  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await fetch(`/api/maintenance/tasks?role=${user?.role}`);
      const data = await response.json();
      if (data.ok) {
        setTasks(data.tasks);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = async (id, currentCompleted) => {
    const newStatus = currentCompleted ? 'pending' : 'completed';
    try {
      const response = await fetch(`/api/maintenance/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          userId: user?.id,
          role: user?.role
        })
      });
      const data = await response.json();
      if (data.ok) {
        // Update local state
        const updated = tasks.map(t => {
          if (t.id === id) {
            return {
              ...t,
              completed: !currentCompleted,
              lastCompleted: !currentCompleted ? new Date().toISOString().split('T')[0] : null
            };
          }
          return t;
        });
        setTasks(updated);
        setMessage('✓ Task updated!');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      console.error('Error updating task:', error);
      setMessage('✗ Error updating task');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const addTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    
    try {
      const response = await fetch('/api/maintenance/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTask.title,
          description: newTask.description,
          frequency: newTask.frequency,
          dueDate: new Date().toISOString().split('T')[0],
          role: user?.role,
          createdById: user?.id
        })
      });
      const data = await response.json();
      if (data.ok) {
        setNewTask({ title: '', description: '', frequency: 'Weekly' });
        setMessage('✓ Task added!');
        setTimeout(() => setMessage(''), 3000);
        // Refresh tasks
        fetchTasks();
      }
    } catch (error) {
      console.error('Error adding task:', error);
      setMessage('✗ Error adding task');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const deleteTask = async (id) => {
    // Custom confirmation dialog instead of window.confirm
    const confirmModal = document.createElement('div');
    confirmModal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
    `;
    
    const dialog = document.createElement('div');
    dialog.style.cssText = `
      background: white;
      padding: 32px;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
      max-width: 400px;
      text-align: center;
    `;
    
    const message = document.createElement('p');
    message.style.cssText = 'margin: 0 0 24px 0; font-size: 16px; color: #333;';
    message.textContent = 'Delete this maintenance task?';
    
    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = 'display: flex; gap: 12px; justify-content: center;';
    
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = `
      padding: 10px 24px;
      background: #6c757d;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
    `;
    
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.style.cssText = `
      padding: 10px 24px;
      background: #e74c3c;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
    `;
    
    cancelBtn.onclick = () => confirmModal.remove();
    
    deleteBtn.onclick = async () => {
      confirmModal.remove();
      try {
        const response = await fetch(`/api/maintenance/tasks/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: user?.role,
            userId: user?.id
          })
        });
        const data = await response.json();
        if (data.ok) {
          setTasks(tasks.filter(t => t.id !== id));
          setMessage('✓ Task removed!');
          setTimeout(() => setMessage(''), 3000);
        }
      } catch (error) {
        console.error('Error deleting task:', error);
        setMessage('✗ Error deleting task');
        setTimeout(() => setMessage(''), 3000);
      }
    };
    
    buttonContainer.appendChild(cancelBtn);
    buttonContainer.appendChild(deleteBtn);
    dialog.appendChild(message);
    dialog.appendChild(buttonContainer);
    confirmModal.appendChild(dialog);
    document.body.appendChild(confirmModal);
  };

  const overdueTasks = tasks.filter(t => !t.completed && new Date(t.nextDue) < new Date());
  const upcomingTasks = tasks.filter(t => !t.completed && new Date(t.nextDue) >= new Date());
  const completedTasks = tasks.filter(t => t.completed);

  return (
    <div className="content-frame">
      <h2 className="page-title">MAINTENANCE SCHEDULE</h2>

      {message && <div style={{ background: '#d4edda', color: '#155724', padding: '12px 16px', borderRadius: '6px', marginBottom: '20px', fontWeight: '600', textAlign: 'center' }}>{message}</div>}

      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Only show "Add New Task" form for superadmin */}
        {isSuperAdmin && (
          <div style={{ background: '#f8f9fa', padding: '24px', borderRadius: '8px', marginBottom: '30px' }}>
            <h3 style={{ color: '#0a57b8', marginTop: 0 }}>Add New Task</h3>
            <form onSubmit={addTask}>
              <input 
                type="text" 
                placeholder="Task title" 
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', marginBottom: '12px', fontFamily: 'inherit', fontSize: '14px' }}
              />
              <textarea 
                placeholder="Task description" 
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', marginBottom: '12px', fontFamily: 'inherit', fontSize: '14px', minHeight: '80px', resize: 'vertical' }}
              />
              <select 
                value={newTask.frequency}
                onChange={(e) => setNewTask({ ...newTask, frequency: e.target.value })}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #0a57b8', borderRadius: '6px', marginBottom: '12px', fontFamily: 'inherit', fontSize: '14px' }}
              >
                <option>Daily</option>
                <option>Weekly</option>
                <option>Bi-weekly</option>
                <option>Monthly</option>
              </select>
              <button type="submit" className="save-btn" style={{ width: '100%' }}>Add Task</button>
            </form>
          </div>
        )}

        {overdueTasks.length > 0 && (
          <div style={{ marginBottom: '30px' }}>
            <h3 style={{ color: '#e74c3c', marginTop: 0 }}>⚠️ Overdue Tasks ({overdueTasks.length})</h3>
            {overdueTasks.map(task => (
              <div key={task.id} style={{ background: '#f8d7da', border: '1px solid #f5c6cb', borderRadius: '6px', padding: '16px', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '700', color: '#721c24', marginBottom: '4px' }}>{task.title}</div>
                  <div style={{ fontSize: '14px', color: '#721c24', marginBottom: '4px' }}>{task.description}</div>
                  <div style={{ fontSize: '12px', color: '#721c24' }}>Due: {task.nextDue} | {task.frequency}</div>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginLeft: '16px' }}>
                  <button onClick={() => toggleTask(task.id, task.completed)} style={{ background: '#26a65b', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '12px' }}>✓ Done</button>
                  {isSuperAdmin && (
                    <button onClick={() => deleteTask(task.id)} style={{ background: '#e74c3c', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '12px' }}>Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {upcomingTasks.length > 0 && (
          <div style={{ marginBottom: '30px' }}>
            <h3 style={{ color: '#0a57b8', marginTop: 0 }}>Upcoming Tasks ({upcomingTasks.length})</h3>
            {upcomingTasks.map(task => (
              <div key={task.id} style={{ background: '#e8f4f8', border: '1px solid #b8e6f5', borderRadius: '6px', padding: '16px', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '700', color: '#0a57b8', marginBottom: '4px' }}>{task.title}</div>
                  <div style={{ fontSize: '14px', color: '#333', marginBottom: '4px' }}>{task.description}</div>
                  <div style={{ fontSize: '12px', color: '#666' }}>Due: {task.nextDue} | {task.frequency}</div>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginLeft: '16px' }}>
                  <button onClick={() => toggleTask(task.id, task.completed)} style={{ background: '#26a65b', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '12px' }}>✓ Done</button>
                  {isSuperAdmin && (
                    <button onClick={() => deleteTask(task.id)} style={{ background: '#95a5a6', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '12px' }}>Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {completedTasks.length > 0 && (
          <div style={{ marginBottom: '30px' }}>
            <h3 style={{ color: '#26a65b', marginTop: 0 }}>✓ Completed ({completedTasks.length})</h3>
            {completedTasks.map(task => (
              <div key={task.id} style={{ background: '#d4edda', border: '1px solid #c3e6cb', borderRadius: '6px', padding: '16px', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: 0.7 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '700', color: '#155724', marginBottom: '4px', textDecoration: 'line-through' }}>{task.title}</div>
                  <div style={{ fontSize: '14px', color: '#155724', marginBottom: '4px' }}>{task.description}</div>
                  <div style={{ fontSize: '12px', color: '#155724' }}>Completed: {task.lastCompleted}</div>
                </div>
                <button onClick={() => toggleTask(task.id, task.completed)} style={{ background: '#3498db', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '12px' }}>Undo</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
