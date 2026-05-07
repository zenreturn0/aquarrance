/**
 * useSensors Hook - Manage sensor data fetching and state
 */

const { useState, useEffect } = React;
import {
  fetchLatestSensorData,
  fetchAquariums,
  fetchMaintenanceTasks,
  filterTasksByAquarium,
} from '../services/apiService.js';
import { POLLING_INTERVALS } from '../constants/config.js';

export const useSensors = (aquariumId, isActive = true) => {
  const [sensorData, setSensorData] = useState({
    pH: null,
    TDS: null,
    ammonia: null,
    turbidity: null,
    temperature: null,
  });
  const [sensorUpdatedAt, setSensorUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!aquariumId || !isActive) return;

    const fetchData = async () => {
      const result = await fetchLatestSensorData(aquariumId);
      if (result.ok) {
        setSensorData(result.sensors);
        setSensorUpdatedAt(result.updatedAt);
        setError(null);
      } else {
        setError(result.error);
      }
      setLoading(false);
    };

    fetchData();
    const interval = setInterval(fetchData, POLLING_INTERVALS.SENSORS);

    return () => clearInterval(interval);
  }, [aquariumId, isActive]);

  return { sensorData, sensorUpdatedAt, loading, error };
};

/**
 * useAquariums Hook - Manage aquariums fetching
 */
export const useAquariums = (autoFetch = true, user = null) => {
  const [aquariums, setAquariums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!autoFetch) return;

    const fetchData = async () => {
      const result = await fetchAquariums(true, user);
      if (result.ok) {
        setAquariums(result.aquariums);
        setError(null);
      } else {
        setError(result.error);
        // Set default aquariums on error
        setAquariums([
          { aquarium_id: 1, name: 'Aquarium 1', water_type: 'Fresh Water', fish_type: 'Tilapia', is_active: true },
          { aquarium_id: 2, name: 'Aquarium 2', water_type: 'Fresh Water', fish_type: 'Tilapia', is_active: true },
          { aquarium_id: 3, name: 'Aquarium 3', water_type: 'Salt Water', fish_type: 'Tilapia', is_active: false },
        ]);
      }
      setLoading(false);
    };

    fetchData();
    const interval = setInterval(fetchData, POLLING_INTERVALS.AQUARIUMS);

    return () => clearInterval(interval);
  }, [autoFetch, user]);

  return { aquariums, loading, error };
};

/**
 * useTasks Hook - Manage maintenance tasks fetching
 */
export const useTasks = (aquariumId, userRole = 'admin', autoFetch = true) => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!autoFetch || !aquariumId) return;

    const fetchData = async () => {
      const result = await fetchMaintenanceTasks(userRole);
      if (result.ok) {
        const filtered = filterTasksByAquarium(result.tasks, aquariumId);
        setTasks(filtered);
        setError(null);
      } else {
        setError(result.error);
        setTasks([]);
      }
      setLoading(false);
    };

    fetchData();
    const interval = setInterval(fetchData, POLLING_INTERVALS.TASKS);

    return () => clearInterval(interval);
  }, [aquariumId, userRole, autoFetch]);

  return { tasks, loading, error };
};
