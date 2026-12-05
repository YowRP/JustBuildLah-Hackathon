export type RequirementTag =
  | "indoor_ac"
  | "sheltered_access"
  | "vegetarian_options"
  | "halal_friendly";

export type PreferenceTag =
  | "quiet_talk"
  | "less_walking"
  | "near_interchange"
  | "river_or_atrium_vibe";

export type RecomputeModifier = "default" | "less_walking" | "later_time";
export type ScenarioId = "normal_evening" | "rain_mrt_disruption";

export interface ParticipantPrivateInput {
  id: string;
  name: string;
  role: string;
  startingArea: string;
  maxBudgetCents: number;
  availabilityStart: string;
  availabilityEnd: string;
  requirements: RequirementTag[];
  preferences: PreferenceTag[];
  shareLiveEta: boolean;
  liveStatus: string;
  corridorColor?: string;
}

export interface SharedParticipantView {
  id: string;
  name: string;
  role: string;
  availabilityWindow: string;
  requirements: RequirementTag[];
  preferences: PreferenceTag[];
  shareLiveEta: boolean;
  privacyRedacted: string;
}

export interface JointRecommendation {
  optionId: string;
  venueId: string;
  venueName: string;
  mrtStation: string;
  neighborhood: string;
  indoorSummary: string;
  meetingTime: string;
  onTimeParticipantNames: string[];
  onTimeCount: number;
  totalParticipants: number;
  longestJourneyMinutes: number;
  walkingMinutes: number;
  unshelteredMeters: number;
  meetsAllRequirements: boolean;
  withinEveryonesBudget: boolean;
  matchedRequirements: RequirementTag[];
  matchedPreferencesCount: number;
  budgetFitLabel: string;
  priceTierLabel: string;
  tradeOff: string;
  score: number;
}

export interface PlanResponse {
  occasion: string;
  effectiveWindow: string;
  modifier: RecomputeModifier;
  privacySummary: {
    budgetsHidden: boolean;
    startingLocationsHidden: boolean;
    groupBudgetStatus: string;
    hardRequirementsEnforced: RequirementTag[];
  };
  sharedParticipants: SharedParticipantView[];
  recommended: JointRecommendation;
  alternatives: JointRecommendation[];
  explanation: string;
}

export interface ParticipantLiveCard {
  participantId: string;
  name: string;
  role: string;
  shareLiveEta: boolean;
  statusBadge: "On time" | "Rerouted · On time" | "Late risk" | "ETA private";
  liveStatus: string;
  eta: string | null;
  etaPrivacyNote: string;
  journeyMinutes: number | null;
  bufferMinutes: number | null;
  lineSummary: string;
  weatherNote: string;
  isDisrupted: boolean;
  usingBackupRoute: boolean;
  disruptedReason: string | null;
  backupRouteSummary: string | null;
  backupEta: string | null;
  backupSavesMinutes: number;
}

export interface ConfirmedMeetupView {
  scenarioId: ScenarioId;
  scenarioLabel: string;
  venueId: string;
  venueName: string;
  mrtStation: string;
  indoorSummary: string;
  meetingTime: string;
  weatherBanner: string;
  disruptionAlert: {
    active: boolean;
    affectedLine: string;
    segment: string;
    delayMinutes: number;
    impactSummary: string;
  };
  keepMeetupVerdict: {
    canKeepMeetup: boolean;
    headline: string;
    detail: string;
    recommendedAction: "keep_as_planned" | "use_backup_route" | "push_15_min";
  };
  venuePin: { x: number; y: number; label: string };
  mapCorridors: {
    participantId: string;
    name: string;
    color: string;
    pathPoints: [number, number][];
    primaryPathPoints: [number, number][];
    backupPathPoints: [number, number][] | null;
    disrupted: boolean;
    usingBackup: boolean;
  }[];
  participantCards: ParticipantLiveCard[];
  explanation: string;
}

export const REQUIREMENT_LABELS: Record<RequirementTag, string> = {
  indoor_ac: "Indoor A/C (Must-have)",
  sheltered_access: "Step-free / Sheltered MRT link",
  vegetarian_options: "Vegetarian dishes",
  halal_friendly: "Halal-friendly kitchen",
};

export const PREFERENCE_LABELS: Record<PreferenceTag, string> = {
  quiet_talk: "Quiet enough to chat",
  less_walking: "Minimal walking",
  near_interchange: "Major MRT interchange",
  river_or_atrium_vibe: "Spacious atrium vibe",
};

export const INITIAL_PARTICIPANTS: ParticipantPrivateInput[] = [
  {
    id: "col-aiden",
    name: "Aiden",
    role: "Product Lead",
    startingArea: "one-north (Biopolis)",
    maxBudgetCents: 2800,
    availabilityStart: "18:15",
    availabilityEnd: "20:30",
    requirements: ["indoor_ac", "sheltered_access"],
    preferences: ["quiet_talk"],
    shareLiveEta: true,
    liveStatus: "On Circle Line platform",
    corridorColor: "#2563eb",
  },
  {
    id: "col-priya",
    name: "Priya",
    role: "UX Designer",
    startingArea: "Telok Ayer (CBD)",
    maxBudgetCents: 2200,
    availabilityStart: "18:25",
    availabilityEnd: "20:30",
    requirements: ["indoor_ac", "vegetarian_options"],
    preferences: ["less_walking", "quiet_talk"],
    shareLiveEta: true,
    liveStatus: "Wrapping up design critique",
    corridorColor: "#0d9488",
  },
  {
    id: "col-weiming",
    name: "Wei Ming",
    role: "Backend Engineer",
    startingArea: "Serangoon Central",
    maxBudgetCents: 2500,
    availabilityStart: "18:20",
    availabilityEnd: "20:15",
    requirements: ["indoor_ac"],
    preferences: ["near_interchange", "river_or_atrium_vibe"],
    shareLiveEta: false,
    liveStatus: "Heading to MRT",
    corridorColor: "#7c3aed",
  },
];
