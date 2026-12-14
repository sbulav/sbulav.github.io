// The dark id preserves existing preferences and the :theme dark command.
export const themes = [
  { id: 'system', label: 'System' },
  { id: 'dark', label: 'Terminal' },
  { id: 'light', label: 'Light' },
  { id: 'catppuccin', label: 'Catppuccin Mocha' },
  { id: 'nord', label: 'Nord' },
  { id: 'gruvbox', label: 'Gruvbox' },
  { id: 'tokyo-night', label: 'Tokyo Night' },
] as const;
