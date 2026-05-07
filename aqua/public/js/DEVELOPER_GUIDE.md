/**
 * DEVELOPER GUIDE - Using the New Architecture
 * ============================================
 * 
 * This guide shows how to use the refactored codebase effectively.
 */

/*
 * 1. IMPORTING UTILITIES
 * ======================
 * 
 * Option A: Import specific utilities
 * ====================================
 * 
 * import { getSensorStatus, formatDate } from './index.js';
 * 
 * const status = getSensorStatus('pH', 7.5, 'Fresh Water');
 * const displayDate = formatDate(new Date(), 'full');
 * 
 * 
 * Option B: Import namespace
 * ============================
 * 
 * import * as Utils from './index.js';
 * 
 * const status = Utils.getSensorStatus('pH', 7.5, 'Fresh Water');
 * const displayDate = Utils.formatDate(new Date(), 'full');
 */

/*
 * 2. USING HOOKS FOR STATE MANAGEMENT
 * ===================================
 * 
 * useAuth Hook - Authentication & User Preferences
 * =================================================
 * 
 * import { useAuth, useTheme, useNotifications } from './index.js';
 * 
 * function MyComponent() {
 *   const { user, loading, login, logout } = useAuth();
 *   const { isDark, toggleDarkMode } = useTheme();
 *   const { notifications, updateNotifications } = useNotifications(user);
 *   
 *   if (loading) return <div>Loading...</div>;
 *   
 *   return (
 *     <div>
 *       <p>Welcome, {user?.name}</p>
 *       <button onClick={toggleDarkMode}>
 *         {isDark ? 'Light' : 'Dark'} Mode
 *       </button>
 *       <button onClick={logout}>Logout</button>
 *     </div>
 *   );
 * }
 * 
 * 
 * useSensors Hook - Sensor Data with Auto-polling
 * ================================================
 * 
 * import { useSensors, useAquariums, useTasks } from './index.js';
 * 
 * function DashboardComponent() {
 *   // Auto-fetches and polls aquariums
 *   const { aquariums, loading: aqusLoading } = useAquariums();
 *   
 *   // Auto-fetches and polls sensor data
 *   const { sensorData, sensorUpdatedAt } = useSensors(currentAquariumId);
 *   
 *   // Auto-fetches and polls maintenance tasks
 *   const { tasks, loading: tasksLoading } = useTasks(currentAquariumId, userRole);
 *   
 *   if (aqusLoading) return <div>Loading aquariums...</div>;
 *   
 *   return (
 *     <div>
 *       <h2>{aquariums[0]?.name}</h2>
 *       <p>pH: {sensorData.pH}</p>
 *       <p>Tasks: {tasks.length}</p>
 *     </div>
 *   );
 * }
 * 
 * 
 * useChatbot Hook - Chatbot State Management
 * ==========================================
 * 
 * import { useChatbot } from './index.js';
 * 
 * function ChatbotWidget() {
 *   const { messages, isOpen, setIsOpen, addMessage, clearMessages } = useChatbot(user);
 *   
 *   const handleSendMessage = (text) => {
 *     addMessage({ type: 'user', content: text, timestamp: new Date() });
 *   };
 *   
 *   return (
 *     <div className={`chatbot ${isOpen ? 'open' : 'closed'}`}>
 *       <button onClick={() => setIsOpen(!isOpen)}>Chat</button>
 *       {isOpen && (
 *         <div>
 *           {messages.map((msg, idx) => (
 *             <p key={idx} className={msg.type}>{msg.content}</p>
 *           ))}
 *           <input onChange={(e) => handleSendMessage(e.target.value)} />
 *         </div>
 *       )}
 *     </div>
 *   );
 * }
 */

/*
 * 3. USING REUSABLE COMPONENTS
 * ============================
 * 
 * SensorCard Component
 * ====================
 * 
 * import SensorCard from './components/common/SensorCard.jsx';
 * import { SENSOR_CONFIG } from './index.js';
 * 
 * function SensorGrid() {
 *   const sensorList = Object.keys(SENSOR_CONFIG);
 *   
 *   return (
 *     <div className="sensor-grid">
 *       {sensorList.map(sensorKey => {
 *         const config = SENSOR_CONFIG[sensorKey];
 *         return (
 *           <SensorCard
 *             key={sensorKey}
 *             sensorKey={sensorKey}
 *             title={config.title}
 *             value={sensorData[sensorKey]}
 *             displayValue={config.displayValue}
 *             waterType={currentWaterType}
 *           />
 *         );
 *       })}
 *     </div>
 *   );
 * }
 * 
 * 
 * StatusLegend Component
 * ====================
 * 
 * import StatusLegend from './components/common/StatusLegend.jsx';
 * 
 * function Dashboard() {
 *   return (
 *     <div>
 *       <StatusLegend /> {/* Shows Good / Warning / Critical legend */}
 *       {/* ... rest of dashboard */}
 *     </div>
 *   );
 * }
 */

