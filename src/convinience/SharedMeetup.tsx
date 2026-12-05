import { useCallback, useEffect, useState } from "react";
import { Navigation } from "lucide-react";
import { INITIAL_PARTICIPANTS, PREFERENCE_LABELS } from "./contract";
import type { ConfirmedMeetupView, JointRecommendation, ParticipantPrivateInput, PlanResponse, ScenarioId } from "./contract";
import { openTravel } from "./TravelOverview";
import { TravelPanel } from "./TravelPanel";
import { OutingReview } from "./OutingReview";
import { ARRIVAL_BUFFER_MINUTES, getDepartureAdvice } from "./departure";
import {
  loadHost, meetupUrl, parseMeetupFragment, participant, sharedPost, stations, useMeetupStatus, validReply,
} from "./meetupApi";
import type { MeetupLink, MeetupReply, MeetupResult } from "./meetupApi";

const guestTypes = { friends: "Friend", colleagues: "Colleague", groupmates: "Groupmate" } as const;
type GuestType = keyof typeof guestTypes;
const { availabilityStart, availabilityEnd } = INITIAL_PARTICIPANTS[0];
const initialReply: MeetupReply = {
  startingArea: stations[0], availabilityStart, availabilityEnd, maxBudgetCents: 3000, preference: "",
};

type Planner = {
  DEMO_VENUES: ReadonlyArray<{ id: string; name: string }>;
  computeMeetupPlan: (input: object) => PlanResponse;
  computeConfirmedMeetup: (input: object) => ConfirmedMeetupView;
  parseTimeMinutes: (time: string) => number;
  formatMinutesToHHMM: (minutes: number) => string;
};

