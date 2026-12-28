import { SCENES } from "./images.ts";
import type { Lamp } from "./images.ts";
import { Slider } from "./slider.ts";
import { clamp, glow, hueRgb, kelvinRgb, read } from "./state.ts";
import type { Draft, Entity, RGB } from "./state.ts";
import { STYLE } from "./style.ts";

interface Config {
  type?: string;
  entity: string;
  name?: string;
  lamp?: Lamp;
  /** Les réglages sont ouverts au chargement. */
  expanded?: boolean;
  /** Capteur de puissance, en watts. */
  power?: string;
  scenes?: string[];
  animation?: boolean;
}
interface Hass {
  language: string;
  states: Record<string, Entity | undefined>;
  areas?: Record<string, { name: string } | undefined>;
  entities?: Record<string, { area_id?: string | null; device_id?: string | null } | undefined>;
  devices?: Record<string, { area_id?: string | null } | undefined>;
  callService(domain: string, service: string, data: object): Promise<unknown>;
}

const TEXT = {
  fr: {
    on: "Allumée", off: "Éteinte", unavailable: "Indisponible", unknown: "État inconnu", missing: "Entité introuvable",
    turnOn: "Allumer", turnOff: "Éteindre", bri: "Intensité", temp: "Température du blanc", hue: "Teinte", details: "Détails", controls: "Réglages",
    full: "Plein", dimmed: "Veilleuse", color: "Couleur", white: "Blanc", warm: "blanc chaud", neutral: "blanc neutre", cold: "blanc froid", more: "Autre teinte",
    hues: ["Rouge", "Orange", "Jaune", "Vert", "Bleu", "Violet"],
    lamps: { floor: "Lampadaire", rattan: "Suspension en rotin", pendant: "Suspension", bedside: "Lampe de chevet" },
  },
  en: {
    on: "On", off: "Off", unavailable: "Unavailable", unknown: "Unknown state", missing: "Entity not found",
    turnOn: "Turn on", turnOff: "Turn off", bri: "Brightness", temp: "White temperature", hue: "Hue", details: "Details", controls: "Controls",
    full: "Full", dimmed: "Night light", color: "Color", white: "White", warm: "warm white", neutral: "neutral white", cold: "cool white", more: "Other hue",
    hues: ["Red", "Orange", "Yellow", "Green", "Blue", "Purple"],
    lamps: { floor: "Floor lamp", rattan: "Rattan pendant", pendant: "Pendant", bedside: "Bedside lamp" },
  },
};
const words = (lang: string | undefined): (typeof TEXT)["fr"] => (!lang || lang.startsWith("fr") ? TEXT.fr : TEXT.en);

/** Blanc chaud des lampes qui n'annoncent pas leur couleur. */
const WARM: RGB = kelvinRgb(2900);
/** Écart entre deux envois pendant un glissement : les réseaux Zigbee supportent mal les rafales. */
const SEND_EVERY = 250;
/** Durée pendant laquelle le réglage demandé reste affiché, le temps que la lampe réponde. */
const HOLD = 2000;

const WHITES = [2700, 4000, 6000];
/** Dans l'ordre de TEXT.hues. */
const HUES = [0, 32, 52, 125, 210, 285];
/** Veilleuse : intensité en % et blanc très chaud, si la lampe sait le faire. */
const DIMMED = { pct: 5, kelvin: 2200 };

