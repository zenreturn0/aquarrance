const Dashboard = ({ onAquariumChange }) => {
  const { useState, useEffect } = React;
  const [flipped, setFlipped] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [aquariums, setAquariums] = useState([]);
  const [sensorData, setSensorData] = useState({
    pH: 7.2,
    TDS: 350,
    ammonia: 0.02,
    turbidity: 2.5,
    temperature: 28
  });

  // Get status indicator based on thresholds
  const getStatus = (sensor, value) => {
    const thresholds = {
      pH: { good: [6.5, 7.5], warning: [6.0, 8.0] },
      TDS: { good: [200, 400], warning: [150, 450] },
      ammonia: { good: [0, 0.05], warning: [0.05, 0.2] },
      turbidity: { good: [0, 3], warning: [3, 5] },
      temperature: { good: [24, 30], warning: [20, 34] }
    };

    const thresh = thresholds[sensor];
    if (value >= thresh.good[0] && value <= thresh.good[1]) return 'good';
    if (value >= thresh.warning[0] && value <= thresh.warning[1]) return 'warning';
    return 'critical';
  };

  const sensorTypes = [
    { 
      title: 'pH Level', 
      key: 'pH', 
      unit: '', 
      normalRange: '6.5 – 7.5', 
      info: 'A pH sensor measures how acidic or basic a liquid is. It sends an electrical signal that changes based on the liquid\'s pH level. It\'s used for water testing and monitoring.' 
    },
    { 
      title: 'TDS', 
      subtitle: '(Total\nDissolved\nSolids)', 
      key: 'TDS', 
      unit: 'ppm', 
      normalRange: '200 – 400 ppm',
      info: 'A TDS sensor measures the amount of dissolved solids in the liquid (salts, minerals). It checks how well the water conducts electricity and converts that into TDS value.' 
    },
    { 
      title: 'Ammonia', 
      key: 'ammonia', 
      unit: 'mg/L', 
      normalRange: '0 – 0.05 mg/L',
      info: 'An ammonia (NH3) sensor detects the amount of ammonia gas present in air or water. It measures changes in electrical signals when ammonia is detected.' 
    },
    { 
      title: 'Turbidity', 
      key: 'turbidity', 
      unit: 'NTU', 
      normalRange: '0 – 3 NTU',
      info: 'A turbidity sensor measures how cloudy or dirty water is. It works by shining light through the water and checking how much light gets scattered.' 
    },
    { 
      title: 'Temperature', 
      key: 'temperature', 
      unit: '°C', 
      normalRange: '24 – 30 °C',
      info: 'Temperature sensors measure the water temperature to ensure it is suitable for the aquatic life. Proper temperature is crucial for fish health.' 
    }
  ];

  // Fetch aquariums on mount
  useEffect(() => {
    const fetchAquariums = async () => {
      try {
        const r = await fetch('/api/aquariums');
        const j = await r.json();
        if (j.ok && j.aquariums && j.aquariums.length > 0) {
          setAquariums(j.aquariums);
        } else {
          // Demo aquariums if no data
          setAquariums([
            { aquarium_id: 1, name: 'Aquarium 1' },
            { aquarium_id: 2, name: 'Aquarium 2' },
            { aquarium_id: 3, name: 'Aquarium 3' }
          ]);
        }
      } catch (err) {
        console.error('Error fetching aquariums:', err);
        setAquariums([
          { aquarium_id: 1, name: 'Aquarium 1' },
          { aquarium_id: 2, name: 'Aquarium 2' },
          { aquarium_id: 3, name: 'Aquarium 3' }
        ]);
      }
    };
    fetchAquariums();
  }, []);

  // Slideshow effect - cycles through aquariums every 8 seconds
  useEffect(() => {
    if (aquariums.length === 0) return;
    
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % aquariums.length);
    }, 8000);

    return () => clearInterval(interval);
  }, [aquariums.length]);

  // Notify parent about current aquarium
  useEffect(() => {
    if (aquariums.length > 0 && onAquariumChange) {
      onAquariumChange(aquariums[currentSlide]?.name || 'Aquarium');
    }
  }, [currentSlide, aquariums, onAquariumChange]);

  // Simulate sensor updates every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setSensorData(prev => ({
        pH: (Math.random() * 1.4 + 6.5).toFixed(2),
        TDS: Math.floor(Math.random() * 250 + 300),
        ammonia: (Math.random() * 0.1).toFixed(3),
        turbidity: (Math.random() * 4).toFixed(2),
        temperature: (Math.random() * 8 + 26).toFixed(1)
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const currentAquarium = aquariums[currentSlide];

  return (
    <div className="dashboard">
      <div className="content-frame">
        <h2 className="page-title">DASHBOARD</h2>
        
        
        <div style={{ marginTop: '40px', marginBottom: '60px' }}>
          <h3 style={{ color: '#0a57b8', fontSize: '20px', marginBottom: '30px' }}>📊 Aquarium Sensors</h3>
          
          <div className="slideshow-container">
            
            <div style={{ textAlign: 'center', marginBottom: '30px', animation: 'slideIn 0.6s ease-in' }}>
              <div style={{ fontSize: '32px', fontWeight: '800', color: '#0a57b8', marginBottom: '10px' }}>
                {currentAquarium?.name || 'Loading...'}
              </div>
              <div style={{ fontSize: '14px', color: '#666', fontWeight: '600' }}>
                {currentSlide + 1} of {aquariums.length}
              </div>
            </div>

            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
              {sensorTypes.map((card, i) => {
                const status = getStatus(card.key, parseFloat(sensorData[card.key]));
                const statusText = status === 'good' ? 'Normal' : status === 'warning' ? 'Warning' : 'Critical';
                
                return (
                  <div key={i} className="sensor-card" style={{ animation: `slideIn 0.6s ease-in ${i * 0.1}s` }}>
                    <div className="sensor-card-title">
                      <span className={`status-indicator ${status}`}></span>
                      {card.title}
                    </div>
                    <div className="sensor-card-value">
                      {sensorData[card.key]}
                      <span className="sensor-card-unit">{card.unit}</span>
                    </div>
                    <div className={`status-badge status-${status}`} style={{ marginTop: '8px' }}>
                      {statusText}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Normal ranges strip */}
            <div style={{ textAlign: 'center', marginBottom: '8px', fontSize: '13px', fontWeight: '700', color: '#0a57b8', letterSpacing: '0.5px' }}>
              Normal Levels
            </div>
            <div className="sensor-normal-strip">
              {sensorTypes.map((card, i) => (
                <div key={i} className="sensor-normal-pill">
                  <span className="sensor-normal-label">{card.title}</span>
                  <span className="sensor-normal-value">{card.normalRange}</span>
                </div>
              ))}
            </div>

            
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '30px' }}>
              {aquariums.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentSlide(i)}
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    border: 'none',
                    cursor: 'pointer',
                    background: currentSlide === i ? '#0a57b8' : '#ddd',
                    transition: 'all 0.3s ease',
                    transform: currentSlide === i ? 'scale(1.3)' : 'scale(1)'
                  }}
                  title={aquariums[i].name}
                />
              ))}
            </div>

            {/* Navigation Buttons */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              <button
                onClick={() => setCurrentSlide(prev => (prev - 1 + aquariums.length) % aquariums.length)}
                style={{
                  background: '#0a57b8',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => e.target.style.background = '#074aa2'}
                onMouseOut={(e) => e.target.style.background = '#0a57b8'}
              >
                ← Previous
              </button>
              <button
                onClick={() => setCurrentSlide(prev => (prev + 1) % aquariums.length)}
                style={{
                  background: '#0a57b8',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => e.target.style.background = '#074aa2'}
                onMouseOut={(e) => e.target.style.background = '#0a57b8'}
              >
                Next →
              </button>
            </div>
          </div>
        </div>

        <h3 style={{ color: '#0a57b8', fontSize: '20px', marginBottom: '20px', marginTop: '40px' }}>Sensor Information</h3>
        <div className="metric-row">
        {sensorTypes.map((b, i) => (
          <div 
            className={`metric-card ${flipped === i ? 'flipped' : ''}`}
            key={i}
            onClick={() => setFlipped(flipped === i ? null : i)}
            style={{ cursor: 'pointer' }}
          >
            <div className="metric-inner">
              <div className="metric-title">{b.title}</div>
              {b.subtitle && <div className="metric-sub">{b.subtitle.split('\n').map((l,idx)=>(<div key={idx}>{l}</div>))}</div>}
            </div>
            {b.info && (
              <div className="metric-back">
                <div className="metric-back-text">{b.info}</div>
              </div>
            )}
          </div>
        ))}
        </div>
      </div>
    </div>
  );
};
