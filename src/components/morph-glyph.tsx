"use client";

import { useEffect, useRef } from "react";

const count = 60;
const point = (radius: number, angle: number) => [radius * Math.cos(angle), radius * Math.sin(angle)];
const circle = Array.from({ length: count }, (_, i) => point(9, -Math.PI / 2 + i * 2 * Math.PI / count));
const cross = [[-3,-9],[3,-9],[3,-3],[9,-3],[9,3],[3,3],[3,9],[-3,9],[-3,3],[-9,3],[-9,-3],[-3,-3]];
const polygon = (sides: number, offset = 0) =>
  Array.from({ length: sides }, (_, i) => point(10, offset - Math.PI / 2 + i * 2 * Math.PI / sides));
function sample(vertices: number[][]) {
  return Array.from({ length: count }, (_, i) => {
    const index = i * vertices.length / count;
    const a = vertices[Math.floor(index)];
    const b = vertices[(Math.floor(index) + 1) % vertices.length];
    return a.map((value, axis) => value + (b[axis] - value) * (index % 1));
  });
}
const shapes: Record<string, number[][]> = {
  idle: circle, images: circle, pdfs: sample(polygon(4, Math.PI / 4)), text: sample(polygon(3)),
  textPair: sample(polygon(3)), calculator: sample(polygon(4)), video: sample(polygon(6)),
  audio: sample(polygon(6)), files: sample(polygon(6)), none: sample(cross), color: circle,
};
const coordinates = (points: number[][]) => points.map(([x,y]) => (12 + x).toFixed(2) + "," + (12 + y).toFixed(2)).join("L");
const path = (points: number[][], hole: number) =>
  "M" + coordinates(points) + "ZM" + coordinates(points.map(([x,y]) => [x * hole,y * hole])) + "Z";

export function MorphGlyph({ mode }: { mode: string }) {
  const ref = useRef<SVGPathElement>(null);
  const current = useRef({ points: circle, hole: .69 });
  useEffect(() => {
    const target = shapes[mode] ?? circle;
    const hole = mode === "idle" ? .69 : 0;
    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function tick(time: number) {
      const t = reduced.matches ? 1 : Math.min(1, (time - start) / 360);
      const blend = 1 - (1 - t) ** 3 * Math.cos(t * 5);
      const points = target.map((p, i) => p.map((value, axis) => from.points[i][axis] + (value - from.points[i][axis]) * blend));
      const opening = Math.max(0, from.hole + (hole - from.hole) * blend);
      current.current = { points, hole: opening };
      ref.current?.setAttribute("d", path(points, opening));
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    tick(start);
    return () => cancelAnimationFrame(frame);
  }, [mode]);
  return <svg aria-hidden="true" className="morph-glyph" viewBox="0 0 24 24">
    <path ref={ref} fillRule="evenodd" d={path(circle, .69)} />
  </svg>;
}
