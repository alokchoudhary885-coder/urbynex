export interface SelectedEdge {
  edge_id: string;
  name: string;
  highway: string;
  length_m: number;
  speed_kmh: number;
  lanes: number;
  capacity: number;
}

export type ColorMode = "highway" | "speed" | "capacity" | "congestion";

export interface FlyToTarget {
  coords: [number, number];
  zoom?: number;
  nonce?: number;
}

export interface CityMapProps {
  networkId: string;
  initialCenter?: [number, number]; // [lng, lat]
  initialZoom?: number;
  colorMode?: ColorMode;
  selectedEdgeIds?: string[];
  onEdgeSelect?: (edge: SelectedEdge) => void;
  onEdgeDeselect?: (edgeId: string) => void;
  heightClass?: string;
  show3DBuildings?: boolean;
  flyToTarget?: FlyToTarget | null;
}

export interface Landmark {
  name: string;
  category: string;
  icon: string;
  coords: [number, number]; // [lng, lat]
}

export const CITY_CENTERS: Record<string, [number, number]> = {
  jaipur_v1: [75.7873, 26.9124],
  delhi_v1: [77.209, 28.6139],
  bengaluru_v1: [77.6245, 12.9172],
};

export const CITY_LANDMARKS: Record<string, Landmark[]> = {
  jaipur_v1: [
    { name: "MI ROAD CORRIDOR", category: "Commercial Axis", icon: "🏛", coords: [75.801, 26.918] },
    { name: "AJMERI GATE", category: "Historic Transit", icon: "⛩", coords: [75.818, 26.916] },
    { name: "C-SCHEME TECH HUB", category: "Financial District", icon: "💼", coords: [75.795, 26.908] },
    { name: "CIVIL LINES", category: "Govt Quarter", icon: "🏢", coords: [75.782, 26.905] },
    { name: "PINK CITY CORE", category: "Heritage Zone", icon: "📍", coords: [75.824, 26.924] },
  ],
  delhi_v1: [
    { name: "CONNAUGHT PLACE (CP)", category: "Central Business District", icon: "⬡", coords: [77.219, 28.631] },
    { name: "BARAKHAMBA TOWERS", category: "Financial Hub", icon: "🏢", coords: [77.228, 28.629] },
    { name: "JANPATH CORRIDOR", category: "Retail & Transit", icon: "🛍", coords: [77.218, 28.622] },
    { name: "SHIVAJI METRO TERMINAL", category: "Airport Express", icon: "🚇", coords: [77.213, 28.633] },
    { name: "INDIA GATE AXIS", category: "Ceremonial Corridor", icon: "🏛", coords: [77.229, 28.613] },
  ],
  bengaluru_v1: [
    { name: "SILK BOARD INTERCHANGE", category: "Major Bottleneck Hub", icon: "⚠️", coords: [77.623, 12.917] },
    { name: "OUTER RING ROAD CORRIDOR", category: "Tech Arterial", icon: "🛣", coords: [77.635, 12.923] },
    { name: "HSR SECTOR 1", category: "Residential Hub", icon: "🏙", coords: [77.638, 12.912] },
    { name: "BELLANDUR ECOSPACE", category: "IT Park & SEZ", icon: "💻", coords: [77.632, 12.928] },
    { name: "ELECTRONIC CITY FLYOVER", category: "Express Corridor", icon: "🚗", coords: [77.619, 12.909] },
  ],
};

export interface SearchableLocation {
  name: string;
  category: string;
  icon: string;
  city: "Jaipur" | "Delhi" | "Bengaluru";
  networkId: string;
  coords: [number, number];
  zoom: number;
}

const NETWORK_CITY_LABEL: Record<string, "Jaipur" | "Delhi" | "Bengaluru"> = {
  jaipur_v1: "Jaipur",
  delhi_v1: "Delhi",
  bengaluru_v1: "Bengaluru",
};

export const SEARCHABLE_LOCATIONS: SearchableLocation[] = Object.entries(CITY_LANDMARKS).flatMap(
  ([netId, landmarks]) => {
    const city = NETWORK_CITY_LABEL[netId] ?? "Jaipur";
    const centroid = CITY_CENTERS[netId] ?? CITY_CENTERS.jaipur_v1;
    return [
      {
        name: `${city} City Center`,
        category: "City Overview",
        icon: "🌐",
        city,
        networkId: netId,
        coords: centroid,
        zoom: 13.5,
      },
      ...landmarks.map((lm) => ({
        name: lm.name,
        category: lm.category,
        icon: lm.icon,
        city,
        networkId: netId,
        coords: lm.coords,
        zoom: 15.5,
      })),
    ];
  },
);

/**
 * Resolves road stroke hex color from GeoJSON feature properties.
 * Shared across MapLibre feature styling fallback & Google Maps Data Layer styling.
 */
export function resolveEdgeColor(
  mode: ColorMode,
  props: { highway?: string; speed_kmh?: number; capacity?: number },
): string {
  const speed = Number(props.speed_kmh ?? 40);
  const capacity = Number(props.capacity ?? 1800);
  const hw = String(props.highway ?? "");

  switch (mode) {
    case "congestion":
      if (speed < 25) return "#FF1744";
      if (speed < 45) return "#FFD600";
      return "#00E676";
    case "speed":
      if (speed < 30) return "#00E5FF";
      if (speed < 50) return "#00E676";
      if (speed < 65) return "#FFD600";
      return "#FF1744";
    case "capacity":
      if (capacity <= 1800) return "#90A4AE";
      if (capacity <= 3600) return "#00E5FF";
      if (capacity <= 5400) return "#2979FF";
      return "#D500F9";
    case "highway":
    default:
      if (["trunk", "trunk_link", "motorway", "motorway_link"].includes(hw)) return "#FF9100";
      if (["primary", "primary_link"].includes(hw)) return "#00E5FF";
      if (["secondary", "secondary_link"].includes(hw)) return "#00E676";
      if (["tertiary", "tertiary_link"].includes(hw)) return "#2979FF";
      if (["residential", "living_street"].includes(hw)) return "#78909C";
      return "#90A4AE";
  }
}
