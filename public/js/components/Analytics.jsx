const Analytics = () => {
  const { useState, useEffect, useRef } = React;
  const [timeRange, setTimeRange] = useState('daily');
  const [aquariums, setAquariums] = useState([]);
  const [selectedAquarium, setSelectedAquarium] = useState('all');
  const [loading, setLoading] = useState(true);
  const chartsRef = useRef({});
  const chartInstancesRef = useRef({});
  
  useEffect(() => {
    fetchAquariums();
  }, []);

  useEffect(() => {
    if (!loading) {
      initializeCharts();
    }
    return () => {
      Object.values(chartInstancesRef.current).forEach(chart => {
        if (chart) chart.destroy();
      });
    };
  }, [timeRange, loading]);
  
  async function fetchAquariums() {
    setLoading(true);
    try {
      const r = await fetch('/api/aquariums');
      const j = await r.json();
      if (j.ok) setAquariums(j.aquariums);
    } catch (err) {
      console.error('Failed to fetch aquariums:', err);
    }
    setLoading(false);
  }

  // === Helpers for analytics calculations ===
  const readingsByParam = {
    // These are sample readings; replace with real sensor history from your backend.
    pH: {
      daily: [6.8, 6.9, 7.0, 6.95, 7.1, 7.05, 7.0],
      weekly: [6.95, 7.05, 6.98, 7.02],
      monthly: [6.9, 7.0, 6.95, 7.1, 7.05, 7.02]
    },
    Temperature: {
      daily: [24, 25, 24.5, 25.5, 26, 25.5, 25],
      weekly: [25, 25.2, 25.5, 25.3],
      monthly: [22, 23, 25, 26, 27, 25]
    },
    TDS: {
      daily: [280, 300, 320, 310, 330, 295, 305],
      weekly: [300, 310, 305, 315],
      monthly: [280, 290, 310, 320, 330, 300]
    },
    Ammonia: {
      daily: [0.02, 0.03, 0.025, 0.035, 0.028, 0.02, 0.018],
      weekly: [0.025, 0.03, 0.022, 0.02],
      monthly: [0.03, 0.026, 0.022, 0.02, 0.018, 0.016]
    }
  };

  const timeLabels = {
    daily: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    weekly: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    monthly: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
  };

  const average = (arr) =>
    arr && arr.length ? arr.reduce((sum, v) => sum + v, 0) / arr.length : 0;

  const trend = (arr) =>
    arr && arr.length > 1 ? arr[arr.length - 1] - arr[0] : 0;

  const getChartData = (paramName) => {
    const data = readingsByParam[paramName][timeRange] || [];
    return { labels: timeLabels[timeRange], data };
  };

  // Compute high‑level water quality analytics from the current timeRange
  const getAnalyticsSummary = () => {
    const pHReadings = readingsByParam.pH[timeRange];
    const tdsReadings = readingsByParam.TDS[timeRange];
    const tempReadings = readingsByParam.Temperature[timeRange];
    const nh3Readings = readingsByParam.Ammonia[timeRange];

    const avgPH = average(pHReadings);
    const phDeviation = avgPH - 7.0; // ideal 7.0
    const phTrendVal = trend(pHReadings);

    const avgTDS = average(tdsReadings);
    let tdsQuality = 'Good';
    if (avgTDS < 300) tdsQuality = 'Excellent';
    else if (avgTDS >= 300 && avgTDS <= 600) tdsQuality = 'Good';
    else if (avgTDS > 600 && avgTDS < 900) tdsQuality = 'Fair';
    else if (avgTDS >= 900) tdsQuality = 'Poor';

    const avgTemp = average(tempReadings);
    const tempDeviation = avgTemp - 26; // target 26 °C

    const avgNH3 = average(nh3Readings);
    const nh3Safe = avgNH3 <= 0.05;

    // Overall water‑change recommendation
    let recommendation = 'Water quality is good. No water change needed.';
    if (Math.abs(phDeviation) > 0.5 || avgTDS > 600 || avgNH3 > 0.05) {
      recommendation = 'Change water soon. Parameters are drifting from ideal ranges.';
    }
    if (Math.abs(phDeviation) > 0.8 || avgTDS > 900 || avgNH3 > 0.08) {
      recommendation = 'Change water now. One or more parameters are in the danger zone.';
    }

    return {
      avgPH,
      phDeviation,
      phTrendVal,
      avgTDS,
      tdsQuality,
      avgTemp,
      tempDeviation,
      avgNH3,
      nh3Safe,
      recommendation
    };
  };

  const initializeCharts = () => {
    const parameters = ['pH', 'Temperature', 'TDS', 'Ammonia'];
    const colors = { pH: '#FF6B6B', Temperature: '#4ECDC4', TDS: '#45B7D1', Ammonia: '#FFA07A' };

    parameters.forEach(param => {
      if (chartsRef.current[param] && window.Chart) {
        const chartData = getChartData(param);
        
        if (chartInstancesRef.current[param]) {
          chartInstancesRef.current[param].destroy();
        }

        const ctx = chartsRef.current[param].getContext('2d');
        
        chartInstancesRef.current[param] = new window.Chart(ctx, {
          type: 'line',
          data: {
            labels: chartData.labels,
            datasets: [{
              label: param,
              data: chartData.data,
              borderColor: colors[param],
              backgroundColor: colors[param] + '15',
              borderWidth: 3,
              fill: true,
              tension: 0.4,
              pointRadius: 5,
              pointBackgroundColor: colors[param],
              pointBorderColor: '#fff',
              pointBorderWidth: 2,
              pointHoverRadius: 7
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
              legend: {
                display: false
              }
            },
            scales: {
              y: {
                beginAtZero: false,
                grid: {
                  color: 'rgba(0, 0, 0, 0.05)'
                }
              },
              x: {
                grid: {
                  display: false
                }
              }
            }
          }
        });
      }
    });
  };
  
  return (
    <div className="analytics">
      <div className="content-frame">
        <h2 className="page-title">ANALYTICS</h2>
        
        <div className="analytics-controls">
          <div className="aquarium-selector">
            <label htmlFor="aquarium-dropdown">Select Aquarium:</label>
            <select 
              id="aquarium-dropdown"
              value={selectedAquarium} 
              onChange={(e) => setSelectedAquarium(e.target.value)}
              className="aquarium-dropdown"
            >
              <option value="all">All Aquariums</option>
              {aquariums.map((aq) => (
                <option key={aq.aquarium_id} value={aq.aquarium_id}>{aq.name}</option>
              ))}
            </select>
          </div>
        </div>
        
        <div className="time-range-buttons">
          <button 
            className={`time-btn ${timeRange === 'daily' ? 'active' : ''}`}
            onClick={() => setTimeRange('daily')}
          >
            Daily
          </button>
          <button 
            className={`time-btn ${timeRange === 'weekly' ? 'active' : ''}`}
            onClick={() => setTimeRange('weekly')}
          >
            Weekly
          </button>
          <button 
            className={`time-btn ${timeRange === 'monthly' ? 'active' : ''}`}
            onClick={() => setTimeRange('monthly')}
          >
            Monthly
          </button>
        </div>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#0a57b8', fontSize: '16px' }}>Loading aquariums...</div>
        ) : (
          <>
            {/* High‑level summary based on formulas */}
            {(() => {
              const summary = getAnalyticsSummary();
              return (
                <div style={{ 
                  background: '#f8f9fa', 
                  borderRadius: '8px', 
                  padding: '20px 24px', 
                  marginTop: '10px', 
                  marginBottom: '24px', 
                  border: '1px solid #e0e0e0' 
                }}>
                  <h3 style={{ marginTop: 0, color: '#0a57b8', fontSize: '18px' }}>Water Quality Summary</h3>
                  <p style={{ marginBottom: '12px', fontWeight: '600', color: summary.recommendation.includes('now') ? '#c0392b' : summary.recommendation.includes('soon') ? '#e67e22' : '#27ae60' }}>
                    {summary.recommendation}
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', fontSize: '13px' }}>
                    <div>
                      <strong>pH Sensor</strong>
                      <div>Average pH: {summary.avgPH.toFixed(2)}</div>
                      <div>Deviation from ideal (7.0): {summary.phDeviation >= 0 ? '+' : ''}{summary.phDeviation.toFixed(2)}</div>
                      <div>Trend (last - first): {summary.phTrendVal >= 0 ? 'rising ' : 'falling '}{summary.phTrendVal.toFixed(2)}</div>
                    </div>
                    <div>
                      <strong>TDS (Total Dissolved Solids)</strong>
                      <div>Average TDS: {summary.avgTDS.toFixed(0)} ppm</div>
                      <div>Quality index: <span style={{ fontWeight: '700' }}>{summary.tdsQuality}</span></div>
                      <div>Ideal range: 200 – 400 ppm</div>
                    </div>
                    <div>
                      <strong>Temperature</strong>
                      <div>Average temperature: {summary.avgTemp.toFixed(1)} °C</div>
                      <div>Deviation from 26 °C: {summary.tempDeviation >= 0 ? '+' : ''}{summary.tempDeviation.toFixed(1)} °C</div>
                      <div>Ideal range: 24 – 30 °C</div>
                    </div>
                    <div>
                      <strong>Ammonia (NH₃)</strong>
                      <div>Average ammonia: {summary.avgNH3.toFixed(3)} mg/L</div>
                      <div>Safe level ≤ 0.050 mg/L: <span style={{ fontWeight: '700' }}>{summary.nh3Safe ? 'Safe' : 'Above safe level'}</span></div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Detailed charts */}
            <div className="analytics-grid">
              <div className="analytics-chart">
                <h4>pH Level</h4>
                <canvas ref={(el) => { chartsRef.current.pH = el; }} style={{ maxHeight: '300px' }}></canvas>
              </div>
              <div className="analytics-chart">
                <h4>Temperature (°C)</h4>
                <canvas ref={(el) => { chartsRef.current.Temperature = el; }} style={{ maxHeight: '300px' }}></canvas>
              </div>
              <div className="analytics-chart">
                <h4>TDS (ppm)</h4>
                <canvas ref={(el) => { chartsRef.current.TDS = el; }} style={{ maxHeight: '300px' }}></canvas>
              </div>
              <div className="analytics-chart">
                <h4>Ammonia (mg/L)</h4>
                <canvas ref={(el) => { chartsRef.current.Ammonia = el; }} style={{ maxHeight: '300px' }}></canvas>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

