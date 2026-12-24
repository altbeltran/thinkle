/** The light over the village, by the hour on the phone's clock. */
export interface Light {
  sky: readonly [top: string, middle: string, low: string];
  orb: string;
  /** Laid over the islands, so the same pictures work all day. */
  tint: string | null;
  /** Windows and lamps are lit. */
  lamps: boolean;
  stars: boolean;
}

const LIGHTS = {
  morning: {
    sky: ['#8FCBFF', '#CFEAFF', '#FFE9CF'],
    orb: '#FFE08A',
    tint: 'rgba(255, 196, 120, 0.10)',
    lamps: false,
    stars: false,
  },
  day: { sky: ['#5DB8FF', '#A6DBFF', '#E2F5FF'], orb: '#FFE45C', tint: null, lamps: false, stars: false },
  evening: {
    sky: ['#7C6BE0', '#F29BB5', '#FFD3A1'],
    orb: '#FFB25C',
    tint: 'rgba(214, 84, 96, 0.20)',
    lamps: true,
    stars: false,
  },
  night: {
    sky: ['#1B1B52', '#34307F', '#5A4FA8'],
    orb: '#FFF3C4',
    tint: 'rgba(26, 24, 96, 0.36)',
    lamps: true,
    stars: true,
  },
} as const satisfies Record<string, Light>;

export function lightAt(hour: number): Light {
  if (hour < 5 || hour >= 20) return LIGHTS.night;
  if (hour < 10) return LIGHTS.morning;
  return hour < 17 ? LIGHTS.day : LIGHTS.evening;
}
