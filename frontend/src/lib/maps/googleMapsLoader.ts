/**
 * frontend/src/lib/maps/googleMapsLoader.ts
 *
 * Lightweight, zero-dependency singleton loader for the Google Maps JS API.
 * Supports NEXT_PUBLIC_GOOGLE_MAPS_API_KEY env var and optional user-provided
 * runtime key in browser localStorage.
 */

export const GOOGLE_MAPS_STORAGE_KEY = "urbynex_google_maps_api_key";

export interface GMapLatLngLiteral {
  lat: number;
  lng: number;
}

export interface GMapTypeStyle {
  featureType?: string;
  elementType?: string;
  stylers: Record<string, unknown>[];
}

export interface GMapDataFeature {
  getProperty(name: string): unknown;
}

export interface GMapDataLayer {
  addGeoJson(geoJson: object): GMapDataFeature[];
  forEach(callback: (feature: GMapDataFeature) => void): void;
  remove(feature: GMapDataFeature): void;
  setStyle(
    style: (feature: GMapDataFeature) => {
      strokeColor?: string;
      strokeWeight?: number;
      strokeOpacity?: number;
    },
  ): void;
  addListener(
    eventName: string,
    handler: (event: { feature: GMapDataFeature; latLng?: { lat(): number; lng(): number } }) => void,
  ): { remove(): void };
}

export interface GMapInstance {
  setCenter(latLng: GMapLatLngLiteral): void;
  panTo(latLng: GMapLatLngLiteral): void;
  setZoom(zoom: number): void;
  setMapTypeId(mapTypeId: string): void;
  setTilt(tilt: number): void;
  setHeading(heading: number): void;
  setOptions(options: { styles?: GMapTypeStyle[] | null; mapTypeId?: string }): void;
  fitBounds(bounds: unknown): void;
  data: GMapDataLayer;
}

export interface GMapMarker {
  setMap(map: GMapInstance | null): void;
  addListener(eventName: string, handler: () => void): void;
}

export interface GMapInfoWindow {
  setContent(html: string): void;
  setPosition(latLng: GMapLatLngLiteral): void;
  open(map: GMapInstance): void;
  close(): void;
}

export interface GMapLatLngBounds {
  extend(latLng: GMapLatLngLiteral): void;
}

export interface GMapTrafficLayer {
  setMap(map: GMapInstance | null): void;
}

export interface GoogleMapsGlobal {
  maps: {
    Map: new (
      el: HTMLElement,
      opts: {
        center: GMapLatLngLiteral;
        zoom: number;
        mapTypeId?: string;
        tilt?: number;
        heading?: number;
        styles?: GMapTypeStyle[];
        disableDefaultUI?: boolean;
        zoomControl?: boolean;
        mapTypeControl?: boolean;
        streetViewControl?: boolean;
        fullscreenControl?: boolean;
      },
    ) => GMapInstance;
    TrafficLayer: new () => GMapTrafficLayer;
    Marker: new (opts: {
      position: GMapLatLngLiteral;
      map: GMapInstance;
      title?: string;
      label?: { text: string; color?: string; fontSize?: string; fontWeight?: string };
    }) => GMapMarker;
    InfoWindow: new () => GMapInfoWindow;
    LatLngBounds: new () => GMapLatLngBounds;
  };
}

declare global {
  interface Window {
    google?: GoogleMapsGlobal;
    gm_authFailure?: () => void;
    __urbynexGoogleMapsCallback?: () => void;
  }
}

let loadPromise: Promise<GoogleMapsGlobal> | null = null;
let loadedKey: string | null = null;
const authFailureListeners = new Set<() => void>();

/**
 * Subscribe to Google Maps API key authentication errors (window.gm_authFailure).
 */
export function onGoogleMapsAuthFailure(cb: () => void): () => void {
  authFailureListeners.add(cb);
  return () => {
    authFailureListeners.delete(cb);
  };
}

/**
 * Resolve Google Maps API key from NEXT_PUBLIC_GOOGLE_MAPS_API_KEY env var
 * or runtime browser localStorage.
 */
export function resolveGoogleMapsApiKey(): string {
  const envKey = (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "").trim();
  if (envKey) return envKey;
  if (typeof window !== "undefined") {
    try {
      return (localStorage.getItem(GOOGLE_MAPS_STORAGE_KEY) ?? "").trim();
    } catch {
      return "";
    }
  }
  return "";
}

/**
 * Loads the Google Maps JavaScript API script safely once per key.
 */
export function loadGoogleMapsApi(apiKey: string): Promise<GoogleMapsGlobal> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    return Promise.reject(new Error("Google Maps API key is required."));
  }

  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps can only be loaded in the browser."));
  }

  if (window.google?.maps && loadedKey === cleanKey) {
    return Promise.resolve(window.google);
  }

  // If user changed key in runtime UI, remove prior script element so new key takes effect
  if (loadedKey && loadedKey !== cleanKey) {
    document
      .querySelectorAll('script[data-urbynex-gmaps="true"]')
      .forEach((s) => s.remove());
    delete window.google;
    loadPromise = null;
  }

  if (loadPromise) return loadPromise;

  loadedKey = cleanKey;
  window.gm_authFailure = () => {
    authFailureListeners.forEach((fn) => fn());
  };

  loadPromise = new Promise<GoogleMapsGlobal>((resolve, reject) => {
    window.__urbynexGoogleMapsCallback = () => {
      if (window.google?.maps) {
        resolve(window.google);
      } else {
        loadPromise = null;
        reject(new Error("Google Maps loaded without window.google.maps."));
      }
    };

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      cleanKey,
    )}&callback=__urbynexGoogleMapsCallback`;
    script.async = true;
    script.defer = true;
    script.dataset.urbynexGmaps = "true";
    script.onerror = () => {
      loadPromise = null;
      reject(
        new Error(
          "Failed to load Google Maps JavaScript API script. Check network access and API key.",
        ),
      );
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}
