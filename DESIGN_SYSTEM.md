# Aquarrance Modern Design System Documentation

## 🎨 Design Philosophy

**Aquarrance** is a modern, aquatic-themed aquarium monitoring dashboard designed with:
- **Minimalist** and **clean** UI with generous whitespace
- **Water-inspired** color palette (aqua, blue, teal tones)
- **Glassmorphism** effects with blur and transparency
- **Smooth animations** and microinteractions
- **Calming** yet professional aesthetic
- **High usability** for real-time sensor data monitoring

---

## 🎭 Color Palette

### Primary Colors
- **Aqua 500**: `#0ea5e9` - Primary action color
- **Aqua 600**: `#0284c7` - Hover states
- **Aqua 700**: `#0369a1` - Text emphasis

### Status Colors
- **Success**: `#10b981` - Healthy/Safe status (Green)
- **Warning**: `#f59e0b` - Caution required (Yellow)
- **Critical**: `#ef4444` - Action required (Red)
- **Info**: `#3b82f6` - Informational (Blue)

### Neutral Palette
- **800-950**: Dark text and backgrounds
- **400-600**: Secondary text
- **50-300**: Light backgrounds and borders

### Gradients
- **Aqua Gradient**: `linear-gradient(135deg, #0ea5e9 0%, #06b6d4 100%)`
- **Success Gradient**: `linear-gradient(135deg, #10b981 0%, #059669 100%)`
- **Warning Gradient**: `linear-gradient(135deg, #f59e0b 0%, #d97706 100%)`
- **Critical Gradient**: `linear-gradient(135deg, #ef4444 0%, #dc2626 100%)`

---

## 📐 Typography

| Element | Font | Size | Weight | Usage |
|---------|------|------|--------|-------|
| H1 | Inter | 32px | 800 | Page titles |
| H2 | Inter | 24px | 700 | Section headings |
| H3 | Inter | 18px | 600 | Subsections |
| H4 | Inter | 16px | 600 | Card titles |
| Body | Inter | 14px | 400/500 | Regular text |
| Small | Inter | 12px | 500/600 | Labels, badges |
| Mono | Fira Code | 14px | 500 | Data values (pH, TDS, etc) |

---

## 📦 Spacing System

```
--spacing-xs:   4px
--spacing-sm:   8px
--spacing-md:   12px
--spacing-lg:   16px
--spacing-xl:   24px
--spacing-2xl:  32px
--spacing-3xl:  48px
```

**Usage**:
- `padding`, `margin`, `gap` for all spacing needs
- Maintain consistency across components

---

## 🎯 Border Radius

```
--radius-sm:   6px
--radius-md:   12px
--radius-lg:   16px
--radius-xl:   20px
--radius-full: 9999px
```

- Cards: `--radius-lg` (16px)
- Inputs/Buttons: `--radius-md` (12px)
- Pills/Badges: `--radius-full` (9999px)

---

## ✨ Shadow System

| Level | Use Case |
|-------|----------|
| `--shadow-xs` | Subtle depth |
| `--shadow-sm` | Default card elevation |
| `--shadow-md` | Hover on cards |
| `--shadow-lg` | Elevated modals, dropdowns |
| `--shadow-xl` | Fixed overlays |
| `--shadow-glow` | Accent on primary elements |

### Glow Effects
- `--shadow-glow` - Aqua accent (blue sensors, primary actions)
- `--shadow-glow-success` - Green accent (healthy status)
- `--shadow-glow-critical` - Red accent (critical alerts)

---

## 🎬 Animations & Transitions

### Timing
```
--transition-fast:  150ms ease-in-out
--transition-base:  200ms ease-in-out
--transition-slow:  300ms ease-in-out
```

### Keyframe Animations
- **fadeIn**: Opacity + slight Y shift (used for modals, cards)
- **slideIn**: Left-to-right entrance (used for notifications)
- **pulse**: Breathing animation (used for status indicators)
- **glow**: Pulsing shadow (used for critical alerts)
- **float**: Bobbing motion (used for emphasis)
- **shimmer**: Loading skeleton animation

### Usage
```css
.element {
  animation: fadeIn var(--transition-base);
}
```

---

## 🎨 Component Patterns

### Cards (Glassmorphism)
```css
.card {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(14, 165, 233, 0.2);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg), var(--shadow-glow);
}
```

