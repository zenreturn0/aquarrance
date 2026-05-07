const LoginPage = ({ onLogin, onNavigate }) => {
  const { useState } = React;
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('admin');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrUsername, password, role })
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.message || 'Login failed');
        setLoading(false);
        return;
      }
      if (j.ok && j.user) {
        onLogin(j.user);
        onNavigate('dashboard');
      } else {
        setError(j.message || 'Login failed');
        setLoading(false);
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Network error');
      setLoading(false);
    }
  }

  return (
    <div className="login-page-full">
      <div className="login-card-large">
        <button className="back-btn" onClick={() => onNavigate('landing')} title="Back to Landing Page">← Back</button>
        <h1 className="brand">AQUARRANCE</h1>
        <form onSubmit={submit} className="login-form-large">
          <input className="input-email" value={emailOrUsername} onChange={e => setEmailOrUsername(e.target.value)} placeholder="Email Address or Username" />
          <div className="password-input-wrapper">
            <input className="input-pass" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" />
            <button type="button" className="toggle-password-btn" onClick={() => setShowPassword(!showPassword)} title={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? '👁️' : '👁️‍🗨️'}
            </button>
          </div>
          <button className="btn-login" disabled={loading}>{loading ? 'Logging in...' : 'Log In'}</button>
          {error && <div className="error">{error}</div>}
        </form>
      </div>
    </div>
  );
};

window.LoginPage = LoginPage;
