import type { Species } from "./config";
import type { Stage } from "./pet";

/** What the pet is doing; CSS animates each mood (see styles.css). */
export type Mood = "idle" | "hungry" | "eating" | "happy" | "sleep";

const NS = "http://www.w3.org/2000/svg";
export function svgEl(viewBox: string, cls: string, inner: string): SVGSVGElement {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", viewBox);
  s.setAttribute("class", cls);
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = inner;
  return s;
}

type Look = { body: string; belly: string; dark: string; cheek: string };
const LOOK: Record<Species, Look> = {
  meo: { body: "#f59a4a", belly: "#ffe2c2", dark: "#d9772a", cheek: "#ff8a8a" },
  cun: { body: "#d9a273", belly: "#f8e6cf", dark: "#8a5a3a", cheek: "#ff9a9a" },
  "khung-long": { body: "#6cc070", belly: "#e6f6c8", dark: "#3f9a4a", cheek: "#ff9aa8" },
};

/** Body size and face placement per stage, in a 120×120 box: bigger and older each stage. */
const SIZE = {
  baby: { cy: 80, rx: 26, ry: 24, eye: 4.6, dx: 9, s: 0.55 },
  young: { cy: 75, rx: 34, ry: 31, eye: 5.6, dx: 12, s: 0.8 },
  adult: { cy: 70, rx: 42, ry: 38, eye: 6.6, dx: 14, s: 1 },
} as const;

const INK = "#3b2a1a";
const f = (n: number) => n.toFixed(1);

