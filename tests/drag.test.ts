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

test("only the finger that started the drag moves or drops the item", () => {
  const item = document.createElement("span");
  const target = document.createElement("div");
  target.getBoundingClientRect = () => box(0, 0);
  document.body.replaceChildren(item, target);
  const drops: (HTMLElement | null)[] = [];
  makeDraggable(item, () => [target], (t) => (drops.push(t), true));
  const pe = (type: string, id: number, x: number, y: number) =>
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, pointerId: id, isPrimary: id === 1 });
  item.dispatchEvent(pe("pointerdown", 1, 500, 500));
  window.dispatchEvent(pe("pointermove", 2, 50, 50)); // another finger
  expect(item.style.transform).toBe("");
  window.dispatchEvent(pe("pointerup", 2, 50, 50));
  expect(drops).toEqual([]);
  window.dispatchEvent(pe("pointermove", 1, 60, 60));
  expect(item.style.transform).toBe("translate(-440px, -440px)");
  window.dispatchEvent(pe("pointerup", 1, 60, 60));
  expect(drops).toEqual([target]);
});

test("a real drag does not also count as a click, a tap still does", () => {
  const { item } = setup();
  let clicks = 0;
  item.addEventListener("click", () => clicks++);
  item.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 500, clientY: 500, button: 0 }));
  window.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 540, clientY: 500 }));
  window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 540, clientY: 500 }));
  item.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  expect(clicks).toBe(0);
  item.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 500, clientY: 500, button: 0 }));
  window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 501, clientY: 500 }));
  item.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  expect(clicks).toBe(1);
});
