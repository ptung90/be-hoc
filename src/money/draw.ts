import { svgEl } from "../pet/draw";
import { el } from "../ui";
import { formatMoney, type Denom } from "./notes";

/** Colours close to the real notes (design §5.7); the drawing is stylised, never a copy. */
const COLOR: Record<Denom, { base: string; deep: string }> = {
  1000: { base: "#d2ad6a", deep: "#a9844a" },
  2000: { base: "#b19a7b", deep: "#7f6a52" },
  5000: { base: "#8f8ad0", deep: "#5f5aa0" },
  10000: { base: "#e4ae52", deep: "#b8812a" },
};

/** A banknote: big value, "đồng", simple pattern; no portrait, emblem or serial number. */
export function noteEl(denom: Denom): HTMLElement {
  const c = COLOR[denom];
  const value = formatMoney(denom).replace("đ", "");
  const svg = svgEl(
    "0 0 120 56",
    "note-svg",
    `<rect x="1" y="1" width="118" height="54" rx="6" fill="${c.base}" stroke="${c.deep}" stroke-width="2"/>` +
      `<rect x="6" y="6" width="108" height="44" rx="4" fill="none" stroke="#ffffff88" stroke-width="1.5"/>` +
      `<circle cx="24" cy="28" r="14" fill="${c.deep}" opacity=".35"/>` +
      `<circle cx="24" cy="28" r="8" fill="none" stroke="#ffffffaa" stroke-width="2"/>` +
      `<path d="M10 46 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0" stroke="#ffffff55" stroke-width="2" fill="none"/>` +
      `<text x="76" y="31" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" stroke="${c.deep}" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round">${value}</text>` +
      `<text x="76" y="44" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" stroke="${c.deep}" stroke-width="2.5" paint-order="stroke">đồng</text>`,
  );
  const note = el("span", { class: "note", ariaLabel: `${value} đồng` }, svg);
  note.dataset.denom = String(denom);
  return note;
}
