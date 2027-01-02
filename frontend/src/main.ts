import { LitElement, css, html, nothing, svg, type TemplateResult } from "lit";

import {
  areaNetSize,
  areaSize,
  clone,
  defaultWeatherConfig,
  emitterTotal,
  formatDuration,
  formatNumber,
  formatPoints,
  getAt,
  newArea,
  newController,
  newEdge,
  newEmitter,
  newNode,
  newSchedule,
  newSequence,
  newShape,
  newSubarea,
  newZone,
  parseNumber,
  parsePoints,
  setAt,
  stepDuration,
  uniqueId,
} from "./factories";
import {
  type Bounds,
  expandBounds,
  mergeBounds,
  sectorPath,
  shapeBounds,
} from "./geometry";
import type {
  ActiveRunStatus,
  Area,
  AreaShape,
  Config,
  Controller,
  Emitter,
  GroupStep,
  GetConfigResponse,
  HydraulicEdge,
  HydraulicKind,
  HydraulicNode,
  PlanLeaf,
  RunPause,
  RunZoneInterval,
  RuntimeControlResponse,
  RuntimeHistoryResponse,
  RuntimeRunRecord,
  RuntimeStartResponse,
  RuntimeStatus,
  SaveConfigResponse,
  Schedule,
  ScheduleWhen,
  Sequence,
  Step,
  SubArea,
  TimelinePlan,
  Zone,
} from "./types";

type Tab =
  | "zones"
  | "areas"
  | "controllers"
  | "sequences"
  | "schedules"
  | "hydraulics"
  | "weather"
  | "preview";
type LayoutTab = "areas" | "zones";

interface LayoutViewState {
  zoom: number;
  panX: number;
  panY: number;
}

const MIN_LAYOUT_ZOOM = 1;
const MAX_LAYOUT_ZOOM = 16;
const LAYOUT_ZOOM_STEP = 1.25;
const INITIAL_EXPANDED_LIST_LIMIT = 3;

const TABS: { id: Tab; label: string }[] = [
  { id: "areas", label: "Areas & Layout" },
  { id: "zones", label: "Zones" },
  { id: "controllers", label: "Controllers" },
  { id: "sequences", label: "Sequences" },
  { id: "schedules", label: "Schedules" },
  { id: "hydraulics", label: "Hydraulics" },
  { id: "weather", label: "Weather / ET" },
  { id: "preview", label: "Timeline Preview" },
];

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

const AREA_COLORS = ["#1565c0", "#2e7d32", "#6a1b9a", "#ef6c00", "#00838f", "#ad1457", "#4527a0"];

function areaColor(area: Area, index: number): string {
  return area.color || AREA_COLORS[index % AREA_COLORS.length];
}

function subareaColor(subarea: SubArea, areaIndex: number, subareaIndex: number): string {
  return subarea.color || AREA_COLORS[(areaIndex + subareaIndex + 1) % AREA_COLORS.length];
}

function shapeTopLeft(shape: AreaShape): [number, number] {
  const bounds = shapeBounds(shape);
  return [bounds.minX, bounds.minY];
}

