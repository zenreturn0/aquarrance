// SignupPage.jsx
// Top-level components for non-module (browser) usage. Declares global SignupPage.

function SignupInputField({ label, name, type = 'text', placeholder, error, value, onChange }) {
  return (
    <div style={{ marginBottom: '20px' }}>
      <label style={{
        display: 'block',
        marginBottom: '8px',
        color: '#e0f2fe',
        fontSize: '14px',
        fontWeight: '600'
      }}>
        {label}
      </label>
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        autoComplete="off"
        spellCheck="false"
        style={{
          width: '100%',
          padding: '12px 16px',
          background: 'rgba(30, 41, 59, 0.7)',
          border: error ? '2px solid #ef4444' : '2px solid rgba(14, 165, 233, 0.3)',
          borderRadius: '8px',
          color: '#e0f2fe',
          fontSize: '14px',
          fontFamily: 'inherit',
          transition: 'all 200ms ease-in-out',
          boxSizing: 'border-box'
        }}
        onFocus={(e) => {
          e.target.style.borderColor = error ? '#ef4444' : 'rgba(14, 165, 233, 0.6)';
          e.target.style.background = 'rgba(30, 41, 59, 0.9)';
        }}
        onBlur={(e) => {
          e.target.style.borderColor = error ? '#ef4444' : 'rgba(14, 165, 233, 0.3)';
          e.target.style.background = 'rgba(30, 41, 59, 0.7)';
        }}
      />
      {error && (
        <div style={{
          color: '#ef4444',
          fontSize: '12px',
          marginTop: '4px',
          fontWeight: '500'
        }}>
          {error}
        </div>
      )}
    </div>
  );
}

