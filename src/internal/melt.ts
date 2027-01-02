import { useEffect, useRef, type RefObject } from "react";

import { useLayout } from "./layout";
import { flat, type Lens } from "./lens";
import { createOpticLens, drawsWhole, roundness, type Drop } from "./optics";
import { findBackdrop, GLASS, glassUnder, onBackdropChange, onMoved, standsWithin } from "./refraction";

// Pieces of glass that run into each other as they near, as drops of water
// do, are one glass: a sheet under them all, whose shape is a smooth minimum
// of the distances to each. Over a picture, a video or a canvas the sheet is
// drawn to that shape, bent at its rim all the way round (see optics.ts).
// Over anything else there's nothing to read, and it frosts the page through
// an outline of the same shape, traced here.

/** A drop's box, from the sheet's corner, in px. */
export interface Pool {
  x: number;
  y: number;
  width: number;
  height: number;
  /** The radius of its corners. */
  radius: number;
  melt: number;
}

/** How far outside the pools a point is, as the shader has it (see `melted`, in optics.ts). */
export function outside(pools: readonly Pool[], x: number, y: number): number {
  let away = 1e5;
  for (const { x: left, y: top, width, height, radius: r, melt } of pools) {
    const across = Math.abs(x - left - width / 2) - width / 2 + r;
    const down = Math.abs(y - top - height / 2) - height / 2 + r;
    const past = Math.max(across, 0);
    const under = Math.max(down, 0);
    // Not Math.hypot, which is many times slower: an outline asks this thousands of times a frame.
    const next = Math.sqrt(past * past + under * under) + Math.min(Math.max(across, down), 0) - r;
    const k = Math.max(melt, 0.001);
    const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (next - away)) / k));
    away = next + (away - next) * h - k * h * (1 - h);
  }
  return away;
}

/** Where the page asks for no clear glass, what's drawn is hidden (see .lg-drawn), and the traced shape shows. */
const SOLID = "(prefers-reduced-transparency: reduce), (prefers-contrast: more)";

/** Where `at` goes from within to without, between `inner` and `outer`. */
function crossing(at: (value: number) => number, inner: number, outer: number): number {
  for (let i = 0; i < 12; i++) {
    const middle = (inner + outer) / 2;
    if (at(middle) < 0) inner = middle;
    else outer = middle;
  }
  return (inner + outer) / 2;
}

/**
 * The outline of pools in a row, as an SVG path: one closed shape for each
 * run of them that has melted into one. The middle line of the lowest of
 * them passes through them all, and the outline is found a column at a time,
 * up from that line and down.
 */
export function outline(pools: readonly Pool[]): string {
  if (!pools.length) return "";
  const least = pools.reduce((least, pool) => (pool.height < least.height ? pool : least));
  const middle = least.y + least.height / 2;
  const spill = Math.max(...pools.map(({ melt }) => melt)) + 1;
  const above = middle - Math.min(...pools.map(({ y }) => y)) + spill;
  const below = Math.max(...pools.map(({ y, height }) => y + height)) - middle + spill;
  const from = Math.min(...pools.map(({ x }) => x)) - 1;
  const to = Math.max(...pools.map(({ x, width }) => x + width)) + 1;
  const along = (x: number) => outside(pools, x, middle);
  type Column = [x: number, up: number, down: number];
  // Between its corners, and out of reach of the rest, a pool's own edges are the outline: most of a long one's.
  const runs = pools
    .map((pool) => {
      let left = pool.x + pool.radius;
      let right = pool.x + pool.width - pool.radius;
      for (const other of pools) {
        if (other === pool) continue;
        if (other.x + other.width / 2 < pool.x + pool.width / 2) left = Math.max(left, other.x + other.width + spill);
        else right = Math.min(right, other.x - spill);
      }
      return { left, right, up: middle - pool.y, down: pool.y + pool.height - middle };
    })
    .filter(({ left, right }) => right > left);
  const runAt = (x: number) => runs.find(({ left, right }) => x >= left && x <= right);
  const column = (x: number): Column => {
    const run = runAt(x);
    if (run) return [x, run.up, run.down];
    return [
      x,
      crossing((up) => outside(pools, x, middle - up), 0, above),
      crossing((down) => outside(pools, x, middle + down), 0, below),
    ];
  };
  // Where the outline turns steep, as by the side of a tall pool, with more columns between.
  const between = (a: Column, b: Column, depth: number): Column[] => {
    if (!depth || b[0] - a[0] < 0.05 || Math.max(Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])) < 2) return [b];
    const half = column((a[0] + b[0]) / 2);
    return [...between(a, half, depth - 1), ...between(half, b, depth - 1)];
  };
  const point = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const shapes: string[] = [];
  let start: number | null = null;
  for (let x = from; x <= to + 1; x++) {
    const within = x <= to && along(x) < 0;
    if (within && start === null) start = crossing(along, x, x - 1);
    // Glass all along a run: on to its last whole step.
    if (within) x += Math.floor(Math.max(0, (runAt(x)?.right ?? x) - x));
    if (within || start === null) continue;
    const end = crossing(along, x - 1, x);
    // Closer together at either end, where the outline turns straight up.
    const turn = Math.min(least.height / 2, (end - start) / 2);
    const at: number[] = [];
    for (let i = 1; i <= 16; i++) at.push(start + turn * (1 - Math.cos((i / 16) * (Math.PI / 2))));
    for (let x = start + turn + 2; x < end - turn; x += 2) {
      at.push(x);
      // A run is one straight line: on to its last whole step.
      const steps = Math.floor((Math.min(runAt(x)?.right ?? x, end - turn - 0.01) - x) / 2);
      if (steps > 0) at.push((x += steps * 2));
    }
    for (let i = 16; i >= 1; i--) at.push(end - turn * (1 - Math.cos((i / 16) * (Math.PI / 2))));
    const columns: Column[] = [];
    let last: Column = [start, 0, 0];
    for (const x of at) {
      columns.push(...between(last, column(x), 7));
      last = columns.at(-1)!;
    }
    const over = columns.map(([x, up]) => point(x, middle - up));
    const under = columns.map(([x, , down]) => point(x, middle + down)).reverse();
    shapes.push(`M${point(start, middle)}L${over.join("L")}L${point(end, middle)}L${under.join("L")}Z`);
    start = null;
  }
  return shapes.join("");
}

