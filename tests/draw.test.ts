// @vitest-environment jsdom
import { noteEl } from "../src/money/draw";
import { DENOMS } from "../src/money/notes";
import { SPECIES } from "../src/pet/config";
import { eggSvg, petSvg, type Mood } from "../src/pet/draw";

const MOODS: Mood[] = ["idle", "hungry", "eating", "happy", "sleep"];

test("every species and stage draws", () => {
  for (const { id } of SPECIES) {
    for (const stage of ["baby", "young", "adult"] as const) {
      for (const mood of MOODS) {
        const svg = petSvg(id, stage, mood);
        expect(svg.tagName.toLowerCase()).toBe("svg");
        expect(svg.classList.contains("pet-svg")).toBe(true);
        expect(svg.dataset).toMatchObject({ species: id, stage, mood });
        expect(svg.querySelector(".eyes")).not.toBeNull();
        expect(svg.querySelector(".mouth")).not.toBeNull();
      }
    }
  }
});

test("stages look different from each other", () => {
  for (const { id } of SPECIES) {
    const looks = (["baby", "young", "adult"] as const).map((s) => petSvg(id, s, "idle").innerHTML);
    expect(new Set(looks).size).toBe(3);
  }
});

test("eggs differ per species", () => {
  const eggs = SPECIES.map((s) => eggSvg(s.id));
  expect(eggs.every((e) => e.classList.contains("egg-svg"))).toBe(true);
  expect(new Set(eggs.map((e) => e.outerHTML)).size).toBe(3);
});

test("banknotes show their value", () => {
  for (const d of DENOMS) expect(noteEl(d).dataset.denom).toBe(String(d));
  const five = noteEl(5000);
  expect(five.classList.contains("note")).toBe(true);
  expect(five.textContent).toContain("5.000");
  expect(five.textContent).toContain("đồng");
  expect(five.ariaLabel).toBe("5.000 đồng");
});
