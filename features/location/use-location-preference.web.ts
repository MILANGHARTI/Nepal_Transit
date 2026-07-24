"use client";

import { useCallback, useSyncExternalStore } from "react";

import {
  LOCATION_PREFERENCE_KEY,
  parseLocationPreference,
  serializeLocationPreference,
} from "./location-preference";

const preferenceListeners = new Set<() => void>();

function readEnabledPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return parseLocationPreference(
      window.localStorage.getItem(LOCATION_PREFERENCE_KEY),
    ).enabled;
  } catch {
    return false;
  }
}

function notifyPreferenceListeners() {
  for (const listener of preferenceListeners) listener();
}

function subscribeToPreference(listener: () => void) {
  preferenceListeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === LOCATION_PREFERENCE_KEY || event.key === null) listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    preferenceListeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function writeEnabledPreference(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LOCATION_PREFERENCE_KEY,
      serializeLocationPreference({ enabled }),
    );
  } catch {
    return;
  }
  notifyPreferenceListeners();
}

function removeEnabledPreference() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LOCATION_PREFERENCE_KEY);
  } catch {
    return;
  }
  notifyPreferenceListeners();
}

export interface UseLocationPreferenceResult {
  enabled: boolean;
  enable(): void;
  disable(): void;
  forget(): void;
}

export function useLocationPreference(): UseLocationPreferenceResult {
  const enabled = useSyncExternalStore(
    subscribeToPreference,
    readEnabledPreference,
    () => false,
  );
  const enable = useCallback(() => writeEnabledPreference(true), []);
  const disable = useCallback(() => writeEnabledPreference(false), []);
  const forget = useCallback(() => removeEnabledPreference(), []);

  return { enabled, enable, disable, forget };
}
