function LandingPage({ onNavigate }) {
  const [isNavSticky, setIsNavSticky] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      setIsNavSticky(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
      overflow: 'auto',
      position: 'relative',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    }}>
      <style>{`
        @keyframes fadeInDown { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideInLeft { from { opacity: 0; transform: translateX(-30px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes slideInRight { from { opacity: 0; transform: translateX(30px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes glow { 0%, 100% { box-shadow: 0 0 20px rgba(14, 165, 233, 0.5); } 50% { box-shadow: 0 0 30px rgba(14, 165, 233, 0.8); } }
        @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
      `}</style>

      {/* Animated Background Elements */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
        zIndex: 0,
        pointerEvents: 'none'
      }}>
        <div style={{
          position: 'absolute',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(14, 165, 233, 0.1) 0%, transparent 70%)',
          borderRadius: '50%',
          top: '-200px',
          left: '-100px',
          animation: 'float 8s ease-in-out infinite'
        }}></div>
        <div style={{
          position: 'absolute',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.08) 0%, transparent 70%)',
          borderRadius: '50%',
          bottom: '-150px',
          right: '-100px',
          animation: 'float 10s ease-in-out infinite 2s'
        }}></div>
      </div>

      {/* Navigation Bar */}
      <nav className="lp-topnav" style={{
        padding: isNavSticky ? '12px 32px' : '20px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: isNavSticky ? 'rgba(15, 23, 42, 0.95)' : 'transparent',
        backdropFilter: isNavSticky ? 'blur(16px)' : 'none',
        borderBottom: isNavSticky ? '1px solid rgba(14, 165, 233, 0.1)' : 'none',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: isNavSticky ? '0 4px 12px rgba(0, 0, 0, 0.3)' : 'none',
        transition: 'all 200ms ease-in-out'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h1 style={{ color: '#e0f2fe', fontSize: isNavSticky ? '22px' : '24px', margin: '0', fontWeight: '800', letterSpacing: '2px', transition: 'all 200ms ease-in-out' }}>
            Aquarrance
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={() => onNavigate('login')}
            style={{
              background: 'transparent',
              color: '#38bdf8',
              border: '2px solid rgba(14, 165, 233, 0.4)',
              padding: isNavSticky ? '8px 20px' : '10px 24px',
              fontSize: isNavSticky ? '13px' : '14px',
              fontWeight: '600',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 200ms ease-in-out',
              backdropFilter: 'blur(10px)',
              letterSpacing: '0.3px'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = 'rgba(14, 165, 233, 0.1)';
              e.target.style.borderColor = 'rgba(14, 165, 233, 0.6)';
              e.target.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'transparent';
              e.target.style.borderColor = 'rgba(14, 165, 233, 0.4)';
              e.target.style.transform = 'translateY(0)';
            }}
          >
            Login
          </button>
          <button
            onClick={() => onNavigate('signup')}
            style={{
              background: 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)',
              color: '#fff',
              border: 'none',
              padding: isNavSticky ? '8px 20px' : '10px 24px',
              fontSize: isNavSticky ? '13px' : '14px',
              fontWeight: '600',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 200ms ease-in-out',
              boxShadow: '0 4px 12px rgba(14, 165, 233, 0.3)',
              backdropFilter: 'blur(10px)',
              letterSpacing: '0.3px'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 8px 20px rgba(14, 165, 233, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 12px rgba(14, 165, 233, 0.3)';
            }}
          >
            Sign Up
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section style={{
        padding: '120px 32px 100px',
        background: 'transparent',
        position: 'relative',
        overflow: 'hidden',
        minHeight: '700px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1
      }}>
        <div style={{ position: 'relative', zIndex: 2, maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '80px', alignItems: 'center' }}>
          <div style={{ animation: 'slideInLeft 0.8s ease-out' }}>

            <h1 style={{
              fontSize: '68px',
              color: '#e0f2fe',
              marginBottom: '24px',
              marginTop: '0',
              fontWeight: '900',
              lineHeight: '1.1',
              letterSpacing: '-1px'
            }}>Keep Your Aquariums Monitored</h1>
            
            <p style={{
              fontSize: '18px',
              color: '#cbd5e1',
              marginBottom: '40px',
              lineHeight: '1.8',
              fontWeight: '400'
            }}>Real-time water quality monitoring with intelligent insights. Track pH, Temperature, Total Dissolved Solids (TDS), and more.</p>

            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <button
                onClick={() => onNavigate('signup')}
                style={{
                  background: 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)',
                  color: '#fff',
                  border: 'none',
                  padding: '16px 36px',
                  fontSize: '15px',
                  fontWeight: '600',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  transition: 'all 300ms ease-in-out',
                  boxShadow: '0 8px 20px rgba(14, 165, 233, 0.35)',
                  letterSpacing: '0.3px'
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-4px)';
                  e.target.style.boxShadow = '0 12px 28px rgba(14, 165, 233, 0.5)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 8px 20px rgba(14, 165, 233, 0.35)';
                }}
              >
                Get Started Free
              </button>

            </div>
          </div>

          <div style={{ animation: 'slideInRight 0.8s ease-out', position: 'relative', height: '420px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="0 0 320 320" style={{ width: '100%', height: '100%', maxWidth: '380px', filter: 'drop-shadow(0 20px 40px rgba(14, 165, 233, 0.2))' }}>
              <defs>
                <linearGradient id="waterGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style={{stopColor: '#06b6d4', stopOpacity: 0.4}} />
                  <stop offset="100%" style={{stopColor: '#0284c7', stopOpacity: 0.6}} />
                </linearGradient>
                <linearGradient id="tankGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style={{stopColor: 'rgba(14, 165, 233, 0.2)', stopOpacity: 1}} />
                  <stop offset="100%" style={{stopColor: 'rgba(59, 130, 246, 0.15)', stopOpacity: 1}} />
                </linearGradient>
              </defs>
              <rect x="45" y="40" width="230" height="240" fill="url(#tankGrad)" stroke="#0ea5e9" strokeWidth="3" rx="16" style={{filter: 'drop-shadow(0 8px 16px rgba(14, 165, 233, 0.15))'}} />
              <path d="M 45 180 Q 100 165, 160 180 T 275 180 L 275 270 Q 275 280 265 280 L 55 280 Q 45 280 45 270 Z" fill="url(#waterGrad2)" opacity="0.7"/>
              <g style={{ animation: 'float 4s ease-in-out infinite' }}>
                <ellipse cx="100" cy="140" rx="20" ry="12" fill="#0ea5e9" opacity="0.8"/>
                <polygon points="122,140 138,134 138,146" fill="#0ea5e9" opacity="0.8"/>
                <circle cx="87" cy="136" r="3" fill="#fff" opacity="0.9"/>
              </g>
              <g style={{ animation: 'float 5s ease-in-out infinite reverse', animationDelay: '0.5s' }}>
                <ellipse cx="200" cy="200" rx="18" ry="10" fill="#06b6d4" opacity="0.7"/>
                <polygon points="219,200 233,195 233,205" fill="#06b6d4" opacity="0.7"/>
                <circle cx="187" cy="197" r="2.5" fill="#fff" opacity="0.9"/>
              </g>


            </svg>
          </div>
        </div>
      </section>

      {/* About Aquarrance Section */}
      <section style={{
        padding: '100px 32px',
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%)',
        position: 'relative',
        borderTop: '1px solid rgba(14, 165, 233, 0.1)',
        borderBottom: '1px solid rgba(14, 165, 233, 0.1)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ animation: 'fadeInUp 0.6s ease-out' }}>
            <h2 style={{
              fontSize: '52px',
              color: '#e0f2fe',
              marginBottom: '32px',
              marginTop: '0',
              fontWeight: '900',
              letterSpacing: '-1px',
              textAlign: 'center'
            }}>About Aquarrance</h2>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr',
              gap: '60px',
              alignItems: 'center',
              marginBottom: '60px',
              maxWidth: '800px',
              margin: '0 auto 60px'
            }}>
              <div style={{ textAlign: 'center' }}>
                <p style={{
                  fontSize: '18px',
                  color: '#cbd5e1',
                  lineHeight: '1.8',
                  marginBottom: '20px'
                }}>
                  Aquarrance is a comprehensive aquarium management platform designed to help aquarium enthusiasts and professionals maintain optimal water conditions and ecosystem health.
                </p>
                <p style={{
                  fontSize: '18px',
                  color: '#cbd5e1',
                  lineHeight: '1.8',
                  marginBottom: '20px'
                }}>
                  With optimized monitoring, intelligent analytics, and AI-powered chat assistance, Aquarrance takes the guesswork out of aquarium care.
                </p>
                <p style={{
                  fontSize: '18px',
                  color: '#cbd5e1',
                  lineHeight: '1.8'
                }}>
                  Whether you're managing a single home aquarium or multiple aquariums, our platform provides the tools you need to keep your aquatic monitoring .
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section style={{
        padding: '100px 32px',
        background: '#1e293b',
        position: 'relative',
        borderTop: '1px solid rgba(14, 165, 233, 0.1)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '80px', animation: 'fadeInUp 0.6s ease-out' }}>
            <h2 style={{
              fontSize: '52px',
              color: '#e0f2fe',
              marginBottom: '16px',
              marginTop: '0',
              fontWeight: '900',
              letterSpacing: '-1px'
            }}>Features</h2>
            <p style={{
              fontSize: '18px',
              color: '#94a3b8',
              maxWidth: '700px',
              margin: '0 auto',
              lineHeight: '1.7'
            }}>Everything you need to maintain healthy aquariums with advanced monitoring and intelligent insights</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px' }}>
            <FeatureCard title="Real-Time Monitoring" description="Monitor pH, temperature, and water quality with precise sensors" color="#0ea5e9" />
            <FeatureCard title="Aquarium Management" description="Organize and manage multiple aquariums in one place" color="#06b6d4" />
            <FeatureCard title="Advanced Analytics" description="Beautiful visualizations and detailed predictive trend analysis" color="#3b82f6" />
            <FeatureCard title="AI Assistant" description="Get an assistance to our AI powered chat assistance" color="#0284c7" />
            <FeatureCard title="Maintenance Management" description="Scheduling and task tracking for care routines" color="#038a8a" />
            <FeatureCard title="Team Collaboration" description="Manage multiple users with role-based permissions" color="#0891b2" />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{
        padding: '120px 32px',
        background: 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(255, 255, 255, 0.1) 0%, transparent 70%)',
          borderRadius: '50%',
          top: '-150px',
          right: '-100px',
          pointerEvents: 'none'
        }}></div>

        <div style={{ position: 'relative', zIndex: 2, maxWidth: '700px', margin: '0 auto' }}>
          <h2 style={{
            fontSize: '56px',
            color: '#fff',
            marginBottom: '20px',
            marginTop: '0',
            fontWeight: '900',
            letterSpacing: '-0.5px',
            lineHeight: '1.2'
          }}>Ready to Get Started?</h2>
          <p style={{
            fontSize: '19px',
            color: 'rgba(255, 255, 255, 0.95)',
            marginBottom: '48px',
            lineHeight: '1.7',
            fontWeight: '400'
          }}></p>
          
          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '40px' }}>
            <button
              onClick={() => onNavigate('signup')}
              style={{
                background: '#fff',
                color: '#0284c7',
                border: 'none',
                padding: '16px 36px',
                fontSize: '15px',
                fontWeight: '700',
                borderRadius: '10px',
                cursor: 'pointer',
                transition: 'all 300ms ease-in-out',
                boxShadow: '0 8px 16px rgba(0, 0, 0, 0.2)'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-4px)';
                e.target.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 8px 16px rgba(0, 0, 0, 0.2)';
              }}
            >
              Start For Free
            </button>

          </div>


        </div>
      </section>

      {/* Footer */}
      <footer style={{
        padding: '40px 32px',
        background: 'linear-gradient(135deg, #0369a1 0%, #0284c7 100%)',
        textAlign: 'center',
        color: 'rgba(255, 255, 255, 0.85)',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <p style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: '600' }}>© 2026 Aquarrance. All rights reserved.</p>
          <p style={{ margin: '0', fontSize: '12px', color: 'rgba(255, 255, 255, 0.7)' }}>Aquarium Management System</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description, color }) {
  const [isHovered, setIsHovered] = React.useState(false);
  
  const getIconContent = (iconChar) => {
    const iconMap = {
      'M': '📊', // Monitoring
      'T': '', // Tank
      'G': '📈', // Graph
      'A': '🤝', // AI
      'C': '✓', // Care
      'U': '👤'  // Users
    };
    return iconMap[iconChar] || iconChar;
  };

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, rgba(30, 41, 59, 0.8) 100%)',
        padding: '40px 28px',
        borderRadius: '16px',
        transition: 'all 300ms ease-in-out',
        border: `2px solid ${isHovered ? color : 'rgba(14, 165, 233, 0.15)'}`,
        boxShadow: isHovered ? `0 20px 40px ${color}25` : '0 4px 12px rgba(0, 0, 0, 0.3)',
        transform: isHovered ? 'translateY(-8px)' : 'translateY(0)',
        backdropFilter: 'blur(10px)',
        cursor: 'pointer'
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {icon && (
        <div style={{
          width: '56px',
          height: '56px',
          background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '20px',
          boxShadow: `0 8px 16px ${color}30`,
          transition: 'all 300ms ease-in-out',
          transform: isHovered ? 'scale(1.1) rotate(5deg)' : 'scale(1)'
        }}>
          <span style={{ fontSize: '24px', color: '#fff', fontWeight: '700' }}>
            {icon}
          </span>
        </div>
      )}
      <h4 style={{ fontSize: '18px', fontWeight: '700', color: '#e0f2fe', marginBottom: '12px', marginTop: '0' }}>{title}</h4>
      <p style={{ fontSize: '14px', color: '#cbd5e1', lineHeight: '1.7', marginBottom: '0', marginTop: '0' }}>{description}</p>
    </div>
  );
}

function StatCard({ number, label }) {
  const [isHovered, setIsHovered] = React.useState(false);
  return (
    <div
      style={{
        padding: '40px 28px',
        borderRadius: '14px',
        background: isHovered ? 'rgba(14, 165, 233, 0.12)' : 'rgba(30, 41, 59, 0.6)',
        transition: 'all 300ms ease-in-out',
        border: `1px solid ${isHovered ? 'rgba(14, 165, 233, 0.4)' : 'rgba(14, 165, 233, 0.15)'}`,
        boxShadow: isHovered ? '0 12px 32px rgba(14, 165, 233, 0.15)' : '0 4px 12px rgba(0, 0, 0, 0.2)',
        transform: isHovered ? 'translateY(-6px)' : 'translateY(0)',
        backdropFilter: 'blur(10px)',
        cursor: 'pointer'
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div style={{ fontSize: '40px', fontWeight: '900', background: 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)', backgroundClip: 'text', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '12px' }}>{number}</div>
      <div style={{ fontSize: '14px', color: '#cbd5e1', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.7px' }}>{label}</div>
    </div>
  );
}
