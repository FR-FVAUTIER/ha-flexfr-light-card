import { clamp } from "./state.ts";

/** Demi-largeur du curseur, en px : le doigt garde le curseur sous lui jusqu'aux bords. */
const R = 11;
/** Marge du trait vertical, en px, en haut et en bas. */
const END = 14;
const SLOP = 5;

/**
 * Glissière tactile. L'<input> garde le clavier et les lecteurs d'écran, mais iOS n'y accepte que le
 * glissement du curseur : les gestes sont donc lus ici. Un défilement vertical de la page ne change
 * rien aux glissières horizontales.
 */
export class Slider {
  readonly input: HTMLInputElement;
  /** Un geste est en cours. */
  active = false;
  private start?: { id: number; at: number };

  constructor(
    readonly el: HTMLElement,
    private readonly on: (value: number, done: boolean) => void,
    private readonly cancelled: () => void,
    /** Le minimum est en bas. */
    private readonly vertical = false,
  ) {
    this.input = el.querySelector("input")!;
    this.input.addEventListener("input", () => this.on(+this.input.value, true));
    el.addEventListener("pointerdown", (e) => {
      if (this.input.disabled || e.button || this.start) return;
      this.start = { id: e.pointerId, at: this.along(e) };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.start?.id || (!this.active && Math.abs(this.along(e) - this.start.at) < SLOP)) return;
      this.active = true;
      this.on(this.at(e), false);
    });
    el.addEventListener("pointerup", (e) => {
      if (e.pointerId !== this.start?.id) return;
      this.end();
      this.on(this.at(e), true);
    });
    el.addEventListener("pointercancel", (e) => {
      if (e.pointerId !== this.start?.id) return;
      const moved = this.active;
      this.end();
      if (moved) this.cancelled();
    });
  }

  private end(): void {
    this.start = undefined;
    this.active = false;
  }

  private along(e: PointerEvent): number {
    return this.vertical ? -e.clientY : e.clientX;
  }

  private at(e: PointerEvent): number {
    const b = this.el.getBoundingClientRect();
    const { min, max, step } = this.input;
    const v = +min + clamp(this.vertical ? (b.bottom - e.clientY - END) / (b.height - 2 * END) : (e.clientX - b.left - R) / (b.width - 2 * R), 0, 1) * (+max - +min);
    return clamp(+min + Math.round((v - +min) / +step) * +step, +min, +max);
  }

  /** `value` absent : la valeur n'est pas connue, le curseur disparaît. */
  set(value: number | undefined, min: number, max: number, track: string, disabled: boolean): void {
    Object.assign(this.input, { min: String(min), max: String(max), disabled });
    if (value !== undefined) this.input.value = String(value);
    this.el.classList.toggle("empty", value === undefined);
    this.el.classList.toggle("off", disabled);
    this.el.style.setProperty("--x", String(value === undefined ? 0 : clamp((value - min) / (max - min || 1), 0, 1)));
    this.el.style.setProperty("--track", track);
  }
}
