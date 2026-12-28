import { SCENES } from "./images.ts";
import type { Lamp } from "./images.ts";
import { Slider } from "./slider.ts";
import { glow, kelvinRgb, read } from "./state.ts";
import type { Draft, Entity, RGB } from "./state.ts";

interface Config {
  type?: string;
  entity: string;
  name?: string;
  lamp?: Lamp;
  animation?: boolean;
}
interface Hass {
  language: string;
  states: Record<string, Entity | undefined>;
  callService(domain: string, service: string, data: object): Promise<unknown>;
}

const TEXT = {
  fr: { on: "Allumée", off: "Éteinte", unavailable: "Indisponible", unknown: "État inconnu", missing: "Entité introuvable", turnOn: "Allumer", turnOff: "Éteindre", bri: "Intensité", white: "Blanc", color: "Couleur", temp: "Température du blanc", hue: "Teinte", details: "Détails" },
  en: { on: "On", off: "Off", unavailable: "Unavailable", unknown: "Unknown state", missing: "Entity not found", turnOn: "Turn on", turnOff: "Turn off", bri: "Brightness", white: "White", color: "Color", temp: "White temperature", hue: "Hue", details: "Details" },
};
const words = (lang: string | undefined): (typeof TEXT)["fr"] => (!lang || lang.startsWith("fr") ? TEXT.fr : TEXT.en);

/** Blanc chaud des lampes qui n'annoncent pas leur couleur. */
const WARM: RGB = kelvinRgb(2900);
/** Écart entre deux envois pendant un glissement : les réseaux Zigbee supportent mal les rafales. */
const SEND_EVERY = 250;
/** Durée pendant laquelle le réglage demandé reste affiché, le temps que la lampe réponde. */
const HOLD = 2000;

const STYLE = `
:host{display:block;container-type:inline-size;-webkit-tap-highlight-color:transparent}
ha-card{display:block;overflow:hidden;font-family:var(--ha-font-family-body,Roboto,sans-serif)}
.pic{position:relative;aspect-ratio:13/7;overflow:hidden;isolation:isolate;cursor:pointer;background:#24263a}
.pic img{position:absolute;inset:0;width:100%;height:100%;display:block;user-select:none;-webkit-user-select:none;pointer-events:none}
.night{opacity:0;transition:opacity 1s}.dark .night{opacity:1}
.lum{position:absolute;inset:0;mix-blend-mode:screen;isolation:isolate;opacity:0;transition:opacity .9s cubic-bezier(.3,0,.4,1)}
.on .lum{transition:opacity .35s cubic-bezier(.1,.7,.3,1)}
.tint{position:absolute;inset:0;mix-blend-mode:multiply;transition:background-color .5s}
.live .lum,.live .tint{transition:none}
.gone{cursor:default}.gone img{filter:grayscale(1)}
button{font:inherit;color:inherit;border:0;padding:0;background:none;cursor:pointer}
.text{position:absolute;left:0;top:0;max-width:calc(100% - 64px);box-sizing:border-box;padding:clamp(9px,3.4cqw,18px) clamp(11px,3.8cqw,20px);text-align:start;color:#23283a;transition:color 1s}
.dark .text{color:#fff}
.name,.state{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.name{font-size:20px;line-height:1.2;font-weight:700}.state{font-size:14.5px;line-height:1.35;font-weight:500}
.power{position:absolute;right:12px;top:12px;width:44px;height:44px;border-radius:50%;background:#0c1738c0;color:#fff;display:grid;place-items:center}
.power svg{width:22px}.on .power{background:#fff;color:#0c1738}
.controls{display:grid;gap:10px;padding:12px}.row{display:flex;gap:8px}
[hidden]{display:none!important}
.mode{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center}
.mode::before{content:"";width:26px;height:26px;border-radius:50%;box-shadow:0 0 0 1px #0003}
.white::before{background:linear-gradient(135deg,#ffb46b,#fff 55%,#cfe0ff)}.color::before{background:conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)}
.mode[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--primary-text-color,#212121)}
.slider{--base:color-mix(in srgb,var(--primary-text-color,#212121) 12%,transparent);position:relative;flex:1;min-width:0;height:44px;border-radius:14px;overflow:hidden;cursor:pointer;touch-action:pan-y;background:var(--track);box-shadow:inset 0 0 0 1px #00000014}
.slider::after{content:"";position:absolute;top:10px;bottom:10px;left:calc(8px + (100% - 22px)*var(--x));width:6px;border-radius:3px;background:#fff;box-shadow:0 0 2px #000a}
.slider.empty::after{opacity:0}.slider.off{opacity:.4;cursor:default}
.slider input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}
.slider:has(:focus-visible),button:focus-visible{outline:3px solid #ffcb3d;outline-offset:2px}.text:focus-visible{outline-offset:-4px}
@container(max-width:270px){.name{font-size:16px}.state{font-size:13px}.power{right:8px;top:8px;width:40px;height:40px}.text{max-width:calc(100% - 50px)}.mode{width:36px}}
:host([still]) *{transition:none!important}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}`;

