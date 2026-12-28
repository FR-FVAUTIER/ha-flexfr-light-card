import { test } from "node:test";
import assert from "node:assert/strict";
import { glow, hueRgb, kelvinRgb, read, rgbHue } from "../src/state.ts";
import type { Entity } from "../src/state.ts";

const lamp = (state: string, attributes: Entity["attributes"] = {}): Entity => ({ state, attributes });
const COLOR = ["color_temp", "hs"];

test("entité absente, indisponible ou inconnue", () => {
  assert.equal(read(undefined).status, "missing");
  assert.equal(read(undefined).ready, false);
  assert.equal(read(lamp("unavailable")).ready, false);
  assert.equal(read(lamp("unknown")).status, "unknown");
  assert.equal(read(lamp("unknown")).ready, true);
});

test("les réglages suivent ce que l'ampoule sait faire", () => {
  const can = (m: string[] | null): boolean[] => {
    const v = read(lamp("on", { supported_color_modes: m }));
    return [v.dims, v.whites, v.colors];
  };
  assert.deepEqual(can(["onoff"]), [false, false, false]);
  assert.deepEqual(can(["brightness"]), [true, false, false]);
  assert.deepEqual(can(["color_temp"]), [true, true, false]);
  assert.deepEqual(can(["xy"]), [true, false, true]);
  assert.deepEqual(can(COLOR), [true, true, true]);
  assert.deepEqual(can(null), [false, false, false]);
});

test("intensité : jamais 0 % pour une lampe allumée, et rien d'inventé", () => {
  const pct = (brightness: number | null): number => read(lamp("on", { supported_color_modes: ["brightness"], brightness })).pct;
  assert.equal(pct(1), 1);
  assert.equal(pct(128), 50);
  assert.equal(pct(255), 100);
  assert.equal(pct(null), 0);
  assert.equal(read(lamp("off", { brightness: null })).pct, 0);
});

test("le réglage en cours passe devant l'état, sauf si la lampe ne répond pas", () => {
  const off = lamp("off", { supported_color_modes: COLOR });
  assert.equal(read(off, { pct: 40 }).status, "on");
  assert.equal(read(off, { pct: 40 }).pct, 40);
  assert.equal(read(lamp("unavailable"), { pct: 40 }).status, "unavailable");
  const red = lamp("on", { supported_color_modes: COLOR, color_mode: "hs", rgb_color: [255, 0, 0], brightness: 255 });
  assert.equal(read(red).colored, true);
  assert.equal(read(red, { kelvin: 3000 }).colored, false);
  assert.deepEqual(read(red, { hue: 240 }).tint, [0, 0, 255]);
});

test("couleurs : aller et retour", () => {
  for (const h of [0, 60, 137, 240, 300, 359]) assert.ok(Math.abs(rgbHue(hueRgb(h)) - h) <= 1, String(h));
  assert.equal(rgbHue([80, 80, 80]), 0);
  for (const k of [1500, 2000, 2700, 4000, 6500, 6600, 9000]) for (const x of kelvinRgb(k)) assert.ok(x >= 0 && x <= 255, String(k));
  assert.ok(kelvinRgb(2200)[2] < kelvinRgb(6500)[2]);
});

test("la lumière suit l'intensité et s'atténue le jour", () => {
  const at = (brightness: number): Entity => lamp("on", { supported_color_modes: ["brightness"], brightness });
  assert.equal(glow(read(lamp("off")), true), 0);
  assert.ok(glow(read(at(10)), true) < glow(read(at(200)), true));
  assert.ok(glow(read(at(200)), false) < glow(read(at(200)), true));
  assert.equal(glow(read(lamp("on", { supported_color_modes: ["onoff"] })), true), 1);
});
