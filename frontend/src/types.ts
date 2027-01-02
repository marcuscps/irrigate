export type Point = [number, number];

export type EmitterType = "sector" | "rect" | "drip";

export interface Emitter {
  type: EmitterType;
  flow_lpm: number;
  area_id?: string;
  position?: Point;
  radius?: number;
  sweep_deg?: number;
  azimuth_deg?: number;
  width?: number;
  length?: number;
  rotation_deg?: number;
}

export interface Zone {
  id: string;
  name?: string;
  entity_id: string;
  flow_entity_id?: string;
  controller_id?: string;
  supply_node?: string;
  allow_manual?: boolean;
  max_runtime_s?: number;
  flow_lpm?: number;
  emitters?: Emitter[];
}

export interface RectShape {
  type: "rect";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation_deg?: number;
}

export interface CircleShape {
  type: "circle";
  x: number;
  y: number;
  radius: number;
  sweep_deg?: number;
  azimuth_deg?: number;
}

export interface PolygonShape {
  type: "polygon";
  points: Point[];
}

export type AreaShape = RectShape | CircleShape | PolygonShape;

export interface SubArea {
  name?: string | null;
  color?: string | null;
  shape: AreaShape;
}

export interface Area {
  id: string;
  name?: string;
  color?: string | null;
  shape: AreaShape;
  subareas?: SubArea[];
  cutouts?: AreaShape[];
  target_mm_per_day?: number;
}

export interface Controller {
  id: string;
  name?: string;
  master_valve?: string;
  supply_node?: string;
  max_parallel_zones?: number;
  preamble_s?: number;
  postamble_s?: number;
  inter_zone_delay_s?: number;
}

export interface ZoneStep {
  kind: "zone";
  zone_id: string;
  duration_s: number;
}

export interface GroupStep {
  kind: "serial" | "parallel";
  steps: Step[];
}

export type Step = ZoneStep | GroupStep;

export interface Sequence {
  id: string;
  name?: string;
  root: Step;
}

export type ScheduleWhen =
  | { type: "time"; time: string }
  | { type: "sun"; event: "sunrise" | "sunset"; offset_s?: number };

export type RuntimePolicy =
  | { type: "fixed" }
  | { type: "scale"; factor?: number }
  | { type: "duration"; duration_s?: number }
  | { type: "et" };

export interface Schedule {
  id: string;
  name?: string;
  enabled?: boolean;
  sequence_id: string;
  when?: ScheduleWhen;
  months?: number[] | null;
  weekdays?: number[] | null;
  anchor?: "start" | "finish";
  runtime?: RuntimePolicy;
}

export type HydraulicKind = "source" | "rainwater" | "reservoir" | "pump" | "manifold";

export interface HydraulicNode {
  id: string;
  name?: string;
  kind: HydraulicKind;
  entity_id?: string;
  max_flow_lpm?: number;
  pressure_bar?: number;
  max_pressure_bar?: number;
  volume_l?: number;
}

export interface HydraulicEdge {
  from: string;
  to: string;
  max_flow_lpm?: number;
  length_m?: number;
  diameter_mm?: number;
}

export interface Hydraulics {
  nodes: HydraulicNode[];
  edges: HydraulicEdge[];
}

export interface WeatherConfig {
  enabled: boolean;
  weather_entity?: string | null;
  reference_et_entity?: string | null;
  min_temperature_entity?: string | null;
  max_temperature_entity?: string | null;
  rainfall_entity?: string | null;
  rainfall_effectiveness: number;
}

export interface Config {
  version: number;
  zones: Zone[];
  areas: Area[];
  controllers: Controller[];
  sequences: Sequence[];
  schedules: Schedule[];
  hydraulics: Hydraulics;
  weather: WeatherConfig;
}

export interface GetConfigResponse {
  entry_id: string;
  title: string;
  config: Config;
  warnings: string[];
}

export interface SaveConfigResponse {
  config: Config;
  warnings: string[];
}

export interface PlanLeaf {
  zone_id: string;
  zone_name: string;
  start_s: number;
  end_s: number;
  duration_s: number;
}

export interface ZoneMetric {
  flow_lpm: number | null;
  area_ids: string[];
  area_m2: number | null;
  precip_mm_h: number | null;
}

