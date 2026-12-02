import "./styles.css";
import { defaultStore } from "./store";
import { defaultSpeech, applyVoiceUi } from "./speech";
import { parseHash, toHash, resolveRoute, type Route } from "./router";
import type { Cleanup, Deps } from "./ui";
import { renderChildren } from "./screens/children";
import { renderMenu } from "./screens/menu";
import { renderLesson } from "./screens/lesson";
import { renderPlay } from "./screens/play";
import { renderHome } from "./screens/home";
import { renderShop } from "./screens/shop";
import { dayKey } from "./pet/pet";
import { el, header } from "./ui";

const root = document.getElementById("app")!;
const store = defaultStore();
const speech = defaultSpeech();
speech.setEnabled(store.soundOn());

const deps: Deps = {
  store,
  speech,
  navigate: (r: Route) => {
    location.hash = toHash(r);
  },
  now: () => performance.now(),
  wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  rng: Math.random,
  coarse: () => window.matchMedia?.("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches,
  today: () => dayKey(new Date()),
};

// Browsers only allow sound after a user gesture.
for (const type of ["click", "touchend", "keydown"]) {
  window.addEventListener(type, () => speech.unlock(), { capture: true });
}

let cleanup: Cleanup;

function render() {
  if (typeof cleanup === "function") cleanup();
  cleanup = undefined;
  speech.cancel();
  const asked = parseHash(location.hash);
  const r = resolveRoute(asked, store);
  if (toHash(r) !== toHash(asked) && location.hash !== "") {
    history.replaceState(null, "", toHash(r));
  }
  switch (r.name) {
    case "children": return renderChildren(root, deps);
    case "grades":
    case "subjects":
    case "lessons": return renderMenu(root, deps, r);
    case "lesson": return renderLesson(root, deps, r);
    case "play": cleanup = renderPlay(root, deps, r); return;
    case "home": cleanup = renderHome(root, deps, r); return;
    case "shop": cleanup = renderShop(root, deps, r); return;
    case "parent":
    case "join":
      root.replaceChildren(header("Sắp có", () => deps.navigate({ name: "children" })), el("main", { class: "page" }));
      return;
  }
}

void speech.available().then((ok) => applyVoiceUi(document.body, ok));

window.addEventListener("hashchange", render);
render();