async function loadPlanner() {
  return await import("../demo/engine.js") as unknown as Planner;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

export function MeetupHeader({ sample = false, guest = false }: { sample?: boolean; guest?: boolean }) {
  return (
    <header className="cv-header">
      <div className="cv-brand">
        <div className="cv-logo cv-compass-mark"><Navigation size={21} strokeWidth={1.65} aria-hidden="true" /></div>
        <div><h1>Convinience Lah</h1><p>Your meetup planner · Singapore</p></div>
      </div>
      {!guest && <a className="cv-header-link" href={sample ? "#" : "#sample"}>
        {sample ? "Plan a linked meetup" : "Try the sample planner"}
      </a>}
    </header>
  );
}

export function SharedMeetup({ fragment }: { fragment: string }) {
  const link = parseMeetupFragment(fragment);
  const isGuest = /^#guest(?:\/|$)/i.test(fragment);
  useEffect(() => {
    if (!link && location.pathname === "/travel") history.replaceState(null, "", "/" + location.search + location.hash);
  }, [link]);
  return (
    <div className="cv-shell cv-slim">
      <MeetupHeader guest={isGuest} />
      <main className="cv-grid">
        {link ? (isGuest ? <GuestMeetup link={link} /> : <HostMeetup link={link} />)
          : /^#(?:guest|host)(?:\/|$)/i.test(fragment)
            ? <section className="cv-card"><h2>Invalid meetup link</h2><p>Open the full link you received.</p></section>
            : <CreateMeetup />}
      </main>
    </div>
  );
}

function CreateMeetup() {
  const [brief, setBrief] = useState("");
  const [group, setGroup] = useState<GuestType>("friends");
  const [count, setCount] = useState(1);
  const [outing, setOuting] = useState(false);
  const [date, setDate] = useState(() => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Singapore" }).format(new Date()));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    if (!brief.trim()) return;
    setPending(true);
    setError("");
    try {
      const labels = Array.from({ length: count }, (_, index) => `${guestTypes[group]} ${index + 1}`);
      const { id, host } = await sharedPost("create", { brief, labels, ...(outing ? { outingDate: date } : {}) });
      window.location.replace(meetupUrl("host", { id, token: host }));
    } catch (problem) {
      setError(errorMessage(problem));
      setPending(false);
    }
  }

  return (
    <section className="cv-card">
      <div className="cv-card-head"><h2>Plan a meetup together</h2></div>
      <p>Send each guest their own link. They can reply from their phone without an account.</p>
      <form className="cv-shared-form" onSubmit={(event) => { event.preventDefault(); void create(); }}>
        <label className="cv-shared-field">Plan type
          <select value={outing ? "outing" : "meetup"} disabled={pending} onChange={(event) => {
            const next = event.target.value === "outing";
            setOuting(next);
            if (next && count === 1) setCount(4);
          }}>
            <option value="meetup">Meetup</option>
            <option value="outing">Craft and dinner · demo</option>
          </select>
        </label>
        {outing && <label className="cv-shared-field">Outing date
          <input type="date" required value={date} disabled={pending} onChange={(event) => setDate(event.target.value)} />
        </label>}
        <label className="cv-shared-field">Meetup brief
          <textarea rows={3} required maxLength={500} placeholder="Friday dinner after work"
            disabled={pending} value={brief} onChange={(event) => setBrief(event.target.value)} />
        </label>
        <div className="cv-group-inputs">
          <fieldset disabled={pending}>
            <legend>Who’s coming?</legend>
            <select aria-label="Group type" value={group} onChange={(event) => setGroup(event.target.value as GuestType)}>
              <option value="friends">Friends</option><option value="colleagues">Colleagues</option>
              <option value="groupmates">Groupmates</option>
            </select>
          </fieldset>
          <fieldset disabled={pending}>
            <legend>Number of guests</legend>
            <select aria-label="Number of guests, excluding you" value={count}
              onChange={(event) => setCount(Number(event.target.value))}>
              {[1, 2, 3, 4, 5].map((number) => <option key={number}>{number}</option>)}
            </select>
            <small>Excluding you</small>
          </fieldset>
        </div>
        {error && <p className="cv-banner-error" role="alert">{error}</p>}
        <button className="cv-btn-primary" disabled={pending || !brief.trim()}>
          {pending ? "Creating links…" : "Create guest links"}
        </button>
      </form>
    </section>
  );
}

function ReplyFields({ value, disabled, onChange, legend, outing = false }: {
  value: MeetupReply;
  disabled: boolean;
  onChange: (reply: MeetupReply) => void;
  legend: string;
  outing?: boolean;
}) {
  return (
    <div className="cv-group-inputs">
      <fieldset disabled={disabled}>
        <legend>{legend}</legend>
        <div className="cv-reply-fields">
          <label>Starting MRT station
            <select value={value.startingArea} onChange={(event) => onChange({ ...value, startingArea: event.target.value })}>
              {stations.map((station) => <option key={station}>{station}</option>)}
            </select>
          </label>
          <label>Can leave from (SGT)
            <input type="time" required value={value.availabilityStart}
              onChange={(event) => onChange({ ...value, availabilityStart: event.target.value })} />
          </label>
          <label>Need to finish by (SGT)
            <input type="time" required value={value.availabilityEnd}
              onChange={(event) => onChange({ ...value, availabilityEnd: event.target.value })} />
          </label>
          <label>Place preference
            <select value={value.preference}
              onChange={(event) => onChange({ ...value, preference: event.target.value as MeetupReply["preference"] })}>
              <option value="">No preference</option>
              {Object.entries(PREFERENCE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>My budget
            <select value={value.maxBudgetCents}
              onChange={(event) => onChange({ ...value, maxBudgetCents: Number(event.target.value) })}>
              {(outing ? [45, 55, 65] : [18, 20, 30]).map((amount) => <option key={amount} value={amount * 100}>Up to {"S$" + amount}</option>)}
            </select>
          </label>
        </div>
      </fieldset>
    </div>
  );
}

function InviteLink({ label, link }: { label: string; link: string }) {
  const [status, setStatus] = useState("");
  return (
    <div className="cv-invite">
      <input aria-label={`${label} link`} readOnly value={link} onFocus={(event) => event.currentTarget.select()} />
      <button className="cv-btn-secondary" type="button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(link);
          setStatus("Copied.");
        } catch {
          setStatus("Select the link and copy it manually.");
        }
      }}>Copy <span className="cv-visually-hidden">{label} </span>link</button>
      {typeof navigator.share === "function" && <button className="cv-btn-secondary" type="button" onClick={async () => {
        try {
          await navigator.share({ title: "Convinience Lah meetup", text: "Want to meet up? Add your station and availability here.", url: link });
        } catch (error) {
          if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("Share is unavailable. Copy the link instead.");
        }
      }}>Share link</button>}
      <span role="status">{status}</span>
    </div>
  );
}

function readHostReply(storageKey: string): MeetupReply {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") as MeetupReply | null;
    if (saved && stations.includes(saved.startingArea) && validReply(saved) &&
      [1800, 2000, 3000, 4500, 5500, 6500].includes(saved.maxBudgetCents) &&
      (saved.preference === "" || Object.hasOwn(PREFERENCE_LABELS, saved.preference))) return saved;
  } catch {
    // The host can enter their details again if browser storage is unavailable.
  }
  return initialReply;
}