function shapeSummary(shape: AreaShape): string {
  if (shape.type === "rect") {
    const rotation = shape.rotation_deg ?? 0;
    const rotationText = rotation ? `, ${formatNumber(rotation, 1)}°` : "";
    return `${formatNumber(shape.width, 2)} × ${formatNumber(shape.height, 2)} m @ (${formatNumber(shape.x, 2)}, ${formatNumber(shape.y, 2)})${rotationText}`;
  }
  if (shape.type === "circle") {
    const sweep = shape.sweep_deg ?? 360;
    const azimuth = shape.azimuth_deg ?? 0;
    const shapeText =
      sweep >= 359.999
        ? `R ${formatNumber(shape.radius, 2)} m`
        : `${formatNumber(sweep, 1)}° @ ${formatNumber(azimuth, 1)}° · R ${formatNumber(shape.radius, 2)} m`;
    return `${shapeText} @ (${formatNumber(shape.x, 2)}, ${formatNumber(shape.y, 2)})`;
  }
  const xs = shape.points.map(([x]) => x);
  const ys = shape.points.map(([, y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = Math.max(...xs) - minX;
  const height = Math.max(...ys) - minY;
  return `${shape.points.length} pts · ${formatNumber(width, 2)} × ${formatNumber(height, 2)} m @ (${formatNumber(minX, 2)}, ${formatNumber(minY, 2)})`;
}

function shapeSummaryIcon(shape: AreaShape): TemplateResult {
  if (shape.type === "rect") {
    return svg`<svg
      class="summary-icon"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="4" width="11" height="8" rx="1" />
    </svg>`;
  }
  if (shape.type === "circle") {
    const sweep = shape.sweep_deg ?? 360;
    if (sweep < 359.999) {
      return svg`<svg
        class="summary-icon"
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M4 8L11.79 3.5A9 9 0 0 1 11.79 12.5Z" />
      </svg>`;
    }
    return svg`<svg
      class="summary-icon"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.5" />
    </svg>`;
  }
  return svg`<svg
    class="summary-icon"
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M8 2.5l5 3.2-1.9 6H4.9L3 5.7 8 2.5z" />
  </svg>`;
}

type ActionIconName = "add" | "copy" | "cut" | "delete" | "paste" | "play";

function layoutControlIcon(name: "zoom-in" | "zoom-out" | "reset"): TemplateResult {
  if (name === "reset") {
    return svg`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>`;
  }
  return svg`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5 21 21" />
    ${name === "zoom-in" ? svg`<path d="M7.5 10.5h6M10.5 7.5v6" />` : svg`<path d="M7.5 10.5h6" />`}
  </svg>`;
}

function actionIcon(name: ActionIconName): TemplateResult {
  if (name === "add") {
    return svg`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
    </svg>`;
  }
  if (name === "copy") {
    return svg`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z" />
    </svg>`;
  }
  if (name === "cut") {
    return svg`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3z" />
    </svg>`;
  }
  if (name === "delete") {
    return svg`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
    </svg>`;
  }
  if (name === "play") {
    return svg`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>`;
  }
  return svg`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19 2h-4.18C14.4.84 13.3 0 12 0S9.6.84 9.18 2H5c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm7 16H5V4h2v3h10V4h2v14z" />
  </svg>`;
}

function emitterSummaryIcon(emitter: Emitter): TemplateResult {
  if (emitter.type === "rect") {
    return svg`<svg
      class="summary-icon"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="4" width="11" height="8" rx="1" />
    </svg>`;
  }
  if (emitter.type === "sector") {
    const sweep = emitter.sweep_deg ?? 360;
    if (sweep < 359.999) {
      return svg`<svg
        class="summary-icon"
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M4 8L11.79 3.5A9 9 0 0 1 11.79 12.5Z" />
      </svg>`;
    }
    return svg`<svg
      class="summary-icon"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.5" />
    </svg>`;
  }
  return svg`<svg
    class="summary-icon"
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M8 2.5c2 2.4 3.5 4.1 3.5 6.1a3.5 3.5 0 0 1-7 0c0-2 1.5-3.7 3.5-6.1z" />
  </svg>`;
}

function emitterSummary(config: Config, emitter: Emitter): string {
  const parts: string[] = [];
  const position = emitter.position ? `(${formatNumber(emitter.position[0], 2)}, ${formatNumber(emitter.position[1], 2)})` : "";
  if (emitter.type === "sector") {
    const sweep = emitter.sweep_deg ?? 360;
    const azimuth = emitter.azimuth_deg ?? 0;
    const shapeText =
      sweep >= 359.999
        ? `R ${formatNumber(emitter.radius ?? 1, 2)} m`
        : `${formatNumber(sweep, 1)}° @ ${formatNumber(azimuth, 1)}° · R ${formatNumber(emitter.radius ?? 1, 2)} m`;
    parts.push(position ? `${shapeText} @ ${position}` : shapeText);
  } else if (emitter.type === "rect") {
    const rotation = emitter.rotation_deg ?? 0;
    const rotationText = rotation ? `, ${formatNumber(rotation, 1)}°` : "";
    parts.push(
      `${formatNumber(emitter.width ?? 1, 2)} × ${formatNumber(emitter.length ?? 1, 2)} m${position ? ` @ ${position}` : ""}${rotationText}`,
    );
  } else if (position) {
    parts.push(`@ ${position}`);
  }
  parts.push(`${formatNumber(emitter.flow_lpm, 2)} L/min`);
  if (emitter.area_id) {
    const area = config.areas.find((item) => item.id === emitter.area_id);
    parts.push(area?.name || emitter.area_id);
  }
  return parts.join(" · ");
}

interface HassEntityLike {
  attributes?: { friendly_name?: unknown };
}

function entityDisplayName(hass: unknown, entityId: string): string {
  const states = (hass as { states?: Record<string, HassEntityLike | undefined> } | null)?.states;
  const name = states?.[entityId]?.attributes?.friendly_name;
  if (typeof name === "string" && name.trim()) {
    return name.trim();
  }
  return entityId;
}

function zoneSummary(config: Config, zone: Zone, hass?: unknown): string {
  const parts = [
    zone.entity_id ? entityDisplayName(hass, zone.entity_id) : "No valve entity",
  ];
  const emitters = zone.emitters ?? [];
  if (emitters.length > 0) {
    parts.push(`${emitters.length} emitter${emitters.length === 1 ? "" : "s"}`);
    parts.push(`${formatNumber(emitterTotal(zone), 2)} L/min`);
  } else if (zone.flow_lpm !== undefined) {
    parts.push(`${formatNumber(zone.flow_lpm, 2)} L/min`);
  }
  const controller = config.controllers.find((item) => item.id === zone.controller_id);
  if (controller) {
    parts.push(controller.name || controller.id);
  }
  return parts.join(" · ");
}

function controllerSummary(config: Config, controller: Controller, hass?: unknown): string {
  const parts: string[] = [];
  if (controller.master_valve) {
    parts.push(`Master ${entityDisplayName(hass, controller.master_valve)}`);
  }
  if (controller.max_parallel_zones !== undefined) {
    parts.push(`Max ${controller.max_parallel_zones} parallel`);
  }
  if (controller.supply_node) {
    const node = config.hydraulics.nodes.find((item) => item.id === controller.supply_node);
    parts.push(`Supply ${node?.name || controller.supply_node}`);
  }
  return parts.length > 0 ? parts.join(" · ") : "No limits configured";
}

function sequenceSummary(sequence: Sequence): string {
  const zoneSteps: string[] = [];
  const collect = (step: Step) => {
    if (step.kind === "zone") {
      zoneSteps.push(step.zone_id);
      return;
    }
    step.steps.forEach(collect);
  };
  collect(sequence.root);
  const rootLabel = sequence.root.kind === "zone"
    ? "Single zone"
    : sequence.root.kind === "serial"
      ? "Serial"
      : "Parallel";
  return `${rootLabel} · ${zoneSteps.length} zone step${zoneSteps.length === 1 ? "" : "s"}`;
}

function scheduleSummary(config: Config, schedule: Schedule): string {
  const when = schedule.when ?? { type: "time" as const, time: "06:00" };
  const whenLabel =
    when.type === "time"
      ? when.time
      : `${when.event === "sunrise" ? "Sunrise" : "Sunset"}${
          when.offset_s
            ? ` ${when.offset_s > 0 ? "+" : ""}${formatNumber(when.offset_s, 0)}s`
            : ""
        }`;
  const sequence = config.sequences.find((item) => item.id === schedule.sequence_id);
  const parts = [whenLabel, sequence?.name || schedule.sequence_id];
  if (schedule.anchor === "finish") {
    parts.push("finish anchor");
  }
  const runtime = schedule.runtime ?? { type: "fixed" as const };
  if (runtime.type === "scale") {
    parts.push(`×${formatNumber(runtime.factor ?? 1, 2)}`);
  } else if (runtime.type === "duration") {
    parts.push(formatDuration(runtime.duration_s));
  } else if (runtime.type === "et") {
    parts.push("ET runtime");
  }
  return parts.join(" · ");
}

function formatLocalTimestamp(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function isSetNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function nodeSummary(node: HydraulicNode): string {
  const parts: string[] = [];
  if (isSetNumber(node.max_flow_lpm)) {
    parts.push(`Max ${formatNumber(node.max_flow_lpm, 2)} L/min`);
  }
  if (isSetNumber(node.pressure_bar)) {
    parts.push(`${formatNumber(node.pressure_bar, 2)} bar`);
  }
  if (isSetNumber(node.max_pressure_bar)) {
    parts.push(`Max ${formatNumber(node.max_pressure_bar, 2)} bar`);
  }
  if (isSetNumber(node.volume_l)) {
    parts.push(`${formatNumber(node.volume_l, 1)} L`);
  }
  return parts.length > 0 ? parts.join(" · ") : "No limits configured";
}

function edgeSummary(edge: HydraulicEdge): string {
  const parts: string[] = [];
  if (isSetNumber(edge.max_flow_lpm)) {
    parts.push(`Max ${formatNumber(edge.max_flow_lpm, 2)} L/min`);
  }
  if (isSetNumber(edge.length_m)) {
    parts.push(`${formatNumber(edge.length_m, 1)} m`);
  }
  if (isSetNumber(edge.diameter_mm)) {
    parts.push(`${formatNumber(edge.diameter_mm, 1)} mm`);
  }
  return parts.length > 0 ? parts.join(" · ") : "No limits configured";
}

type SchematicKind = HydraulicKind | "zone" | "emitter";

const KIND_COLORS: Record<SchematicKind, string> = {
  source: "#1565c0",
  rainwater: "#0097a7",
  reservoir: "#5d4037",
  pump: "#ef6c00",
  manifold: "#6a1b9a",
  zone: "#2e7d32",
  emitter: "#c2185b",
};

const KIND_LABELS: Record<SchematicKind, string> = {
  source: "Mains source",
  rainwater: "Rainwater harvesting",
  reservoir: "Reservoir / tank",
  pump: "Pump",
  manifold: "Manifold / junction",
  zone: "Zone / valve",
  emitter: "Emitter",
};

const STORAGE_KINDS = new Set(["rainwater", "reservoir"]);

const HYDRAULIC_KINDS: HydraulicKind[] = [
  "source",
  "rainwater",
  "reservoir",
  "pump",
  "manifold",
];

const SCHEMATIC_KINDS: SchematicKind[] = [...HYDRAULIC_KINDS, "zone", "emitter"];

const NODE_HEIGHT = 54;
const NODE_MIN_WIDTH = 142;
const NODE_MAX_WIDTH = 236;
const NODE_GAP_X = 72;
const NODE_GAP_Y = 22;
const NODE_PAD = 26;
const NODE_TEXT_LEFT = 44;
const NODE_TEXT_RIGHT = 24;
const SCHEMATIC_COLLAPSE_KEY = "hydraulics:schematic";

function hydraulicKindIcon(kind: SchematicKind): TemplateResult {
  switch (kind) {
    case "source":
      return svg`<path d="M8 2c2.2 2.8 4.1 4.9 4.1 7.1a4.1 4.1 0 0 1-8.2 0C3.9 6.9 5.8 4.8 8 2z" />`;
    case "rainwater":
      return svg`<path d="M4.7 9.2a2.4 2.4 0 0 1-.2-4.8 3.4 3.4 0 0 1 6.4-.7 2.8 2.8 0 0 1 0 5.5z" />
        <path d="M5.3 11.2 4.6 12.7M8 11.2l-.7 1.5M10.7 11.2l-.7 1.5" />`;
    case "reservoir":
      return svg`<ellipse cx="8" cy="4.2" rx="5.3" ry="1.9" />
        <path d="M2.7 4.2v7c0 1 2.4 1.9 5.3 1.9s5.3-.9 5.3-1.9v-7" />`;
    case "pump":
      return svg`<circle cx="8" cy="8" r="5.6" />
        <path d="M6.7 5.5 10.4 8l-3.7 2.5z" fill="currentColor" stroke="none" />`;
    case "zone":
      return svg`<path d="M2.5 5.2 8 8l5.5-2.8v5.6L8 8l-5.5 2.8z" />`;
    case "emitter":
      return svg`<path d="M3.5 11.5h4M5.5 11.5V8" />
        <path d="M5.5 8c0-1.8 1.4-2.8 2.6-1.8" />
        <path d="M8.2 6.1 11 4M8.7 8.2l3.1.4M8.3 10l2.3 1.5" />`;
    case "manifold":
    default:
      return svg`<path d="M2.2 8h4M6.2 8 10.5 4.4M6.2 8l4.3 3.6" />
        <circle cx="2.2" cy="8" r="1.2" />
        <circle cx="11.8" cy="3.8" r="1.2" />
        <circle cx="11.8" cy="12.2" r="1.2" />`;
  }
}

function hydraulicNodeShape(
  kind: SchematicKind,
  width: number,
  height: number,
  color: string,
): TemplateResult {
  if (kind === "rainwater") {
    return svg`<rect width=${width} height=${height} rx=${height / 2} fill=${color} />`;
  }
  if (kind === "reservoir") {
    return svg`<path d="M 12 0 H ${width - 12} C ${width - 2} 0 ${width} ${height * 0.28} ${width} ${height / 2} C ${width} ${height * 0.72} ${width - 2} ${height} ${width - 12} ${height} H 12 C 2 ${height} 0 ${height * 0.72} 0 ${height / 2} C 0 ${height * 0.28} 2 0 12 0 Z" fill=${color} />`;
  }
  if (kind === "pump") {
    const c = 13;
    return svg`<path d="M ${c} 0 H ${width - c} L ${width} ${c} V ${height - c} L ${width - c} ${height} H ${c} L 0 ${height - c} V ${c} Z" fill=${color} />`;
  }
  if (kind === "manifold") {
    const p = 15;
    return svg`<path d="M ${p} 0 H ${width - p} L ${width} ${height / 2} L ${width - p} ${height} H ${p} L 0 ${height / 2} Z" fill=${color} />`;
  }
  if (kind === "zone") {
    return svg`<path d="M 14 0 H ${width - 14} L ${width} 14 V ${height} L 14 ${height} L 0 ${height - 14} V 0 Z" fill=${color} />`;
  }
  if (kind === "emitter") {
    return svg`<rect width=${width} height=${height} rx="10" fill=${color} />`;
  }
  const nose = 14;
  return svg`<path d="M 12 0 H ${width - nose} L ${width} ${height / 2} L ${width - nose} ${height} H 12 Q 0 ${height} 0 ${height - 12} V 12 Q 0 0 12 0 Z" fill=${color} />`;
}

function schematicNodeWidth(title: string, subtitle: string): number {
  return Math.max(
    NODE_MIN_WIDTH,
    Math.min(
      NODE_MAX_WIDTH,
      Math.ceil(Math.max(title.length * 6.9, subtitle.length * 5.7)) +
        NODE_TEXT_LEFT +
        NODE_TEXT_RIGHT,
    ),
  );
}

function hydraulicNodeDisplay(node: HydraulicNode): {
  title: string;
  subtitle: string;
  width: number;
} {
  const title = node.name || node.id;
  const detailParts = [KIND_LABELS[node.kind] ?? node.kind];
  if (isSetNumber(node.max_flow_lpm)) {
    detailParts.push(`${formatNumber(node.max_flow_lpm, 1)} L/min`);
  } else if (isSetNumber(node.volume_l)) {
    detailParts.push(`${formatNumber(node.volume_l, 0)} L`);
  }
  const subtitle = detailParts.join(" · ");
  return { title, subtitle, width: schematicNodeWidth(title, subtitle) };
}

interface SchematicNode {
  id: string;
  kind: SchematicKind;
  title: string;
  subtitle: string;
  width: number;
  color: string;
  summary: string;
}

interface SchematicEdge {
  from: string;
  to: string;
  label?: string;
  summary: string;
  derived?: boolean;
}

function resolveZoneSupplyNode(
  config: Config,
  zone: Zone,
  roots: string[],
): string | undefined {
  const nodeIds = new Set(config.hydraulics.nodes.map((node) => node.id));
  if (zone.supply_node && nodeIds.has(zone.supply_node)) {
    return zone.supply_node;
  }
  if (zone.controller_id) {
    const controller = config.controllers.find((item) => item.id === zone.controller_id);
    if (controller?.supply_node && nodeIds.has(controller.supply_node)) {
      return controller.supply_node;
    }
  }
  return roots.length === 1 ? roots[0] : undefined;
}

interface HydraulicSchematic {
  nodes: SchematicNode[];
  edges: SchematicEdge[];
}

function buildHydraulicSchematic(config: Config, hass?: unknown): HydraulicSchematic {
  const nodes: SchematicNode[] = [];
  const edges: SchematicEdge[] = [];

  for (const node of config.hydraulics.nodes) {
    const display = hydraulicNodeDisplay(node);
    nodes.push({
      id: node.id,
      kind: node.kind,
      ...display,
      color: KIND_COLORS[node.kind],
      summary: nodeSummary(node),
    });
  }
  for (const edge of config.hydraulics.edges) {
    if (!nodes.some((node) => node.id === edge.from) || !nodes.some((node) => node.id === edge.to)) {
      continue;
    }
    edges.push({
      from: edge.from,
      to: edge.to,
      label: isSetNumber(edge.max_flow_lpm)
        ? `${formatNumber(edge.max_flow_lpm, 1)} L/min`
        : undefined,
      summary: edgeSummary(edge),
    });
  }

  const incoming = new Set(edges.map((edge) => edge.to));
  const roots = config.hydraulics.nodes
    .filter((node) => !incoming.has(node.id))
    .map((node) => node.id);

  for (const zone of config.zones) {
    const zoneNodeId = `zone:${zone.id}`;
    const zoneTitle = zone.name || zone.id;
    const emitters = zone.emitters ?? [];
    const flow = emitters.length > 0 ? emitterTotal(zone) : (zone.flow_lpm ?? null);
    const detailParts = [
      emitters.length > 0
        ? `${emitters.length} emitter${emitters.length === 1 ? "" : "s"}`
        : "Zone valve",
    ];
    detailParts.push(flow === null ? "Flow unknown" : `${formatNumber(flow, 2)} L/min`);
    const zoneSubtitle = detailParts.join(" · ");
    nodes.push({
      id: zoneNodeId,
      kind: "zone",
      title: zoneTitle,
      subtitle: zoneSubtitle,
      width: schematicNodeWidth(zoneTitle, zoneSubtitle),
      color: KIND_COLORS.zone,
      summary: zoneSummary(config, zone, hass),
    });

    const supply = resolveZoneSupplyNode(config, zone, roots);
    if (supply) {
      edges.push({
        from: supply,
        to: zoneNodeId,
        summary:
          flow === null
            ? "Supply link"
            : `Supplies ${formatNumber(flow, 2)} L/min`,
        derived: true,
      });
    }

    emitters.forEach((emitter, emitterIndex) => {
      const emitterNodeId = `emitter:${zone.id}:${emitterIndex}`;
      const emitterTitle = `Emitter ${emitterIndex + 1}`;
      const typeLabel =
        emitter.type === "sector"
          ? "Sector"
          : emitter.type === "rect"
            ? "Rect throw"
            : "Dripper";
      const emitterParts = [typeLabel, `${formatNumber(emitter.flow_lpm, 2)} L/min`];
      if (emitter.area_id) {
        const area = config.areas.find((item) => item.id === emitter.area_id);
        emitterParts.push(area?.name || emitter.area_id);
      }
      const emitterSubtitle = emitterParts.join(" · ");
      nodes.push({
        id: emitterNodeId,
        kind: "emitter",
        title: emitterTitle,
        subtitle: emitterSubtitle,
        width: schematicNodeWidth(emitterTitle, emitterSubtitle),
        color: KIND_COLORS.emitter,
        summary: emitterSummary(config, emitter),
      });
      edges.push({
        from: zoneNodeId,
        to: emitterNodeId,
        summary: `${formatNumber(emitter.flow_lpm, 2)} L/min`,
        derived: true,
      });
    });
  }

  return { nodes, edges };
}

function clipSvgText(text: string, maxWidth: number, charWidth: number): string {
  const maxChars = Math.max(3, Math.floor(maxWidth / charWidth));
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

interface HydraulicNodeBox {
  node: SchematicNode;
  x: number;
  y: number;
  width: number;
  title: string;
  subtitle: string;
}

function layoutSchematicNodes(
  nodes: SchematicNode[],
  edges: SchematicEdge[],
): { width: number; height: number; boxes: Map<string, HydraulicNodeBox> } {
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const childIds = new Map<string, string[]>();
  const parentIds = new Map<string, string[]>();
  const incoming = new Set<string>();
  for (const node of nodes) {
    childIds.set(node.id, []);
    parentIds.set(node.id, []);
  }
  for (const edge of edges) {
    if (!nodeById.has(edge.from) || !nodeById.has(edge.to)) {
      continue;
    }
    childIds.get(edge.from)!.push(edge.to);
    parentIds.get(edge.to)!.push(edge.from);
    incoming.add(edge.to);
  }

  const roots = nodes.filter((node) => !incoming.has(node.id)).map((node) => node.id);
  const depth = new Map<string, number>();
  const remainingParents = new Map(
    nodes.map((node) => [node.id, parentIds.get(node.id)!.length]),
  );
  const queue = [...roots];
  for (const root of roots) {
    depth.set(root, 0);
  }
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor];
    const currentDepth = depth.get(current) ?? 0;
    for (const child of childIds.get(current) ?? []) {
      depth.set(child, Math.max(depth.get(child) ?? 0, currentDepth + 1));
      const remaining = (remainingParents.get(child) ?? 1) - 1;
      remainingParents.set(child, remaining);
      if (remaining === 0) {
        queue.push(child);
      }
    }
  }
  for (const node of nodes) {
    if (!depth.has(node.id)) {
      depth.set(node.id, 0);
      roots.push(node.id);
    }
  }

  const maxDepth = Math.max(0, ...depth.values());
  const columns: string[][] = Array.from({ length: maxDepth + 1 }, () => []);
  for (const node of nodes) {
    columns[depth.get(node.id) ?? 0].push(node.id);
  }
  const columnWidths = columns.map((ids) =>
    Math.max(0, ...ids.map((id) => nodeById.get(id)!.width)),
  );
  const columnX: number[] = [];
  let cursor = NODE_PAD;
  for (let level = 0; level <= maxDepth; level += 1) {
    columnX.push(cursor);
    cursor += columnWidths[level] + NODE_GAP_X;
  }
  const width = cursor - NODE_GAP_X + NODE_PAD;

  // Lay out backwards from the sinks so each node is centred on the downstream nodes it feeds.
  const verticalSpacing = NODE_HEIGHT + NODE_GAP_Y;
  const sinks = nodes
    .filter((node) => (childIds.get(node.id) ?? []).length === 0)
    .map((node) => node.id);
  const leafIndex = new Map(sinks.map((id, index) => [id, index]));
  const tops = new Map<string, number>();
  for (let level = maxDepth; level >= 0; level -= 1) {
    const items = columns[level].map((id, order) => {
      const children = childIds.get(id) ?? [];
      let desired: number;
      if (children.length === 0) {
        desired = (leafIndex.get(id) ?? 0) * verticalSpacing;
      } else {
        const childTops = children.map((child) => tops.get(child) ?? 0);
        desired = (Math.min(...childTops) + Math.max(...childTops)) / 2;
      }
      return { id, order, desired };
    });
    items.sort((a, b) => a.desired - b.desired || a.order - b.order);
    // Isotonic regression keeps nodes ordered and evenly spaced while staying nearest their targets.
    const blocks: { start: number; end: number; value: number }[] = [];
    items.forEach((item, index) => {
      blocks.push({
        start: index,
        end: index,
        value: item.desired - index * verticalSpacing,
      });
      while (blocks.length >= 2) {
        const last = blocks[blocks.length - 1];
        const prev = blocks[blocks.length - 2];
        if (prev.value <= last.value) {
          break;
        }
        const prevCount = prev.end - prev.start + 1;
        const lastCount = last.end - last.start + 1;
        const count = prevCount + lastCount;
        const value = (prev.value * prevCount + last.value * lastCount) / count;
        blocks.splice(blocks.length - 2, 2, { start: prev.start, end: last.end, value });
      }
    });
    for (const block of blocks) {
      for (let index = block.start; index <= block.end; index += 1) {
        tops.set(items[index].id, block.value + index * verticalSpacing);
      }
    }
  }
  const minTop = Math.min(0, ...tops.values());
  if (minTop < 0) {
    for (const [id, top] of tops) {
      tops.set(id, top - minTop);
    }
  }

  const maxTop = Math.max(0, ...tops.values());
  const contentHeight = maxTop + NODE_HEIGHT;
  const height = contentHeight + NODE_PAD * 2;
  const boxes = new Map<string, HydraulicNodeBox>();
  for (const node of nodes) {
    const level = depth.get(node.id) ?? 0;
    boxes.set(node.id, {
      node,
      x: columnX[level] + (columnWidths[level] - node.width) / 2,
      y: (tops.get(node.id) ?? 0) + NODE_PAD,
      width: node.width,
      title: node.title,
      subtitle: node.subtitle,
    });
  }
  return { width, height, boxes };
}

const ENTITY_DOMAINS = ["switch", "valve", "input_boolean", "light", "fan"];

function errorMessage(err: unknown): string {
  if (!err) {
    return "Unknown error";
  }
  if (typeof err === "string") {
    return err;
  }
  const obj = err as { message?: string; code?: string; error?: string };
  if (obj.message && obj.code) {
    return `${obj.message} (${obj.code})`;
  }
  if (obj.message) {
    return obj.message;
  }
  if (obj.error) {
    return obj.error;
  }
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

const EMITTER_CLIPBOARD_TYPE = "irrigate.emitter";
const CUTOUT_CLIPBOARD_TYPE = "irrigate.cutout";
const SEQUENCE_CLIPBOARD_TYPE = "irrigate.sequence";
const SCHEDULE_CLIPBOARD_TYPE = "irrigate.schedule";
const SUBAREA_CLIPBOARD_TYPE = "irrigate.subarea";
const CLIPBOARD_VERSION = 1;

interface EmitterClipboardPayload {
  type: typeof EMITTER_CLIPBOARD_TYPE;
  version: typeof CLIPBOARD_VERSION;
  emitter: Emitter;
}

interface CutoutClipboardPayload {
  type: typeof CUTOUT_CLIPBOARD_TYPE;
  version: typeof CLIPBOARD_VERSION;
  cutout: AreaShape;
}

interface SequenceClipboardPayload {
  type: typeof SEQUENCE_CLIPBOARD_TYPE;
  version: typeof CLIPBOARD_VERSION;
  sequence: Sequence;
}

interface ScheduleClipboardPayload {
  type: typeof SCHEDULE_CLIPBOARD_TYPE;
  version: typeof CLIPBOARD_VERSION;
  schedule: Schedule;
}

interface SubareaClipboardPayload {
  type: typeof SUBAREA_CLIPBOARD_TYPE;
  version: typeof CLIPBOARD_VERSION;
  subarea: SubArea;
}

type ClipboardPayload =
  | EmitterClipboardPayload
  | CutoutClipboardPayload
  | SequenceClipboardPayload
  | ScheduleClipboardPayload
  | SubareaClipboardPayload;

type ClipboardItem =
  | { kind: "emitter"; value: Emitter }
  | { kind: "cutout"; value: AreaShape }
  | { kind: "sequence"; value: Sequence }
  | { kind: "schedule"; value: Schedule }
  | { kind: "subarea"; value: SubArea };

function isOptionalNumber(value: unknown): boolean {
  return value === undefined || isSetNumber(value);
}

function isClipboardEmitter(value: unknown): value is Emitter {
  if (!value || typeof value !== "object") {
    return false;
  }
  const emitter = value as Partial<Emitter>;
  if (emitter.type !== "sector" && emitter.type !== "rect" && emitter.type !== "drip") {
    return false;
  }
  if (!isSetNumber(emitter.flow_lpm)) {
    return false;
  }
  if (!Array.isArray(emitter.position) || emitter.position.length !== 2) {
    return false;
  }
  if (!emitter.position.every((coord) => isSetNumber(coord))) {
    return false;
  }
  if (emitter.area_id !== undefined && typeof emitter.area_id !== "string") {
    return false;
  }
  for (const key of [
    "radius",
    "sweep_deg",
    "azimuth_deg",
    "width",
    "length",
    "rotation_deg",
  ] as const) {
    if (emitter[key] !== undefined && !isSetNumber(emitter[key])) {
      return false;
    }
  }
  if (emitter.type === "sector" && !isSetNumber(emitter.radius)) {
    return false;
  }
  if (
    emitter.type === "rect" &&
    (!isSetNumber(emitter.width) || !isSetNumber(emitter.length))
  ) {
    return false;
  }
  return true;
}

function isClipboardShape(value: unknown): value is AreaShape {
  if (!value || typeof value !== "object") {
    return false;
  }
  const shape = value as Record<string, unknown>;
  if (shape.type === "rect") {
    return (
      isSetNumber(shape.x) &&
      isSetNumber(shape.y) &&
      isSetNumber(shape.width) &&
      shape.width > 0 &&
      isSetNumber(shape.height) &&
      shape.height > 0 &&
      isOptionalNumber(shape.rotation_deg)
    );
  }
  if (shape.type === "circle") {
    return (
      isSetNumber(shape.x) &&
      isSetNumber(shape.y) &&
      isSetNumber(shape.radius) &&
      shape.radius > 0 &&
      isOptionalNumber(shape.sweep_deg) &&
      (shape.sweep_deg === undefined ||
        (isSetNumber(shape.sweep_deg) && shape.sweep_deg > 0 && shape.sweep_deg <= 360)) &&
      isOptionalNumber(shape.azimuth_deg)
    );
  }
  if (shape.type === "polygon") {
    return (
      Array.isArray(shape.points) &&
      shape.points.length >= 3 &&
      shape.points.every(
        (point) =>
          Array.isArray(point) &&
          point.length === 2 &&
          isSetNumber(point[0]) &&
          isSetNumber(point[1]),
      )
    );
  }
  return false;
}

function isClipboardStep(value: unknown, depth = 0): value is Step {
  if (depth > 64 || !value || typeof value !== "object") {
    return false;
  }
  const step = value as Record<string, unknown>;
  if (step.kind === "zone") {
    return (
      typeof step.zone_id === "string" &&
      step.zone_id.length > 0 &&
      isSetNumber(step.duration_s) &&
      step.duration_s >= 0
    );
  }
  if (step.kind === "serial" || step.kind === "parallel") {
    return (
      Array.isArray(step.steps) &&
      step.steps.length > 0 &&
      step.steps.length <= 200 &&
      step.steps.every((child) => isClipboardStep(child, depth + 1))
    );
  }
  return false;
}

function isClipboardSequence(value: unknown): value is Sequence {
  if (!value || typeof value !== "object") {
    return false;
  }
  const sequence = value as Partial<Sequence>;
  return (
    typeof sequence.id === "string" &&
    sequence.id.length > 0 &&
    (sequence.name === undefined || typeof sequence.name === "string") &&
    isClipboardStep(sequence.root)
  );
}

function isClipboardScheduleWhen(value: unknown): value is ScheduleWhen {
  if (!value || typeof value !== "object") {
    return false;
  }
  const when = value as Record<string, unknown>;
  if (when.type === "time") {
    return typeof when.time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(when.time);
  }
  if (when.type === "sun") {
    return (
      (when.event === "sunrise" || when.event === "sunset") &&
      (when.offset_s === undefined || isSetNumber(when.offset_s))
    );
  }
  return false;
}

function isClipboardScheduleRuntime(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }
  const runtime = value as Record<string, unknown>;
  if (runtime.type === "fixed") {
    return true;
  }
  if (runtime.type === "scale") {
    return runtime.factor === undefined || isSetNumber(runtime.factor);
  }
  if (runtime.type === "duration") {
    return runtime.duration_s === undefined || isSetNumber(runtime.duration_s);
  }
  if (runtime.type === "et") {
    return true;
  }
  return false;
}

function isOptionalNumberList(value: unknown): boolean {
  return value === undefined || value === null || (Array.isArray(value) && value.every(isSetNumber));
}

function isClipboardSubarea(value: unknown): value is SubArea {
  if (!value || typeof value !== "object") {
    return false;
  }
  const subarea = value as Record<string, unknown>;
  return (
    (subarea.name === undefined || subarea.name === null || typeof subarea.name === "string") &&
    (subarea.color === undefined ||
      subarea.color === null ||
      (typeof subarea.color === "string" && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(subarea.color))) &&
    isClipboardShape(subarea.shape)
  );
}

function isClipboardSchedule(value: unknown): value is Schedule {
  if (!value || typeof value !== "object") {
    return false;
  }
  const schedule = value as Partial<Schedule> & Record<string, unknown>;
  return (
    typeof schedule.id === "string" &&
    schedule.id.length > 0 &&
    typeof schedule.sequence_id === "string" &&
    schedule.sequence_id.length > 0 &&
    (schedule.name === undefined || schedule.name === null || typeof schedule.name === "string") &&
    (schedule.enabled === undefined || schedule.enabled === null || typeof schedule.enabled === "boolean") &&
    (schedule.when === undefined || schedule.when === null || isClipboardScheduleWhen(schedule.when)) &&
    isOptionalNumberList(schedule.months) &&
    isOptionalNumberList(schedule.weekdays) &&
    (schedule.anchor === undefined ||
      schedule.anchor === null ||
      schedule.anchor === "start" ||
      schedule.anchor === "finish") &&
    (schedule.runtime === undefined ||
      schedule.runtime === null ||
      isClipboardScheduleRuntime(schedule.runtime))
  );
}

function serializeClipboardItem(item: ClipboardItem): string {
  let payload: ClipboardPayload;
  if (item.kind === "emitter") {
    payload = { type: EMITTER_CLIPBOARD_TYPE, version: CLIPBOARD_VERSION, emitter: item.value };
  } else if (item.kind === "cutout") {
    payload = { type: CUTOUT_CLIPBOARD_TYPE, version: CLIPBOARD_VERSION, cutout: item.value };
  } else if (item.kind === "sequence") {
    payload = { type: SEQUENCE_CLIPBOARD_TYPE, version: CLIPBOARD_VERSION, sequence: item.value };
  } else if (item.kind === "schedule") {
    payload = { type: SCHEDULE_CLIPBOARD_TYPE, version: CLIPBOARD_VERSION, schedule: item.value };
  } else {
    payload = { type: SUBAREA_CLIPBOARD_TYPE, version: CLIPBOARD_VERSION, subarea: item.value };
  }
  return JSON.stringify(payload);
}

function parseClipboardItem(text: string): ClipboardItem | null {
  try {
    const parsed = JSON.parse(text) as Partial<ClipboardPayload>;
    if (parsed.version !== CLIPBOARD_VERSION) {
      return null;
    }
    if (parsed.type === EMITTER_CLIPBOARD_TYPE && isClipboardEmitter(parsed.emitter)) {
      return { kind: "emitter", value: clone(parsed.emitter) };
    }
    if (parsed.type === CUTOUT_CLIPBOARD_TYPE && isClipboardShape(parsed.cutout)) {
      return { kind: "cutout", value: clone(parsed.cutout) };
    }
    if (parsed.type === SEQUENCE_CLIPBOARD_TYPE && isClipboardSequence(parsed.sequence)) {
      return { kind: "sequence", value: clone(parsed.sequence) };
    }
    if (parsed.type === SCHEDULE_CLIPBOARD_TYPE && isClipboardSchedule(parsed.schedule)) {
      return { kind: "schedule", value: clone(parsed.schedule) };
    }
    if (parsed.type === SUBAREA_CLIPBOARD_TYPE && isClipboardSubarea(parsed.subarea)) {
      return { kind: "subarea", value: clone(parsed.subarea) };
    }
    return null;
  } catch {
    return null;
  }
}

function isIrrigateClipboardText(text: string): boolean {
  try {
    const parsed = JSON.parse(text) as { type?: unknown; version?: unknown };
    return (
      parsed.version === CLIPBOARD_VERSION &&
      (parsed.type === EMITTER_CLIPBOARD_TYPE ||
        parsed.type === CUTOUT_CLIPBOARD_TYPE ||
        parsed.type === SEQUENCE_CLIPBOARD_TYPE ||
        parsed.type === SCHEDULE_CLIPBOARD_TYPE ||
        parsed.type === SUBAREA_CLIPBOARD_TYPE)
    );
  } catch {
    return false;
  }
}

function pruneZoneFromStep(node: Step, zoneId: string): Step | null {
  if (node.kind === "zone") {
    return node.zone_id === zoneId ? null : node;
  }
  const steps = node.steps
    .map((step) => pruneZoneFromStep(step, zoneId))
    .filter((step): step is Step => step !== null);
  if (steps.length === 0) {
    return null;
  }
  return { kind: node.kind, steps };
}

function isGroup(node: Step): node is GroupStep {
  return node.kind === "serial" || node.kind === "parallel";
}

function pathEquals(a: (string | number)[], b: (string | number)[]): boolean {
  return a.length === b.length && a.every((part, index) => part === b[index]);
}

function isPathPrefix(prefix: (string | number)[], path: (string | number)[]): boolean {
  return (
    prefix.length <= path.length &&
    prefix.every((part, index) => part === path[index])
  );
}

type StepDropPosition = "before" | "after" | "inside";

interface StepDrag {
  sequenceId: string;
  path: (string | number)[];
}

interface StepDropTarget extends StepDrag {
  position: StepDropPosition;
}

type ReorderList =
  | { kind: "zones" }
  | { kind: "emitters"; zoneId: string }
  | { kind: "areas" }
  | { kind: "cutouts"; areaId: string }
  | { kind: "subareas"; areaId: string }
  | { kind: "schedules" };

type ReorderPosition = "before" | "after";

interface ReorderDrag {
  list: ReorderList;
  index: number;
}

interface ReorderDropTarget extends ReorderDrag {
  position: ReorderPosition;
}

function reorderListKey(list: ReorderList): string {
  if (list.kind === "emitters") {
    return `emitters:${list.zoneId}`;
  }
  if (list.kind === "cutouts" || list.kind === "subareas") {
    return `${list.kind}:${list.areaId}`;
  }
  return list.kind;
}

function reorderDestinationIndex(
  from: number,
  target: number,
  position: ReorderPosition,
): number {
  const destination = position === "after" ? target + 1 : target;
  return from < destination ? destination - 1 : destination;
}

/* ------------------------------------------------------------------ */
/* Small form helpers                                                  */
/* ------------------------------------------------------------------ */

interface TextOptions {
  placeholder?: string;
  type?: string;
  mono?: boolean;
  disabled?: boolean;
}

function textInput(
  value: string | undefined,
  onChange: (value: string) => void,
  opts: TextOptions = {},
): TemplateResult {
  return html`<input
    type=${opts.type ?? "text"}
    class=${opts.mono ? "mono" : ""}
    .value=${value ?? ""}
    placeholder=${opts.placeholder ?? ""}
    ?disabled=${opts.disabled ?? false}
    @input=${(event: Event) => onChange((event.target as HTMLInputElement).value)}
  />`;
}

interface EntityPickerOptions {
  label?: string;
  domains?: string[];
}

function entityPicker(
  hass: unknown,
  value: string | undefined,
  onChange: (value: string | undefined) => void,
  opts: EntityPickerOptions = {},
): TemplateResult {
  const tooltip = value ? entityDisplayName(hass, value) : (opts.label ?? "");
  return html`<ha-entity-picker
    .hass=${hass}
    .value=${value ?? ""}
    .includeDomains=${opts.domains ?? ENTITY_DOMAINS}
    .ariaLabel=${opts.label ?? ""}
    title=${tooltip}
    allow-custom-entity
    @value-changed=${(event: CustomEvent<{ value?: string }>) =>
      onChange(event.detail.value || undefined)}
  ></ha-entity-picker>`;
}

type UpdatableElement = HTMLElement & { updateComplete?: Promise<unknown> };

async function matchEntityPickerHeight(picker: UpdatableElement): Promise<void> {
  await customElements.whenDefined("ha-entity-picker");
  await picker.updateComplete;
  const generic = picker.shadowRoot?.querySelector("ha-generic-picker") as
    | UpdatableElement
    | null;
  if (!generic) {
    return;
  }
  await customElements.whenDefined("ha-generic-picker");
  await generic.updateComplete;
  const genericShadow = generic.shadowRoot;
  if (genericShadow && !genericShadow.querySelector("style[data-irrigate-picker-popup]")) {
    const popupStyle = document.createElement("style");
    popupStyle.dataset.irrigatePickerPopup = "";
    popupStyle.textContent =
      "wa-popover { --body-width: min(560px, calc(100vw - 32px)) !important; }";
    genericShadow.appendChild(popupStyle);
  }
  const field = genericShadow?.querySelector("ha-picker-field") as
    | UpdatableElement
    | null;
  if (!field) {
    return;
  }
  await customElements.whenDefined("ha-picker-field");
  await field.updateComplete;
  const shadow = field.shadowRoot;
  if (!shadow || shadow.querySelector("style[data-irrigate-picker-height]")) {
    return;
  }
  // Home Assistant's picker defaults to a 56px field; match our 36px inputs.
  const style = document.createElement("style");
  style.dataset.irrigatePickerHeight = "";
  style.textContent =
    "ha-combo-box-item { --ha-combo-box-item-min-height: 36px !important; " +
    "--ha-combo-box-item-two-line-min-height: 36px !important; }";
  shadow.appendChild(style);
}

function timeInput(value: string | undefined, onChange: (value: string) => void): TemplateResult {
  return html`<input
    type="time"
    .value=${value ?? "06:00"}
    @change=${(event: Event) => onChange((event.target as HTMLInputElement).value || "06:00")}
  />`;
}

interface NumberOptions {
  placeholder?: string;
  step?: string | number;
  min?: number;
  max?: number;
  disabled?: boolean;
}

function numberInput(
  value: number | undefined | null,
  onChange: (value: number | undefined) => void,
  opts: NumberOptions = {},
): TemplateResult {
  const display = value === undefined || value === null ? "" : String(value);
  return html`<input
    type="number"
    .value=${display}
    placeholder=${opts.placeholder ?? ""}
    step=${opts.step ?? "any"}
    min=${opts.min ?? nothing}
    max=${opts.max ?? nothing}
    ?disabled=${opts.disabled ?? false}
    @change=${(event: Event) => onChange(parseNumber((event.target as HTMLInputElement).value))}
  />`;
}

function minutesInput(
  seconds: number | undefined | null,
  onChange: (seconds: number | undefined) => void,
  opts: NumberOptions = {},
): TemplateResult {
  const minutes = seconds === undefined || seconds === null ? undefined : seconds / 60;
  return numberInput(
    minutes,
    (value) => onChange(value === undefined ? undefined : value * 60),
    { min: 0, step: "any", ...opts },
  );
}

interface SelectOptions {
  placeholder?: string;
  disabled?: boolean;
}

function selectInput(
  value: string | undefined,
  options: { value: string; label: string }[],
  onChange: (value: string) => void,
  opts: SelectOptions = {},
): TemplateResult {
  return html`<select
    ?disabled=${opts.disabled ?? false}
    @change=${(event: Event) => onChange((event.target as HTMLSelectElement).value)}
  >
    ${opts.placeholder !== undefined ? html`<option value="" ?selected=${!value}>${opts.placeholder}</option>` : nothing}
    ${options.map(
      (option) =>
        html`<option value=${option.value} ?selected=${value === option.value}>${option.label}</option>`,
    )}
  </select>`;
}

function checkboxInput(
  checked: boolean,
  onChange: (value: boolean) => void,
  label: string,
): TemplateResult {
  return html`<label class="check">
    <input
      type="checkbox"
      .checked=${checked}
      @change=${(event: Event) => onChange((event.target as HTMLInputElement).checked)}
    />
    <span>${label}</span>
  </label>`;
}

function colorInput(value: string, onChange: (value: string) => void): TemplateResult {
  return html`<input
    type="color"
    .value=${value}
    @change=${(event: Event) => onChange((event.target as HTMLInputElement).value)}
  />`;
}

function field(
  label: string,
  control: TemplateResult,
  hint?: string,
  options: { wide?: boolean } = {},
): TemplateResult {
  return html`<label class="field ${options.wide ? "wide" : ""}">
    <span class="label">${label}</span>
    ${control}
    ${hint ? html`<span class="hint">${hint}</span>` : nothing}
  </label>`;
}

function disclosureTriangleIcon(): TemplateResult {
  return svg`<svg
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M5.5 3.5L11.5 8L5.5 12.5Z" />
  </svg>`;
}

function dragHandleIcon(): TemplateResult {
  return svg`<svg
    width="10"
    height="14"
    viewBox="0 0 10 14"
    fill="currentColor"
    aria-hidden="true"
  >
    <circle cx="3" cy="2.5" r="1.1" />
    <circle cx="7" cy="2.5" r="1.1" />
    <circle cx="3" cy="7" r="1.1" />
    <circle cx="7" cy="7" r="1.1" />
    <circle cx="3" cy="11.5" r="1.1" />
    <circle cx="7" cy="11.5" r="1.1" />
  </svg>`;
}

function stepKindToggleIcon(kind: "serial" | "parallel"): TemplateResult {
  const knobX = kind === "parallel" ? 13.5 : 5.5;
  return svg`<svg width="19" height="12" viewBox="0 0 19 12" aria-hidden="true">
    <rect x="0.5" y="0.5" width="18" height="11" rx="5.5" fill="currentColor" fill-opacity="0.16" />
    <circle cx=${knobX} cy="6" r="3.5" fill="currentColor" />
  </svg>`;
}

function itemTitle(
  title: TemplateResult,
  tags: TemplateResult[],
  subtitle: TemplateResult | string,
  reorderHandle?: TemplateResult,
): TemplateResult {
  return html`<div class="card-title">
    ${reorderHandle ?? nothing}
    <span class="collapse-caret" aria-hidden="true">${disclosureTriangleIcon()}</span>
    <div class="card-title-body">
      <div class="card-title-row">${title}${tags}</div>
      <span class="collapsed-summary">${subtitle}</span>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Configurator element                                                */
/* ------------------------------------------------------------------ */

export class IrrigateConfigurator extends LitElement {
  static properties = {
    hass: { attribute: false },
    config: { state: true },
    loading: { state: true },
    saving: { state: true },
    dirty: { state: true },
    error: { state: true },
    status: { state: true },
    warnings: { state: true },
    entryId: { state: true },
    tab: { state: true },
    plan: { state: true },
    previewSeq: { state: true },
    previewMode: { state: true },
    previewScale: { state: true },
    previewDurationMin: { state: true },
    previewLoading: { state: true },
    previewError: { state: true },
    runtimeStatus: { state: true },
    runtimeHistory: { state: true },
    runtimeError: { state: true },
    runtimeAction: { state: true },
    runDialogZoneId: { state: true },
    runDialogMode: { state: true },
    runDialogError: { state: true },
  };

  hass: any = null;
  config: Config | null = null;
  loading = true;
  saving = false;
  dirty = false;
  error: string | null = null;
  status: string | null = null;
  warnings: string[] = [];
  entryId: string | null = null;
  tab: Tab = "areas";
  plan: TimelinePlan | null = null;
  previewSeq = "";
  previewMode: "scale" | "duration" = "scale";
  previewScale = 1;
  previewDurationMin = 10;
  previewLoading = false;
  previewError: string | null = null;
  runtimeStatus: RuntimeStatus | null = null;
  runtimeHistory: RuntimeRunRecord[] = [];
  runtimeError: string | null = null;
  runtimeAction: string | null = null;
  runDialogZoneId: string | null = null;
  runDialogMode: "manual" | "weather" = "manual";
  runDialogError: string | null = null;

  private loadStarted = false;
  private runtimePollTimer: number | null = null;
  private historyLoaded = false;
  private manualMinutes: Record<string, number> = {};
  private collapsed = new Set<string>();
  private hiddenSchematicKinds = new Set<SchematicKind>();
  private clipboardItem: ClipboardItem | null = null;
  private dragStep: StepDrag | null = null;
  private dropTarget: StepDropTarget | null = null;
  private reorderDrag: ReorderDrag | null = null;
  private reorderDropTarget: ReorderDropTarget | null = null;
  private layoutViews: Partial<Record<LayoutTab, LayoutViewState>> = {};
  private layoutPanDrag: {
    tab: LayoutTab;
    pointerId: number;
    lastClientX: number;
    lastClientY: number;
  } | null = null;

  connectedCallback(): void {
    super.connectedCallback();
    this.maybeLoad();
    if (this.loadStarted) {
      void this.refreshRuntime();
      this.scheduleRuntimePoll(1000);
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.runtimePollTimer !== null) {
      window.clearTimeout(this.runtimePollTimer);
      this.runtimePollTimer = null;
    }
  }

  protected willUpdate(): void {
    this.maybeLoad();
  }

  protected updated(): void {
    this.syncEntityPickerHeights();
    this.syncRunDialog();
  }

  private syncRunDialog(): void {
    if (this.runDialogZoneId === null) {
      return;
    }
    const dialog = this.renderRoot.querySelector<HTMLDialogElement>("dialog.run-dialog");
    if (dialog && !dialog.open) {
      dialog.showModal();
      const input = dialog.querySelector<HTMLInputElement>("input[type=number]");
      input?.focus();
      input?.select();
    }
  }

  private syncEntityPickerHeights(): void {
    for (const picker of this.renderRoot.querySelectorAll<UpdatableElement>("ha-entity-picker")) {
      void matchEntityPickerHeight(picker);
    }
  }

  private maybeLoad(): void {
    if (this.hass && !this.loadStarted) {
      this.loadStarted = true;
      void this.load();
    }
  }

  private async callWS<T>(message: Record<string, unknown>): Promise<T> {
    if (!this.hass || typeof this.hass.callWS !== "function") {
      throw new Error("Home Assistant connection is not available");
    }
    return (await this.hass.callWS(message)) as T;
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.error = null;
    try {
      const response = await this.callWS<GetConfigResponse>({ type: "irrigate/config/get" });
      this.entryId = response.entry_id;
      this.config = response.config;
      this.warnings = response.warnings ?? [];
      this.dirty = false;
      this.status = null;
      this.plan = null;
      this.previewError = null;
      this.layoutViews = {};
      this.layoutPanDrag = null;
      this.initializeCollapsedLists();
      this.ensurePreviewSequence();
      this.runtimeHistory = [];
      this.historyLoaded = false;
      this.runtimeError = null;
      this.closeRunDialog();
      void this.refreshRuntime();
      this.scheduleRuntimePoll(1000);
    } catch (err) {
      this.error = errorMessage(err);
    } finally {
      this.loading = false;
    }
  }

  private async reload(): Promise<void> {
    if (this.dirty && !window.confirm("Discard unsaved changes and reload from Home Assistant?")) {
      return;
    }
    await this.load();
  }

  private async save(): Promise<void> {
    if (!this.config || this.saving) {
      return;
    }
    this.saving = true;
    this.error = null;
    this.status = null;
    try {
      const response = await this.callWS<SaveConfigResponse>({
        type: "irrigate/config/save",
        entry_id: this.entryId ?? undefined,
        config: this.config,
      });
      this.config = response.config;
      this.warnings = response.warnings ?? [];
      this.dirty = false;
      this.status = "Configuration saved";
      this.ensurePreviewSequence();
      void this.refreshRuntime();
    } catch (err) {
      this.error = errorMessage(err);
    } finally {
      this.saving = false;
    }
  }

  private scheduleRuntimePoll(delay: number): void {
    if (this.runtimePollTimer !== null) {
      window.clearTimeout(this.runtimePollTimer);
      this.runtimePollTimer = null;
    }
    if (!this.isConnected || !this.hass) {
      return;
    }
    this.runtimePollTimer = window.setTimeout(async () => {
      this.runtimePollTimer = null;
      await this.refreshRuntime();
      this.scheduleRuntimePoll(this.runtimeStatus?.active_runs.length ? 1000 : 5000);
    }, delay);
  }

  private async refreshRuntime(): Promise<void> {
    if (!this.hass || typeof this.hass.callWS !== "function") {
      return;
    }
    try {
      const status = await this.callWS<RuntimeStatus>({
        type: "irrigate/runtime/status",
        entry_id: this.entryId ?? undefined,
      });
      const previous = this.runtimeStatus;
      const previousIds = new Set((previous?.active_runs ?? []).map((run) => run.run_id));
      const currentIds = new Set(status.active_runs.map((run) => run.run_id));
      let changed = previousIds.size !== currentIds.size || !this.historyLoaded;
      for (const runId of currentIds) {
        if (!previousIds.has(runId)) {
          changed = true;
        }
      }
      for (const runId of previousIds) {
        if (!currentIds.has(runId)) {
          changed = true;
        }
      }
      if (previous) {
        for (const run of status.active_runs) {
          const old = previous.active_runs.find((item) => item.run_id === run.run_id);
          if (old && old.state !== run.state) {
            changed = true;
          }
        }
      }
      this.runtimeStatus = status;
      if (changed) {
        void this.refreshHistory();
      }
    } catch (err) {
      console.debug("Irrigate runtime status poll failed", err);
    }
  }

  private async refreshHistory(): Promise<void> {
    if (!this.hass || typeof this.hass.callWS !== "function") {
      return;
    }
    try {
      const response = await this.callWS<RuntimeHistoryResponse>({
        type: "irrigate/runtime/history",
        entry_id: this.entryId ?? undefined,
        limit: 50,
      });
      const runs = response.runs ?? [];
      const known = new Set(this.runtimeHistory.map((run) => run.run_id));
      if (!this.historyLoaded) {
        if (runs.length > INITIAL_EXPANDED_LIST_LIMIT) {
          for (const run of runs) {
            this.collapsed.add(`history:${run.run_id}`);
          }
        }
        this.historyLoaded = true;
      } else {
        for (const run of runs) {
          if (!known.has(run.run_id)) {
            this.collapsed.delete(`history:${run.run_id}`);
          }
        }
      }
      this.runtimeHistory = runs;
    } catch (err) {
      console.debug("Irrigate run history fetch failed", err);
    }
  }

  private async controlRun(
    action: "pause" | "resume" | "cancel",
    runId?: string,
  ): Promise<void> {
    const key = `${action}:${runId ?? "all"}`;
    if (this.runtimeAction) {
      return;
    }
    this.runtimeAction = key;
    this.runtimeError = null;
    try {
      await this.callWS<RuntimeControlResponse>({
        type: `irrigate/runtime/${action}`,
        entry_id: this.entryId ?? undefined,
        run_id: runId,
      });
      this.status =
        action === "pause"
          ? "Paused run. All zone valves were closed."
          : action === "resume"
            ? "Resumed run with the remaining durations."
            : "Cancelled run and closed all valves.";
      await this.refreshRuntime();
      await this.refreshHistory();
    } catch (err) {
      this.runtimeError = errorMessage(err);
    } finally {
      this.runtimeAction = null;
    }
  }

  private async startSequenceRun(sequenceId: string): Promise<void> {
    if (this.dirty) {
      this.runtimeError = "Save configuration changes before starting a run.";
      return;
    }
    const key = `start_sequence:${sequenceId}`;
    if (this.runtimeAction) {
      return;
    }
    this.runtimeAction = key;
    this.runtimeError = null;
    try {
      const result = await this.callWS<RuntimeStartResponse>({
        type: "irrigate/runtime/start_sequence",
        entry_id: this.entryId ?? undefined,
        sequence_id: sequenceId,
      });
      const name = result.run.sequence_name || sequenceId;
      const warningCount = result.warnings?.length ?? 0;
      this.status = `Started ${name}${warningCount ? ` (${warningCount} warning${warningCount === 1 ? "" : "s"})` : ""}`;
      await this.refreshRuntime();
      await this.refreshHistory();
    } catch (err) {
      this.runtimeError = errorMessage(err);
    } finally {
      this.runtimeAction = null;
    }
  }

  private manualMinutesFor(zone: Zone): number {
    const stored = this.manualMinutes[zone.id];
    if (stored !== undefined && Number.isFinite(stored)) {
      return stored;
    }
    if (
      zone.max_runtime_s !== undefined &&
      zone.max_runtime_s !== null &&
      zone.max_runtime_s > 0
    ) {
      return Math.max(
        0.01,
        Math.min(5, Math.floor((zone.max_runtime_s / 60) * 100) / 100),
      );
    }
    return 5;
  }

  private setManualMinutes(zoneId: string, raw: string): void {
    const parsed = parseNumber(raw);
    if (parsed !== undefined && parsed > 0) {
      this.manualMinutes[zoneId] = parsed;
    }
  }

  private zoneRunWeather(zone: Zone) {
    const weather = this.runtimeStatus?.weather;
    if (!weather) {
      return null;
    }
    return weather.zones[zone.id] ?? null;
  }

  private zoneRunError(zone: Zone, mode: "manual" | "weather"): string | null {
    if (this.dirty) {
      return "Save configuration changes before starting a run.";
    }
    if (zone.allow_manual === false) {
      return "Manual runs are disabled for this zone.";
    }
    if (!zone.entity_id) {
      return "Assign a valve entity before starting a run.";
    }
    if (this.runtimeAction !== null) {
      return "Another run action is in progress.";
    }
    if (
      this.runtimeStatus?.active_runs.some(
        (run) => run.kind === "zone" && run.zone_id === zone.id,
      )
    ) {
      return "This zone already has an active manual run.";
    }
    let duration: number;
    if (mode === "weather") {
      const weather = this.runtimeStatus?.weather;
      if (!weather) {
        return "Weather calculation status has not loaded yet.";
      }
      if (!weather.available) {
        return weather.error ?? "Weather and ET calculations are unavailable.";
      }
      const info = this.zoneRunWeather(zone);
      if (!info) {
        return "No weather calculation is available for this zone.";
      }
      if (info.error) {
        return info.error;
      }
      if (info.duration_s === null) {
        return "Weather runtime could not be calculated for this zone.";
      }
      duration = info.duration_s;
      if (duration <= 1e-6) {
        return "No irrigation is needed with the current weather and rainfall.";
      }
    } else {
      const minutes = this.manualMinutesFor(zone);
      duration = Math.round(minutes * 60 * 1000) / 1000;
      if (!Number.isFinite(duration) || duration <= 0) {
        return "Enter a duration greater than zero.";
      }
    }
    if (
      zone.max_runtime_s !== undefined &&
      zone.max_runtime_s !== null &&
      duration > zone.max_runtime_s + 1e-6
    ) {
      return `Duration exceeds the zone maximum of ${formatDuration(zone.max_runtime_s)}.`;
    }
    return null;
  }

  private manualRunError(zone: Zone): string | null {
    return this.zoneRunError(zone, "manual");
  }

  private openRunDialog(zone: Zone): void {
    this.runDialogError = null;
    this.runDialogMode = "manual";
    this.runDialogZoneId = zone.id;
  }

  private closeRunDialog(): void {
    const dialog = this.renderRoot.querySelector<HTMLDialogElement>("dialog.run-dialog");
    if (dialog?.open) {
      dialog.close();
    }
    this.runDialogZoneId = null;
    this.runDialogError = null;
  }

  private submitZoneRun(zone: Zone): void {
    const error = this.zoneRunError(zone, this.runDialogMode);
    if (error) {
      this.runDialogError = error;
      return;
    }
    const mode = this.runDialogMode;
    this.closeRunDialog();
    void this.startZoneRun(zone, mode);
  }

  private async startZoneRun(zone: Zone, mode: "manual" | "weather" = "manual"): Promise<void> {
    const error = this.zoneRunError(zone, mode);
    if (error) {
      this.runtimeError = error;
      return;
    }
    const key = `start_zone:${zone.id}`;
    const message: Record<string, unknown> = {
      type: "irrigate/runtime/start_zone",
      entry_id: this.entryId ?? undefined,
      zone_id: zone.id,
    };
    if (mode === "weather") {
      message.use_weather = true;
    } else {
      const minutes = this.manualMinutesFor(zone);
      message.duration_s = Math.round(minutes * 60 * 1000) / 1000;
    }
    this.runtimeAction = key;
    this.runtimeError = null;
    try {
      const result = await this.callWS<RuntimeStartResponse>(message);
      const name = result.run.zone_name || zone.name || zone.id;
      const warningCount = result.warnings?.length ?? 0;
      this.status = `Started ${name}${warningCount ? ` (${warningCount} warning${warningCount === 1 ? "" : "s"})` : ""}`;
      await this.refreshRuntime();
      await this.refreshHistory();
    } catch (err) {
      this.runtimeError = errorMessage(err);
    } finally {
      this.runtimeAction = null;
    }
  }

  private ensurePreviewSequence(): void {
    const sequences = this.config?.sequences ?? [];
    if (!sequences.some((sequence) => sequence.id === this.previewSeq)) {
      this.previewSeq = sequences[0]?.id ?? "";
    }
  }

  private mutate(fn: (config: Config) => void): void {
    if (!this.config) {
      return;
    }
    const next = clone(this.config);
    fn(next);
    this.config = next;
    this.dirty = true;
    this.status = null;
    this.error = null;
    this.plan = null;
    this.previewError = null;
  }

  private setField(path: (string | number)[], value: unknown): void {
    this.mutate((config) => setAt(config, path, value));
  }

  private initializeCollapsedLists(): void {
    this.collapsed.clear();
    const config = this.config;
    if (!config) {
      return;
    }
    const collapseIfMany = <T,>(items: T[], keyFor: (item: T, index: number) => string): void => {
      if (items.length <= INITIAL_EXPANDED_LIST_LIMIT) {
        return;
      }
      items.forEach((item, index) => this.collapsed.add(keyFor(item, index)));
    };
    collapseIfMany(config.zones, (zone) => `zone:${zone.id}`);
    for (const zone of config.zones) {
      collapseIfMany(zone.emitters ?? [], (_, index) => `emitter:${zone.id}:${index}`);
    }
    collapseIfMany(config.areas, (area) => `area:${area.id}`);
    for (const area of config.areas) {
      collapseIfMany(area.subareas ?? [], (_, index) => `subarea:${area.id}:${index}`);
      collapseIfMany(area.cutouts ?? [], (_, index) => `cutout:${area.id}:${index}`);
    }
    collapseIfMany(config.controllers, (controller) => `controller:${controller.id}`);
    collapseIfMany(config.sequences, (sequence) => `sequence:${sequence.id}`);
    collapseIfMany(config.schedules, (schedule) => `schedule:${schedule.id}`);
    collapseIfMany(config.hydraulics.nodes ?? [], (node) => `node:${node.id}`);
    collapseIfMany(
      config.hydraulics.edges ?? [],
      (edge, index) => `edge:${edge.from}:${edge.to}:${index}`,
    );
  }

  private recordToggle(key: string, event: Event): void {
    const details = event.currentTarget as HTMLDetailsElement;
    if (details.open) {
      this.collapsed.delete(key);
    } else {
      this.collapsed.add(key);
    }
    this.requestUpdate();
  }

  private emitterCollapseKeys(zone: Zone): string[] {
    return (zone.emitters ?? []).map((_, index) => `emitter:${zone.id}:${index}`);
  }

  private zoneCollapseKeys(): string[] {
    return (this.config?.zones ?? []).flatMap((zone) => [
      `zone:${zone.id}`,
      ...this.emitterCollapseKeys(zone),
    ]);
  }

  private cutoutCollapseKeys(area: Area): string[] {
    return (area.cutouts ?? []).map((_, index) => `cutout:${area.id}:${index}`);
  }

  private subareaCollapseKeys(area: Area): string[] {
    return (area.subareas ?? []).map((_, index) => `subarea:${area.id}:${index}`);
  }

  private areaCollapseKeys(): string[] {
    return (this.config?.areas ?? []).flatMap((area) => [
      `area:${area.id}`,
      ...this.subareaCollapseKeys(area),
      ...this.cutoutCollapseKeys(area),
    ]);
  }

  private controllerCollapseKeys(): string[] {
    return (this.config?.controllers ?? []).map((controller) => `controller:${controller.id}`);
  }

  private sequenceCollapseKeys(): string[] {
    return (this.config?.sequences ?? []).map((sequence) => `sequence:${sequence.id}`);
  }

  private scheduleCollapseKeys(): string[] {
    return (this.config?.schedules ?? []).map((schedule) => `schedule:${schedule.id}`);
  }

  private nodeCollapseKeys(): string[] {
    return (this.config?.hydraulics.nodes ?? []).map((node) => `node:${node.id}`);
  }

  private edgeCollapseKeys(): string[] {
    return (this.config?.hydraulics.edges ?? []).map(
      (edge, index) => `edge:${edge.from}:${edge.to}:${index}`,
    );
  }

  private allCollapsed(keys: string[]): boolean {
    return keys.length > 0 && keys.every((key) => this.collapsed.has(key));
  }

  private toggleAllCollapsed(keys: string[]): void {
    const collapse = !this.allCollapsed(keys);
    for (const key of keys) {
      if (collapse) {
        this.collapsed.add(key);
      } else {
        this.collapsed.delete(key);
      }
    }
    this.requestUpdate();
  }

  private toggleSectionCollapsed(key: string): void {
    if (this.collapsed.has(key)) {
      this.collapsed.delete(key);
    } else {
      this.collapsed.add(key);
    }
    this.requestUpdate();
  }

  private toggleSchematicKind(kind: SchematicKind): void {
    if (this.hiddenSchematicKinds.has(kind)) {
      this.hiddenSchematicKinds.delete(kind);
    } else {
      this.hiddenSchematicKinds.add(kind);
    }
    this.requestUpdate();
  }

  private renderSectionCollapseButton(key: string, label: string, disabled = false): TemplateResult {
    const collapsed = this.collapsed.has(key);
    const accessibleLabel = `${collapsed ? "Expand" : "Collapse"} ${label}`;
    return html`<button
      class="small icon-button disclosure-toggle"
      ?disabled=${disabled}
      title=${accessibleLabel}
      aria-label=${accessibleLabel}
      aria-expanded=${!collapsed}
      @click=${() => this.toggleSectionCollapsed(key)}
    >
      ${disclosureTriangleIcon()}
    </button>`;
  }

  private renderActionButton(
    icon: ActionIconName,
    label: string,
    onClick: () => void,
    options: { danger?: boolean; disabled?: boolean; primary?: boolean; tooltip?: string } = {},
  ): TemplateResult {
    const classes = ["small", "icon-button"];
    if (options.primary) {
      classes.push("primary");
    }
    if (options.danger) {
      classes.push("danger");
    }
    return html`<button
      class=${classes.join(" ")}
      ?disabled=${options.disabled === true}
      title=${options.tooltip ?? label}
      aria-label=${label}
      @click=${(event: Event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick();
      }}
    >
      ${actionIcon(icon)}
    </button>`;
  }

  private renderTextActionButton(
    text: string,
    label: string,
    onClick: () => void,
    options: { disabled?: boolean } = {},
  ): TemplateResult {
    return html`<button
      class="small"
      ?disabled=${options.disabled === true}
      title=${label}
      aria-label=${label}
      @click=${(event: Event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick();
      }}
    >
      ${text}
    </button>`;
  }

  private renderStepDragHandle(
    sequenceId: string,
    path: (string | number)[],
  ): TemplateResult {
    return html`<span
      class="drag-handle"
      draggable="true"
      title="Drag to reorder"
      aria-label="Drag to reorder"
      @dragstart=${(event: DragEvent) => this.startStepDrag(event, sequenceId, path)}
      @dragend=${() => this.endStepDrag()}
    >
      ${dragHandleIcon()}
    </span>`;
  }

  private stepDragClasses(sequenceId: string, path: (string | number)[]): string {
    const classes: string[] = [];
    if (this.dragStep?.sequenceId === sequenceId && pathEquals(this.dragStep.path, path)) {
      classes.push("dragging");
    }
    const target = this.dropTarget;
    if (target?.sequenceId === sequenceId && pathEquals(target.path, path)) {
      classes.push(target.position === "inside" ? "drop-inside" : `drop-${target.position}`);
    }
    return classes.join(" ");
  }

  private updateDropTarget(target: StepDropTarget | null): void {
    const current = this.dropTarget;
    if (!current && !target) {
      return;
    }
    if (
      current &&
      target &&
      current.sequenceId === target.sequenceId &&
      current.position === target.position &&
      pathEquals(current.path, target.path)
    ) {
      return;
    }
    this.dropTarget = target;
    this.requestUpdate();
  }

  private isValidStepDrop(
    sequenceId: string,
    targetPath: (string | number)[],
    position: StepDropPosition,
  ): boolean {
    const drag = this.dragStep;
    if (!drag || drag.sequenceId !== sequenceId) {
      return false;
    }
    if (position === "inside") {
      return !pathEquals(drag.path, targetPath) && !isPathPrefix(drag.path, targetPath);
    }
    return (
      !pathEquals(drag.path, targetPath) &&
      !isPathPrefix(drag.path, targetPath) &&
      !isPathPrefix(targetPath, drag.path)
    );
  }

  private startStepDrag(
    event: DragEvent,
    sequenceId: string,
    path: (string | number)[],
  ): void {
    this.dragStep = { sequenceId, path: [...path] };
    this.updateDropTarget(null);
    const handle = event.currentTarget as HTMLElement;
    const item = handle.closest(".step-leaf, .step-group") as HTMLElement | null;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData(
        "text/plain",
        JSON.stringify({ type: "irrigate.step", sequenceId, path }),
      );
      if (item) {
        event.dataTransfer.setDragImage(item, 16, 16);
      }
    }
    this.requestUpdate();
  }

  private endStepDrag(): void {
    if (!this.dragStep && !this.dropTarget) {
      return;
    }
    this.dragStep = null;
    this.dropTarget = null;
    this.requestUpdate();
  }

  private handleLeafDragOver(
    event: DragEvent,
    sequenceId: string,
    path: (string | number)[],
  ): void {
    if (!this.dragStep) {
      return;
    }
    event.stopPropagation();
    const current = event.currentTarget as HTMLElement;
    const rect = current.getBoundingClientRect();
    const position: StepDropPosition =
      event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    if (!this.isValidStepDrop(sequenceId, path, position)) {
      this.updateDropTarget(null);
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    this.updateDropTarget({ sequenceId, path: [...path], position });
  }

  private handleLeafDrop(
    event: DragEvent,
    sequenceId: string,
    path: (string | number)[],
  ): void {
    if (!this.dragStep) {
      return;
    }
    event.stopPropagation();
    const current = event.currentTarget as HTMLElement;
    const rect = current.getBoundingClientRect();
    const position: StepDropPosition =
      event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    this.finishStepDrop(event, sequenceId, path, position);
  }

  private resolveGroupDragTarget(
    event: DragEvent,
    path: (string | number)[],
  ): { path: (string | number)[]; position: StepDropPosition } {
    const current = event.currentTarget as HTMLElement;
    const target = event.target as Element | null;
    const head = target?.closest?.(".step-group-head") as HTMLElement | null;
    if (path.length > 1 && head && head.closest(".step-group") === current) {
      const rect = head.getBoundingClientRect();
      return {
        path: [...path],
        position: event.clientY < rect.top + rect.height / 2 ? "before" : "after",
      };
    }
    return { path: [...path], position: "inside" };
  }

  private handleGroupDragOver(
    event: DragEvent,
    sequenceId: string,
    path: (string | number)[],
  ): void {
    if (!this.dragStep) {
      return;
    }
    event.stopPropagation();
    const target = this.resolveGroupDragTarget(event, path);
    if (!this.isValidStepDrop(sequenceId, target.path, target.position)) {
      this.updateDropTarget(null);
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    this.updateDropTarget({ sequenceId, ...target });
  }

  private handleGroupDrop(
    event: DragEvent,
    sequenceId: string,
    path: (string | number)[],
  ): void {
    if (!this.dragStep) {
      return;
    }
    event.stopPropagation();
    const target = this.resolveGroupDragTarget(event, path);
    this.finishStepDrop(event, sequenceId, target.path, target.position);
  }

  private finishStepDrop(
    event: DragEvent,
    sequenceId: string,
    targetPath: (string | number)[],
    position: StepDropPosition,
  ): void {
    event.preventDefault();
    const drag = this.dragStep;
    const valid = this.isValidStepDrop(sequenceId, targetPath, position);
    this.dragStep = null;
    this.dropTarget = null;
    if (!drag || !valid) {
      this.requestUpdate();
      return;
    }
    this.moveStep(drag, sequenceId, targetPath, position);
    this.requestUpdate();
  }

  private moveStep(
    drag: StepDrag,
    targetSequenceId: string,
    targetPath: (string | number)[],
    position: StepDropPosition,
  ): void {
    if (drag.sequenceId !== targetSequenceId) {
      return;
    }
    this.mutate((config) => {
      const sequence = config.sequences.find((item) => item.id === drag.sequenceId);
      if (!sequence) {
        return;
      }
      const sourceIndex = drag.path[drag.path.length - 1];
      if (typeof sourceIndex !== "number") {
        return;
      }
      const sourceParent = getAt(
        sequence,
        drag.path.slice(0, -2),
      ) as GroupStep | undefined;
      if (
        !sourceParent ||
        !isGroup(sourceParent) ||
        sourceIndex < 0 ||
        sourceIndex >= sourceParent.steps.length
      ) {
        return;
      }
      let targetParent: GroupStep | undefined;
      let targetStep: Step | undefined;
      if (position === "inside") {
        targetParent = getAt(sequence, targetPath) as GroupStep | undefined;
      } else {
        targetParent = getAt(sequence, targetPath.slice(0, -2)) as GroupStep | undefined;
        targetStep = getAt(sequence, targetPath) as Step | undefined;
      }
      if (!targetParent || !isGroup(targetParent)) {
        return;
      }
      if (position !== "inside" && !targetStep) {
        return;
      }
      const [moved] = sourceParent.steps.splice(sourceIndex, 1);
      if (!moved) {
        return;
      }
      if (position === "inside") {
        targetParent.steps.push(moved);
      } else {
        const index = targetParent.steps.indexOf(targetStep!);
        if (index < 0) {
          return;
        }
        targetParent.steps.splice(position === "after" ? index + 1 : index, 0, moved);
      }
      const pruneEmptyGroups = (group: GroupStep, isRoot: boolean): boolean => {
        group.steps = group.steps.filter((step) => {
          if (step.kind === "zone") {
            return true;
          }
          return pruneEmptyGroups(step, false);
        });
        return isRoot || group.steps.length > 0;
      };
      if (isGroup(sequence.root)) {
        pruneEmptyGroups(sequence.root, true);
      }
    });
  }

  private renderReorderHandle(list: ReorderList, index: number): TemplateResult {
    return html`<span
      class="drag-handle reorder-handle"
      draggable="true"
      title="Drag to reorder"
      aria-label="Drag to reorder"
      @click=${(event: Event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      @dragstart=${(event: DragEvent) => this.startReorderDrag(event, list, index)}
      @dragend=${() => this.endReorderDrag()}
    >
      ${dragHandleIcon()}
    </span>`;
  }

  private reorderClasses(list: ReorderList, index: number): string {
    const key = reorderListKey(list);
    const classes: string[] = [];
    if (
      this.reorderDrag &&
      reorderListKey(this.reorderDrag.list) === key &&
      this.reorderDrag.index === index
    ) {
      classes.push("dragging");
    }
    const target = this.reorderDropTarget;
    if (
      target &&
      reorderListKey(target.list) === key &&
      target.index === index
    ) {
      classes.push(`drop-${target.position}`);
    }
    return classes.join(" ");
  }

  private updateReorderDropTarget(target: ReorderDropTarget | null): void {
    const current = this.reorderDropTarget;
    if (!current && !target) {
      return;
    }
    if (
      current &&
      target &&
      reorderListKey(current.list) === reorderListKey(target.list) &&
      current.index === target.index &&
      current.position === target.position
    ) {
      return;
    }
    this.reorderDropTarget = target;
    this.requestUpdate();
  }

  private startReorderDrag(event: DragEvent, list: ReorderList, index: number): void {
    event.stopPropagation();
    this.reorderDrag = { list: { ...list } as ReorderList, index };
    this.updateReorderDropTarget(null);
    const handle = event.currentTarget as HTMLElement;
    const item = handle.closest(".card, .subcard") as HTMLElement | null;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData(
        "text/plain",
        JSON.stringify({ type: "irrigate.reorder", list, index }),
      );
      if (item) {
        event.dataTransfer.setDragImage(item, 16, 16);
      }
    }
    this.requestUpdate();
  }

  private endReorderDrag(): void {
    if (!this.reorderDrag && !this.reorderDropTarget) {
      return;
    }
    this.reorderDrag = null;
    this.reorderDropTarget = null;
    this.requestUpdate();
  }

  private resolveReorderDropPosition(event: DragEvent, current: HTMLElement): ReorderPosition {
    const summary = current.querySelector(":scope > summary") as HTMLElement | null;
    const rect = (summary ?? current).getBoundingClientRect();
    return event.clientY < rect.top + rect.height / 2 ? "before" : "after";
  }

  private isValidReorderDrop(
    list: ReorderList,
    index: number,
    position: ReorderPosition,
  ): boolean {
    const drag = this.reorderDrag;
    if (!drag || reorderListKey(drag.list) !== reorderListKey(list)) {
      return false;
    }
    if (drag.index === index) {
      return false;
    }
    return reorderDestinationIndex(drag.index, index, position) !== drag.index;
  }

  private handleReorderDragOver(event: DragEvent, list: ReorderList, index: number): void {
    if (!this.reorderDrag) {
      return;
    }
    if (reorderListKey(this.reorderDrag.list) !== reorderListKey(list)) {
      return;
    }
    event.stopPropagation();
    const position = this.resolveReorderDropPosition(event, event.currentTarget as HTMLElement);
    if (!this.isValidReorderDrop(list, index, position)) {
      this.updateReorderDropTarget(null);
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    this.updateReorderDropTarget({ list: { ...list } as ReorderList, index, position });
  }

  private handleReorderDrop(event: DragEvent, list: ReorderList, index: number): void {
    if (!this.reorderDrag) {
      return;
    }
    if (reorderListKey(this.reorderDrag.list) !== reorderListKey(list)) {
      return;
    }
    event.stopPropagation();
    const drag = this.reorderDrag;
    const position = this.resolveReorderDropPosition(event, event.currentTarget as HTMLElement);
    const destination = reorderDestinationIndex(drag.index, index, position);
    const valid = this.isValidReorderDrop(list, index, position);
    this.reorderDrag = null;
    this.reorderDropTarget = null;
    if (!valid) {
      this.requestUpdate();
      return;
    }
    event.preventDefault();
    this.moveListedItem(drag.list, drag.index, destination);
    this.requestUpdate();
  }

  private reindexCollapsed(prefix: string, from: number, to: number): void {
    if (from === to || this.collapsed.size === 0) {
      return;
    }
    const updated = new Set<string>();
    for (const key of this.collapsed) {
      if (!key.startsWith(prefix)) {
        updated.add(key);
        continue;
      }
      const index = Number(key.slice(prefix.length));
      if (!Number.isInteger(index)) {
        updated.add(key);
        continue;
      }
      let next = index;
      if (from < to) {
        if (index === from) {
          next = to;
        } else if (index > from && index <= to) {
          next = index - 1;
        }
      } else if (index === from) {
        next = to;
      } else if (index >= to && index < from) {
        next = index + 1;
      }
      updated.add(`${prefix}${next}`);
    }
    this.collapsed = updated;
  }

  private moveListedItem(list: ReorderList, from: number, to: number): void {
    if (from === to) {
      return;
    }
    if (list.kind === "emitters") {
      this.reindexCollapsed(`emitter:${list.zoneId}:`, from, to);
    } else if (list.kind === "cutouts") {
      this.reindexCollapsed(`cutout:${list.areaId}:`, from, to);
    } else if (list.kind === "subareas") {
      this.reindexCollapsed(`subarea:${list.areaId}:`, from, to);
    }
    this.mutate((config) => {
      let items: unknown[] | undefined;
      if (list.kind === "zones") {
        items = config.zones;
      } else if (list.kind === "emitters") {
        items = config.zones.find((zone) => zone.id === list.zoneId)?.emitters;
      } else if (list.kind === "areas") {
        items = config.areas;
      } else if (list.kind === "cutouts") {
        items = config.areas.find((area) => area.id === list.areaId)?.cutouts;
      } else if (list.kind === "subareas") {
        items = config.areas.find((area) => area.id === list.areaId)?.subareas;
      } else {
        items = config.schedules;
      }
      if (!items || from < 0 || from >= items.length || to < 0 || to >= items.length) {
        return;
      }
      const [item] = items.splice(from, 1);
      if (item === undefined) {
        return;
      }
      items.splice(to, 0, item);
    });
  }

  private renderCollapseAllButton(keys: string[], label = "all"): TemplateResult {
    const collapsed = this.allCollapsed(keys);
    const action = collapsed ? "Expand all" : "Collapse all";
    const accessibleLabel = `${action} ${label}`;
    const icon = collapsed
      ? svg`<svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 2l5 5 5-5M3 9l5 5 5-5" />
        </svg>`
      : svg`<svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 7l5-5 5 5M3 14l5-5 5 5" />
        </svg>`;
    return html`<button
      class="small icon-button"
      ?disabled=${keys.length === 0}
      title=${accessibleLabel}
      aria-label=${accessibleLabel}
      @click=${() => this.toggleAllCollapsed(keys)}
    >
      ${icon}
    </button>`;
  }

  private selectTab(tab: Tab): void {
    this.layoutPanDrag = null;
    this.tab = tab;
    if (tab === "preview") {
      void this.refreshRuntime();
      void this.refreshHistory();
    }
    if (tab === "preview" && this.config && this.previewSeq && !this.plan && !this.previewLoading) {
      void this.runPreview();
    }
  }

  private exportConfig(): void {
    if (!this.config) {
      return;
    }
    const blob = new Blob([JSON.stringify(this.config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "irrigate-config.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private importClick(): void {
    this.renderRoot.querySelector<HTMLInputElement>("#import-input")?.click();
  }

  private async importConfig(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) {
      return;
    }
    try {
      const parsed = JSON.parse(await file.text()) as Config;
      if (!parsed || typeof parsed !== "object") {
        throw new Error("File does not contain a JSON object");
      }
      this.mutate((config) => {
        Object.assign(config, {
          version: 1,
          zones: parsed.zones ?? [],
          areas: parsed.areas ?? [],
          controllers: parsed.controllers ?? [],
          sequences: parsed.sequences ?? [],
          schedules: parsed.schedules ?? [],
          hydraulics: parsed.hydraulics ?? { nodes: [], edges: [] },
          weather: parsed.weather ?? defaultWeatherConfig(),
        });
      });
      this.layoutViews = {};
      this.layoutPanDrag = null;
      this.initializeCollapsedLists();
      this.ensurePreviewSequence();
      this.status = "Imported; review and Save to validate";
    } catch (err) {
      this.error = `Import failed: ${errorMessage(err)}`;
    }
  }

  private async runPreview(): Promise<void> {
    if (!this.config || !this.previewSeq || this.previewLoading) {
      return;
    }
    this.previewLoading = true;
    this.previewError = null;
    try {
      const message: Record<string, unknown> = {
        type: "irrigate/timeline/preview",
        entry_id: this.entryId ?? undefined,
        config: this.config,
        sequence_id: this.previewSeq,
      };
      if (this.previewMode === "scale") {
        message.scale = this.previewScale > 0 ? this.previewScale : 1;
      } else {
        message.duration_s = Math.max(0, this.previewDurationMin * 60);
      }
      this.plan = await this.callWS<TimelinePlan>(message);
    } catch (err) {
      this.plan = null;
      this.previewError = errorMessage(err);
    } finally {
      this.previewLoading = false;
    }
  }

  /* ----------------------------- mutations ----------------------------- */

  private addZone(): void {
    this.mutate((config) => {
      config.zones.push(newZone(config));
    });
    const zones = this.config?.zones ?? [];
    const zone = zones[zones.length - 1];
    if (zone) {
      this.collapsed.delete(`zone:${zone.id}`);
    }
  }

  private removeZone(index: number): void {
    const zone = this.config?.zones[index];
    if (!zone) {
      return;
    }
    if (!window.confirm(`Delete zone "${zone.name || zone.id}" and remove it from sequences?`)) {
      return;
    }
    this.mutate((config) => {
      const zoneId = zone.id;
      config.zones.splice(index, 1);
      const sequences: Sequence[] = [];
      for (const sequence of config.sequences) {
        const root = pruneZoneFromStep(sequence.root, zoneId);
        if (root) {
          sequence.root = root;
          sequences.push(sequence);
        }
      }
      config.sequences = sequences;
      const sequenceIds = new Set(sequences.map((sequence) => sequence.id));
      config.schedules = config.schedules.filter((schedule) => sequenceIds.has(schedule.sequence_id));
    });
    this.ensurePreviewSequence();
  }

  private addEmitter(zoneIndex: number): void {
    this.mutate((config) => {
      const zone = config.zones[zoneIndex];
      if (!zone) {
        return;
      }
      const areas = config.areas ?? [];
      const inheritedAreaId = (zone.emitters ?? [])
        .map((emitter) => emitter.area_id)
        .find((areaId) => areaId && areas.some((area) => area.id === areaId));
      const parentArea =
        areas.find((area) => area.id === inheritedAreaId) ??
        (areas.length === 1 ? areas[0] : undefined);
      const origin = parentArea ? shapeTopLeft(parentArea.shape) : ([0, 0] as [number, number]);
      const emitter = newEmitter(origin);
      if (parentArea) {
        emitter.area_id = parentArea.id;
      }
      zone.emitters = zone.emitters ?? [];
      zone.emitters.push(emitter);
      delete zone.flow_lpm;
    });
    const emitters = this.config?.zones[zoneIndex]?.emitters ?? [];
    const pastedIndex = emitters.length - 1;
    const zoneId = this.config?.zones[zoneIndex]?.id;
    if (zoneId && pastedIndex >= 0) {
      this.collapsed.delete(`emitter:${zoneId}:${pastedIndex}`);
    }
  }

  private async writeClipboardItem(item: ClipboardItem): Promise<void> {
    this.clipboardItem = clone(item);
    try {
      await navigator.clipboard?.writeText(serializeClipboardItem(item));
    } catch {
      // The in-app fallback keeps cut items pasteable when clipboard access is blocked.
    }
  }

  private async readClipboardItem(): Promise<ClipboardItem | null> {
    try {
      const text = await navigator.clipboard?.readText();
      if (text) {
        const parsed = parseClipboardItem(text);
        if (parsed) {
          return parsed;
        }
        if (isIrrigateClipboardText(text)) {
          return null;
        }
      }
    } catch {
      // Fall back to the in-app clipboard below.
    }
    return this.clipboardItem ? clone(this.clipboardItem) : null;
  }

  private copyEmitter(zoneIndex: number, emitterIndex: number): void {
    const emitter = this.config?.zones[zoneIndex]?.emitters?.[emitterIndex];
    if (!emitter) {
      return;
    }
    void this.writeClipboardItem({ kind: "emitter", value: clone(emitter) });
    this.status = "Emitter copied to clipboard";
  }

  private cutEmitter(zoneIndex: number, emitterIndex: number): void {
    const zone = this.config?.zones[zoneIndex];
    const emitter = zone?.emitters?.[emitterIndex];
    if (!zone || !emitter) {
      return;
    }
    const payload = clone(emitter);
    this.mutate((draft) => {
      const target = draft.zones[zoneIndex];
      if (!target) {
        return;
      }
      target.emitters?.splice(emitterIndex, 1);
      delete target.flow_lpm;
    });
    void this.writeClipboardItem({ kind: "emitter", value: payload });
    this.status = "Emitter cut to clipboard";
  }

  private async pasteEmitter(zoneIndex: number): Promise<void> {
    const config = this.config;
    const zone = config?.zones[zoneIndex];
    if (!zone) {
      return;
    }
    const zoneId = zone.id;
    const zoneName = zone.name || zone.id;
    this.error = null;
    const item = await this.readClipboardItem();
    if (!item || item.kind !== "emitter") {
      this.status = null;
      this.error = "Clipboard does not contain an Irrigate emitter";
      return;
    }
    let pastedIndex = -1;
    this.mutate((draft) => {
      const target = draft.zones.find((item) => item.id === zoneId);
      if (!target) {
        return;
      }
      target.emitters = target.emitters ?? [];
      pastedIndex = target.emitters.length;
      target.emitters.push(clone(item.value));
      delete target.flow_lpm;
    });
    if (pastedIndex < 0) {
      return;
    }
    this.collapsed.delete(`emitter:${zoneId}:${pastedIndex}`);
    this.status = `Emitter pasted into ${zoneName}`;
  }

  private removeEmitter(zoneIndex: number, emitterIndex: number): void {
    this.mutate((config) => {
      const zone = config.zones[zoneIndex];
      zone.emitters?.splice(emitterIndex, 1);
      delete zone.flow_lpm;
    });
  }

  private setEmitterType(zoneIndex: number, emitterIndex: number, type: string): void {
    this.mutate((config) => {
      const emitter = config.zones[zoneIndex].emitters?.[emitterIndex];
      if (!emitter) {
        return;
      }
      const previousPosition = emitter.position;
      delete emitter.radius;
      delete emitter.sweep_deg;
      delete emitter.azimuth_deg;
      delete emitter.width;
      delete emitter.length;
      delete emitter.rotation_deg;
      if (type === "sector") {
        emitter.type = "sector";
        emitter.position = previousPosition ? [...previousPosition] : [0, 0];
        emitter.radius = 3;
        emitter.sweep_deg = 360;
        emitter.azimuth_deg = 0;
      } else if (type === "rect") {
        emitter.type = "rect";
        emitter.position = previousPosition ? [...previousPosition] : [0, 0];
        emitter.width = 2;
        emitter.length = 2;
        emitter.rotation_deg = 0;
      } else {
        emitter.type = "drip";
        emitter.position = previousPosition ? [...previousPosition] : [0, 0];
      }
    });
  }

  private addArea(): void {
    this.mutate((config) => {
      config.areas.push(newArea(config));
    });
    const areas = this.config?.areas ?? [];
    const area = areas[areas.length - 1];
    if (area) {
      this.collapsed.delete(`area:${area.id}`);
    }
  }

  private removeArea(index: number): void {
    const area = this.config?.areas[index];
    if (!area || !window.confirm(`Delete area "${area.name || area.id}"?`)) {
      return;
    }
    this.mutate((config) => {
      const areaId = area.id;
      config.areas.splice(index, 1);
      for (const zone of config.zones) {
        for (const emitter of zone.emitters ?? []) {
          if (emitter.area_id === areaId) {
            delete emitter.area_id;
          }
        }
      }
    });
  }

  private setAreaShapeType(index: number, type: string): void {
    this.mutate((config) => {
      const area = config.areas[index];
      if (!area) {
        return;
      }
      area.shape = newShape(type);
    });
  }

  private addSubarea(areaIndex: number): void {
    this.mutate((config) => {
      const area = config.areas[areaIndex];
      if (!area) {
        return;
      }
      area.subareas = area.subareas ?? [];
      area.subareas.push(newSubarea(shapeTopLeft(area.shape)));
    });
    const area = this.config?.areas[areaIndex];
    const subareaIndex = (area?.subareas?.length ?? 0) - 1;
    if (area && subareaIndex >= 0) {
      this.collapsed.delete(`subarea:${area.id}:${subareaIndex}`);
    }
  }

  private removeSubarea(areaIndex: number, subareaIndex: number): void {
    this.mutate((config) => {
      config.areas[areaIndex]?.subareas?.splice(subareaIndex, 1);
    });
  }

  private setSubareaShapeType(areaIndex: number, subareaIndex: number, type: string): void {
    this.mutate((config) => {
      const area = config.areas[areaIndex];
      const subarea = area?.subareas?.[subareaIndex];
      if (!area || !subarea) {
        return;
      }
      subarea.shape = newShape(type, shapeTopLeft(area.shape));
    });
  }

  private copySubarea(areaIndex: number, subareaIndex: number): void {
    const subarea = this.config?.areas[areaIndex]?.subareas?.[subareaIndex];
    if (!subarea) {
      return;
    }
    void this.writeClipboardItem({ kind: "subarea", value: clone(subarea) });
    this.status = "Subarea copied to clipboard";
  }

  private cutSubarea(areaIndex: number, subareaIndex: number): void {
    const subarea = this.config?.areas[areaIndex]?.subareas?.[subareaIndex];
    if (!subarea) {
      return;
    }
    const payload = clone(subarea);
    this.mutate((config) => {
      config.areas[areaIndex]?.subareas?.splice(subareaIndex, 1);
    });
    void this.writeClipboardItem({ kind: "subarea", value: payload });
    this.status = "Subarea cut to clipboard";
  }

  private async pasteSubarea(areaIndex: number): Promise<void> {
    const area = this.config?.areas[areaIndex];
    if (!area) {
      return;
    }
    const areaId = area.id;
    const areaName = area.name || area.id;
    this.error = null;
    const item = await this.readClipboardItem();
    if (!item || item.kind !== "subarea") {
      this.status = null;
      this.error = "Clipboard does not contain an Irrigate subarea";
      return;
    }
    let pastedIndex = -1;
    this.mutate((config) => {
      const target = config.areas.find((candidate) => candidate.id === areaId);
      if (!target) {
        return;
      }
      target.subareas = target.subareas ?? [];
      pastedIndex = target.subareas.length;
      target.subareas.push(clone(item.value));
    });
    if (pastedIndex < 0) {
      return;
    }
    this.collapsed.delete(`subarea:${areaId}:${pastedIndex}`);
    this.status = `Subarea pasted into ${areaName}`;
  }

  private addCutout(areaIndex: number): void {
    this.mutate((config) => {
      const area = config.areas[areaIndex];
      if (!area) {
        return;
      }
      area.cutouts = area.cutouts ?? [];
      area.cutouts.push(newShape("rect", shapeTopLeft(area.shape)));
    });
    const area = this.config?.areas[areaIndex];
    const cutoutIndex = (area?.cutouts?.length ?? 0) - 1;
    if (area && cutoutIndex >= 0) {
      this.collapsed.delete(`cutout:${area.id}:${cutoutIndex}`);
    }
  }

  private copyCutout(areaIndex: number, cutoutIndex: number): void {
    const cutout = this.config?.areas[areaIndex]?.cutouts?.[cutoutIndex];
    if (!cutout) {
      return;
    }
    void this.writeClipboardItem({ kind: "cutout", value: clone(cutout) });
    this.status = "Cutout copied to clipboard";
  }

  private cutCutout(areaIndex: number, cutoutIndex: number): void {
    const area = this.config?.areas[areaIndex];
    const cutout = area?.cutouts?.[cutoutIndex];
    if (!area || !cutout) {
      return;
    }
    const payload = clone(cutout);
    this.mutate((config) => {
      config.areas[areaIndex]?.cutouts?.splice(cutoutIndex, 1);
    });
    void this.writeClipboardItem({ kind: "cutout", value: payload });
    this.status = "Cutout cut to clipboard";
  }

  private async pasteCutout(areaIndex: number): Promise<void> {
    const area = this.config?.areas[areaIndex];
    if (!area) {
      return;
    }
    const areaId = area.id;
    const areaName = area.name || area.id;
    this.error = null;
    const item = await this.readClipboardItem();
    if (!item || item.kind !== "cutout") {
      this.status = null;
      this.error = "Clipboard does not contain an Irrigate cutout";
      return;
    }
    let pastedIndex = -1;
    this.mutate((config) => {
      const target = config.areas.find((item) => item.id === areaId);
      if (!target) {
        return;
      }
      target.cutouts = target.cutouts ?? [];
      pastedIndex = target.cutouts.length;
      target.cutouts.push(clone(item.value));
    });
    if (pastedIndex < 0) {
      return;
    }
    this.collapsed.delete(`cutout:${areaId}:${pastedIndex}`);
    this.status = `Cutout pasted into ${areaName}`;
  }

  private removeCutout(areaIndex: number, cutoutIndex: number): void {
    this.mutate((config) => {
      config.areas[areaIndex]?.cutouts?.splice(cutoutIndex, 1);
    });
  }

  private setCutoutShapeType(areaIndex: number, cutoutIndex: number, type: string): void {
    this.mutate((config) => {
      const area = config.areas[areaIndex];
      if (!area?.cutouts?.[cutoutIndex]) {
        return;
      }
      area.cutouts[cutoutIndex] = newShape(type, shapeTopLeft(area.shape));
    });
  }

  private createController(): void {
    this.mutate((config) => {
      config.controllers.push(newController(config));
    });
    const controllers = this.config?.controllers ?? [];
    const controller = controllers[controllers.length - 1];
    if (controller) {
      this.collapsed.delete(`controller:${controller.id}`);
    }
  }

  private deleteController(index: number): void {
    const controller = this.config?.controllers[index];
    if (!controller || !window.confirm(`Delete controller "${controller.name || controller.id}"?`)) {
      return;
    }
    this.mutate((config) => {
      const id = controller.id;
      config.controllers.splice(index, 1);
      for (const zone of config.zones) {
        if (zone.controller_id === id) {
          delete zone.controller_id;
        }
      }
    });
  }

  private addSequence(): void {
    const sequence = newSequence(this.config!);
    if (!sequence) {
      return;
    }
    this.mutate((config) => {
      config.sequences.push(sequence);
    });
    this.collapsed.delete(`sequence:${sequence.id}`);
    if (!this.previewSeq) {
      this.previewSeq = sequence.id;
    }
  }

  private removeSequence(index: number): void {
    const sequence = this.config?.sequences[index];
    if (!sequence || !window.confirm(`Delete sequence "${sequence.name || sequence.id}" and its schedules?`)) {
      return;
    }
    this.mutate((config) => {
      const id = sequence.id;
      config.sequences.splice(index, 1);
      config.schedules = config.schedules.filter((schedule) => schedule.sequence_id !== id);
    });
    this.ensurePreviewSequence();
  }

  private copySequence(index: number): void {
    const sequence = this.config?.sequences[index];
    if (!sequence) {
      return;
    }
    void this.writeClipboardItem({ kind: "sequence", value: clone(sequence) });
    this.status = "Sequence copied to clipboard";
  }

  private cutSequence(index: number): void {
    const sequence = this.config?.sequences[index];
    if (!sequence) {
      return;
    }
    const payload = clone(sequence);
    this.mutate((config) => {
      config.sequences = config.sequences.filter((item) => item.id !== sequence.id);
      config.schedules = config.schedules.filter((schedule) => schedule.sequence_id !== sequence.id);
    });
    void this.writeClipboardItem({ kind: "sequence", value: payload });
    this.status = "Sequence cut to clipboard";
    this.ensurePreviewSequence();
  }

  private async pasteSequence(): Promise<void> {
    const config = this.config;
    if (!config) {
      return;
    }
    this.error = null;
    const item = await this.readClipboardItem();
    if (!item || item.kind !== "sequence") {
      this.status = null;
      this.error = "Clipboard does not contain an Irrigate sequence";
      return;
    }
    const knownZones = new Set(config.zones.map((zone) => zone.id));
    const missingZones = new Set<string>();
    const collectMissing = (step: Step): void => {
      if (step.kind === "zone") {
        if (!knownZones.has(step.zone_id)) {
          missingZones.add(step.zone_id);
        }
        return;
      }
      step.steps.forEach(collectMissing);
    };
    collectMissing(item.value.root);
    let root = clone(item.value.root);
    for (const zoneId of missingZones) {
      const pruned = pruneZoneFromStep(root, zoneId);
      if (!pruned) {
        this.status = null;
        this.error = "Sequence references zones that are not in this configuration";
        return;
      }
      root = pruned;
    }
    let pastedId = "";
    this.mutate((draft) => {
      const id = uniqueId(
        "sequence",
        draft.sequences.map((sequence) => sequence.id),
      );
      draft.sequences.push({
        id,
        name: item.value.name,
        root: clone(root),
      });
      pastedId = id;
    });
    if (!pastedId) {
      return;
    }
    this.collapsed.delete(`sequence:${pastedId}`);
    if (!this.previewSeq) {
      this.previewSeq = pastedId;
    }
    this.status = "Sequence pasted";
  }

  private addStep(sequenceIndex: number, path: (string | number)[], kind: "zone" | "group"): void {
    const config = this.config;
    if (!config || config.zones.length === 0) {
      return;
    }
    this.mutate((draft) => {
      const group = getAt(draft.sequences[sequenceIndex], path) as GroupStep | undefined;
      if (!group || !Array.isArray(group.steps)) {
        return;
      }
      const zoneId = draft.zones[0].id;
      if (kind === "zone") {
        group.steps.push({ kind: "zone", zone_id: zoneId, duration_s: 300 });
      } else {
        group.steps.push({
          kind: "serial",
          steps: [{ kind: "zone", zone_id: zoneId, duration_s: 300 }],
        });
      }
    });
  }

  private removeStep(sequenceIndex: number, path: (string | number)[]): void {
    this.mutate((config) => {
      const parentPath = path.slice(0, -2);
      const index = path[path.length - 1];
      const parent = getAt(config.sequences[sequenceIndex], parentPath) as GroupStep | undefined;
      if (!parent || !Array.isArray(parent.steps) || typeof index !== "number" || parent.steps.length <= 1) {
        return;
      }
      parent.steps.splice(index, 1);
    });
  }

  private addSchedule(): void {
    const schedule = newSchedule(this.config!);
    if (!schedule) {
      return;
    }
    this.mutate((config) => {
      config.schedules.push(schedule);
    });
    this.collapsed.delete(`schedule:${schedule.id}`);
  }

  private copySchedule(index: number): void {
    const schedule = this.config?.schedules[index];
    if (!schedule) {
      return;
    }
    void this.writeClipboardItem({ kind: "schedule", value: clone(schedule) });
    this.status = "Schedule copied to clipboard";
  }

  private cutSchedule(index: number): void {
    const schedule = this.config?.schedules[index];
    if (!schedule) {
      return;
    }
    const payload = clone(schedule);
    this.mutate((config) => {
      config.schedules = config.schedules.filter((item) => item.id !== schedule.id);
    });
    void this.writeClipboardItem({ kind: "schedule", value: payload });
    this.status = "Schedule cut to clipboard";
  }

  private async pasteSchedule(): Promise<void> {
    const config = this.config;
    if (!config) {
      return;
    }
    this.error = null;
    const item = await this.readClipboardItem();
    if (!item || item.kind !== "schedule") {
      this.status = null;
      this.error = "Clipboard does not contain an Irrigate schedule";
      return;
    }
    const sequenceId = item.value.sequence_id;
    if (!config.sequences.some((sequence) => sequence.id === sequenceId)) {
      this.status = null;
      this.error = `Schedule references unknown sequence "${sequenceId}"`;
      return;
    }
    let pastedId = "";
    this.mutate((draft) => {
      const id = uniqueId(
        "schedule",
        draft.schedules.map((schedule) => schedule.id),
      );
      draft.schedules.push({
        ...clone(item.value),
        id,
      });
      pastedId = id;
    });
    if (!pastedId) {
      return;
    }
    this.collapsed.delete(`schedule:${pastedId}`);
    this.status = "Schedule pasted";
  }

  private removeSchedule(index: number): void {
    if (!window.confirm("Delete this schedule?")) {
      return;
    }
    this.mutate((config) => {
      config.schedules.splice(index, 1);
    });
  }

  private setScheduleRuntimeType(index: number, type: string): void {
    this.mutate((config) => {
      const schedule = config.schedules[index];
      if (!schedule) {
        return;
      }
      if (type === "scale") {
        schedule.runtime = { type: "scale", factor: 1 };
      } else if (type === "duration") {
        schedule.runtime = { type: "duration", duration_s: 600 };
      } else if (type === "et") {
        schedule.runtime = { type: "et" };
      } else {
        schedule.runtime = { type: "fixed" };
      }
    });
  }

  private setScheduleWhenType(index: number, type: string): void {
    this.mutate((config) => {
      const schedule = config.schedules[index];
      if (!schedule) {
        return;
      }
      if (type === "sun") {
        schedule.when = { type: "sun", event: "sunrise", offset_s: 0 };
      } else {
        schedule.when = { type: "time", time: "06:00" };
      }
    });
  }

  private toggleScheduleValue(
    index: number,
    key: "months" | "weekdays",
    value: number,
    allValues: number[],
  ): void {
    this.mutate((config) => {
      const schedule = config.schedules[index];
      if (!schedule) {
        return;
      }
      const current = schedule[key] ?? allValues;
      const next = new Set(current);
      if (next.has(value)) {
        next.delete(value);
      } else {
        next.add(value);
      }
      if (next.size === 0) {
        return;
      }
      if (next.size === allValues.length) {
        delete schedule[key];
      } else {
        schedule[key] = allValues.filter((item) => next.has(item));
      }
    });
  }

  private previewSchedule(index: number): void {
    const schedule = this.config?.schedules[index];
    if (!schedule) {
      return;
    }
    this.previewSeq = schedule.sequence_id;
    this.plan = null;
    this.previewError = null;
    this.tab = "preview";
    void this.runPreview();
  }

  private addNode(): void {
    this.mutate((config) => {
      config.hydraulics.nodes.push(newNode(config));
    });
    const nodes = this.config?.hydraulics.nodes ?? [];
    const node = nodes[nodes.length - 1];
    if (node) {
      this.collapsed.delete(`node:${node.id}`);
    }
  }

  private removeNode(index: number): void {
    const node = this.config?.hydraulics.nodes[index];
    if (!node || !window.confirm(`Delete hydraulic node "${node.name || node.id}" and its connections?`)) {
      return;
    }
    this.mutate((config) => {
      const id = node.id;
      config.hydraulics.nodes.splice(index, 1);
      config.hydraulics.edges = config.hydraulics.edges.filter(
        (edge) => edge.from !== id && edge.to !== id,
      );
      for (const zone of config.zones) {
        if (zone.supply_node === id) {
          delete zone.supply_node;
        }
      }
      for (const controller of config.controllers) {
        if (controller.supply_node === id) {
          delete controller.supply_node;
        }
      }
    });
  }

  private addEdge(): void {
    const edge = newEdge(this.config!);
    if (!edge) {
      return;
    }
    this.mutate((config) => {
      config.hydraulics.edges.push(edge);
    });
    const edges = this.config?.hydraulics.edges ?? [];
    const edgeIndex = edges.length - 1;
    const addedEdge = edges[edgeIndex];
    if (addedEdge) {
      this.collapsed.delete(`edge:${addedEdge.from}:${addedEdge.to}:${edgeIndex}`);
    }
  }

  private removeEdge(index: number): void {
    this.mutate((config) => {
      config.hydraulics.edges.splice(index, 1);
    });
  }

  /* ----------------------------- rendering ----------------------------- */

  protected render(): TemplateResult {
    if (this.loading) {
      return html`<div class="page"><div class="card empty">Loading Irrigate configuration…</div></div>`;
    }
    if (!this.config) {
      return html`<div class="page">
        <div class="card empty">
          <p>Could not load the configuration.</p>
          ${this.error ? html`<p class="error-text">${this.error}</p>` : nothing}
          <button class="primary" @click=${() => this.load()}>Retry</button>
        </div>
      </div>`;
    }

    return html`
      <div class="page">
        ${this.renderTopbar()}
        ${this.renderMessages()}
        ${this.renderRuntimeBanner()}
        <nav class="tabs">
          ${TABS.map(
            (tab) => html`<button
              class="tab ${this.tab === tab.id ? "active" : ""}"
              @click=${() => this.selectTab(tab.id)}
            >
              ${tab.label}
            </button>`,
          )}
        </nav>
        <main>${this.renderActiveTab()}</main>
        ${this.renderZoneRunDialog()}
      </div>
    `;
  }

  private renderZoneRunDialog(): TemplateResult | typeof nothing {
    const zone = this.config?.zones.find((item) => item.id === this.runDialogZoneId);
    if (!zone) {
      return nothing;
    }
    const minutes = this.manualMinutesFor(zone);
    const mode = this.runDialogMode;
    const weather = this.runtimeStatus?.weather;
    const weatherZone = this.zoneRunWeather(zone);
    const dialogError = this.zoneRunError(zone, mode);
    return html`<dialog
      class="run-dialog"
      aria-label="Run ${zone.name || zone.id}"
      @close=${() => {
        if (this.runDialogZoneId !== null) {
          this.runDialogZoneId = null;
          this.runDialogError = null;
        }
      }}
      @click=${(event: MouseEvent) => {
        if (event.target === event.currentTarget) {
          this.closeRunDialog();
        }
      }}
    >
      <form
        class="dialog-body"
        @submit=${(event: Event) => {
          event.preventDefault();
          this.submitZoneRun(zone);
        }}
      >
        <div>
          <h3>Run ${zone.name || zone.id}</h3>
          <p class="muted small">
            Ad-hoc run of this zone. Sequence durations are unchanged and nothing is saved to the
            configuration.
          </p>
        </div>
        <label class="field">
          <span class="label">Duration source</span>
          <select
            @change=${(event: Event) => {
              this.runDialogMode =
                (event.target as HTMLSelectElement).value === "weather" ? "weather" : "manual";
              this.runDialogError = null;
            }}
          >
            <option value="manual" ?selected=${mode === "manual"}>Manual duration</option>
            <option value="weather" ?selected=${mode === "weather"}>Weather / ET calculated</option>
          </select>
        </label>
        ${mode === "manual"
          ? html`<label class="field">
              <span class="label">Duration (min)</span>
              <input
                type="number"
                required
                min="0.01"
                step="any"
                .value=${String(minutes)}
                @input=${(event: Event) => {
                  this.setManualMinutes(zone.id, (event.target as HTMLInputElement).value);
                  this.runDialogError = null;
                }}
              />
            </label>`
          : html`<div class="card small">
              ${weatherZone
                ? html`
                    <div class="runtime-meta">
                      <span>ET₀ ${formatNumber(weather?.et0_mm, 2)} mm</span>
                      <span>Effective rain ${formatNumber(weather?.effective_rain_mm, 2)} mm</span>
                      <span>Required ${formatNumber(weatherZone.required_mm, 2)} mm</span>
                      <span>Precipitation ${formatNumber(weatherZone.precip_mm_h, 2)} mm/h</span>
                      <span>Calculated runtime ${formatDuration(weatherZone.duration_s)}</span>
                    </div>
                    ${weatherZone.warning
                      ? html`<div class="error-text small">${weatherZone.warning}</div>`
                      : nothing}
                  `
                : html`<span class="muted">No weather calculation is available for this zone.</span>`}
              ${weather && !weather.available && weather.error
                ? html`<div class="error-text small">${weather.error}</div>`
                : nothing}
              <span class="hint">Calculated from the saved weather configuration and current sensors.</span>
            </div>`}
        ${zone.max_runtime_s !== undefined && zone.max_runtime_s !== null
          ? html`<span class="hint">Zone maximum runtime: ${formatDuration(zone.max_runtime_s)}.</span>`
          : nothing}
        ${this.runDialogError
          ? html`<div class="error-text small">${this.runDialogError}</div>`
          : dialogError
            ? html`<div class="error-text small">${dialogError}</div>`
            : nothing}
        <div class="dialog-actions">
          <button type="button" @click=${() => this.closeRunDialog()}>Cancel</button>
          <button class="primary" type="submit" ?disabled=${this.runtimeAction !== null}>
            ${this.runtimeAction === `start_zone:${zone.id}` ? "Starting…" : "Start run"}
          </button>
        </div>
      </form>
    </dialog>`;
  }

  private renderTopbar(): TemplateResult {
    return html`<header class="topbar">
      <div class="brand">
        <div class="logo">💧</div>
        <div>
          <h1>Irrigate</h1>
          <div class="muted small">Zone, sequence and hydraulic configurator</div>
        </div>
      </div>
      <div class="spacer"></div>
      <span class="chip ${this.dirty ? "warn" : "ok"}">${this.dirty ? "Unsaved changes" : "Saved"}</span>
      <button @click=${this.exportConfig}>Export JSON</button>
      <button @click=${this.importClick}>Import JSON</button>
      <input
        id="import-input"
        type="file"
        accept="application/json,.json"
        hidden
        @change=${this.importConfig}
      />
      <button @click=${this.reload}>Reload</button>
      <button class="primary" ?disabled=${this.saving || !this.dirty} @click=${this.save}>
        ${this.saving ? "Saving…" : "Save"}
      </button>
    </header>`;
  }

  private renderMessages(): TemplateResult | typeof nothing {
    return html`
      ${this.error
        ? html`<div class="banner error">
            <div><strong>Error:</strong> ${this.error}</div>
            <button class="small" @click=${() => (this.error = null)}>Dismiss</button>
          </div>`
        : nothing}
      ${this.status ? html`<div class="banner ok">${this.status}</div>` : nothing}
      ${this.warnings.length > 0
        ? html`<div class="banner warn">
            <strong>Advisories</strong>
            <ul>
              ${this.warnings.map((warning) => html`<li>${warning}</li>`)}
            </ul>
          </div>`
        : nothing}
    `;
  }

  private renderRuntimeBanner(): TemplateResult | typeof nothing {
    const active = this.runtimeStatus?.active_runs ?? [];
    if (!this.runtimeError && active.length === 0) {
      return nothing;
    }
    const runningCount = active.filter((run) => run.state === "running").length;
    const pausedCount = active.filter((run) => run.state === "paused").length;
    return html`
      ${this.runtimeError
        ? html`<div class="banner error">
            <div><strong>Run error:</strong> ${this.runtimeError}</div>
            <button class="small" @click=${() => (this.runtimeError = null)}>Dismiss</button>
          </div>`
        : nothing}
      ${active.length === 0
        ? nothing
        : html`<section class="card runtime-panel">
            <div class="runtime-head">
              <div>
                <h3>Active runs</h3>
                <span class="muted small">
                  Live status from Home Assistant.
                  ${this.dirty ? "Save changes before starting new runs." : ""}
                </span>
              </div>
              <div class="row wrap">
                ${runningCount > 0
                  ? html`<button
                      class="small"
                      ?disabled=${this.runtimeAction !== null}
                      @click=${() => void this.controlRun("pause")}
                    >
                      ${this.runtimeAction === "pause:all" ? "Pausing…" : "Pause all"}
                    </button>`
                  : nothing}
                ${pausedCount > 0
                  ? html`<button
                      class="small primary"
                      ?disabled=${this.runtimeAction !== null}
                      @click=${() => void this.controlRun("resume")}
                    >
                      ${this.runtimeAction === "resume:all" ? "Resuming…" : "Resume all"}
                    </button>`
                  : nothing}
                <button
                  class="small danger"
                  ?disabled=${this.runtimeAction !== null}
                  @click=${() => void this.controlRun("cancel")}
                >
                  ${this.runtimeAction === "cancel:all" ? "Cancelling…" : "Cancel all"}
                </button>
              </div>
            </div>
            <div class="runtime-runs">${active.map((run) => this.renderActiveRun(run))}</div>
          </section>`}
    `;
  }

  private renderActiveRun(run: ActiveRunStatus): TemplateResult {
    const title =
      run.kind === "sequence"
        ? run.sequence_name || run.sequence_id || "Sequence"
        : run.zone_name || run.zone_id || "Zone";
    const zones =
      run.state === "paused"
        ? "Valves closed while paused"
        : run.active_zone_names.length > 0
          ? run.active_zone_names.join(", ")
          : "Preamble / waiting";
    const progress = Math.min(100, Math.max(0, run.progress_pct));
    const busy = this.runtimeAction !== null;
    const pauseKey = `pause:${run.run_id}`;
    const resumeKey = `resume:${run.run_id}`;
    const cancelKey = `cancel:${run.run_id}`;
    return html`<div class="runtime-run ${run.state}">
      <div class="runtime-run-top">
        <div class="runtime-run-title">
          <strong>${title}</strong>
          <span class="kind-badge" style="background:${run.kind === "sequence" ? "#1565c0" : "#2e7d32"}">
            ${run.kind === "sequence" ? "Sequence" : "Manual zone"}
          </span>
          <span class="chip ${run.state === "running" ? "ok" : "warn"}">
            ${run.state === "running" ? "Running" : "Paused"}
          </span>
        </div>
        <div class="row wrap">
          ${run.state === "running"
            ? html`<button class="small" ?disabled=${busy} @click=${() => void this.controlRun("pause", run.run_id)}>
                ${this.runtimeAction === pauseKey ? "Pausing…" : "Pause"}
              </button>`
            : html`<button
                class="small primary"
                ?disabled=${busy}
                @click=${() => void this.controlRun("resume", run.run_id)}
              >
                ${this.runtimeAction === resumeKey ? "Resuming…" : "Resume"}
              </button>`}
          <button class="small danger" ?disabled=${busy} @click=${() => void this.controlRun("cancel", run.run_id)}>
            ${this.runtimeAction === cancelKey ? "Cancelling…" : "Cancel"}
          </button>
        </div>
      </div>
      <div class="progress"><div class="progress-fill ${run.state}" style="width:${progress}%"></div></div>
      <div class="runtime-meta">
        <span>Elapsed ${formatDuration(run.elapsed_s)} / ${formatDuration(run.total_s)}</span>
        <span>Remaining ${formatDuration(run.remaining_s)}</span>
        <span>Zones: ${zones}</span>
        ${run.flow_lpm !== null ? html`<span>Design ${formatNumber(run.flow_lpm, 2)} L/min</span>` : nothing}
        ${run.measured_flow_lpm !== null
          ? html`<span>Measured ${formatNumber(run.measured_flow_lpm, 2)} L/min</span>`
          : nothing}
        ${run.volume_l !== null ? html`<span>Volume ${formatNumber(run.volume_l, 2)} L</span>` : nothing}
      </div>
      ${run.warnings.length > 0
        ? html`<details class="runtime-warnings">
            <summary>${run.warnings.length} warning${run.warnings.length === 1 ? "" : "s"}</summary>
            <ul>
              ${run.warnings.map((warning) => html`<li>${warning}</li>`)}
            </ul>
          </details>`
        : nothing}
    </div>`;
  }

  private renderActiveTab(): TemplateResult {
    switch (this.tab) {
      case "zones":
        return this.renderZones();
      case "areas":
        return this.renderAreas();
      case "controllers":
        return this.renderControllers();
      case "sequences":
        return this.renderSequences();
      case "schedules":
        return this.renderSchedules();
      case "hydraulics":
        return this.renderHydraulics();
      case "weather":
        return this.renderWeather();
      case "preview":
        return this.renderPreview();
    }
  }

  /* ------------------------------- zones ------------------------------- */

  private renderZones(): TemplateResult {
    const config = this.config!;
    return html`
      <div class="section-head">
        <div>
          <h2>Zones</h2>
          <p class="muted">A zone is one physical valve entity and the emitters it supplies.</p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add zone", () => this.addZone(), { primary: true })}
          ${this.renderCollapseAllButton(this.zoneCollapseKeys(), "zones")}
        </div>
      </div>
      <div class="split">
        <div>
          ${config.zones.length === 0
            ? html`<div class="card empty">No zones yet. Add your first valve zone to get started.</div>`
            : config.zones.map((zone, index) => this.renderZone(zone, index))}
        </div>
        <div class="card preview-card">
          <h3>Layout preview</h3>
          <p class="muted small">
            Areas and emitter positions while editing zones. Units are metres. Scroll to zoom, drag to pan.
          </p>
          ${this.renderLayoutPreview()}
        </div>
      </div>
    `;
  }

  private renderZone(zone: Zone, index: number): TemplateResult {
    const config = this.config!;
    const base = ["zones", index] as (string | number)[];
    const controllerOptions = config.controllers.map((controller) => ({
      value: controller.id,
      label: controller.name || controller.id,
    }));
    const nodeOptions = config.hydraulics.nodes.map((node) => ({
      value: node.id,
      label: `${node.name || node.id} (${node.kind})`,
    }));
    const areaOptions = config.areas.map((area) => ({ value: area.id, label: area.name || area.id }));
    const emitters = zone.emitters ?? [];
    const collapseKey = `zone:${zone.id}`;
    const summaryText = zoneSummary(config, zone, this.hass);

    const reorderList: ReorderList = { kind: "zones" };
    const manualRunBlocked =
      zone.allow_manual === false
        ? "Manual runs are disabled for this zone"
        : !zone.entity_id
          ? "Assign a valve entity first"
          : this.dirty
            ? "Save configuration changes first"
            : this.runtimeAction !== null
              ? "Another run action is in progress"
              : this.runtimeStatus?.active_runs.some(
                    (run) => run.kind === "zone" && run.zone_id === zone.id,
                  )
                ? "This zone already has an active manual run"
                : null;
    return html`<details
      class="card collapsible reorderable ${this.reorderClasses(reorderList, index)}"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
      @dragover=${(event: DragEvent) => this.handleReorderDragOver(event, reorderList, index)}
      @drop=${(event: DragEvent) => this.handleReorderDrop(event, reorderList, index)}
    >
      <summary class="card-head">
        ${itemTitle(
          html`<h3>${zone.name || zone.id}</h3>`,
          [html`<code class="id-chip">${zone.id}</code>`],
          summaryText,
          this.renderReorderHandle(reorderList, index),
        )}
        <div class="row">
          ${this.renderActionButton("play", "Run zone manually", () => this.openRunDialog(zone), {
            primary: manualRunBlocked === null,
            disabled: manualRunBlocked !== null,
            tooltip: manualRunBlocked ?? "Run zone manually",
          })}
          ${this.renderActionButton("delete", "Delete zone", () => this.removeZone(index), {
            danger: true,
          })}
        </div>
      </summary>
      <div class="grid">
        ${field(
          "Name",
          textInput(zone.name, (value) => this.setField([...base, "name"], value || undefined), {
            placeholder: "e.g. Back lawn",
          }),
        )}
        ${field(
          "Valve entity",
          entityPicker(
            this.hass,
            zone.entity_id,
            (value) => this.setField([...base, "entity_id"], value ?? ""),
            { label: "Valve entity" },
          ),
          "Entity that opens this valve (switch, valve, etc.).",
          { wide: true },
        )}
        ${field(
          "Flow sensor entity",
          entityPicker(
            this.hass,
            zone.flow_entity_id,
            (value) => this.setField([...base, "flow_entity_id"], value),
            { label: "Flow sensor entity", domains: ["sensor", "input_number", "number"] },
          ),
          "Optional measured-flow sensor. L/min, L/h and m³/h units are converted.",
          { wide: true },
        )}
        ${field(
          "Controller",
          selectInput(
            zone.controller_id,
            controllerOptions,
            (value) => this.setField([...base, "controller_id"], value || undefined),
            { placeholder: "None (standalone)" },
          ),
        )}
        ${field(
          "Supply node",
          selectInput(
            zone.supply_node,
            nodeOptions,
            (value) => this.setField([...base, "supply_node"], value || undefined),
            { placeholder: "From controller or default root" },
          ),
        )}
        ${field(
          "Max runtime (min)",
          minutesInput(
            zone.max_runtime_s,
            (value) => this.setField([...base, "max_runtime_s"], value),
            { placeholder: "Unlimited" },
          ),
          "Safety cap per activation. Blank means unlimited.",
        )}
        <div class="field">
          <span class="label">Manual runs</span>
          ${checkboxInput(
            zone.allow_manual !== false,
            (value) => this.setField([...base, "allow_manual"], value),
            "Allow manual / ad-hoc runs",
          )}
        </div>
      </div>

      <div class="subsection">
        <div class="sub-head">
          <h4>Emitters</h4>
          <div class="row">
            ${this.renderActionButton("paste", "Paste emitter", () => this.pasteEmitter(index))}
            ${this.renderActionButton("add", "Add emitter", () => this.addEmitter(index))}
            ${this.renderCollapseAllButton(this.emitterCollapseKeys(zone), "emitters")}
          </div>
        </div>
        ${emitters.length === 0
          ? html`<div class="grid">
              ${field(
                "Design flow (L/min)",
                numberInput(
                  zone.flow_lpm,
                  (value) => this.setField([...base, "flow_lpm"], value),
                  { placeholder: "Optional" },
                ),
                "Total zone flow, or add emitters below to derive it.",
              )}
            </div>`
          : html`<div class="row wrap">
              <span class="muted small">Design flow from emitters:</span>
              <strong>${formatNumber(emitterTotal(zone), 2)} L/min</strong>
              <span class="muted small">(${emitters.length} emitter${emitters.length === 1 ? "" : "s"})</span>
            </div>`}
        ${emitters.map((emitter, emitterIndex) => this.renderEmitter(emitter, index, emitterIndex, areaOptions))}
      </div>
    </details>`;
  }

  private renderEmitter(
    emitter: Emitter,
    zoneIndex: number,
    emitterIndex: number,
    areaOptions: { value: string; label: string }[],
  ): TemplateResult {
    const config = this.config!;
    const zone = config.zones[zoneIndex];
    const base = ["zones", zoneIndex, "emitters", emitterIndex] as (string | number)[];
    const collapseKey = `emitter:${zone.id}:${emitterIndex}`;
    const summaryText = emitterSummary(config, emitter);
    const setPosition = (axis: 0 | 1, value: number | undefined) => {
      const position = [emitter.position?.[0] ?? 0, emitter.position?.[1] ?? 0];
      position[axis] = value ?? 0;
      this.setField([...base, "position"], position);
    };

    const reorderList: ReorderList = { kind: "emitters", zoneId: zone.id };
    return html`<details
      class="subcard collapsible reorderable ${this.reorderClasses(reorderList, emitterIndex)}"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
      @dragover=${(event: DragEvent) => this.handleReorderDragOver(event, reorderList, emitterIndex)}
      @drop=${(event: DragEvent) => this.handleReorderDrop(event, reorderList, emitterIndex)}
    >
      <summary class="subcard-head">
        ${itemTitle(
          html`<strong>Emitter ${emitterIndex + 1}</strong>`,
          [],
          html`${emitterSummaryIcon(emitter)}<span>${summaryText}</span>`,
          this.renderReorderHandle(reorderList, emitterIndex),
        )}
        <div class="row">
          ${this.renderActionButton("copy", "Copy emitter", () =>
            this.copyEmitter(zoneIndex, emitterIndex),
          )}
          ${this.renderActionButton("cut", "Cut emitter", () =>
            this.cutEmitter(zoneIndex, emitterIndex),
          )}
          ${this.renderActionButton(
            "delete",
            "Delete emitter",
            () => this.removeEmitter(zoneIndex, emitterIndex),
            { danger: true },
          )}
        </div>
      </summary>
      <div class="grid">
        ${field(
          "Type",
          selectInput(
            emitter.type,
            [
              { value: "sector", label: "Sector / spray head" },
              { value: "rect", label: "Rectangular throw" },
              { value: "drip", label: "Point dripper" },
            ],
            (value) => this.setEmitterType(zoneIndex, emitterIndex, value),
          ),
        )}
        ${field(
          "Flow (L/min)",
          numberInput(emitter.flow_lpm, (value) => this.setField([...base, "flow_lpm"], value ?? 0), {
            min: 0,
          }),
        )}
        ${field(
          "Target area",
          selectInput(
            emitter.area_id,
            areaOptions,
            (value) => this.setField([...base, "area_id"], value || undefined),
            { placeholder: "Unassigned" },
          ),
        )}
        <div class="field-row">
          ${field(
            "Position X (m)",
            numberInput(emitter.position?.[0], (value) => setPosition(0, value)),
          )}
          ${field(
            "Position Y (m)",
            numberInput(emitter.position?.[1], (value) => setPosition(1, value)),
          )}
        </div>
        ${emitter.type === "sector"
          ? field(
              "Radius (m)",
              numberInput(emitter.radius, (value) => this.setField([...base, "radius"], value ?? 1), {
                min: 0,
              }),
            )
          : nothing}
        ${emitter.type === "sector"
          ? field(
              "Sweep (°)",
              numberInput(
                emitter.sweep_deg ?? 360,
                (value) => this.setField([...base, "sweep_deg"], value ?? 360),
                { min: 0, max: 360 },
              ),
            )
          : nothing}
        ${emitter.type === "sector"
          ? field(
              "Azimuth (°)",
              numberInput(
                emitter.azimuth_deg ?? 0,
                (value) => this.setField([...base, "azimuth_deg"], value ?? 0),
              ),
              "0 = north, increasing clockwise.",
            )
          : nothing}
        ${emitter.type === "rect"
          ? field(
              "Width (m)",
              numberInput(emitter.width, (value) => this.setField([...base, "width"], value ?? 1), {
                min: 0,
              }),
            )
          : nothing}
        ${emitter.type === "rect"
          ? field(
              "Length (m)",
              numberInput(emitter.length, (value) => this.setField([...base, "length"], value ?? 1), {
                min: 0,
              }),
            )
          : nothing}
        ${emitter.type === "rect"
          ? field(
              "Rotation (°)",
              numberInput(
                emitter.rotation_deg ?? 0,
                (value) => this.setField([...base, "rotation_deg"], value ?? 0),
              ),
            )
          : nothing}
      </div>
    </details>`;
  }

  /* ------------------------------- areas ------------------------------- */

  private renderAreas(): TemplateResult {
    const config = this.config!;
    return html`
      <div class="section-head">
        <div>
          <h2>Areas & layout</h2>
          <p class="muted">
            Define watered areas in metres and place emitters to preview coverage and precipitation rates.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add area", () => this.addArea(), { primary: true })}
          ${this.renderCollapseAllButton(this.areaCollapseKeys(), "areas")}
        </div>
      </div>
      <div class="split">
        <div>
          ${config.areas.length === 0
            ? html`<div class="card empty">No areas yet. Areas are optional but unlock mm/h and ET calculations.</div>`
            : config.areas.map((area, index) => this.renderArea(area, index))}
        </div>
        <div class="card preview-card">
          <h3>Layout preview</h3>
          <p class="muted small">
            Read-only schematic of areas and emitters. Units are metres. Scroll to zoom, drag to pan.
          </p>
          ${this.renderLayoutPreview()}
        </div>
      </div>
    `;
  }

  private renderArea(area: Area, index: number): TemplateResult {
    const base = ["areas", index] as (string | number)[];
    const shape = area.shape;
    const subareas = area.subareas ?? [];
    const cutouts = area.cutouts ?? [];
    const collapseKey = `area:${area.id}`;
    const subareaText =
      subareas.length > 0
        ? ` · ${subareas.length} subarea${subareas.length === 1 ? "" : "s"}`
        : "";
    const cutoutText =
      cutouts.length > 0
        ? ` · ${cutouts.length} cutout${cutouts.length === 1 ? "" : "s"}`
        : "";
    const summaryText = `${shapeSummary(shape)}${subareaText}${cutoutText}`;
    const reorderList: ReorderList = { kind: "areas" };

    return html`<details
      class="card collapsible reorderable ${this.reorderClasses(reorderList, index)}"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
      @dragover=${(event: DragEvent) => this.handleReorderDragOver(event, reorderList, index)}
      @drop=${(event: DragEvent) => this.handleReorderDrop(event, reorderList, index)}
    >
      <summary class="card-head">
        ${itemTitle(
          html`<h3>${area.name || area.id}</h3>`,
          [
            html`<code class="id-chip">${area.id}</code>`,
            html`<span class="chip">${formatNumber(areaNetSize(area), 1)} m²</span>`,
          ],
          html`${shapeSummaryIcon(shape)}<span>${summaryText}</span>`,
          this.renderReorderHandle(reorderList, index),
        )}
        ${this.renderActionButton("delete", "Delete area", () => this.removeArea(index), {
          danger: true,
        })}
      </summary>
      <div class="area-fields">
        <div class="field-row">
          ${field(
            "Name",
            textInput(area.name, (value) => this.setField([...base, "name"], value || undefined), {
              placeholder: "e.g. Back lawn",
            }),
          )}
          ${field(
            "Target (mm/day)",
            numberInput(
              area.target_mm_per_day,
              (value) => this.setField([...base, "target_mm_per_day"], value),
              { min: 0, placeholder: "Optional" },
            ),
            "Optional cap on the daily weather/ET water target (mm/day).",
          )}
        </div>
        <div class="field-row">
          ${field(
            "Shape",
            selectInput(
              shape.type,
              [
                { value: "rect", label: "Rectangle" },
                { value: "circle", label: "Circle / sector" },
                { value: "polygon", label: "Polygon" },
              ],
              (value) => this.setAreaShapeType(index, value),
            ),
          )}
          ${field(
            "Colour",
            html`<div class="color-field">
              ${colorInput(areaColor(area, index), (value) =>
                this.setField([...base, "color"], value),
              )}
              ${area.color
                ? html`<button class="small" @click=${() => this.setField([...base, "color"], undefined)}>
                    Auto
                  </button>`
                : nothing}
            </div>`,
            "Used for the layout preview.",
          )}
        </div>
        ${this.renderShapeParams(shape, [...base, "shape"])}
      </div>
      <div class="subsection">
        <div class="sub-head">
          <h4>Subareas</h4>
          <div class="row">
            ${this.renderActionButton("paste", "Paste subarea", () => this.pasteSubarea(index))}
            ${this.renderActionButton("add", "Add subarea", () => this.addSubarea(index))}
            ${this.renderCollapseAllButton(this.subareaCollapseKeys(area), "subareas")}
          </div>
        </div>
        ${subareas.length === 0
          ? html`<p class="muted small">
              Optional coloured parts of the area, drawn in order over the area fill.
            </p>`
          : subareas.map((subarea, subareaIndex) =>
              this.renderSubarea(index, subareaIndex, subarea),
            )}
      </div>
      <div class="subsection">
        <div class="sub-head">
          <h4>Cutouts</h4>
          <div class="row">
            ${this.renderActionButton("paste", "Paste cutout", () => this.pasteCutout(index))}
            ${this.renderActionButton("add", "Add cutout", () => this.addCutout(index))}
            ${this.renderCollapseAllButton(this.cutoutCollapseKeys(area), "cutouts")}
          </div>
        </div>
        ${cutouts.length === 0
          ? html`<p class="muted small">
              Optional exclusion subshapes subtracted from the area, such as paths, sheds or beds.
            </p>`
          : cutouts.map((cutout, cutoutIndex) => this.renderCutout(index, cutoutIndex, cutout))}
      </div>
    </details>`;
  }

  private renderSubarea(
    areaIndex: number,
    subareaIndex: number,
    subarea: SubArea,
  ): TemplateResult {
    const base = ["areas", areaIndex, "subareas", subareaIndex] as (string | number)[];
    const areaId = this.config?.areas[areaIndex]?.id ?? areaIndex;
    const collapseKey = `subarea:${areaId}:${subareaIndex}`;
    const summaryText = shapeSummary(subarea.shape);
    const reorderList: ReorderList = { kind: "subareas", areaId: String(areaId) };
    return html`<details
      class="subcard collapsible reorderable ${this.reorderClasses(reorderList, subareaIndex)}"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
      @dragover=${(event: DragEvent) =>
        this.handleReorderDragOver(event, reorderList, subareaIndex)}
      @drop=${(event: DragEvent) => this.handleReorderDrop(event, reorderList, subareaIndex)}
    >
      <summary class="subcard-head">
        ${itemTitle(
          html`<strong>${subarea.name || `Subarea ${subareaIndex + 1}`}</strong>`,
          [html`<span class="chip">Subarea ${subareaIndex + 1}</span>`],
          html`${shapeSummaryIcon(subarea.shape)}<span>${summaryText}</span>`,
          this.renderReorderHandle(reorderList, subareaIndex),
        )}
        <div class="row">
          ${this.renderActionButton("copy", "Copy subarea", () =>
            this.copySubarea(areaIndex, subareaIndex),
          )}
          ${this.renderActionButton("cut", "Cut subarea", () =>
            this.cutSubarea(areaIndex, subareaIndex),
          )}
          ${this.renderActionButton(
            "delete",
            "Delete subarea",
            () => this.removeSubarea(areaIndex, subareaIndex),
            { danger: true },
          )}
        </div>
      </summary>
      <div class="area-fields">
        <div class="field-row">
          ${field(
            "Name",
            textInput(
              subarea.name ?? undefined,
              (value) => this.setField([...base, "name"], value || undefined),
              { placeholder: "e.g. Left plant bed" },
            ),
          )}
          ${field(
            "Colour",
            html`<div class="color-field">
              ${colorInput(subareaColor(subarea, areaIndex, subareaIndex), (value) =>
                this.setField([...base, "color"], value),
              )}
              ${subarea.color
                ? html`<button class="small" @click=${() => this.setField([...base, "color"], undefined)}>
                    Auto
                  </button>`
                : nothing}
            </div>`,
            "Drawn over the area in definition order.",
          )}
        </div>
        <div class="field-row single">
          ${field(
            "Shape",
            selectInput(
              subarea.shape.type,
              [
                { value: "rect", label: "Rectangle" },
                { value: "circle", label: "Circle / sector" },
                { value: "polygon", label: "Polygon" },
              ],
              (value) => this.setSubareaShapeType(areaIndex, subareaIndex, value),
            ),
          )}
        </div>
        ${this.renderShapeParams(subarea.shape, [...base, "shape"])}
      </div>
    </details>`;
  }

  private renderCutout(areaIndex: number, cutoutIndex: number, cutout: AreaShape): TemplateResult {
    const base = ["areas", areaIndex, "cutouts", cutoutIndex] as (string | number)[];
    const areaId = this.config?.areas[areaIndex]?.id ?? areaIndex;
    const collapseKey = `cutout:${areaId}:${cutoutIndex}`;
    const summaryText = shapeSummary(cutout);
    const reorderList: ReorderList = { kind: "cutouts", areaId: String(areaId) };
    return html`<details
      class="subcard collapsible reorderable ${this.reorderClasses(reorderList, cutoutIndex)}"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
      @dragover=${(event: DragEvent) =>
        this.handleReorderDragOver(event, reorderList, cutoutIndex)}
      @drop=${(event: DragEvent) => this.handleReorderDrop(event, reorderList, cutoutIndex)}
    >
      <summary class="subcard-head">
        ${itemTitle(
          html`<strong>Cutout ${cutoutIndex + 1}</strong>`,
          [],
          html`${shapeSummaryIcon(cutout)}<span>${summaryText}</span>`,
          this.renderReorderHandle(reorderList, cutoutIndex),
        )}
        <div class="row">
          ${this.renderActionButton("copy", "Copy cutout", () =>
            this.copyCutout(areaIndex, cutoutIndex),
          )}
          ${this.renderActionButton("cut", "Cut cutout", () =>
            this.cutCutout(areaIndex, cutoutIndex),
          )}
          ${this.renderActionButton(
            "delete",
            "Delete cutout",
            () => this.removeCutout(areaIndex, cutoutIndex),
            { danger: true },
          )}
        </div>
      </summary>
      <div class="area-fields">
        <div class="field-row single">
          ${field(
            "Shape",
            selectInput(
              cutout.type,
              [
                { value: "rect", label: "Rectangle" },
                { value: "circle", label: "Circle / sector" },
                { value: "polygon", label: "Polygon" },
              ],
              (value) => this.setCutoutShapeType(areaIndex, cutoutIndex, value),
            ),
          )}
        </div>
        ${this.renderShapeParams(cutout, base)}
      </div>
    </details>`;
  }

  private renderShapeParams(shape: AreaShape, shapePath: (string | number)[]): TemplateResult {
    const setShape = (key: string, value: unknown) => this.setField([...shapePath, key], value);
    if (shape.type === "rect") {
      return html`
        <div class="field-row">
          ${field("X (m)", numberInput(shape.x, (value) => setShape("x", value ?? 0)))}
          ${field("Y (m)", numberInput(shape.y, (value) => setShape("y", value ?? 0)))}
        </div>
        <div class="field-row">
          ${field(
            "Width (m)",
            numberInput(shape.width, (value) => setShape("width", value ?? 1), { min: 0 }),
          )}
          ${field(
            "Height (m)",
            numberInput(shape.height, (value) => setShape("height", value ?? 1), { min: 0 }),
          )}
        </div>
        <div class="field-row">
          ${field(
            "Rotation (°)",
            numberInput(
              shape.rotation_deg ?? 0,
              (value) => setShape("rotation_deg", value ?? 0),
              { min: -360, max: 720 },
            ),
            "Rotates around the rectangle centre, clockwise.",
          )}
        </div>
      `;
    }
    if (shape.type === "circle") {
      return html`
        <div class="field-row">
          ${field("X (m)", numberInput(shape.x, (value) => setShape("x", value ?? 0)))}
          ${field("Y (m)", numberInput(shape.y, (value) => setShape("y", value ?? 0)))}
        </div>
        <div class="field-row">
          ${field(
            "Radius (m)",
            numberInput(shape.radius, (value) => setShape("radius", value ?? 1), { min: 0 }),
          )}
          ${field(
            "Sweep (°)",
            numberInput(
              shape.sweep_deg ?? 360,
              (value) => setShape("sweep_deg", value ?? 360),
              { min: 0, max: 360 },
            ),
          )}
        </div>
        <div class="field-row">
          ${field(
            "Azimuth (°)",
            numberInput(
              shape.azimuth_deg ?? 0,
              (value) => setShape("azimuth_deg", value ?? 0),
              { min: -360, max: 720 },
            ),
            "0° = north, increasing clockwise.",
          )}
        </div>
      `;
    }
    return html`<label class="field">
      <span class="label">Polygon points (one x, y pair per line, metres)</span>
      <textarea
        rows="5"
        .value=${formatPoints(shape.points)}
        @change=${(event: Event) =>
          setShape("points", parsePoints((event.target as HTMLTextAreaElement).value))}
      ></textarea>
    </label>`;
  }

  private currentLayoutTab(): LayoutTab {
    return this.tab === "zones" ? "zones" : "areas";
  }

  private layoutView(tab: LayoutTab): LayoutViewState {
    const existing = this.layoutViews[tab];
    if (existing) {
      return existing;
    }
    const created: LayoutViewState = { zoom: 1, panX: 0, panY: 0 };
    this.layoutViews[tab] = created;
    return created;
  }

  private layoutPaddedBounds(config: Config): Bounds {
    const bounds = this.layoutBounds(config);
    const spanX = Math.max(bounds.maxX - bounds.minX, 1);
    const spanY = Math.max(bounds.maxY - bounds.minY, 1);
    return expandBounds(bounds, Math.max(spanX, spanY) * 0.02 + 0.05);
  }

  private renderLayoutPreview(): TemplateResult {
    const tab = this.currentLayoutTab();
    const view = this.layoutView(tab);
    const zoomed = view.zoom > MIN_LAYOUT_ZOOM + 1e-6;
    const atFit = !zoomed && Math.abs(view.panX) < 1e-6 && Math.abs(view.panY) < 1e-6;
    const panning = this.layoutPanDrag?.tab === tab;
    return html`<div
      class="svg-wrap layout-wrap ${zoomed ? "zoomed" : ""} ${panning ? "panning" : ""}"
    >
      ${this.renderLayoutSvg()}
      <div class="layout-toolbar" role="group" aria-label="Layout preview controls">
        <button
          class="small icon-button"
          title="Zoom out"
          aria-label="Zoom out"
          ?disabled=${view.zoom <= MIN_LAYOUT_ZOOM + 1e-6}
          @click=${() => this.zoomLayout(1 / LAYOUT_ZOOM_STEP)}
        >
          ${layoutControlIcon("zoom-out")}
        </button>
        <span class="layout-zoom-label" aria-live="polite">${Math.round(view.zoom * 100)}%</span>
        <button
          class="small icon-button"
          title="Zoom in"
          aria-label="Zoom in"
          ?disabled=${view.zoom >= MAX_LAYOUT_ZOOM - 1e-6}
          @click=${() => this.zoomLayout(LAYOUT_ZOOM_STEP)}
        >
          ${layoutControlIcon("zoom-in")}
        </button>
        <button
          class="small icon-button"
          title="Reset layout view"
          aria-label="Reset layout view"
          ?disabled=${atFit}
          @click=${() => this.resetLayoutView()}
        >
          ${layoutControlIcon("reset")}
        </button>
      </div>
    </div>`;
  }

  private zoomLayout(factor: number): void {
    const view = this.layoutView(this.currentLayoutTab());
    const nextZoom = Math.max(
      MIN_LAYOUT_ZOOM,
      Math.min(MAX_LAYOUT_ZOOM, view.zoom * factor),
    );
    if (Math.abs(nextZoom - view.zoom) < 1e-6) {
      return;
    }
    view.zoom = nextZoom;
    if (nextZoom <= MIN_LAYOUT_ZOOM + 1e-6) {
      view.panX = 0;
      view.panY = 0;
    }
    this.requestUpdate();
  }

  private resetLayoutView(): void {
    const tab = this.currentLayoutTab();
    this.layoutViews[tab] = { zoom: 1, panX: 0, panY: 0 };
    this.layoutPanDrag = null;
    this.requestUpdate();
  }

  private handleLayoutWheel(event: WheelEvent): void {
    if (!this.config || event.deltaY === 0) {
      return;
    }
    const tab = this.currentLayoutTab();
    const view = this.layoutView(tab);
    const padded = this.layoutPaddedBounds(this.config);
    const svg = event.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const baseWidth = padded.maxX - padded.minX;
    const baseHeight = padded.maxY - padded.minY;
    const viewWidth = baseWidth / view.zoom;
    const viewHeight = baseHeight / view.zoom;
    const scale = Math.min(rect.width / viewWidth, rect.height / viewHeight);
    if (!Number.isFinite(scale) || scale <= 0) {
      return;
    }
    event.preventDefault();
    const offsetX = (rect.width - viewWidth * scale) / 2;
    const offsetY = (rect.height - viewHeight * scale) / 2;
    const baseCenterX = (padded.minX + padded.maxX) / 2;
    const baseCenterY = (padded.minY + padded.maxY) / 2;
    const centerX = baseCenterX + view.panX;
    const centerY = baseCenterY + view.panY;
    const anchorX = centerX - viewWidth / 2 + (event.clientX - rect.left - offsetX) / scale;
    const anchorY = centerY - viewHeight / 2 + (event.clientY - rect.top - offsetY) / scale;
    const factor = Math.exp(-event.deltaY * 0.0015);
    const nextZoom = Math.max(
      MIN_LAYOUT_ZOOM,
      Math.min(MAX_LAYOUT_ZOOM, view.zoom * factor),
    );
    if (Math.abs(nextZoom - view.zoom) < 1e-6) {
      return;
    }
    const ratio = nextZoom / view.zoom;
    view.zoom = nextZoom;
    view.panX = anchorX - (anchorX - centerX) / ratio - baseCenterX;
    view.panY = anchorY - (anchorY - centerY) / ratio - baseCenterY;
    if (nextZoom <= MIN_LAYOUT_ZOOM + 1e-6) {
      view.panX = 0;
      view.panY = 0;
    }
    this.requestUpdate();
  }

  private startLayoutPan(event: PointerEvent): void {
    if (event.button !== 0 || !event.isPrimary || !this.config) {
      return;
    }
    const tab = this.currentLayoutTab();
    const view = this.layoutView(tab);
    if (view.zoom <= MIN_LAYOUT_ZOOM + 1e-6) {
      return;
    }
    event.preventDefault();
    const svg = event.currentTarget as SVGSVGElement;
    svg.setPointerCapture?.(event.pointerId);
    this.layoutPanDrag = {
      tab,
      pointerId: event.pointerId,
      lastClientX: event.clientX,
      lastClientY: event.clientY,
    };
    this.requestUpdate();
  }

  private moveLayoutPan(event: PointerEvent): void {
    const drag = this.layoutPanDrag;
    if (
      !drag ||
      drag.pointerId !== event.pointerId ||
      drag.tab !== this.currentLayoutTab() ||
      !this.config
    ) {
      return;
    }
    event.preventDefault();
    const svg = event.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const padded = this.layoutPaddedBounds(this.config);
    const view = this.layoutView(drag.tab);
    const baseWidth = padded.maxX - padded.minX;
    const baseHeight = padded.maxY - padded.minY;
    const viewWidth = baseWidth / view.zoom;
    const viewHeight = baseHeight / view.zoom;
    const scale = Math.min(rect.width / viewWidth, rect.height / viewHeight);
    if (!Number.isFinite(scale) || scale <= 0) {
      return;
    }
    view.panX -= (event.clientX - drag.lastClientX) / scale;
    view.panY -= (event.clientY - drag.lastClientY) / scale;
    drag.lastClientX = event.clientX;
    drag.lastClientY = event.clientY;
    this.requestUpdate();
  }

  private endLayoutPan(event: PointerEvent): void {
    const drag = this.layoutPanDrag;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    const svg = event.currentTarget as SVGSVGElement;
    if (svg.hasPointerCapture?.(event.pointerId)) {
      svg.releasePointerCapture(event.pointerId);
    }
    this.layoutPanDrag = null;
    this.requestUpdate();
  }

  private layoutBounds(config: Config): Bounds {
    let bounds: Bounds | null = null;
    for (const area of config.areas) {
      bounds = mergeBounds(bounds, shapeBounds(area.shape));
      for (const subarea of area.subareas ?? []) {
        bounds = mergeBounds(bounds, shapeBounds(subarea.shape));
      }
    }
    for (const zone of config.zones) {
      for (const emitter of zone.emitters ?? []) {
        if (!emitter.position) {
          continue;
        }
        const [x, y] = emitter.position;
        let radius = 0.5;
        if (emitter.type === "sector") {
          radius = emitter.radius ?? 1;
        } else if (emitter.type === "rect") {
          radius = Math.max((emitter.width ?? 1) / 2, (emitter.length ?? 1) / 2);
        }
        bounds = mergeBounds(bounds, {
          minX: x - radius,
          minY: y - radius,
          maxX: x + radius,
          maxY: y + radius,
        });
      }
    }
    return bounds ?? { minX: 0, minY: 0, maxX: 10, maxY: 10 };
  }

  private renderLayoutSvg(): TemplateResult {
    const config = this.config!;
    const bounds = this.layoutBounds(config);
    const spanX = Math.max(bounds.maxX - bounds.minX, 1);
    const spanY = Math.max(bounds.maxY - bounds.minY, 1);
    const padded = this.layoutPaddedBounds(config);
    const baseWidth = padded.maxX - padded.minX;
    const baseHeight = padded.maxY - padded.minY;
    const view = this.layoutView(this.currentLayoutTab());
    const width = baseWidth / view.zoom;
    const height = baseHeight / view.zoom;
    const centerX = (padded.minX + padded.maxX) / 2 + view.panX;
    const centerY = (padded.minY + padded.maxY) / 2 + view.panY;
    const viewBox = `${centerX - width / 2} ${centerY - height / 2} ${width} ${height}`;
    const markerRadius = Math.max(spanX, spanY) * 0.018;
    const areaColors = new Map(
      config.areas.map((area, index) => [area.id, areaColor(area, index)]),
    );

    return html`<svg
      viewBox=${viewBox}
      preserveAspectRatio="xMidYMid meet"
      class="layout-svg"
      @pointerdown=${(event: PointerEvent) => this.startLayoutPan(event)}
      @pointermove=${(event: PointerEvent) => this.moveLayoutPan(event)}
      @pointerup=${(event: PointerEvent) => this.endLayoutPan(event)}
      @pointercancel=${(event: PointerEvent) => this.endLayoutPan(event)}
      @lostpointercapture=${(event: PointerEvent) => this.endLayoutPan(event)}
      @wheel=${(event: WheelEvent) => this.handleLayoutWheel(event)}
      @dblclick=${() => this.resetLayoutView()}
    >
      <defs>
        <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#9e9e9e" stroke-width="0.02" opacity="0.35" />
        </pattern>
        ${config.areas.map((area, index) => {
          const cutouts = area.cutouts ?? [];
          if (cutouts.length === 0) {
            return nothing;
          }
          return svg`<mask
            id=${`area-cutout-mask-${index}`}
            maskUnits="userSpaceOnUse"
            x=${padded.minX}
            y=${padded.minY}
            width=${baseWidth}
            height=${baseHeight}
          >
            ${this.renderShapeSvg(area.shape, "fill:#fff;stroke:none")}
            ${cutouts.map((cutout) =>
              this.renderShapeSvg(cutout, "fill:#000;stroke:none"),
            )}
          </mask>`;
        })}
      </defs>
      <rect
        x=${padded.minX}
        y=${padded.minY}
        width=${baseWidth}
        height=${baseHeight}
        fill="url(#grid)"
      />
      ${config.areas.map((area, index) =>
        this.renderAreaSvg(area, areaColors.get(area.id) ?? AREA_COLORS[0], index),
      )}
      ${config.zones.map((zone) =>
        (zone.emitters ?? []).map((emitter) =>
          this.renderEmitterSvg(emitter, zone.name || zone.id, markerRadius),
        ),
      )}
    </svg>`;
  }

  private renderShapeSvg(shape: AreaShape, style: string, title?: string): TemplateResult {
    const titleEl = title !== undefined ? svg`<title>${title}</title>` : nothing;
    if (shape.type === "rect") {
      const rotation = shape.rotation_deg ?? 0;
      const transform = rotation
        ? `rotate(${rotation} ${shape.x + shape.width / 2} ${shape.y + shape.height / 2})`
        : nothing;
      return svg`<rect
        x=${shape.x}
        y=${shape.y}
        width=${shape.width}
        height=${shape.height}
        transform=${transform}
        style=${style}
      >
        ${titleEl}
      </rect>`;
    }
    if (shape.type === "circle") {
      const sweep = shape.sweep_deg ?? 360;
      if (sweep >= 359.999) {
        return svg`<circle cx=${shape.x} cy=${shape.y} r=${shape.radius} style=${style}>
          ${titleEl}
        </circle>`;
      }
      return svg`<path
        d=${sectorPath(shape.x, shape.y, shape.radius, sweep, shape.azimuth_deg ?? 0)}
        style=${style}
      >
        ${titleEl}
      </path>`;
    }
    const points = shape.points.map(([x, y]) => `${x},${y}`).join(" ");
    return svg`<polygon points=${points} style=${style}>
      ${titleEl}
    </polygon>`;
  }

  private renderAreaSvg(area: Area, color: string, index: number): TemplateResult {
    const title = area.name || area.id;
    const subareas = area.subareas ?? [];
    const cutouts = area.cutouts ?? [];
    const outerStyle = `fill:${color};fill-opacity:0.22;stroke:${color};stroke-width:0.05;vector-effect:non-scaling-stroke`;
    const cutoutStyle = `fill:none;stroke:${color};stroke-width:1.2;stroke-dasharray:4 3;vector-effect:non-scaling-stroke`;
    const outer = this.renderShapeSvg(area.shape, outerStyle, title);
    const subareaEls = subareas.map((subarea, subareaIndex) => {
      const subareaFill = subareaColor(subarea, index, subareaIndex);
      const subareaTitle = `${title} · ${subarea.name || `Subarea ${subareaIndex + 1}`}`;
      return this.renderShapeSvg(
        subarea.shape,
        `fill:${subareaFill};fill-opacity:0.65;stroke:${subareaFill};stroke-width:0.05;vector-effect:non-scaling-stroke`,
        subareaTitle,
      );
    });
    const fill = svg`${outer}${subareaEls}`;
    return svg`<g>
      ${cutouts.length > 0
        ? svg`<g mask="url(#${`area-cutout-mask-${index}`})">${fill}</g>`
        : fill}
      ${cutouts.map((cutout, cutoutIndex) =>
        this.renderShapeSvg(cutout, cutoutStyle, `${title} · cutout ${cutoutIndex + 1}`),
      )}
    </g>`;
  }

  private renderEmitterSvg(
    emitter: Emitter,
    zoneName: string,
    markerRadius: number,
  ): TemplateResult | typeof nothing {
    if (!emitter.position) {
      return nothing;
    }
    const [x, y] = emitter.position;
    const title = `${zoneName} · ${emitter.type} · ${formatNumber(emitter.flow_lpm, 2)} L/min`;
    const style =
      "fill:#1565c0;fill-opacity:0.28;stroke:#0d47a1;stroke-width:0.035;vector-effect:non-scaling-stroke";

    if (emitter.type === "drip") {
      return svg`<g>
        <circle
          cx=${x}
          cy=${y}
          r=${markerRadius}
          fill="#1565c0"
          fill-opacity="0.25"
          stroke="#0d47a1"
          stroke-width="0.05"
          vector-effect="non-scaling-stroke"
        />
        <circle cx=${x} cy=${y} r=${markerRadius * 0.45} fill="#0d47a1" />
        <title>
          ${title} @ (${formatNumber(x, 2)}, ${formatNumber(y, 2)})
        </title>
      </g>`;
    }

    if (emitter.type === "sector") {
      const radius = emitter.radius ?? 1;
      return svg`<path
        d=${sectorPath(x, y, radius, emitter.sweep_deg ?? 360, emitter.azimuth_deg ?? 0)}
        style=${style}
      >
        <title>${title}</title>
      </path>`;
    }

    const width = emitter.width ?? 1;
    const length = emitter.length ?? 1;
    return svg`<rect
      x=${x - width / 2}
      y=${y - length / 2}
      width=${width}
      height=${length}
      transform="rotate(${emitter.rotation_deg ?? 0} ${x} ${y})"
      style=${style}
    >
      <title>${title}</title>
    </rect>`;
  }

  /* ----------------------------- controllers ---------------------------- */

  private renderControllers(): TemplateResult {
    const config = this.config!;
    return html`
      <div class="section-head">
        <div>
          <h2>Controllers</h2>
          <p class="muted">
            Optional hardware groups: master valve, concurrency limits and valve switching delays.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add controller", () => this.createController(), {
            primary: true,
          })}
          ${this.renderCollapseAllButton(this.controllerCollapseKeys(), "controllers")}
        </div>
      </div>
      ${config.controllers.length === 0
        ? html`<div class="card empty">Zones can run without a controller. Add one to model shared hardware limits.</div>`
        : config.controllers.map((controller, index) => this.renderController(controller, index))}
    `;
  }

  private renderController(controller: Controller, index: number): TemplateResult {
    const config = this.config!;
    const base = ["controllers", index] as (string | number)[];
    const nodeOptions = config.hydraulics.nodes.map((node) => ({
      value: node.id,
      label: `${node.name || node.id} (${node.kind})`,
    }));

    const collapseKey = `controller:${controller.id}`;
    const summaryText = controllerSummary(config, controller, this.hass);
    return html`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
    >
      <summary class="card-head">
        ${itemTitle(
          html`<h3>${controller.name || controller.id}</h3>`,
          [html`<code class="id-chip">${controller.id}</code>`],
          summaryText,
        )}
        ${this.renderActionButton(
          "delete",
          "Delete controller",
          () => this.deleteController(index),
          { danger: true },
        )}
      </summary>
      <div class="grid">
        ${field(
          "Name",
          textInput(controller.name, (value) => this.setField([...base, "name"], value || undefined), {
            placeholder: "e.g. Back garden manifold",
          }),
        )}
        ${field(
          "Master valve / pump entity",
          entityPicker(
            this.hass,
            controller.master_valve,
            (value) => this.setField([...base, "master_valve"], value),
            { label: "Master valve or pump entity" },
          ),
          "Optional shared valve or pump switch opened before zones.",
          { wide: true },
        )}
        ${field(
          "Supply node",
          selectInput(
            controller.supply_node,
            nodeOptions,
            (value) => this.setField([...base, "supply_node"], value || undefined),
            { placeholder: "Default hydraulic root" },
          ),
        )}
        ${field(
          "Max parallel zones",
          numberInput(
            controller.max_parallel_zones,
            (value) => this.setField([...base, "max_parallel_zones"], value),
            { min: 1, step: 1, placeholder: "Unlimited" },
          ),
        )}
        ${field(
          "Preamble (s)",
          numberInput(
            controller.preamble_s,
            (value) => this.setField([...base, "preamble_s"], value ?? 0),
            { min: 0 },
          ),
          "Delay between opening the master valve and the first zone.",
        )}
        ${field(
          "Postamble (s)",
          numberInput(
            controller.postamble_s,
            (value) => this.setField([...base, "postamble_s"], value ?? 0),
            { min: 0 },
          ),
          "Delay before closing the master valve after the last zone.",
        )}
        ${field(
          "Inter-zone delay (s)",
          numberInput(
            controller.inter_zone_delay_s,
            (value) => this.setField([...base, "inter_zone_delay_s"], value ?? 0),
            { min: 0 },
          ),
        )}
      </div>
    </details>`;
  }

  /* ------------------------------ sequences ----------------------------- */

  private renderSequences(): TemplateResult {
    const config = this.config!;
    return html`
      <div class="section-head">
        <div>
          <h2>Sequences</h2>
          <p class="muted">
            Reusable run trees. Serial groups run one step after another; parallel groups start together.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("paste", "Paste sequence", () => void this.pasteSequence(), {
            disabled: config.zones.length === 0,
          })}
          ${this.renderActionButton("add", "Add sequence", () => this.addSequence(), {
            primary: true,
            disabled: config.zones.length === 0,
          })}
          ${this.renderCollapseAllButton(this.sequenceCollapseKeys(), "sequences")}
        </div>
      </div>
      ${config.zones.length === 0
        ? html`<div class="card empty">Add at least one zone before creating sequences.</div>`
        : config.sequences.length === 0
          ? html`<div class="card empty">No sequences yet. Create one to schedule or preview a run.</div>`
          : config.sequences.map((sequence, index) => this.renderSequence(sequence, index))}
    `;
  }

  private renderSequence(sequence: Sequence, index: number): TemplateResult {
    const total = stepDuration(sequence.root);
    const collapseKey = `sequence:${sequence.id}`;
    const summaryText = sequenceSummary(sequence);
    const sequenceRuntime = this.runtimeStatus?.sequences[sequence.id];
    const sequenceState = sequenceRuntime?.state ?? "idle";
    return html`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
    >
      <summary class="card-head">
        ${itemTitle(
          html`<h3>${sequence.name || sequence.id}</h3>`,
          [
            html`<code class="id-chip">${sequence.id}</code>`,
            html`<span class="chip">Total ${formatDuration(total)}</span>`,
            ...(sequenceState === "idle"
              ? []
              : [
                  html`<span class="chip ${sequenceState === "running" ? "ok" : "warn"}">
                    ${sequenceState === "running" ? "Running" : "Paused"}
                  </span>`,
                ]),
          ],
          summaryText,
        )}
        <div class="row">
          ${this.renderActionButton("copy", "Copy sequence", () => this.copySequence(index))}
          ${this.renderActionButton("cut", "Cut sequence", () => this.cutSequence(index))}
          <button
            class="small ${sequenceState === "idle" ? "primary" : ""}"
            ?disabled=${this.dirty || this.runtimeAction !== null || sequenceState !== "idle"}
            title=${this.dirty ? "Save configuration changes first" : "Start this sequence"}
            @click=${(event: Event) => {
              event.preventDefault();
              event.stopPropagation();
              void this.startSequenceRun(sequence.id);
            }}
          >
            ${this.runtimeAction === `start_sequence:${sequence.id}`
              ? "Starting…"
              : sequenceState === "running"
                ? "Running"
                : sequenceState === "paused"
                  ? "Paused"
                  : "Start"}
          </button>
          <button
            class="small"
            @click=${(event: Event) => {
              event.preventDefault();
              event.stopPropagation();
              this.previewSequence(index);
            }}
          >
            Preview
          </button>
          ${this.renderActionButton(
            "delete",
            "Delete sequence",
            () => this.removeSequence(index),
            { danger: true },
          )}
        </div>
      </summary>
      <div class="grid">
        ${field(
          "Name",
          textInput(sequence.name, (value) => this.setField(["sequences", index, "name"], value || undefined), {
            placeholder: "e.g. Morning deep watering",
          }),
        )}
      </div>
      <div class="subsection">
        <h4>Run tree</h4>
        ${this.renderStep(index, sequence, ["root"], true, false)}
      </div>
    </details>`;
  }

  private previewSequence(index: number): void {
    const sequence = this.config?.sequences[index];
    if (!sequence) {
      return;
    }
    this.previewSeq = sequence.id;
    this.plan = null;
    this.previewError = null;
    this.tab = "preview";
    void this.runPreview();
  }

  private renderStep(
    sequenceIndex: number,
    sequence: Sequence,
    path: (string | number)[],
    isRoot: boolean,
    canDelete: boolean,
  ): TemplateResult {
    const config = this.config!;
    const node = getAt(sequence, path) as Step | undefined;
    if (!node) {
      return html`<div class="step-leaf muted">Missing step</div>`;
    }

    if (!isGroup(node)) {
      const zoneOptions = config.zones.map((zone) => ({
        value: zone.id,
        label: `${zone.name || zone.id} (${zone.id})`,
      }));
      const base = ["sequences", sequenceIndex, ...path] as (string | number)[];
      const dragClasses = this.stepDragClasses(sequence.id, path);
      return html`<div
        class="step-leaf ${dragClasses}"
        @dragover=${(event: DragEvent) => this.handleLeafDragOver(event, sequence.id, path)}
        @drop=${(event: DragEvent) => this.handleLeafDrop(event, sequence.id, path)}
      >
        ${!isRoot ? this.renderStepDragHandle(sequence.id, path) : nothing}
        <span class="step-badge">Valve</span>
        <div class="step-leaf-main">
          ${selectInput(node.zone_id, zoneOptions, (value) => this.setField([...base, "zone_id"], value))}
          <label class="inline-field">
            <span>Duration (min)</span>
            ${minutesInput(
              node.duration_s,
              (value) => this.setField([...base, "duration_s"], value ?? 0),
              { min: 0 },
            )}
          </label>
        </div>
        ${canDelete
          ? this.renderActionButton(
              "delete",
              "Delete step",
              () => this.removeStep(sequenceIndex, path),
              { danger: true },
            )
          : nothing}
      </div>`;
    }

    const base = ["sequences", sequenceIndex, ...path] as (string | number)[];
    const collapseKey = `step:${sequence.id}:${path.join(".")}`;
    const collapsed = this.collapsed.has(collapseKey);
    const dragClasses = this.stepDragClasses(sequence.id, path);
    return html`<div
      class="step-group ${node.kind} ${dragClasses}"
      @dragover=${(event: DragEvent) => this.handleGroupDragOver(event, sequence.id, path)}
      @drop=${(event: DragEvent) => this.handleGroupDrop(event, sequence.id, path)}
    >
      ${!isRoot
        ? html`<div class="step-group-gutter">
            ${this.renderStepDragHandle(sequence.id, path)}
          </div>`
        : nothing}
      <div class="step-group-body">
        <div
          class="step-group-head"
          @click=${(event: MouseEvent) => {
            if ((event.target as Element | null)?.closest("button")) {
              return;
            }
            this.toggleSectionCollapsed(collapseKey);
          }}
        >
          ${this.renderSectionCollapseButton(collapseKey, `${node.kind} group`)}
          <button
            class="step-badge step-kind-toggle ${node.kind}"
            title=${
              node.kind === "serial"
                ? "Serial — runs one after another. Click to switch to parallel."
                : "Parallel — runs at the same time. Click to switch to serial."
            }
            aria-label=${
              node.kind === "serial"
                ? "Group type serial. Switch to parallel."
                : "Group type parallel. Switch to serial."
            }
            @click=${(event: Event) => {
              event.preventDefault();
              event.stopPropagation();
              this.setField([...base, "kind"], node.kind === "serial" ? "parallel" : "serial");
            }}
          >
            <span>${node.kind === "serial" ? "Serial" : "Parallel"}</span>
            ${stepKindToggleIcon(node.kind)}
          </button>
          <span class="chip">${formatDuration(stepDuration(node))}</span>
          <div class="spacer"></div>
          ${canDelete
            ? this.renderActionButton(
                "delete",
                "Delete group",
                () => this.removeStep(sequenceIndex, path),
                { danger: true },
              )
            : nothing}
        </div>
        ${collapsed
          ? nothing
          : html`<div class="step-list">
                ${node.steps.map((_child, childIndex) =>
                  this.renderStep(
                    sequenceIndex,
                    sequence,
                    [...path, "steps", childIndex],
                    false,
                    node.steps.length > 1,
                  ),
                )}
              </div>
              <div class="row">
                ${this.renderTextActionButton(
                  "+ zone",
                  "Add zone step",
                  () => this.addStep(sequenceIndex, path, "zone"),
                  { disabled: config.zones.length === 0 },
                )}
                ${this.renderTextActionButton(
                  "+ group",
                  "Add nested group",
                  () => this.addStep(sequenceIndex, path, "group"),
                  { disabled: config.zones.length === 0 },
                )}
              </div>`}
      </div>
    </div>`;
  }

  /* ------------------------------ schedules ----------------------------- */

  private renderSchedules(): TemplateResult {
    const config = this.config!;
    return html`
      <div class="section-head">
        <div>
          <h2>Schedules</h2>
          <p class="muted">
            Trigger a sequence by time or sun event, with month/weekday filters and a runtime policy.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("paste", "Paste schedule", () => void this.pasteSchedule(), {
            disabled: config.sequences.length === 0,
          })}
          ${this.renderActionButton("add", "Add schedule", () => this.addSchedule(), {
            primary: true,
            disabled: config.sequences.length === 0,
          })}
          ${this.renderCollapseAllButton(this.scheduleCollapseKeys(), "schedules")}
        </div>
      </div>
      ${config.sequences.length === 0
        ? html`<div class="card empty">Create a sequence before adding schedules.</div>`
        : config.schedules.length === 0
          ? html`<div class="card empty">No schedules yet.</div>`
          : config.schedules.map((schedule, index) => this.renderSchedule(schedule, index))}
    `;
  }

  private renderSchedule(schedule: Schedule, index: number): TemplateResult {
    const config = this.config!;
    const base = ["schedules", index] as (string | number)[];
    const when = schedule.when ?? { type: "time" as const, time: "06:00" };
    const runtime = schedule.runtime ?? { type: "fixed" as const };
    const sequenceOptions = config.sequences.map((sequence) => ({
      value: sequence.id,
      label: `${sequence.name || sequence.id} (${sequence.id})`,
    }));

    const collapseKey = `schedule:${schedule.id}`;
    const summaryText = scheduleSummary(config, schedule);
    const scheduleRuntime = this.runtimeStatus?.schedules?.[schedule.id];
    const nextRunLabel = scheduleRuntime?.next_run
      ? formatLocalTimestamp(scheduleRuntime.next_run)
      : "";
    const reorderList: ReorderList = { kind: "schedules" };
    return html`<details
      class="card collapsible reorderable ${this.reorderClasses(reorderList, index)}"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
      @dragover=${(event: DragEvent) => this.handleReorderDragOver(event, reorderList, index)}
      @drop=${(event: DragEvent) => this.handleReorderDrop(event, reorderList, index)}
    >
      <summary class="card-head">
        ${itemTitle(
          html`<h3>${schedule.name || schedule.id}</h3>`,
          [
            html`<code class="id-chip">${schedule.id}</code>`,
            html`<span class="chip ${schedule.enabled === false ? "warn" : "ok"}">
              ${schedule.enabled === false ? "Disabled" : "Enabled"}
            </span>`,
            ...(scheduleRuntime?.state === "running" || scheduleRuntime?.state === "paused"
              ? [
                  html`<span class="chip ${scheduleRuntime.state === "running" ? "ok" : "warn"}">
                    ${scheduleRuntime.state === "running" ? "Running" : "Paused"}
                  </span>`,
                ]
              : nextRunLabel
                ? [
                    html`<span class="chip" title="Next scheduled run: ${nextRunLabel}">
                      Next ${nextRunLabel}
                    </span>`,
                  ]
                : []),
            ...(scheduleRuntime?.last_result === "failed"
              ? [
                  html`<span
                    class="chip warn"
                    title=${scheduleRuntime.last_error ?? "Last trigger failed"}
                  >
                    Last run failed
                  </span>`,
                ]
              : []),
          ],
          summaryText,
          this.renderReorderHandle(reorderList, index),
        )}
        <div class="row">
          ${this.renderActionButton("copy", "Copy schedule", () => this.copySchedule(index))}
          ${this.renderActionButton("cut", "Cut schedule", () => this.cutSchedule(index))}
          <button
            class="small"
            ?disabled=${!config.sequences.some((sequence) => sequence.id === schedule.sequence_id)}
            @click=${(event: Event) => {
              event.preventDefault();
              event.stopPropagation();
              this.previewSchedule(index);
            }}
          >
            Preview
          </button>
          ${this.renderActionButton(
            "delete",
            "Delete schedule",
            () => this.removeSchedule(index),
            { danger: true },
          )}
        </div>
      </summary>

      <div class="grid">
        ${field(
          "Name",
          textInput(schedule.name, (value) => this.setField([...base, "name"], value || undefined), {
            placeholder: "e.g. Summer mornings",
          }),
        )}
        ${field(
          "Sequence",
          selectInput(
            schedule.sequence_id,
            sequenceOptions,
            (value) => this.setField([...base, "sequence_id"], value),
          ),
        )}
        <div class="field">
          <span class="label">State</span>
          ${checkboxInput(
            schedule.enabled !== false,
            (value) => this.setField([...base, "enabled"], value),
            "Enabled",
          )}
        </div>
        <div class="field">
          <span class="label">Anchor</span>
          ${selectInput(
            schedule.anchor ?? "start",
            [
              { value: "start", label: "Trigger when the run starts" },
              { value: "finish", label: "Trigger so the run finishes then" },
            ],
            (value) => this.setField([...base, "anchor"], value),
          )}
        </div>
      </div>

      <div class="subsection">
        <h4>When</h4>
        <div class="grid">
          ${field(
            "Trigger type",
            selectInput(
              when.type,
              [
                { value: "time", label: "Clock time" },
                { value: "sun", label: "Sun event" },
              ],
              (value) => this.setScheduleWhenType(index, value),
            ),
          )}
          ${when.type === "time"
            ? field(
                "Time (local)",
                timeInput(when.time, (value) =>
                  this.setField([...base, "when"], { type: "time", time: value }),
                ),
              )
            : html`
                ${field(
                  "Sun event",
                  selectInput(
                    when.event,
                    [
                      { value: "sunrise", label: "Sunrise" },
                      { value: "sunset", label: "Sunset" },
                    ],
                    (value) => this.setField([...base, "when"], { type: "sun", event: value, offset_s: when.offset_s ?? 0 }),
                  ),
                )}
                ${field(
                  "Offset (s)",
                  numberInput(
                    when.offset_s ?? 0,
                    (value) =>
                      this.setField([...base, "when"], {
                        type: "sun",
                        event: when.event,
                        offset_s: value ?? 0,
                      }),
                  ),
                  "Negative = before the sun event.",
                )}
              `}
        </div>

        <div class="grid">
          <div class="field">
            <span class="label">Months ${schedule.months == null ? "(all year)" : ""}</span>
            <div class="check-grid">
              ${MONTH_LABELS.map((label, monthIndex) => {
                const value = monthIndex + 1;
                const checked = schedule.months == null || schedule.months.includes(value);
                return html`<label class="check compact">
                  <input
                    type="checkbox"
                    .checked=${checked}
                    @change=${() => this.toggleScheduleValue(index, "months", value, ALL_MONTHS)}
                  />
                  <span>${label}</span>
                </label>`;
              })}
            </div>
          </div>
          <div class="field">
            <span class="label">Weekdays ${schedule.weekdays == null ? "(every day)" : ""}</span>
            <div class="check-grid">
              ${WEEKDAY_LABELS.map((label, weekday) => {
                const checked = schedule.weekdays == null || schedule.weekdays.includes(weekday);
                return html`<label class="check compact">
                  <input
                    type="checkbox"
                    .checked=${checked}
                    @change=${() => this.toggleScheduleValue(index, "weekdays", weekday, ALL_WEEKDAYS)}
                  />
                  <span>${label}</span>
                </label>`;
              })}
            </div>
          </div>
        </div>
      </div>

      ${scheduleRuntime
        ? html`<div class="subsection">
            <h4>Live status</h4>
            <div class="row wrap">
              <span class="muted small">State:</span>
              <strong>${scheduleRuntime.state}</strong>
              ${nextRunLabel
                ? html`<span class="muted small">Next run:</span>
                    <strong>${nextRunLabel}</strong>`
                : nothing}
              ${scheduleRuntime.last_triggered_at
                ? html`<span class="muted small">Last trigger:</span>
                    <span>${formatLocalTimestamp(scheduleRuntime.last_triggered_at)}</span>`
                : nothing}
              ${scheduleRuntime.last_run_status
                ? html`<span class="muted small">Last run:</span>
                    <span>${scheduleRuntime.last_run_status}</span>`
                : nothing}
            </div>
            ${scheduleRuntime.last_error
              ? html`<div class="error-text small">${scheduleRuntime.last_error}</div>`
              : nothing}
            ${scheduleRuntime.next_error
              ? html`<div class="error-text small">${scheduleRuntime.next_error}</div>`
              : nothing}
          </div>`
        : nothing}

      <div class="subsection">
        <h4>Runtime policy</h4>
        <div class="grid">
          ${field(
            "Policy",
            selectInput(
              runtime.type,
              [
                { value: "fixed", label: "Fixed sequence durations" },
                { value: "scale", label: "Scale all durations by factor" },
                { value: "duration", label: "Fit sequence into total duration" },
                { value: "et", label: "Weather / ET calculated durations" },
              ],
              (value) => this.setScheduleRuntimeType(index, value),
            ),
          )}
          ${runtime.type === "scale"
            ? field(
                "Factor",
                numberInput(
                  runtime.factor ?? 1,
                  (value) => this.setField([...base, "runtime"], { type: "scale", factor: value ?? 1 }),
                  { min: 0.001 },
                ),
              )
            : nothing}
          ${runtime.type === "duration"
            ? field(
                "Total duration (min)",
                minutesInput(
                  runtime.duration_s,
                  (value) =>
                    this.setField([...base, "runtime"], {
                      type: "duration",
                      duration_s: value ?? 0,
                    }),
                  { placeholder: "e.g. 20" },
                ),
              )
            : nothing}
        </div>
      </div>
    </details>`;
  }

  /* ----------------------------- hydraulics ----------------------------- */

  private renderHydraulics(): TemplateResult {
    const config = this.config!;
    const { nodes, edges } = config.hydraulics;
    const schematic = buildHydraulicSchematic(config, this.hass);
    const schematicKinds = SCHEMATIC_KINDS.filter((kind) =>
      schematic.nodes.some((node) => node.kind === kind),
    );
    const visibleSchematic: HydraulicSchematic = {
      nodes: schematic.nodes.filter((node) => !this.hiddenSchematicKinds.has(node.kind)),
      edges: [],
    };
    const visibleIds = new Set(visibleSchematic.nodes.map((node) => node.id));
    visibleSchematic.edges = schematic.edges.filter(
      (edge) => visibleIds.has(edge.from) && visibleIds.has(edge.to),
    );
    const schematicCollapsed = this.collapsed.has(SCHEMATIC_COLLAPSE_KEY);
    const schematicEmpty = schematic.nodes.length === 0;
    return html`
      <div class="section-head">
        <div>
          <h2>Hydraulics</h2>
          <p class="muted">
            Optional flow network: water source → pump → pipes/manifolds → zones. Flow budgets are checked
            against sequences in the timeline preview.
          </p>
        </div>
      </div>

      <div class="section-head">
        <div>
          <h2>Schematic</h2>
          <p class="muted small">
            Flow runs left to right. Solid links are configured connections and labels show their max flow;
            dashed links connect zones and emitters from their supply settings.
          </p>
        </div>
        <div class="row">
          ${this.renderSectionCollapseButton(SCHEMATIC_COLLAPSE_KEY, "schematic", schematicEmpty)}
        </div>
      </div>
      ${schematicEmpty
        ? html`<div class="card empty">
            No hydraulic nodes yet. Add a water source (mains supply, rainwater harvesting or reservoir), and
            optionally a pump or manifold, to model supply limits.
          </div>`
        : schematicCollapsed
          ? nothing
          : html`<div class="card">
              <div class="hydraulic-legend" role="group" aria-label="Show or hide schematic node types">
                ${schematicKinds.map((kind) => {
                  const visible = !this.hiddenSchematicKinds.has(kind);
                  const action = visible ? "Hide" : "Show";
                  return html`<button
                    class="hydraulic-legend-item ${visible ? "" : "off"}"
                    aria-pressed=${visible}
                    title="${action} ${KIND_LABELS[kind]} in schematic"
                    @click=${() => this.toggleSchematicKind(kind)}
                  >
                    <span
                      class="hydraulic-legend-icon"
                      style="background:${KIND_COLORS[kind]}"
                    >
                      <svg
                        class="hydraulic-icon"
                        viewBox="0 0 16 16"
                        width="13"
                        height="13"
                        aria-hidden="true"
                      >
                        ${hydraulicKindIcon(kind)}
                      </svg>
                    </span>
                    ${KIND_LABELS[kind]}
                  </button>`;
                })}
              </div>
              ${visibleSchematic.nodes.length === 0
                ? html`<p class="muted small">
                    All node types are hidden. Use the legend to show them again.
                  </p>`
                : html`<div class="svg-wrap">${this.renderHydraulicSvg(visibleSchematic)}</div>`}
            </div>`}

      <div class="section-head compact">
        <div>
          <h2>Nodes</h2>
          <p class="muted">
            Water sources, storage, pumps and junction points in the flow network.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add node", () => this.addNode(), { primary: true })}
          ${this.renderCollapseAllButton(this.nodeCollapseKeys(), "nodes")}
        </div>
      </div>
      ${nodes.length === 0
        ? html`<div class="card empty">No hydraulic nodes yet. Add a water source to start modelling supply limits.</div>`
        : nodes.map((node, index) => this.renderNode(node, index))}

      <div class="section-head compact">
        <div>
          <h2>Connections</h2>
          <p class="muted">
            Edges carry water from one node to another. Multiple incoming edges can merge feeds, but the
            network must stay acyclic. Zone and emitter links in the schematic are derived from zone supply
            settings.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add connection", () => this.addEdge(), {
            disabled: nodes.length < 2,
          })}
          ${this.renderCollapseAllButton(this.edgeCollapseKeys(), "connections")}
        </div>
      </div>
      ${edges.length === 0
        ? html`<div class="card empty">No connections yet. Add nodes and connect them to form a tree.</div>`
        : edges.map((edge, index) => this.renderEdge(edge, index))}
    `;
  }

  private renderNode(node: HydraulicNode, index: number): TemplateResult {
    const base = ["hydraulics", "nodes", index] as (string | number)[];
    const collapseKey = `node:${node.id}`;
    const summaryText = nodeSummary(node);
    return html`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
    >
      <summary class="card-head">
        ${itemTitle(
          html`<h3>${node.name || node.id}</h3>`,
          [
            html`<code class="id-chip">${node.id}</code>`,
            html`<span class="kind-badge" style="background:${KIND_COLORS[node.kind] ?? "#607d8b"}">
              <svg
                class="hydraulic-icon"
                viewBox="0 0 16 16"
                width="13"
                height="13"
                aria-hidden="true"
              >
                ${hydraulicKindIcon(node.kind)}
              </svg>
              ${KIND_LABELS[node.kind] ?? node.kind}
            </span>`,
          ],
          summaryText,
        )}
        ${this.renderActionButton("delete", "Delete node", () => this.removeNode(index), {
          danger: true,
        })}
      </summary>
      <div class="grid">
        ${field(
          "Name",
          textInput(node.name, (value) => this.setField([...base, "name"], value || undefined), {
            placeholder: "e.g. Main intake",
          }),
        )}
        ${field(
          "Kind",
          selectInput(
            node.kind,
            HYDRAULIC_KINDS.map((kind) => ({ value: kind, label: KIND_LABELS[kind] })),
            (value) => this.setField([...base, "kind"], value),
          ),
        )}
        ${field(
          node.kind === "pump" ? "Pump switch entity" : "Entity",
          entityPicker(
            this.hass,
            node.entity_id,
            (value) => this.setField([...base, "entity_id"], value),
            {
              label: node.kind === "pump" ? "Pump switch entity" : "Entity",
              domains:
                node.kind === "pump"
                  ? ["switch", "valve", "input_boolean", "light", "fan"]
                  : ["sensor", "input_number", "number"],
            },
          ),
          node.kind === "pump"
            ? "Entity that turns on this pump. Pumps open before and close after the valves."
            : "Optional entity for future monitoring; not actuated by runs.",
          { wide: true },
        )}
        ${field(
          "Max flow (L/min)",
          numberInput(
            node.max_flow_lpm,
            (value) => this.setField([...base, "max_flow_lpm"], value),
            { min: 0, placeholder: "Unknown" },
          ),
        )}
        ${field(
          "Supply pressure (bar)",
          numberInput(
            node.pressure_bar,
            (value) => this.setField([...base, "pressure_bar"], value),
            { min: 0, placeholder: "Optional" },
          ),
        )}
        ${node.kind === "pump"
          ? field(
              "Max pressure (bar)",
              numberInput(
                node.max_pressure_bar,
                (value) => this.setField([...base, "max_pressure_bar"], value),
                { min: 0, placeholder: "Optional" },
              ),
            )
          : nothing}
        ${STORAGE_KINDS.has(node.kind)
          ? field(
              "Volume (L)",
              numberInput(
                node.volume_l,
                (value) => this.setField([...base, "volume_l"], value),
                { min: 0, placeholder: "Optional" },
              ),
            )
          : nothing}
      </div>
    </details>`;
  }

  private renderEdge(edge: HydraulicEdge, index: number): TemplateResult {
    const config = this.config!;
    const base = ["hydraulics", "edges", index] as (string | number)[];
    const nodeOptions = config.hydraulics.nodes.map((node) => ({
      value: node.id,
      label: `${node.name || node.id} (${KIND_LABELS[node.kind] ?? node.kind})`,
    }));
    const nodeName = (id: string): string =>
      config.hydraulics.nodes.find((node) => node.id === id)?.name || id;
    const collapseKey = `edge:${edge.from}:${edge.to}:${index}`;
    const summaryText = edgeSummary(edge);
    return html`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
    >
      <summary class="card-head">
        ${itemTitle(
          html`<h3>${nodeName(edge.from)} → ${nodeName(edge.to)}</h3>`,
          [],
          summaryText,
        )}
        ${this.renderActionButton("delete", "Delete connection", () => this.removeEdge(index), {
          danger: true,
        })}
      </summary>
      <div class="grid">
        ${field(
          "From",
          selectInput(edge.from, nodeOptions, (value) => this.setField([...base, "from"], value)),
        )}
        ${field(
          "To",
          selectInput(edge.to, nodeOptions, (value) => this.setField([...base, "to"], value)),
        )}
        ${field(
          "Max flow (L/min)",
          numberInput(
            edge.max_flow_lpm,
            (value) => this.setField([...base, "max_flow_lpm"], value),
            { min: 0, placeholder: "Unknown" },
          ),
        )}
        ${field(
          "Length (m)",
          numberInput(edge.length_m, (value) => this.setField([...base, "length_m"], value), {
            min: 0,
            placeholder: "Optional",
          }),
        )}
        ${field(
          "Diameter (mm)",
          numberInput(
            edge.diameter_mm,
            (value) => this.setField([...base, "diameter_mm"], value),
            { min: 0, placeholder: "Optional" },
          ),
        )}
      </div>
    </details>`;
  }

  private renderHydraulicSvg(schematic: HydraulicSchematic): TemplateResult {
    if (schematic.nodes.length === 0) {
      return html``;
    }

    const { width, height, boxes } = layoutSchematicNodes(schematic.nodes, schematic.edges);

    return html`<svg viewBox="0 0 ${width} ${height}" class="hydraulic-svg">
      ${schematic.edges.map((edge) => {
        const from = boxes.get(edge.from);
        const to = boxes.get(edge.to);
        if (!from || !to) {
          return nothing;
        }
        const x1 = from.x + from.width;
        const y1 = from.y + NODE_HEIGHT / 2;
        const x2 = to.x;
        const y2 = to.y + NODE_HEIGHT / 2;
        const dx = Math.max(22, (x2 - x1) * 0.55);
        const midX = (x1 + x2 - 2) / 2;
        const midY = (y1 + y2) / 2;
        const stroke = edge.derived ? "#8a9aa3" : "#78909c";
        const fromLabel = from.title;
        const toLabel = to.title;
        return svg`<g class="hydraulic-edge">
          <path
            d="M ${x1} ${y1} C ${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2 - 2} ${y2}"
            fill="none"
            stroke=${stroke}
            stroke-width="2"
            stroke-dasharray=${edge.derived ? "6 5" : "none"}
          />
          <polygon
            points="${x2 - 10},${y2 - 5} ${x2 - 2},${y2} ${x2 - 10},${y2 + 5}"
            fill=${stroke}
          />
          ${edge.label
            ? svg`<text x=${midX} y=${midY - 7} text-anchor="middle" class="svg-edge-label">
                ${edge.label}
              </text>`
            : nothing}
          <title>${fromLabel} → ${toLabel} · ${edge.summary}</title>
        </g>`;
      })}
      ${schematic.nodes.map((node) => {
        const box = boxes.get(node.id);
        if (!box) {
          return nothing;
        }
        const centerY = box.y + NODE_HEIGHT / 2;
        const maxTextWidth = box.width - NODE_TEXT_LEFT - NODE_TEXT_RIGHT;
        const title = clipSvgText(box.title, maxTextWidth, 6.9);
        const subtitle = clipSvgText(box.subtitle, maxTextWidth, 5.7);
        return svg`<g class="hydraulic-node">
          <g transform="translate(${box.x} ${box.y})">
            ${hydraulicNodeShape(node.kind, box.width, NODE_HEIGHT, node.color)}
          </g>
          <circle cx=${box.x + 24} cy=${centerY} r="12" fill="rgba(255, 255, 255, 0.18)" />
          <g
            class="hydraulic-icon hydraulic-node-icon"
            transform="translate(${box.x + 16} ${box.y + (NODE_HEIGHT - 16) / 2})"
          >
            ${hydraulicKindIcon(node.kind)}
          </g>
          <text x=${box.x + NODE_TEXT_LEFT} y=${centerY - 2} class="svg-node-title">
            ${title}
          </text>
          <text x=${box.x + NODE_TEXT_LEFT} y=${centerY + 12} class="svg-node-sub">
            ${subtitle}
          </text>
          <title>${node.title} · ${KIND_LABELS[node.kind]} · ${node.summary}</title>
        </g>`;
      })}
    </svg>`;
  }

  /* ------------------------------- weather ------------------------------ */

  private renderWeather(): TemplateResult {
    const weather = this.config!.weather ?? defaultWeatherConfig();
    const base = ["weather"] as (string | number)[];
    const status = this.runtimeStatus?.weather;
    const zones = Object.values(status?.zones ?? {});
    const rainSource =
      status?.rainfall_source === "sensor"
        ? "rain sensor"
        : status?.rainfall_source === "forecast"
          ? "weather forecast"
          : "none configured";
    return html`
      <div class="section-head">
        <div>
          <h2>Weather / ET</h2>
          <p class="muted">
            Derive per-zone runtimes from reference evapotranspiration, effective rainfall, mapped area
            geometry, flow rate and precipitation rate.
          </p>
        </div>
      </div>
      <div class="card">
        <div class="grid">
          <div class="field">
            <span class="label">Weather calculations</span>
            ${checkboxInput(
              weather.enabled !== false,
              (value) => this.setField([...base, "enabled"], value),
              "Enable weather and ET calculations",
            )}
          </div>
          ${field(
            "Rainfall effectiveness",
            numberInput(
              weather.rainfall_effectiveness ?? 0.8,
              (value) => this.setField([...base, "rainfall_effectiveness"], value ?? 0.8),
              { min: 0, max: 1, step: 0.05 },
            ),
            "Fraction of rainfall that offsets ET (0–1).",
          )}
          ${field(
            "Weather entity",
            entityPicker(
              this.hass,
              weather.weather_entity ?? undefined,
              (value) => this.setField([...base, "weather_entity"], value),
              { label: "Weather entity", domains: ["weather"] },
            ),
            "Optional daily forecast for temperatures and rainfall.",
            { wide: true },
          )}
          ${field(
            "Reference ET sensor",
            entityPicker(
              this.hass,
              weather.reference_et_entity ?? undefined,
              (value) => this.setField([...base, "reference_et_entity"], value),
              {
                label: "Reference ET sensor",
                domains: ["sensor", "input_number", "number"],
              },
            ),
            "Optional ET₀ depth sensor (mm/day or in/day). Overrides Hargreaves when available.",
            { wide: true },
          )}
          ${field(
            "Min temperature sensor",
            entityPicker(
              this.hass,
              weather.min_temperature_entity ?? undefined,
              (value) => this.setField([...base, "min_temperature_entity"], value),
              {
                label: "Min temperature sensor",
                domains: ["sensor", "input_number", "number"],
              },
            ),
            "Optional daily minimum used by Hargreaves; overrides the forecast minimum.",
          )}
          ${field(
            "Max temperature sensor",
            entityPicker(
              this.hass,
              weather.max_temperature_entity ?? undefined,
              (value) => this.setField([...base, "max_temperature_entity"], value),
              {
                label: "Max temperature sensor",
                domains: ["sensor", "input_number", "number"],
              },
            ),
            "Optional daily maximum used by Hargreaves; overrides the forecast maximum.",
          )}
          ${field(
            "Rainfall sensor",
            entityPicker(
              this.hass,
              weather.rainfall_entity ?? undefined,
              (value) => this.setField([...base, "rainfall_entity"], value),
              {
                label: "Rainfall sensor",
                domains: ["sensor", "input_number", "number"],
              },
            ),
            "Optional daily rainfall total (mm or in). Falls back to forecast precipitation.",
            { wide: true },
          )}
        </div>
        <p class="hint">
          Reference ET uses the ET sensor first, otherwise Hargreaves from daily minimum/maximum
          temperatures and Home Assistant latitude. Save changes before relying on live values.
        </p>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>Live calculation</h3>
            <p class="muted small">
              Uses the saved configuration and current sensor or forecast values.
            </p>
          </div>
          <button class="small" @click=${() => void this.refreshRuntime()}>Refresh</button>
        </div>
        ${!status
          ? html`<div class="muted small">Waiting for weather status…</div>`
          : html`
              <div class="row wrap">
                <span class="chip ${status.available ? "ok" : "warn"}">
                  ${status.available ? "Available" : "Unavailable"}
                </span>
                ${status.method
                  ? html`<span class="muted small">Method</span>
                      <strong>${status.method}</strong>`
                  : nothing}
                ${status.available
                  ? html`<span class="muted small">ET₀</span>
                      <strong>${formatNumber(status.et0_mm, 2)} mm/day</strong>
                      <span class="muted small">Rain</span>
                      <strong>${formatNumber(status.rainfall_mm, 2)} mm</strong>
                      <span class="muted small">(${rainSource})</span>
                      <span class="muted small">Effective</span>
                      <strong>${formatNumber(status.effective_rain_mm, 2)} mm</strong>`
                  : nothing}
                <span class="muted small">Computed</span>
                <span>${formatLocalTimestamp(status.computed_at)}</span>
              </div>
              ${status.error
                ? html`<div class="error-text small">${status.error}</div>`
                : nothing}
              ${status.warnings.length > 0
                ? html`<details class="runtime-warnings">
                    <summary>
                      ${status.warnings.length} warning${status.warnings.length === 1 ? "" : "s"}
                    </summary>
                    <ul>
                      ${status.warnings.map((warning) => html`<li>${warning}</li>`)}
                    </ul>
                  </details>`
                : nothing}
              ${zones.length > 0
                ? html`<div class="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Zone</th>
                          <th>Flow (L/min)</th>
                          <th>Area (m²)</th>
                          <th>Precip. (mm/h)</th>
                          <th>Required (mm)</th>
                          <th>Calculated runtime</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${zones.map(
                          (zone) => html`<tr>
                            <td>${zone.zone_name}</td>
                            <td>${formatNumber(zone.flow_lpm, 2)}</td>
                            <td>${formatNumber(zone.area_m2, 1)}</td>
                            <td>${formatNumber(zone.precip_mm_h, 2)}</td>
                            <td>${formatNumber(zone.required_mm, 2)}</td>
                            <td>${formatDuration(zone.duration_s)}</td>
                            <td>
                              ${zone.error
                                ? html`<span class="error-text small">${zone.error}</span>`
                                : zone.warning
                                  ? html`<span class="warn-text small">${zone.warning}</span>`
                                  : html`<span class="muted small">Ready</span>`}
                            </td>
                          </tr>`,
                        )}
                      </tbody>
                    </table>
                  </div>`
                : html`<div class="muted small">No zones configured for weather calculations.</div>`}
            `}
      </div>
    `;
  }

  /* ------------------------------- preview ------------------------------ */

  private renderPreview(): TemplateResult {
    const config = this.config!;
    if (config.sequences.length === 0) {
      return html`<div class="card empty">
        Create at least one sequence first, then preview its timeline and diagnostics here.
      </div>`;
    }
    const sequenceId = config.sequences.some((sequence) => sequence.id === this.previewSeq)
      ? this.previewSeq
      : config.sequences[0].id;
    const sequenceOptions = config.sequences.map((sequence) => ({
      value: sequence.id,
      label: `${sequence.name || sequence.id} (${sequence.id})`,
    }));

    return html`
      <div class="section-head">
        <div>
          <h2>Timeline preview</h2>
          <p class="muted">
            Run the Python planner against the current editor state to inspect valve timing, concurrency and
            hydraulic capacity warnings.
          </p>
        </div>
      </div>
      <div class="card">
        <div class="grid">
          ${field(
            "Sequence",
            selectInput(sequenceId, sequenceOptions, (value) => {
              this.previewSeq = value;
              this.plan = null;
              this.previewError = null;
            }),
          )}
          ${field(
            "Runtime mode",
            selectInput(
              this.previewMode,
              [
                { value: "scale", label: "Scale durations by factor" },
                { value: "duration", label: "Fit into total duration" },
              ],
              (value) => {
                this.previewMode = value === "duration" ? "duration" : "scale";
                this.plan = null;
                this.previewError = null;
              },
            ),
          )}
          ${this.previewMode === "scale"
            ? field(
                "Scale factor",
                numberInput(
                  this.previewScale,
                  (value) => {
                    this.previewScale = value ?? 1;
                    this.plan = null;
                    this.previewError = null;
                  },
                  { min: 0.001 },
                ),
              )
            : field(
                "Total duration (min)",
                numberInput(
                  this.previewDurationMin,
                  (value) => {
                    this.previewDurationMin = value ?? 10;
                    this.plan = null;
                    this.previewError = null;
                  },
                  { min: 0 },
                ),
              )}
          <div class="field align-end">
            <span class="label">&nbsp;</span>
            <button
              class="primary"
              ?disabled=${this.previewLoading || !sequenceId}
              @click=${this.runPreview}
            >
              ${this.previewLoading ? "Computing…" : "Compute timeline"}
            </button>
          </div>
        </div>
        <p class="hint">
          Preview validates the complete configuration and does not save anything. Warnings are advisory;
          errors block the run.
        </p>
      </div>
      ${this.previewError
        ? html`<div class="banner error"><strong>Preview failed:</strong> ${this.previewError}</div>`
        : nothing}
      ${this.plan
        ? this.renderPlan(this.plan)
        : html`<div class="card empty">Choose a sequence and runtime mode, then compute the timeline.</div>`}
      ${this.renderRunHistory(sequenceId)}
    `;
  }

  private renderRunHistory(sequenceId: string): TemplateResult {
    const runs = this.runtimeHistory.filter((run) => run.sequence_id === sequenceId);
    const collapseKeys = runs.map((run) => `history:${run.run_id}`);
    const activeForSequence = (this.runtimeStatus?.active_runs ?? []).filter(
      (run) => run.sequence_id === sequenceId,
    );
    return html`<div class="card">
      <div class="card-head">
        <div>
          <h3>Run history</h3>
          <p class="muted small">
            Actual wall-clock valve intervals and pauses recorded by Home Assistant. Newest first.
          </p>
        </div>
        <div class="row">
          ${this.renderCollapseAllButton(collapseKeys, "run history")}
          <button class="small" @click=${() => void this.refreshHistory()}>Refresh</button>
        </div>
      </div>
      ${activeForSequence.map((run) => this.renderActiveRun(run))}
      ${runs.length === 0
        ? html`<div class="muted small">No completed or interrupted runs recorded for this sequence yet.</div>`
        : runs.map((run) => this.renderHistoryRun(run))}
    </div>`;
  }

  private renderHistoryRun(run: RuntimeRunRecord): TemplateResult {
    const collapseKey = `history:${run.run_id}`;
    const started = new Date(run.started_at);
    const startedLabel = Number.isNaN(started.getTime()) ? run.started_at : started.toLocaleString();
    return html`<details
      class="history-run"
      ?open=${!this.collapsed.has(collapseKey)}
      @toggle=${(event: Event) => this.recordToggle(collapseKey, event)}
    >
      <summary>
        <span class="collapse-caret">${disclosureTriangleIcon()}</span>
        <span class="history-summary-main">
          <strong>${startedLabel}</strong>
          <span class="chip ${run.status === "completed" ? "ok" : "warn"}">${run.status}</span>
          <span class="muted small">
            ${formatDuration(run.active_duration_s)} active
            ${run.wall_duration_s > run.active_duration_s + 0.5
              ? ` · ${formatDuration(run.wall_duration_s)} wall`
              : ""}
            ${run.volume_l !== null ? ` · ${formatNumber(run.volume_l, 2)} L` : ""}
            ${run.flow_lpm !== null ? ` · ${formatNumber(run.flow_lpm, 2)} L/min` : ""}
          </span>
        </span>
      </summary>
      <div class="history-body">
        ${run.error ? html`<div class="error-text small">${run.error}</div>` : nothing}
        ${this.renderRunTimeline(run)}
        <div class="runtime-meta">
          <span>Planned ${formatDuration(run.planned_duration_s)}</span>
          <span>Active ${formatDuration(run.active_duration_s)}</span>
          <span>Wall ${formatDuration(run.wall_duration_s)}</span>
          ${run.scale !== null ? html`<span>Scale ×${formatNumber(run.scale, 3)}</span>` : nothing}
          ${run.mode ? html`<span>Mode ${run.mode}</span>` : nothing}
          ${run.pauses.length > 0 ? html`<span>${run.pauses.length} pause${run.pauses.length === 1 ? "" : "s"}</span>` : nothing}
        </div>
        ${run.warnings.length > 0
          ? html`<details class="runtime-warnings">
              <summary>${run.warnings.length} warning${run.warnings.length === 1 ? "" : "s"}</summary>
              <ul>
                ${run.warnings.map((warning) => html`<li>${warning}</li>`)}
              </ul>
            </details>`
          : nothing}
      </div>
    </details>`;
  }

  private renderRunTimeline(run: RuntimeRunRecord): TemplateResult {
    const total = Math.max(run.wall_duration_s, 1);
    const rows = new Map<string, { name: string; intervals: RunZoneInterval[] }>();
    for (const leaf of run.leaves) {
      if (!rows.has(leaf.zone_id)) {
        rows.set(leaf.zone_id, { name: leaf.zone_name || leaf.zone_id, intervals: [] });
      }
    }
    for (const interval of run.zone_intervals) {
      if (!rows.has(interval.zone_id)) {
        rows.set(interval.zone_id, { name: interval.zone_name || interval.zone_id, intervals: [] });
      }
      rows.get(interval.zone_id)!.intervals.push(interval);
    }
    const pauses: RunPause[] = run.pauses.map((pause) => ({
      start_s: pause.start_s,
      end_s: pause.end_s ?? run.wall_duration_s,
    }));
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    return html`<div class="gantt run-gantt">
      <div class="gantt-row gantt-axis-row">
        <div class="gantt-label muted small">Zone</div>
        <div class="gantt-track axis">
          ${ticks.map(
            (fraction) =>
              html`<span class="tick" style="left:${fraction * 100}%">
                ${formatDuration(total * fraction)}
              </span>`,
          )}
        </div>
      </div>
      ${Array.from(rows.entries()).map(
        ([zoneId, row]) => html`<div class="gantt-row">
          <div class="gantt-label">${row.name}</div>
          <div class="gantt-track">
            ${pauses.map((pause) => {
              const left = (Math.max(0, pause.start_s) / total) * 100;
              const width = Math.max(
                ((Math.min(total, pause.end_s ?? total) - Math.max(0, pause.start_s)) / total) * 100,
                0,
              );
              return html`<div
                class="gantt-pause"
                style="left:${left}%;width:${width}%"
                title="Paused ${formatDuration(pause.start_s)} → ${formatDuration(pause.end_s ?? total)}"
              ></div>`;
            })}
            ${row.intervals.map((interval) => {
              const left = (interval.start_s / total) * 100;
              const width = Math.max(((interval.end_s - interval.start_s) / total) * 100, 0.8);
              const label =
                interval.end_s - interval.start_s >= total * 0.12
                  ? formatDuration(interval.end_s - interval.start_s)
                  : "";
              return html`<div
                class="gantt-bar history"
                style="left:${left}%;width:${width}%"
                title="${zoneId}: ${formatDuration(interval.start_s)} → ${formatDuration(interval.end_s)}"
              >
                ${label}
              </div>`;
            })}
          </div>
        </div>`,
      )}
    </div>`;
  }

  private renderPlan(plan: TimelinePlan): TemplateResult {
    const total = Math.max(plan.total_duration_s, 1);
    const byZone = new Map<string, { name: string; leaves: PlanLeaf[] }>();
    for (const leaf of plan.leaves) {
      if (!byZone.has(leaf.zone_id)) {
        byZone.set(leaf.zone_id, { name: leaf.zone_name || leaf.zone_id, leaves: [] });
      }
      byZone.get(leaf.zone_id)!.leaves.push(leaf);
    }
    const rows = Array.from(byZone.entries());
    const ticks = [0, 0.25, 0.5, 0.75, 1];
    const config = this.config!;
    const zoneName = (id: string) =>
      config.zones.find((zone) => zone.id === id)?.name || id;

    return html`
      <div class="stat-grid">
        <div class="stat">
          <span class="muted small">Total duration</span>
          <strong>${formatDuration(plan.total_duration_s)}</strong>
        </div>
        <div class="stat">
          <span class="muted small">Scale factor</span>
          <strong>×${formatNumber(plan.scale, 3)}</strong>
        </div>
        <div class="stat">
          <span class="muted small">Activations</span>
          <strong>${plan.leaves.length}</strong>
        </div>
        <div class="stat">
          <span class="muted small">Zones involved</span>
          <strong>${rows.length}</strong>
        </div>
        <div class="stat">
          <span class="muted small">Errors / warnings</span>
          <strong class="${plan.analysis.errors.length ? "error-text" : ""}">
            ${plan.analysis.errors.length} / ${plan.analysis.warnings.length + plan.config_warnings.length}
          </strong>
        </div>
      </div>

      ${plan.analysis.errors.length > 0
        ? html`<div class="banner error">
            <strong>Errors — this sequence cannot run as planned</strong>
            <ul>
              ${plan.analysis.errors.map((message) => html`<li>${message}</li>`)}
            </ul>
          </div>`
        : nothing}
      ${plan.analysis.warnings.length + plan.config_warnings.length > 0
        ? html`<div class="banner warn">
            <strong>Warnings</strong>
            <ul>
              ${plan.analysis.warnings.map((message) => html`<li>${message}</li>`)}
              ${plan.config_warnings.map((message) => html`<li>${message}</li>`)}
            </ul>
          </div>`
        : html`<div class="banner ok">No errors or warnings for this plan.</div>`}

      <div class="card">
        <h3>Timeline</h3>
        <div class="gantt">
          <div class="gantt-row gantt-axis-row">
            <div class="gantt-label muted small">Zone</div>
            <div class="gantt-track axis">
              ${ticks.map(
                (fraction) =>
                  html`<span class="tick" style="left:${fraction * 100}%">
                    ${formatDuration(plan.total_duration_s * fraction)}
                  </span>`,
              )}
            </div>
          </div>
          ${rows.map(
            ([zoneId, row]) => html`<div class="gantt-row">
              <div class="gantt-label">${row.name}</div>
              <div class="gantt-track">
                ${row.leaves.map((leaf) => {
                  const left = (leaf.start_s / total) * 100;
                  const width = Math.max((leaf.duration_s / total) * 100, 0.8);
                  const label =
                    leaf.duration_s >= plan.total_duration_s * 0.12
                      ? formatDuration(leaf.duration_s)
                      : "";
                  return html`<div
                    class="gantt-bar"
                    style="left:${left}%;width:${width}%"
                    title="${row.name}: ${formatDuration(leaf.start_s)} → ${formatDuration(leaf.end_s)} (${formatDuration(leaf.duration_s)})"
                  >
                    ${label}
                  </div>`;
                })}
              </div>
            </div>`,
          )}
        </div>
      </div>

      <div class="card">
        <h3>Zone metrics</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Zone</th>
                <th>Total runtime</th>
                <th>Flow (L/min)</th>
                <th>Mapped area (m²)</th>
                <th>Precipitation (mm/h)</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(plan.zone_metrics).map(([zoneId, metric]) => html`<tr>
                <td>${zoneName(zoneId)}</td>
                <td>${formatDuration(plan.zone_totals[zoneId] ?? 0)}</td>
                <td>${formatNumber(metric.flow_lpm, 2)}</td>
                <td>${formatNumber(metric.area_m2, 1)}</td>
                <td>${formatNumber(metric.precip_mm_h, 2)}</td>
              </tr>`)}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  static styles = css`
    :host {
      display: block;
      min-height: 100vh;
      background: var(--primary-background-color, #fafafa);
      color: var(--primary-text-color, #212121);
      font-family: var(--paper-font-body1_-_font-family, Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
      font-size: 14px;
      line-height: 1.45;
    }

    * {
      box-sizing: border-box;
    }

    .page {
      max-width: 1240px;
      margin: 0 auto;
      padding: 16px 24px 80px;
    }

    .topbar {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 6px 0 18px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo {
      font-size: 30px;
      line-height: 1;
    }

    h1 {
      font-size: 22px;
      font-weight: 600;
      margin: 0;
    }

    h2 {
      font-size: 18px;
      font-weight: 600;
      margin: 0;
    }

    h3 {
      font-size: 16px;
      font-weight: 600;
      margin: 0;
    }

    h4 {
      font-size: 14px;
      font-weight: 600;
      margin: 0;
    }

    p {
      margin: 4px 0;
    }

    .spacer {
      flex: 1 1 auto;
    }

    .muted {
      color: var(--secondary-text-color, #727272);
    }

    .small {
      font-size: 12px;
    }

    .hint {
      color: var(--secondary-text-color, #727272);
      font-size: 12px;
    }

    .error-text {
      color: var(--error-color, #c62828);
    }

    .warn-text {
      color: var(--warning-color, #ef6c00);
    }

    button {
      font: inherit;
      font-weight: 500;
      white-space: nowrap;
      border-radius: 6px;
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      padding: 7px 13px;
      cursor: pointer;
      transition: background 120ms ease, border-color 120ms ease, filter 120ms ease, opacity 120ms ease;
    }

    button:hover:not(:disabled) {
      border-color: var(--primary-color, #03a9f4);
    }

    button:disabled {
      opacity: 0.45;
      cursor: default;
    }

    button.primary {
      background: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
      border-color: transparent;
    }

    button.danger {
      background: var(--error-color, #c62828);
      color: var(--text-primary-color, #fff);
      border-color: transparent;
    }

    button.danger:hover:not(:disabled) {
      border-color: transparent;
      filter: brightness(0.9);
    }

    button.small {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 28px;
      padding: 4px 9px;
      font-size: 12px;
    }

    button.icon-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      font-size: 16px;
      line-height: 1;
    }

    button.icon-button svg {
      display: block;
    }

    button.disclosure-toggle {
      border-color: transparent;
      background: transparent;
      color: var(--secondary-text-color, #727272);
    }

    button.disclosure-toggle:hover:not(:disabled) {
      border-color: transparent;
      color: var(--primary-text-color, #212121);
    }

    button.disclosure-toggle svg {
      transition: transform 120ms ease;
    }

    button.disclosure-toggle[aria-expanded="true"] svg {
      transform: rotate(90deg);
    }

    .tabs {
      display: flex;
      gap: 2px;
      flex-wrap: wrap;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      margin-bottom: 18px;
    }

    .tab {
      border: none;
      border-bottom: 2px solid transparent;
      border-radius: 0;
      background: transparent;
      padding: 10px 14px;
      color: var(--secondary-text-color, #727272);
    }

    .tab:hover:not(:disabled) {
      border-color: transparent;
      color: var(--primary-text-color, #212121);
    }

    .tab.active {
      border-bottom-color: var(--primary-color, #03a9f4);
      color: var(--primary-color, #03a9f4);
      font-weight: 600;
    }

    .card {
      background: var(--ha-card-background, var(--card-background-color, #fff));
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: var(--ha-card-border-radius, 12px);
      box-shadow: var(--ha-card-box-shadow, 0 1px 3px rgba(0, 0, 0, 0.08));
      padding: 16px;
      margin-bottom: 16px;
    }

    .card.empty {
      color: var(--secondary-text-color, #727272);
      text-align: center;
      padding: 28px 16px;
    }

    details.collapsible > summary {
      cursor: pointer;
      list-style: none;
      user-select: none;
    }

    details.collapsible > summary::-webkit-details-marker {
      display: none;
    }

    details.collapsible > summary:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 4px;
      border-radius: 6px;
    }

    details.collapsible:not([open]) > summary {
      margin-bottom: 0;
    }

    .collapse-caret {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      width: 14px;
      height: 18px;
      color: var(--secondary-text-color, #727272);
      transition: transform 120ms ease;
    }

    .collapse-caret svg {
      display: block;
    }

    details.collapsible[open] > summary .collapse-caret {
      transform: rotate(90deg);
    }

    .collapsed-summary {
      display: none;
      align-items: flex-start;
      gap: 4px;
      min-width: 0;
      font-size: 12px;
      font-weight: 400;
      line-height: 1.4;
      color: var(--secondary-text-color, #727272);
      overflow-wrap: anywhere;
    }

    .collapsed-summary > span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .collapsed-summary svg {
      flex-shrink: 0;
      margin-top: 2px;
    }

    details.collapsible:not([open]) > summary .collapsed-summary {
      display: flex;
    }

    .section-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: nowrap;
      margin: 4px 0 16px;
    }

    .section-head > div:first-child {
      flex: 1 1 auto;
      min-width: 0;
    }

    .section-head > .row {
      flex: 0 0 auto;
      flex-wrap: nowrap;
    }

    .section-head.compact {
      margin-top: 24px;
    }

    .card-head,
    .sub-head,
    .subcard-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: nowrap;
    }

    .card-head,
    .subcard-head {
      align-items: flex-start;
    }

    .card-head {
      margin-bottom: 12px;
    }

    .card-head > .row,
    .sub-head > .row,
    .subcard-head > .row {
      flex: 0 0 auto;
      flex-wrap: nowrap;
    }

    .card-head > button,
    .sub-head > button,
    .subcard-head > button {
      flex: none;
    }

    .sub-head > h4 {
      flex: 1 1 auto;
      min-width: 0;
    }

    .card-title {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      flex: 1 1 auto;
      min-width: 0;
    }

    .card-title > .collapse-caret {
      margin-top: 0;
    }

    .card-title-body {
      display: flex;
      flex-direction: column;
      gap: 3px;
      flex: 1 1 auto;
      min-width: 0;
    }

    .card-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
    }

    .id-chip,
    .chip,
    .kind-badge,
    .step-badge {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 2px 8px;
      font-size: 11px;
      line-height: 1.5;
      background: var(--secondary-background-color, #eeeeee);
      color: var(--secondary-text-color, #616161);
      white-space: nowrap;
    }

    .id-chip {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    .chip.ok {
      background: rgba(46, 125, 50, 0.14);
      color: var(--success-color, #2e7d32);
    }

    .chip.warn {
      background: rgba(239, 108, 0, 0.16);
      color: var(--warning-color, #ef6c00);
    }

    .kind-badge {
      color: #fff;
      font-weight: 600;
      gap: 4px;
    }

    .hydraulic-icon {
      flex: none;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 12px;
      align-items: start;
    }

    .area-fields {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .field-row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: start;
    }

    .field-row.single {
      grid-template-columns: minmax(0, 1fr);
    }

    .grid > .field-row {
      grid-column: 1 / -1;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .field.wide {
      grid-column: span 2;
    }

    .field .label {
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #616161);
    }

    .field.align-end {
      justify-content: flex-end;
    }

    ha-entity-picker {
      display: block;
      width: 100%;
    }

    input[type="text"],
    input[type="number"],
    input[type="time"],
    select,
    textarea {
      font: inherit;
      width: 100%;
      padding: 7px 9px;
      border-radius: 6px;
      border: 1px solid var(--divider-color, #d0d0d0);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      min-width: 0;
    }

    input:focus,
    select:focus,
    textarea:focus {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: -1px;
    }

    input.mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
    }

    textarea {
      resize: vertical;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    .color-field {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .color-field input[type="color"] {
      width: 52px;
      height: 36px;
      padding: 2px;
      border: 1px solid var(--divider-color, #d0d0d0);
      border-radius: 6px;
      background: var(--card-background-color, #fff);
      cursor: pointer;
    }

    .check {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      user-select: none;
    }

    .check input {
      width: 16px;
      height: 16px;
      accent-color: var(--primary-color, #03a9f4);
    }

    .check.compact {
      font-size: 12px;
      gap: 4px;
    }

    .check-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;
      padding: 4px 0;
    }

    .row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .row.wrap {
      margin-top: 10px;
    }

    .subsection {
      border-top: 1px solid var(--divider-color, #e0e0e0);
      margin-top: 14px;
      padding-top: 12px;
    }

    .subsection h4 {
      margin-bottom: 8px;
    }

    .sub-head {
      margin-bottom: 8px;
    }

    .subcard {
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 10px 12px;
      margin-top: 10px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.02));
    }

    .subcard-head {
      margin-bottom: 8px;
    }

    .banner {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 14px;
      border: 1px solid transparent;
    }

    .banner ul {
      margin: 6px 0 0;
      padding-left: 20px;
    }

    .banner.error {
      background: rgba(198, 40, 40, 0.09);
      border-color: rgba(198, 40, 40, 0.35);
      color: var(--error-color, #c62828);
    }

    .banner.warn {
      background: rgba(239, 108, 0, 0.1);
      border-color: rgba(239, 108, 0, 0.35);
      color: #a34c00;
    }

    .banner.ok {
      background: rgba(46, 125, 50, 0.1);
      border-color: rgba(46, 125, 50, 0.3);
      color: var(--success-color, #2e7d32);
    }

    .runtime-panel {
      border-color: rgba(3, 169, 244, 0.35);
    }

    .runtime-head,
    .runtime-run-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .runtime-head {
      margin-bottom: 12px;
    }

    .runtime-runs {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .runtime-run {
      border: 1px solid var(--divider-color, #e0e0e0);
      border-left: 3px solid var(--primary-color, #03a9f4);
      border-radius: 8px;
      padding: 10px 12px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.02));
      margin-bottom: 10px;
    }

    .runtime-run.paused {
      border-left-color: var(--warning-color, #ef6c00);
    }

    .runtime-run-title {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .progress {
      height: 10px;
      border-radius: 999px;
      background: var(--divider-color, #e0e0e0);
      overflow: hidden;
      margin: 10px 0;
    }

    .progress-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--primary-color, #03a9f4), #0277bd);
      transition: width 250ms linear;
    }

    .progress-fill.paused {
      background: var(--warning-color, #ef6c00);
    }

    .runtime-meta {
      display: flex;
      gap: 6px 14px;
      flex-wrap: wrap;
      font-size: 12px;
      color: var(--secondary-text-color, #616161);
    }

    .runtime-warnings {
      margin-top: 8px;
      font-size: 12px;
    }

    .runtime-warnings summary {
      cursor: pointer;
      color: #a34c00;
    }

    .runtime-warnings ul {
      margin: 4px 0 0;
      padding-left: 18px;
    }

    dialog.run-dialog {
      border: none;
      border-radius: 12px;
      padding: 0;
      width: min(420px, calc(100vw - 32px));
      max-width: none;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
    }

    dialog.run-dialog::backdrop {
      background: rgba(0, 0, 0, 0.45);
    }

    .dialog-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 18px 20px;
    }

    .dialog-body h3 {
      margin: 0 0 4px;
      font-size: 18px;
    }

    .dialog-body p {
      margin: 0;
    }

    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 4px;
    }

    .history-run {
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px 12px;
      margin-top: 10px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.02));
    }

    .history-run > summary {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      list-style: none;
      user-select: none;
    }

    .history-run > summary::-webkit-details-marker {
      display: none;
    }

    .history-run[open] > summary .collapse-caret {
      transform: rotate(90deg);
    }

    .history-summary-main {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
    }

    .history-body {
      margin-top: 10px;
    }

    .gantt-pause {
      position: absolute;
      top: 0;
      bottom: 0;
      background: repeating-linear-gradient(
        45deg,
        rgba(239, 108, 0, 0.26),
        rgba(239, 108, 0, 0.26) 4px,
        rgba(239, 108, 0, 0.09) 4px,
        rgba(239, 108, 0, 0.09) 8px
      );
      pointer-events: auto;
    }

    .gantt-bar.history {
      top: 4px;
      bottom: 4px;
      z-index: 1;
      background: linear-gradient(180deg, #2e7d32, #1b5e20);
    }

    .split {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
      gap: 16px;
      align-items: start;
    }

    .preview-card {
      position: sticky;
      top: 16px;
    }

    .svg-wrap {
      border-radius: 8px;
      overflow: auto;
      background: var(--secondary-background-color, #f5f5f5);
      border: 1px solid var(--divider-color, #e0e0e0);
      padding: 8px;
    }

    .layout-wrap {
      position: relative;
      height: clamp(300px, 50vh, 520px);
      padding: 0;
      overflow: hidden;
      touch-action: none;
    }

    .layout-svg {
      display: block;
      width: 100%;
      height: 100%;
      cursor: default;
      user-select: none;
    }

    .layout-wrap.zoomed .layout-svg {
      cursor: grab;
    }

    .layout-wrap.panning .layout-svg {
      cursor: grabbing;
    }

    .layout-toolbar {
      position: absolute;
      top: 8px;
      right: 8px;
      display: flex;
      align-items: center;
      gap: 2px;
      padding: 3px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
    }

    .layout-toolbar button {
      border-color: transparent;
      background: transparent;
    }

    .layout-toolbar button:hover:not(:disabled) {
      border-color: transparent;
      background: var(--secondary-background-color, #f5f5f5);
    }

    .layout-zoom-label {
      min-width: 38px;
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      text-align: center;
      color: var(--secondary-text-color, #616161);
    }

    .hydraulic-svg {
      display: block;
      width: 100%;
      min-width: 420px;
    }

    .hydraulic-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 14px;
      margin: 8px 0 10px;
      font-size: 12px;
      color: var(--secondary-text-color, #616161);
    }

    .hydraulic-legend-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: 999px;
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--secondary-text-color, #616161);
      font-size: 12px;
      font-weight: 500;
      line-height: 1.4;
    }

    .hydraulic-legend-item:hover:not(:disabled) {
      border-color: var(--primary-color, #03a9f4);
    }

    .hydraulic-legend-item.off {
      opacity: 0.45;
      background: var(--secondary-background-color, #f5f5f5);
    }

    .hydraulic-legend-item.off .hydraulic-legend-icon {
      filter: grayscale(1);
    }

    .hydraulic-legend-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      color: #fff;
    }

    .hydraulic-node-icon {
      color: rgba(255, 255, 255, 0.95);
    }

    .svg-label {
      font-size: 11px;
      fill: #455a64;
      font-family: sans-serif;
    }

    .svg-edge-label {
      font-size: 10.5px;
      fill: #455a64;
      font-family: sans-serif;
      paint-order: stroke;
      stroke: var(--secondary-background-color, #f5f5f5);
      stroke-width: 4px;
      stroke-linejoin: round;
    }

    .svg-node-title {
      font-size: 12px;
      font-weight: 600;
      fill: #fff;
      font-family: sans-serif;
    }

    .svg-node-sub {
      font-size: 10px;
      fill: rgba(255, 255, 255, 0.85);
      font-family: sans-serif;
    }

    .step-leaf {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 8px 10px;
      border-radius: 8px;
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
    }

    .drag-handle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      width: 20px;
      height: 28px;
      border-radius: 4px;
      color: var(--disabled-text-color, #b3b3b3);
      cursor: grab;
      user-select: none;
    }

    .drag-handle:hover {
      color: var(--secondary-text-color, #727272);
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    }

    .drag-handle:active {
      cursor: grabbing;
    }

    .drag-handle svg {
      display: block;
      pointer-events: none;
    }

    .step-leaf.dragging,
    .step-group.dragging,
    .card.dragging,
    .subcard.dragging {
      opacity: 0.55;
    }

    .step-leaf.drop-before,
    .step-group.drop-before,
    .card.drop-before,
    .subcard.drop-before {
      box-shadow: 0 -4px 0 -1px var(--primary-color, #03a9f4);
    }

    .step-leaf.drop-after,
    .step-group.drop-after,
    .card.drop-after,
    .subcard.drop-after {
      box-shadow: 0 4px 0 -1px var(--primary-color, #03a9f4);
    }

    .card.reorderable,
    .subcard.reorderable {
      position: relative;
    }

    .card.reorderable {
      padding-left: 42px;
    }

    .subcard.reorderable {
      padding-left: 36px;
    }

    .card-title > .reorder-handle {
      position: absolute;
      top: 50%;
      left: 8px;
      width: 20px;
      height: 28px;
      margin: 0;
      transform: translateY(-50%);
    }

    .subcard .card-title > .reorder-handle {
      left: 6px;
    }

    .step-leaf.drop-inside,
    .step-group.drop-inside {
      outline: 2px dashed var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }

    .step-leaf-main {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      flex: 1 1 auto;
    }

    .step-leaf-main select {
      width: auto;
      min-width: 180px;
      flex: 1 1 180px;
    }

    .inline-field {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--secondary-text-color, #616161);
      white-space: nowrap;
    }

    .inline-field input {
      width: 90px;
    }

    .step-badge {
      font-weight: 600;
      background: rgba(3, 169, 244, 0.14);
      color: var(--primary-color, #0277bd);
    }

    .step-badge.serial {
      background: rgba(106, 27, 154, 0.12);
      color: #6a1b9a;
    }

    .step-badge.parallel {
      background: rgba(239, 108, 0, 0.14);
      color: #bf5600;
    }

    .step-group {
      display: flex;
      align-items: stretch;
      gap: 10px;
      border: 1px solid var(--divider-color, #d0d0d0);
      border-left: 3px solid #6a1b9a;
      border-radius: 8px;
      padding: 10px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.015));
    }

    .step-group-gutter {
      display: flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 20px;
    }

    .step-group-body {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-width: 0;
    }

    .step-group.parallel {
      border-left-color: #ef6c00;
    }

    .step-group-head {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 8px;
      cursor: pointer;
      user-select: none;
    }

    .step-kind-toggle {
      gap: 8px;
      min-height: 28px;
      padding: 4px 12px;
      border: 1px solid transparent;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
      cursor: pointer;
    }

    .step-kind-toggle:hover {
      filter: brightness(0.94);
    }

    .step-kind-toggle:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }

    .step-kind-toggle svg {
      display: block;
      flex: 0 0 auto;
    }

    .step-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 8px;
    }

    .stat-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }

    .stat {
      display: flex;
      flex-direction: column;
      gap: 4px;
      background: var(--ha-card-background, var(--card-background-color, #fff));
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 10px;
      padding: 10px 14px;
    }

    .stat strong {
      font-size: 18px;
      font-weight: 600;
    }

    .gantt {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .gantt-row {
      display: grid;
      grid-template-columns: 130px minmax(0, 1fr);
      gap: 10px;
      align-items: center;
    }

    .gantt-label {
      font-size: 13px;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .gantt-track {
      position: relative;
      height: 28px;
      background: var(--secondary-background-color, #f0f0f0);
      border-radius: 6px;
      overflow: hidden;
    }

    .gantt-track.axis {
      height: 20px;
      background: transparent;
      overflow: visible;
    }

    .gantt-axis-row {
      margin-bottom: 2px;
    }

    .tick {
      position: absolute;
      top: 0;
      transform: translateX(-50%);
      font-size: 10px;
      color: var(--secondary-text-color, #757575);
      white-space: nowrap;
    }

    .gantt-row:first-child .tick:first-child {
      transform: translateX(0);
    }

    .gantt-row:first-child .tick:last-child {
      transform: translateX(-100%);
    }

    .gantt-bar {
      position: absolute;
      top: 3px;
      bottom: 3px;
      border-radius: 5px;
      background: linear-gradient(180deg, var(--primary-color, #03a9f4), #0277bd);
      color: #fff;
      font-size: 11px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      white-space: nowrap;
      padding: 0 4px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
    }

    .table-wrap {
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th,
    td {
      text-align: left;
      padding: 8px 10px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      white-space: nowrap;
    }

    th {
      font-size: 12px;
      font-weight: 600;
      color: var(--secondary-text-color, #616161);
    }

    tr:last-child td {
      border-bottom: none;
    }

    @media (max-width: 920px) {
      .page {
        padding: 12px 12px 64px;
      }

      .split {
        grid-template-columns: minmax(0, 1fr);
      }

      .preview-card {
        position: static;
      }

      .gantt-row {
        grid-template-columns: 86px minmax(0, 1fr);
      }
    }

    @media (max-width: 560px) {
      .field-row {
        grid-template-columns: minmax(0, 1fr);
      }

      .field.wide {
        grid-column: 1 / -1;
      }
    }
  `;
}

if (!customElements.get("irrigate-configurator")) {
  customElements.define("irrigate-configurator", IrrigateConfigurator);
}

declare global {
  interface HTMLElementTagNameMap {
    "irrigate-configurator": IrrigateConfigurator;
  }
}
