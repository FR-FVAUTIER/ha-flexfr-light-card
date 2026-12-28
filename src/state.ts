export type RGB = [number, number, number];
export interface Entity {
  state: string;
  attributes: {
    friendly_name?: string;
    unit_of_measurement?: string;
    supported_color_modes?: string[] | null;
    color_mode?: string | null;
    brightness?: number | null;
    color_temp_kelvin?: number | null;
    min_color_temp_kelvin?: number | null;
    max_color_temp_kelvin?: number | null;
    rgb_color?: RGB | null;
  };
}
/** Réglage en cours sous le doigt, montré avant la réponse de la lampe. */
export interface Draft {
  pct?: number;
  kelvin?: number;
  hue?: number;
}
export interface View {
  status: "missing" | "unavailable" | "unknown" | "on" | "off";
  /** La lampe répond et peut être commandée. */
  ready: boolean;
  dims: boolean;
  whites: boolean;
  colors: boolean;
  /** Intensité de 1 à 100, 0 si elle n'est pas connue ou si la lampe est éteinte. */
  pct: number;
  kelvin?: number;
  hue?: number;
  range: [number, number];
  tint?: RGB;
  /** La lampe éclaire en couleur, pas en blanc. */
  colored: boolean;
}

const COLORS = ["hs", "xy", "rgb", "rgbw", "rgbww"];

export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** Couleur d'un blanc en kelvins (approximation de Tanner Helland). */
export const kelvinRgb = (k: number): RGB => {
  const t = k / 100;
  const c = (x: number): number => Math.round(clamp(x, 0, 255));
  return [
    c(t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332),
    c(t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * (t - 60) ** -0.0755),
    c(t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305),
  ];
};

export const hueRgb = (h: number): RGB => {
  const f = (n: number): number => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (1 - clamp(Math.min(k, 4 - k), 0, 1)));
  };
  return [f(5), f(3), f(1)];
};

export const rgbHue = ([r, g, b]: RGB): number => {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (!d) return 0;
  return Math.round(60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360;
};

/** Ce que la carte montre pour l'état d'une lampe, réglage en cours compris. */
export const read = (e: Entity | undefined, draft: Draft = {}): View => {
  const a = e?.attributes ?? {};
  const modes = a.supported_color_modes ?? [];
  const status = !e ? "missing" : e.state === "on" || e.state === "off" || e.state === "unavailable" ? e.state : "unknown";
  const ready = status !== "missing" && status !== "unavailable";
  const drafting = ready && (draft.pct ?? draft.kelvin ?? draft.hue) !== undefined;
  const on = status === "on" || drafting;
  const kelvin = draft.kelvin ?? (draft.hue === undefined ? (a.color_temp_kelvin ?? undefined) : undefined);
  const colored = draft.hue !== undefined || (draft.kelvin === undefined && COLORS.includes(a.color_mode ?? ""));
  const tint = !on
    ? undefined
    : draft.hue !== undefined
      ? hueRgb(draft.hue)
      : colored && a.rgb_color
        ? a.rgb_color
        : kelvin
          ? kelvinRgb(kelvin)
          : undefined;
  return {
    status: on ? "on" : status,
    ready,
    dims: modes.some((m) => m !== "onoff" && m !== "unknown"),
    whites: modes.includes("color_temp"),
    colors: modes.some((m) => COLORS.includes(m)),
    pct: !on ? 0 : (draft.pct ?? (a.brightness ? Math.max(1, Math.round(a.brightness / 2.55)) : 0)),
    kelvin,
    hue: draft.hue ?? (colored && a.rgb_color ? rgbHue(a.rgb_color) : undefined),
    range: [a.min_color_temp_kelvin ?? 2000, a.max_color_temp_kelvin ?? 6500],
    tint,
    colored,
  };
};

/** Opacité de la couche de lumière : une lampe à 1 % reste visible, et le jour l'atténue. */
export const glow = (v: View, night: boolean): number =>
  v.status !== "on" ? 0 : (v.dims && v.pct ? 0.25 + 0.0075 * v.pct : 1) * (night ? 1 : 0.8);
