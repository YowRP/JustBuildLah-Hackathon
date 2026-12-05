import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { MeetupHeader, SharedMeetup } from "./SharedMeetup";
import { openTravel } from "./TravelOverview";
import { TravelPanel } from "./TravelPanel";
import { INITIAL_PARTICIPANTS } from "./contract";
import type { ConfirmedMeetupView, ParticipantPrivateInput, PlanResponse } from "./contract";
import { stations, useMeetupFragment, validTime } from "./meetupApi";

const companionLabels = {
  solo: "You",
  friends: "Friend",
  colleagues: "Colleague",
  groupmates: "Groupmate",
} as const;
type GroupType = keyof typeof companionLabels;
const maxCompanions = 5;

const profileKey = "convinience.personal.v1";

function loadPeople() {
  const people: ParticipantPrivateInput[] = Array.from({ length: maxCompanions + 1 }, (_, index) => {
    const sample = INITIAL_PARTICIPANTS[index % INITIAL_PARTICIPANTS.length];
    return {
      ...sample,
      id: index === 0 ? sample.id : `companion-${index}`,
      name: index === 0 ? "You" : `Friend ${index}`,
      startingArea: stations[index % stations.length],
      requirements: [],
      preferences: [],
      shareLiveEta: true,
    };
  });
  try {
    const saved = JSON.parse(localStorage.getItem(profileKey) ?? "null");
    if (saved && stations.includes(saved.startingArea) && validTime.test(saved.availabilityStart) &&
      validTime.test(saved.availabilityEnd) && saved.availabilityStart < saved.availabilityEnd) {
      people[0] = { ...people[0], startingArea: saved.startingArea,
        availabilityStart: saved.availabilityStart, availabilityEnd: saved.availabilityEnd };
    }
  } catch {
    // The planner still works when local storage is unavailable.
  }
  return people;
}

function minutes(time: string) {
  const [hours, mins] = time.split(":").map(Number);
  return hours * 60 + mins;
}

function timeLabel(total: number) {
  return [Math.floor(total / 60), total % 60].map((part) => String(part).padStart(2, "0")).join(":");
}

async function post<T>(endpoint: string, body: object, signal?: AbortSignal): Promise<T> {
  signal?.throwIfAborted();
  const { computeMeetupPlan, computeConfirmedMeetup } = await import("../demo/engine.js");
  signal?.throwIfAborted();
  return (endpoint === "plan" ? computeMeetupPlan(body) : computeConfirmedMeetup(body)) as T;
}

export function ConvinienceApp() {
  const fragment = useMeetupFragment();
  return fragment === "#sample" ? <SamplePlanner /> : <SharedMeetup key={fragment} fragment={fragment} />;
}

