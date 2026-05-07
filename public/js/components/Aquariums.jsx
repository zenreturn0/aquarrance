const Aquariums = ({ user }) => {
  const { useState, useEffect } = React;
  const [list, setList] = useState([]);
  const [archivedList, setArchivedList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAquarium, setSelectedAquarium] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [modalSelectedIds, setModalSelectedIds] = useState(new Set());
  const [showArchived, setShowArchived] = useState(false);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [exportDate, setExportDate] = useState(() => {
    const today = new Date();
    return today.toISOString().slice(0, 10); // YYYY-MM-DD
  });

  useEffect(() => {
    fetchList();
    fetchArchived();
  }, []);

  async function fetchList() {
    setLoading(true);
    try {
      const r = await fetch('/api/aquariums?includeInactive=true');
      const j = await r.json();
      if (j.ok && j.aquariums) {
        const normalized = j.aquariums.map(a => ({
          ...a,
          is_active: a.is_active !== null && a.is_active !== undefined ? a.is_active : true
        }));
        setList(normalized);
      }
    } catch (err) {
      console.error('Fetch error:', err);
      setMessage('Error loading aquariums');
      setTimeout(() => setMessage(''), 3000);
    }
    setLoading(false);
  }

  async function fetchArchived() {
    try {
      const r = await fetch('/api/aquariums/archived');
      const j = await r.json();
      if (j.ok && j.aquariums) {
        setArchivedList(j.aquariums);
      }
    } catch (err) {
      console.error('Fetch archived error:', err);
    }
  }

  async function add() {
    try {
      const name = `Aquarium ${list.length + 1}`;
      const res = await fetch('/api/aquariums', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ name, userId: user?.id || 1, role: user?.role || 'user' }) 
      });
      const j = await res.json();
      if (j.ok && j.aquarium) {
        setList(prev => [...prev, j.aquarium]);
        setMessage('✓ Aquarium added!');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('Add error:', err);
      setMessage('Error adding aquarium');
      setTimeout(() => setMessage(''), 3000);
    }
  }

  async function deleteSelected() {
    if (modalSelectedIds.size === 0) {
      setMessage('Please select at least one aquarium to delete');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    const countToDelete = modalSelectedIds.size;
    const idsToDelete = Array.from(modalSelectedIds);

    try {
      console.log('Deleting aquariums:', idsToDelete);
      const deletePromises = idsToDelete.map(id => {
        const aquariumId = typeof id === 'number' ? id : parseInt(id);
        console.log('Deleting aquarium ID:', aquariumId);
        return fetch(`/api/aquariums/${aquariumId}?userId=${user?.id || 1}&role=${user?.role || 'user'}`, { 
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' }
        })
          .then(async r => {
            const contentType = r.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
              const text = await r.text();
              console.error('Non-JSON response for delete', aquariumId, ':', text.substring(0, 200));
              return { ok: false, error: `Server returned ${r.status}: ${r.statusText}` };
            }
            const json = await r.json();
            console.log('Delete response for', aquariumId, ':', json);
            return json;
          })
          .catch(err => {
            console.error('Delete fetch error for', aquariumId, ':', err);
            return { ok: false, error: err.message };
          });
      });
      
      const results = await Promise.all(deletePromises);
      const allOk = results.every(j => j.ok);

      if (allOk) {
        setList(prev => prev.filter(a => !modalSelectedIds.has(a.aquarium_id)));
        setModalSelectedIds(new Set());
        setShowDeleteModal(false);
        fetchArchived();
        setMessage(`✓ ${countToDelete} aquarium(s) deleted and archived!`);
        setTimeout(() => setMessage(''), 3000);
      } else {
        const errors = results.filter(r => !r.ok).map(r => r.error).join(', ');
        setMessage('Some aquariums could not be deleted: ' + errors);
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      console.error('Delete error:', err);
      setMessage('Error removing aquarium(s): ' + err.message);
      setTimeout(() => setMessage(''), 5000);
    }
  }

  async function deactivateSelected() {
    if (modalSelectedIds.size === 0) {
      setMessage('Please select at least one aquarium to deactivate');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    const countToDeactivate = modalSelectedIds.size;
    const idsToDeactivate = Array.from(modalSelectedIds);

    try {
      const userRole = user?.role;
      const userId = user?.id;
      console.log('Deactivating with user:', { role: userRole, id: userId });
      
      if (!userRole || (userRole !== 'admin' && userRole !== 'superadmin')) {
        setMessage('Error: You must be an admin or superadmin to deactivate aquariums');
        setTimeout(() => setMessage(''), 5000);
        return;
      }
      
      console.log('Deactivating aquariums:', idsToDeactivate);
      const deactivatePromises = idsToDeactivate.map(id => {
        const aquariumId = typeof id === 'number' ? id : parseInt(id);
        console.log('Deactivating aquarium ID:', aquariumId);
        return fetch(`/api/aquariums/${aquariumId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            is_active: false,
            userId: userId || 1,
            role: userRole
          })
        }).then(async r => {
          const contentType = r.headers.get('content-type');
          if (!contentType || !contentType.includes('application/json')) {
            const text = await r.text();
            console.error('Non-JSON response for', aquariumId, ':', text.substring(0, 200));
            return { ok: false, error: `Server returned ${r.status}: ${r.statusText}` };
          }
          const j = await r.json();
          console.log('Deactivate response for', aquariumId, ':', j);
          if (!j.ok) {
            console.error('Deactivate error for', aquariumId, ':', j.error);
          }
          return j;
        })
        .catch(err => {
          console.error('Deactivate fetch error for', aquariumId, ':', err);
          return { ok: false, error: err.message };
        });
      });
      
      const results = await Promise.all(deactivatePromises);
      const allOk = results.every(j => j.ok);

      if (allOk) {
        setList(prev => prev.map(a => 
          modalSelectedIds.has(a.aquarium_id) ? { ...a, is_active: false } : a
        ));
        setModalSelectedIds(new Set());
        setShowDeactivateModal(false);
        setMessage(`✓ ${countToDeactivate} aquarium(s) deactivated!`);
        setTimeout(() => setMessage(''), 3000);
      } else {
        const errors = results.filter(r => !r.ok).map(r => r.error).join(', ');
        setMessage('Some aquariums could not be deactivated: ' + errors);
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      console.error('Deactivate error:', err);
      setMessage('Error deactivating aquarium(s): ' + err.message);
      setTimeout(() => setMessage(''), 5000);
    }
  }

  async function activateSelected() {
    if (modalSelectedIds.size === 0) {
      setMessage('Please select at least one aquarium to activate');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    const countToActivate = modalSelectedIds.size;
    const idsToActivate = Array.from(modalSelectedIds);

    try {
      const userRole = user?.role;
      const userId = user?.id;
      console.log('Activating with user:', { role: userRole, id: userId });
      
      if (!userRole || (userRole !== 'admin' && userRole !== 'superadmin')) {
        setMessage('Error: You must be an admin or superadmin to activate aquariums');
        setTimeout(() => setMessage(''), 5000);
        return;
      }
      
      const activatePromises = idsToActivate.map(id => {
        const aquariumId = typeof id === 'number' ? id : parseInt(id);
        return fetch(`/api/aquariums/${aquariumId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            is_active: true,
            userId: userId || 1,
            role: userRole
          })
        }).then(async r => {
          const contentType = r.headers.get('content-type');
          if (!contentType || !contentType.includes('application/json')) {
            const text = await r.text();
            console.error('Non-JSON response for', aquariumId, ':', text.substring(0, 200));
            return { ok: false, error: `Server returned ${r.status}: ${r.statusText}` };
          }
          const j = await r.json();
          console.log('Activate response for', aquariumId, ':', j);
          if (!j.ok) {
            console.error('Activate error for', aquariumId, ':', j.error);
          }
          return j;
        })
        .catch(err => {
          console.error('Activate fetch error for', aquariumId, ':', err);
          return { ok: false, error: err.message };
        });
      });
      
      const results = await Promise.all(activatePromises);
      const allOk = results.every(j => j.ok);

      if (allOk) {
        setList(prev => prev.map(a => 
          modalSelectedIds.has(a.aquarium_id) ? { ...a, is_active: true } : a
        ));
        setModalSelectedIds(new Set());
        setShowDeactivateModal(false);
        setMessage(`✓ ${countToActivate} aquarium(s) activated!`);
        setTimeout(() => setMessage(''), 3000);
      } else {
        const errors = results.filter(r => !r.ok).map(r => r.error).join(', ');
        setMessage('Some aquariums could not be activated: ' + errors);
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      console.error('Activate error:', err);
      setMessage('Error activating aquarium(s): ' + err.message);
      setTimeout(() => setMessage(''), 5000);
    }
  }

  async function restoreAquarium(archiveId) {
    try {
      const res = await fetch(`/api/aquariums/restore/${archiveId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user?.id || 1,
          role: user?.role || 'user'
        })
      });
      const j = await res.json();
      if (j.ok) {
        fetchList();
        fetchArchived();
        setMessage('✓ Aquarium restored!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error: ' + (j.error || 'Failed to restore aquarium'));
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('Restore error:', err);
      setMessage('Error restoring aquarium');
      setTimeout(() => setMessage(''), 3000);
    }
  }

  function toggleModalSelection(aquariumId) {
    setModalSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(aquariumId)) {
        newSet.delete(aquariumId);
      } else {
        newSet.add(aquariumId);
      }
      return newSet;
    });
  }

  function toggleModalSelectAll() {
    const availableAquariums = list.filter(a => a.is_active !== false);
    if (modalSelectedIds.size === availableAquariums.length) {
      setModalSelectedIds(new Set());
    } else {
      setModalSelectedIds(new Set(availableAquariums.map(a => a.aquarium_id)));
    }
  }

  function openDeleteModal() {
    setModalSelectedIds(new Set());
    setShowDeleteModal(true);
  }

  function openDeactivateModal() {
    setModalSelectedIds(new Set());
    setShowDeactivateModal(true);
  }

  async function updateAquariumName(aquariumId, newName) {
    if (!newName || newName.trim().length === 0) {
      setMessage('Name cannot be empty');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    const payload = { 
      name: newName.trim(), 
      userId: user?.id || 1, 
      role: user?.role || 'user' 
    };
    
    console.log('Sending update request with payload:', payload);

    try {
      const res = await fetch(`/api/aquariums/${aquariumId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const j = await res.json();
      console.log('Server response:', j);
      if (j.ok) {
        setList(prev => prev.map(a => a.aquarium_id === aquariumId ? { ...a, name: newName.trim() } : a));
        setEditingId(null);
        setEditingName('');
        setMessage('✓ Aquarium name updated!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error: ' + (j.error || 'Failed to update aquarium'));
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      console.error('Update error:', err);
      setMessage('Error updating aquarium: ' + (err.message || 'Unknown error'));
      setTimeout(() => setMessage(''), 5000);
    }
  }

  function startEdit(aquarium) {
    setEditingId(aquarium.aquarium_id);
    setEditingName(aquarium.name);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingName('');
  }

  function exportToPDF(aquarium, dateString) {
    const element = document.createElement('div');
    element.style.padding = '40px';
    element.style.fontFamily = 'Arial, sans-serif';
    element.style.backgroundColor = '#fff';

    const today = new Date();
    const selectedDate = dateString ? new Date(dateString + 'T00:00:00') : today;
    const selectedDateStr = selectedDate.toLocaleDateString();

    // Simple mock history row for the selected date with values inside normal ranges
    const historyRows = [
      {
        dateStr: selectedDateStr,
        ph: (6.8 + Math.random() * 0.4).toFixed(2),        // 6.8–7.2
        tds: Math.round(260 + Math.random() * 80),         // 260–340 ppm
        ammonia: (0.01 + Math.random() * 0.03).toFixed(3), // 0.01–0.04 mg/L
        turbidity: (1.5 + Math.random() * 1.0).toFixed(2), // 1.5–2.5 NTU
        temp: (26 + Math.random() * 2).toFixed(1)          // 26–28 °C
      }
    ];

    const historyTableRows = historyRows
      .map(
        row => `
        <tr>
          <td style="padding:6px 10px; border-bottom:1px solid #eee;">${row.dateStr}</td>
          <td style="padding:6px 10px; border-bottom:1px solid #eee; text-align:center;">${row.ph}</td>
          <td style="padding:6px 10px; border-bottom:1px solid #eee; text-align:center;">${row.tds}</td>
          <td style="padding:6px 10px; border-bottom:1px solid #eee; text-align:center;">${row.ammonia}</td>
          <td style="padding:6px 10px; border-bottom:1px solid #eee; text-align:center;">${row.turbidity}</td>
          <td style="padding:6px 10px; border-bottom:1px solid #eee; text-align:center;">${row.temp}</td>
        </tr>`
      )
      .join('');

    const html = `
      <h1 style="color: #0a57b8; text-align: center; margin-bottom: 30px; font-size: 28px;">
        ${aquarium.name}
      </h1>
      
      <h2 style="color: #0a57b8; margin-top: 30px; margin-bottom: 10px; font-size: 18px;">
        Current Sensor Snapshot
      </h2>
      <div style="line-height: 1.8; font-size: 15px; margin-bottom: 20px;">
        <div>✓ pH Level: 7.0</div>
        <div>✓ Temperature: 26 °C</div>
        <div>✓ Turbidity: 2.5 NTU</div>
        <div>✓ Ammonia: 0.02 mg/L</div>
        <div>✓ Total Dissolved Solids: 350 ppm</div>
      </div>

      <h2 style="color: #0a57b8; margin-top: 25px; margin-bottom: 10px; font-size: 18px;">
        History for ${selectedDateStr}
      </h2>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 30px;">
        <thead>
          <tr style="background:#f2f6fb; color:#0a57b8;">
            <th style="padding:8px 10px; text-align:left;">Date</th>
            <th style="padding:8px 10px; text-align:center;">pH</th>
            <th style="padding:8px 10px; text-align:center;">TDS (ppm)</th>
            <th style="padding:8px 10px; text-align:center;">Ammonia (mg/L)</th>
            <th style="padding:8px 10px; text-align:center;">Turbidity (NTU)</th>
            <th style="padding:8px 10px; text-align:center;">Temperature (°C)</th>
          </tr>
        </thead>
        <tbody>
          ${historyTableRows}
        </tbody>
      </table>
      
      <div style="margin-top: 20px; padding-top: 12px; border-top: 2px solid #e0e0e0;">
        <p style="color: #999; font-size: 12px; text-align: center;">
          Generated on ${today.toLocaleString()}
        </p>
      </div>
    `;
    
    element.innerHTML = html;
    
    const opt = {
      margin: 10,
      filename: `${aquarium.name.replace(/\s+/g, '_')}_${new Date().getTime()}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' }
    };
    
    if (window.html2pdf) {
      window.html2pdf().set(opt).from(element).save();
    } else {
      console.error('html2pdf library not loaded');
      alert('PDF library is loading. Please try again in a moment.');
    }
  }

  return (
    <div className="aquariums">
      <div className="content-frame">
        <h2 className="page-title">AQUARIUMS</h2>
        
        {message && <div style={{ background: '#d4edda', color: '#155724', padding: '12px 16px', borderRadius: '6px', marginBottom: '20px', fontWeight: '600', textAlign: 'center' }}>{message}</div>}
        
        <div className="aq-controls" style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="add" onClick={add}>+ ADD AQUARIUM</button>
          {list.length > 0 && (
            <>
              <button 
                className="remove" 
                onClick={openDeleteModal}
              >
                − DELETE AQUARIUM
              </button>
              {(user?.role === 'admin' || user?.role === 'superadmin') && (
                <button 
                  onClick={openDeactivateModal}
                  style={{ 
                    background: '#e67e22', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '8px 16px', 
                    borderRadius: '4px', 
                    cursor: 'pointer', 
                    fontWeight: '600'
                  }}
                >
                  ⏸ DEACTIVATE AQUARIUM
                </button>
              )}
            </>
          )}
          <button 
            onClick={() => setShowArchived(!showArchived)}
            style={{ background: showArchived ? '#95a5a6' : '#7f8c8d', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: '600' }}
          >
            {showArchived ? 'HIDE ARCHIVE' : 'SHOW ARCHIVE'} ({archivedList.length})
          </button>
        </div>
        
        {loading ? (
          <div className="spinner-container">
            <div className="spinner"></div>
            <div className="spinner-text">Loading aquariums...</div>
          </div>
        ) : list.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#0a57b8', fontSize: '18px', fontWeight: '600' }}>
            No aquariums yet. Click "+ ADD AQUARIUM" to create one!
          </div>
        ) : (
          <>
            <div className="aq-grid">
              {list.map(a => (
                <div 
                  className="aq-card" 
                  key={a.aquarium_id}
                  style={{ 
                    opacity: a.is_active === false ? 0.6 : 1,
                    border: '1px solid #ddd',
                    position: 'relative',
                    background: a.is_active === false ? '#f8f9fa' : 'transparent'
                  }}
                >
                  {a.is_active === false && (
                    <div style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      background: '#e74c3c',
                      color: '#fff',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: '600',
                      zIndex: 10
                    }}>
                      INACTIVE
                    </div>
                  )}
                {editingId === a.aquarium_id && (user?.role === 'admin' || user?.role === 'superadmin') ? (
                  <div className="aq-edit-container">
                    <input 
                      type="text" 
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      placeholder="Aquarium name"
                      autoFocus
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          updateAquariumName(a.aquarium_id, editingName);
                        }
                      }}
                      className="aq-edit-input"
                    />
                    <div className="aq-edit-buttons">
                      <button 
                        className="aq-save-btn"
                        onClick={() => updateAquariumName(a.aquarium_id, editingName)}
                      >
                        Save
                      </button>
                      <button 
                        className="aq-cancel-btn"
                        onClick={cancelEdit}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="aq-title-wrapper">
                      <div className="aq-title">{a.name.toUpperCase()}</div>
                      {(user?.role === 'admin' || user?.role === 'superadmin') && (
                        <button 
                          className="aq-edit-btn"
                          onClick={() => startEdit(a)}
                          title="Edit aquarium name"
                        >
                          ✎
                        </button>
                      )}
                    </div>
                    <div className="aq-box-wrapper">
                      <div className="aq-box" />
                      <button className="aq-view-btn" onClick={() => setSelectedAquarium(a)}>View</button>
                    </div>
                  </>
                )}
              </div>
              ))}
            </div>
            
            {showArchived && archivedList.length > 0 && (
              <div style={{ marginTop: '40px' }}>
                <h3 style={{ color: '#0a57b8', marginBottom: '20px', fontSize: '20px', fontWeight: '600' }}>
                  ARCHIVED AQUARIUMS ({archivedList.length})
                </h3>
                <div className="aq-grid">
                  {archivedList.map(a => (
                    <div 
                      className="aq-card" 
                      key={a.archive_id}
                      style={{ 
                        opacity: 0.7,
                        border: '2px dashed #95a5a6',
                        background: '#f8f9fa'
                      }}
                    >
                      <div className="aq-title-wrapper">
                        <div className="aq-title" style={{ color: '#7f8c8d' }}>{a.name.toUpperCase()}</div>
                        <div style={{
                          background: '#95a5a6',
                          color: '#fff',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '10px',
                          fontWeight: '600'
                        }}>
                          ARCHIVED
                        </div>
                      </div>
                      <div style={{ fontSize: '11px', color: '#7f8c8d', marginBottom: '10px' }}>
                        Archived: {new Date(a.archived_at).toLocaleDateString()}
                      </div>
                      <div className="aq-box-wrapper">
                        <div className="aq-box" />
                        {(user?.role === 'admin' || user?.role === 'superadmin') && (
                          <button 
                            onClick={() => restoreAquarium(a.archive_id)}
                            style={{
                              background: '#27ae60',
                              color: '#fff',
                              border: 'none',
                              padding: '8px 16px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontWeight: '600',
                              fontSize: '12px'
                            }}
                          >
                            ↺ RESTORE
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Delete Modal */}
        {showDeleteModal && (
          <div className="aq-modal-overlay" onClick={() => setShowDeleteModal(false)}>
            <div className="aq-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', maxHeight: '80vh', overflow: 'auto' }}>
              <button className="aq-modal-close" onClick={() => setShowDeleteModal(false)}>✕</button>
              <h3 style={{ color: '#e74c3c', marginBottom: '20px' }}>Select Aquariums to Delete</h3>
              <p style={{ marginBottom: '20px', color: '#666' }}>Selected aquariums will be moved to archive.</p>
              
              <div style={{ marginBottom: '20px' }}>
                <button 
                  onClick={toggleModalSelectAll}
                  style={{ 
                    background: '#3498db', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '6px 12px', 
                    borderRadius: '4px', 
                    cursor: 'pointer', 
                    fontWeight: '600',
                    marginBottom: '15px'
                  }}
                >
                  {modalSelectedIds.size === list.filter(a => a.is_active !== false).length ? 'DESELECT ALL' : 'SELECT ALL'}
                </button>
              </div>

              <div style={{ maxHeight: '400px', overflowY: 'auto', border: '1px solid #ddd', borderRadius: '4px', padding: '10px' }}>
                {list.filter(a => a.is_active !== false).map(a => (
                  <label 
                    key={a.aquarium_id}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '10px', 
                      cursor: 'pointer',
                      borderRadius: '4px',
                      marginBottom: '5px',
                      background: modalSelectedIds.has(a.aquarium_id) ? '#e3f2fd' : 'transparent'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={modalSelectedIds.has(a.aquarium_id)}
                      onChange={() => toggleModalSelection(a.aquarium_id)}
                      style={{ width: '20px', height: '20px', marginRight: '10px', cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '16px', fontWeight: '600' }}>{a.name}</span>
                  </label>
                ))}
                {list.filter(a => a.is_active !== false).length === 0 && (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>No active aquariums available</div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px', justifyContent: 'flex-end' }}>
                <button 
                  onClick={() => {
                    setShowDeleteModal(false);
                    setModalSelectedIds(new Set());
                  }}
                  style={{ 
                    background: '#95a5a6', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '10px 20px', 
                    borderRadius: '4px', 
                    cursor: 'pointer', 
                    fontWeight: '600' 
                  }}
                >
                  Cancel
                </button>
                <button 
                  onClick={deleteSelected}
                  disabled={modalSelectedIds.size === 0}
                  style={{ 
                    background: modalSelectedIds.size === 0 ? '#ccc' : '#e74c3c', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '10px 20px', 
                    borderRadius: '4px', 
                    cursor: modalSelectedIds.size === 0 ? 'not-allowed' : 'pointer', 
                    fontWeight: '600' 
                  }}
                >
                  Delete Selected ({modalSelectedIds.size})
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Deactivate/Activate Modal */}
        {showDeactivateModal && (
          <div className="aq-modal-overlay" onClick={() => setShowDeactivateModal(false)}>
            <div className="aq-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', maxHeight: '80vh', overflow: 'auto' }}>
              <button className="aq-modal-close" onClick={() => setShowDeactivateModal(false)}>✕</button>
              <h3 style={{ color: '#e67e22', marginBottom: '20px' }}>Select Aquariums to Deactivate/Activate</h3>
              
              <div style={{ marginBottom: '20px' }}>
                <button 
                  onClick={toggleModalSelectAll}
                  style={{ 
                    background: '#3498db', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '6px 12px', 
                    borderRadius: '4px', 
                    cursor: 'pointer', 
                    fontWeight: '600',
                    marginBottom: '15px'
                  }}
                >
                  {modalSelectedIds.size === list.length ? 'DESELECT ALL' : 'SELECT ALL'}
                </button>
              </div>

              <div style={{ maxHeight: '400px', overflowY: 'auto', border: '1px solid #ddd', borderRadius: '4px', padding: '10px' }}>
                {list.map(a => (
                  <label 
                    key={a.aquarium_id}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '10px', 
                      cursor: 'pointer',
                      borderRadius: '4px',
                      marginBottom: '5px',
                      background: modalSelectedIds.has(a.aquarium_id) ? '#e3f2fd' : 'transparent',
                      opacity: a.is_active === false ? 0.7 : 1
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={modalSelectedIds.has(a.aquarium_id)}
                      onChange={() => toggleModalSelection(a.aquarium_id)}
                      style={{ width: '20px', height: '20px', marginRight: '10px', cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '16px', fontWeight: '600', marginRight: '10px' }}>{a.name}</span>
                    {a.is_active === false && (
                      <span style={{ 
                        background: '#e74c3c', 
                        color: '#fff', 
                        padding: '2px 8px', 
                        borderRadius: '4px', 
                        fontSize: '10px', 
                        fontWeight: '600' 
                      }}>
                        INACTIVE
                      </span>
                    )}
                  </label>
                ))}
                {list.length === 0 && (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>No aquariums available</div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px', justifyContent: 'flex-end' }}>
                <button 
                  onClick={() => {
                    setShowDeactivateModal(false);
                    setModalSelectedIds(new Set());
                  }}
                  style={{ 
                    background: '#95a5a6', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '10px 20px', 
                    borderRadius: '4px', 
                    cursor: 'pointer', 
                    fontWeight: '600' 
                  }}
                >
                  Cancel
                </button>
                {(() => {
                  const selected = Array.from(modalSelectedIds).map(id => list.find(a => a.aquarium_id === id));
                  const hasInactive = selected.some(a => a?.is_active === false);
                  return hasInactive ? (
                    <button 
                      onClick={activateSelected}
                      disabled={modalSelectedIds.size === 0}
                      style={{ 
                        background: modalSelectedIds.size === 0 ? '#ccc' : '#27ae60', 
                        color: '#fff', 
                        border: 'none', 
                        padding: '10px 20px', 
                        borderRadius: '4px', 
                        cursor: modalSelectedIds.size === 0 ? 'not-allowed' : 'pointer', 
                        fontWeight: '600' 
                      }}
                    >
                      Activate Selected ({modalSelectedIds.size})
                    </button>
                  ) : (
                    <button 
                      onClick={deactivateSelected}
                      disabled={modalSelectedIds.size === 0}
                      style={{ 
                        background: modalSelectedIds.size === 0 ? '#ccc' : '#e67e22', 
                        color: '#fff', 
                        border: 'none', 
                        padding: '10px 20px', 
                        borderRadius: '4px', 
                        cursor: modalSelectedIds.size === 0 ? 'not-allowed' : 'pointer', 
                        fontWeight: '600' 
                      }}
                    >
                      Deactivate Selected ({modalSelectedIds.size})
                    </button>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
        
        {selectedAquarium && (
          <div className="aq-modal-overlay" onClick={() => setSelectedAquarium(null)}>
            <div className="aq-modal" onClick={(e) => e.stopPropagation()}>
              <button className="aq-modal-close" onClick={() => setSelectedAquarium(null)}>✕</button>
              <h3>{selectedAquarium.name}</h3>
              
              <h4 className="aq-modal-section">SENSOR RESULTS</h4>
              <div className="aq-modal-content">
                <div className="aq-metric">pH level: 7.0</div>
                <div className="aq-metric">Temperature: 26°C</div>
                <div className="aq-metric">Turbidity: 2.5 NTU</div>
                <div className="aq-metric">Ammonia: 0.02 mg/L</div>
                <div className="aq-metric">Total Dissolved Solids: 350 ppm</div>
              </div>

              <div style={{ marginTop: '20px', marginBottom: '10px' }}>
                <label style={{ fontWeight: '600', color: '#fff', marginRight: '10px' }}>
                  Select Date to Export:
                </label>
                <input
                  type="date"
                  value={exportDate}
                  onChange={(e) => setExportDate(e.target.value)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '4px',
                    border: '1px solid #ccc',
                    fontFamily: 'inherit',
                    fontSize: '14px'
                  }}
                />
              </div>

              <button className="aq-export-btn" onClick={() => exportToPDF(selectedAquarium, exportDate)}>📥 Export to PDF</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