const icon = (d: string): string => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SPARK = icon('<path d="M12 4.5c.7 4 2.5 6 7 7.5-4.5 1.5-6.3 3.5-7 7.5-.7-4-2.5-6-7-7.5 4.5-1.5 6.3-3.5 7-7.5z"/>');
const slider = (name: string, step: number): string => `<div class="slider ${name}"><input type="range" step="${step}"></div>`;
const LIGHT = `<div class="lum"><img alt=""><div class="tint"></div></div>`;
const HTML = `<style>${STYLE}</style><ha-card>
<div class="band"><img class="day" alt=""><img class="night" alt="">${LIGHT}<button class="open"><span class="txt"><span class="l1"><span class="name"></span><span class="chip"><span class="state"></span></span></span><span class="sub"></span></span><span class="chev">${icon('<path d="m6 9.5 6 6 6-6"/>')}</span></button><button class="badge"><img class="obj" alt=""></button></div>
<div class="fold"><div class="clip"><div class="body">
<div class="main"><div class="panel"><div class="lamp"><div class="box"><div class="halo"></div><img class="obj" alt="">${LIGHT}</div></div>${slider("bri", 1)}</div>
<div><button class="pct"></button><div class="tone"></div><div class="watt">${icon('<path d="M13 3 6 13.5h5L10.5 21 18 10.5h-5z"/>')}<span></span></div>
<div class="acts"><button class="power">${icon('<path d="M12 3v9M6.6 6.6a7.6 7.6 0 1 0 10.8 0"/>')}</button><button class="pill full">${icon('<circle cx="12" cy="12" r="4"/><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1"/>')}<span></span></button><button class="pill dimmed">${icon('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>')}<span></span></button></div></div></div>
<div class="whites"><div class="t"><span></span><span class="kelvin"></span></div>${slider("temp", 50)}</div>
<div class="sw">${WHITES.map((k) => `<button data-k="${k}" style="--c:rgb(${kelvinRgb(k)})"></button>`).join("")}${HUES.map((h) => `<button data-h="${h}" style="--c:color-mix(in srgb,rgb(${hueRgb(h)}) 66%,#cbbfb4)"></button>`).join("")}<button class="more" style="--c:conic-gradient(#e55,#ec5,#5c6,#5bd,#66d,#c5c,#e55)"></button></div>
<div class="hues"><div class="t"><span></span></div>${slider("hue", 1)}</div>
<div class="scenes"></div>
</div></div></div></ha-card>`;