const slider = (name: string, step: number): string => `<div class="slider ${name}"><input type="range" step="${step}"></div>`;
const HTML = `<style>${STYLE}</style><ha-card><div class="pic"><img class="day" alt=""><img class="night" alt=""><div class="lum"><img class="light" alt=""><div class="tint"></div></div><button class="text"><span class="name"></span><span class="state"></span></button><button class="power"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 3v9M6.6 6.6a7.6 7.6 0 1 0 10.8 0"/></svg></button></div><div class="controls">${slider("bri", 1)}<div class="row"><button class="mode white"></button><button class="mode color"></button>${slider("temp", 50)}${slider("hue", 1)}</div></div></ha-card>`;

class FlexfrLightCard extends HTMLElement {
  private config?: Config;
  private _hass?: Hass;
  private draft: Draft = {};
  private release?: number;
  private sent = 0;
  private later?: number;
  /** Onglet choisi à la main ; sinon il suit le mode de la lampe. */
  private tab?: "white" | "color";
  private readonly bri: Slider;
  private readonly temp: Slider;
  private readonly hue: Slider;

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = HTML;
    const make = (name: string, draft: (v: number) => Draft, data: (v: number) => object): Slider =>
      new Slider(this.one(`.${name}`), (v, done) => this.adjust(draft(v), data(v), done), () => this.settle());
    this.bri = make("bri", (pct) => ({ pct }), (v) => ({ brightness_pct: v }));
    this.temp = make("temp", (kelvin) => ({ kelvin }), (v) => ({ color_temp_kelvin: v }));
    this.hue = make("hue", (hue) => ({ hue }), (v) => ({ hs_color: [v, 100] }));
    this.one(".pic").addEventListener("click", () => this.toggle());
    this.one(".text").addEventListener("click", (e) => {
      e.stopPropagation();
      this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: this.config?.entity } }));
    });
    for (const tab of ["white", "color"] as const)
      this.one(`.${tab}`).addEventListener("click", () => {
        this.tab = tab;
        this.draw();
      });
  }

  setConfig(config: Config): void {
    if (typeof config?.entity !== "string" || !config.entity.startsWith("light.")) throw new Error("entity : indiquez une lampe, par exemple light.salon");
    if (config.lamp !== undefined && !Object.hasOwn(SCENES, config.lamp)) throw new Error(`lamp : choisissez parmi ${Object.keys(SCENES).join(", ")}`);
    if (config.entity !== this.config?.entity) {
      this.tab = undefined;
      this.draft = {};
      clearTimeout(this.later);
    }
    this.config = config;
    this.toggleAttribute("still", config.animation === false);
    const scene = SCENES[config.lamp ?? "floor"];
    for (const k of ["day", "night", "light"] as const) this.one<HTMLImageElement>(`img.${k}`).src = scene[k];
    this.draw();
  }

  set hass(hass: Hass) {
    const old = this._hass;
    this._hass = hass;
    const id = this.config?.entity ?? "";
    // Passage du blanc à la couleur, ici ou ailleurs : l'onglet suit de nouveau la lampe.
    if (old && read(old.states[id]).colored !== read(hass.states[id]).colored) this.tab = undefined;
    if (!old || old.language !== hass.language || old.states[id] !== hass.states[id] || old.states["sun.sun"] !== hass.states["sun.sun"]) this.draw();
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
    return 6;
  }

  getGridOptions(): object {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  static getStubConfig(hass: Hass): Partial<Config> {
    return { entity: Object.keys(hass.states).find((id) => id.startsWith("light.")) ?? "light.salon", lamp: "floor" };
  }

  static getConfigForm(): object {
    const fr = words(document.querySelector<HTMLElement & { hass?: Hass }>("home-assistant")?.hass?.language) === TEXT.fr;
    const lamps: Record<Lamp, string> = fr
      ? { floor: "Lampadaire de salon", rattan: "Suspension en rotin", pendant: "Suspension de cuisine", bedside: "Lampe de chevet" }
      : { floor: "Floor lamp", rattan: "Rattan pendant", pendant: "Kitchen pendant", bedside: "Bedside lamp" };
    const labels: Record<string, string> = fr
      ? { entity: "Lampe", name: "Nom affiché", lamp: "Dessin", animation: "Animations" }
      : { entity: "Light", name: "Name", lamp: "Drawing", animation: "Animations" };
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "light" } } },
        { name: "name", selector: { text: {} } },
        { name: "lamp", default: "floor", selector: { select: { mode: "dropdown", options: Object.entries(lamps).map(([value, label]) => ({ value, label })) } } },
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
    const pic = this.one(".pic").classList;
    pic.toggle("dark", night);
    pic.toggle("gone", !v.ready);
    pic.toggle("on", on);
    this.one("ha-card").classList.toggle("live", this.bri.active || this.temp.active || this.hue.active);
    this.one(".lum").style.opacity = String(glow(v, night));
    // Éteinte, la couche garde sa couleur pendant le fondu.
    if (on) this.one(".tint").style.backgroundColor = `rgb(${v.tint ?? WARM})`;
    this.one(".name").textContent = c.name || e?.attributes.friendly_name || c.entity;
    this.one(".state").textContent = on && v.dims && v.pct ? `${t.on} · ${v.pct} %` : t[v.status];
    this.one(".text").title = t.details;
    const power = this.one(".power");
    power.hidden = !v.ready;
    power.setAttribute("aria-label", on ? t.turnOff : t.turnOn);

    this.one(".controls").hidden = !v.dims;
    const both = v.whites && v.colors;
    const tab = both ? (this.tab ?? (v.colored ? "color" : "white")) : v.colors ? "color" : "white";
    this.one(".row").hidden = !v.whites && !v.colors;
    for (const k of ["white", "color"] as const) {
      const b = this.one(`.${k}`);
      b.hidden = !both;
      b.setAttribute("aria-pressed", String(tab === k));
      b.setAttribute("aria-label", t[k]);
    }
    this.temp.el.hidden = tab !== "white";
    this.hue.el.hidden = tab !== "color";
    this.bri.input.ariaLabel = t.bri;
    this.temp.input.ariaLabel = t.temp;
    this.hue.input.ariaLabel = t.hue;

    const fill = v.pct >= 100 ? "100%" : `calc(11px + (100% - 22px)*var(--x))`;
    const bar = on && v.pct ? `linear-gradient(90deg,color-mix(in srgb,rgb(${v.tint ?? WARM}) 84%,#fff) ${fill},var(--base) ${fill})` : "var(--base)";
    this.bri.set(on ? v.pct || undefined : 1, 1, 100, bar, !v.ready);
    const [lo, hi] = v.range;
    const stops = [0, 0.25, 0.5, 0.75, 1].map((x) => `rgb(${kelvinRgb(lo + (hi - lo) * x)})`);
    this.temp.set(on && !v.colored ? v.kelvin : undefined, lo, hi, `linear-gradient(90deg,${stops})`, !v.ready);
    this.hue.set(on ? v.hue : undefined, 0, 359, "linear-gradient(90deg,red,#ff0,#0f0,#0ff,#00f,#f0f,red)", !v.ready);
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
