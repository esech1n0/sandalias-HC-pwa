"use client";

import { useSyncExternalStore } from "react";
import {
  CHRISTMAS_CHANGE_EVENT,
  CHRISTMAS_STORAGE_KEY,
  isChristmasSeason,
  readChristmasPreference,
  saveChristmasPreference,
} from "./christmas";

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CHRISTMAS_STORAGE_KEY) onChange();
  };
  window.addEventListener(CHRISTMAS_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHRISTMAS_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

// En el servidor no se decora: así el HTML inicial es idéntico al de siempre y
// las decoraciones aparecen solo en el navegador, sin errores de hidratación.
const getServerFalse = () => false;
const getServerTrue = () => true;

/**
 * Estado de la decoración navideña.
 * - `inSeason`: la fecha actual está entre el 1 de diciembre y el 6 de enero.
 * - `enabled`: preferencia del dispositivo (Configuración).
 * - `active`: se deben mostrar las decoraciones.
 */
export function useChristmas() {
  const enabled = useSyncExternalStore(subscribe, readChristmasPreference, getServerTrue);
  const inSeason = useSyncExternalStore(
    subscribe,
    () => isChristmasSeason(new Date()),
    getServerFalse
  );

  return {
    inSeason,
    enabled,
    active: inSeason && enabled,
    setEnabled: saveChristmasPreference,
  };
}
