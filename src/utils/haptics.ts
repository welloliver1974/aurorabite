let enabled = true;

function vibrate(pattern: number | number[]) {
  if (!enabled) return;
  if (typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // haptics not available
  }
}

export const haptics = {
  setEnabled: (value: boolean) => {
    enabled = value;
  },
  isEnabled: () => enabled,
  light: () => vibrate(8),
  medium: () => vibrate(16),
  heavy: () => vibrate([26, 30, 26]),
  success: () => vibrate([10, 26, 10]),
  error: () => vibrate([50, 35, 50]),
};
