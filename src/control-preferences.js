const storageKey = 'echoes-desert.controls.v1';

export const controlDefaults = Object.freeze({ mouseSensitivity: 100, sprintMode: 'hold' });
export const sensitivityRange = Object.freeze({ min: 50, max: 200, step: 5 });

export function loadControlPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    const value = saved?.mouseSensitivity;
    const { min, max, step } = sensitivityRange;
    const validSensitivity = Number.isInteger(value) && value >= min && value <= max &&
      (value - min) % step === 0;
    return {
      mouseSensitivity: validSensitivity ? value : controlDefaults.mouseSensitivity,
      sprintMode: saved?.sprintMode === 'toggle' ? 'toggle' : controlDefaults.sprintMode
    };
  } catch {
    return { ...controlDefaults };
  }
}

export function saveControlPreferences(preferences) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}
