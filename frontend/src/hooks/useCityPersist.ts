"use client";

import { useState, useEffect, useCallback } from "react";

/**
 * useCityPersist — persists the selected city across pages via localStorage.
 * Falls back to "Jaipur" when localStorage is unavailable (SSR).
 */
export function useCityPersist(defaultCity = "Jaipur") {
  const [selectedCity, setSelectedCityState] = useState<string>(defaultCity);

  // Hydrate from localStorage on mount (client-only)
  useEffect(() => {
    try {
      const stored = localStorage.getItem("urbynex_selected_city");
      if (stored) {
        setSelectedCityState(stored);
      }
    } catch {
      // localStorage unavailable — use default
    }
  }, []);

  const setSelectedCity = useCallback((city: string) => {
    setSelectedCityState(city);
    try {
      localStorage.setItem("urbynex_selected_city", city);
    } catch {
      // silent fail
    }
  }, []);

  return [selectedCity, setSelectedCity] as const;
}
