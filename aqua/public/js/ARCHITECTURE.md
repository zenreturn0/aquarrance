/**
 * ARCHITECTURE GUIDE - New Project Structure
 * ==========================================
 * 
 * This document outlines the refactored architecture for better maintainability
 * and code organization.
 * 
 * DIRECTORY STRUCTURE:
 * 
 * js/
 * ├── App.jsx                    # Main app component (simplified, uses hooks)
 * ├── components/
 * │   ├── common/               # Reusable UI components
 * │   │   ├── SensorCard.jsx     # Sensor display card
 * │   │   ├── StatusLegend.jsx   # Status indicator legend
 * │   │   └── ...
 * │   ├── sections/              # Page/section components
 * │   │   ├── Dashboard.jsx      # Dashboard page
 * │   │   ├── Analytics.jsx      # Analytics page
 * │   │   └── ...
 * │   └── [original components]  # Existing components
 * ├── hooks/                      # Custom React hooks
 * │   ├── useAuth.js              # Auth, theme, notifications, chatbot
 * │   ├── useSensors.js           # Sensor, aquarium, task data fetching
 * │   └── ...
 * ├── services/                   # API and external service calls
 * │   └── apiService.js           # Centralized API layer
 * ├── utils/                      # Utility functions
 * │   ├── sensorUtils.js          # Sensor status calculations
 * │   ├── storageUtils.js         # localStorage operations
 * │   └── ...
 * ├── constants/                  # Configuration and constants
 * │   └── config.js               # All magic strings and configs
 * └── ...
 * 
 * DESIGN PATTERNS:
 * 
 * 1. HOOKS FOR STATE MANAGEMENT
 *    - useAuth()          → User, login/logout
 *    - useTheme()         → Dark mode toggle
 *    - useNotifications() → Notification preferences
 *    - useChatbot()       → Chatbot state
 *    - useSensors()       → Sensor data with polling
 *    - useAquariums()     → Aquarium list with polling
 *    - useTasks()         → Maintenance tasks with polling
 * 
 * 2. API SERVICE LAYER (apiService.js)
 *    All API calls are centralized in one place for:
 *    - Easy mocking for tests
 *    - Consistent error handling
 *    - Single point of API URL configuration
 * 
 * 3. UTILITY FUNCTIONS
 *    - sensorUtils.js     → Sensor logic (status, ranges)
 *    - storageUtils.js    → localStorage operations
 *    Keeps components clean and logic reusable
 * 
 * 4. CONSTANTS & CONFIG (config.js)
 *    All magic strings moved to one place:
 *    - API endpoints
 *    - Status types
 *    - Water type ranges
 *    - Storage keys
 *    - Component configs
 * 
 * 5. REUSABLE COMPONENTS (components/common/)
 *    Small, focused components that:
 *    - Are memoized for performance
 *    - Handle their own display logic
 *    - Accept flexible props
 *    - Are easy to test
 * 
 * BENEFITS OF THIS STRUCTURE:
 * ✓ Easier to test - logic is separated from UI
 * ✓ Easier to maintain - each file has single responsibility
 * ✓ Easier to scale - new features follow the pattern
 * ✓ Easier to debug - clear data flow
 * ✓ Better code reuse - utilities and hooks are shared
 * ✓ Better performance - components are memoized
 * ✓ Better organization - no more 1500-line files
 * 
 * MIGRATION PATH:
 * 
 * Phase 1: ✓ Create utilities and hooks
 * Phase 2: ✓ Create common components
 * Phase 3: Refactor App.jsx to use hooks
 * Phase 4: Break down large components (Dashboard, etc.)
 * Phase 5: Move page-level components to sections/
 * Phase 6: Consolidate CSS files
 * Phase 7: Add types/documentation
 * 
 * USAGE EXAMPLES:
 * 
 * // In a component:
 * import { useAuth } from './hooks/useAuth.js';
 * import { useSensors } from './hooks/useSensors.js';
 * import SensorCard from './components/common/SensorCard.jsx';
 * 
 * function MyComponent() {
 *   const { user } = useAuth();
 *   const { sensorData } = useSensors(user?.currentAquariumId);
 *   
 *   return <SensorCard title="pH" value={sensorData.pH} />;
 * }
 * 
 * // In a utility:
 * import { getSensorStatus } from './utils/sensorUtils.js';
 * const status = getSensorStatus('pH', 7.5, 'Fresh Water');
 * 
 * // In the API:
 * import { fetchAquariums } from './services/apiService.js';
 * const result = await fetchAquariums();
 */

// This file is documentation only - not executed