### Status Indicators
```css
.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  animation: pulse 2s infinite;
}

.status-dot.good { background: #10b981; }
.status-dot.warning { background: #f59e0b; }
.status-dot.critical { background: #ef4444; }
```

### Buttons (3 Variants)
```css
/* Primary */
.btn-primary {
  background: var(--gradient-aqua);
  color: white;
  box-shadow: var(--shadow-md);
}
.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg), var(--shadow-glow);
}

/* Secondary */
.btn-secondary {
  background: var(--aqua-100);
  color: var(--aqua-700);
  border: 1.5px solid var(--aqua-300);
}

/* Ghost */
.btn-ghost {
  background: transparent;
  border: 1.5px solid var(--aqua-300);
  color: var(--aqua-700);
}
```

### Badges
```css
.badge {
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--radius-full);
  font-size: 12px;
  font-weight: 600;
}

.badge-success { background: rgba(16, 185, 129, 0.1); color: #10b981; }
.badge-warning { background: rgba(245, 158, 11, 0.1); color: #f59e0b; }
.badge-critical { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
```

---

## 📱 Layout Patterns

### Dashboard Summary Cards (4-up Grid)
```css
.dashboard-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--spacing-lg);
}
```

### Sensor Data Cards (5-column responsive)
```css
.sensors-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--spacing-lg);
}
```

### Aquarium Cards (3-column grid)
```css
.aquariums-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--spacing-lg);
}
```

### Responsive Breakpoints
- **Mobile**: `(max-width: 480px)` - 1 column
- **Tablet**: `(max-width: 768px)` - 2 columns
- **Desktop**: `(min-width: 1024px)` - 3+ columns

---

## 🎯 Data Visualization

### Sensor Values Display
- **Font**: Monospace (Fira Code)
- **Size**: 36px bold
- **Color**: Aqua 700 (`#0369a1`)
- **Example**: `7.2` (pH value displayed in mono font)

### Progress Bars (Sensor Meters)
```css
.sensor-meter-bar {
  height: 8px;
  background: rgba(0, 0, 0, 0.05);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.sensor-meter-fill {
  background: var(--gradient-aqua);
  transition: width var(--transition-base);
}

.sensor-meter-fill.warning { background: var(--gradient-warning); }
.sensor-meter-fill.critical { background: var(--gradient-critical); }
```

### Status Badges
- Position directly in cards/table cells
- Size: 10x10px or as badge with text
- **Pulsing animation** for active status
- Color-coded (green/yellow/red)

---

## 🔔 Alert & Notification Design

### Alert Banner
```
┌─────────────────────────────────────────────────┐
│ [⚠️] Title                           [✕] Close  │
│ Descriptive message about the alert...           │
│ Additional context if needed.                    │
└─────────────────────────────────────────────────┘
```

- **Critical**: Red background, pulsing red dot
- **Warning**: Yellow background, yellow dot
- **Info**: Blue background, info icon
- Close button (✕) on the right
- Smooth fade-in animation

---

## 📊 Dashboard Sections

### 1. **Top Summary (Key Metrics)**
- 4 cards in a row (responsive to 1 on mobile)
- Aquariums count, Health Score, Alerts, Tasks
- Each with icon + large number + trend arrow

### 2. **Health Score Card**
- Large circular progress indicator
- 0-100 score with percentage
- Status description below score
- Color-coded (green = 80+, yellow = 50-79, red = <50)

### 3. **Sensor Data Cards (5 columns)**
- pH, Temperature, TDS, Ammonia, Turbidity
- Large value in monospace font
- Status dot (⚪ green/yellow/red) with pulsing animation
- Progress bar showing position in range
- Normal range displayed below

### 4. **Aquarium Cards Grid**
- Header image with gradient aqua background
- Aquarium name and type
- Status badge (Healthy/Warning/Critical)
- Quick action buttons (View, Edit, Analytics)
- Hover effect: lift up 8px with glow

### 5. **Alerts & Notifications Panel**
- Floating or inline banner
- Friendly language ("pH is a bit high, consider water change")
- Dismissible by user
- All/some systems normal state

### 6. **Upcoming Tasks**
- List of maintenance tasks
- Due date and frequency
- Task description preview
- "View all" link to Maintenance page

---

## 🎯 Best Practices