function SamplePlanner() {
  const [people, setPeople] = useState(loadPeople);
  const [size, setSize] = useState(1);
  const [groupType, setGroupType] = useState<GroupType>("solo");
  const [occasion, setOccasion] = useState("Casual meetup");
  const [place, setPlace] = useState("Any venue");
  const [budget, setBudget] = useState(3000);
  const [participants, setParticipants] = useState(() => people.slice(0, 1));
  const [plan, setPlan] = useState<PlanResponse>();
  const [travel, setTravel] = useState<ConfirmedMeetupView>();
  useEffect(() => {
    if (location.pathname === "/travel") {
      history.replaceState(null, "", "/" + location.search + location.hash);
    }
  }, []);
  const [showTravel, setShowTravel] = useState(false);
  useEffect(() => {
    const sync = () => setShowTravel(location.pathname === "/travel");
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const latestStart = Math.max(...participants.map((person) => minutes(person.availabilityStart)));
  const earliestEnd = Math.min(...participants.map((person) => minutes(person.availabilityEnd)));
  const firstSlot = Math.ceil(latestStart / 15) * 15;
  const lastSlot = earliestEnd - 60;
  const canSearch = participants.every((person) => person.availabilityStart && person.availabilityEnd &&
    person.availabilityStart < person.availabilityEnd) && firstSlot <= lastSlot;

  function updateInputs(next: ParticipantPrivateInput[], nextSize: number) {
    setPlan(undefined);
    setTravel(undefined);
    setShowTravel(false);
    setError("");
    setPeople(next);
    setSize(nextSize);
    setParticipants(next.slice(0, nextSize));
  }

  function updatePerson(id: string, changes: Partial<ParticipantPrivateInput>) {
    updateInputs(people.map((person) => person.id === id ? { ...person, ...changes } : person), size);
  }

  useEffect(() => {
    const { startingArea, availabilityStart, availabilityEnd } = people[0];
    if (!validTime.test(availabilityStart) || !validTime.test(availabilityEnd) ||
      availabilityStart >= availabilityEnd) return;
    try {
      localStorage.setItem(profileKey, JSON.stringify({ startingArea, availabilityStart, availabilityEnd }));
    } catch {
      // Saving is optional when browser storage is unavailable.
    }
  }, [people]);

  useEffect(() => {
    if (!canSearch) return;
    const controller = new AbortController();
    post<PlanResponse>("plan", {
      occasion,
      place,
      participants: participants.map((person) => ({
        ...person,
        maxBudgetCents: budget,
        preferences: occasion === "Work catch-up" ? ["quiet_talk"] : [],
      })),
      windowStart: timeLabel(firstSlot),
      windowEnd: timeLabel(lastSlot),
      modifier: place === "Short walk" ? "less_walking" : "default",
    }, controller.signal).then(setPlan).catch(() => {
      if (!controller.signal.aborted) setError("Couldn’t find a meetup plan. Refresh to try again.");
    });
    return () => controller.abort();
  }, [participants, occasion, place, budget, canSearch, firstSlot, lastSlot]);

  const recommendation = plan?.recommended;
  const worksForEveryone = recommendation &&
    recommendation.onTimeCount === recommendation.totalParticipants &&
    recommendation.meetsAllRequirements && recommendation.withinEveryonesBudget;
  async function updateTravel(scenarioId: "normal_evening" | "rain_mrt_disruption", useBackupRoute = false) {
    if (!recommendation) return;
    setPending(true);
    setError("");
    try {
      setTravel(await post<ConfirmedMeetupView>("confirm", {
        venueId: recommendation.venueId,
        meetingTime: recommendation.meetingTime,
        scenarioId,
        useBackupRoute,
        participants,
      }));
      if (!showTravel) {
        openTravel();
        setShowTravel(true);
      }
    } catch {
      setError("Couldn’t load the route. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="cv-shell cv-slim">
      <MeetupHeader sample />
      {error && <p className="cv-banner-error" role="alert">{error}</p>}
      <main className="cv-grid">
        {travel && showTravel ? <>
          <TravelPanel travel={travel} participants={participants} pending={pending} updateTravel={updateTravel} />
          <button className="cv-btn-secondary" disabled={pending} onClick={() => {
            history.replaceState(null, "", "/" + location.search + location.hash);
            setShowTravel(false);
          }}>Back to meetup planner</button>
        </> : <section className="cv-card">
          <div className="cv-card-head"><h2>Pick a place and time</h2></div>
          <p>Start with your MRT station and available time. Add the people you’re meeting. Travel times are sample estimates.</p>
          <div className="cv-group-inputs">
            <fieldset disabled={pending}>
              <legend>Who’s going?</legend>
              <select aria-label="Group type" value={groupType} onChange={(event) => {
                const nextType = event.target.value as GroupType;
                setGroupType(nextType);
                updateInputs(people.map((person, index) => index === 0 ? person : {
                  ...person, name: `${companionLabels[nextType]} ${index}`,
                }), nextType === "solo" ? 1 : Math.max(2, size));
              }}>
                <option value="solo">Just me</option>
                <option value="friends">Friends</option>
                <option value="colleagues">Colleagues</option>
                <option value="groupmates">Groupmates</option>
              </select>
            </fieldset>
            {groupType !== "solo" && (
              <fieldset disabled={pending}>
                <legend>How many {groupType}?</legend>
                <select aria-label={`How many ${groupType}, excluding you?`} value={size - 1}
                  onChange={(event) => updateInputs(people, Number(event.target.value) + 1)}>
                  {Array.from({ length: maxCompanions }, (_, index) => (
                    <option key={index + 1} value={index + 1}>{index + 1}</option>
                  ))}
                </select>
                <small>Excluding you</small>
              </fieldset>
            )}
          </div>
          <div className="cv-group-inputs cv-meetup-filters">
            <fieldset disabled={pending}>
              <legend>Occasion</legend>
              <select aria-label="Occasion" value={occasion} onChange={(event) => { setOccasion(event.target.value); updateInputs(people, size); }}>
                <option>Casual meetup</option><option>Work catch-up</option><option>Family meal</option>
              </select>
            </fieldset>
            <fieldset disabled={pending}>
              <legend>Place preference</legend>
              <select aria-label="Place preference" value={place} onChange={(event) => { setPlace(event.target.value); updateInputs(people, size); }}>
                <option>Any venue</option><option>Riverside</option><option>Short walk</option>
              </select>
            </fieldset>
            <fieldset disabled={pending}>
              <legend>Budget per person</legend>
              <select aria-label="Budget per person" value={budget} onChange={(event) => { setBudget(Number(event.target.value)); updateInputs(people, size); }}>
                <option value="1800">Up to S$18</option><option value="2000">Up to S$20</option><option value="3000">Up to S$30</option>
              </select>
            </fieldset>
          </div>
          <p>Your station and availability are remembered on this browser.</p>
          <div className="cv-group-inputs">
            {participants.map((person) => (
              <fieldset key={person.id} disabled={pending}>
                <legend>{person.name}</legend>
                <label>Starting MRT station
                  <select value={person.startingArea} onChange={(event) => updatePerson(person.id, { startingArea: event.target.value })}>
                    {stations.map((station) => <option key={station}>{station}</option>)}
                  </select>
                </label>
                <label>Can leave from
                  <input type="time" required value={person.availabilityStart}
                    onChange={(event) => updatePerson(person.id, { availabilityStart: event.target.value })} />
                </label>
                <label>Need to finish by
                  <input type="time" required value={person.availabilityEnd}
                    onChange={(event) => updatePerson(person.id, { availabilityEnd: event.target.value })} />
                </label>
              </fieldset>
            ))}
          </div>
          {recommendation ? (
            <>
              <div className="cv-rec-primary">
                <h3>{recommendation.venueName}</h3>
                <p className="cv-slim-time">{recommendation.meetingTime} SGT</p>
                <p>{recommendation.mrtStation} · {recommendation.longestJourneyMinutes} min longest trip</p>
                <p>{worksForEveryone ? (size === 1 ? "You can get there on time and have an hour at the venue." : "Everyone can arrive on time and has an hour together.") : "No option in this window works for everyone."}</p>
              </div>
              <button className="cv-btn-primary" disabled={pending || !worksForEveryone}
                onClick={() => void updateTravel("normal_evening")}>
                Confirm meetup <ArrowRight size={16} aria-hidden="true" />
              </button>
            </>
          ) : !error && <p role="status">{canSearch ? "Finding a place and time…" : "There’s no shared one-hour window. Check the group’s availability."}</p>}
        </section>}
      </main>
    </div>
  );
}
