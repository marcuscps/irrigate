import type { AreaShape } from "./types";

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function shapeBounds(shape: AreaShape): Bounds {
  if (shape.type === "rect") {
    const rotation = ((shape.rotation_deg ?? 0) * Math.PI) / 180;
    if (Math.abs(shape.rotation_deg ?? 0) < 1e-9) {
      return {
        minX: Math.min(shape.x, shape.x + shape.width),
        minY: Math.min(shape.y, shape.y + shape.height),
        maxX: Math.max(shape.x, shape.x + shape.width),
        maxY: Math.max(shape.y, shape.y + shape.height),
      };
    }
    const centerX = shape.x + shape.width / 2;
    const centerY = shape.y + shape.height / 2;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const corners: [number, number][] = [
      [shape.x, shape.y],
      [shape.x + shape.width, shape.y],
      [shape.x + shape.width, shape.y + shape.height],
      [shape.x, shape.y + shape.height],
    ];
    const rotated = corners.map(([x, y]) => {
      const dx = x - centerX;
      const dy = y - centerY;
      return [centerX + dx * cos - dy * sin, centerY + dx * sin + dy * cos];
    });
    const xs = rotated.map(([x]) => x);
    const ys = rotated.map(([, y]) => y);
    return {
      minX: Math.min(...xs),
      minY: Math.min(...ys),
      maxX: Math.max(...xs),
      maxY: Math.max(...ys),
    };
  }
  if (shape.type === "circle") {
    const sweep = Math.max(0, Math.min(360, shape.sweep_deg ?? 360));
    if (sweep >= 359.999) {
      return {
        minX: shape.x - shape.radius,
        minY: shape.y - shape.radius,
        maxX: shape.x + shape.radius,
        maxY: shape.y + shape.radius,
      };
    }
    const az = shape.azimuth_deg ?? 0;
    const start = az - sweep / 2;
    const pointAt = (angleDeg: number): [number, number] => {
      const radians = (angleDeg * Math.PI) / 180;
      return [
        shape.x + shape.radius * Math.sin(radians),
        shape.y - shape.radius * Math.cos(radians),
      ];
    };
    const points: [number, number][] = [[shape.x, shape.y], pointAt(start), pointAt(start + sweep)];
    for (const cardinal of [0, 90, 180, 270]) {
      const offset = (((cardinal - start) % 360) + 360) % 360;
      if (offset <= sweep) {
        points.push(pointAt(cardinal));
      }
    }
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    return {
      minX: Math.min(...xs),
      minY: Math.min(...ys),
      maxX: Math.max(...xs),
      maxY: Math.max(...ys),
    };
  }
  const xs = shape.points.map(([x]) => x);
  const ys = shape.points.map(([, y]) => y);
  if (xs.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

export function mergeBounds(current: Bounds | null, next: Bounds): Bounds {
  if (current === null) {
    return { ...next };
  }
  return {
    minX: Math.min(current.minX, next.minX),
    minY: Math.min(current.minY, next.minY),
    maxX: Math.max(current.maxX, next.maxX),
    maxY: Math.max(current.maxY, next.maxY),
  };
}

export function expandBounds(bounds: Bounds, margin: number): Bounds {
  return {
    minX: bounds.minX - margin,
    minY: bounds.minY - margin,
    maxX: bounds.maxX + margin,
    maxY: bounds.maxY + margin,
  };
}

export interface Point2 {
  x: number;
  y: number;
}

/**
 * Build an SVG sector path.
 *
 * Azimuth 0 points north (negative y), angles increase clockwise, matching
 * the convention used by the backend schema.
 */
export function sectorPath(
  x: number,
  y: number,
  radius: number,
  sweepDeg: number,
  azimuthDeg: number,
): string {
  const sweep = Math.max(0, Math.min(360, sweepDeg));
  if (sweep >= 359.999) {
    // Full circle as two arcs so the path is valid for all renderers.
    const rx = radius;
    return `M ${x - rx} ${y} A ${rx} ${rx} 0 1 0 ${x + rx} ${y} A ${rx} ${rx} 0 1 0 ${x - rx} ${y} Z`;
  }
  const start = ((azimuthDeg - sweep / 2) * Math.PI) / 180;
  const end = ((azimuthDeg + sweep / 2) * Math.PI) / 180;
  const sx = x + radius * Math.sin(start);
  const sy = y - radius * Math.cos(start);
  const ex = x + radius * Math.sin(end);
  const ey = y - radius * Math.cos(end);
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${x} ${y} L ${sx} ${sy} A ${radius} ${radius} 0 ${largeArc} 1 ${ex} ${ey} Z`;
}