### Do's ✅
- Use soft, rounded corners (16px for cards)
- Apply glassmorphism on overlays and modals
- Maintain consistent spacing (use spacing scale)
- Use meaningful colors (green=safe, yellow=warning, red=critical)
- Add hover effects and transitions to interactive elements
- Use monospace font for numerical data (pH, TDS values)
- Show status with color dot + text
- Use gradients subtly (never overwhelming)
- Prioritize clarity of sensor data
- Implement smooth animations (< 300ms)

### Don'ts ❌
- Avoid harsh, bright colors
- Don't use too many shadows (use shadow-sm for base)
- Avoid clutter - use whitespace
- Don't use more than 3 colors per component
- Avoid abrupt animations (jittery movements)
- Don't hide critical information behind menus
- Avoid small font sizes (min 12px for labels, 14px body)
- Don't use all caps for body text
- Avoid animations on every interaction (use sparingly)
- Don't make cards feel flat (always add subtle shadow/border)

---

## 🌙 Dark Mode

All colors have dark mode variants defined at `:root[data-theme="dark"]`:
- Light backgrounds become dark
- Text colors invert for readability
- Borders become lighter (on dark base)
- Gradients adjust but maintain aquatic feel

---

## 📱 Responsive Design

### Mobile First (480px and below)
- Single column layouts
- Larger touch targets (44px min)
- Simplified navigation (hamburger menu)
- Stack cards vertically

### Tablet (480px - 1024px)
- 2-column grids
- Smaller spacing
- Optional sidebar (collapsible)

### Desktop (1024px+)
- 3-4 column grids
- Full navigation visible
- Generous whitespace
- Optimal line length for readability

---

## 🎨 Customization

To customize Aquarrance's appearance:

1. **Edit color palette**: Modify `:root` CSS variables in `design-system.css`
2. **Adjust spacing**: Change `--spacing-*` values
3. **Modify shadows**: Update `--shadow-*` definitions
4. **Customize animations**: Edit `@keyframes` in design-system.css
5. **Change typography**: Update font imports and `--font-family`

---

## 📚 CSS File Structure

```
css/
├── design-system.css      # Core variables, typography, animations
├── dashboard-modern.css   # Dashboard-specific components
├── components-modern.css  # Forms, tables, modals, analytics
├── navigation-modern.css  # Header, sidebar, navigation
└── style.css             # Legacy styles (being phased out)
```

---

## 🚀 Getting Started

1. **Include CSS files** in this order in HTML:
   ```html
   <link rel="stylesheet" href="/css/design-system.css" />
   <link rel="stylesheet" href="/css/dashboard-modern.css" />
   <link rel="stylesheet" href="/css/components-modern.css" />
   <link rel="stylesheet" href="/css/navigation-modern.css" />
   ```

2. **Use utility classes**:
   ```html
   <div class="flex gap-lg mt-xl">
     <button class="btn-primary">Action</button>
     <div class="card animate-fadeIn">Content</div>
   </div>
   ```

3. **Apply CSS variables**:
   ```css
   .custom-element {
     background: var(--aqua-100);
     padding: var(--spacing-lg);
     border-radius: var(--radius-lg);
     transition: all var(--transition-base);
   }
   ```

---

## 📝 Example Component

```jsx
<div className="card-modern">
  <h3 className="mt-0 mb-md">Sensor Reading</h3>
  
  <div className="flex-between mb-lg">
    <span className="sensor-meter-title">
      <span className="sensor-meter-status good"></span>
      pH Level
    </span>
    <span className="sensor-meter-time">Updated now</span>
  </div>
  
  <div className="sensor-meter-value">7.2</div>
  
  <div className="sensor-meter-range">
    <span>Min</span>
    <span>Max</span>
  </div>
  
  <div className="sensor-meter-bar">
    <div className="sensor-meter-fill" style={{width: '60%'}}></div>
  </div>
  
  <div className="sensor-meter-range-values">
    <span>6.5</span>
    <span>9.0</span>
  </div>
</div>
```

---

## 🎯 Future Enhancements

- Dark mode toggle UI
- Floating action buttons (FAB)
- Toast notifications
- Loading skeleton screens
- Enhanced accessibility (ARIA labels)
- Custom chart themes
- Animation preferences (prefers-reduced-motion)
- Theme customization panel

---

**Version**: 1.0
**Last Updated**: April 2026
**Status**: Active - Modern design system in use across Aquarrance dashboard
