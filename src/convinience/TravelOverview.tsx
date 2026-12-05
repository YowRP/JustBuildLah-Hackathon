import { useEffect, useState } from "react";
import { CarFront, Cloud, CloudLightning, CloudMoon, CloudRain, CloudSun, Sun, TrainFront, UsersRound } from "lucide-react";
import { BusFront } from "lucide-react";
import { busStopLink } from "./BusTransfer";
import type { RailSegment } from "./RailDisruptionMap";
import { routeToMeetingPoint, type stationExit } from "./rendezvous";
import { BackupDirections } from "./BackupDirections";
import { useTravelWeather } from "./useTravelWeather";
import type { ConfirmedMeetupView, ParticipantPrivateInput } from "./contract";

const spots = [
  {
    id: "venue-clarke-quay",
    name: "Clarke Quay Central",
    road: "Eu Tong Sen Street near Clarke Quay MRT",
    crowd: "Clarke Quay riverside and Read Bridge",
    roadTip: "Avoid the mall frontage if your driver can use another legal pickup point.",
    crowdTip: "Meet inside Central using the MRT link instead of waiting at the riverside.",
  },
  {
    id: "venue-plaza-sing",
    name: "Plaza Singapura",
    road: "Orchard Road near Handy Road",
    crowd: "Dhoby Ghaut interchange and the Plaza Singapura entrance",
    roadTip: "Avoid a pickup on Orchard Road and check another legal pickup point with your driver.",
    crowdTip: "Choose an indoor landmark in the mall so friends can bypass the entrance crowd.",
  },
] as const;

export function directions(destination: string, origin?: string, mode = "transit") {
  const params = new URLSearchParams({ api: "1", destination: destination + ", Singapore", travelmode: mode });
  if (origin) params.set("origin", origin + " MRT Station, Singapore");
  return "https://www.google.com/maps/dir/?" + params;
}

type LiveCondition = { title: string; detail: string };
type LiveConditions = {
  rail: (LiveCondition & { affectedLines?: string[]; affectedSegments?: RailSegment[]; busAdvisory?: { services: string[]; skippedStops: string[] } | null }) | null;
  roads: (LiveCondition & { incident?: { lat: number; lng: number } }) | null;
  crowd: LiveCondition | null;
  checkedAt: string | null;
};

const updateTime = new Intl.DateTimeFormat("en-SG", {
  timeZone: "Asia/Singapore", hour: "numeric", minute: "2-digit",
});

