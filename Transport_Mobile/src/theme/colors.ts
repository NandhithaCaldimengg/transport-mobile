export interface ThemeColors {
  background: string;
  card: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  success: string;
  danger: string;
  warning: string;
  info: string;
  icon: string;
}

export const lightColors: ThemeColors = {
  background: '#f9fafb',
  card: '#ffffff',
  text: '#111827',
  textMuted: '#6b7280',
  border: '#e5e7eb',
  primary: '#2563eb',
  success: '#10b981',
  danger: '#ef4444',
  warning: '#f59e0b',
  info: '#3b82f6',
  icon: '#4b5563',
};

export const darkColors: ThemeColors = {
  background: '#1a1a2e',
  card: '#111827',
  text: '#ffffff',
  textMuted: '#9ca3af',
  border: '#374151',
  primary: '#3b82f6',
  success: '#10b981',
  danger: '#ef4444',
  warning: '#f59e0b',
  info: '#60a5fa',
  icon: '#d1d5db',
};
