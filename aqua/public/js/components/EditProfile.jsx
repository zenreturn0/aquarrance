const db = mysqlCallback.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "aquarrance_db"
});

const EditProfile = ({ user, onUserUpdate }) => {
  const { useState, useEffect } = React;
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(user?.profile_image || null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setPhone(user?.phone || '');
    setPreview(user?.profile_image || null);
  }, [user]);

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const form = new FormData();
      form.append('id', user.id);
      form.append('role', user.role);
      form.append('name', name);
      form.append('email', email);
      form.append('phone', phone || '');
      if (file) form.append('picture', file);

      const res = await fetch('/api/profile', {
        method: 'POST',
        body: form
      });

      const data = await res.json();
      if (data && data.ok && data.user) {
        const updated = { ...user, ...data.user };
        onUserUpdate(updated);
        localStorage.setItem('user', JSON.stringify(updated));
        setMessage('Profile saved');
      } else {
        setMessage((data && data.message) || 'Save failed');
      }
    } catch (err) {
      console.error('Save profile error', err);
      setMessage('Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="edit-profile content-frame">
      <h2 className="page-title">Edit Profile</h2>
      <form onSubmit={handleSubmit} style={{ maxWidth: 560 }}>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontWeight: 700 }}>Profile Picture</label>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{ width: 96, height: 96, borderRadius: 8, overflow: 'hidden', background: '#f2f2f2' }}>
              {preview ? <img src={preview} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>👤</div>}
            </div>
            <input type="file" accept="image/*" onChange={handleFile} />
          </div>
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontWeight: 700 }}>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} style={{ width: '100%', padding: '8px 10px' }} />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontWeight: 700 }}>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '8px 10px' }} />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontWeight: 700 }}>Phone</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} style={{ width: '100%', padding: '8px 10px' }} />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ display: 'block', fontWeight: 700 }}>IoT PIN</label>
          <input value={user?.iot_pin || 'Not set'} readOnly style={{ width: '100%', padding: '8px 10px', background: '#f5f5f5', cursor: 'not-allowed' }} />
        </div>

        <div style={{ marginTop: 18, display: 'flex', gap: 8 }}>
          <button type="submit" disabled={saving} style={{ background: '#0a57b8', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: 6, cursor: 'pointer' }}>{saving ? 'Saving...' : 'Save Profile'}</button>
        </div>

        {message && <div style={{ marginTop: 12 }}>{message}</div>}
      </form>
    </div>
  );
};

window.EditProfile = EditProfile;