export function TravelOverview({ travel, participants, exit }: {
  travel: ConfirmedMeetupView;
  participants: ParticipantPrivateInput[];
  exit?: ReturnType<typeof stationExit>;
}) {
  const current = spots.find((spot) => spot.id === travel.venueId);
  const alternate = spots.find((spot) => spot.id !== travel.venueId);
  const [alternateTravel, setAlternateTravel] = useState<ConfirmedMeetupView>();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const scenario = travel.scenarioId;
  const [live, setLive] = useState<LiveConditions>();
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const params = new URLSearchParams({ venue: travel.venueId });
        const response = await fetch("/api/travel-conditions?" + params, { signal: controller.signal });
        if (!response.ok) throw new Error("Live conditions unavailable");
        const conditions: LiveConditions = await response.json();
        if (!controller.signal.aborted) setLive(conditions);
      } catch {
        if (!controller.signal.aborted) setLive(undefined);
      } finally {
        if (!controller.signal.aborted) setChecking(false);
      }
    };
    setChecking(true);
    setLive(undefined);
    void refresh();
    const timer = window.setInterval(() => void refresh(), 120_000);
    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, [travel.venueId]);

  const { weather, loading } = useTravelWeather(travel.meetingTime);
  const description = weather?.text.toLowerCase() ?? "";
  const WeatherIcon = /thunder/.test(description) ? CloudLightning
    : /rain|shower/.test(description) ? CloudRain
    : description.includes("night") ? CloudMoon
    : description.includes("partly") ? CloudSun
    : /sunny|fair/.test(description) ? Sun : Cloud;

  useEffect(() => {
    if (!open || !alternate) return;
    let active = true;
    setAlternateTravel(undefined);
    setFailed(false);
    import("../demo/engine.js").then(({ computeConfirmedMeetup }) => {
      if (!active) return;
      setAlternateTravel(computeConfirmedMeetup({
        venueId: alternate.id, meetingTime: travel.meetingTime, participants, scenarioId: scenario, useBackupRoute: true,
      }) as ConfirmedMeetupView);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [open, alternate, travel.meetingTime, participants, scenario]);

  if (!current || !alternate) return null;
  const disruption = travel.disruptionAlert;
  const statusLabel = checking ? "Getting LTA status…" : "Live status unavailable";
  const affected = travel.participantCards.filter((person) => person.isDisrupted).map((person) => person.name);
  const matchingComparison = alternateTravel?.scenarioId === scenario ? alternateTravel : undefined;
  return <>
    <section aria-labelledby="cv-alert-heading">
      <h3 id="cv-alert-heading">Travel at a glance</h3>
      <div className="cv-alert-grid">
        <article className="cv-condition cv-condition-weather">
          <span className="cv-condition-icon"><WeatherIcon aria-hidden="true" /></span>
          <div aria-live="polite">
            <span className="cv-condition-label">Weather · NEA</span>
            <strong>{weather?.text ?? (loading ? "Getting forecast…" : "Forecast unavailable")}</strong>
            {weather && <small>{weather.context} · Until {weather.validUntil} SGT</small>}
            {weather && /rain|shower|thunder/.test(description) && <small>Bring an umbrella and use sheltered links.</small>}
          </div>
        </article>
        <article className="cv-condition">
          <span className="cv-condition-icon"><TrainFront aria-hidden="true" /></span>
          <div>
            <span className="cv-condition-label">Public transport</span>
            <strong>{disruption.active ? "Simulated MRT disruption" : live?.rail?.title ?? statusLabel}</strong>
            {!disruption.active && live?.rail && <small>{live.rail.detail}</small>}
            {disruption.active && <small>{disruption.affectedLine} · {disruption.segment}
              {affected.length > 0 && <> · {affected.join(", ")}</>}
            </small>}
          </div>
        </article>
        <article className="cv-condition">
          <span className="cv-condition-icon"><CarFront aria-hidden="true" /></span>
          <div>
            <span className="cv-condition-label">Road traffic</span>
            <strong>{disruption.active ? "Simulated heavy traffic" : live?.roads?.title ?? statusLabel}</strong>
            {!disruption.active && live?.roads && <small>{live.roads.detail}</small>}
            {disruption.active && <small>{current.road}. {current.roadTip}</small>}
          </div>
        </article>
        <article className="cv-condition">
          <span className="cv-condition-icon"><UsersRound aria-hidden="true" /></span>
          <div>
            <span className="cv-condition-label">Crowds</span>
            <strong>{disruption.active ? "Simulated crowding" : live?.crowd?.title ?? statusLabel}</strong>
            {!disruption.active && live?.crowd && <small>{live.crowd.detail}</small>}
            {disruption.active && <small>{current.crowd}. {current.crowdTip}</small>}
          </div>
        </article>
      </div>
      {!disruption.active && live?.checkedAt && <small>LTA checked at {updateTime.format(new Date(live.checkedAt))} SGT</small>}
    </section>
    {!disruption.active && live?.rail?.busAdvisory && <section className="cv-bus-transfer" aria-label="Affected buses">
      <BusFront size={21} aria-hidden="true" />
      <div>
        <strong>Affected buses · {live.rail.busAdvisory.services.join(", ")}</strong>
        {live.rail.busAdvisory.skippedStops.length > 0 && <p>Skipped stops · {live.rail.busAdvisory.skippedStops.map((code, index) =>
          <span className="cv-bus-stop-inline" key={code}>{index > 0 && " · "}
            <a href={busStopLink(code)} target="_blank" rel="noopener noreferrer">{code}</a>
          </span>
        )}</p>}
        <small>LTA advisory · {live.rail.detail}</small>
      </div>
    </section>}
    <BackupDirections participants={participants} exit={exit}
      destination={current.id === "venue-clarke-quay" ? "Clarke Quay" : "Dhoby Ghaut"}
      affectedLines={disruption.active ? ["CCL"] : live?.rail?.affectedLines ?? []}
      affectedSegments={live?.rail?.affectedSegments ?? []}
      simulated={disruption.active} roadIncident={live?.roads?.incident} />
    <details className="cv-details cv-backup-spot" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Compare a second meeting spot</summary>
      <p><strong>{alternate.name}</strong> · Same meeting time, {travel.meetingTime} SGT.</p>
      <p>Simulated MRT times and driving directions for both spots. Your meetup stays at {current.name}.</p>
      {failed && <p role="status">Couldn’t load the sample comparison.</p>}
      {open && !failed && !matchingComparison && <p role="status">Comparing trips…</p>}
      {matchingComparison && <ul className="cv-travel-arrivals" aria-label="Trip changes by friend">
        {matchingComparison.participantCards.map((next) => {
          const previous = travel.participantCards.find((person) => person.participantId === next.participantId);
          if (!previous) return null;
          const origin = participants.find((person) => person.id === next.participantId)?.startingArea;
          const change = previous.journeyMinutes !== null && next.journeyMinutes !== null
            ? next.journeyMinutes - previous.journeyMinutes : null;
          return <li key={next.participantId}>
            <strong>{next.name}</strong>
            <div className="cv-route-comparison">
              <span><strong>{current.name}</strong>
                {previous.eta ? `${previous.journeyMinutes} min · ${previous.eta} SGT · ${previous.eta <= travel.meetingTime ? "On time" : "Late risk"}` : "ETA private"}
                <span>{routeToMeetingPoint(previous.lineSummary, exit)}</span>
                {origin && <a href={directions(current.name, origin, "driving")} target="_blank" rel="noopener noreferrer">Driving directions to {current.name}</a>}
              </span>
              <span><strong>{alternate.name}</strong>
                {next.eta ? `${next.journeyMinutes} min · ${next.eta} SGT · ${next.eta <= travel.meetingTime ? "On time" : "Late risk"}` : "ETA private"}
                <span>{next.lineSummary}</span>
                {origin && <a href={directions(alternate.name, origin, "driving")} target="_blank" rel="noopener noreferrer">Driving directions to {alternate.name}</a>}
              </span>
            </div>
            {change !== null && <p>{change === 0 ? "Same estimated MRT trip time" : `${Math.abs(change)} min ${change < 0 ? "shorter" : "longer"} by MRT`}</p>}
          </li>;
        })}
      </ul>}
    </details>
  </>;
}

export function jumpTo(event: React.MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById(event.currentTarget.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  target.focus();
  target.scrollIntoView({ block: "start" });
}

export function openTravel(replace = false) {
  if (location.pathname === "/travel") return;
  const method = replace ? "replaceState" : "pushState";
  history[method](null, "", "/travel" + location.search + location.hash);
}
