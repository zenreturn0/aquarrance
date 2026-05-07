const { useState, useEffect, useRef } = React;

function App() {
  const [user, setUser] = useState(null);
  const [route, setRoute] = useState('landing');
  const [alerts, setAlerts] = useState([]);
  const [currentAquarium, setCurrentAquarium] = useState('Dashboard');
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [chatbotMessages, setChatbotMessages] = useState([]);
  const [chatbotInput, setChatbotInput] = useState('');
  const [showLoginGreetingBubble, setShowLoginGreetingBubble] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [chatHistoryOpen, setChatHistoryOpen] = useState(false);
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
  const chatbotMessagesEndRef = useRef(null);

  // Wrapper for setChatbotMessages; also saves to localStorage as fallback
  const updateChatbotMessages = (updater) => {
    setChatbotMessages(prev => {
      const newMessages = typeof updater === 'function' ? updater(prev) : updater;
      saveChatbotMessages(newMessages, user);
      return newMessages;
    });
  };

  // Persist one chatbot message to the server (DB). Call after adding a message.
  const persistChatbotMessage = (currentUser, msg) => {
    if (!currentUser || msg.loading) return;
    const type = msg.type === 'user' ? 'user' : 'bot';
    fetch('/api/chatbot/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: currentUser.id,
        role: currentUser.role,
        type,
        content: msg.content || '',
        link: msg.link || null,
        sessionId: currentSessionId || null
      })
    }).catch(err => console.error('Failed to persist chatbot message:', err));
  };
  
  // Get the notification storage key based on user
  const getNotificationKey = (currentUser) => {
    if (!currentUser) return 'notifications_default';
    return `notifications_${currentUser.role}_${currentUser.id}`;
  };

  // Get the chatbot storage key based on user
  const getChatbotKey = (currentUser) => {
    if (!currentUser) return 'chatbot_messages_default';
    return `chatbot_messages_${currentUser.role}_${currentUser.id}`;
  };

  // Load chatbot messages: try API first (DB), then fallback to localStorage
  const loadChatbotMessages = async (currentUser) => {
    if (!currentUser) return [];
    try {
      const res = await fetch(`/api/chatbot/messages?userId=${encodeURIComponent(currentUser.id)}&role=${encodeURIComponent(currentUser.role)}`);
      const data = await res.json();
      if (data.ok && Array.isArray(data.messages) && data.messages.length > 0) {
        return data.messages.map(msg => ({
          type: msg.type,
          content: msg.content,
          link: msg.link || null,
          timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
          ...(msg.showOptions !== undefined && { showOptions: msg.showOptions })
        }));
      }
    } catch (err) {
      console.error('Error loading chatbot messages from API:', err);
    }
    // Fallback to localStorage
    const key = getChatbotKey(currentUser);
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.map(msg => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      }
    } catch (err) {
      console.error('Error loading chatbot messages from localStorage:', err);
    }
    return [];
  };

  // Save chatbot messages to localStorage (fallback when offline or demo)
  const saveChatbotMessages = (messages, currentUser) => {
    if (!currentUser) return;
    const key = getChatbotKey(currentUser);
    try {
      localStorage.setItem(key, JSON.stringify(messages));
    } catch (err) {
      console.error('Error saving chatbot messages:', err);
    }
  };
  
  // Initialize notifications from localStorage immediately
  const getInitialNotifications = (currentUser) => {
    const key = getNotificationKey(currentUser);
    console.log('=== App Init Notifications ===');
    console.log('Using storage key:', key);
    try {
      const saved = localStorage.getItem(key);
      console.log('Saved notifications string:', saved);
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log('Parsed from localStorage:', parsed);
        return parsed;
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
    }
    // Default if nothing found
    const defaults = {
      sensorAlerts: true,
      equipmentStatus: true,
      maintenanceReminders: true,
      emailNotifications: true
    };
    console.log('Using defaults:', defaults);
    return defaults;
  };

  const [notifications, setNotifications] = useState(() => getInitialNotifications(user));

  // Load user from localStorage on mount and apply dark mode
  useEffect(() => {
    // Always start on landing page - don't restore user session on mount
    setRoute('landing');
    
    // Apply dark mode on mount
    const darkMode = localStorage.getItem('darkMode');
    if (darkMode) {
      try {
        const isDark = JSON.parse(darkMode);
        if (isDark) {
          document.documentElement.setAttribute('data-theme', 'dark');
        }
      } catch (err) {
        console.error('Error loading dark mode:', err);
      }
    }
  }, []);

  // Reload notifications when user changes
  useEffect(() => {
    const userNotifications = getInitialNotifications(user);
    setNotifications(userNotifications);
    console.log('=== User changed, reloading notifications ===');
    console.log('User:', user);
    console.log('Notifications:', userNotifications);
  }, [user]);

  // Listen for notification changes from Preferences component
  useEffect(() => {
    const handleNotificationsChanged = (event) => {
      setNotifications(event.detail);
    };
    
    const handleStorageChange = (event) => {
      const currentKey = getNotificationKey(user);
      if (event.key === currentKey && event.newValue) {
        try {
          setNotifications(JSON.parse(event.newValue));
        } catch (err) {
          console.error('Error parsing notifications from storage:', err);
        }
      }
    };
    
    window.addEventListener('notificationsChanged', handleNotificationsChanged);
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('notificationsChanged', handleNotificationsChanged);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [user]);

  useEffect(() => {
    if (user) {
      setRoute('dashboard');
      localStorage.setItem('user', JSON.stringify(user));
      // Show "Hi [Name] Welcome Back!" bubble from chatbot on login
      setShowLoginGreetingBubble(true);
      const bubbleTimer = setTimeout(() => setShowLoginGreetingBubble(false), 6000);

      // Load chatbot messages from API (DB) or localStorage
      (async () => {
        const savedMessages = await loadChatbotMessages(user);
        if (savedMessages.length === 0) {
          setTimeout(() => {
            setChatbotOpen(true);
            const greetingMessage = {
              type: 'bot',
              content: `Hello ${user?.username || user?.name || 'there'}! 👋 Welcome to Aquarrance! I'm here to help you with your aquarium monitoring needs. How can I assist you today?`,
              showOptions: true,
              timestamp: new Date()
            };
            setChatbotMessages([greetingMessage]);
            saveChatbotMessages([greetingMessage], user);
            persistChatbotMessage(user, greetingMessage);
          }, 500);
        } else {
          // Restore messages and auto-open chatbot to show latest conversation
          const restoredMessages = savedMessages.map((msg, idx) => {
            const isLast = idx === savedMessages.length - 1;
            const showOptions = isLast && msg.type === 'bot';
            if (msg.showOptions && !isLast) {
              const { showOptions: _, ...rest } = msg;
              return rest;
            }
            return { ...msg, showOptions: msg.showOptions ?? showOptions };
          });
          setChatbotMessages(restoredMessages);
          // Auto-open chatbot to show latest messages
          setTimeout(() => {
            setChatbotOpen(true);
          }, 300);
        }
      })();

      return () => clearTimeout(bubbleTimer);
    }
  }, [user]);

  function handleLogout() {
    setShowLogoutConfirmation(true);
  }

  function handleConfirmLogout() {
    // Clear chatbot messages for this user before logout
    if (user) {
      const key = getChatbotKey(user);
      localStorage.removeItem(key);
    }
    setUser(null);
    setRoute('landing');
    setChatbotMessages([]);
    setShowLogoutConfirmation(false);
  }

  function handleCancelLogout() {
    setShowLogoutConfirmation(false);
  }

  // Chatbot knowledge base with references to provided resources
  const chatbotKnowledge = {
    'setup': {
      keywords: ['setup', 'setting up', 'first aquarium', 'new tank', 'start', 'begin', 'initial'],
      response: `Great question! Setting up your first aquarium is exciting! Here's a comprehensive guide:

**📖 Setting Up Your First Aquarium**

**1. Choose the Right Tank Size**
- Start with at least 20 gallons for beginners (larger tanks are more stable)
- Consider the space available and the fish you want to keep
- Larger tanks require less maintenance and are more forgiving of mistakes

**2. Select Proper Filtration**
- Essential for maintaining water quality and removing waste
- Choose a filter rated for your tank size or slightly larger
- Types: Hang-on-back (HOB), canister, internal, or sponge filters
- Run filter 24/7 to maintain beneficial bacteria

**3. Add Substrate and Decorations**
- Rinse substrate thoroughly before adding
- Add decorations, rocks, and plants to create hiding places
- Ensure decorations are aquarium-safe (no metals or toxic materials)
- Leave open swimming space for fish

**4. Cycle Your Tank (CRUCIAL!)**
- This is the most important step - don't skip it!
- Beneficial bacteria need 4-6 weeks to establish
- Add ammonia source (fish food or pure ammonia) to feed bacteria
- Test water regularly: ammonia → nitrites → nitrates
- Tank is cycled when ammonia and nitrites are 0 ppm

**5. Test Water Parameters**
- Monitor pH (6.5-7.5 for most freshwater)
- Test for ammonia, nitrites, and nitrates weekly
- Keep ammonia and nitrites at 0 ppm
- Nitrates should be below 20-40 ppm

**6. Add Fish Gradually**
- Start with 2-3 hardy fish (like danios or tetras)
- Wait 2 weeks between adding new fish
- Don't overcrowd - follow the "1 inch of fish per gallon" rule (with adjustments)
- Quarantine new fish if possible

**7. Acclimate Your Fish**
- Float the bag in the tank for 15-20 minutes
- Gradually add tank water to the bag over 30 minutes
- Release fish gently into the tank

**Reference:** https://thefilipinodoctor.com/article/setting-up-your-first-aquarium

Would you like to know more about any specific step? 🐠`,
      link: 'https://thefilipinodoctor.com/article/setting-up-your-first-aquarium'
    },
    'dos and donts': {
      keywords: ['do', 'don\'t', 'dont', 'should', 'shouldn\'t', 'best practices', 'mistakes', 'avoid'],
      response: `Here are essential Do's and Don'ts for aquarium care:

**✅ DO's:**

✅ **Do regular water changes** - 10-25% weekly to remove waste and replenish minerals
✅ **Do test water parameters regularly** - Weekly testing prevents problems before they start
✅ **Do quarantine new fish** - Isolate new fish for 2-4 weeks before adding to main tank
✅ **Do research fish compatibility** - Check size, temperament, and water requirements
✅ **Do maintain proper filtration** - Clean filter media monthly in tank water (never tap water)
✅ **Do feed appropriate amounts** - Only what fish can eat in 2-3 minutes, 1-2 times daily
✅ **Do observe your fish daily** - Watch for signs of stress, disease, or aggression
✅ **Do use dechlorinator** - Always treat tap water before adding to tank
✅ **Do keep a maintenance schedule** - Consistency is key to success

**❌ DON'Ts:**

❌ **Don't overfeed** - Excess food pollutes water and causes health problems
❌ **Don't add too many fish at once** - Overwhelms the biological filter
❌ **Don't use soap or chemicals** - Never clean tank or decorations with soap
❌ **Don't ignore water quality issues** - Address problems immediately
❌ **Don't mix incompatible species** - Research before adding new fish
❌ **Don't skip regular maintenance** - Neglect leads to problems
❌ **Don't change all water at once** - Large water changes shock fish
❌ **Don't add fish to uncycled tank** - Wait for nitrogen cycle to complete
❌ **Don't use medications unnecessarily** - Only treat when necessary and properly diagnose first

**Reference:** https://www.aqueon.com/articles/dos-donts

Need help with a specific situation? Just ask! 🌊`,
      link: 'https://www.aqueon.com/articles/dos-donts'
    },
    'problems': {
      keywords: ['problem', 'issue', 'sick', 'disease', 'dying', 'trouble', 'wrong', 'error', 'common'],
      response: `Here are common aquarium problems and how to avoid them:

**🔧 Common Problems & Solutions:**

**1. Cloudy Water**
- **Cause:** Bacterial bloom, overfeeding, or new tank syndrome
- **Solution:** Reduce feeding, increase filtration, wait for cycle to complete
- **Prevention:** Don't overfeed, maintain proper filtration

**2. Algae Growth**
- **Cause:** Too much light (over 10 hours/day) or excess nutrients
- **Solution:** Reduce lighting to 8-10 hours, reduce feeding, add algae-eating fish
- **Prevention:** Control lighting schedule, don't overfeed

**3. Fish Stress**
- **Cause:** Poor water quality, overcrowding, incompatible tankmates
- **Solution:** Test and fix water parameters, reduce stock, separate aggressive fish
- **Prevention:** Maintain water quality, research compatibility

**4. Ammonia/Nitrite Spikes**
- **Cause:** Overfeeding, overstocking, or insufficient filtration
- **Solution:** Immediate water change (25-50%), reduce feeding, check filter
- **Prevention:** Don't overfeed, don't overstock, maintain filter

**5. pH Fluctuations**
- **Cause:** Unstable water chemistry, source water changes
- **Solution:** Use pH buffers, test source water, avoid sudden changes
- **Prevention:** Test regularly, use stable water source

**6. Ich/White Spot Disease**
- **Cause:** Stress, poor water quality, new fish introduction
- **Solution:** Quarantine affected fish, treat with medication, improve water quality
- **Prevention:** Quarantine new fish, maintain water quality

**7. Fin Rot**
- **Cause:** Bacterial infection from poor water conditions
- **Solution:** Improve water quality, may need antibacterial treatment
- **Prevention:** Maintain excellent water quality

**8. Fish Not Eating**
- **Cause:** Stress, wrong food, water quality issues
- **Solution:** Check water parameters, try different foods, reduce stress
- **Prevention:** Maintain stable environment, provide varied diet

**Reference:** https://www.aqueon.com/articles/15-common-fish-tank-problems-and-how-to-avoid-them

What specific problem are you experiencing? 🔍`,
      link: 'https://www.aqueon.com/articles/15-common-fish-tank-problems-and-how-to-avoid-them'
    },
    'water quality': {
      keywords: ['water', 'quality', 'ph', 'ammonia', 'nitrite', 'nitrate', 'testing', 'parameters', 'levels'],
      response: `Water quality is the foundation of a healthy aquarium! Here's a comprehensive guide:

**💧 Water Quality Parameters:**

**pH Levels:**
- Freshwater: 6.5-7.5 (most fish), some prefer 7.0-8.0
- Saltwater: 8.0-8.4
- Test weekly, stability is more important than "perfect" pH
- Use buffers if needed, but avoid sudden changes

**Ammonia (NH3):**
- **Ideal:** 0 ppm (toxic at any level)
- **Dangerous:** Above 0.25 ppm
- **Cause:** Fish waste, uneaten food, decaying matter
- **Solution:** Water changes, reduce feeding, check filter

**Nitrite (NO2):**
- **Ideal:** 0 ppm (toxic)
- **Dangerous:** Above 0.5 ppm
- **Cause:** Incomplete nitrogen cycle
- **Solution:** Water changes, ensure tank is fully cycled

**Nitrate (NO3):**
- **Ideal:** Below 20 ppm (freshwater), below 10 ppm (saltwater)
- **Acceptable:** 20-40 ppm (freshwater)
- **Dangerous:** Above 40 ppm
- **Solution:** Regular water changes (10-25% weekly)

**Temperature:**
- Tropical freshwater: 72-78°F (22-26°C)
- Coldwater: 65-72°F (18-22°C)
- Saltwater: 75-82°F (24-28°C)
- Keep stable - sudden changes stress fish

**Testing Schedule:**
- **Weekly:** pH, ammonia, nitrites, nitrates
- **Daily:** Temperature (visual check)
- **When problems occur:** Test all parameters immediately

**Troubleshooting:**
- High ammonia/nitrite = Tank not cycled or overstocked
- pH too high/low = Check source water, use buffers gradually
- Cloudy water = Bacterial bloom or overfeeding
- Fish gasping = Low oxygen or high ammonia

**Solutions:**
- Regular water changes (10-25% weekly)
- Proper filtration and maintenance
- Don't overfeed
- Test water weekly
- Quarantine new fish

**Reference:** https://www.liveaquaria.com/article/35/?aid=35

Need help interpreting your test results? Share them with me! 💧`,
      link: 'https://www.liveaquaria.com/article/35/?aid=35'
    },
    'maintenance': {
      keywords: ['maintain', 'maintenance', 'clean', 'cleaning', 'care', 'routine', 'schedule', 'weekly'],
      response: `Regular maintenance keeps your aquarium healthy! Here's a complete maintenance schedule:

**🧹 Maintenance Schedule:**

**Daily Tasks:**
- Check fish behavior and appearance (5 minutes)
- Feed 1-2 times (only what they eat in 2-3 minutes)
- Check temperature visually
- Observe for any signs of stress or disease

**Weekly Tasks:**
- Test water parameters (pH, ammonia, nitrites, nitrates)
- 10-25% water change
- Clean glass/algae with algae scraper
- Check filter flow and operation
- Vacuum substrate to remove waste
- Trim dead plant leaves if needed

**Monthly Tasks:**
- Deep clean filter media (rinse in tank water, never tap water!)
- Check all equipment (heaters, filters, air pumps)
- Clean decorations if needed
- Inspect hoses and connections
- Test all equipment functionality

**pH Maintenance:**
- Test pH weekly
- Most fish prefer stable pH over "perfect" pH
- Use buffers if needed (crushed coral, pH adjusters)
- Avoid sudden pH changes (more than 0.2 units)
- Test source water pH to understand your baseline
- Natural buffers: Driftwood (lowers pH), crushed coral (raises pH)

**Water Change Procedure:**
1. Prepare replacement water (treat with dechlorinator)
2. Match temperature to tank water
3. Siphon out 10-25% of water
4. Vacuum substrate while siphoning
5. Add replacement water slowly
6. Test water parameters after 24 hours

**Filter Maintenance:**
- Clean filter media monthly in tank water (preserves beneficial bacteria)
- Replace filter media only when falling apart
- Never clean filter and do water change on same day
- Check filter flow weekly

**Reference:** https://aquascape.ph/blog/maintaining-aquarium-ph-level/

Have questions about your maintenance routine? 🧹`,
      link: 'https://aquascape.ph/blog/maintaining-aquarium-ph-level/'
    },
    'saltwater vs freshwater': {
      keywords: ['saltwater', 'freshwater', 'marine', 'reef', 'comparison', 'difference', 'which', 'choose'],
      response: `Great question! Here's a comprehensive comparison:

**🌊 Saltwater vs Freshwater Aquariums:**

**Freshwater Aquariums:**

✅ **Easier for beginners** - More forgiving of mistakes
✅ **Lower initial cost** - Equipment and fish are less expensive
✅ **Easier maintenance** - Less precise water parameters needed
✅ **More forgiving** - Can handle slight parameter fluctuations
✅ **Wide variety** - Many colorful and interesting fish species
✅ **Smaller tanks possible** - Can start with 20+ gallons
✅ **Lower ongoing costs** - Fish food and supplies are cheaper
✅ **Faster cycling** - Nitrogen cycle establishes more easily

**Saltwater Aquariums:**

🌊 **More challenging** - Requires more knowledge and experience
🌊 **Higher initial cost** - Equipment, live rock, and fish are expensive
🌊 **Precise parameters** - Must maintain specific salinity, pH, and chemistry
🌊 **More knowledge needed** - Requires understanding of marine chemistry
🌊 **Stunning possibilities** - Can create beautiful coral reef ecosystems
🌊 **Larger tanks recommended** - Typically need 30+ gallons minimum
🌊 **Higher ongoing costs** - Salt mix, test kits, and supplies cost more
🌊 **Longer cycling** - Takes more time to establish stable environment

**Key Differences:**

**Water Chemistry:**
- Freshwater: pH 6.5-7.5, no salt needed
- Saltwater: pH 8.0-8.4, specific gravity 1.020-1.025

**Equipment:**
- Freshwater: Basic filter, heater, lighting
- Saltwater: Protein skimmer, powerheads, stronger lighting, RO/DI system

**Maintenance:**
- Freshwater: Weekly water changes, simpler testing
- Saltwater: More frequent testing, precise salinity maintenance

**Recommendation:**
- **Beginners:** Start with freshwater to learn basics
- **Experienced:** Saltwater offers amazing possibilities once you master freshwater
- **Both require:** Commitment, regular maintenance, and proper care

**Reference:** https://www.aquariumarchitecture.com/archive/saltwater-aquarium-vs-freshwater/

Which type interests you? I can provide more specific guidance! 🐟`,
      link: 'https://www.aquariumarchitecture.com/archive/saltwater-aquarium-vs-freshwater/'
    },
    'fish information': {
      keywords: ['fish', 'species', 'compatibility', 'fishbase', 'what fish', 'which fish', 'fish type'],
      response: `For comprehensive fish information, I recommend using FishBase - it's an excellent resource!

**📚 FishBase:**
https://www.fishbase.se/search.php

FishBase provides:
- Detailed species information
- Compatibility guides
- Habitat requirements
- Size and behavior data
- Scientific and common names
- Search by common name, scientific name, family, or geographic location

Need help finding information about a specific fish? Let me know! 🐠`,
      link: 'https://www.fishbase.se/search.php'
    },
    'thanks': {
      keywords: ['thanks', 'thank you', 'thank u', 'ty', 'thx', 'appreciate', 'grateful', 'thanks for that', 'thank you so much'],
      response: `You're welcome! 😊 If you have more questions about aquariums, water quality, or fish care, just ask. Happy to help anytime! 🌊`
    },
    'thanks_tagalog': {
      keywords: ['salamat', 'maraming salamat', 'salamat po', 'salamat sa iyo', 'salamat sa lahat'],
      response: `Walang anuman! 😊 Kung may tanong pa kayo tungkol sa aquarium, water quality, o pag-aalaga ng isda, magtanong lang. Nandito lang ako para tumulong! 🌊`
    },
    'goodbye': {
      keywords: ['bye', 'goodbye', 'good bye', 'see you', 'see ya', 'later', 'have a good one'],
      response: `Bye! 👋 Come back anytime you need aquarium tips or have questions. Take care of your fish! 🐠`
    },
    'goodbye_tagalog': {
      keywords: ['paalam', 'paalam po', 'babay', 'sige bye', 'ingat', 'ingat ka'],
      response: `Paalam! 👋 Bumalik lang kayo kung kailangan ninyo ng tips sa aquarium o may tanong. Alagaan ang inyong mga isda! 🐠`
    },
    'greeting_tagalog': {
      keywords: ['kumusta', 'kumusta po', 'kamusta', 'kamusta po', 'musta', 'helo', 'mga tanong'],
      response: `Kumusta! 👋 Ako si AquaBot, assistant ninyo sa aquarium at Aquarrance. Nandito ako para tumulong sa inyo.

Pwede ko kayong tulungan sa:
🐠 **Pag-setup ng aquarium** | 💧 **Water quality** | 🧹 **Maintenance** | 🌊 **Freshwater/Saltwater**
📚 FishBase: https://www.fishbase.se/search.php

Ano po ang gusto ninyong malaman? Magtanong lang kayo! 🌊`
    },
    'greeting': {
      keywords: ['hi', 'hello', 'hey', 'greetings', 'good morning', 'good afternoon', 'good evening'],
      response: `Hello! 👋 I'm AquaBot, your aquarium care assistant! I'm here to help you with all your aquarium needs.

I can assist you with:

🐠 **Setting up fishtanks**
   https://thefilipinodoctor.com/article/setting-up-your-first-aquarium

✅ **Do's and Don'ts**
   https://www.aqueon.com/articles/dos-donts

🔧 **Common problems and how to avoid them**
   https://www.aqueon.com/articles/15-common-fish-tank-problems-and-how-to-avoid-them

💧 **Water Quality Troubleshooting**
   https://www.liveaquaria.com/article/35/?aid=35

🧹 **Maintaining fishtank**
   https://aquascape.ph/blog/maintaining-aquarium-ph-level/

🌊 **Saltwater and Freshwater Comparison**
   https://www.aquariumarchitecture.com/archive/saltwater-aquarium-vs-freshwater/

📚 **FishBase**
   https://www.fishbase.se/search.php

What would you like to know about? Just ask me a question! 🌊`
    },
    'default': {
      response: `I'm here to help with aquarium care! I can assist with:

🐠 **Setting up fishtanks**
   https://thefilipinodoctor.com/article/setting-up-your-first-aquarium

✅ **Do's and Don'ts**
   https://www.aqueon.com/articles/dos-donts

🔧 **Common problems and how to avoid them**
   https://www.aqueon.com/articles/15-common-fish-tank-problems-and-how-to-avoid-them

💧 **Water Quality Troubleshooting**
   https://www.liveaquaria.com/article/35/?aid=35

🧹 **Maintaining fishtank**
   https://aquascape.ph/blog/maintaining-aquarium-ph-level/

🌊 **Saltwater and Freshwater Comparison**
   https://www.aquariumarchitecture.com/archive/saltwater-aquarium-vs-freshwater/

📚 **FishBase**
   https://www.fishbase.se/search.php

Just ask me a question about any of these topics! 🌊`
    }
  };

  // Function to find matching knowledge base entry
  const findResponse = (userMessage) => {
    const lowerMessage = userMessage.toLowerCase().trim();
    
    // Handle greetings (English and Tagalog) - check Tagalog first so "kumusta" gets Tagalog response
    const greetingsTagalog = ['kumusta', 'kamusta', 'musta'];
    if (greetingsTagalog.some(g => lowerMessage === g || lowerMessage.startsWith(g + ' ') || lowerMessage.startsWith(g + '!'))) {
      return chatbotKnowledge['greeting_tagalog'];
    }
    const greetings = ['hi', 'hello', 'hey', 'greetings', 'good morning', 'good afternoon', 'good evening'];
    if (greetings.some(greeting => lowerMessage === greeting || lowerMessage.startsWith(greeting + ' '))) {
      return chatbotKnowledge['greeting'];
    }
    
    // Handle very short or general aquarium queries
    if (lowerMessage.length <= 3 || lowerMessage === 'aquarium' || lowerMessage === 'aquariums') {
      return chatbotKnowledge['default'];
    }
    
    // Check for specific topic matches
    for (const [key, data] of Object.entries(chatbotKnowledge)) {
      if (key === 'default' || key === 'greeting' || key === 'greeting_tagalog') continue;
      for (const keyword of data.keywords) {
        if (lowerMessage.includes(keyword)) {
          return data;
        }
      }
    }
    
    // For general aquarium-related queries that don't match specific topics, use default
    const aquariumTerms = ['aquarium', 'aquariums', 'tank', 'fish', 'aquatic'];
    if (aquariumTerms.some(term => lowerMessage.includes(term))) {
      return chatbotKnowledge['default'];
    }
    
    return null; // Return null if no match found (will use Ollama)
  };

  // Handle option button clicks
  const handleOptionClick = (option) => {
    // Add user message showing what they clicked
    const optionLabels = {
      'setup': 'Setting up fishtanks',
      'dos and donts': "Do's and Don'ts",
      'problems': 'Common problems',
      'water quality': 'Water Quality',
      'maintenance': 'Maintenance'
    };
    
    const newUserMessage = {
      type: 'user',
      content: optionLabels[option] || option,
      timestamp: new Date()
    };
    updateChatbotMessages(prev => [...prev, newUserMessage]);
    persistChatbotMessage(user, newUserMessage);

    // Find and send the response
    const knowledgeResponse = findResponse(option);

    if (knowledgeResponse) {
      const botMessage = {
        type: 'bot',
        content: knowledgeResponse.response,
        link: knowledgeResponse.link || null,
        timestamp: new Date()
      };
      updateChatbotMessages(prev => [...prev, botMessage]);
      persistChatbotMessage(user, botMessage);

      setTimeout(() => {
        if (chatbotMessagesEndRef.current) {
          chatbotMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      // If not found, use Ollama
      const loadingMessage = {
        type: 'bot',
        content: 'Thinking...',
        timestamp: new Date(),
        loading: true
      };
      updateChatbotMessages(prev => [...prev, loadingMessage]);
      
      fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: option,
          conversationHistory: chatbotMessages
            .filter(msg => !msg.loading)
            .map(msg => ({
              role: msg.type === 'user' ? 'user' : 'assistant',
              content: msg.content
            }))
        })
      })
      .then(res => res.json())
      .then(data => {
        updateChatbotMessages(prev => prev.filter(msg => !msg.loading));
        if (data.ok && data.response) {
          const botMsg = { type: 'bot', content: data.response, timestamp: new Date() };
          updateChatbotMessages(prev => [...prev, botMsg]);
          persistChatbotMessage(user, botMsg);
        }
      })
      .catch(err => {
        console.error('Chatbot error:', err);
        updateChatbotMessages(prev => prev.filter(msg => !msg.loading));
        const errMsg = { type: 'bot', content: 'I apologize, but I\'m unable to connect to the AI service.', timestamp: new Date() };
        updateChatbotMessages(prev => [...prev, errMsg]);
        persistChatbotMessage(user, errMsg);
      });
    }
  };

  // Handle chatbot message sending
  const handleChatbotSend = async () => {
    if (!chatbotInput.trim()) return;

    const userMessage = chatbotInput.trim();
    
    // Add user message
    const newUserMessage = {
      type: 'user',
      content: userMessage,
      timestamp: new Date()
    };
    
    updateChatbotMessages(prev => [...prev, newUserMessage]);
    persistChatbotMessage(user, newUserMessage);
    const currentInput = chatbotInput;
    setChatbotInput('');

    // First, check knowledge base for instant response
    const knowledgeResponse = findResponse(currentInput);

    if (knowledgeResponse) {
      // Use knowledge base for instant response
      const botMessage = {
        type: 'bot',
        content: knowledgeResponse.response,
        link: knowledgeResponse.link || null,
        timestamp: new Date()
      };
      updateChatbotMessages(prev => [...prev, botMessage]);
      persistChatbotMessage(user, botMessage);

      // Scroll to bottom
      setTimeout(() => {
        if (chatbotMessagesEndRef.current) {
          chatbotMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
      return;
    }

    // Out of knowledge base: let Llama (Ollama) respond
    const loadingMessage = {
      type: 'bot',
      content: 'Thinking...',
      timestamp: new Date(),
      loading: true
    };
    updateChatbotMessages(prev => [...prev, loadingMessage]);

    try {
      // Prepare conversation history for context
      const conversationHistory = chatbotMessages
        .filter(msg => !msg.loading)
        .map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        }));

      // Call Ollama API – allow enough time for Llama to respond (e.g. first load is slow)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout for Llama

      const startTime = Date.now();
      console.log('Sending chatbot request...');
      
      let response;
      try {
        response = await fetch('/api/chatbot', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: currentInput,
            conversationHistory: conversationHistory
          }),
          signal: controller.signal
        });
        console.log('Response received:', response.status, response.statusText);
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        console.error('Fetch error:', fetchErr);
        updateChatbotMessages(prev => prev.filter(msg => !msg.loading));
        
        const errorMsg = fetchErr.name === 'AbortError'
          ? "The AI is taking too long to respond (it may be loading). Try again in a moment, or ask about aquariums, water quality, or fish care for an instant answer."
          : `Network error: ${fetchErr.message}. Make sure your app server is running.`;
        
        const botMessage = {
          type: 'bot',
          content: errorMsg,
          link: null,
          timestamp: new Date()
        };
        updateChatbotMessages(prev => [...prev, botMessage]);
        persistChatbotMessage(user, botMessage);
        return;
      }

      clearTimeout(timeoutId);

      // Parse response body (same for 200 or 500)
      let data;
      try {
        const text = await response.text();
        console.log('Response body:', text.substring(0, 200));
        data = JSON.parse(text);
      } catch (parseErr) {
        console.error('Parse error:', parseErr);
        data = { ok: false, message: `Server returned status ${response.status}. Could not parse response.` };
      }

      const responseTime = Date.now() - startTime;
      console.log(`Chatbot response time: ${responseTime}ms`, data);

      // Remove loading message
      updateChatbotMessages(prev => prev.filter(msg => !msg.loading));

      if (response.ok && data.ok && data.response) {
        const botMessage = {
          type: 'bot',
          content: data.response,
          link: null,
          timestamp: new Date()
        };
        updateChatbotMessages(prev => [...prev, botMessage]);
        persistChatbotMessage(user, botMessage);
      } else {
        const errorContent = data.message || data.error || `Server error (${response.status}). Check console for details.`;
        console.error('Server error:', data);
        const botMessage = {
          type: 'bot',
          content: errorContent,
          link: null,
          timestamp: new Date()
        };
        updateChatbotMessages(prev => [...prev, botMessage]);
        persistChatbotMessage(user, botMessage);
      }
    } catch (error) {
      console.error('Chatbot error (catch):', error);
      console.error('Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      });

      // Remove loading message
      updateChatbotMessages(prev => prev.filter(msg => !msg.loading));

      const content = error.name === 'AbortError'
        ? "The AI is taking too long to respond (it may be loading). Try again in a moment, or ask about aquariums, water quality, or fish care for an instant answer."
        : `Error: ${error.message}. Check browser console (F12) for details.`;
      const botMessage = {
        type: 'bot',
        content,
        link: null,
        timestamp: new Date()
      };
      updateChatbotMessages(prev => [...prev, botMessage]);
      persistChatbotMessage(user, botMessage);
    }

    // Scroll to bottom after message is added
    setTimeout(() => {
      if (chatbotMessagesEndRef.current) {
        chatbotMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  // Handle starting a new chat
  const handleNewChat = async () => {
    if (!user) return;

    try {
      // Create a new session
      const res = await fetch('/api/chatbot/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          role: user.role
        })
      });
      const data = await res.json();
      if (data.ok && data.sessionId) {
        setCurrentSessionId(data.sessionId);
      }
    } catch (err) {
      console.error('Error creating new session:', err);
    }

    updateChatbotMessages([]);
    setChatbotInput('');
    // Optionally show a welcome message
    const welcomeMessage = {
      type: 'bot',
      content: 'What would you like to know about aquarium care?',
      timestamp: new Date(),
      showOptions: true
    };
    updateChatbotMessages([welcomeMessage]);
  };

  // Load messages from a specific session
  const loadChatSession = async (sessionId) => {
    if (!user || !sessionId) {
      console.warn('Cannot load session: missing user or sessionId', { user, sessionId });
      return;
    }
    
    try {
      console.log('Loading chat session:', sessionId);
      
      // Clear messages while loading
      setChatbotMessages([]);
      
      const res = await fetch(`/api/chatbot/sessions/${sessionId}/messages?userId=${encodeURIComponent(user.id)}&role=${encodeURIComponent(user.role)}`);
      const data = await res.json();
      
      console.log('Session load response:', data);
      
      if (data.ok && Array.isArray(data.messages)) {
        console.log('Messages loaded:', data.messages.length, 'messages');
        const messages = data.messages.map(msg => ({
          type: msg.type,
          content: msg.content,
          link: msg.link || null,
          timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date()
        }));
        setChatbotMessages(messages);
      } else {
        console.warn('Invalid response from session load:', data);
        setChatbotMessages([]);
      }
    } catch (err) {
      console.error('Error loading chat session:', err);
      setChatbotMessages([]);
    }
  };

  // Handle selecting a chat session from history
  const handleSelectSession = (sessionId) => {
    console.log('Selected session:', sessionId);
    setCurrentSessionId(sessionId);
    loadChatSession(sessionId);
    setChatbotOpen(true); // Open the chatbot panel to display the conversation
    setChatHistoryOpen(false); // Close the history modal
  };

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (chatbotMessagesEndRef.current) {
      chatbotMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatbotMessages]);

  // Scroll to latest message when opening chatbot
  useEffect(() => {
    if (chatbotOpen && chatbotMessagesEndRef.current) {
      setTimeout(() => {
        chatbotMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [chatbotOpen]);

  // Initialize session when chatbot opens for the first time
  useEffect(() => {
    if (chatbotOpen && !currentSessionId && user) {
      handleNewChat();
    }
  }, [chatbotOpen, user]);

  // Function to format chatbot message content
  const formatMessage = (text) => {
    if (!text) return '';
    
    // Split by double newlines to create paragraphs
    const paragraphs = text.split(/\n\n+/);
    
    return paragraphs.map((para, pIdx) => {
      const trimmed = para.trim();
      
      // Check if it's a section header (starts with **)
      if (/^\*\*[^*]+\*\*:/.test(trimmed)) {
        const match = trimmed.match(/^\*\*([^*]+)\*\*:(.*)/s);
        if (match) {
          const sectionTitle = match[1];
          const sectionContent = match[2].trim();
          const lines = sectionContent.split('\n').filter(l => l.trim());
          
          return (
            <div key={pIdx} style={{ marginBottom: '16px' }}>
              <strong style={{ fontSize: '15px', display: 'block', marginBottom: '10px', color: '#0a57b8' }}>
                {sectionTitle}
              </strong>
              {lines.map((line, idx) => {
                const lineTrimmed = line.trim();
                // Handle lines with checkmarks or X marks
                if (/^(✅|❌)/.test(lineTrimmed)) {
                  return (
                    <div key={idx} style={{ marginBottom: '6px', paddingLeft: '4px' }}>
                      {formatInlineText(lineTrimmed)}
                    </div>
                  );
                }
                return (
                  <div key={idx} style={{ marginBottom: '6px' }}>
                    {formatInlineText(lineTrimmed)}
                  </div>
                );
              })}
            </div>
          );
        }
      }
      
      // Check if it's a list item (starts with number or bullet)
      if (/^[\d]+\.\s/.test(trimmed) || /^[-*]\s/.test(trimmed) || /^(✅|❌)/.test(trimmed)) {
        const lines = para.split('\n').filter(l => l.trim());
        const listItems = lines.map((line, idx) => {
          const lineTrimmed = line.trim();
          // Handle numbered lists
          if (/^[\d]+\.\s/.test(lineTrimmed)) {
            const content = lineTrimmed.replace(/^[\d]+\.\s/, '');
            return (
              <div key={idx} style={{ marginBottom: '6px', paddingLeft: '20px', position: 'relative' }}>
                <span style={{ position: 'absolute', left: '0', fontWeight: '600' }}>
                  {lineTrimmed.match(/^[\d]+/)[0]}.
                </span>
                <span>{formatInlineText(content)}</span>
              </div>
            );
          }
          // Handle lines with checkmarks or X marks (DO's and DON'Ts)
          if (/^(✅|❌)/.test(lineTrimmed)) {
            return (
              <div key={idx} style={{ marginBottom: '6px' }}>
                {formatInlineText(lineTrimmed)}
              </div>
            );
          }
          // Handle bullet points
          if (/^[-*]\s/.test(lineTrimmed)) {
            const content = lineTrimmed.replace(/^[-*]\s/, '');
            return (
              <div key={idx} style={{ marginBottom: '6px', paddingLeft: '20px', position: 'relative' }}>
                <span style={{ position: 'absolute', left: '0' }}>•</span>
                <span>{formatInlineText(content)}</span>
              </div>
            );
          }
          return (
            <div key={idx} style={{ marginBottom: '6px' }}>
              {formatInlineText(lineTrimmed)}
            </div>
          );
        });
        return <div key={pIdx} style={{ marginBottom: '12px' }}>{listItems}</div>;
      }
      
      // Regular paragraph
      return (
        <div key={pIdx} style={{ marginBottom: '12px' }}>
          {formatInlineText(trimmed)}
        </div>
      );
    });
  };

  // Function to format inline text (bold, emojis, URLs)
  const formatInlineText = (text) => {
    if (!text) return '';
    
    const parts = [];
    let currentIndex = 0;
    
    // Match **bold**, URLs, and emojis (including checkmarks and X marks)
    const patterns = [
      { regex: /\*\*([^*]+)\*\*/g, type: 'bold' },
      { regex: /(https?:\/\/[^\s]+)/g, type: 'url' },
      { regex: /(✅|❌|🐠|🌊|💧|🧹|🔧|📚|🌿|🔍|👋|🐟|⚠️|🔴)/g, type: 'emoji' }
    ];
    
    const matches = [];
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.regex.exec(text)) !== null) {
        matches.push({
          index: match.index,
          length: match[0].length,
          type: pattern.type,
          content: pattern.type === 'bold' ? match[1] : match[0],
          fullMatch: match[0]
        });
      }
    });
    
    // Sort matches by index
    matches.sort((a, b) => a.index - b.index);
    
    // Build parts array
    matches.forEach(match => {
      // Add text before match
      if (match.index > currentIndex) {
        parts.push(text.substring(currentIndex, match.index));
      }
      
      // Add formatted match
      if (match.type === 'bold') {
        parts.push(<strong key={`bold-${match.index}`}>{match.content}</strong>);
      } else if (match.type === 'url') {
        parts.push(
          <a 
            key={`url-${match.index}`}
            href={match.content}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#0a57b8', textDecoration: 'underline' }}
          >
            {match.content}
          </a>
        );
      } else {
        parts.push(<span key={`emoji-${match.index}`}>{match.content}</span>);
      }
      
      currentIndex = match.index + match.length;
    });
    
    // Add remaining text
    if (currentIndex < text.length) {
      parts.push(text.substring(currentIndex));
    }
    
    return parts.length > 0 ? parts : text;
  };

  // add/remove body class so login page can use full-screen background styles
  useEffect(() => {
    if (route === 'login' || route === 'landing' || route === 'signup') document.body.classList.add('login-mode');
    else document.body.classList.remove('login-mode');
  }, [route]);

  // Simulate alerts based on sensor data - respect notification preferences
  useEffect(() => {
    const interval = setInterval(() => {
      const ammonia = Math.random() * 0.15;
      const pH = Math.random() * 1.4 + 6.5;
      const newAlerts = [];

      // Only generate alerts if sensor alerts are enabled
      if (notifications.sensorAlerts) {
        if (ammonia > 0.1) {
          newAlerts.push({ message: 'Ammonia levels are elevated! Consider a water change.', type: 'sensor' });
        }
        if (pH > 7.5 || pH < 6.5) {
          newAlerts.push({ message: 'pH is out of acceptable range. Check buffers.', type: 'sensor' });
        }
      }

      setAlerts(newAlerts);
    }, 10000);

    return () => clearInterval(interval);
  }, [notifications.sensorAlerts]);

  return (
    <div className="app-root">
      {/* Animated background elements */}
      {route !== 'login' && route !== 'landing' && route !== 'signup' && (
      <div className="animated-background">
        {/* Fish - 10 total with varied species */}
        <div className="animated-fish fish-1">🐠</div>
        <div className="animated-fish fish-2">🐟</div>
        <div className="animated-fish fish-3">🐠</div>
        <div className="animated-fish fish-4">🐟</div>
        <div className="animated-fish fish-5">🐠</div>
        <div className="animated-fish fish-6">🐟</div>
        <div className="animated-fish fish-7">🐠</div>
        <div className="animated-fish fish-8">🐟</div>
        <div className="animated-fish fish-9">🐠</div>
        <div className="animated-fish fish-10">🐟</div>
        
        {/* Starfish - 4 */}
        <div className="starfish starfish-1">⭐</div>
        <div className="starfish starfish-2">⭐</div>
        <div className="starfish starfish-3">⭐</div>
        <div className="starfish starfish-4">⭐</div>
        
        {/* Seaweed/Shells - 2 */}
        <div className="seaweed seaweed-1">🐚</div>
        <div className="seaweed seaweed-2">🐚</div>
        
        {/* Ocean grass - 3 */}
        <div className="seagrass seagrass-1">🌿</div>
        <div className="seagrass seagrass-2">🌿</div>
        <div className="seagrass seagrass-3">🌿</div>
        
        {/* Wave elements - 3 */}
        <div className="wave-element wave-1">〰️</div>
        <div className="wave-element wave-2">〰️</div>
        <div className="wave-element wave-3">〰️</div>
        
        {/* Bubbles - 30 total for continuous activity */}
        <div className="bubble bubble-small bubble-1"></div>
        <div className="bubble bubble-medium bubble-2"></div>
        <div className="bubble bubble-small bubble-3"></div>
        <div className="bubble bubble-large bubble-4"></div>
        <div className="bubble bubble-medium bubble-5"></div>
        <div className="bubble bubble-small bubble-6"></div>
        <div className="bubble bubble-medium bubble-7"></div>
        <div className="bubble bubble-small bubble-8"></div>
        <div className="bubble bubble-large bubble-9"></div>
        <div className="bubble bubble-small bubble-10"></div>
        <div className="bubble bubble-medium bubble-11"></div>
        <div className="bubble bubble-small bubble-12"></div>
        <div className="bubble bubble-large bubble-13"></div>
        <div className="bubble bubble-medium bubble-14"></div>
        <div className="bubble bubble-small bubble-15"></div>
        <div className="bubble bubble-medium bubble-16"></div>
        <div className="bubble bubble-small bubble-17"></div>
        <div className="bubble bubble-large bubble-18"></div>
        <div className="bubble bubble-medium bubble-19"></div>
        <div className="bubble bubble-small bubble-20"></div>
        <div className="bubble bubble-medium bubble-21"></div>
        <div className="bubble bubble-small bubble-22"></div>
        <div className="bubble bubble-large bubble-23"></div>
        <div className="bubble bubble-medium bubble-24"></div>
        <div className="bubble bubble-small bubble-25"></div>
        <div className="bubble bubble-large bubble-26"></div>
        <div className="bubble bubble-medium bubble-27"></div>
        <div className="bubble bubble-small bubble-28"></div>
        <div className="bubble bubble-large bubble-29"></div>
        <div className="bubble bubble-medium bubble-30"></div>
      </div>
      )}

      {route !== 'login' && route !== 'landing' && route !== 'signup' && <Header user={user} onLogout={handleLogout} onNavigate={setRoute} currentRoute={route} />}
      <div className="main-layout">
        {route !== 'login' && route !== 'landing' && route !== 'signup' && <SideNav onNavigate={setRoute} currentRoute={route} userRole={user?.role} />}
        <div className={"page-area" + (route === 'login' || route === 'landing' || route === 'signup' ? ' login-area' : '')}>
          {/* Animated overlay background for content area */}
          {route !== 'login' && route !== 'landing' && route !== 'signup' && (
            <div className="animated-overlay">
              {/* Fish - 20 total with varied species */}
              <div className="animated-fish fish-1">🐠</div>
              <div className="animated-fish fish-2">🐟</div>
              <div className="animated-fish fish-3">🐠</div>
              <div className="animated-fish fish-4">🐟</div>
              <div className="animated-fish fish-5">🐠</div>
              <div className="animated-fish fish-6">🐟</div>
              <div className="animated-fish fish-7">🐠</div>
              <div className="animated-fish fish-8">🐟</div>
              <div className="animated-fish fish-9">🐠</div>
              <div className="animated-fish fish-10">🐟</div>
              <div className="animated-fish fish-1" style={{top: '45%', left: '15%'}}>🐠</div>
              <div className="animated-fish fish-2" style={{top: '20%', right: '25%'}}>🐟</div>
              <div className="animated-fish fish-3" style={{top: '55%', left: '40%'}}>🐠</div>
              <div className="animated-fish fish-4" style={{top: '30%', right: '15%'}}>🐟</div>
              <div className="animated-fish fish-5" style={{top: '70%', left: '5%'}}>🐠</div>
              <div className="animated-fish fish-6" style={{top: '65%', right: '50%'}}>🐟</div>
              <div className="animated-fish fish-7" style={{top: '35%', left: '70%'}}>🐠</div>
              <div className="animated-fish fish-8" style={{top: '80%', right: '30%'}}>🐟</div>
              <div className="animated-fish fish-9" style={{top: '10%', left: '50%'}}>🐠</div>
              <div className="animated-fish fish-10" style={{top: '50%', right: '60%'}}>🐟</div>
              
              {/* Starfish */}
              <div className="starfish starfish-1">⭐</div>
              <div className="starfish starfish-2">⭐</div>
              <div className="starfish starfish-3">⭐</div>
              <div className="starfish starfish-4">⭐</div>
              
              {/* Seaweed/Shells */}
              <div className="seaweed seaweed-1">🐚</div>
              <div className="seaweed seaweed-2">🐚</div>
              
              {/* Ocean grass */}
              <div className="seagrass seagrass-1">🌿</div>
              <div className="seagrass seagrass-2">🌿</div>
              <div className="seagrass seagrass-3">🌿</div>
              
              {/* Wave elements */}
              <div className="wave-element wave-1">〰️</div>
              <div className="wave-element wave-2">〰️</div>
              <div className="wave-element wave-3">〰️</div>
              
              {/* Bubbles - 30 total for continuous activity */}
              <div className="bubble bubble-small bubble-1"></div>
              <div className="bubble bubble-medium bubble-2"></div>
              <div className="bubble bubble-small bubble-3"></div>
              <div className="bubble bubble-large bubble-4"></div>
              <div className="bubble bubble-medium bubble-5"></div>
              <div className="bubble bubble-small bubble-6"></div>
              <div className="bubble bubble-medium bubble-7"></div>
              <div className="bubble bubble-small bubble-8"></div>
              <div className="bubble bubble-large bubble-9"></div>
              <div className="bubble bubble-small bubble-10"></div>
              <div className="bubble bubble-medium bubble-11"></div>
              <div className="bubble bubble-small bubble-12"></div>
              <div className="bubble bubble-large bubble-13"></div>
              <div className="bubble bubble-medium bubble-14"></div>
              <div className="bubble bubble-small bubble-15"></div>
              {/* Extra bubbles for more activity */}
              <div className="bubble bubble-medium" style={{left: '20%', bottom: '25%', animation: 'bubble-float 11s infinite ease-in-out 0.7s'}}></div>
              <div className="bubble bubble-small" style={{left: '35%', bottom: '10%', animation: 'bubble-float-left 10s infinite ease-in-out 1.1s'}}></div>
              <div className="bubble bubble-large" style={{right: '30%', bottom: '15%', animation: 'bubble-float-slow 14s infinite ease-in-out 0.9s'}}></div>
              <div className="bubble bubble-small" style={{left: '65%', bottom: '20%', animation: 'bubble-float 9s infinite ease-in-out 0.4s'}}></div>
              <div className="bubble bubble-medium" style={{right: '55%', bottom: '10%', animation: 'bubble-float-left 12s infinite ease-in-out 1.8s'}}></div>
              <div className="bubble bubble-small" style={{left: '80%', bottom: '25%', animation: 'bubble-float 13s infinite ease-in-out 2.1s'}}></div>
              <div className="bubble bubble-large" style={{left: '10%', bottom: '18%', animation: 'bubble-float-slow 15s infinite ease-in-out 1.4s'}}></div>
              <div className="bubble bubble-small" style={{right: '15%', bottom: '30%', animation: 'bubble-float 10.5s infinite ease-in-out 0.6s'}}></div>
              <div className="bubble bubble-medium" style={{left: '50%', bottom: '22%', animation: 'bubble-float-left 11s infinite ease-in-out 2.3s'}}></div>
              <div className="bubble bubble-small" style={{right: '40%', bottom: '8%', animation: 'bubble-float 9.5s infinite ease-in-out 0.3s'}}></div>
              <div className="bubble bubble-large" style={{left: '25%', bottom: '30%', animation: 'bubble-float-slow 16s infinite ease-in-out 1.9s'}}></div>
              <div className="bubble bubble-small" style={{right: '70%', bottom: '18%', animation: 'bubble-float 11.5s infinite ease-in-out 2.6s'}}></div>
              <div className="bubble bubble-medium" style={{left: '70%', bottom: '12%', animation: 'bubble-float-left 10.5s infinite ease-in-out 1.2s'}}></div>
              <div className="bubble bubble-small" style={{right: '5%', bottom: '25%', animation: 'bubble-float 12s infinite ease-in-out 0.8s'}}></div>
              <div className="bubble bubble-large" style={{left: '40%', bottom: '5%', animation: 'bubble-float-slow 13s infinite ease-in-out 2.2s'}}></div>
              <div className="bubble bubble-small" style={{right: '75%', bottom: '28%', animation: 'bubble-float 10.8s infinite ease-in-out 1.5s'}}></div>
            </div>
          )}

          {route === 'landing' && <LandingPage onNavigate={setRoute} key="landing" />}
          {route === 'login' && <LoginPage onLogin={setUser} onNavigate={setRoute} key="login" />}
          {route === 'signup' && <SignupPage onNavigate={setRoute} key="signup" />}
          {route === 'dashboard' && <Dashboard user={user} onAquariumChange={setCurrentAquarium} alerts={alerts} notifications={notifications} key="dashboard" />}
          {route === 'aquariums' && <Aquariums user={user} key="aquariums" />}
          {route === 'analytics' && <Analytics user={user} key="analytics" />}
          {route === 'employee' && user?.role === 'employee' && <Employee user={user} key="employee" />}
          {route === 'employee' && user?.role !== 'employee' && (
            <div style={{ padding: '40px', textAlign: 'center' }}>
              <h2 style={{ color: '#e74c3c', fontSize: '24px', marginBottom: '12px' }}>Access Denied</h2>
              <p style={{ color: '#666', fontSize: '16px' }}>This page is only accessible to employees.</p>
              <button onClick={() => setRoute('dashboard')} style={{ background: '#0a57b8', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', marginTop: '16px' }}>
                Back to Dashboard
              </button>
            </div>
          )}
          {route === 'settings' && <Settings user={user} onUserUpdate={setUser} onLogout={handleLogout} />}
          {route === 'preferences' && <Preferences user={user} notifications={notifications} setNotifications={setNotifications} />}
          {route === 'maintenance' && <Maintenance user={user} />}
          {route === 'history' && <History user={user} userRole={user?.role} />}
          {route === 'user-management' && user?.role === 'superadmin' && <UserManagement user={user} />}
        </div>
      </div>
      
      {/* Chatbot Button */}
      {route !== 'login' && route !== 'landing' && route !== 'signup' && (
        <>
          <div className="chatbot-fab-wrapper">
            {showLoginGreetingBubble && user && (
              <div className="chatbot-login-greeting-bubble">
                Hi {user?.username || user?.name || 'there'} Welcome Back!
              </div>
            )}
          <button className="chatbot-button" title="Chatbot" onClick={() => { setChatbotOpen(!chatbotOpen); setShowLoginGreetingBubble(false); }}>
            <svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Starfish body - 5 arms */}
              <path d="M25 8L27.5 18L37.5 18L29.5 24L32 34L25 28L18 34L20.5 24L12.5 18L22.5 18L25 8Z" fill="#FFD700" stroke="#FFA500" strokeWidth="1"/>
              {/* Smiling face */}
              <circle cx="25" cy="20" r="4" fill="#FFA500"/>
              <circle cx="23" cy="18.5" r="1" fill="#fff"/>
              <circle cx="27" cy="18.5" r="1" fill="#fff"/>
              <path d="M22 22 Q25 24 28 22" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
              {/* Texture dots on arms */}
              <circle cx="25" cy="12" r="1.5" fill="#FFA500"/>
              <circle cx="32" cy="16" r="1.5" fill="#FFA500"/>
              <circle cx="35" cy="24" r="1.5" fill="#FFA500"/>
              <circle cx="30" cy="30" r="1.5" fill="#FFA500"/>
              <circle cx="20" cy="30" r="1.5" fill="#FFA500"/>
              <circle cx="15" cy="24" r="1.5" fill="#FFA500"/>
              <circle cx="18" cy="16" r="1.5" fill="#FFA500"/>
            </svg>
          </button>
          </div>
          
          {/* Aquabot Widget */}
          <Aquabot
            user={user}
            isOpen={chatbotOpen}
            onClose={() => setChatbotOpen(false)}
          />

          {/* Old Chatbot Window (Legacy - Hidden) */}
          {false && chatbotOpen && (
            <div className="chatbot-window">
              <div className="chatbot-header">
                <div className="chatbot-header-content">
                  <span className="chatbot-icon">⭐</span>
                  <span className="chatbot-title">AquaBot</span>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button 
                    className="chatbot-history-btn"
                    title="View chat history"
                    onClick={() => setChatHistoryOpen(!chatHistoryOpen)}
                    style={{
                      background: 'rgba(255, 255, 255, 0.2)',
                      border: 'none',
                      color: '#fff',
                      fontSize: '18px',
                      cursor: 'pointer',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: '1'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'rgba(255, 255, 255, 0.3)';
                      e.target.style.transform = 'scale(1.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'rgba(255, 255, 255, 0.2)';
                      e.target.style.transform = 'scale(1)';
                    }}
                  >
                    📋
                  </button>
                  <button 
                    className="chatbot-new-chat"
                    title="Start a new chat"
                    onClick={handleNewChat}
                    style={{
                      background: 'rgba(255, 255, 255, 0.2)',
                      border: 'none',
                      color: '#fff',
                      fontSize: '24px',
                      cursor: 'pointer',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: '1',
                      fontWeight: 'bold'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = 'rgba(255, 255, 255, 0.3)';
                      e.target.style.transform = 'scale(1.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = 'rgba(255, 255, 255, 0.2)';
                      e.target.style.transform = 'scale(1)';
                    }}
                  >
                    +
                  </button>
                  <button className="chatbot-close" onClick={() => setChatbotOpen(false)}>×</button>
                </div>
              </div>
              <div className="chatbot-messages">
                {chatbotMessages.map((msg, idx) => (
                  <div key={idx} className={`chatbot-message ${msg.type === 'bot' ? 'bot-message' : 'user-message'}`}>
                    <div className="message-content">
                      {msg.type === 'bot' ? formatMessage(msg.content) : msg.content}
                      {msg.link && (
                        <div style={{ marginTop: '12px', paddingTop: '8px', borderTop: '1px solid rgba(10, 87, 184, 0.2)' }}>
                          <a 
                            href={msg.link} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            style={{ 
                              color: msg.type === 'bot' ? '#0a57b8' : '#fff', 
                              textDecoration: 'underline',
                              fontSize: '13px',
                              display: 'inline-block',
                              fontWeight: '600'
                            }}
                          >
                            Learn more →
                          </a>
                        </div>
                      )}
                      {msg.showOptions && idx === chatbotMessages.length - 1 && (
                        <div className="chatbot-options" style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <button 
                            className="chatbot-option-btn"
                            onClick={() => handleOptionClick('setup')}
                            style={{
                              background: 'rgba(10, 87, 184, 0.1)',
                              border: '2px solid rgba(10, 87, 184, 0.3)',
                              borderRadius: '8px',
                              padding: '10px 16px',
                              color: '#0a57b8',
                              cursor: 'pointer',
                              textAlign: 'left',
                              fontSize: '14px',
                              fontWeight: '600',
                              transition: 'all 0.2s ease',
                              boxShadow: '0 2px 4px rgba(10, 87, 184, 0.1)'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.2)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.5)';
                              e.target.style.transform = 'translateY(-2px)';
                              e.target.style.boxShadow = '0 4px 8px rgba(10, 87, 184, 0.2)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.1)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.3)';
                              e.target.style.transform = 'translateY(0)';
                              e.target.style.boxShadow = '0 2px 4px rgba(10, 87, 184, 0.1)';
                            }}
                          >
                            🐠 Setting up fishtanks
                          </button>
                          <button 
                            className="chatbot-option-btn"
                            onClick={() => handleOptionClick('dos and donts')}
                            style={{
                              background: 'rgba(10, 87, 184, 0.1)',
                              border: '2px solid rgba(10, 87, 184, 0.3)',
                              borderRadius: '8px',
                              padding: '10px 16px',
                              color: '#0a57b8',
                              cursor: 'pointer',
                              textAlign: 'left',
                              fontSize: '14px',
                              fontWeight: '600',
                              transition: 'all 0.2s ease',
                              boxShadow: '0 2px 4px rgba(10, 87, 184, 0.1)'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.2)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.5)';
                              e.target.style.transform = 'translateY(-2px)';
                              e.target.style.boxShadow = '0 4px 8px rgba(10, 87, 184, 0.2)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.1)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.3)';
                              e.target.style.transform = 'translateY(0)';
                              e.target.style.boxShadow = '0 2px 4px rgba(10, 87, 184, 0.1)';
                            }}
                          >
                            ✅ Do's and Don'ts
                          </button>
                          <button 
                            className="chatbot-option-btn"
                            onClick={() => handleOptionClick('problems')}
                            style={{
                              background: 'rgba(10, 87, 184, 0.1)',
                              border: '2px solid rgba(10, 87, 184, 0.3)',
                              borderRadius: '8px',
                              padding: '10px 16px',
                              color: '#0a57b8',
                              cursor: 'pointer',
                              textAlign: 'left',
                              fontSize: '14px',
                              fontWeight: '600',
                              transition: 'all 0.2s ease',
                              boxShadow: '0 2px 4px rgba(10, 87, 184, 0.1)'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.2)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.5)';
                              e.target.style.transform = 'translateY(-2px)';
                              e.target.style.boxShadow = '0 4px 8px rgba(10, 87, 184, 0.2)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.1)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.3)';
                              e.target.style.transform = 'translateY(0)';
                              e.target.style.boxShadow = '0 2px 4px rgba(10, 87, 184, 0.1)';
                            }}
                          >
                            🔧 Common problems
                          </button>
                          <button 
                            className="chatbot-option-btn"
                            onClick={() => handleOptionClick('water quality')}
                            style={{
                              background: 'rgba(10, 87, 184, 0.1)',
                              border: '2px solid rgba(10, 87, 184, 0.3)',
                              borderRadius: '8px',
                              padding: '10px 16px',
                              color: '#0a57b8',
                              cursor: 'pointer',
                              textAlign: 'left',
                              fontSize: '14px',
                              fontWeight: '600',
                              transition: 'all 0.2s ease',
                              boxShadow: '0 2px 4px rgba(10, 87, 184, 0.1)'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.2)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.5)';
                              e.target.style.transform = 'translateY(-2px)';
                              e.target.style.boxShadow = '0 4px 8px rgba(10, 87, 184, 0.2)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.1)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.3)';
                              e.target.style.transform = 'translateY(0)';
                              e.target.style.boxShadow = '0 2px 4px rgba(10, 87, 184, 0.1)';
                            }}
                          >
                            💧 Water Quality
                          </button>
                          <button 
                            className="chatbot-option-btn"
                            onClick={() => handleOptionClick('maintenance')}
                            style={{
                              background: 'rgba(10, 87, 184, 0.1)',
                              border: '2px solid rgba(10, 87, 184, 0.3)',
                              borderRadius: '8px',
                              padding: '10px 16px',
                              color: '#0a57b8',
                              cursor: 'pointer',
                              textAlign: 'left',
                              fontSize: '14px',
                              fontWeight: '600',
                              transition: 'all 0.2s ease',
                              boxShadow: '0 2px 4px rgba(10, 87, 184, 0.1)'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.2)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.5)';
                              e.target.style.transform = 'translateY(-2px)';
                              e.target.style.boxShadow = '0 4px 8px rgba(10, 87, 184, 0.2)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = 'rgba(10, 87, 184, 0.1)';
                              e.target.style.borderColor = 'rgba(10, 87, 184, 0.3)';
                              e.target.style.transform = 'translateY(0)';
                              e.target.style.boxShadow = '0 2px 4px rgba(10, 87, 184, 0.1)';
                            }}
                          >
                            🧹 Maintenance
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={chatbotMessagesEndRef} />
              </div>
              <div className="chatbot-input-area">
                <input 
                  type="text" 
                  className="chatbot-input" 
                  placeholder="Type your message..." 
                  value={chatbotInput}
                  onChange={(e) => setChatbotInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && chatbotInput.trim()) {
                      handleChatbotSend();
                    }
                  }}
                />
                <button className="chatbot-send" onClick={handleChatbotSend}>Send</button>
              </div>
            </div>
          )}

          {/* Chat History Modal */}
          <ChatHistory
            user={user}
            currentSessionId={currentSessionId}
            onSelectSession={handleSelectSession}
            onNewChat={handleNewChat}
            isOpen={chatHistoryOpen}
            onClose={() => setChatHistoryOpen(false)}
          />

          {/* Logout Confirmation Dialog */}
          <LogoutConfirmationDialog
            isOpen={showLogoutConfirmation}
            onConfirm={handleConfirmLogout}
            onCancel={handleCancelLogout}
          />
        </>
      )}
      
      {/* Page transition bubble animation */}
      {route !== 'login' && (
        <div key={route} className="page-transition-bubbles">
        <div className="transition-bubble transition-bubble-1"></div>
        <div className="transition-bubble transition-bubble-2"></div>
        <div className="transition-bubble transition-bubble-3"></div>
        <div className="transition-bubble transition-bubble-4"></div>
        <div className="transition-bubble transition-bubble-5"></div>
        <div className="transition-bubble transition-bubble-6"></div>
        <div className="transition-bubble transition-bubble-7"></div>
        <div className="transition-bubble transition-bubble-8"></div>
        <div className="transition-bubble transition-bubble-9"></div>
        <div className="transition-bubble transition-bubble-10"></div>
        <div className="transition-bubble transition-bubble-11"></div>
        <div className="transition-bubble transition-bubble-12"></div>
        <div className="transition-bubble transition-bubble-13"></div>
        <div className="transition-bubble transition-bubble-14"></div>
        <div className="transition-bubble transition-bubble-15"></div>
        <div className="transition-bubble transition-bubble-16"></div>
        <div className="transition-bubble transition-bubble-17"></div>
        <div className="transition-bubble transition-bubble-18"></div>
        <div className="transition-bubble transition-bubble-19"></div>
        <div className="transition-bubble transition-bubble-20"></div>
        <div className="transition-bubble transition-bubble-21"></div>
        <div className="transition-bubble transition-bubble-22"></div>
        <div className="transition-bubble transition-bubble-23"></div>
        <div className="transition-bubble transition-bubble-24"></div>
        <div className="transition-bubble transition-bubble-25"></div>
        <div className="transition-bubble transition-bubble-26"></div>
        <div className="transition-bubble transition-bubble-27"></div>
        <div className="transition-bubble transition-bubble-28"></div>
        <div className="transition-bubble transition-bubble-29"></div>
        <div className="transition-bubble transition-bubble-30"></div>
        <div className="transition-bubble transition-bubble-31"></div>
        <div className="transition-bubble transition-bubble-32"></div>
        <div className="transition-bubble transition-bubble-33"></div>
        <div className="transition-bubble transition-bubble-34"></div>
        <div className="transition-bubble transition-bubble-35"></div>
        <div className="transition-bubble transition-bubble-36"></div>
        <div className="transition-bubble transition-bubble-37"></div>
        <div className="transition-bubble transition-bubble-38"></div>
        <div className="transition-bubble transition-bubble-39"></div>
        <div className="transition-bubble transition-bubble-40"></div>
        </div>
      )}
    </div>
  );
}

// Render
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
