const LoginPage = ({ onLogin, onNavigate }) => {
  const { useState } = React;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('admin');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      if (!res.ok) {
        const j = await res.json();
        setError(j.message || 'Login failed');
        setLoading(false);
        return;
      }
      const j = await res.json();
      onLogin(j.user);
      onNavigate('dashboard');
    } catch (err) {
      setError('Network error');
      setLoading(false);
    }
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    setForgotMessage('');
    setForgotLoading(true);
    try {
      const res = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });
      const j = await res.json();
      if (res.ok) {
        setForgotMessage('✓ Password reset link sent to your email. Check your inbox!');
        setForgotEmail('');
        setTimeout(() => {
          setShowForgotPassword(false);
          setForgotMessage('');
        }, 3000);
      } else {
        setForgotMessage('✕ ' + (j.message || 'Email not found'));
      }
    } catch (err) {
      setForgotMessage('✕ Error sending reset link. Please try again.');
    }
    setForgotLoading(false);
  }

  return (
    <div className="login-page-full">
      {/* Forgot Password Modal */}
      {showForgotPassword && (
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
            padding: '40px',
            maxWidth: '400px',
            width: '90%',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
            textAlign: 'center'
          }}>
            <h2 style={{ 
              color: '#0a57b8', 
              fontSize: '24px', 
              marginTop: 0, 
              marginBottom: '16px' 
            }}>
              🔐 Reset Password
            </h2>
            <p style={{ 
              color: '#666', 
              fontSize: '14px', 
              marginBottom: '24px'
            }}>
              Enter your email address and we'll send you a link to reset your password.
            </p>
            
            <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <input 
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="Enter your email address"
                required
                style={{
                  padding: '12px 16px',
                  border: '2px solid #0a57b8',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontFamily: 'inherit'
                }}
              />
              
              {forgotMessage && (
                <div style={{
                  padding: '12px 16px',
                  borderRadius: '6px',
                  fontSize: '13px',
                  background: forgotMessage.includes('✓') ? '#d4edda' : '#f8d7da',
                  color: forgotMessage.includes('✓') ? '#155724' : '#721c24',
                  fontWeight: '600'
                }}>
                  {forgotMessage}
                </div>
              )}
              
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(false);
                    setForgotMessage('');
                    setForgotEmail('');
                  }}
                  style={{
                    flex: 1,
                    background: '#95a5a6',
                    color: '#fff',
                    border: 'none',
                    padding: '12px',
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
                  type="submit"
                  disabled={forgotLoading}
                  style={{
                    flex: 1,
                    background: '#0a57b8',
                    color: '#fff',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '6px',
                    cursor: forgotLoading ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    fontSize: '14px',
                    transition: 'background 0.2s',
                    opacity: forgotLoading ? 0.7 : 1
                  }}
                  onMouseEnter={(e) => !forgotLoading && (e.target.style.background = '#074aa2')}
                  onMouseLeave={(e) => !forgotLoading && (e.target.style.background = '#0a57b8')}
                >
                  {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      <div className="login-card-large">
        <h1 className="brand">AQUARRANCE</h1>
        <form onSubmit={submit} className="login-form-large">
          <input className="input-email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email Address" />
          <div className="password-input-wrapper">
            <input className="input-pass" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" />
            <button type="button" className="toggle-password-btn" onClick={() => setShowPassword(!showPassword)} title={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? '👁️' : '👁️‍🗨️'}
            </button>
          </div>
          <button className="btn-login" disabled={loading}>{loading ? 'Logging in...' : 'Log In'}</button>
          <div className="forgot"><a href="#" onClick={(e) => { e.preventDefault(); setShowForgotPassword(true); }}>Forgot Password?</a></div>
          {error && <div className="error">{error}</div>}
        </form>
      </div>
    </div>
  );
};
