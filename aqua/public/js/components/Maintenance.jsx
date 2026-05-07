const Maintenance = ({ user }) => {
  const { useState, useEffect } = React;
  const [tasks, setTasks] = useState([]);
  const [aquariums, setAquariums] = useState([]);
  const [newTask, setNewTask] = useState({ title: '', description: '', frequency: 'Weekly', aquariumId: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [calendarDate, setCalendarDate] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [taskModalDate, setTaskModalDate] = useState(null);
  const [taskForDate, setTaskForDate] = useState({ title: '', description: '', frequency: 'Weekly', aquariumId: '' });
  const [editingTask, setEditingTask] = useState(null);

  const isSuperAdmin = user?.role === 'superadmin';

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    const fetchAquariums = async () => {
      try {
        const params = new URLSearchParams({ includeInactive: 'true' });
        if (user && user.id) {
          params.append('userId', user.id);
          params.append('userRole', user.role || 'admin');
        }
        const res = await fetch(`/api/aquariums?${params}`);
        const data = await res.json();
        if (data.ok && data.aquariums && data.aquariums.length > 0) {
          setAquariums(data.aquariums.filter(a => a.is_active !== false));
        }
      } catch (err) {
        console.error('Error fetching aquariums:', err);
      }
    };
    fetchAquariums();
  }, []);

  const fetchTasks = async () => {
    try {
      // ⚠️ REQUIRED: Pass userId and role to prevent data leakage
      let url = `/api/maintenance/tasks?role=${user?.role}`;
      if (user && user.id) {
        url += `&userId=${encodeURIComponent(user.id)}`;
      }
      const response = await fetch(url);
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
        setMessage('Task updated!');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      console.error('Error updating task:', error);
      setMessage('Error updating task');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const addTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    await submitTask(newTask.title, newTask.description, newTask.frequency, new Date().toISOString().split('T')[0], newTask.aquariumId || null, () => {
      setNewTask({ title: '', description: '', frequency: 'Weekly', aquariumId: '' });
    });
  };

  const addTaskForDate = async (e) => {
    e.preventDefault();
    if (!taskForDate.title.trim() || !taskModalDate) return;
    await submitTask(taskForDate.title, taskForDate.description, taskForDate.frequency, taskModalDate, taskForDate.aquariumId || null, () => {
      setTaskModalDate(null);
      setTaskForDate({ title: '', description: '', frequency: 'Weekly', aquariumId: '' });
    });
  };

  const submitTask = async (title, description, frequency, dueDate, aquariumId, onSuccess) => {
    try {
      const response = await fetch('/api/maintenance/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          frequency,
          dueDate,
          aquariumId: aquariumId || null,
          role: user?.role,
          createdById: user?.id
        })
      });
      const data = await response.json();
      if (data.ok) {
        onSuccess();
        setMessage('Task added!');
        setTimeout(() => setMessage(''), 3000);
        fetchTasks();
      } else {
        setMessage(data.message || 'Could not add task');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      console.error('Error adding task:', error);
      setMessage('Error adding task');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const deleteTask = async (id) => {
    const confirmModal = document.createElement('div');
    confirmModal.style.cssText = `
      position: fixed; top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0, 0, 0, 0.5); display: flex; align-items: center; justify-content: center; z-index: 9999; backdrop-filter: blur(4px);
    `;
    const dialog = document.createElement('div');
    dialog.style.cssText = `
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(240, 248, 255, 0.98) 100%); padding: 36px; border-radius: 20px; box-shadow: 0 20px 60px rgba(14, 165, 233, 0.25);
      max-width: 400px; text-align: center; border: 1px solid rgba(14, 165, 233, 0.2);
    `;
    const msgEl = document.createElement('p');
    msgEl.style.cssText = 'margin: 0 0 28px 0; font-size: 16px; color: #0369a1; font-weight: 600;';
    msgEl.textContent = 'Delete this maintenance task?';
    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = 'display: flex; gap: 12px; justify-content: center;';
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = 'flex: 1; padding: 12px 24px; background: #f0f4ff; color: #0284c7; border: 1px solid rgba(14, 165, 233, 0.2); border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 14px; transition: all 0.2s ease;';
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.style.cssText = 'flex: 1; padding: 12px 24px; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; border: none; border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 14px; transition: all 0.2s ease;';
    cancelBtn.onclick = () => confirmModal.remove();
    deleteBtn.onclick = async () => {
      confirmModal.remove();
      try {
        const response = await fetch(`/api/maintenance/tasks/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: user?.role, userId: user?.id })
        });
        const data = await response.json();
        if (data.ok) {
          setTasks(tasks.filter(t => t.id !== id));
          setMessage('Task removed!');
          setTimeout(() => setMessage(''), 3000);
        } else {
          setMessage('Error deleting task');
          setTimeout(() => setMessage(''), 3000);
        }
      } catch (error) {
        console.error('Error deleting task:', error);
        setMessage('Error deleting task');
        setTimeout(() => setMessage(''), 3000);
      }
    };
    buttonContainer.appendChild(cancelBtn);
    buttonContainer.appendChild(deleteBtn);
    dialog.appendChild(msgEl);
    dialog.appendChild(buttonContainer);
    confirmModal.appendChild(dialog);
    document.body.appendChild(confirmModal);
  };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const todayStr = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  const getCalendarGrid = () => {
    const { year, month } = calendarDate;
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const startDay = first.getDay();
    const daysInMonth = last.getDate();
    const prevMonth = new Date(year, month, 0);
    const daysPrev = prevMonth.getDate();
    const rows = [];
    let day = 1;
    let nextMonthDay = 1;
    const today = todayStr();
    for (let row = 0; row < 6; row++) {
      const week = [];
      for (let col = 0; col < 7; col++) {
        const cellIndex = row * 7 + col;
        let value, other, dateStr;
        if (cellIndex < startDay) {
          const d = daysPrev - startDay + cellIndex + 1;
          value = d;
          other = true;
          dateStr = (month === 0 ? year - 1 : year) + '-' + String(month === 0 ? 12 : month).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        } else if (day <= daysInMonth) {
          value = day;
          other = false;
          dateStr = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
          day++;
        } else {
          value = nextMonthDay;
          other = true;
          dateStr = (month === 11 ? year + 1 : year) + '-' + String(month === 11 ? 1 : month + 2).padStart(2, '0') + '-' + String(nextMonthDay).padStart(2, '0');
          nextMonthDay++;
        }
        week.push({ value, other, dateStr, isToday: dateStr === today });
      }
      rows.push(week);
    }
    return rows;
  };

  const openAddTaskForDate = (dateStr) => {
    setTaskModalDate(dateStr);
    setTaskForDate({ title: '', description: '', frequency: 'Weekly' });
  };

  const openEditTask = (task) => {
    setEditingTask({
      id: task.id,
      title: task.title,
      description: task.description || '',
      frequency: task.frequency || 'Weekly',
      nextDue: task.nextDue,
      aquariumId: task.aquariumId ? String(task.aquariumId) : ''
    });
  };

  const saveEditTask = async (e) => {
    e.preventDefault();
    if (!editingTask || !editingTask.title.trim()) return;
    try {
      const response = await fetch(`/api/maintenance/tasks/${editingTask.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editingTask.title.trim(),
          description: editingTask.description.trim() || null,
          frequency: editingTask.frequency,
          dueDate: editingTask.nextDue,
          aquariumId: editingTask.aquariumId || null,
          role: user?.role,
          userId: user?.id
        })
      });
      const data = await response.json();
      if (data.ok) {
        setEditingTask(null);
        setMessage('Task updated!');
        setTimeout(() => setMessage(''), 3000);
        fetchTasks();
      } else {
        setMessage(data.message || 'Could not update task');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      console.error('Error updating task:', error);
      setMessage('✗ Error updating task');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const prevMonth = () => {
    setCalendarDate(prev => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { year: prev.year, month: prev.month - 1 };
    });
  };

  const nextMonth = () => {
    setCalendarDate(prev => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { year: prev.year, month: prev.month + 1 };
    });
  };

  const overdueTasks = tasks.filter(t => !t.completed && new Date(t.nextDue) < new Date());
  const upcomingTasks = tasks.filter(t => !t.completed && new Date(t.nextDue) >= new Date());
  const completedTasks = tasks.filter(t => t.completed);

  return (
    <div className="content-frame">
      <h2 className="page-title">Maintenance Schedule</h2>

      {message && (
        <div className="maintenance-message" style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.15) 100%)', color: '#059669', padding: '14px 18px', borderRadius: '12px', marginBottom: '24px', fontWeight: '600', textAlign: 'center', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
          {message}
        </div>
      )}

      <div className="maintenance-layout">
        <div className="maintenance-calendar-panel">
          <div className="maintenance-calendar-window-dots">
            <span /><span /><span />
          </div>
          <div className="maintenance-calendar-header">
            <span className="maintenance-calendar-month-year">
              {monthNames[calendarDate.month]} {calendarDate.year}
            </span>
            <div className="maintenance-calendar-nav">
              <button type="button" className="maintenance-calendar-nav-btn" onClick={prevMonth} aria-label="Previous month">&lt;</button>
              <button type="button" className="maintenance-calendar-nav-btn" onClick={nextMonth} aria-label="Next month">&gt;</button>
            </div>
          </div>
          <div className="maintenance-calendar-grid-wrap">
            <div className="maintenance-calendar-days-row">
              {dayNames.map(d => <div key={d} className="maintenance-calendar-day-name">{d}</div>)}
            </div>
            {getCalendarGrid().map((row, ri) => (
              <div key={ri} className="maintenance-calendar-dates-row">
                {row.map((cell, ci) => {
                  const tasksOnDate = tasks.filter(t => t.nextDue === cell.dateStr);
                  const hasTasks = tasksOnDate.length > 0;
                  const pendingTasks = tasksOnDate.filter(t => !t.completed);
                  const completedTasks = tasksOnDate.filter(t => t.completed);
                  const cellClass = hasTasks 
                    ? (completedTasks.length > 0 && pendingTasks.length === 0 ? 'all-completed' : (pendingTasks.length > 0 ? 'has-pending' : ''))
                    : '';
                  
                  return (
                    <div
                      key={ci}
                      role={isSuperAdmin ? 'button' : undefined}
                      tabIndex={isSuperAdmin ? 0 : undefined}
                      className={`maintenance-calendar-cell ${cell.other ? 'other-month' : ''} ${cell.isToday ? 'today' : ''} ${!isSuperAdmin ? 'view-only' : ''} ${hasTasks ? 'has-tasks' : ''} ${cellClass}`}
                      onClick={() => isSuperAdmin && openAddTaskForDate(cell.dateStr)}
                      onKeyDown={isSuperAdmin ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAddTaskForDate(cell.dateStr); } } : undefined}
                    >
                      <span className="maintenance-calendar-cell-date">{cell.value}</span>
                      <div className="maintenance-calendar-cell-tasks">
                        {tasksOnDate.map(t => (
                          <div key={t.id} className={`maintenance-calendar-cell-task ${t.completed ? 'completed' : 'pending'}`} title={t.aquariumName ? `${t.title} (${t.aquariumName})` : t.title}>
                            {t.completed ? '' : ''} {t.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="maintenance-schedule-overview">
          <h3 className="maintenance-schedule-overview-title">Schedule Overview</h3>
          <div className="maintenance-schedule-overview-content">
            {loading ? (
              <p style={{ color: '#0284c7', margin: 0, fontSize: '14px' }}>Loading…</p>
            ) : (
              <>
                {isSuperAdmin && (
                  <div className="maintenance-add-task-block">
                    <h4 style={{ color: '#0369a1', marginTop: 0, marginBottom: '16px', fontSize: '16px', fontWeight: '700', letterSpacing: '-0.3px' }}>Add New Task</h4>
                    <form onSubmit={addTask}>
                      <input
                        type="text"
                        placeholder="Task title"
                        value={newTask.title}
                        onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                        className="maintenance-form-input"
                      />
                      <textarea
                        placeholder="Task description"
                        value={newTask.description}
                        onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                        className="maintenance-form-input"
                        style={{ minHeight: '60px', resize: 'vertical' }}
                      />
                      <select
                        value={newTask.frequency}
                        onChange={(e) => setNewTask({ ...newTask, frequency: e.target.value })}
                        className="maintenance-form-input"
                      >
                        <option>Daily</option>
                        <option>Weekly</option>
                        <option>Bi-weekly</option>
                        <option>Monthly</option>
                      </select>
                      <label style={{ fontSize: '14px', fontWeight: '700', color: '#0369a1', marginBottom: '6px', display: 'block', marginTop: '8px' }}>Aquarium</label>
                      <select
                        value={newTask.aquariumId}
                        onChange={(e) => setNewTask({ ...newTask, aquariumId: e.target.value })}
                        className="maintenance-form-input"
                      >
                        <option value="">All aquariums</option>
                        {aquariums.map(a => (
                          <option key={a.aquarium_id} value={a.aquarium_id}>{a.name}</option>
                        ))}
                      </select>
                      <button type="submit" className="maintenance-add-task-btn">Add Task</button>
                    </form>
                  </div>
                )}

                {overdueTasks.length > 0 && (
                  <div className="maintenance-task-group">
                    <h4 className="maintenance-task-group-title overdue">OVERDUE ({overdueTasks.length})</h4>
                    {overdueTasks.map(task => (
                      <div key={task.id} className="maintenance-task-card overdue">
                        <div className="maintenance-task-info">
                          <div className="maintenance-task-title">{task.title}</div>
                          {task.description && <div className="maintenance-task-desc">{task.description}</div>}
                          <div className="maintenance-task-meta">Due: {task.nextDue} · {task.frequency}{task.aquariumName ? ` · ${task.aquariumName}` : ' · All aquariums'}</div>
                        </div>
                        {(isSuperAdmin && (
                          <div className="maintenance-task-actions">
                            <button type="button" className="maintenance-btn-edit" onClick={() => openEditTask(task)}>Edit</button>
                            <button type="button" className="maintenance-btn-done" onClick={() => toggleTask(task.id, task.completed)}>✓ Done</button>
                            <button type="button" className="maintenance-btn-delete" onClick={() => deleteTask(task.id)}>Delete</button>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {upcomingTasks.length > 0 && (
                  <div className="maintenance-task-group">
                    <h4 className="maintenance-task-group-title upcoming">UPCOMING ({upcomingTasks.length})</h4>
                    {upcomingTasks.map(task => (
                      <div key={task.id} className="maintenance-task-card upcoming">
                        <div className="maintenance-task-info">
                          <div className="maintenance-task-title">{task.title}</div>
                          {task.description && <div className="maintenance-task-desc">{task.description}</div>}
                          <div className="maintenance-task-meta">Due: {task.nextDue} · {task.frequency}{task.aquariumName ? ` · ${task.aquariumName}` : ' · All aquariums'}</div>
                        </div>
                        {(isSuperAdmin && (
                          <div className="maintenance-task-actions">
                            <button type="button" className="maintenance-btn-edit" onClick={() => openEditTask(task)}>Edit</button>
                            <button type="button" className="maintenance-btn-done" onClick={() => toggleTask(task.id, task.completed)}>✓ Done</button>
                            <button type="button" className="maintenance-btn-delete secondary" onClick={() => deleteTask(task.id)}>Delete</button>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {completedTasks.length > 0 && (
                  <div className="maintenance-task-group">
                    <h4 className="maintenance-task-group-title completed">COMPLETED ({completedTasks.length})</h4>
                    {completedTasks.map(task => (
                      <div key={task.id} className="maintenance-task-card completed">
                        <div className="maintenance-task-info">
                          <div className="maintenance-task-title">{task.title}</div>
                          {task.description && <div className="maintenance-task-desc">{task.description}</div>}
                          <div className="maintenance-task-meta">Completed: {task.lastCompleted}{task.aquariumName ? ` · ${task.aquariumName}` : ' · All aquariums'}</div>
                        </div>
                        {isSuperAdmin && (
                          <div className="maintenance-task-actions">
                            <button type="button" className="maintenance-btn-edit" onClick={() => openEditTask(task)}>Edit</button>
                            <button type="button" className="maintenance-btn-undo" onClick={() => toggleTask(task.id, task.completed)}>Undo</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!loading && tasks.length === 0 && !isSuperAdmin && (
                  <p style={{ color: '#0284c7', margin: 0, fontSize: '14px' }}>No scheduled tasks.</p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {taskModalDate && isSuperAdmin && (
        <div className="maintenance-add-task-modal-overlay" onClick={() => setTaskModalDate(null)}>
          <div className="maintenance-add-task-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="maintenance-add-task-modal-title">Add task for {taskModalDate}</h3>
            <p className="maintenance-add-task-modal-subtitle">What task will you put on this date?</p>
            <form onSubmit={addTaskForDate}>
              <input
                type="text"
                placeholder="Task title"
                value={taskForDate.title}
                onChange={(e) => setTaskForDate({ ...taskForDate, title: e.target.value })}
                className="maintenance-form-input"
                autoFocus
              />
              <textarea
                placeholder="Task description (optional)"
                value={taskForDate.description}
                onChange={(e) => setTaskForDate({ ...taskForDate, description: e.target.value })}
                className="maintenance-form-input"
                style={{ minHeight: '60px', resize: 'vertical' }}
              />
              <select
                value={taskForDate.frequency}
                onChange={(e) => setTaskForDate({ ...taskForDate, frequency: e.target.value })}
                className="maintenance-form-input"
              >
                <option>Daily</option>
                <option>Weekly</option>
                <option>Bi-weekly</option>
                <option>Monthly</option>
              </select>
              <label style={{ fontSize: '14px', fontWeight: '700', color: '#0369a1', marginBottom: '6px', display: 'block', marginTop: '8px' }}>Aquarium</label>
              <select
                value={taskForDate.aquariumId}
                onChange={(e) => setTaskForDate({ ...taskForDate, aquariumId: e.target.value })}
                className="maintenance-form-input"
              >
                <option value="">All aquariums</option>
                {aquariums.map(a => (
                  <option key={a.aquarium_id} value={a.aquarium_id}>{a.name}</option>
                ))}
              </select>
              <div className="maintenance-add-task-modal-actions">
                <button type="button" className="maintenance-modal-cancel" onClick={() => setTaskModalDate(null)}>Cancel</button>
                <button type="submit" className="maintenance-add-task-btn">Add Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingTask && isSuperAdmin && (
        <div className="maintenance-add-task-modal-overlay" onClick={() => setEditingTask(null)}>
          <div className="maintenance-add-task-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="maintenance-add-task-modal-title">Edit task</h3>
            <p className="maintenance-add-task-modal-subtitle">Update title, description, frequency, or due date.</p>
            <form onSubmit={saveEditTask}>
              <input
                type="text"
                placeholder="Task title"
                value={editingTask.title}
                onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                className="maintenance-form-input"
                autoFocus
              />
              <textarea
                placeholder="Task description (optional)"
                value={editingTask.description}
                onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                className="maintenance-form-input"
                style={{ minHeight: '60px', resize: 'vertical' }}
              />
              <select
                value={editingTask.frequency}
                onChange={(e) => setEditingTask({ ...editingTask, frequency: e.target.value })}
                className="maintenance-form-input"
              >
                <option>Daily</option>
                <option>Weekly</option>
                <option>Bi-weekly</option>
                <option>Monthly</option>
              </select>
              <input
                type="date"
                value={editingTask.nextDue || ''}
                onChange={(e) => setEditingTask({ ...editingTask, nextDue: e.target.value })}
                className="maintenance-form-input"
              />
              <label style={{ fontSize: '14px', fontWeight: '700', color: '#0369a1', marginBottom: '6px', display: 'block', marginTop: '8px' }}>Aquarium</label>
              <select
                value={editingTask.aquariumId || ''}
                onChange={(e) => setEditingTask({ ...editingTask, aquariumId: e.target.value })}
                className="maintenance-form-input"
              >
                <option value="">All aquariums</option>
                {aquariums.map(a => (
                  <option key={a.aquarium_id} value={a.aquarium_id}>{a.name}</option>
                ))}
              </select>
              <div className="maintenance-add-task-modal-actions">
                <button type="button" className="maintenance-modal-cancel" onClick={() => setEditingTask(null)}>Cancel</button>
                <button type="submit" className="maintenance-add-task-btn">Save changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
