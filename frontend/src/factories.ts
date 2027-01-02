import type {
  Area,
  AreaShape,
  Config,
  Controller,
  Emitter,
  HydraulicEdge,
  HydraulicNode,
  Point,
  Schedule,
  Sequence,
  Step,
  SubArea,
  WeatherConfig,
  Zone,
} from "./types";

/** Deep-copy plain configuration data. */
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Return an unused lowercase id with the given prefix. */
export function uniqueId(prefix: string, existing: Iterable<string>): string {
  const used = new Set(existing);
  for (let index = 1; index < 100000; index += 1) {
    const candidate = `${prefix}_${index}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }
  return `${prefix}_${Date.now()}`;
}

export function getAt(obj: unknown, path: (string | number)[]): unknown {
  let current: any = obj;
  for (const key of path) {
    if (current === null || current === undefined) {
      return undefined;
    }
    current = current[key];
  }
  return current;
}

export function setAt(obj: unknown, path: (string | number)[], value: unknown): void {
  if (path.length === 0) {
    return;
  }
  let current: any = obj;
  for (let index = 0; index < path.length - 1; index += 1) {
    const key = path[index];
    if (current[key] === null || current[key] === undefined || typeof current[key] !== "object") {
      current[key] = typeof path[index + 1] === "number" ? [] : {};
    }
    current = current[key];
  }
  const last = path[path.length - 1];
  if (value === undefined) {
    delete current[last];
  } else {
    current[last] = value;
  }
}

export function parseNumber(raw: string): number | undefined {
  if (raw.trim() === "") {
    return undefined;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function formatPoints(points: Point[]): string {
  return points.map(([x, y]) => `${x}, ${y}`).join("\n");
}

export function parsePoints(raw: string): Point[] {
  const points: Point[] = [];
  for (const line of raw.split(/\n|;/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    const parts = trimmed.split(/[,\s]+/).filter(Boolean);
    if (parts.length !== 2) {
      continue;
    }
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      points.push([x, y]);
    }
  }
  return points;
}

export function areaSize(shape: AreaShape): number {
  if (shape.type === "rect") {
    return Math.max(0, shape.width) * Math.max(0, shape.height);
  }
  if (shape.type === "circle") {
    const sweep = Math.max(0, Math.min(360, shape.sweep_deg ?? 360));
    return Math.PI * shape.radius * shape.radius * (sweep / 360);
  }
  let total = 0;
  for (let index = 0; index < shape.points.length; index += 1) {
    const [x1, y1] = shape.points[index];
    const [x2, y2] = shape.points[(index + 1) % shape.points.length];
    total += x1 * y2 - x2 * y1;
  }
  return Math.abs(total) / 2;
}

export function areaNetSize(area: Area): number {
  const cutoutArea = (area.cutouts ?? []).reduce((total, shape) => total + areaSize(shape), 0);
  return Math.max(0, areaSize(area.shape) - cutoutArea);
}

export function newShape(type: string, origin: [number, number] = [0, 0]): AreaShape {
  const [x, y] = origin;
  if (type === "circle") {
    return { type: "circle", x, y, radius: 3, sweep_deg: 360, azimuth_deg: 0 };
  }
  if (type === "polygon") {
    return { type: "polygon", points: [[x, y], [x + 5, y], [x + 5, y + 5], [x, y + 5]] };
  }
  return { type: "rect", x, y, width: 5, height: 5 };
}

export function stepDuration(node: Step): number {
  if (node.kind === "zone") {
    return Number(node.duration_s) || 0;
  }
  if (node.kind === "serial") {
    return node.steps.reduce((total, step) => total + stepDuration(step), 0);
  }
  return node.steps.reduce((longest, step) => Math.max(longest, stepDuration(step)), 0);
}

export function formatDuration(seconds: number | undefined | null): string {
  if (seconds === undefined || seconds === null || !Number.isFinite(seconds)) {
    return "—";
  }
  const rounded = Math.round(seconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${String(secs).padStart(2, "0")}s`;
  }
  return `${secs}s`;
}

