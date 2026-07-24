// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LOCATION_PREFERENCE_KEY } from "./location-preference";
import { useLocationPreference } from "./use-location-preference.web";

describe("useLocationPreference", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    const storage: Storage = {
      get length() {
        return values.size;
      },
      clear: () => values.clear(),
      getItem: (key) => values.get(key) ?? null,
      key: (index) => [...values.keys()][index] ?? null,
      removeItem: (key) => {
        values.delete(key);
      },
      setItem: (key, value) => {
        values.set(key, value);
      },
    };
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: storage,
    });
  });

  it("starts disabled and stores only a boolean after successful enablement", () => {
    const { result } = renderHook(() => useLocationPreference());
    expect(result.current.enabled).toBe(false);

    act(() => result.current.enable());

    expect(result.current.enabled).toBe(true);
    expect(window.localStorage.length).toBe(1);
    expect(window.localStorage.key(0)).toBe(LOCATION_PREFERENCE_KEY);
    expect(window.localStorage.getItem(LOCATION_PREFERENCE_KEY)).toBe("true");
  });

  it("disables and forgets the preference separately", () => {
    window.localStorage.setItem(LOCATION_PREFERENCE_KEY, "true");
    const { result } = renderHook(() => useLocationPreference());
    expect(result.current.enabled).toBe(true);

    act(() => result.current.disable());
    expect(result.current.enabled).toBe(false);
    expect(window.localStorage.getItem(LOCATION_PREFERENCE_KEY)).toBe("false");

    act(() => result.current.forget());
    expect(window.localStorage.getItem(LOCATION_PREFERENCE_KEY)).toBeNull();
  });

  it("fails closed for an unexpected stored value", () => {
    window.localStorage.setItem(
      LOCATION_PREFERENCE_KEY,
      JSON.stringify({ enabled: true, coordinates: [85.3, 27.7] }),
    );
    const { result } = renderHook(() => useLocationPreference());
    expect(result.current.enabled).toBe(false);
  });
});
