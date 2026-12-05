

export const DEMO_OCCASION = {
  title: "After-Work Team Catch-Up",
  date: "2026-12-05",
  windowStart: "18:30",
  windowEnd: "19:00",
  windowMinutes: 30,
};

export const DEMO_PARTICIPANTS = [
  {
    id: "col-aiden",
    name: "Aiden",
    role: "Product Lead",
    startingArea: "one-north (Biopolis)",
    maxBudgetCents: 2800,
    availabilityStart: "18:15",
    availabilityEnd: "20:30",
    requirements: ["indoor_ac", "sheltered_access"],
    preferences: ["quiet_talk", "halal_friendly"],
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
    shareLiveEta: false, // Demonstrates opt-in ETA privacy by default
    liveStatus: "Heading to MRT",
    corridorColor: "#7c3aed",
  },
];

export const DEMO_VENUES = [
  {
    id: "venue-clarke-quay",
    name: "Clarke Quay Central Glasshouse Bistro",
    mrtStation: "Clarke Quay MRT (NE5)",
    neighborhood: "River Valley / Central",
    indoorSummary: "Indoor air-conditioned atrium above NE5 with sheltered linkbridge",
    estimatedSpendCents: 2000,
    walkingMinutes: 6,
    unshelteredMeters: 40,
    capabilities: ["indoor_ac", "sheltered_access", "vegetarian_options", "halal_friendly"],
    vibeTags: ["quiet_talk", "river_or_atrium_vibe"],
    pin: { x: 245, y: 178 },
    journeys: {
      "col-aiden": {
        normalMinutes: 21,
        lineSummary: "CC Line -> Buona Vista -> EW/NE transfer to Clarke Quay",
        disruptedDelayMinutes: 18,
        disruptedReason: "Circle Line signal fault (Botanic Gardens <-> HarbourFront)",
        backupMinutes: 26,
        backupSummary: "Sheltered B1 walk to Buona Vista (EW21) -> Outram Park (EW16/NE3) -> Clarke Quay (NE5)",
        weatherNote: "Heavy showers in West/Central: use Biopolis B1 underpass; take Clarke Quay Exit E covered mall lift.",
        pathPoints: [[82, 165], [138, 172], [192, 198], [245, 178]],
        backupPathPoints: [[82, 165], [122, 196], [192, 212], [245, 178]],
      },
      "col-priya": {
        normalMinutes: 9,
        lineSummary: "DT Line -> Chinatown (DT19/NE4) -> 1 stop to Clarke Quay",
        disruptedDelayMinutes: 0,
        disruptedReason: null,
        backupMinutes: 9,
        backupSummary: null,
        weatherNote: "Thundery showers in CBD: enter Downtown Line via Exit A underground linkway (0m rain exposure).",
        pathPoints: [[268, 232], [236, 210], [245, 178]],
      },
      "col-weiming": {
        normalMinutes: 14,
        lineSummary: "Direct North-East Line -> Clarke Quay (NE5)",
        disruptedDelayMinutes: 0,
        disruptedReason: null,
        backupMinutes: 14,
        backupSummary: null,
        weatherNote: "Light rain in North-East: NEX B2 direct concourse into NE Line keeps transfer 100% dry.",
        pathPoints: [[332, 82], [292, 128], [245, 178]],
      },
    },
  },
  {
    id: "venue-plaza-sing",
    name: "Plaza Singapura Kopi & Kitchen Commons",
    mrtStation: "Dhoby Ghaut MRT (NS24 / NE6 / CC1)",
    neighborhood: "Orchard / Bras Basah",
    indoorSummary: "Direct B2 underground MRT concourse entry — zero outdoor walk",
    estimatedSpendCents: 1800,
    walkingMinutes: 2,
    unshelteredMeters: 0,
    capabilities: ["indoor_ac", "sheltered_access", "vegetarian_options", "halal_friendly"],
    vibeTags: ["quiet_talk", "less_walking", "near_interchange"],
    pin: { x: 252, y: 142 },
    journeys: {
      "col-aiden": {
        normalMinutes: 24,
        lineSummary: "CC Line / EW+NS transfer -> Dhoby Ghaut B2 Direct Link",
        disruptedDelayMinutes: 18,
        disruptedReason: "Circle Line signal fault (Botanic Gardens <-> HarbourFront)",
        backupMinutes: 27,
        backupSummary: "Buona Vista (EW21) -> Outram Park (NE3) -> Dhoby Ghaut (NE6) B2 underground exit",
        weatherNote: "Heavy showers: Biopolis underpass + Dhoby Ghaut B2 mall entry means 0m umbrella walk.",
        pathPoints: [[82, 165], [148, 152], [204, 146], [252, 142]],
        backupPathPoints: [[82, 165], [122, 196], [198, 192], [252, 142]],
      },
      "col-priya": {
        normalMinutes: 12,
        lineSummary: "DT Line -> Chinatown -> NE Line to Dhoby Ghaut (NE6)",
        disruptedDelayMinutes: 0,
        disruptedReason: null,
        backupMinutes: 12,
        backupSummary: null,
        weatherNote: "CBD downpour: fully underground Chinatown interchange + B2 mall entrance (0m exposed).",
        pathPoints: [[268, 232], [242, 195], [252, 142]],
      },
      "col-weiming": {
        normalMinutes: 13,
        lineSummary: "Direct North-East Line -> Dhoby Ghaut (NE6)",
        disruptedDelayMinutes: 0,
        disruptedReason: null,
        backupMinutes: 13,
        backupSummary: null,
        weatherNote: "Fully sheltered from NEX B2 straight into Plaza Singapura B2.",
        pathPoints: [[332, 82], [295, 114], [252, 142]],
      },
    },
  },
];