export function formatNumber(value: number | undefined | null, digits = 1): string {
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return "—";
  }
  return String(Number(value.toFixed(digits)));
}

export function emitterTotal(zone: Zone): number {
  return (zone.emitters ?? []).reduce((total, emitter) => total + (Number(emitter.flow_lpm) || 0), 0);
}

export function defaultWeatherConfig(): WeatherConfig {
  return {
    enabled: true,
    weather_entity: null,
    reference_et_entity: null,
    min_temperature_entity: null,
    max_temperature_entity: null,
    rainfall_entity: null,
    rainfall_effectiveness: 0.8,
  };
}

export function emptyConfig(): Config {
  return {
    version: 1,
    zones: [],
    areas: [],
    controllers: [],
    sequences: [],
    schedules: [],
    hydraulics: { nodes: [], edges: [] },
    weather: defaultWeatherConfig(),
  };
}

export function newZone(config: Config): Zone {
  const id = uniqueId("zone", config.zones.map((zone) => zone.id));
  const count = config.zones.length + 1;
  return {
    id,
    name: `Zone ${count}`,
    entity_id: "",
    allow_manual: true,
    emitters: [],
  };
}

export function newEmitter(origin: [number, number] = [0, 0]): Emitter {
  return {
    type: "sector",
    flow_lpm: 2,
    position: [origin[0], origin[1]],
    radius: 3,
    sweep_deg: 360,
    azimuth_deg: 0,
  };
}

export function newArea(config: Config): Area {
  const id = uniqueId("area", config.areas.map((area) => area.id));
  return {
    id,
    name: `Area ${config.areas.length + 1}`,
    shape: { type: "rect", x: 0, y: 0, width: 5, height: 5 },
    cutouts: [],
  };
}

export function newSubarea(origin: [number, number] = [0, 0]): SubArea {
  return { shape: newShape("rect", origin) };
}

export function newController(config: Config): Controller {
  const id = uniqueId("controller", config.controllers.map((controller) => controller.id));
  return {
    id,
    name: `Controller ${config.controllers.length + 1}`,
    max_parallel_zones: 1,
    preamble_s: 0,
    postamble_s: 0,
    inter_zone_delay_s: 0,
  };
}

export function newSequence(config: Config): Sequence | undefined {
  if (config.zones.length === 0) {
    return undefined;
  }
  const id = uniqueId("sequence", config.sequences.map((sequence) => sequence.id));
  return {
    id,
    name: `Sequence ${config.sequences.length + 1}`,
    root: {
      kind: "serial",
      steps: [{ kind: "zone", zone_id: config.zones[0].id, duration_s: 300 }],
    },
  };
}

export function newSchedule(config: Config): Schedule | undefined {
  if (config.sequences.length === 0) {
    return undefined;
  }
  const id = uniqueId("schedule", config.schedules.map((schedule) => schedule.id));
  return {
    id,
    name: `Schedule ${config.schedules.length + 1}`,
    enabled: true,
    sequence_id: config.sequences[0].id,
    when: { type: "time", time: "06:00" },
    anchor: "start",
    runtime: { type: "fixed" },
  };
}

export function newNode(config: Config): HydraulicNode {
  const id = uniqueId("node", config.hydraulics.nodes.map((node) => node.id));
  return {
    id,
    name: `Node ${config.hydraulics.nodes.length + 1}`,
    kind: config.hydraulics.nodes.length === 0 ? "source" : "manifold",
  };
}

export function newEdge(config: Config): HydraulicEdge | undefined {
  const { nodes } = config.hydraulics;
  if (nodes.length < 2) {
    return undefined;
  }
  const from = nodes[nodes.length - 2].id;
  const to = nodes[nodes.length - 1].id;
  return { from, to };
}
