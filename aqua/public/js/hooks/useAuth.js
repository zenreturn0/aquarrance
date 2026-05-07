/**
 * useAuth Hook - Manage user authentication and persistence
 */

const { useState, useEffect, useCallback } = React;
import {
  saveUser,
  loadUser,
  clearUser,
  loadDarkMode,
  saveDarkMode,
  loadNotifications,
  saveNotifications,
  loadChatbotMessages,
  saveChatbotMessages,
  clearChatbotMessages,
} from '../utils/storageUtils.js';
import { DEFAULT_NOTIFICATIONS } from '../constants/config.js';

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize user from localStorage on mount
  useEffect(() => {
    const savedUser = loadUser();
    if (savedUser) {
      setUser(savedUser);
    }
    setLoading(false);
  }, []);

  // Save user to localStorage when it changes
  useEffect(() => {
    if (user) {
      saveUser(user);
    }
  }, [user]);

  const login = useCallback((userData) => {
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    clearUser();
    clearChatbotMessages(user);
    setUser(null);
  }, [user]);

  return { user, loading, login, logout };
};

/**
 * useTheme Hook - Manage dark mode preference
 */
export const useTheme = () => {
  const [isDark, setIsDark] = useState(() => loadDarkMode());

  const toggleDarkMode = useCallback((shouldBeDark) => {
    const newValue = shouldBeDark !== undefined ? shouldBeDark : !isDark;
    setIsDark(newValue);
    saveDarkMode(newValue);
    
    if (newValue) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [isDark]);

  return { isDark, toggleDarkMode };
};

/**
 * useNotifications Hook - Manage notification preferences
 */
export const useNotifications = (user) => {
  const [notifications, setNotifications] = useState(() => {
    const saved = user ? loadNotifications(user) : null;
    return saved || DEFAULT_NOTIFICATIONS;
  });

  // Update notifications when user changes
  useEffect(() => {
    const saved = user ? loadNotifications(user) : null;
    setNotifications(saved || DEFAULT_NOTIFICATIONS);
  }, [user]);

  const updateNotifications = useCallback((newNotifications) => {
    setNotifications(newNotifications);
    if (user) {
      saveNotifications(newNotifications, user);
    }
  }, [user]);

  return { notifications, updateNotifications };
};

/**
 * useChatbot Hook - Manage chatbot messages
 */
export const useChatbot = (user) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Load messages on user change
  useEffect(() => {
    if (user) {
      const savedMessages = loadChatbotMessages(user);
      setMessages(savedMessages);
    } else {
      setMessages([]);
      setIsOpen(false);
    }
  }, [user]);

  const addMessage = useCallback((message) => {
    setMessages(prev => [...prev, message]);
    if (user) {
      const updated = [...messages, message];
      saveChatbotMessages(updated, user);
    }
  }, [messages, user]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    if (user) {
      clearChatbotMessages(user);
    }
  }, [user]);

  const setMessagesWithPersist = useCallback((newMessages) => {
    setMessages(newMessages);
    if (user) {
      saveChatbotMessages(newMessages, user);
    }
  }, [user]);

  return {
    messages,
    isOpen,
    setIsOpen,
    loading,
    setLoading,
    addMessage,
    clearMessages,
    setMessages: setMessagesWithPersist,
  };
};
