// Dark Mode Theme Management Service
// Handles theme switching and persistence

export type Theme = 'light' | 'dark' | 'system';

const THEME_KEY = 'stockvision_theme';

// Get current theme from localStorage or default to system
export function getTheme(): Theme {
  if (typeof window === 'undefined') return 'system';
  
  try {
    const stored = localStorage.getItem(THEME_KEY) as Theme;
    return stored || 'system';
  } catch {
    return 'system';
  }
}

// Set theme and apply to document
export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
    applyTheme(theme);
    
    // Dispatch event for other components to react
    window.dispatchEvent(new CustomEvent('theme-changed', { 
      detail: { theme } 
    }));
  } catch (error) {
    console.error('Error setting theme:', error);
  }
}

// Apply theme to document (handles 'system' preference)
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  
  // Remove existing theme classes
  root.classList.remove('light', 'dark');
  
  if (theme === 'system') {
    // Use system preference
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.classList.add(systemPrefersDark ? 'dark' : 'light');
  } else {
    // Use explicit theme
    root.classList.add(theme);
  }
}

// Toggle between light and dark (skips system)
export function toggleTheme(): Theme {
  const current = getTheme();
  
  let next: Theme;
  if (current === 'light' || (current === 'system' && !isDarkMode())) {
    next = 'dark';
  } else {
    next = 'light';
  }
  
  setTheme(next);
  return next;
}

// Check if currently in dark mode
export function isDarkMode(): boolean {
  if (typeof window === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

// Initialize theme on page load
export function initializeTheme(): void {
  const theme = getTheme();
  applyTheme(theme);
  
  // Listen for system theme changes
  if (theme === 'system') {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = () => {
      if (getTheme() === 'system') {
        applyTheme('system');
      }
    };
    
    // Modern browsers
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
    } else {
      // Legacy browsers
      mediaQuery.addListener(handleChange);
    }
  }
}