export interface TimelinePlan {
  sequence_id: string;
  sequence_name: string;
  scale: number;
  total_duration_s: number;
  leaves: PlanLeaf[];
  zone_totals: Record<string, number>;
  zone_metrics: Record<string, ZoneMetric>;
  analysis: {
    errors: string[];
    warnings: string[];
  };
  config_warnings: string[];
}

export type RunState = "running" | "paused";

export interface SequenceSensorState {
  state: "idle" | RunState;
  entity_id: string | null;
  attributes: {
    run_id: string | null;
    last_run_id: string | null;
    last_run_status: string | null;
    [key: string]: unknown;
  };
}

export interface ActiveRunStatus {
  run_id: string;
  kind: "sequence" | "zone";
  state: RunState;
  sequence_id: string | null;
  sequence_name: string | null;
  zone_id: string | null;
  zone_name: string | null;
  started_at: string;
  elapsed_s: number;
  remaining_s: number;
  total_s: number;
  planned_duration_s: number;
  progress_pct: number;
  active_zones: string[];
  active_zone_names: string[];
  open_zones: string[];
  flow_lpm: number | null;
  measured_flow_lpm: number | null;
  volume_l: number | null;
  scale: number | null;
  mode: string | null;
  warnings: string[];
  error: string | null;
  paused_at: string | null;
}

export type ScheduleSensorState =
  | "idle"
  | "scheduled"
  | "running"
  | "paused"
  | "disabled";

export interface RuntimeScheduleStatus {
  state: ScheduleSensorState;
  schedule_id: string;
  name: string | null;
  enabled: boolean;
  sequence_id: string | null;
  next_run: string | null;
  next_error: string | null;
  last_scheduled_for: string | null;
  last_triggered_at: string | null;
  last_result: "started" | "failed" | null;
  last_error: string | null;
  last_run_id: string | null;
  last_run_status: string | null;
}

export interface WeatherZoneStatus {
  zone_id: string;
  zone_name: string;
  flow_lpm: number | null;
  area_ids: string[];
  area_m2: number | null;
  precip_mm_h: number | null;
  required_mm: number | null;
  duration_s: number | null;
  error: string | null;
  warning: string | null;
}

export interface WeatherStatus {
  available: boolean;
  enabled: boolean;
  error: string | null;
  method: string | null;
  computed_at: string;
  et0_mm: number | null;
  rainfall_mm: number | null;
  rainfall_source: "sensor" | "forecast" | "none";
  rainfall_effectiveness: number;
  effective_rain_mm: number | null;
  inputs: {
    weather_entity: string | null;
    reference_et_entity: string | null;
    min_temperature_entity: string | null;
    max_temperature_entity: string | null;
    rainfall_entity: string | null;
    temperature_min_c: number | null;
    temperature_max_c: number | null;
    temperature_mean_c: number | null;
    latitude_deg: number | null;
    day_of_year: number;
    extraterrestrial_radiation_mj: number | null;
  };
  warnings: string[];
  zones: Record<string, WeatherZoneStatus>;
}

export interface RuntimeStatus {
  active_runs: ActiveRunStatus[];
  sequences: Record<string, SequenceSensorState>;
  schedules: Record<string, RuntimeScheduleStatus>;
  weather: WeatherStatus;
  server_time: string;
}

export interface RunPause {
  start_s: number;
  end_s: number | null;
}

export interface RunZoneInterval {
  zone_id: string;
  zone_name: string;
  start_s: number;
  end_s: number;
}

export interface RuntimeRunRecord {
  run_id: string;
  kind: "sequence" | "zone";
  sequence_id: string | null;
  sequence_name: string | null;
  zone_id: string | null;
  zone_name: string | null;
  status: string;
  error: string | null;
  started_at: string;
  ended_at: string;
  planned_duration_s: number;
  total_s: number;
  active_duration_s: number;
  wall_duration_s: number;
  scale: number | null;
  mode: string | null;
  leaves: PlanLeaf[];
  zone_intervals: RunZoneInterval[];
  pauses: RunPause[];
  volume_l: number | null;
  flow_lpm: number | null;
  warnings: string[];
}

export interface RuntimeHistoryResponse {
  runs: RuntimeRunRecord[];
}

export interface RuntimeStartResponse {
  run: ActiveRunStatus;
  warnings: string[];
}

export interface RuntimeControlResponse {
  runs: (ActiveRunStatus | RuntimeRunRecord)[];
}
