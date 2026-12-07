import { Moon, Sun } from 'lucide-react';
import { useApp } from '@/store/AppContext';

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { settings, updateSettings } = useApp();
  const isDark = settings.theme === 'dark';
  const next = isDark ? 'light' : 'dark';

  const toggle = () => updateSettings({ theme: next });

  if (compact) {
    return (
      <button type="button" className="icon-btn" onClick={toggle} aria-label="تغییر حالت نمایش" title="تغییر حالت نمایش">
        {isDark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    );
  }

  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label="تغییر حالت نمایش">
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
