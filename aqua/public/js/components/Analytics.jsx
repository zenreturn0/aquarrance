const Analytics = ({ user }) => {
  const { useState, useEffect, useRef } = React;

  // ====== STATE ======
  const [timeRange, setTimeRange] = useState('daily');
  const [aquariums, setAquariums] = useState([]);
  const [selectedAquarium, setSelectedAquarium] = useState('all');
  const [selectedSensor, setSelectedSensor] = useState(null);
  const [expandedSensor, setExpandedSensor] = useState(null);
  const [chartDragOffset, setChartDragOffset] = useState(0);
  const [miniChartOffsets, setMiniChartOffsets] = useState({
    pH: 0,
    Temperature: 0,
    TDS: 0,
    Ammonia: 0,
    Turbidity: 0
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [readings, setReadings] = useState({
    pH: [],
    Temperature: [],
    TDS: [],
    Ammonia: [],
    Turbidity: []
  });

  // ====== REFS ======
  const chartsRef = useRef({});
  const chartInstancesRef = useRef({});
  const expandedChartRef = useRef(null);
  const expandedChartInstanceRef = useRef(null);
  const refreshIntervalRef = useRef(null);
  const dragStateRef = useRef({ isDragging: false, startY: 0, initialOffset: 0, sensorKey: null });

  // ====== CONSTANTS ======
  const SENSOR_CONFIG = {
    pH: { color: '#87CEEB', min: 6.5, max: 7.8, unit: '', icon: '◆' },
    Temperature: { color: '#FF9800', min: 21, max: 31, unit: '°C', icon: '●' },
    TDS: { color: '#2196F3', min: 200, max: 1200, unit: 'ppm', icon: '■' },
    Ammonia: { color: '#F44336', min: 0, max: 0.5, unit: 'mg/L', icon: '▲' },
    Turbidity: { color: '#FFC107', min: 0, max: 20, unit: 'NTU', icon: '●' }
  };

  const TIME_LABELS = {
    daily: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    weekly: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    monthly: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
  };
  
  useEffect(() => {
    fetchAquariums();
  }, [user]);

  useEffect(() => {
    if (selectedAquarium && selectedAquarium !== 'all') {
      fetchAnalyticsData(selectedAquarium);
      setLastUpdate(new Date());
      
      // Auto-refresh every 10 seconds if enabled
      if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
      if (autoRefresh) {
        refreshIntervalRef.current = setInterval(() => {
          setRefreshing(true);
          fetchAnalyticsData(selectedAquarium).then(() => {
            setLastUpdate(new Date());
            setRefreshing(false);
          });
        }, 10000);
      }
    }
    
    return () => {
      if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
    };
  }, [timeRange, selectedAquarium, autoRefresh]);

  useEffect(() => {
    if (!loading && selectedAquarium && selectedAquarium !== 'all') {
      // Small delay to ensure canvas is rendered
      setTimeout(() => {
        initializeCharts();
      }, 100);
    }
    return () => {
      Object.values(chartInstancesRef.current).forEach(chart => {
        if (chart) chart.destroy();
      });
    };
  }, [timeRange, loading, readings, selectedSensor]);

  // Initialize expanded sensor chart
  useEffect(() => {
    if (expandedSensor && expandedChartRef.current && window.Chart) {
      setChartDragOffset(0); // Reset drag offset when changing sensors
      const sensorData = readings[expandedSensor] || [];
      if (sensorData.length === 0) return;

      if (expandedChartInstanceRef.current) {
        expandedChartInstanceRef.current.destroy();
      }

      const sensorConfigs = {
        pH: { color: '#87CEEB', min: 6.5, max: 7.8 },
        Temperature: { color: '#FF9800', min: 21, max: 31 },
        TDS: { color: '#2196F3', min: 200, max: 1200 },
        Ammonia: { color: '#F44336', min: 0, max: 0.5 },
        Turbidity: { color: '#FFC107', min: 0, max: 20 }
      };

      const config = sensorConfigs[expandedSensor];
      const labels = timeRange === 'daily' 
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : timeRange === 'weekly'
        ? ['Week 1', 'Week 2', 'Week 3', 'Week 4']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

      const datasets = [{
        label: expandedSensor,
        data: sensorData,
        borderColor: config.color,
        backgroundColor: 'rgba(0,0,0,0)',
        borderWidth: 5,
        fill: false,
        tension: 0.4,
        pointRadius: 6,
        pointBackgroundColor: config.color,
        pointBorderColor: '#fff',
        pointBorderWidth: 2
      }];

      const ctx = expandedChartRef.current.getContext('2d');
      expandedChartInstanceRef.current = new window.Chart(ctx, {
        type: 'line',
        data: {
          labels: labels.slice(0, sensorData.length),
          datasets: datasets
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false,
              position: 'top',
              labels: {
                color: '#fff',
                font: { size: 14, weight: 'bold' }
              }
            },
            tooltip: {
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              titleColor: '#fff',
              bodyColor: '#fff',
              borderColor: config.color,
              borderWidth: 2,
              padding: 12,
              titleFont: { size: 14 },
              bodyFont: { size: 13 }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              min: config.min,
              max: config.max,
              ticks: {
                color: '#aaa',
                font: { size: 12 }
              },
              grid: {
                color: 'rgba(255, 255, 255, 0.1)',
                lineWidth: 1
              }
            },
            x: {
              ticks: {
                color: '#aaa',
                font: { size: 12 }
              },
              grid: { display: false }
            }
          }
        }
      });
    }
  }, [expandedSensor, readings, timeRange]);
  
  async function fetchAquariums() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ includeInactive: 'true' });
      if (user && user.id) {
        params.append('userId', user.id);
        params.append('userRole', user.role || 'superadmin');
      }
      const r = await fetch(`/api/aquariums?${params}`);
      const j = await r.json();
      if (j.ok) {
        setAquariums(j.aquariums);
        if (j.aquariums.length > 0) setSelectedAquarium(j.aquariums[0].aquarium_id);
      }
    } catch (err) {
      console.error('Failed to fetch aquariums:', err);
    }
    setLoading(false);
  }

  async function fetchAnalyticsData(aquariumId) {
    setLoading(true);
    try {
      // ⚠️ REQUIRED: Pass userId and userRole to prevent data leakage
      let url = `/api/analytics/readings?aquarium_id=${aquariumId}&timeRange=${timeRange}`;
      if (user && user.id) {
        url += `&userId=${encodeURIComponent(user.id)}&userRole=${encodeURIComponent(user.role || 'admin')}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.ok) {
        setReadings({
          pH: data.pH || [],
          Temperature: data.Temperature || [],
          TDS: data.TDS || [],
          Ammonia: data.Ammonia || [],
          Turbidity: data.Turbidity || []
        });
      }
    } catch (err) {
      console.error('Failed to fetch analytics data:', err);
    } finally {
      setLoading(false);
    }
  }

  
  const timeLabels = {
    daily: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    weekly: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    monthly: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
  };

  // ====== UTILITY FUNCTIONS ======
  const average = (arr) =>
    arr && arr.length ? arr.reduce((sum, v) => sum + v, 0) / arr.length : 0;

  const trend = (arr) =>
    arr && arr.length > 1 ? arr[arr.length - 1] - arr[0] : 0;

  const getTrendDirection = (data) => {
    if (!data || data.length < 2) return { direction: 'stable', change: 0, percent: 0 };
    const first = data[0];
    const last = data[data.length - 1];
    const change = last - first;
    const percent = first !== 0 ? ((change / first) * 100) : 0;
    
    let direction = 'stable';
    if (change > 0.5) direction = 'rising';
    if (change < -0.5) direction = 'falling';
    
    return { direction, change, percent };
  };

  // ====== CALCULATION FUNCTIONS ======
  const calculateTrendline = (data) => {
    if (!data || data.length < 2) return null;
    const n = data.length;
    const xValues = Array.from({ length: n }, (_, i) => i);
    const sumX = xValues.reduce((a, b) => a + b, 0);
    const sumY = data.reduce((a, b) => a + b, 0);
    const sumXY = xValues.reduce((sum, x, i) => sum + x * data[i], 0);
    const sumX2 = xValues.reduce((sum, x) => sum + x * x, 0);
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    return xValues.map(x => slope * x + intercept);
  };

  // Normalize sensor reading to 0-100 q-value
  const normalizeValue = (value, ideal, range) => {
    const q = 100 - (Math.abs(value - ideal) / range) * 100;
    return Math.max(0, Math.min(100, q)); // Clamp between 0-100
  };

  // Calculate Water Quality Index (WQI) based on documented formula
  const calculateWQI = () => {
    const pHReadings = readings.pH || [];
    const tempReadings = readings.Temperature || [];
    const tdsReadings = readings.TDS || [];
    const ammReadings = readings.Ammonia || [];
    const turbReadings = readings.Turbidity || [];

    if (!pHReadings.length || !tempReadings.length || !tdsReadings.length || !ammReadings.length || !turbReadings.length) {
      return null;
    }

    // Calculate averages
    const avgPH = average(pHReadings);
    const avgTemp = average(tempReadings);
    const avgTDS = average(tdsReadings);
    const avgAmmonia = average(ammReadings);
    const avgTurbidity = average(turbReadings);

    // Normalize each parameter to q-value (0-100)
    const qPH = normalizeValue(avgPH, 7.0, 1.5); // Ideal: 7.0, Range: 6.5-7.5
    const qTemp = normalizeValue(avgTemp, 26, 4); // Ideal: 26°C, Range: 24-28°C
    const qTDS = normalizeValue(avgTDS, 200, 300); // Ideal: 100-300 ppm
    const qAmmonia = 100 - (Math.min(avgAmmonia, 0.5) / 0.5) * 100; // Ideal: 0 ppm, Max: 0.5 ppm
    const qTurbidity = 100 - (Math.min(avgTurbidity, 20) / 20) * 100; // Ideal: Clear, Max: 20 NTU

    // Weights (importance)
    const weights = {
      pH: 0.30,
      ammonia: 0.25, // Very critical
      temp: 0.20,
      tds: 0.15,
      turbidity: 0.10
    };

    // Calculate WQI
    const totalWeight = weights.pH + weights.ammonia + weights.temp + weights.tds + weights.turbidity;
    const wqi = (
      (weights.pH * qPH) +
      (weights.ammonia * qAmmonia) +
      (weights.temp * qTemp) +
      (weights.tds * qTDS) +
      (weights.turbidity * qTurbidity)
    ) / totalWeight;

    return {
      wqi: Math.round(wqi),
      qPH: Math.round(qPH),
      qTemp: Math.round(qTemp),
      qTDS: Math.round(qTDS),
      qAmmonia: Math.round(qAmmonia),
      qTurbidity: Math.round(qTurbidity),
      avgPH,
      avgTemp,
      avgTDS,
      avgAmmonia,
      avgTurbidity
    };
  };

  // Get WQI quality rating
  const getWQIRating = (wqi) => {
    if (wqi >= 90) return { rating: 'Excellent', color: '#4CAF50' };
    if (wqi >= 75) return { rating: 'Good', color: '#8BC34A' };
    if (wqi >= 60) return { rating: 'Fair', color: '#FFC107' };
    if (wqi >= 40) return { rating: 'Poor', color: '#FF9800' };
    return { rating: 'Critical', color: '#F44336' };
  };

  // Calculate predictive trend with slope and predictions
  const calculatePredictiveTrend = (data, sensorName) => {
    if (!data || data.length < 2) return null;

    const n = data.length;
    const xValues = Array.from({ length: n }, (_, i) => i);
    const sumX = xValues.reduce((a, b) => a + b, 0);
    const sumY = data.reduce((a, b) => a + b, 0);
    const sumXY = xValues.reduce((sum, x, i) => sum + x * data[i], 0);
    const sumX2 = xValues.reduce((sum, x) => sum + x * x, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Predict next value
    const nextX = n;
    const predictedValue = slope * nextX + intercept;

    // Predict 2 steps ahead
    const twoStepsAhead = slope * (nextX + 1) + intercept;

    // Determine trend direction and risk
    let trendDirection = 'stable';
    let trendRisk = 'normal';
    let warning = '';

    if (Math.abs(slope) > 0.1) {
      trendDirection = slope > 0 ? 'rising' : 'falling';
    }

    // Sensor-specific warnings
    if (sensorName === 'Ammonia') {
      if (slope > 0.05) {
        trendRisk = 'critical';
        warning = `Ammonia RISING! Slope: ${slope.toFixed(4)} - Predict danger if not addressed`;
      } else if (slope > 0.02) {
        trendRisk = 'warning';
        warning = `Ammonia increasing - Monitor closely`;
      }
    } else if (sensorName === 'Turbidity') {
      if (slope > 0.5) {
        trendRisk = 'critical';
        warning = `Water getting CLOUDY! Turbidity rising - Clean filter immediately`;
      } else if (slope > 0.2) {
        trendRisk = 'warning';
        warning = `Turbidity increasing - Check filtration system`;
      }
    } else if (sensorName === 'Temperature') {
      if (Math.abs(slope) > 0.5) {
        trendRisk = 'warning';
        warning = `Temperature fluctuating - Check heating/cooling equipment`;
      }
    } else if (sensorName === 'pH') {
      if (Math.abs(slope) > 0.1) {
        trendRisk = 'warning';
        warning = `pH unstable - Add buffers to stabilize`;
      }
    } else if (sensorName === 'TDS') {
      if (slope > 10) {
        trendRisk = 'warning';
        warning = `TDS rising - Consider water change if approaching limit`;
      }
    }

    return {
      slope: slope.toFixed(4),
      intercept: intercept.toFixed(4),
      currentValue: data[data.length - 1],
      predictedNextValue: predictedValue.toFixed(2),
      predictedTwoStepsAhead: twoStepsAhead.toFixed(2),
      trendDirection,
      trendRisk,
      warning,
      avgChange: (data[data.length - 1] - data[0]).toFixed(2)
    };
  };

  const getChartData = (paramName) => {
    const data = readings[paramName] || [];
    return { labels: timeLabels[timeRange], data };
  };

  // Compute high‑level water quality analytics from the current timeRange
  const getAnalyticsSummary = () => {
    const pHReadings = readings.pH || [];
    const tdsReadings = readings.TDS || [];
    const tempReadings = readings.Temperature || [];
    const nh3Readings = readings.Ammonia || [];
    const turbidityReadings = readings.Turbidity || [];

    const avgPH = average(pHReadings);
    const phDeviation = Math.abs(avgPH - 7.0); // ideal 7.0
    const phTrendVal = trend(pHReadings);

    const avgTDS = average(tdsReadings);
    let tdsQuality = 'Good';
    if (avgTDS < 300) tdsQuality = 'Excellent';
    else if (avgTDS >= 300 && avgTDS <= 600) tdsQuality = 'Good';
    else if (avgTDS > 600 && avgTDS < 900) tdsQuality = 'Fair';
    else if (avgTDS >= 900) tdsQuality = 'Poor';

    const avgTemp = average(tempReadings);
    const tempDeviation = Math.abs(avgTemp - 26); // target 26°C

    const avgNH3 = average(nh3Readings);
    const nh3Safe = avgNH3 <= 0.05;
    const nh3Danger = avgNH3 > 0.08;

    const avgTurbidity = average(turbidityReadings);
    const turbidityGood = avgTurbidity <= 5; // Lower is better for turbidity

    // Count water-change triggers (Priority 1 = soon, Priority 2 = now)
    let priority1Triggers = 0;
    let priority2Triggers = 0;
    const issues = [];

    // Check pH
    if (phDeviation > 0.5) {
      priority1Triggers++;
      issues.push(`pH deviation: ${phDeviation.toFixed(2)} units`);
    }
    if (phDeviation > 0.8) {
      priority2Triggers++;
      priority1Triggers--; // Convert to higher priority
    }

    // Check Temperature
    if (tempDeviation > 2) {
      priority1Triggers++;
      issues.push(`Temperature: ${avgTemp.toFixed(1)}°C (target: 26°C)`);
    }
    if (tempDeviation > 3) {
      priority2Triggers++;
      priority1Triggers--;
    }

    // Check TDS
    if (avgTDS > 600) {
      priority1Triggers++;
      issues.push(`TDS: ${avgTDS.toFixed(0)} ppm (${tdsQuality})`);
    }
    if (avgTDS > 900) {
      priority2Triggers++;
      priority1Triggers--;
    }

    // Check Ammonia
    if (avgNH3 > 0.05) {
      priority1Triggers++;
      issues.push(`Ammonia: ${avgNH3.toFixed(3)} mg/L`);
    }
    if (avgNH3 > 0.08) {
      priority2Triggers++;
      priority1Triggers--;
    }

    // Check Turbidity
    if (!turbidityGood && avgTurbidity > 5) {
      priority1Triggers++;
      issues.push(`Turbidity: ${avgTurbidity.toFixed(1)} NTU (cloudy)`);
    }
    if (avgTurbidity > 10) {
      priority2Triggers++;
      priority1Triggers--;
    }

    // Generate recommendation
    let recommendation = 'Water quality is optimal. No immediate action needed.';
    let urgency = 'Good';
    
    if (priority2Triggers > 0) {
      recommendation = 'URGENT: Change water immediately. Multiple critical parameters are out of range!';
      urgency = 'Danger';
    } else if (priority1Triggers > 0) {
      recommendation = 'Water quality declining. Schedule a water change soon.';
      urgency = 'Warning';
    } else if (issues.length === 0 && (phDeviation < 0.3 && tempDeviation < 1 && avgTDS < 500 && nh3Safe && turbidityGood)) {
      recommendation = 'Excellent water quality. Keep up the good maintenance!';
      urgency = 'Good';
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
      nh3Danger,
      avgTurbidity,
      turbidityGood,
      recommendation,
      urgency,
      issues,
      priority: priority2Triggers > 0 ? 'danger' : (priority1Triggers > 0 ? 'warning' : 'good')
    };
  };

  // Initialize individual sensor charts
  const initializeCharts = () => {
    const sensors = [
      { key: 'pH', data: readings.pH, color: '#87CEEB', min: 6.5, max: 7.8, unit: '' },
      { key: 'Temperature', data: readings.Temperature, color: '#FF9800', min: 21, max: 31, unit: '°C' },
      { key: 'TDS', data: readings.TDS, color: '#2196F3', min: 200, max: 1200, unit: 'ppm' },
      { key: 'Ammonia', data: readings.Ammonia, color: '#F44336', min: 0, max: 0.5, unit: 'mg/L' },
      { key: 'Turbidity', data: readings.Turbidity, color: '#FFC107', min: 0, max: 20, unit: 'NTU' }
    ];

    sensors.forEach(sensor => {
      if (chartsRef.current[sensor.key] && window.Chart && sensor.data.length > 0) {
        if (chartInstancesRef.current[sensor.key]) {
          chartInstancesRef.current[sensor.key].destroy();
        }

        const ctx = chartsRef.current[sensor.key].getContext('2d');
        const labels = timeRange === 'daily' 
          ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
          : timeRange === 'weekly'
          ? ['Week 1', 'Week 2', 'Week 3', 'Week 4']
          : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

        // Build datasets
        const datasets = [{
          label: sensor.key,
          data: sensor.data,
          borderColor: sensor.color,
          backgroundColor: 'rgba(0,0,0,0)',
          borderWidth: 4,
          fill: false,
          tension: 0.4,
          pointRadius: 5,
          pointBackgroundColor: sensor.color,
          pointBorderColor: '#fff',
          pointBorderWidth: 2
        }];

        chartInstancesRef.current[sensor.key] = new window.Chart(ctx, {
          type: 'line',
          data: {
            labels: labels.slice(0, sensor.data.length),
            datasets: datasets
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                titleColor: '#fff',
                bodyColor: '#fff',
                borderColor: sensor.color,
                borderWidth: 1
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                min: sensor.min,
                max: sensor.max,
                ticks: {
                  color: '#aaa',
                  font: { size: 10 }
                },
                grid: {
                  color: 'rgba(255, 255, 255, 0.05)',
                  lineWidth: 1
                }
              },
              x: {
                ticks: {
                  color: '#aaa',
                  font: { size: 10 }
                },
                grid: { display: false }
              }
            }
          }
        });
      }
    });
  };

  const handleManualRefresh = async () => {
    if (!selectedAquarium || selectedAquarium === 'all') return;
    setRefreshing(true);
    await fetchAnalyticsData(selectedAquarium);
    setLastUpdate(new Date());
    setRefreshing(false);
  };

  const toggleAutoRefresh = () => {
    setAutoRefresh(!autoRefresh);
  };

  const handleChartMouseDown = (e, sensorKey = null) => {
    dragStateRef.current = {
      isDragging: true,
      startY: e.clientY,
      initialOffset: sensorKey ? miniChartOffsets[sensorKey] : chartDragOffset,
      sensorKey: sensorKey
    };
  };

  const handleChartMouseMove = (e) => {
    if (!dragStateRef.current.isDragging) return;
    const delta = e.clientY - dragStateRef.current.startY;
    const newOffset = dragStateRef.current.initialOffset + delta;
    
    if (dragStateRef.current.sensorKey) {
      // Mini chart drag
      setMiniChartOffsets(prev => ({
        ...prev,
        [dragStateRef.current.sensorKey]: newOffset
      }));
    } else {
      // Expanded modal drag
      setChartDragOffset(newOffset);
    }
  };

  const handleChartMouseUp = () => {
    dragStateRef.current.isDragging = false;
  };

  useEffect(() => {
    document.addEventListener('mousemove', handleChartMouseMove);
    document.addEventListener('mouseup', handleChartMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleChartMouseMove);
      document.removeEventListener('mouseup', handleChartMouseUp);
    };
  }, [miniChartOffsets, chartDragOffset]);
  
  
  const summary = getAnalyticsSummary();

  return (
    <div className="analytics-page">
      <div className="analytics-container">
        <h2 className="page-title">ANALYTICS</h2>
        
        {/* CONTROLS */}
        <div className="analytics-controls">
          <select 
            value={selectedAquarium || 'all'} 
            onChange={(e) => setSelectedAquarium(e.target.value)}
            className="aquarium-select"
            title={aquariums.length === 0 ? 'No aquariums available' : 'Select an aquarium'}
          >
            <option value="all">{aquariums.length === 0 ? 'No aquariums' : 'Select Aquarium'}</option>
            {aquariums.map((aq) => (
              <option key={aq.aquarium_id} value={aq.aquarium_id}>{aq.name}</option>
            ))}
          </select>
          
          <div className="time-range-buttons">
            <button 
              className={`time-range-btn ${timeRange === 'daily' ? 'active' : 'inactive'}`}
              onClick={() => setTimeRange('daily')}
              title="Daily data"
            >
              Daily
            </button>
            <button 
              className={`time-range-btn ${timeRange === 'weekly' ? 'active' : 'inactive'}`}
              onClick={() => setTimeRange('weekly')}
              title="Weekly data"
            >
              Weekly
            </button>
            <button 
              className={`time-range-btn ${timeRange === 'monthly' ? 'active' : 'inactive'}`}
              onClick={() => setTimeRange('monthly')}
              title="Monthly data"
            >
              Monthly
            </button>
          </div>
        </div>
        
        {/* ANALYTICS CONTENT */}
        <div style={{ marginTop: '32px' }}>
          {selectedAquarium && selectedAquarium !== 'all' ? (
            <div className="analytics-grid">
              {/* Water Quality Index Card */}
              {(() => {
                const wqiData = calculateWQI();
                if (!wqiData) return null;
                const rating = getWQIRating(wqiData.wqi);
                return (
                  <div style={{
                    gridColumn: '1 / -1',
                    background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.9) 100%)',
                    border: `2px solid ${rating.color}`,
                    borderRadius: '16px',
                    padding: '24px',
                    backdropFilter: 'blur(10px)',
                    boxShadow: `0 8px 32px 0 rgba(0, 0, 0, 0.3)`,
                    transition: 'all 0.3s'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                      <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#e0f2fe', margin: '0' }}>Water Quality Index</h3>
                      <div style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        background: rating.color + '20',
                        color: rating.color,
                        fontSize: '13px',
                        fontWeight: '700',
                        textTransform: 'uppercase'
                      }}>
                        {rating.rating}
                      </div>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 4fr', gap: '24px', alignItems: 'center' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{
                          width: '140px',
                          height: '140px',
                          borderRadius: '50%',
                          border: `6px solid ${rating.color}`,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto'
                        }}>
                          <div style={{ fontSize: '48px', fontWeight: '700', color: rating.color }}>
                            {wqiData.wqi}
                          </div>
                          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
                            WQI Score
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                        {[
                          { name: 'pH', value: wqiData.avgPH.toFixed(2), score: wqiData.qPH },
                          { name: 'Temperature', value: wqiData.avgTemp.toFixed(1) + '°C', score: wqiData.qTemp },
                          { name: 'TDS', value: wqiData.avgTDS.toFixed(0) + ' ppm', score: wqiData.qTDS },
                          { name: 'Ammonia', value: wqiData.avgAmmonia.toFixed(3) + ' mg/L', score: wqiData.qAmmonia },
                          { name: 'Turbidity', value: wqiData.avgTurbidity.toFixed(1) + ' NTU', score: wqiData.qTurbidity }
                        ].map((param, idx) => {
                          const paramColor = param.score >= 70 ? '#10b981' : param.score >= 50 ? '#f59e0b' : '#ef4444';
                          return (
                            <div key={idx} style={{
                              padding: '12px',
                              background: 'rgba(255, 255, 255, 0.05)',
                              borderRadius: '8px',
                              border: '1px solid rgba(255, 255, 255, 0.1)'
                            }}>
                              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                                {param.name}
                              </div>
                              <div style={{ fontSize: '16px', fontWeight: '700', color: paramColor, marginBottom: '4px' }}>
                                {param.value}
                              </div>
                              <div style={{ fontSize: '10px', color: '#64748b' }}>
                                Score: {param.score}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '12px', color: '#cbd5e1' }}>
                      <strong>Scale:</strong> 90-100 = Excellent | 75-89 = Good | 60-74 = Fair | 40-59 = Poor | &lt;40 = Critical
                    </div>
                  </div>
                );
              })()}

              {/* Sensor Cards */}
              {[
                { sensor: 'pH', value: average(readings.pH), unit: '', target: '7.0', icon: '' },
                { sensor: 'Temperature', value: average(readings.Temperature), unit: '°C', target: '26°C', icon: '' },
                { sensor: 'TDS', value: average(readings.TDS), unit: ' ppm', target: '300-600', icon: '' },
                { sensor: 'Ammonia', value: average(readings.Ammonia), unit: ' mg/L', target: '<0.5', icon: '' },
                { sensor: 'Turbidity', value: average(readings.Turbidity), unit: ' NTU', target: '<5', icon: '' }
              ].map((item, idx) => {
                const trend = getTrendDirection(readings[item.sensor]);
                const colors = {
                  'pH': '#87CEEB',
                  'Temperature': '#FF9800',
                  'TDS': '#2196F3',
                  'Ammonia': '#F44336',
                  'Turbidity': '#FFC107'
                };
                const color = colors[item.sensor] || '#0ea5e9';
                
                return (
                  <div 
                    key={idx} 
                    onClick={() => setExpandedSensor(item.sensor)}
                    style={{
                      background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.8) 0%, rgba(30, 41, 59, 0.8) 100%)',
                      border: `2px solid ${color}`,
                      borderRadius: '12px',
                      padding: '20px',
                      backdropFilter: 'blur(10px)',
                      boxShadow: `0 8px 32px 0 rgba(0, 0, 0, 0.3)`,
                      transition: 'all 0.3s',
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = `0 12px 48px 0 rgba(0, 0, 0, 0.4), 0 0 20px ${color}40`;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 8px 32px 0 rgba(0, 0, 0, 0.3)';
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                      <div>
                        <p style={{ fontSize: '12px', color: '#94a3b8', margin: '0 0 4px 0', textTransform: 'uppercase' }}>
                          {item.sensor}
                        </p>
                        <p style={{ fontSize: '32px', fontWeight: '700', color: color, margin: '0' }}>
                          {typeof item.value === 'number' ? item.value.toFixed(item.sensor === 'Ammonia' ? 3 : item.sensor === 'Temperature' ? 1 : 2) : item.value}
                          <span style={{ fontSize: '18px', marginLeft: '4px' }}>{item.unit}</span>
                        </p>
                      </div>
                      <div style={{
                        padding: '8px 12px',
                        borderRadius: '6px',
                        background: color + '20',
                        color: color,
                        fontSize: '14px',
                        fontWeight: '600'
                      }}>
                        {trend.direction === 'rising' ? 'Rising' : trend.direction === 'falling' ? 'Falling' : 'Stable'}
                      </div>
                    </div>

                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '8px' }}>
                        Target: {item.target}
                      </div>
                      <div style={{
                        height: '6px',
                        background: 'rgba(255, 255, 255, 0.1)',
                        borderRadius: '3px',
                        overflow: 'hidden'
                      }}>
                        <div style={{
                          height: '100%',
                          width: '70%',
                          background: `linear-gradient(90deg, ${color} 0%, ${color}cc 100%)`
                        }} />
                      </div>
                    </div>

                    <div 
                      style={{ 
                        marginBottom: '12px',
                        height: '80px',
                        maxHeight: '80px',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      <canvas ref={(el) => { chartsRef.current[item.sensor] = el; }} height="80" style={{ maxHeight: '80px', maxWidth: '100%' }}></canvas>
                    </div>
                  </div>
                );
              })}

              {/* Predictive Trend Analysis */}
              {(() => {
                const sensors = ['pH', 'Temperature', 'TDS', 'Ammonia', 'Turbidity'];
                const trends = sensors.map(sensor => calculatePredictiveTrend(readings[sensor], sensor));
                const hasWarnings = trends.some(t => t && t.warning);
                
                return (
                  <div style={{
                    gridColumn: '1 / -1',
                    background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(30, 41, 59, 0.9) 100%)',
                    border: '2px solid rgba(59, 130, 246, 0.3)',
                    borderRadius: '16px',
                    padding: '24px',
                    backdropFilter: 'blur(10px)',
                    boxShadow: `0 8px 32px 0 rgba(0, 0, 0, 0.3)`
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                      <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#e0f2fe', margin: '0' }}>
                        Predictive Trend Analysis
                      </h3>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                      {sensors.map((sensor, idx) => {
                        const trend = trends[idx];
                        if (!trend) return null;

                        const isWarning = trend.trendRisk === 'warning';
                        const isCritical = trend.trendRisk === 'critical';
                        const borderColor = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981';
                        const bgColor = isCritical ? 'rgba(239, 68, 68, 0.1)' : isWarning ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)';

                        return (
                          <div key={idx} style={{
                            padding: '16px',
                            background: bgColor,
                            border: `2px solid ${borderColor}`,
                            borderRadius: '12px'
                          }}>
                            <div style={{ fontSize: '14px', fontWeight: '700', color: '#e0f2fe', marginBottom: '12px' }}>
                              {sensor}
                            </div>
                            
                            <div style={{ fontSize: '12px', color: '#cbd5e1', marginBottom: '12px', lineHeight: '1.8' }}>
                              <div>Current: <strong>{trend.currentValue.toFixed(2)}</strong></div>
                              <div>Slope: <strong>{trend.slope}</strong></div>
                              <div>Next: <strong>{trend.predictedNextValue}</strong></div>
                              <div>+2 Steps: <strong>{trend.predictedTwoStepsAhead}</strong></div>
                              <div>Change: <strong style={{ color: borderColor }}>{trend.avgChange}</strong></div>
                            </div>

                            {trend.warning && (
                              <div style={{
                                padding: '10px',
                                background: borderColor + '20',
                                color: borderColor,
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: '600',
                                border: `1px solid ${borderColor}`,
                                marginTop: '10px'
                              }}>
                                {trend.warning}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '6px', fontSize: '12px', color: '#93c5fd', borderLeft: '4px solid #0ea5e9' }}>
                      <strong>How to Read:</strong> Slope (m) shows rate of change. Positive = increasing, Negative = decreasing. Predictions use linear regression.
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="empty-state">
              <p className="empty-state-text">Select an aquarium to view sensor analytics and trends</p>
            </div>
          )}
        </div>

        {/* RECOMMENDATIONS */}
        <div className="recommendations-section">
          <h3 className="recommendations-title">Recommendations</h3>
          <div className={`recommendation-card ${summary.priority}`}>
            {loading ? (
              <div style={{ color: '#cbd5e1' }}>Analyzing water quality...</div>
            ) : !selectedAquarium || selectedAquarium === 'all' ? (
              <div style={{ color: '#94a3b8' }}>Select an aquarium to get recommendations</div>
            ) : (readings.pH.length === 0 && readings.Temperature.length === 0 && readings.TDS.length === 0 && readings.Ammonia.length === 0) ? (
              <div style={{ color: '#94a3b8' }}>Waiting for sensor data from this aquarium...</div>
            ) : (
              <div>
                <div className={`recommendation-message ${summary.priority}`}>
                  <p style={{ margin: '0', fontSize: '14px' }}>
                    {summary.recommendation}
                  </p>
                </div>
                {summary.issues.length > 0 && (
                  <div className="issues-list">
                    <strong className="issues-title">Issues detected:</strong>
                    <ul>
                      {summary.issues.map((issue, idx) => (
                        <li key={idx}>•{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* EXPANDED SENSOR MODAL */}
      {expandedSensor && (
        <div 
          className="modal-overlay"
          onClick={() => setExpandedSensor(null)}
        >
          <div 
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header">
              <div>
                <h2 className="modal-title">{expandedSensor}</h2>
                <p className="modal-subtitle">Drag the chart up/down to see more details</p>
              </div>
              <button 
                className="modal-close-btn"
                onClick={() => setExpandedSensor(null)}
              >
                ✕
              </button>
            </div>

            {/* Chart Section */}
            <div style={{ marginBottom: '32px' }}>
              <div 
                className="modal-chart-container"
                style={{ maxHeight: '300px', display: 'flex', alignItems: 'center' }}
              >
                <canvas ref={expandedChartRef} height="300" style={{ maxHeight: '300px', maxWidth: '100%' }}></canvas>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-label">Current Average</div>
                <div className="stat-value color-cyan">
                  {expandedSensor === 'pH' && average(readings.pH).toFixed(2)}
                  {expandedSensor === 'Temperature' && average(readings.Temperature).toFixed(1) + '°C'}
                  {expandedSensor === 'TDS' && average(readings.TDS).toFixed(0) + ' ppm'}
                  {expandedSensor === 'Ammonia' && average(readings.Ammonia).toFixed(3) + ' mg/L'}
                  {expandedSensor === 'Turbidity' && average(readings.Turbidity).toFixed(1) + ' NTU'}
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">Min Value</div>
                <div className="stat-value color-emerald">
                  {(readings[expandedSensor] && readings[expandedSensor].length > 0) 
                      ? Math.min(...readings[expandedSensor]).toFixed(2) 
                      : 'N/A'}
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">Max Value</div>
                <div className="stat-value" style={{ color: '#f59e0b' }}>
                  {(readings[expandedSensor] && readings[expandedSensor].length > 0) 
                    ? Math.max(...readings[expandedSensor]).toFixed(2) 
                    : 'N/A'}
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">Trend</div>
                <div className="stat-value color-cyan">
                  {getTrendDirection(readings[expandedSensor]).direction === 'rising' && 'Rising'}
                  {getTrendDirection(readings[expandedSensor]).direction === 'falling' && 'Falling'}
                  {getTrendDirection(readings[expandedSensor]).direction === 'stable' && 'Stable'}
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">Total Change</div>
                <div className="stat-value" style={{ color: '#ef4444' }}>
                  {getTrendDirection(readings[expandedSensor]).change.toFixed(2)} <span style={{ fontSize: '14px', color: '#cbd5e1' }}>({getTrendDirection(readings[expandedSensor]).percent.toFixed(1)}%)</span>
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">Data Points</div>
                <div className="stat-value color-cyan">
                  {readings[expandedSensor]?.length || 0}
                </div>
              </div>

              <div className="stat-item">
                <div className="stat-label">Total Change</div>
                <div className="stat-value" style={{ color: getTrendDirection(readings[expandedSensor]).change > 0 ? '#ef4444' : '#10b981' }}>
                  {getTrendDirection(readings[expandedSensor]).change.toFixed(2)} <span style={{ fontSize: '14px', color: '#cbd5e1' }}>({getTrendDirection(readings[expandedSensor]).percent.toFixed(1)}%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Export the component
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Analytics;
}

