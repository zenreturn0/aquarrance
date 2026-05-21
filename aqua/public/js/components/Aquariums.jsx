const Aquariums = ({ user }) => {
  const { useState, useEffect } = React;
  
  // Fish type to water type mapping
  const FISH_WATER_TYPE_MAP = {
    'Arowana': 'Fresh Water',
    'Flowerhorn': 'Fresh Water',
    'Silver Dollar': 'Fresh Water',
    'Janitor Fish (Pleco)': 'Fresh Water',
    'Oscar': 'Fresh Water',
    'Gourami': 'Fresh Water',
    'Angelfish': 'Fresh Water',
    'Mollies': 'Salt Water',
    'Snails': 'Fresh Water',
    'Tetra': 'Fresh Water',
    'Goldfish': 'Fresh Water',
    'Catfish': 'Fresh Water',
    'Knifefish': 'Fresh Water',
    'Parrotfish': 'Salt Water',
    'Bichir': 'Fresh Water'
  };

  // Function to get water type based on fish type
  const getWaterTypeForFish = (fishType) => {
    if (!fishType || fishType === '' || fishType === 'Others') {
      return 'Fresh Water'; // Default
    }
    return FISH_WATER_TYPE_MAP[fishType] || 'Fresh Water';
  };

  // ---- Multi fish-type helpers (fish_type is stored as a comma-separated string) ----
  const FISH_OPTIONS = Object.keys(FISH_WATER_TYPE_MAP);
  const parseFishList = (str) => (str || '').split(',').map(s => s.trim()).filter(Boolean);
  // Add a fish (preset or custom) to a comma-separated list; dedupe case-insensitively.
  const addFishTo = (current, setter, fish, setWater) => {
    const f = (fish || '').trim();
    if (!f) return;
    const listArr = parseFishList(current);
    if (listArr.some(x => x.toLowerCase() === f.toLowerCase())) return;
    setter([...listArr, f].join(', '));
    if (setWater && FISH_WATER_TYPE_MAP[f]) setWater(FISH_WATER_TYPE_MAP[f]);
  };
  const removeFishFrom = (current, setter, fish) => {
    setter(parseFishList(current).filter(x => x !== fish).join(', '));
  };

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
  const [editingFishType, setEditingFishType] = useState('');
  const [editingWaterType, setEditingWaterType] = useState('Fresh Water');
  const [restoreConfirm, setRestoreConfirm] = useState({ show: false, archiveId: null, aquariumName: '' });
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, count: 0, names: [] });
  const [permanentDeleteConfirm, setPermanentDeleteConfirm] = useState({ show: false, archiveId: null, aquariumName: '', confirmText: '' });
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAquariumName, setNewAquariumName] = useState('');
  const [newAquariumWaterType, setNewAquariumWaterType] = useState('Fresh Water');
  const [newAquariumFishType, setNewAquariumFishType] = useState(''); // comma-separated list
  const [newAquariumFishDraft, setNewAquariumFishDraft] = useState(''); // custom fish being typed
  const [editingFishDraft, setEditingFishDraft] = useState(''); // custom fish being typed (edit)
  const [exportDate, setExportDate] = useState(() => {
    const today = new Date();
    return today.toISOString().slice(0, 10);
  });
  const [sensorData, setSensorData] = useState({
    pH: null,
    TDS: null,
    ammonia: null,
    turbidity: null,
    temperature: null
  });
  const [sensorLoading, setSensorLoading] = useState(false);

  useEffect(() => {
    // Clear list immediately when user changes to prevent stale data
    setList([]);
    setArchivedList([]);
    setSelectedAquarium(null);
    setModalSelectedIds(new Set());
    fetchList();
    fetchArchived();
  }, [user]);

  async function fetchList() {
    setLoading(true);
    try {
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
        const normalized = j.aquariums.map(a => ({
          ...a,
          is_active: Boolean(a.is_active)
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
      // DATA ISOLATION: Pass userId and userRole to get only user's archived aquariums
      let url = '/api/aquariums/archived';
      if (user && user.id) {
        url += `?userId=${encodeURIComponent(user.id)}&userRole=${encodeURIComponent(user.role || 'admin')}`;
      }
      const r = await fetch(url);
      const j = await r.json();
      if (j.ok && j.aquariums) {
        setArchivedList(j.aquariums);
      }
    } catch (err) {
      console.error('Fetch archived error:', err);
    }
  }

  async function fetchSensorData(aquariumId) {
    if (!aquariumId) return;
    setSensorLoading(true);
    try {
      // ⚠️ REQUIRED: Pass userId and userRole to prevent data leakage
      let url = `/api/sensors/latest?aquarium_id=${encodeURIComponent(aquariumId)}`;
      if (user && user.id) {
        url += `&userId=${encodeURIComponent(user.id)}&userRole=${encodeURIComponent(user.role || 'admin')}`;
      }
      const r = await fetch(url);
      const j = await r.json();
      if (j && j.ok && j.sensors) {
        setSensorData({
          pH: j.sensors.pH ?? null,
          TDS: j.sensors.TDS ?? null,
          ammonia: j.sensors.ammonia ?? null,
          turbidity: j.sensors.turbidity ?? null,
          temperature: j.sensors.temperature ?? null
        });
      }
    } catch (err) {
      console.error('Error fetching sensor data:', err);
    } finally {
      setSensorLoading(false);
    }
  }

  // Fetch sensor data when aquarium modal opens
  useEffect(() => {
    if (selectedAquarium) {
      fetchSensorData(selectedAquarium.aquarium_id);
      // Refresh sensor data every 5 seconds while modal is open
      const interval = setInterval(() => {
        fetchSensorData(selectedAquarium.aquarium_id);
      }, 5000);
      return () => clearInterval(interval);
    } else {
      // Reset sensor data when modal closes
      setSensorData({
        pH: null,
        TDS: null,
        ammonia: null,
        turbidity: null,
        temperature: null
      });
    }
  }, [selectedAquarium]);

  function openAddModal() {
    setNewAquariumName('');
    setNewAquariumFishType('');
    setShowAddModal(true);
  }

  async function confirmAdd() {
    if (!newAquariumName.trim()) {
      setMessage('Please enter an aquarium name');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    try {
      const res = await fetch('/api/aquariums', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ 
          name: newAquariumName.trim(), 
          water_type: newAquariumWaterType,
          fish_type: newAquariumFishType.trim() || null,
          userId: user?.id || 1, 
          role: user?.role || 'user' 
        }) 
      });
      const j = await res.json();
      if (j.ok && j.aquarium) {
        setList(prev => [...prev, j.aquarium]);
        setShowAddModal(false);
        setNewAquariumName('');
        setNewAquariumWaterType('Fresh Water');
        setNewAquariumFishType('');
        setNewAquariumFishDraft('');
        setMessage('✓ Aquarium added!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error: ' + (j.error || 'Failed to add aquarium'));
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
    const names = list.filter(a => modalSelectedIds.has(a.aquarium_id)).map(a => a.name);
    setDeleteConfirm({ show: true, count: modalSelectedIds.size, names });
  }

  async function confirmDelete() {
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
        setMessage(`✓ ${countToDelete} aquarium(s) deleted!`);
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
    setDeleteConfirm({ show: false, count: 0, names: [] });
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

  async function restoreAquarium(archiveId, aquariumName) {
    setRestoreConfirm({ show: true, archiveId, aquariumName });
  }

  async function confirmRestore() {
    const { archiveId } = restoreConfirm;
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
    setRestoreConfirm({ show: false, archiveId: null, aquariumName: '' });
  }

  async function confirmPermanentDelete() {
    const { archiveId } = permanentDeleteConfirm;
    if (permanentDeleteConfirm.confirmText.toUpperCase() !== 'AQUARIUM') {
      setMessage('Please type AQUARIUM to confirm deletion');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    try {
      const res = await fetch(`/api/aquariums/archive/${archiveId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user?.id || 1,
          role: user?.role || 'user'
        })
      });
      const j = await res.json();
      if (j.ok) {
        fetchArchived();
        setPermanentDeleteConfirm({ show: false, archiveId: null, aquariumName: '', confirmText: '' });
        setMessage('✓ Aquarium permanently deleted!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error: ' + (j.error || 'Failed to delete aquarium'));
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('Permanent delete error:', err);
      setMessage('Error deleting aquarium');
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

  async function updateAquarium(aquariumId, newName, newFishType, newWaterType) {
    if (!newName || newName.trim().length === 0) {
      setMessage('Name cannot be empty');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    const payload = { 
      name: newName.trim(), 
      water_type: newWaterType || 'Fresh Water',
      fish_type: newFishType.trim() || null,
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
        const updatedAquarium = { name: newName.trim(), water_type: newWaterType || 'Fresh Water', fish_type: newFishType.trim() || null };
        setList(prev => prev.map(a => a.aquarium_id === aquariumId ? { ...a, ...updatedAquarium } : a));
        // Update selectedAquarium if it's currently open
        if (selectedAquarium && selectedAquarium.aquarium_id === aquariumId) {
          setSelectedAquarium(prev => ({ ...prev, ...updatedAquarium }));
        }
        setEditingId(null);
        setEditingName('');
        setEditingFishType('');
        setEditingFishDraft('');
        setEditingWaterType('Fresh Water');
        setMessage('✓ Aquarium updated!');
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
    setEditingName(aquarium.name || '');
    setEditingFishType(aquarium.fish_type || '');
    setEditingFishDraft('');
    setEditingWaterType(aquarium.water_type || 'Fresh Water');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingName('');
    setEditingFishType('');
    setEditingFishDraft('');
    setEditingWaterType('Fresh Water');
  }

  function exportToPDF(aquarium, dateString, sensorData) {
    const element = document.createElement('div');
    element.style.padding = '40px';
    element.style.fontFamily = 'Arial, sans-serif';
    element.style.backgroundColor = '#fff';

    const today = new Date();
    const selectedDate = dateString ? new Date(dateString + 'T00:00:00') : today;
    const selectedDateStr = selectedDate.toLocaleDateString();

    // Format creation date
    const createdDate = aquarium.created_at ? new Date(aquarium.created_at).toLocaleDateString() : 'Unknown';
    const exporterName = user?.name || user?.username || 'System User';
    const exporterUsername = user?.username || 'N/A';
    const exporterRole = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'User';

    // Simple mock history row for the selected date with values inside normal ranges
    const historyRows = [
      {
        dateStr: selectedDateStr,
        ph: sensorData?.pH !== null ? parseFloat(sensorData.pH).toFixed(2) : 'N/A',
        tds: sensorData?.TDS !== null ? parseFloat(sensorData.TDS).toFixed(2) : 'N/A',
        ammonia: sensorData?.ammonia !== null ? parseFloat(sensorData.ammonia).toFixed(2) : 'N/A',
        turbidity: sensorData?.turbidity !== null ? parseFloat(sensorData.turbidity).toFixed(2) : 'N/A',
        temp: sensorData?.temperature !== null ? parseFloat(sensorData.temperature).toFixed(2) : 'N/A'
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
      <div style="position: relative; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #0a57b8;">
        <img src="/images/logo.svg" alt="Aquarrance Logo" style="position: absolute; top: 0; left: 0; width: 130px; height: 130px; pointer-events: none;">
        <div style="text-align: center;">
          <h1 style="color: #0a57b8; margin: 0; font-size: 28px;">Aquarrance</h1>
          <p style="color: #999; margin: 4px 0 0 0; font-size: 13px;">Aquarium Management System</p>
        </div>
      </div>
      
      <h1 style="color: #0a57b8; text-align: center; margin-bottom: 30px; font-size: 28px;">
        ${aquarium.name} - Report
      </h1>
      
      <div style="background: #f2f6fb; padding: 15px; border-radius: 6px; margin-bottom: 25px; font-size: 13px; line-height: 1.8; color: #555;">
        <div><strong>Aquarium Created:</strong> ${createdDate}</div>
        <div><strong>Report Generated By:</strong> ${exporterName} (@${exporterUsername}) - ${exporterRole}</div>
        <div><strong>Report Date & Time:</strong> ${today.toLocaleString()}</div>
      </div>
      
      <h2 style="color: #0a57b8; margin-top: 30px; margin-bottom: 10px; font-size: 18px;">
        Aquarium Details
      </h2>
      <div style="background: #f2f6fb; padding: 15px; border-radius: 6px; margin-bottom: 25px; font-size: 13px; line-height: 1.8; color: #555;">
        <div><strong>Fish Type:</strong> ${aquarium.fish_type || 'Not specified'}</div>
        <div><strong>Water Type:</strong> ${aquarium.water_type || 'Not specified'}</div>
      </div>
      
      <h2 style="color: #0a57b8; margin-top: 30px; margin-bottom: 10px; font-size: 18px;">
        Current Sensor Snapshot
      </h2>
      <div style="line-height: 1.8; font-size: 15px; margin-bottom: 20px;">
      <div>✓ pH Level: ${sensorData?.pH !== null ? parseFloat(sensorData.pH).toFixed(2) : 'N/A'}</div>
      <div>✓ Temperature: ${sensorData?.temperature !== null ? parseFloat(sensorData.temperature).toFixed(2) : 'N/A'} °C</div>
      <div>✓ Turbidity: ${sensorData?.turbidity !== null ? parseFloat(sensorData.turbidity).toFixed(2) : 'N/A'} NTU</div>
      <div>✓ Ammonia: ${sensorData?.ammonia !== null ? parseFloat(sensorData.ammonia).toFixed(2) : 'N/A'} mg/L</div>
      <div>✓ Total Dissolved Solids: ${sensorData?.TDS !== null ? parseFloat(sensorData.TDS).toFixed(2) : 'N/A'} ppm</div>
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
          Generated on ${today.toLocaleString()} | Aquarrance Aquarium Management System
        </p>
        <p style="color: #999; font-size: 11px; text-align: center; margin-top: 8px;">
          This report contains sensor data and monitoring information for your aquarium.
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
        <h2 className="page-title" style={{ margin: '0', marginBottom: '24px' }}>AQUARIUMS</h2>
        
        {message && <div style={{ background: '#d4edda', color: '#155724', padding: '12px 16px', borderRadius: '6px', marginBottom: '20px', fontWeight: '600', textAlign: 'center' }}>{message}</div>}
        
        <div className="aq-controls" style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          {user?.role === 'superadmin' && (
            <>
              <button className="add" onClick={openAddModal}>+ ADD AQUARIUM</button>
              {list.length > 0 && (
                <>
                  <button 
                    className="remove" 
                    onClick={openDeleteModal}
                  >
                    − DELETE AQUARIUM
                  </button>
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
                </>
              )}
            </>
          )}
          {user?.role === 'superadmin' && (
            <button 
              onClick={() => setShowArchived(!showArchived)}
              style={{ background: showArchived ? '#95a5a6' : '#7f8c8d', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: '600' }}
            >
              {showArchived ? 'HIDE ARCHIVE' : 'SHOW ARCHIVE'} ({archivedList.length})
            </button>
          )}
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
            <div className="aquariums-grid mt-xl">
              {list.filter(a => a.is_active !== false).map(a => (
                <div 
                  className="aquarium-card-modern" 
                  key={a.aquarium_id}
                >
                {editingId === a.aquarium_id && (user?.role === 'superadmin') ? (
                  <div className="aq-edit-container">
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#333' }}>
                        Aquarium Name
                      </label>
                      <input 
                        type="text" 
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        placeholder="Aquarium name"
                        autoFocus
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            updateAquarium(a.aquarium_id, editingName, editingFishType, editingWaterType);
                          }
                        }}
                        className="aq-edit-input"
                      />
                    </div>
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#333' }}>
                        Water Type
                      </label>
                      <select
                        value={editingWaterType}
                        disabled
                        className="aq-edit-select"
                        style={{ opacity: 0.6, cursor: 'not-allowed', appearance: 'none', WebkitAppearance: 'none', MozAppearance: 'none' }}
                      >
                        <option value="Fresh Water">Fresh Water</option>
                        <option value="Salt Water">Salt Water</option>
                      </select>
                    </div>
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#333' }}>
                        Fish Type
                      </label>
                      {/* Selected fish chips */}
                      {parseFishList(editingFishType).length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                          {parseFishList(editingFishType).map((f) => (
                            <span key={f} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#e0f2fe', border: '1px solid #0ea5e9', color: '#0c4a6e', borderRadius: '999px', padding: '4px 10px', fontSize: '12px', fontWeight: 600 }}>
                              {f}
                              <span
                                onClick={() => removeFishFrom(editingFishType, setEditingFishType, f)}
                                title="Remove"
                                style={{ cursor: 'pointer', fontWeight: 700, color: '#0369a1', lineHeight: 1 }}
                              >×</span>
                            </span>
                          ))}
                        </div>
                      )}
                      <select
                        value=""
                        onChange={(e) => { if (e.target.value) { addFishTo(editingFishType, setEditingFishType, e.target.value, setEditingWaterType); } }}
                        className="aq-edit-select"
                        style={{ marginBottom: '8px' }}
                      >
                        <option value="">+ Add a fish from the list…</option>
                        {FISH_OPTIONS.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          placeholder="Or type a custom fish…"
                          className="aq-edit-input"
                          value={editingFishDraft}
                          style={{ flex: 1 }}
                          onChange={(e) => setEditingFishDraft(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addFishTo(editingFishType, setEditingFishType, editingFishDraft, setEditingWaterType);
                              setEditingFishDraft('');
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => { addFishTo(editingFishType, setEditingFishType, editingFishDraft, setEditingWaterType); setEditingFishDraft(''); }}
                          style={{ background: '#0ea5e9', color: '#fff', border: 'none', borderRadius: '8px', padding: '0 14px', fontWeight: 700, cursor: 'pointer' }}
                        >+ Add</button>
                      </div>
                    </div>
                    <div className="aq-edit-buttons">
                      <button 
                        className="aq-save-btn"
                        onClick={() => updateAquarium(a.aquarium_id, editingName, editingFishType, editingWaterType)}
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
                      {(user?.role === 'superadmin') && (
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
                          <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                            <button 
                              onClick={() => restoreAquarium(a.archive_id, a.name)}
                              style={{
                                background: '#27ae60',
                                color: '#fff',
                                border: 'none',
                                padding: '8px 16px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontWeight: '600',
                                fontSize: '12px',
                                flex: 1
                              }}
                            >
                              ↺ RESTORE
                            </button>
                            <button 
                              onClick={() => setPermanentDeleteConfirm({ show: true, archiveId: a.archive_id, aquariumName: a.name, confirmText: '' })}
                              style={{
                                background: '#e74c3c',
                                color: '#fff',
                                border: 'none',
                                padding: '8px 16px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontWeight: '600',
                                fontSize: '12px',
                                flex: 1
                              }}
                            >
                              🗑️ DELETE
                            </button>
                          </div>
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
              <h3 style={{ color: '#fff', marginBottom: '8px', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>Select Aquariums to Delete</h3>
              <p style={{ marginBottom: '20px', color: 'rgba(255,255,255,0.9)', fontSize: '14px' }}>Selected aquariums will be moved to archive.</p>
              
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

              <div style={{ maxHeight: '400px', overflowY: 'auto', border: '2px solid #ccc', borderRadius: '8px', padding: '12px', background: '#fff' }}>
                {list.filter(a => a.is_active !== false).map(a => (
                  <label 
                    key={a.aquarium_id}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '12px 10px', 
                      cursor: 'pointer',
                      borderRadius: '6px',
                      marginBottom: '6px',
                      background: modalSelectedIds.has(a.aquarium_id) ? '#e3f2fd' : '#f8f9fa'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={modalSelectedIds.has(a.aquarium_id)}
                      onChange={() => toggleModalSelection(a.aquarium_id)}
                      style={{ width: '20px', height: '20px', marginRight: '12px', cursor: 'pointer', accentColor: '#0a57b8' }}
                    />
                    <span style={{ fontSize: '16px', fontWeight: '600', color: '#1a1a1a' }}>{a.name}</span>
                  </label>
                ))}
                {list.filter(a => a.is_active !== false).length === 0 && (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#555' }}>No active aquariums available</div>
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
              <h3 style={{ color: '#fff', marginBottom: '20px', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>Select Aquariums to Deactivate/Activate</h3>
              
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

              <div style={{ maxHeight: '400px', overflowY: 'auto', border: '2px solid #ccc', borderRadius: '8px', padding: '12px', background: '#fff' }}>
                {list.map(a => (
                  <label 
                    key={a.aquarium_id}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '12px 10px', 
                      cursor: 'pointer',
                      borderRadius: '6px',
                      marginBottom: '6px',
                      background: modalSelectedIds.has(a.aquarium_id) ? '#e3f2fd' : '#f8f9fa',
                      opacity: a.is_active === false ? 0.85 : 1
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={modalSelectedIds.has(a.aquarium_id)}
                      onChange={() => toggleModalSelection(a.aquarium_id)}
                      style={{ width: '20px', height: '20px', marginRight: '12px', cursor: 'pointer', accentColor: '#0a57b8' }}
                    />
                    <span style={{ fontSize: '16px', fontWeight: '600', marginRight: '10px', color: '#1a1a1a' }}>{a.name}</span>
                    {a.is_active === false && (
                      <span style={{ 
                        background: '#e74c3c', 
                        color: '#fff', 
                        padding: '3px 10px', 
                        borderRadius: '4px', 
                        fontSize: '11px', 
                        fontWeight: '600' 
                      }}>
                        INACTIVE
                      </span>
                    )}
                  </label>
                ))}
                {list.length === 0 && (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#555' }}>No aquariums available</div>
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
          <div className="aq-modal-overlay" onClick={() => setSelectedAquarium(null)} style={{ background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
            <div className="aq-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', borderRadius: '16px', boxShadow: '0 25px 50px rgba(0,0,0,0.5)', overflow: 'hidden', background: '#1e293b', maxHeight: '90vh', overflowY: 'auto' }}>
              <button className="aq-modal-close" onClick={() => setSelectedAquarium(null)} style={{ position: 'absolute', top: '16px', right: '16px', background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer', width: '40px', height: '40px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10, transition: 'all 0.2s' }} onMouseEnter={(e) => { e.target.style.background = 'rgba(255,255,255,0.2)'; }} onMouseLeave={(e) => { e.target.style.background = 'rgba(255,255,255,0.1)'; }}>✕</button>
              
              {/* Content */}
              <div style={{ padding: '32px 24px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#0ea5e9', textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 16px 0' }}>Aquarium Details</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '28px' }}>
                  <div style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.3)', borderRadius: '10px', padding: '16px', backdropFilter: 'blur(10px)' }}>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>Fish Type</div>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: '#e0f2fe' }}>{selectedAquarium.fish_type ? selectedAquarium.fish_type : 'Not specified'}</div>
                  </div>
                  <div style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.3)', borderRadius: '10px', padding: '16px', backdropFilter: 'blur(10px)' }}>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>Water Type</div>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: '#e0f2fe' }}>{selectedAquarium.water_type ? selectedAquarium.water_type : 'Not specified'}</div>
                  </div>
                </div>
                
                <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#0ea5e9', textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 16px 0' }}>Sensor Results</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '28px' }}>
                  {sensorLoading ? (
                    <div style={{ textAlign: 'center', padding: '32px 20px', color: '#cbd5e1', gridColumn: '1 / -1', fontSize: '14px' }}>
                      <div className="spinner-container" style={{ justifyContent: 'center' }}>
                        <div className="spinner" style={{ width: '24px', height: '24px', borderWidth: '2px' }}></div>
                      </div>
                      Loading sensor data...
                    </div>
                  ) : (
                    <>
                      <div style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.3)', borderRadius: '10px', padding: '16px', backdropFilter: 'blur(10px)' }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>pH Level</div>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#e0f2fe' }}>{sensorData.pH !== null ? sensorData.pH.toFixed(2) : 'N/A'}</div>
                      </div>
                      <div style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.3)', borderRadius: '10px', padding: '16px', backdropFilter: 'blur(10px)' }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>Temperature</div>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#e0f2fe' }}>{sensorData.temperature !== null ? `${sensorData.temperature.toFixed(1)}°C` : 'N/A'}</div>
                      </div>
                      <div style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.3)', borderRadius: '10px', padding: '16px', backdropFilter: 'blur(10px)' }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>Turbidity</div>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#e0f2fe' }}>{sensorData.turbidity !== null ? `${sensorData.turbidity.toFixed(2)} NTU` : 'N/A'}</div>
                      </div>
                      <div style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.3)', borderRadius: '10px', padding: '16px', backdropFilter: 'blur(10px)' }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>Ammonia</div>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#e0f2fe' }}>{sensorData.ammonia !== null ? `${sensorData.ammonia.toFixed(3)} mg/L` : 'N/A'}</div>
                      </div>
                      <div style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.3)', borderRadius: '10px', padding: '16px', backdropFilter: 'blur(10px)', gridColumn: '1 / -1' }}>
                        <div style={{ fontSize: '12px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>Total Dissolved Solids</div>
                        <div style={{ fontSize: '24px', fontWeight: '700', color: '#e0f2fe' }}>{sensorData.TDS !== null ? `${sensorData.TDS} ppm` : 'N/A'}</div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Footer with button */}
              <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '20px 24px', borderTop: '1px solid rgba(14, 165, 233, 0.1)' }}>
                <button 
                  className="aq-export-btn" 
                  onClick={() => exportToPDF(selectedAquarium, exportDate, sensorData)}
                  style={{ 
                    width: '100%',
                    background: 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '14px 28px', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                    boxShadow: '0 8px 16px rgba(14, 165, 233, 0.3)'
                  }}
                  onMouseEnter={(e) => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 12px 24px rgba(14, 165, 233, 0.4)'; }}
                  onMouseLeave={(e) => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 8px 16px rgba(14, 165, 233, 0.3)'; }}
                >
                  📥 Export to PDF
                </button>
              </div>
            </div>
          </div>
        )}

        {restoreConfirm.show && (
          <div className="aq-modal-overlay" onClick={() => setRestoreConfirm({ show: false, archiveId: null, aquariumName: '' })} style={{ background: 'rgba(0,0,0,0.5)' }}>
            <div className="aq-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', borderRadius: '16px', boxShadow: '0 25px 50px rgba(0,0,0,0.4)', overflow: 'hidden', background: '#fff' }}>
              {/* Header with gradient */}
              <div style={{ background: 'linear-gradient(135deg, #27ae60 0%, #229954 100%)', padding: '32px 24px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '150px', height: '150px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
                <div style={{ position: 'absolute', bottom: '-30px', left: '-30px', width: '120px', height: '120px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
                <div style={{ fontSize: '56px', marginBottom: '12px', position: 'relative', zIndex: 1 }}>↩️</div>
                <h3 style={{ color: '#fff', marginBottom: '4px', marginTop: 0, fontSize: '26px', fontWeight: '700', position: 'relative', zIndex: 1 }}>Restore Aquarium</h3>
                <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0, fontSize: '14px', position: 'relative', zIndex: 1 }}>Bring it back to active</p>
              </div>

              {/* Content */}
              <div style={{ padding: '32px 24px' }}>
                <p style={{ fontSize: '15px', marginBottom: '24px', color: '#444', lineHeight: '1.6', textAlign: 'center' }}>
                  Are you sure you want to restore this aquarium to your active list?
                </p>

                {/* Aquarium display */}
                <div style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #f0fbf0 100%)', border: '2px solid #d1e7dd', borderRadius: '12px', padding: '20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ fontSize: '40px', flexShrink: 0 }}>🐠</div>
                  <div>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#666', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Aquarium Name</p>
                    <p style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#1b5e20' }}>{restoreConfirm.aquariumName}</p>
                  </div>
                </div>

                {/* Info box */}
                <div style={{ background: '#e7f3ff', border: '1px solid #90caf9', borderRadius: '8px', padding: '12px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ fontSize: '18px', flexShrink: 0 }}>ℹ️</span>
                  <p style={{ margin: 0, fontSize: '13px', color: '#01579b', lineHeight: '1.4' }}>
                    This aquarium will be moved back to your active aquariums list and all its data will be available.
                  </p>
                </div>
              </div>

              {/* Footer with buttons */}
              <div style={{ background: '#f8f9fa', padding: '20px 24px', display: 'flex', gap: '12px', borderTop: '1px solid #e0e0e0' }}>
                <button 
                  onClick={() => setRestoreConfirm({ show: false, archiveId: null, aquariumName: '' })}
                  style={{ 
                    background: '#fff', 
                    color: '#555', 
                    border: '2px solid #ddd', 
                    padding: '12px 28px', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                    flex: 1
                  }}
                  onMouseEnter={(e) => { e.target.style.borderColor = '#999'; e.target.style.background = '#f5f5f5'; }}
                  onMouseLeave={(e) => { e.target.style.borderColor = '#ddd'; e.target.style.background = '#fff'; }}
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmRestore}
                  style={{ 
                    background: 'linear-gradient(135deg, #27ae60 0%, #229954 100%)', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '12px 28px', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                    flex: 1,
                    boxShadow: '0 4px 12px rgba(39, 174, 96, 0.3)'
                  }}
                  onMouseEnter={(e) => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 6px 16px rgba(39, 174, 96, 0.4)'; }}
                  onMouseLeave={(e) => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 4px 12px rgba(39, 174, 96, 0.3)'; }}
                >
                  Restore
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Aquarium Modal */}
        {showAddModal && (
          <div className="aq-modal-overlay" onClick={() => setShowAddModal(false)} style={{ background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
            <div className="aq-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px', borderRadius: '16px', boxShadow: '0 25px 50px rgba(0,0,0,0.5)', overflow: 'hidden', background: '#1e293b', maxHeight: '90vh', overflowY: 'auto' }}>
              {/* Content */}
              <div style={{ padding: '32px 24px' }}>
                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '700', color: '#e0f2fe', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Aquarium Name <span style={{ color: '#f87171' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={newAquariumName}
                    onChange={(e) => setNewAquariumName(e.target.value)}
                    placeholder="e.g., Main Tank, Research Lab"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      border: '2px solid rgba(14, 165, 233, 0.2)',
                      fontSize: '15px',
                      fontFamily: 'inherit',
                      transition: 'all 0.2s',
                      boxSizing: 'border-box',
                      background: 'rgba(15, 23, 42, 0.5)',
                      color: '#e0f2fe',
                      backdropFilter: 'blur(10px)'
                    }}
                    onFocus={(e) => { e.target.style.borderColor = 'rgba(14, 165, 233, 0.6)'; e.target.style.background = 'rgba(15, 23, 42, 0.8)'; }}
                    onBlur={(e) => { e.target.style.borderColor = 'rgba(14, 165, 233, 0.2)'; e.target.style.background = 'rgba(15, 23, 42, 0.5)'; }}
                    autoFocus
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && newAquariumName.trim()) {
                        confirmAdd();
                      }
                    }}
                  />
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '700', color: '#e0f2fe', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Water Type
                  </label>
                  <select
                    value={newAquariumWaterType}
                    disabled
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      border: '2px solid rgba(14, 165, 233, 0.2)',
                      fontSize: '15px',
                      fontFamily: 'inherit',
                      transition: 'all 0.2s',
                      boxSizing: 'border-box',
                      background: 'rgba(15, 23, 42, 0.5)',
                      color: '#a0aec0',
                      cursor: 'not-allowed',
                      backdropFilter: 'blur(10px)',
                      opacity: 0.6,
                      appearance: 'none',
                      WebkitAppearance: 'none',
                      MozAppearance: 'none'
                    }}
                  >
                    <option value="Fresh Water" style={{ background: '#1e293b', color: '#e0f2fe' }}>Fresh Water</option>
                    <option value="Salt Water" style={{ background: '#1e293b', color: '#e0f2fe' }}>Salt Water</option>
                  </select>
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '700', color: '#e0f2fe', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Fish Type
                  </label>
                  {/* Selected fish chips */}
                  {parseFishList(newAquariumFishType).length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                      {parseFishList(newAquariumFishType).map((f) => (
                        <span key={f} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(14, 165, 233, 0.15)', border: '1px solid rgba(14, 165, 233, 0.4)', color: '#e0f2fe', borderRadius: '999px', padding: '6px 12px', fontSize: '13px' }}>
                          {f}
                          <span
                            onClick={() => removeFishFrom(newAquariumFishType, setNewAquariumFishType, f)}
                            title="Remove"
                            style={{ cursor: 'pointer', fontWeight: 700, color: '#7dd3fc', lineHeight: 1 }}
                          >×</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {/* Add from preset list */}
                  <select
                    value=""
                    onChange={(e) => { if (e.target.value) { addFishTo(newAquariumFishType, setNewAquariumFishType, e.target.value, setNewAquariumWaterType); } }}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '10px',
                      border: '2px solid rgba(14, 165, 233, 0.2)',
                      fontSize: '15px',
                      fontFamily: 'inherit',
                      transition: 'all 0.2s',
                      boxSizing: 'border-box',
                      marginBottom: '8px',
                      background: 'rgba(15, 23, 42, 0.5)',
                      color: '#e0f2fe',
                      cursor: 'pointer',
                      backdropFilter: 'blur(10px)'
                    }}
                    onFocus={(e) => { e.target.style.borderColor = 'rgba(14, 165, 233, 0.6)'; e.target.style.background = 'rgba(15, 23, 42, 0.8)'; }}
                    onBlur={(e) => { e.target.style.borderColor = 'rgba(14, 165, 233, 0.2)'; e.target.style.background = 'rgba(15, 23, 42, 0.5)'; }}
                  >
                    <option value="" style={{ background: '#1e293b', color: '#e0f2fe' }}>+ Add a fish from the list…</option>
                    {FISH_OPTIONS.map((f) => (
                      <option key={f} value={f} style={{ background: '#1e293b', color: '#e0f2fe' }}>{f}</option>
                    ))}
                  </select>
                  {/* Add a custom fish */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      placeholder="Or type a custom fish…"
                      value={newAquariumFishDraft}
                      onChange={(e) => setNewAquariumFishDraft(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addFishTo(newAquariumFishType, setNewAquariumFishType, newAquariumFishDraft, setNewAquariumWaterType);
                          setNewAquariumFishDraft('');
                        }
                      }}
                      style={{
                        flex: 1,
                        padding: '12px 16px',
                        borderRadius: '10px',
                        border: '2px solid rgba(14, 165, 233, 0.2)',
                        fontSize: '15px',
                        fontFamily: 'inherit',
                        transition: 'all 0.2s',
                        boxSizing: 'border-box',
                        background: 'rgba(15, 23, 42, 0.5)',
                        color: '#e0f2fe',
                        backdropFilter: 'blur(10px)'
                      }}
                      onFocus={(e) => { e.target.style.borderColor = 'rgba(14, 165, 233, 0.6)'; e.target.style.background = 'rgba(15, 23, 42, 0.8)'; }}
                      onBlur={(e) => { e.target.style.borderColor = 'rgba(14, 165, 233, 0.2)'; e.target.style.background = 'rgba(15, 23, 42, 0.5)'; }}
                    />
                    <button
                      type="button"
                      onClick={() => { addFishTo(newAquariumFishType, setNewAquariumFishType, newAquariumFishDraft, setNewAquariumWaterType); setNewAquariumFishDraft(''); }}
                      style={{ background: 'rgba(14, 165, 233, 0.2)', color: '#e0f2fe', border: '2px solid rgba(14, 165, 233, 0.4)', borderRadius: '10px', padding: '0 18px', fontWeight: 700, cursor: 'pointer', fontSize: '14px' }}
                    >+ Add</button>
                  </div>
                  <p style={{ marginTop: '6px', fontSize: '12px', color: '#94a3b8' }}>What fish will be in this aquarium? Add as many as you like.</p>
                </div>

                {/* Info box */}
                <div style={{ background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.3)', borderRadius: '10px', padding: '14px', display: 'flex', alignItems: 'flex-start', gap: '12px', backdropFilter: 'blur(10px)' }}>
                  <span style={{ fontSize: '20px', flexShrink: 0, fontWeight: '700', color: '#0ea5e9' }}>i</span>
                  <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: '1.5' }}>
                    Each aquarium will have a unique ID that is preserved even when archived.
                  </p>
                </div>
              </div>

              {/* Footer with buttons */}
              <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '20px 24px', display: 'flex', gap: '12px', borderTop: '1px solid rgba(14, 165, 233, 0.1)' }}>
                <button 
                  onClick={() => {
                    setShowAddModal(false);
                    setNewAquariumName('');
                    setNewAquariumWaterType('Fresh Water');
                    setNewAquariumFishType('');
                    setNewAquariumFishDraft('');
                  }}
                  style={{ 
                    background: 'transparent', 
                    color: '#cbd5e1', 
                    border: '2px solid rgba(14, 165, 233, 0.3)', 
                    padding: '12px 28px', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                    flex: 1
                  }}
                  onMouseEnter={(e) => { e.target.style.borderColor = 'rgba(14, 165, 233, 0.6)'; e.target.style.background = 'rgba(14, 165, 233, 0.1)'; e.target.style.color = '#e0f2fe'; }}
                  onMouseLeave={(e) => { e.target.style.borderColor = 'rgba(14, 165, 233, 0.3)'; e.target.style.background = 'transparent'; e.target.style.color = '#cbd5e1'; }}
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmAdd}
                  disabled={!newAquariumName.trim()}
                  style={{ 
                    background: !newAquariumName.trim() ? 'rgba(14, 165, 233, 0.3)' : 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '12px 28px', 
                    borderRadius: '8px', 
                    cursor: !newAquariumName.trim() ? 'not-allowed' : 'pointer', 
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                    flex: 1,
                    boxShadow: !newAquariumName.trim() ? 'none' : '0 8px 16px rgba(14, 165, 233, 0.3)'
                  }}
                  onMouseEnter={(e) => {
                    if (newAquariumName.trim()) {
                      e.target.style.transform = 'translateY(-2px)';
                      e.target.style.boxShadow = '0 12px 24px rgba(14, 165, 233, 0.4)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (newAquariumName.trim()) {
                      e.target.style.transform = 'translateY(0)';
                      e.target.style.boxShadow = '0 8px 16px rgba(14, 165, 233, 0.3)';
                    }
                  }}
                >
                  Add Aquarium
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Permanent Delete Confirmation Modal */}
        {permanentDeleteConfirm.show && (
          <div className="aq-modal-overlay" onClick={() => setPermanentDeleteConfirm({ show: false, archiveId: null, aquariumName: '', confirmText: '' })} style={{ background: 'rgba(0,0,0,0.5)' }}>
            <div className="aq-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', borderRadius: '16px', boxShadow: '0 25px 50px rgba(0,0,0,0.4)', overflow: 'hidden', background: '#fff' }}>
              {/* Header with gradient */}
              <div style={{ background: 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)', padding: '32px 24px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '150px', height: '150px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
                <div style={{ position: 'absolute', bottom: '-30px', left: '-30px', width: '120px', height: '120px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
                <div style={{ fontSize: '56px', marginBottom: '12px', position: 'relative', zIndex: 1 }}>⚠️</div>
                <h3 style={{ color: '#fff', marginBottom: '4px', marginTop: 0, fontSize: '26px', fontWeight: '700', position: 'relative', zIndex: 1 }}>Permanent Delete</h3>
                <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0, fontSize: '14px', position: 'relative', zIndex: 1 }}>This action cannot be undone</p>
              </div>

              {/* Content */}
              <div style={{ padding: '32px 24px' }}>
                <p style={{ fontSize: '15px', marginBottom: '24px', color: '#444', lineHeight: '1.6', textAlign: 'center' }}>
                  Are you sure you want to permanently delete this aquarium? This will remove it from the archive and cannot be recovered.
                </p>

                {/* Aquarium display */}
                <div style={{ background: 'linear-gradient(135deg, #fef5f5 0%, #fef2f2 100%)', border: '2px solid #f8d7da', borderRadius: '12px', padding: '20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ fontSize: '40px', flexShrink: 0 }}>🐠</div>
                  <div>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#666', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Aquarium Name</p>
                    <p style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#c0392b' }}>{permanentDeleteConfirm.aquariumName}</p>
                  </div>
                </div>

                {/* Confirmation input */}
                <div style={{ marginBottom: '24px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#333', textAlign: 'center' }}>
                    Type <strong style={{ color: '#e74c3c' }}>AQUARIUM</strong> to confirm deletion:
                  </label>
                  <input
                    type="text"
                    value={permanentDeleteConfirm.confirmText}
                    onChange={(e) => setPermanentDeleteConfirm({ ...permanentDeleteConfirm, confirmText: e.target.value.toUpperCase() })}
                    placeholder="Type AQUARIUM here"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '8px',
                      border: permanentDeleteConfirm.confirmText.toUpperCase() === 'AQUARIUM' ? '2px solid #27ae60' : '2px solid #e74c3c',
                      fontSize: '15px',
                      fontFamily: 'inherit',
                      transition: 'border-color 0.2s',
                      boxSizing: 'border-box',
                      textAlign: 'center',
                      textTransform: 'uppercase',
                      fontWeight: '600'
                    }}
                    autoFocus
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && permanentDeleteConfirm.confirmText.toUpperCase() === 'AQUARIUM') {
                        confirmPermanentDelete();
                      }
                    }}
                  />
                </div>

                {/* Warning box */}
                <div style={{ background: '#fff3cd', border: '1px solid #ffc107', borderRadius: '8px', padding: '12px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ fontSize: '18px', flexShrink: 0 }}>⏱️</span>
                  <p style={{ margin: 0, fontSize: '13px', color: '#856404', lineHeight: '1.4' }}>
                    This will permanently delete the aquarium from the archive. All associated data will be lost and cannot be recovered.
                  </p>
                </div>
              </div>

              {/* Footer with buttons */}
              <div style={{ background: '#f8f9fa', padding: '20px 24px', display: 'flex', gap: '12px', borderTop: '1px solid #e0e0e0' }}>
                <button 
                  onClick={() => setPermanentDeleteConfirm({ show: false, archiveId: null, aquariumName: '', confirmText: '' })}
                  style={{ 
                    background: '#fff', 
                    color: '#555', 
                    border: '2px solid #ddd', 
                    padding: '12px 28px', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                    flex: 1
                  }}
                  onMouseEnter={(e) => { e.target.style.borderColor = '#999'; e.target.style.background = '#f5f5f5'; }}
                  onMouseLeave={(e) => { e.target.style.borderColor = '#ddd'; e.target.style.background = '#fff'; }}
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmPermanentDelete}
                  disabled={permanentDeleteConfirm.confirmText.toUpperCase() !== 'AQUARIUM'}
                  style={{ 
                    background: permanentDeleteConfirm.confirmText.toUpperCase() !== 'AQUARIUM' ? '#ccc' : 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '12px 28px', 
                    borderRadius: '8px', 
                    cursor: permanentDeleteConfirm.confirmText.toUpperCase() !== 'AQUARIUM' ? 'not-allowed' : 'pointer', 
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                    flex: 1,
                    boxShadow: permanentDeleteConfirm.confirmText.toUpperCase() !== 'AQUARIUM' ? 'none' : '0 4px 12px rgba(231, 76, 60, 0.3)'
                  }}
                  onMouseEnter={(e) => {
                    if (permanentDeleteConfirm.confirmText.toUpperCase() === 'AQUARIUM') {
                      e.target.style.transform = 'translateY(-2px)';
                      e.target.style.boxShadow = '0 6px 16px rgba(231, 76, 60, 0.4)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (permanentDeleteConfirm.confirmText === 'AQUARIUM') {
                      e.target.style.transform = 'translateY(0)';
                      e.target.style.boxShadow = '0 4px 12px rgba(231, 76, 60, 0.3)';
                    }
                  }}
                >
                  Delete Permanently
                </button>
              </div>
            </div>
          </div>
        )}

        {deleteConfirm.show && (
          <div className="aq-modal-overlay" onClick={() => setDeleteConfirm({ show: false, count: 0, names: [] })} style={{ background: 'rgba(0,0,0,0.5)' }}>
            <div className="aq-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', borderRadius: '16px', boxShadow: '0 25px 50px rgba(0,0,0,0.4)', overflow: 'hidden', background: '#fff' }}>
              {/* Header with gradient */}
              <div style={{ background: 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)', padding: '32px 24px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '150px', height: '150px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
                <div style={{ position: 'absolute', bottom: '-30px', left: '-30px', width: '120px', height: '120px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%' }} />
                <div style={{ fontSize: '56px', marginBottom: '12px', position: 'relative', zIndex: 1 }}>⚠️</div>
                <h3 style={{ color: '#fff', marginBottom: '4px', marginTop: 0, fontSize: '26px', fontWeight: '700', position: 'relative', zIndex: 1 }}>Delete Aquariums</h3>
                <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0, fontSize: '14px', position: 'relative', zIndex: 1 }}>This action is permanent</p>
              </div>

              {/* Content */}
              <div style={{ padding: '32px 24px' }}>
                <p style={{ fontSize: '15px', marginBottom: '24px', color: '#444', lineHeight: '1.6', textAlign: 'center' }}>
                  Are you sure you want to permanently delete the following aquarium{deleteConfirm.count !== 1 ? 's' : ''}?
                </p>

                {/* Aquarium list */}
                <div style={{ background: 'linear-gradient(135deg, #fef5f5 0%, #fef2f2 100%)', border: '2px solid #f8d7da', borderRadius: '12px', padding: '20px', marginBottom: '24px', maxHeight: '240px', overflowY: 'auto' }}>
                  {deleteConfirm.names.map((name, idx) => (
                    <div key={idx} style={{ 
                      fontSize: '15px', 
                      color: '#333', 
                      marginBottom: idx < deleteConfirm.names.length - 1 ? '12px' : 0, 
                      display: 'flex', 
                      alignItems: 'center',
                      padding: '10px',
                      background: 'rgba(255,255,255,0.6)',
                      borderRadius: '8px',
                      borderLeft: '4px solid #e74c3c'
                    }}>
                      <span style={{ color: '#e74c3c', marginRight: '10px', fontSize: '18px', fontWeight: '700' }}>🗑️</span>
                      <strong style={{ color: '#c0392b' }}>{name}</strong>
                    </div>
                  ))}
                </div>

                {/* Warning box */}
                <div style={{ background: '#fff3cd', border: '1px solid #ffc107', borderRadius: '8px', padding: '12px', marginBottom: '24px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ fontSize: '18px', flexShrink: 0 }}>⏱️</span>
                  <p style={{ margin: 0, fontSize: '13px', color: '#856404', lineHeight: '1.4' }}>
                    All data associated with these aquariums will be permanently deleted and cannot be recovered.
                  </p>
                </div>
              </div>

              {/* Footer with buttons */}
              <div style={{ background: '#f8f9fa', padding: '20px 24px', display: 'flex', gap: '12px', borderTop: '1px solid #e0e0e0' }}>
                <button 
                  onClick={() => setDeleteConfirm({ show: false, count: 0, names: [] })}
                  style={{ 
                    background: '#fff', 
                    color: '#555', 
                    border: '2px solid #ddd', 
                    padding: '12px 28px', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                    flex: 1
                  }}
                  onMouseEnter={(e) => { e.target.style.borderColor = '#999'; e.target.style.background = '#f5f5f5'; }}
                  onMouseLeave={(e) => { e.target.style.borderColor = '#ddd'; e.target.style.background = '#fff'; }}
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmDelete}
                  style={{ 
                    background: 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)', 
                    color: '#fff', 
                    border: 'none', 
                    padding: '12px 28px', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'all 0.2s',
                    flex: 1,
                    boxShadow: '0 4px 12px rgba(231, 76, 60, 0.3)'
                  }}
                  onMouseEnter={(e) => { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 6px 16px rgba(231, 76, 60, 0.4)'; }}
                  onMouseLeave={(e) => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 4px 12px rgba(231, 76, 60, 0.3)'; }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

window.Aquariums = Aquariums;
