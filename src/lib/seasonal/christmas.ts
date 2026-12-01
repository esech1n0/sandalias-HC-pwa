// ==============================================================================
// Temporada navideña - Decoración visual (solo interfaz)
// ------------------------------------------------------------------------------
// - Las decoraciones se muestran del 1 de diciembre al 6 de enero (Día de Reyes).
// - El usuario puede apagarlas desde Configuración. La preferencia se guarda por
//   dispositivo en localStorage (no toca la base de datos).
// - Nada de este módulo afecta ventas, inventario, caja ni reportes.
// ==============================================================================

export const CHRISTMAS_STORAGE_KEY = "hc-christmas";
export const CHRISTMAS_CHANGE_EVENT = "hc-christmas-change";

/** Indica si la fecha cae dentro de la temporada navideña (1 dic – 6 ene, hora local). */
export function isChristmasSeason(date: Date): boolean {
  const month = date.getMonth(); // 0 = enero, 11 = diciembre
  const day = date.getDate();
  if (month === 11) return true;
  if (month === 0 && day <= 6) return true;
  return false;
}

/**
 * Interpreta el valor guardado. Por defecto (sin valor guardado) la decoración
 * está activada; solo se apaga si el usuario la desactivó explícitamente.
 */
export function parseChristmasPreference(value: string | null): boolean {
  return value !== "off";
}

/** Decide si se deben mostrar las decoraciones. */
export function shouldShowChristmas(date: Date, enabled: boolean): boolean {
  return enabled && isChristmasSeason(date);
}

/** Lee la preferencia del dispositivo actual. */
export function readChristmasPreference(): boolean {
  try {
    return parseChristmasPreference(localStorage.getItem(CHRISTMAS_STORAGE_KEY));
  } catch {
    return true;
  }
}

/** Guarda la preferencia y avisa a los componentes abiertos para que se actualicen. */
export function saveChristmasPreference(enabled: boolean): void {
  try {
    localStorage.setItem(CHRISTMAS_STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Almacenamiento no disponible (modo privado): se ignora sin romper la app.
  }
  window.dispatchEvent(new Event(CHRISTMAS_CHANGE_EVENT));
}
