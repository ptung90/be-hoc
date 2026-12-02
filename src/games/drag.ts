/** Is the point inside the box? */
const inside = (r: DOMRect, x: number, y: number) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

/**
 * Lets `item` be dragged with a mouse or a finger (Pointer Events). On release, `onDrop` gets the
 * target under the pointer (or null); the item always slides back to its place afterwards, so an
 * accepted drop must move the item in the DOM itself. Returns a function that stops dragging.
 */
export function makeDraggable(
  item: HTMLElement,
  targets: () => HTMLElement[],
  onDrop: (target: HTMLElement | null) => boolean,
): () => void {
  item.style.touchAction = "none";
  item.classList.add("draggable");
  /** Where the drag began and which finger (or mouse) is doing it; other pointers are ignored. */
  let start: { x: number; y: number; id: number } | null = null;
  /** The pointer moved far enough to be a drag: the click that follows the release is not a tap. */
  let moved = false;
  const swallowClick = (e: Event) => {
    if (!moved) return;
    moved = false;
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const mine = (e: PointerEvent) => start !== null && e.pointerId === start.id;

  const targetAt = (x: number, y: number) => targets().find((t) => inside(t.getBoundingClientRect(), x, y)) ?? null;
  const markOver = (over: HTMLElement | null) => {
    for (const t of targets()) t.classList.toggle("drop-over", t === over);
  };

  const move = (e: PointerEvent) => {
    if (!start || !mine(e)) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) moved = true;
    item.style.transform = `translate(${e.clientX - start.x}px, ${e.clientY - start.y}px)`;
    markOver(targetAt(e.clientX, e.clientY));
  };
  const end = (e: PointerEvent | null) => {
    if (!start) return;
    start = null;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    item.classList.remove("dragging");
    markOver(null);
    if (e) onDrop(targetAt(e.clientX, e.clientY));
    item.style.transform = "";
  };
  const up = (e: PointerEvent) => {
    if (mine(e)) end(e);
  };
  const cancel = (e: PointerEvent) => {
    if (mine(e)) end(null);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || start || e.isPrimary === false) return;
    e.preventDefault();
    moved = false;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    item.classList.add("dragging");
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  };

  item.addEventListener("pointerdown", down);
  item.addEventListener("click", swallowClick, { capture: true });
  return () => {
    item.removeEventListener("pointerdown", down);
    // The click guard stays: a drop handler may detach (re-render) before the click that ends the drag arrives.
    end(null);
  };
}