function HostMeetup({ link }: { link: MeetupLink }) {
  const { id, token } = link;
  const storageKey = `convinience.host-inputs.${id}`;
  const [mine, setMine] = useState(() => readHostReply(storageKey));
  const [choice, setChoice] = useState<{ snapshot: string; option?: JointRecommendation }>();
  const [confirmed, setConfirmed] = useState<MeetupResult>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback((signal: AbortSignal) => loadHost({ id, token }, signal), [id, token]);
  const status = useMeetupStatus(load, pending);
  const guests = status.data?.guests ?? [];
  const replyCount = guests.filter((guest) => guest.replyReceived ?? Boolean(guest.reply)).length;
  const ready = Boolean(guests.length && replyCount === guests.length);
  const result = confirmed ?? status.data?.result;
  const snapshot = JSON.stringify([mine, ...guests.map((guest) => guest.reply)]);
  const currentChoice = choice?.snapshot === snapshot ? choice : undefined;
  const outing = Boolean(status.data?.outing);
  const hostOutingReply = outing && ![4500, 5500, 6500].includes(mine.maxBudgetCents)
    ? { ...mine, maxBudgetCents: 5500, availabilityEnd: mine.availabilityEnd === initialReply.availabilityEnd ? "21:15" : mine.availabilityEnd } : mine;
  const myParticipant = participant("host", "You", mine);
  const participants = [myParticipant, ...guests.flatMap(({ slot, label, reply }) =>
    reply ? [participant(`guest-${slot}`, label, reply)] : [])];

  function saveMine(next: MeetupReply) {
    setMine(next);
    if (!validReply(next)) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // A host can still recommend a meetup with browser storage disabled.
    }
  }

  async function recommend() {
    if (!ready || result || !validReply(mine)) return;
    setPending(true);
    setError("");
    try {
      const { computeMeetupPlan, parseTimeMinutes, formatMinutesToHHMM } = await loadPlanner();
      const first = Math.ceil(Math.max(...participants.map((person) => parseTimeMinutes(person.availabilityStart))) / 15) * 15;
      const last = Math.min(...participants.map((person) => parseTimeMinutes(person.availabilityEnd))) - 60;
      const plan = first <= last ? computeMeetupPlan({
        occasion: status.data?.brief, participants, windowStart: formatMinutesToHHMM(first), windowEnd: formatMinutesToHHMM(last),
      }) : undefined;
      const option = plan?.recommended;
      setChoice({ snapshot, option: option && option.onTimeCount === participants.length &&
        option.meetsAllRequirements && option.withinEveryonesBudget ? option : undefined });
    } catch {
      setError("Couldn’t calculate a recommendation. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function confirm() {
    const option = currentChoice?.option;
    if (!ready || result || !option) return;
    setPending(true);
    setError("");
    try {
      const latest = await loadHost(link);
      if (latest.result) {
        setConfirmed(latest.result);
        return;
      }
      if (snapshot !== JSON.stringify([mine, ...latest.guests.map((guest) => guest.reply)])) {
        setChoice(undefined);
        setError("A guest changed their reply. Find a new recommendation.");
        return;
      }
      const { computeConfirmedMeetup } = await loadPlanner();
      const estimates = computeConfirmedMeetup({
        venueId: option.venueId, meetingTime: option.meetingTime, participants,
        scenarioId: "normal_evening", useBackupRoute: false,
      });
      const next = { venue: option.venueName, meetingTime: option.meetingTime, station: option.mrtStation };
      const firstDepartureById = new Map(participants.map((person) => [person.id, person.availabilityStart]));
      const arrivals = estimates.participantCards.map((person, index) => ({
        label: index === 0 ? "Host" : person.name,
        eta: person.eta,
        ...getDepartureAdvice(option.meetingTime, firstDepartureById.get(person.participantId) ?? "", person.journeyMinutes),
      }));
      await sharedPost("confirm", { ...link, ...next, etas: arrivals.map(({ eta }) => eta),
        departures: arrivals.map(({ leaveBy, departureBuffer }) => ({ leaveBy, departureBuffer })) });
      setConfirmed({ ...next, arrivals });
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {result && <SharedTravel result={result} people={[myParticipant]} overviewPeople={participants} />}
      <section className="cv-card">
        <div className="cv-card-head"><h2>Host your meetup</h2></div>
        {status.data ? <>
          <p className="cv-shared-brief">{status.data.brief}</p>
          {!result && <p>Send a different link to each guest. Bookmark this host page to come back to their replies.</p>}
          <p role="status">{replyCount} of {guests.length} guests replied</p>
          {!result && <ul className="cv-travel-arrivals">
            {guests.map((guest) => <li key={guest.slot}>
              <strong>{guest.label}</strong> · {(guest.replyReceived ?? Boolean(guest.reply)) ? "Replied" : "Waiting for reply"}
              <InviteLink label={guest.label} link={meetupUrl("guest", { id, token: guest.token })} />
            </li>)}
          </ul>}
        </> : !status.error && <p role="status">Loading meetup…</p>}
        {(!result || status.error) && <button className="cv-btn-secondary" disabled={pending}
          onClick={status.refresh}>Refresh replies</button>}
        {status.error && <p className="cv-banner-error" role="alert">{status.error}</p>}
      </section>
      {outing && !result && <section className="cv-card">
        <ReplyFields legend="Your outing availability and preferences" value={hostOutingReply} disabled={pending} onChange={saveMine} outing />
        <p>Group members see the plan, not individual budgets or starting stations.</p>
      </section>}
      {outing && <OutingReview link={link} hostReply={hostOutingReply} />}
      {status.data && !outing && !result && (
        <section className="cv-card">
          <div className="cv-card-head"><h2>Pick a place and time</h2></div>
          <div className="cv-shared-form">
            <ReplyFields legend="Your availability and preferences" value={mine} disabled={pending} onChange={saveMine} />
            {!validReply(mine) && <p role="status">Choose a start time before your finish time.</p>}
            {!ready && <p role="status">You can find a recommendation after every guest replies.</p>}
            <button className="cv-btn-primary" disabled={!ready || !validReply(mine) || pending || Boolean(status.error)}
              onClick={() => void recommend()}>Find a recommendation</button>
            {currentChoice?.option && <div className="cv-rec-primary">
              <h3>{currentChoice.option.venueName}</h3>
              <p className="cv-slim-time">{currentChoice.option.meetingTime} SGT</p>
              <p>{currentChoice.option.mrtStation} · {currentChoice.option.longestJourneyMinutes} min longest sample journey</p>
              <button className="cv-btn-primary" disabled={pending || Boolean(status.error)}
                onClick={() => void confirm()}>Confirm meetup</button>
            </div>}
            {currentChoice && !currentChoice.option && <p role="status">
              No sample venue fits everyone’s travel time, budget and availability for an hour together.
            </p>}
            {error && <p className="cv-banner-error" role="alert">{error}</p>}
          </div>
        </section>
      )}
      {result && <>
        <GroupArrivals result={result} isHost />
      </>}
    </>
  );
}

function GuestMeetup({ link }: { link: MeetupLink }) {
  const { id, token } = link;
  const [draft, setDraft] = useState<MeetupReply>();
  const [saved, setSaved] = useState<MeetupReply>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback((signal: AbortSignal) => sharedPost("guest", { id, token }, signal), [id, token]);
  const status = useMeetupStatus(load, pending);
  const { data } = status;
  const reply = draft ?? data?.reply ?? saved ?? (data?.outing ? { ...initialReply, maxBudgetCents: 5500, availabilityEnd: "21:15" } : initialReply);
  const confirmedReply = data?.reply ?? saved;

  async function submit() {
    if (!validReply(reply) || data?.result) return;
    setPending(true);
    setError("");
    try {
      await sharedPost("reply", { ...link, ...reply });
      setSaved(reply);
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {data?.result && <SharedTravel result={data.result} people={confirmedReply ? [participant("guest", "You", confirmedReply)] : []} />}
      <section className="cv-card">
        <div className="cv-card-head"><h2>Your meetup invitation</h2></div>
        {data ? <>
          <p><strong>{data.label}</strong></p>
          <p className="cv-shared-brief">{data.brief}</p>
          {data.result ? <p role="status">Your host confirmed the meetup.</p> : (
            <form className="cv-shared-form" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
              <p>Your host uses your reply to find a place and time. The meetup shares your estimated arrival with the group.</p>
              <ReplyFields legend="Your availability and preferences" disabled={pending} value={reply} onChange={setDraft} outing={data.outing} />
              {!validReply(reply) && <p role="status">Choose a start time before your finish time.</p>}
              <button className="cv-btn-primary" disabled={pending || !validReply(reply)}>
                {pending ? "Saving…" : confirmedReply ? "Update reply" : "Send reply"}
              </button>
              {confirmedReply && <p role="status">Reply saved. Reopen this link to see the confirmed plan.</p>}
            </form>
          )}
        </> : !status.error && <p role="status">Loading invitation…</p>}
        {!data?.result && <button className="cv-btn-secondary cv-shared-refresh" disabled={pending}
          onClick={status.refresh}>Refresh meetup</button>}
        {status.error && <p className="cv-banner-error" role="alert">{status.error}</p>}
        {error && !data?.result && <p className="cv-banner-error" role="alert">{error}</p>}
      </section>
      {data?.outing && <OutingReview link={link} />}
      {data?.result && <>
        <GroupArrivals result={data.result} />
      </>}
    </>
  );
}

function GroupArrivals({ result, isHost = false }: { result: MeetupResult; isHost?: boolean }) {
  if (!result.arrivals?.length) return null;
  return (
    <section className="cv-card" aria-labelledby="cv-group-arrivals-heading">
      <div className="cv-card-head"><h2 id="cv-group-arrivals-heading">Group arrivals</h2></div>
      <p>Meetup at <strong>{result.meetingTime} SGT</strong>. ETAs assume everyone leaves at their earliest available time. Leave-by times use sample routes and aim for a {ARRIVAL_BUFFER_MINUTES}-minute buffer.</p>
      <ul className="cv-travel-arrivals cv-group-arrivals">
        {result.arrivals.map(({ label, eta, leaveBy, departureBuffer }, index) => (
          <li key={index}>
            <strong>{isHost && index === 0 ? "You (host)" : label}</strong>
            <span>
              {leaveBy && <><strong>Leave by {leaveBy} SGT</strong>{departureBuffer != null && departureBuffer < ARRIVAL_BUFFER_MINUTES && ` · ${departureBuffer} min buffer`}<br /></>}
              {eta ? `ETA ${eta} SGT · ${eta <= result.meetingTime ? "On time" : "Estimated late"}` : "ETA unavailable"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SharedTravel({ result, people, overviewPeople }: {
  result: MeetupResult; people: ParticipantPrivateInput[]; overviewPeople?: ParticipantPrivateInput[];
}) {
  useEffect(() => openTravel(true), []);
  const [travel, setTravel] = useState<ConfirmedMeetupView>();
  const [scenario, setScenario] = useState<{ id: ScenarioId; backup: boolean }>({ id: "normal_evening", backup: false });
  const [pending, setPending] = useState(true);
  const [error, setError] = useState("");
  const { venue, station, meetingTime, venueId } = result;
  const personal = JSON.stringify(people);
  const { id, backup } = scenario;

  useEffect(() => {
    let active = true;
    setPending(true);
    loadPlanner().then(({ DEMO_VENUES, computeConfirmedMeetup }) => {
      if (!active) return;
      const destination = DEMO_VENUES.find((entry) => venueId ? entry.id === venueId : entry.name === venue);
      if (destination) {
        const calculated = computeConfirmedMeetup({
          venueId: destination.id, meetingTime, participants: JSON.parse(personal), scenarioId: id, useBackupRoute: backup,
        });
        setTravel({ ...calculated, venueName: venue });
      }
      setError("");
    }).catch(() => {
      if (active) setError("Couldn’t load the sample routes.");
    }).finally(() => {
      if (active) setPending(false);
    });
    return () => { active = false; };
  }, [venue, venueId, meetingTime, personal, id, backup]);

  if (travel?.venueName === venue && travel.meetingTime === meetingTime) return <>
    <TravelPanel travel={travel} participants={people} overviewParticipants={overviewPeople} pending={pending}
      updateTravel={async (next, useBackup = false) => setScenario({ id: next, backup: useBackup })} />
    {error && <p className="cv-banner-error" role="alert">{error}</p>}
  </>;

  const params = new URLSearchParams({
    api: "1", destination: `${station}, Singapore`, travelmode: "transit",
  });
  const origin = people[0]?.startingArea;
  if (origin) params.set("origin", `${origin} MRT Station, Singapore`);
  return <section className="cv-card">
    <div className="cv-card-head"><h2>Get to your meetup</h2></div>
    <p><strong>{venue}</strong> · {meetingTime} SGT · {station}</p>
    <a href={`https://www.google.com/maps/dir/?${params}`} target="_blank" rel="noopener noreferrer">Open transit directions</a>
    {error && <p className="cv-banner-error" role="alert">{error}</p>}
  </section>;
}
