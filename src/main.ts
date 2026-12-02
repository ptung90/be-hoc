import "./styles.css";
import { browserStorage, createStore } from "./store";
import { defaultSpeech, applyVoiceUi } from "./speech";
import { parseHash, toHash, resolveRoute, type Route } from "./router";
import type { Cleanup, Deps } from "./ui";
import { renderChildren } from "./screens/children";
import { renderMenu } from "./screens/menu";
import { renderLesson } from "./screens/lesson";
import { renderPlay } from "./screens/play";
import { renderHome } from "./screens/home";
import { renderShop } from "./screens/shop";
import { renderParent } from "./screens/parent";
import { renderJoin } from "./screens/join";
import { dayKey } from "./pet/pet";
import { FIREBASE_CONFIG } from "./sync/firebase-config";
import { firestoreRemote } from "./sync/firestore-remote";
import { savedFamily } from "./sync/family";

const root = document.getElementById("app")!;
const storage = browserStorage();
const store = createStore(storage);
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
  family: { factory: FIREBASE_CONFIG ? firestoreRemote(FIREBASE_CONFIG) : null, storage },
};

// In a family: keep what is played before Firebase has loaded, then stay in sync.
const familyCode = savedFamily(storage);
if (deps.family.factory && familyCode) {
  const factory = deps.family.factory;
  store.awaitRemote();
  // Until it connects, changes wait in the store's outbox; try again when the network or the tab comes back.
  let connecting = false;
  const connect = () => {
    if (connecting) return;
    connecting = true;
    factory(familyCode).then(
      (r) => {
        store.attach(r);
        window.removeEventListener("online", connect);
        document.removeEventListener("visibilitychange", connect);
      },
      (e) => {
        console.warn("sync", e);
        connecting = false;
      },
    );
  };
  window.addEventListener("online", connect);
  document.addEventListener("visibilitychange", connect);
  connect();
}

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
    case "parent": cleanup = renderParent(root, deps); return;
    case "join": cleanup = renderJoin(root, deps, r); return;
  }
}

/**
 * Another device changed the family's data: draw the screen again, silently. Never in the middle of
 * a round, a drag, notes on the shop tray, or typing; then try again a little later.
 */
let retry: ReturnType<typeof setTimeout> | undefined;
function quietRender() {
  clearTimeout(retry);
  if (parseHash(location.hash).name === "play") return;
  const active = document.activeElement;
  if (document.querySelector(".dragging, .tray .note") || active instanceof HTMLInputElement) {
    retry = setTimeout(quietRender, 1000);
    return;
  }
  speech.setEnabled(false);
  render();
  speech.setEnabled(store.soundOn());
}
store.subscribe(quietRender);

void speech.available().then((ok) => applyVoiceUi(document.body, ok));

window.addEventListener("hashchange", render);
render();