const AREA_JOURNEY_PROFILES = {
  west: "col-aiden",
  central: "col-priya",
  northeast: "col-weiming",
};

function inferCorridorKey(participant) {
  const area = String(participant.startingArea || "").toLowerCase();
  if (area === "one-north" || area === "one-north (biopolis)") return AREA_JOURNEY_PROFILES.west;
  if (area === "telok ayer" || area === "telok ayer (cbd)") return AREA_JOURNEY_PROFILES.central;
  if (area === "serangoon" || area === "serangoon central") return AREA_JOURNEY_PROFILES.northeast;
  if (area.includes("jurong") || area.includes("buona") || area.includes("north") || area.includes("clementi")) {
    return AREA_JOURNEY_PROFILES.west;
  }
  if (area.includes("serangoon") || area.includes("paya") || area.includes("bishan") || area.includes("tampines")) {
    return AREA_JOURNEY_PROFILES.northeast;
  }
  return AREA_JOURNEY_PROFILES.central;
}

export function parseTimeMinutes(hhmm) {
  const [h, m] = String(hhmm || "18:30").split(":").map((n) => Number.parseInt(n, 10));
  return (Number.isFinite(h) ? h : 18) * 60 + (Number.isFinite(m) ? m : 30);
}

export function formatMinutesToHHMM(totalMins) {
  const clamped = ((totalMins % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function getJourneyForParticipant(venue, participant) {
  const key = inferCorridorKey(participant);
  return venue.journeys[key] || venue.journeys["col-priya"];
}

export function computeMeetupPlan({
  occasion = DEMO_OCCASION.title,
  windowStart = DEMO_OCCASION.windowStart,
  windowEnd = DEMO_OCCASION.windowEnd,
  modifier = "default",
  place = "Any venue",
  participants = DEMO_PARTICIPANTS,
} = {}) {
  const baseStartMin = parseTimeMinutes(windowStart);
  const baseEndMin = parseTimeMinutes(windowEnd);
  const shiftMins = modifier === "later_time" ? 15 : 0;
  const effectiveStart = baseStartMin + shiftMins;
  const effectiveEnd = Math.max(effectiveStart, baseEndMin + shiftMins);

  const candidateSlots = [];
  for (let t = effectiveStart; t <= effectiveEnd; t += 15) {
    candidateSlots.push(t);
  }
  if (candidateSlots.length === 0) {
    candidateSlots.push(effectiveStart);
  }

  const allRequirements = [
    ...new Set(participants.flatMap((p) => (Array.isArray(p.requirements) ? p.requirements : []))),
  ];
  const minGroupBudgetCents = participants.reduce(
    (min, p) => Math.min(min, Number.isFinite(p.maxBudgetCents) ? p.maxBudgetCents : 2500),
    Infinity
  );

  const candidates = [];

  for (const venue of DEMO_VENUES) {
    if (place === "Riverside" && !venue.vibeTags.includes("river_or_atrium_vibe")) continue;
    const meetsAllRequirements = allRequirements.every((req) => venue.capabilities.includes(req));
    const withinEveryonesBudget = venue.estimatedSpendCents <= minGroupBudgetCents;

    let matchedPreferencesCount = 0;
    for (const p of participants) {
      for (const pref of p.preferences || []) {
        if (venue.vibeTags.includes(pref) || venue.capabilities.includes(pref)) {
          matchedPreferencesCount += 1;
        }
      }
    }

    for (const slotMin of candidateSlots) {
      const onTimeNames = [];
      let longestJourneyMinutes = 0;
      let totalBufferMinutes = 0;

      for (const p of participants) {
        const journey = getJourneyForParticipant(venue, p);
        const leaveMin = parseTimeMinutes(p.availabilityStart);
        const endMin = parseTimeMinutes(p.availabilityEnd);
        const earliestArrival = leaveMin + journey.normalMinutes;
        longestJourneyMinutes = Math.max(longestJourneyMinutes, journey.normalMinutes);

        if (earliestArrival <= slotMin && slotMin + 60 <= endMin) {
          onTimeNames.push(p.name);
          totalBufferMinutes += Math.min(20, slotMin - earliestArrival);
        }
      }

      const walkPenalty =
        modifier === "less_walking" ? venue.walkingMinutes * 6 + venue.unshelteredMeters * 0.25 : venue.walkingMinutes * 0.5;
      const laterBonus =
        modifier === "later_time" ? (slotMin - effectiveStart) * 0.8 : -(slotMin - effectiveStart) * 1.2;

      const score =
        (meetsAllRequirements ? 200 : -200) +
        (withinEveryonesBudget ? 80 : -120) +
        onTimeNames.length * 60 -
        longestJourneyMinutes * 3.0 -
        walkPenalty +
        matchedPreferencesCount * 4 +
        totalBufferMinutes * 0.35 +
        laterBonus;

      let tradeOff = "";
      if (venue.id === "venue-clarke-quay") {
        tradeOff =
          slotMin >= 19 * 60
            ? `Extra arrival cushion (+15m later start), 6 min covered bridge walk (${longestJourneyMinutes}m max transit).`
            : `Fastest longest journey (${longestJourneyMinutes} min max), but has a 6 min station linkbridge walk.`;
      } else {
        tradeOff =
          slotMin >= 19 * 60
            ? `Zero outdoor walk (2 min B2 link) + 21–27 min arrival buffer; meets 15 min later.`
            : `Shortest walk (2 min B2 underground, 0m rain exposure), +3 min longer transit for West/CBD.`;
      }

      candidates.push({
        optionId: `${venue.id}@${formatMinutesToHHMM(slotMin)}`,
        venueId: venue.id,
        venueName: venue.name,
        mrtStation: venue.mrtStation,
        neighborhood: venue.neighborhood,
        indoorSummary: venue.indoorSummary,
        meetingTime: formatMinutesToHHMM(slotMin),
        onTimeParticipantNames: onTimeNames,
        onTimeCount: onTimeNames.length,
        totalParticipants: participants.length,
        longestJourneyMinutes,
        walkingMinutes: venue.walkingMinutes,
        unshelteredMeters: venue.unshelteredMeters,
        meetsAllRequirements,
        withinEveryonesBudget,
        matchedRequirements: allRequirements.filter((r) => venue.capabilities.includes(r)),
        matchedPreferencesCount,
        budgetFitLabel: withinEveryonesBudget
          ? "Within everyone's private budget"
          : "Exceeds at least one member's private cap",
        priceTierLabel: `$${Math.round(venue.estimatedSpendCents / 100)} avg / pax (indoor)`,
        tradeOff,
        score: Math.round(score * 10) / 10,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const recommended = candidates[0];
  const alternatives = [];
  const usedOptionIds = new Set([recommended.optionId]);

  const diffVenueAlt = candidates.find(
    (c) => c.venueId !== recommended.venueId && c.onTimeCount === recommended.onTimeCount
  ) || candidates.find((c) => c.venueId !== recommended.venueId);

  if (diffVenueAlt) {
    alternatives.push(diffVenueAlt);
    usedOptionIds.add(diffVenueAlt.optionId);
  }

  for (const c of candidates) {
    if (alternatives.length >= 2) break;
    if (!usedOptionIds.has(c.optionId) && c.onTimeCount > 0) {
      alternatives.push(c);
      usedOptionIds.add(c.optionId);
    }
  }

  const sharedParticipants = participants.map((p) => ({
    id: p.id,
    name: p.name,
    role: p.role,
    availabilityWindow: `${p.availabilityStart}–${p.availabilityEnd}`,
    requirements: p.requirements,
    preferences: p.preferences,
    shareLiveEta: Boolean(p.shareLiveEta),
    privacyRedacted: "Starting location & personal budget hidden in shared view",
  }));

  const deterministicExplanation = buildPlanExplanation({
    occasion,
    modifier,
    recommended,
    alternatives,
  });

  return {
    occasion,
    effectiveWindow: `${formatMinutesToHHMM(effectiveStart)}–${formatMinutesToHHMM(effectiveEnd)}`,
    modifier,
    privacySummary: {
      budgetsHidden: true,
      startingLocationsHidden: true,
      groupBudgetStatus: recommended.budgetFitLabel,
      hardRequirementsEnforced: allRequirements,
    },
    sharedParticipants,
    recommended,
    alternatives,
    explanation: deterministicExplanation,
  };
}

function buildPlanExplanation({ occasion, modifier, recommended, alternatives }) {
  const modLabel =
    modifier === "less_walking"
      ? "prioritizing minimal walking"
      : modifier === "later_time"
        ? "shifting to a later window"
        : "balancing arrival time and transit";
  const altText =
    alternatives.length > 0
      ? ` Top alternative: ${alternatives[0].venueName} at ${alternatives[0].meetingTime} (${alternatives[0].walkingMinutes} min walk, ${alternatives[0].longestJourneyMinutes} min longest trip).`
      : "";
  return `For "${occasion}" (${modLabel}), ${recommended.venueName} at ${recommended.meetingTime} gets ${recommended.onTimeCount}/${recommended.totalParticipants} colleagues there on time with a ${recommended.longestJourneyMinutes}-min longest journey and ${recommended.walkingMinutes}-min sheltered walk, while respecting all hard requirements and private budgets.${altText}`;
}

export function computeConfirmedMeetup({
  venueId = "venue-clarke-quay",
  meetingTime = "18:45",
  scenarioId = "normal_evening",
  useBackupRoute = false,
  participants = DEMO_PARTICIPANTS,
} = {}) {
  const venue = DEMO_VENUES.find((v) => v.id === venueId) || DEMO_VENUES[0];
  const meetMin = parseTimeMinutes(meetingTime);
  const disruptionActive = scenarioId === "rain_mrt_disruption";

  let lateCount = 0;
  const participantCards = [];
  const mapCorridors = [];

  for (const p of participants) {
    const journey = getJourneyForParticipant(venue, p);
    const leaveMin = parseTimeMinutes(p.availabilityStart);
    const isDisrupted = disruptionActive && journey.disruptedDelayMinutes > 0;
    const activeBackup = isDisrupted && useBackupRoute && Boolean(journey.backupSummary);

    const durationMinutes = !isDisrupted
      ? journey.normalMinutes
      : activeBackup
        ? journey.backupMinutes
        : journey.normalMinutes + journey.disruptedDelayMinutes;

    const arrivalMin = leaveMin + durationMinutes;
    const isOnTime = arrivalMin <= meetMin;
    if (!isOnTime) lateCount += 1;

    let statusBadge = "On time";
    if (!p.shareLiveEta) {
      statusBadge = isOnTime ? "ETA private" : "Late risk";
    } else if (activeBackup && isOnTime) {
      statusBadge = "Rerouted · On time";
    } else if (!isOnTime) {
      statusBadge = "Late risk";
    }

    participantCards.push({
      participantId: p.id,
      name: p.name,
      role: p.role,
      shareLiveEta: Boolean(p.shareLiveEta),
      statusBadge,
      liveStatus: p.liveStatus || "En route",
      eta: p.shareLiveEta ? formatMinutesToHHMM(arrivalMin) : null,
      etaPrivacyNote: p.shareLiveEta
        ? "Opted in to live ETA"
        : `Opted out — exact ETA hidden (${isOnTime ? "on track for meetup" : "may run late"})`,
      journeyMinutes: p.shareLiveEta ? durationMinutes : null,
      bufferMinutes: p.shareLiveEta ? meetMin - arrivalMin : null,
      lineSummary: activeBackup ? journey.backupSummary : journey.lineSummary,
      weatherNote: journey.weatherNote,
      isDisrupted,
      usingBackupRoute: activeBackup,
      disruptedReason: isDisrupted ? journey.disruptedReason : null,
      backupRouteSummary: journey.backupSummary,
      backupEta: journey.backupSummary ? formatMinutesToHHMM(leaveMin + journey.backupMinutes) : null,
      backupSavesMinutes: isDisrupted
        ? journey.normalMinutes + journey.disruptedDelayMinutes - journey.backupMinutes
        : 0,
    });

    mapCorridors.push({
      participantId: p.id,
      name: p.name,
      color: p.corridorColor || "#2563eb",
      pathPoints: activeBackup && journey.backupPathPoints ? journey.backupPathPoints : journey.pathPoints,
      primaryPathPoints: journey.pathPoints,
      backupPathPoints: journey.backupPathPoints || null,
      disrupted: isDisrupted,
      usingBackup: activeBackup,
    });
  }

  let keepMeetupVerdict;
  if (!disruptionActive) {
    keepMeetupVerdict = {
      canKeepMeetup: lateCount === 0,
      headline:
        lateCount === 0
          ? `All ${participants.length} colleagues on track for ${meetingTime}`
          : `${lateCount} colleague(s) arrive after ${meetingTime}`,
      detail: `Clear transit operations to ${venue.mrtStation}. Sheltered access ready.`,
      recommendedAction: lateCount === 0 ? "keep_as_planned" : "push_15_min",
    };
  } else if (useBackupRoute && lateCount === 0) {
    keepMeetupVerdict = {
      canKeepMeetup: true,
      headline: `Keep Meetup at ${meetingTime} — Backup Route Works`,
      detail: `Switching Aiden to East-West + North-East Line via Buona Vista bypasses the +18 min Circle Line delay and keeps everyone arriving before ${meetingTime} under shelter.`,
      recommendedAction: "keep_as_planned",
    };
  } else if (!useBackupRoute && lateCount > 0) {
    keepMeetupVerdict = {
      canKeepMeetup: true,
      headline: `Circle Line Delay (+18m) — Backup Route Keeps ${meetingTime} Viable`,
      detail: `Staying on Circle Line pushes arrival past ${meetingTime}, but switching to the sheltered EW21 -> NE3 backup saves 13–15 min so the group CAN keep the ${meetingTime} meetup (or push to ${formatMinutesToHHMM(meetMin + 15)}).`,
      recommendedAction: "use_backup_route",
    };
  } else {
    keepMeetupVerdict = {
      canKeepMeetup: lateCount === 0,
      headline:
        lateCount === 0
          ? `Meetup at ${meetingTime} remains on time despite disruption`
          : `Recommend shifting meetup 15 min to ${formatMinutesToHHMM(meetMin + 15)}`,
      detail: `Even with the backup route, ${lateCount} colleague(s) need a few extra minutes.`,
      recommendedAction: lateCount === 0 ? "keep_as_planned" : "push_15_min",
    };
  }

  return {
    scenarioId,
    scenarioLabel: disruptionActive
      ? "Heavy Thundery Showers + Circle Line Signal Fault"
      : "Normal Evening Transit · Light Passing Clouds",
    venueId: venue.id,
    venueName: venue.name,
    mrtStation: venue.mrtStation,
    indoorSummary: venue.indoorSummary,
    meetingTime,
    weatherBanner: disruptionActive
      ? "NEA Heavy Thundery Showers (West & Central, 18:15–19:15): Sheltered MRT underpasses prioritized."
      : "Warm evening (29°C), dry walkways around central interchanges.",
    disruptionAlert: {
      active: disruptionActive,
      affectedLine: "Circle Line (CCL)",
      segment: "Botanic Gardens (CC19) <-> HarbourFront (CC29)",
      delayMinutes: disruptionActive ? 18 : 0,
      impactSummary: disruptionActive
        ? "Aiden's Circle Line leg has +18 min train spacing; East-West + North-East Line transfer via Buona Vista is clear."
        : "All MRT lines operating normally.",
    },
    keepMeetupVerdict,
    venuePin: { ...venue.pin, label: venue.name },
    mapCorridors,
    participantCards,
    explanation: `${keepMeetupVerdict.headline}. ${keepMeetupVerdict.detail}`,
  };
}