/** A drawn pet: round body, big eyes, blush; ears, tail and extras by species and stage. */
export function petSvg(species: Species, stage: Exclude<Stage, "egg">, mood: Mood): SVGSVGElement {
  const L = LOOK[species];
  const { cy, rx, ry, eye, dx, s } = SIZE[stage];
  const cx = 60;
  const top = cy - ry;
  const eyeY = cy - ry * 0.25;
  const mouthY = cy + ry * 0.12;
  const parts: string[] = [];

  // Shadow on the grass.
  parts.push(`<ellipse cx="60" cy="${f(cy + ry + 3)}" rx="${f(rx * 0.85)}" ry="4" fill="#0002"/>`);

  // Behind the body: tail, ears that stick up, spikes.
  if (stage !== "baby") {
    if (species === "meo")
      parts.push(`<path d="M${f(cx + rx * 0.8)} ${f(cy + ry * 0.45)} Q${f(cx + rx * 1.45)} ${f(cy + ry * 0.2)} ${f(cx + rx * 1.15)} ${f(cy - ry * 0.45)}" stroke="${L.body}" stroke-width="${f(7 * s)}" fill="none" stroke-linecap="round" class="tail"/>`);
    if (species === "cun")
      parts.push(`<path d="M${f(cx + rx * 0.85)} ${f(cy + ry * 0.2)} q${f(10 * s)} ${f(-6 * s)} ${f(12 * s)} ${f(-18 * s)}" stroke="${L.body}" stroke-width="${f(8 * s)}" fill="none" stroke-linecap="round" class="tail"/>`);
    if (species === "khung-long")
      parts.push(`<path d="M${f(cx + rx * 0.7)} ${f(cy + ry * 0.15)} L${f(cx + rx + 20 * s)} ${f(cy + ry * 0.75)} L${f(cx + rx * 0.5)} ${f(cy + ry * 0.75)} Z" fill="${L.body}" class="tail"/>`);
  }
  if (species === "meo") {
    const ear = stage === "baby" ? 7 : stage === "young" ? 13 : 16;
    for (const side of [-1, 1]) {
      const bx = cx + side * rx * 0.78;
      const tipX = cx + side * rx * 0.62;
      const ix = cx + side * rx * 0.2;
      parts.push(`<path d="M${f(bx)} ${f(cy - ry * 0.4)} L${f(tipX)} ${f(top - ear)} L${f(ix)} ${f(top + ry * 0.1)} Z" fill="${L.body}"/>`);
      parts.push(`<path d="M${f(cx + side * rx * 0.68)} ${f(cy - ry * 0.48)} L${f(tipX)} ${f(top - ear * 0.55)} L${f(cx + side * rx * 0.34)} ${f(top + ry * 0.12)} Z" fill="#ffc0b0"/>`);
    }
  }
  if (species === "khung-long") {
    const n = stage === "baby" ? 3 : stage === "young" ? 4 : 5;
    const h = stage === "baby" ? 7 : stage === "young" ? 10 : 13;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.25 + (0.5 * i) / (n - 1)); // along the top of the body, left to right
      const px = cx + rx * 0.82 * Math.cos(a);
      const py = cy + ry * 0.82 * Math.sin(a);
      parts.push(`<path d="M${f(px - 5 * s - 2)} ${f(py + 3)} L${f(px)} ${f(py - h)} L${f(px + 5 * s + 2)} ${f(py + 3)} Z" fill="#f5b041"/>`);
    }
  }

  // Body and belly.
  parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${L.body}"/>`);
  parts.push(`<ellipse cx="${cx}" cy="${f(cy + ry * 0.38)}" rx="${f(rx * 0.56)}" ry="${f(ry * 0.5)}" fill="${L.belly}"/>`);
  if (species === "khung-long" && stage !== "baby")
    for (let i = 0; i < 3; i++)
      parts.push(`<path d="M${f(cx - rx * 0.32)} ${f(cy + ry * (0.22 + i * 0.18))} q${f(rx * 0.32)} 4 ${f(rx * 0.64)} 0" stroke="#cfe6a8" stroke-width="2" fill="none"/>`);

  // Floppy dog ears hang in front.
  if (species === "cun") {
    const er = stage === "baby" ? 6 : stage === "young" ? 9 : 11;
    for (const side of [-1, 1])
      parts.push(`<ellipse cx="${f(cx + side * rx * 0.82)}" cy="${f(cy - ry * 0.3)}" rx="${f(er * 0.7)}" ry="${f(er * 1.5)}" fill="${L.dark}" transform="rotate(${side * 18} ${f(cx + side * rx * 0.82)} ${f(cy - ry * 0.3)})"/>`);
    if (stage !== "baby") parts.push(`<ellipse cx="${f(cx - dx)}" cy="${f(eyeY)}" rx="${f(eye * 1.9)}" ry="${f(eye * 1.7)}" fill="${L.dark}" opacity=".45"/>`);
  }

  // Eyes: open, looking up when hungry, closed when asleep, smiling arcs when happy.
  const eyes: string[] = [];
  for (const side of [-1, 1]) {
    const ex = cx + side * dx;
    if (mood === "sleep") eyes.push(`<path d="M${f(ex - eye)} ${f(eyeY)} q${f(eye)} ${f(eye * 0.9)} ${f(eye * 2)} 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
    else if (mood === "happy") eyes.push(`<path d="M${f(ex - eye)} ${f(eyeY + 1)} q${f(eye)} ${f(-eye * 1.3)} ${f(eye * 2)} 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
    else {
      const up = mood === "hungry" ? -eye * 0.35 : 0;
      eyes.push(`<circle cx="${f(ex)}" cy="${f(eyeY)}" r="${f(eye)}" fill="${INK}"/>`);
      eyes.push(`<circle cx="${f(ex + eye * 0.3)}" cy="${f(eyeY - eye * 0.35 + up)}" r="${f(eye * 0.36)}" fill="#fff"/>`);
    }
  }
  parts.push(`<g class="eyes">${eyes.join("")}</g>`);

  // Blush.
  for (const side of [-1, 1])
    parts.push(`<ellipse cx="${f(cx + side * (dx + eye * 1.6))}" cy="${f(mouthY - 1)}" rx="${f(eye * 0.9)}" ry="${f(eye * 0.6)}" fill="${L.cheek}" opacity="${mood === "happy" ? 0.85 : 0.55}"/>`);

  // Whiskers on the older cat.
  if (species === "meo" && stage !== "baby")
    for (const side of [-1, 1])
      for (const k of [-1, 1])
        parts.push(`<path d="M${f(cx + side * dx * 0.9)} ${f(mouthY + k * 1.5)} l${f(side * 11 * s)} ${f(k * 2.5)}" stroke="${L.dark}" stroke-width="1.2" stroke-linecap="round"/>`);

  // Mouth by mood.
  const m = eye * 0.9;
  const mouth =
    mood === "eating"
      ? `<ellipse cx="${cx}" cy="${f(mouthY + 1)}" rx="${f(m)}" ry="${f(m * 0.8)}" fill="#7a2e2e"/>`
      : mood === "hungry"
        ? `<circle cx="${cx}" cy="${f(mouthY + 1)}" r="${f(m * 0.45)}" fill="#7a2e2e"/>`
        : mood === "happy"
          ? `<path d="M${f(cx - m * 1.2)} ${f(mouthY - 1)} q${f(m * 1.2)} ${f(m * 1.8)} ${f(m * 2.4)} 0 Z" fill="#7a2e2e"/>`
          : mood === "sleep"
            ? `<path d="M${f(cx - m * 0.5)} ${f(mouthY + 1)} h${f(m)}" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`
            : `<path d="M${f(cx - m)} ${f(mouthY)} q${f(m)} ${f(m)} ${f(m * 2)} 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  parts.push(`<g class="mouth">${mouth}</g>`);

  // Grown-up extras.
  if (stage === "adult") {
    if (species === "meo") {
      const bx = cx - rx * 0.45;
      const by = top + 6;
      parts.push(`<g class="extra"><path d="M${f(bx)} ${f(by)} l-10 -7 v14 Z M${f(bx)} ${f(by)} l10 -7 v14 Z" fill="#e85d75"/><circle cx="${f(bx)}" cy="${f(by)}" r="3.2" fill="#c6405a"/></g>`);
    }
    if (species === "cun")
      parts.push(`<g class="extra"><path d="M${f(cx - 16)} ${f(mouthY + 9)} h32 l-16 15 Z" fill="#e04848"/><circle cx="${f(cx - 6)}" cy="${f(mouthY + 13)}" r="1.6" fill="#fff"/><circle cx="${f(cx + 5)}" cy="${f(mouthY + 12)}" r="1.6" fill="#fff"/><circle cx="${cx}" cy="${f(mouthY + 18)}" r="1.6" fill="#fff"/></g>`);
    if (species === "khung-long") {
      const fx = cx + rx * 0.35;
      const fy = top + 7;
      const petals = [0, 72, 144, 216, 288]
        .map((a) => `<circle cx="${f(fx + 5 * Math.cos((a * Math.PI) / 180))}" cy="${f(fy + 5 * Math.sin((a * Math.PI) / 180))}" r="3.6" fill="#ff8fc7"/>`)
        .join("");
      parts.push(`<g class="extra">${petals}<circle cx="${f(fx)}" cy="${f(fy)}" r="3" fill="#ffd23f"/></g>`);
    }
  }

  if (mood === "sleep") parts.push(`<text class="zzz" x="${f(cx + rx * 0.7)}" y="${f(top + 2)}" font-size="14" font-weight="700" fill="#6c7bd8">z z z</text>`);

  const svg = svgEl("0 0 120 120", "pet-svg", parts.join(""));
  svg.dataset.species = species;
  svg.dataset.stage = stage;
  svg.dataset.mood = mood;
  return svg;
}

const EGG: Record<Species, { shell: string; line: string; mark: string }> = {
  meo: { shell: "#fff3d6", line: "#e8c98f", mark: `<circle cx="28" cy="44" r="6" fill="#f7b267"/><circle cx="52" cy="62" r="8" fill="#f7b267"/><circle cx="47" cy="30" r="4" fill="#f7b267"/><circle cx="30" cy="72" r="4" fill="#f7b267"/>` },
  cun: { shell: "#e2f1ff", line: "#9cc8ec", mark: `<ellipse cx="30" cy="40" rx="7" ry="5" fill="#8a5a3a" opacity=".7"/><ellipse cx="52" cy="58" rx="6" ry="8" fill="#8a5a3a" opacity=".7"/><ellipse cx="34" cy="74" rx="5" ry="4" fill="#8a5a3a" opacity=".7"/>` },
  "khung-long": { shell: "#e3f7d4", line: "#9ccf86", mark: `<path d="M12 54 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8" stroke="#4fae4a" stroke-width="5" fill="none" stroke-linejoin="round"/><circle cx="40" cy="30" r="4" fill="#4fae4a"/>` },
};

/** A closed egg; each species has its own shell (the child does not know which pet is inside). */
export function eggSvg(species: Species): SVGSVGElement {
  const e = EGG[species];
  const svg = svgEl(
    "0 0 80 100",
    "egg-svg",
    `<ellipse cx="40" cy="96" rx="22" ry="3.5" fill="#0002"/>` +
      `<clipPath id="egg-${species}"><ellipse cx="40" cy="54" rx="29" ry="39"/></clipPath>` +
      `<ellipse cx="40" cy="54" rx="29" ry="39" fill="${e.shell}"/>` +
      `<g clip-path="url(#egg-${species})">${e.mark}</g>` +
      `<ellipse cx="40" cy="54" rx="29" ry="39" fill="none" stroke="${e.line}" stroke-width="2.5"/>` +
      `<ellipse cx="30" cy="34" rx="6" ry="9" fill="#fff" opacity=".6"/>`,
  );
  svg.dataset.species = species;
  return svg;
}