function SignupPage({ onNavigate }) {
  const [formData, setFormData] = React.useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    companyName: '',
    iotPin: ''
  });

  const [errors, setErrors] = React.useState({});
  const [loading, setLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Invalid email format';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          password: formData.password,
          companyName: formData.companyName,
          iotPin: formData.iotPin
        })
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setErrors({ submit: data.message || 'Signup failed. Please try again.' });
        return;
      }
      onNavigate('login');
    } catch (err) {
      console.error('Signup error:', err);
      setErrors({ submit: 'An error occurred. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      position: 'relative',
      overflow: 'hidden'
    }}>
      <button className="back-btn" onClick={() => onNavigate('landing')} title="Back to Landing Page" style={{ position: 'fixed', left: '20px', top: '20px', zIndex: 10, background: '#fff', color: '#0f172a', border: 'none', padding: '10px 16px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '14px', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)' }}>← Back</button>

      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', zIndex: 0, pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', width: '500px', height: '500px', background: 'radial-gradient(circle, rgba(14, 165, 233, 0.1) 0%, transparent 70%)', borderRadius: '50%', top: '-200px', left: '-100px', animation: 'float 8s ease-in-out infinite' }}></div>
        <div style={{ position: 'absolute', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, transparent 70%)', borderRadius: '50%', bottom: '-150px', right: '-100px', animation: 'float 10s ease-in-out infinite 2s' }}></div>
      </div>

      <style>{`@keyframes fadeInDown { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: translateY(0); } } @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } } @keyframes glow { 0%, 100% { box-shadow: 0 0 20px rgba(14, 165, 233, 0.5); } 50% { box-shadow: 0 0 30px rgba(14, 165, 233, 0.8); } }`}</style>

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '500px', background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%)', border: '1px solid rgba(14, 165, 233, 0.2)', borderRadius: '16px', padding: '48px 40px', backdropFilter: 'blur(20px)', boxShadow: '0 20px 60px rgba(0, 0, 0, 0.4)', animation: 'fadeInDown 0.6s ease-out' }}>

        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ fontSize: '32px', color: '#e0f2fe', margin: '0 0 8px 0', fontWeight: '900', letterSpacing: '-0.5px' }}>Create Account</h1>
          <p style={{ color: '#cbd5e1', fontSize: '14px', margin: '0', fontWeight: '500' }}>Join Aquarrance and start monitoring your aquariums</p>
        </div>

        {errors.submit && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5', padding: '12px 16px', borderRadius: '8px', marginBottom: '24px', fontSize: '14px', fontWeight: '500' }}>{errors.submit}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <SignupInputField label="First Name" name="firstName" placeholder="John" error={errors.firstName} value={formData.firstName} onChange={handleChange} />
            <SignupInputField label="Last Name" name="lastName" placeholder="Doe" error={errors.lastName} value={formData.lastName} onChange={handleChange} />
          </div>

          <SignupInputField label="Email Address" name="email" type="email" placeholder="your@email.com" error={errors.email} value={formData.email} onChange={handleChange} />

          <SignupInputField label="Company Name " name="companyName" placeholder="Your Company" error={errors.companyName} value={formData.companyName} onChange={handleChange} />

          <SignupInputField label="IoT PIN " name="iotPin" placeholder="Enter IoT PIN" error={errors.iotPin} value={formData.iotPin} onChange={handleChange} />

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#e0f2fe', fontSize: '14px', fontWeight: '600' }}>Password</label>
            <div style={{ position: 'relative' }}>
              <input type={showPassword ? 'text' : 'password'} name="password" placeholder="••••••••" value={formData.password} onChange={handleChange} autoComplete="off" spellCheck="false" style={{ width: '100%', padding: '12px 40px 12px 16px', background: 'rgba(30, 41, 59, 0.7)', border: errors.password ? '2px solid #ef4444' : '2px solid rgba(14, 165, 233, 0.3)', borderRadius: '8px', color: '#e0f2fe', fontSize: '14px', fontFamily: 'inherit', transition: 'all 200ms ease-in-out', boxSizing: 'border-box' }} onFocus={(e) => { e.target.style.borderColor = errors.password ? '#ef4444' : 'rgba(14, 165, 233, 0.6)'; e.target.style.background = 'rgba(30, 41, 59, 0.9)'; }} onBlur={(e) => { e.target.style.borderColor = errors.password ? '#ef4444' : 'rgba(14, 165, 233, 0.3)'; e.target.style.background = 'rgba(30, 41, 59, 0.7)'; }} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', fontSize: '18px', padding: '4px' }}>{showPassword ? '👁️' : '👁️‍🗨️'}</button>
            </div>
            {errors.password && (<div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px', fontWeight: '500' }}>{errors.password}</div>)}
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#e0f2fe', fontSize: '14px', fontWeight: '600' }}>Confirm Password</label>
            <div style={{ position: 'relative' }}>
              <input type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword" placeholder="••••••••" value={formData.confirmPassword} onChange={handleChange} autoComplete="off" spellCheck="false" style={{ width: '100%', padding: '12px 40px 12px 16px', background: 'rgba(30, 41, 59, 0.7)', border: errors.confirmPassword ? '2px solid #ef4444' : '2px solid rgba(14, 165, 233, 0.3)', borderRadius: '8px', color: '#e0f2fe', fontSize: '14px', fontFamily: 'inherit', transition: 'all 200ms ease-in-out', boxSizing: 'border-box' }} onFocus={(e) => { e.target.style.borderColor = errors.confirmPassword ? '#ef4444' : 'rgba(14, 165, 233, 0.6)'; e.target.style.background = 'rgba(30, 41, 59, 0.9)'; }} onBlur={(e) => { e.target.style.borderColor = errors.confirmPassword ? '#ef4444' : 'rgba(14, 165, 233, 0.3)'; e.target.style.background = 'rgba(30, 41, 59, 0.7)'; }} />
              <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', fontSize: '18px', padding: '4px' }}>{showConfirmPassword ? '👁️' : '👁️‍🗨️'}</button>
            </div>
            {errors.confirmPassword && (<div style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px', fontWeight: '500' }}>{errors.confirmPassword}</div>)}
          </div>

          <button type="submit" disabled={loading} style={{ width: '100%', background: loading ? 'rgba(14, 165, 233, 0.5)' : 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)', color: '#fff', border: 'none', padding: '14px 24px', fontSize: '15px', fontWeight: '700', borderRadius: '8px', cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 300ms ease-in-out', boxShadow: '0 8px 20px rgba(14, 165, 233, 0.35)', letterSpacing: '0.3px', marginBottom: '16px' }} onMouseEnter={(e) => { if (!loading) { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 12px 28px rgba(14, 165, 233, 0.5)'; } }} onMouseLeave={(e) => { if (!loading) { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 8px 20px rgba(14, 165, 233, 0.35)'; } }}>{loading ? 'Creating Account...' : 'Create Account'}</button>

          <div style={{ textAlign: 'center', color: '#cbd5e1', fontSize: '14px', fontWeight: '500' }}>
            Already have an account?{' '}
            <button type="button" onClick={() => onNavigate('login')} style={{ background: 'none', border: 'none', color: '#38bdf8', fontSize: '14px', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline', padding: '0', transition: 'color 200ms ease-in-out' }} onMouseEnter={(e) => e.target.style.color = '#0ea5e9'} onMouseLeave={(e) => e.target.style.color = '#38bdf8'}>Login here</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Expose globally for non-module loading via script tags
window.SignupInputField = SignupInputField;
window.SignupPage = SignupPage;