/*
 * 4. USING API SERVICE
 * ====================
 * 
 * Directly calling API methods:
 * =============================
 * 
 * import { fetchAquariums, fetchLatestSensorData } from './index.js';
 * 
 * async function loadData() {
 *   const aquResult = await fetchAquariums();
 *   if (aquResult.ok) {
 *     console.log('Aquariums:', aquResult.aquariums);
 *   }
 *   
 *   const sensorResult = await fetchLatestSensorData(aquariumId);
 *   if (sensorResult.ok) {
 *     console.log('Sensors:', sensorResult.sensors);
 *   }
 * }
 * 
 * 
 * NOTE: You usually don't need to call API directly
 * because hooks handle it for you with auto-polling!
 */

/*
 * 5. ACCESSING CONSTANTS
 * ======================
 * 
 * import { API_ENDPOINTS, STATUS_TYPES, WATER_TYPES, ROUTES } from './index.js';
 * 
 * // Navigate to a page
 * if (route === ROUTES.DASHBOARD) {
 *   // Show dashboard
 * }
 * 
 * // Check status
 * if (status === STATUS_TYPES.CRITICAL) {
 *   // Show critical alert
 * }
 * 
 * // Get water type
 * const ranges = waterType === WATER_TYPES.SALT 
 *   ? SALT_WATER_RANGES
 *   : FRESH_WATER_RANGES;
 */

/*
 * 6. CREATING A NEW PAGE COMPONENT
 * ================================
 * 
 * 1. Create file in components/sections/ (e.g., MyNewPage.jsx)
 * 2. Import the hooks you need
 * 3. Use hooks to fetch data
 * 4. Render using common components
 * 5. Add to App.jsx routing
 * 
 * Example: MyNewPage.jsx
 * =====================
 * 
 * import { useAuth } from '../hooks/useAuth.js';
 * import { useAquariums, useSensors } from '../hooks/useSensors.js';
 * import SensorCard from '../common/SensorCard.jsx';
 * 
 * const MyNewPage = () => {
 *   const { user } = useAuth();
 *   const { aquariums } = useAquariums();
 *   const { sensorData } = useSensors(aquariums[0]?.aquarium_id);
 *   
 *   return (
 *     <div className="my-new-page">
 *       <h1>My New Page</h1>
 *       <p>User: {user?.name}</p>
 *       <SensorCard
 *         sensorKey="pH"
 *         title="pH"
 *         value={sensorData.pH}
 *         waterType="Fresh Water"
 *       />
 *     </div>
 *   );
 * };
 * 
 * export default MyNewPage;
 */

/*
 * 7. CREATING A NEW UTILITY FUNCTION
 * ==================================
 * 
 * 1. Create file in utils/ (e.g., myUtils.js)
 * 2. Create pure, tested functions
 * 3. Export functions
 * 4. Add to index.js
 * 5. Use everywhere
 * 
 * Example: utils/myUtils.js
 * =========================
 * 
 * export const calculateAverageReading = (readings) => {
 *   const valid = readings.filter(r => r !== null && r !== undefined);
 *   return valid.length > 0 
 *     ? valid.reduce((a, b) => a + b, 0) / valid.length
 *     : null;
 * };
 * 
 * export const hasHighVariance = (readings, threshold = 10) => {
 *   const valid = readings.filter(r => r !== null && r !== undefined);
 *   if (valid.length < 2) return false;
 *   const max = Math.max(...valid);
 *   const min = Math.min(...valid);
 *   return (max - min) > threshold;
 * };
 */

/*
 * 8. BEST PRACTICES
 * ================
 * 
 * DO:
 * ✓ Use hooks for state and side effects
 * ✓ Use utilities for business logic
 * ✓ Use components for UI
 * ✓ Use constants instead of magic strings
 * ✓ Import from index.js for convenience
 * ✓ Keep components small and focused
 * ✓ Memoize heavy components
 * 
 * DON'T:
 * ✗ Put API calls in components directly
 * ✗ Copy-paste utility logic
 * ✗ Use magic strings (use constants instead)
 * ✗ Mix business logic with UI logic
 * ✗ Create huge monolithic components
 * ✗ Duplicate code across files
 * ✗ Modify state in render methods
 */

/*
 * 9. COMMON ERRORS & SOLUTIONS
 * ============================
 * 
 * Error: "Cannot read property 'pH' of undefined"
 * Solution: Check if sensorData is loaded before accessing:
 *   const pH = sensorData?.pH || 'No data';
 * 
 * Error: "Hook called outside of component"
 * Solution: Make sure you're calling hooks at top level:
 *   const MyComponent = () => {
 *     const data = useHook();  // ✓ Top level
 *     if (someCondition) {
 *       const data = useHook();  // ✗ Inside condition - WRONG!
 *     }
 *   };
 * 
 * Error: "Failed to fetch /api/..."
 * Solution: Check API_ENDPOINTS in config.js
 *   Make sure the endpoint URL is correct
 *   Check if the backend is running
 *   Check browser console for error details
 */

// This file is documentation - see code examples above
