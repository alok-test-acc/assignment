const THEME_KEY = 'pump_simulator_theme';

export function initTheme(toggleButton) {
  const saved = localStorage.getItem(THEME_KEY);
  document.documentElement.classList.toggle('dark', saved !== 'light');

  toggleButton.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  });
}