class FlexfrLightCard extends HTMLElement {
  private config?: Config;
  private _hass?: Hass;
  private draft: Draft = {};
  private release?: number;
  private sent = 0;
  private later?: number;
  private expanded = false;
  /** La glissière de teinte est dépliée. */
  private more = false;
  private readonly bri: Slider;
  private readonly temp: Slider;
  private readonly hue: Slider;

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = HTML;
    const make = (name: string, draft: (v: number) => Draft, data: (v: number) => object, vertical = false): Slider =>
      new Slider(this.one(`.${name}`), (v, done) => this.adjust(draft(v), data(v), done), () => this.settle(), vertical);
    this.bri = make("bri", (pct) => ({ pct }), (v) => ({ brightness_pct: v }), true);
    this.bri.input.ariaOrientation = "vertical";
    this.temp = make("temp", (kelvin) => ({ kelvin }), (v) => ({ color_temp_kelvin: v }));
    this.hue = make("hue", (hue) => ({ hue }), (v) => ({ hs_color: [v, 100] }));
    const tap = (q: string, on: (e: Event) => void): void => this.one(q).addEventListener("click", on);
    for (const q of [".badge", ".lamp", ".power"]) tap(q, () => this.toggle());
    tap(".open", () => {
      this.expanded = !this.expanded;
      this.draw();
    });
    tap(".pct", () => this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: this.config?.entity } })));
    tap(".full", () => this.adjust({ pct: 100 }, { brightness_pct: 100 }, true));
    tap(".dimmed", () => {
      const v = read(this._hass?.states[this.config!.entity]);
      const kelvin = v.whites ? clamp(DIMMED.kelvin, ...v.range) : undefined;
      this.adjust({ pct: DIMMED.pct, kelvin }, { brightness_pct: DIMMED.pct, ...(kelvin && { color_temp_kelvin: kelvin }) }, true);
    });
    tap(".sw", (e) => {
      const b = (e.target as Element).closest("button");
      if (!b) return;
      const { k, h } = b.dataset;
      if (k) this.adjust({ kelvin: +k }, { color_temp_kelvin: +k }, true);
      else if (h) this.adjust({ hue: +h }, { hs_color: [+h, 100] }, true);
      else {
        this.more = !this.more;
        this.draw();
      }
    });
    tap(".scenes", (e) => {
      const id = (e.target as Element).closest("button")?.dataset.id;
      if (id) this._hass?.callService("scene", "turn_on", { entity_id: id }).catch(() => this.settle());
    });
  }

  setConfig(config: Config): void {
    if (typeof config?.entity !== "string" || !config.entity.startsWith("light.")) throw new Error("entity : indiquez une lampe, par exemple light.salon");
    if (config.lamp !== undefined && !Object.hasOwn(SCENES, config.lamp)) throw new Error(`lamp : choisissez parmi ${Object.keys(SCENES).join(", ")}`);
    if (config.power !== undefined && typeof config.power !== "string") throw new Error("power : indiquez un capteur, par exemple sensor.salon_puissance");
    if (config.scenes !== undefined && !(Array.isArray(config.scenes) && config.scenes.every((s) => typeof s === "string"))) throw new Error("scenes : indiquez une liste de scènes");
    if (config.expanded !== this.config?.expanded) this.expanded = config.expanded === true;
    if (config.entity !== this.config?.entity) {
      this.draft = {};
      clearTimeout(this.later);
    }
    this.config = config;
    this.toggleAttribute("still", config.animation === false);
    const scene = SCENES[config.lamp ?? "floor"];
    const src = (q: string, url: string): void => this.shadowRoot!.querySelectorAll<HTMLImageElement>(q).forEach((i) => (i.src = url));
    src(".day", scene.day);
    src(".night", scene.night);
    src(".band .lum img", scene.light);
    src(".obj", scene.lamp);
    src(".box .lum img", scene.lit);
    const mask = this.one(".box .lum").style;
    mask.setProperty("-webkit-mask-image", `url("${scene.lit}")`);
    mask.setProperty("mask-image", `url("${scene.lit}")`);
    this.draw();
  }

  set hass(hass: Hass) {
    const old = this._hass;
    this._hass = hass;
    const c = this.config;
    const seen = [c?.entity, c?.power, "sun.sun", ...(c?.scenes ?? [])];
    if (!old || old.language !== hass.language || old.areas !== hass.areas || old.entities !== hass.entities || seen.some((id) => id && old.states[id] !== hass.states[id])) this.draw();
  }

  disconnectedCallback(): void {
    clearTimeout(this.release);
    clearTimeout(this.later);
    this.draft = {};
  }

  connectedCallback(): void {
    this.draw();
  }

  getCardSize(): number {
    return this.expanded ? 8 : 2;
  }

  getGridOptions(): object {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  static getStubConfig(hass: Hass): Partial<Config> {
    return { entity: Object.keys(hass.states).find((id) => id.startsWith("light.")) ?? "light.salon", lamp: "floor" };
  }

  static getConfigForm(): object {
    const t = words(document.querySelector<HTMLElement & { hass?: Hass }>("home-assistant")?.hass?.language);
    const labels: Record<string, string> =
      t === TEXT.fr
        ? { entity: "Lampe", name: "Nom affiché", lamp: "Dessin", expanded: "Réglages ouverts au départ", power: "Capteur de puissance", scenes: "Scènes", animation: "Animations" }
        : { entity: "Light", name: "Name", lamp: "Drawing", expanded: "Controls open at start", power: "Power sensor", scenes: "Scenes", animation: "Animations" };
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "light" } } },
        { name: "name", selector: { text: {} } },
        { name: "lamp", default: "floor", selector: { select: { mode: "dropdown", options: Object.entries(t.lamps).map(([value, label]) => ({ value, label })) } } },
        { name: "expanded", default: false, selector: { boolean: {} } },
        { name: "power", selector: { entity: { domain: "sensor", device_class: "power" } } },
        { name: "scenes", selector: { entity: { domain: "scene", multiple: true } } },
        { name: "animation", default: true, selector: { boolean: {} } },
      ],
      computeLabel: (s: { name: string }) => labels[s.name],
    };
  }

  private one<T extends HTMLElement>(q: string): T {
    return this.shadowRoot!.querySelector<T>(q)!;
  }

  private call(service: string, data: object = {}): void {
    // En cas de refus, Home Assistant affiche lui-même l'erreur ; la carte revient à l'état réel.
    this._hass?.callService("light", service, { entity_id: this.config!.entity, ...data }).catch(() => this.settle());
  }

  private toggle(): void {
    const v = read(this._hass?.states[this.config?.entity ?? ""]);
    if (!v.ready) return;
    clearTimeout(this.later);
    this.settle();
    this.call(v.status === "on" ? "turn_off" : "turn_on");
  }

  private adjust(draft: Draft, data: object, done: boolean): void {
    this.draft = draft;
    clearTimeout(this.release);
    clearTimeout(this.later);
    const send = (): void => {
      this.sent = Date.now();
      this.call("turn_on", data);
    };
    if (done) {
      send();
      this.release = window.setTimeout(() => this.settle(), HOLD);
    } else this.later = window.setTimeout(send, Math.max(0, this.sent + SEND_EVERY - Date.now()));
    this.draw();
  }

  /** Oublie le réglage en cours et revient à l'état réel. */
  private settle(): void {
    clearTimeout(this.release);
    clearTimeout(this.later);
    this.draft = {};
    this.draw();
  }

  private draw(): void {
    const { config: c, _hass: h } = this;
    if (!c || !h) return;
    const t = words(h.language);
    const e = h.states[c.entity];
    const v = read(e, this.draft);
    const on = v.status === "on";
    const night = h.states["sun.sun"]?.state === "below_horizon";
    const lamp = c.lamp ?? "floor";
    const num = (x: number): string => x.toLocaleString(h.language);
    const show = (q: string, on: boolean): boolean => {
      this.one(q).hidden = !on;
      return on;
    };
    const card = this.one("ha-card");
    const flags = { on, gone: !v.ready, flat: !v.dims, exp: this.expanded, live: this.bri.active || this.temp.active || this.hue.active };
    for (const [k, x] of Object.entries(flags)) card.classList.toggle(k, x);
    this.one(".band").classList.toggle("dark", night);
    // Éteinte, la lumière garde sa couleur pendant le fondu.
    if (on || !card.style.getPropertyValue("--tint")) card.style.setProperty("--tint", `rgb(${v.tint ?? WARM})`);
    this.one(".band .lum").style.opacity = String(glow(v, night));
    this.one(".box .lum").style.opacity = String(glow(v, true));
    this.one(".halo").style.opacity = String(glow(v, true) * 0.45);

    // Bandeau
    this.one(".name").textContent = c.name || e?.attributes.friendly_name || c.entity;
    const entry = h.entities?.[c.entity];
    const area = h.areas?.[entry?.area_id ?? h.devices?.[entry?.device_id ?? ""]?.area_id ?? ""]?.name;
    const wide = (text: string): HTMLElement => Object.assign(document.createElement("span"), { className: "wide", textContent: text });
    const known = on && v.dims && v.pct > 0;
    this.one(".state").replaceChildren(...(known ? [wide(`${t.on} · `), `${v.pct} %`] : [t[v.status]]));
    this.one(".sub").replaceChildren(...(area ? [area, wide(` · ${t.lamps[lamp]}`)] : [t.lamps[lamp]]));
    this.one(".open").setAttribute("aria-expanded", String(this.expanded));
    this.one(".open").title = t.controls;
    for (const q of [".badge", ".power"]) this.one(q).setAttribute("aria-label", on ? t.turnOff : t.turnOn);
    this.one<HTMLButtonElement>(".badge").disabled = !v.ready;

    // Réglages
    const pct = this.one(".pct");
    pct.classList.toggle("word", !known);
    pct.replaceChildren(...(known ? [String(v.pct), Object.assign(document.createElement("small"), { textContent: "%" })] : [t[v.status]]));
    pct.title = t.details;
    const k = v.kelvin;
    if (show(".tone", on && (v.colored || k !== undefined)))
      this.one(".tone").textContent = v.colored ? t.color : `${num(k!)} K · ${k! < 3300 ? t.warm : k! < 5000 ? t.neutral : t.cold}`;
    const watt = c.power ? h.states[c.power] : undefined;
    if (show(".watt", !!watt && watt.state !== "" && Number.isFinite(+watt.state))) this.one(".watt span").textContent = `${num(+watt!.state)} ${watt!.attributes.unit_of_measurement ?? "W"}`;
    show(".acts", v.ready);
    show(".full", v.dims);
    show(".dimmed", v.dims);
    this.one(".full span").textContent = t.full;
    this.one(".dimmed span").textContent = t.dimmed;
    show(".bri", v.dims);
    this.bri.set(on ? v.pct || undefined : undefined, 1, 100, "", !v.ready);
    this.bri.input.ariaLabel = t.bri;

    const [lo, hi] = v.range;
    show(".whites", v.ready && v.whites);
    this.one(".whites .t span").textContent = this.temp.input.ariaLabel = t.temp;
    this.one(".kelvin").textContent = on && !v.colored && k ? `${num(k)} K` : "";
    this.temp.set(on && !v.colored ? k : undefined, lo, hi, `linear-gradient(90deg,${[0, 0.25, 0.5, 0.75, 1].map((x) => `rgb(${kelvinRgb(lo + (hi - lo) * x)})`)})`, false);
    this.temp.el.style.setProperty("--dot", `rgb(${kelvinRgb(k ?? 2900)})`);

    show(".sw", v.ready && (v.whites || v.colors));
    const near = (a: number | undefined, b: number, d: number): string => String(on && a !== undefined && Math.abs(a - b) <= d);
    for (const b of this.shadowRoot!.querySelectorAll<HTMLElement>(".sw [data-k]")) {
      const x = +b.dataset.k!;
      b.hidden = !v.whites || x < lo || x > hi;
      b.ariaLabel = `${t.white} ${num(x)} K`;
      b.ariaPressed = near(v.colored ? undefined : k, x, 75);
    }
    this.shadowRoot!.querySelectorAll<HTMLElement>(".sw [data-h]").forEach((b, i) => {
      b.hidden = !v.colors;
      b.ariaLabel = t.hues[i]!;
      b.ariaPressed = near(v.hue, HUES[i]!, 3);
    });
    show(".more", v.colors);
    this.one(".more").ariaLabel = t.more;
    this.one(".more").setAttribute("aria-expanded", String(this.more));
    show(".hues", v.ready && v.colors && this.more);
    this.one(".hues .t span").textContent = this.hue.input.ariaLabel = t.hue;
    this.hue.set(on ? v.hue : undefined, 0, 359, "linear-gradient(90deg,red,#ff0,#0f0,#0ff,#00f,#f0f,red)", false);
    this.hue.el.style.setProperty("--dot", `rgb(${hueRgb(v.hue ?? 0)})`);

    // Une scène supprimée de Home Assistant n'a pas de bouton. Les boutons ne sont refaits que s'ils changent, pour garder le focus.
    const scenes = (c.scenes ?? []).filter((id) => h.states[id]).map((id): [string, string] => [id, h.states[id]!.attributes.friendly_name ?? id]);
    const key = JSON.stringify(scenes);
    const box = this.one(".scenes");
    if (box.dataset.key !== key) {
      box.dataset.key = key;
      box.replaceChildren(
        ...scenes.map(([id, name]) => {
          const b = Object.assign(document.createElement("button"), { className: "pill", innerHTML: `${SPARK}<span></span>` });
          b.dataset.id = id;
          b.lastElementChild!.textContent = name;
          return b;
        }),
      );
    }
    show(".scenes", scenes.length > 0);
  }
}

const NAME = "flexfr-light-card";
if (!customElements.get(NAME)) {
  customElements.define(NAME, FlexfrLightCard);
  const w = window as Window & { customCards?: object[] };
  (w.customCards ??= []).push({
    type: NAME,
    name: "Flexfr Light Card",
    description: "Une pièce en 3D éclairée par votre lampe.",
    preview: true,
    documentationURL: "https://github.com/FR-FVAUTIER/ha-flexfr-light-card",
  });
}