/**
 * Makes `ref`, a sheet under its `drops`, their glass. It holds the
 * frost (`.lg-melt-frost`) and the face (the paths of `.lg-melt-face`) it has where
 * it isn't drawn. `trace` is given what to call once the drops have moved.
 */
export function useMelt(ref: RefObject<HTMLElement | null>, drops: () => readonly Drop[], trace: RefObject<() => void>): void {
  const refit = useRef(() => {});
  useLayout(() => {
    const sheet = ref.current;
    if (!sheet) return;
    const frost = sheet.querySelector<HTMLElement>(".lg-melt-frost")!;
    const faces = sheet.querySelectorAll(".lg-melt-face > path");
    let lens: Lens | null = null;
    let source: HTMLElement | null = null;
    let drawn = "";
    const solid = matchMedia(SOLID);

    const draw = () => {
      // Drawn, it follows its drops by itself.
      if (sheet.hasAttribute("data-drawn") && !solid.matches) return;
      const at = sheet.getBoundingClientRect();
      if (!at.width) return;
      // The page may show it scaled: the outline is in its own px.
      const unit = sheet.offsetWidth / at.width;
      const path = outline(
        drops().map((drop) => {
          const { x, y, width, height } = drop.element.getBoundingClientRect();
          return {
            x: (x - at.x) * unit,
            y: (y - at.y) * unit,
            width: width * unit,
            height: height * unit,
            radius: roundness(drop, width, height) * unit,
            melt: drop.melt,
          };
        }),
      );
      if (path === drawn) return;
      drawn = path;
      faces.forEach((face) => face.setAttribute("d", path));
      frost.style.clipPath = `path("${path}")`;
    };
    trace.current = draw;
    refit.current = () => (lens ? lens.refit() : draw());

    // A picture from another origin can't be read: it's frosted, as the page is.
    const instead = (): Lens => ({ setActive: (on) => on && draw(), update() {}, refit: draw, destroy() {} });
    let stood = "";
    const find = () => {
      sheet.toggleAttribute("data-within", !!glassUnder(sheet));
      const found = flat(sheet) || sheet.hasAttribute("data-within") || sheet.closest("dialog[data-over]") ? null : findBackdrop(sheet);
      if (found !== source) {
        lens?.destroy();
        source = found;
        lens = found && drawsWhole(found) ? createOpticLens(sheet, found, GLASS, { drops, instead }) : null;
        lens?.setActive(true);
      }
      draw();
    };
    find();
    solid.addEventListener("change", draw);
    // No longer drawn, as when the page loses its GPU, it's traced as it now stands.
    const undrawn = new MutationObserver(draw);
    undrawn.observe(sheet, { attributeFilter: ["data-drawn"] });
    const stops = [
      () => solid.removeEventListener("change", draw),
      () => undrawn.disconnect(),
      onBackdropChange(find),
      // It, or what it's over, may be moved from the other without a word.
      onMoved(() => {
        const { x, y, width, height } = sheet.getBoundingClientRect();
        const box = source?.getBoundingClientRect();
        const now = [x, y, width, height, box?.x, box?.y, box?.width, box?.height].join();
        if (now === stood) return;
        stood = now;
        // Still over what it was, it has nothing else to look for.
        if (source && standsWithin(sheet.getBoundingClientRect(), source)) draw();
        else find();
      }),
    ];
    return () => {
      stops.forEach((stop) => stop());
      lens?.destroy();
      trace.current = refit.current = () => {};
    };
  }, [ref, drops, trace]);
  // After every render: its settings may have changed.
  useEffect(() => refit.current());
}
