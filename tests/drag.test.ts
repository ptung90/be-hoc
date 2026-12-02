// @vitest-environment jsdom
import { makeDraggable } from "../src/games/drag";

const box = (x: number, y: number) =>
  ({ left: x, top: y, right: x + 100, bottom: y + 100, width: 100, height: 100, x, y, toJSON() {} }) as DOMRect;

function setup(accept = true) {
  const item = document.createElement("span");
  const target = document.createElement("div");
  target.getBoundingClientRect = () => box(0, 0);
  document.body.replaceChildren(item, target);
  const drops: (HTMLElement | null)[] = [];
  const detach = makeDraggable(item, () => [target], (t) => {
    drops.push(t);
    return accept && t !== null;
  });
  const drag = (x: number, y: number) => {
    item.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 500, clientY: 500, button: 0 }));
    item.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: x, clientY: y }));
    expect(item.style.transform).toBe(`translate(${x - 500}px, ${y - 500}px)`);
    item.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: x, clientY: y }));
  };
  return { item, target, drops, drag, detach };
}

test("dropping over the target reports it", () => {
  const { drops, drag } = setup();
  drag(50, 50);
  expect(drops.map((d) => d?.tagName)).toEqual(["DIV"]);
});

test("dropping elsewhere reports null and the item goes back", () => {
  const { item, drops, drag } = setup();
  drag(500 + 200, 500 + 200);
  expect(drops).toEqual([null]);
  expect(item.style.transform).toBe("");
});

test("a refused drop also sends the item back", () => {
  const { item, drag } = setup(false);
  drag(50, 50);
  expect(item.style.transform).toBe("");
});

test("the item can be dragged by touch, and detach stops it", () => {
  const { item, drops, detach } = setup();
  expect(item.style.touchAction).toBe("none");
  detach();
  item.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 500, clientY: 500, button: 0 }));
  item.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 50, clientY: 50 }));
  expect(drops).toEqual([]);
});
