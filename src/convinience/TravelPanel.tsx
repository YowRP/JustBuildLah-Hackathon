import { useEffect, useRef, useState } from "react";
import { MapPin, Train } from "lucide-react";
import { TravelOverview, jumpTo } from "./TravelOverview";
import { LiveTravel } from "./LiveTravel";
import type { ConfirmedMeetupView, ParticipantLiveCard, ParticipantPrivateInput, ScenarioId } from "./contract";

function TravelMap({ travel }: { travel: ConfirmedMeetupView }) {
  const points = (path: [number, number][]) => path.map(([x, y]) => `${x},${y}`).join(" ");
  const { x, y } = travel.venuePin;
  const corridors = travel.mapCorridors;
  const hasDisruption = corridors.some((route) => route.disrupted);
  const hasNormal = corridors.some((route) => !route.disrupted);
  const hasBackup = corridors.some((route) => route.usingBackup);

  return (
    <figure className="cv-travel-map">
      <svg viewBox="60 62 295 194" role="img" aria-labelledby="cv-travel-map-title">
        <title id="cv-travel-map-title">Simulated routes to {travel.venueName}</title>
        <path d="M60 220 Q145 189 213 215 T355 193" fill="none" stroke="#cce5ec" strokeWidth="13" />
        {corridors.filter((route) => route.disrupted).map((route) => (
          <polyline key={route.participantId} points={points(route.primaryPathPoints)}
            fill="none" stroke="#9a3412" strokeWidth="3" strokeDasharray="6 5" strokeLinecap="round" />
        ))}
        {corridors.filter((route) => !route.disrupted || route.usingBackup).map((route) => (
          <g key={route.participantId}>
            <polyline points={points(route.pathPoints)} fill="none" stroke="#fff"
              strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
            <polyline points={points(route.pathPoints)} fill="none" stroke={route.usingBackup ? "#1d4ed8" : "#0f766e"}
              strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        ))}
        {corridors.map((route) => {
          const [startX, startY] = route.primaryPathPoints[0];
          return <circle key={route.participantId} cx={startX} cy={startY} r="4" fill="#fff" stroke="#123b4a" strokeWidth="2" />;
        })}
        <circle cx={x} cy={y} r="7" fill="#123b4a" stroke="#fff" strokeWidth="2" />
        <text x={x} y={y - 12} textAnchor="middle" fill="#123b4a" fontSize="11" fontWeight="700">Meetup</text>
      </svg>
      <figcaption>
        Schematic map · simulated MRT routes
        <span className="cv-travel-key">
          {hasNormal && <span><i /> Planned route · solid</span>}
          {hasDisruption && <span><i className="disrupted" /> Disrupted route · dashed</span>}
          {hasBackup && <span><i className="backup" /> Selected backup · solid</span>}
        </span>
      </figcaption>
    </figure>
  );
}

function delayedEta(backupEta: string, savings: number) {
  const [hours, minutes] = backupEta.split(":").map(Number);
  const total = hours * 60 + minutes + savings;
  return [Math.floor(total / 60), total % 60].map((value) => String(value).padStart(2, "0")).join(":");
}

function RouteComparison({ person, meetingTime }: { person: ParticipantLiveCard; meetingTime: string }) {
  const backupEta = person.shareLiveEta ? person.backupEta : null;
  const currentEta = person.usingBackupRoute && backupEta ? delayedEta(backupEta, person.backupSavesMinutes) : person.eta;
  return (
    <li>
      <strong>{person.name}</strong>
      <div className="cv-route-comparison">
        <span><strong>{person.usingBackupRoute ? "Disrupted ETA" : "Current ETA"}</strong>
          {currentEta ? `${currentEta} SGT · ${currentEta <= meetingTime ? "On time" : "Late risk"}` : "ETA private"}
        </span>
        <span><strong>{person.usingBackupRoute ? "Selected backup ETA" : "Backup ETA"}</strong>
          {backupEta ? `${backupEta} SGT · ${backupEta <= meetingTime ? "On time" : "Late risk"}`
            : person.backupRouteSummary ? "ETA private" : "No backup available"}
        </span>
      </div>
      {person.backupRouteSummary && <p>
        {person.backupRouteSummary}
        {person.backupSavesMinutes > 0 && <> · Saves <strong>{person.backupSavesMinutes} min</strong></>}
      </p>}
    </li>
  );
}

export function TravelPanel({ travel, participants, pending, updateTravel, overviewParticipants = participants }: {
  travel: ConfirmedMeetupView;
  participants: ParticipantPrivateInput[];
  pending: boolean;
  overviewParticipants?: ParticipantPrivateInput[];
  updateTravel: (scenario: ScenarioId, useBackupRoute?: boolean) => Promise<void>;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const affected = travel.participantCards.filter((person) => person.isDisrupted);
  const canSelectBackup = affected.some((person) => person.backupRouteSummary && !person.usingBackupRoute);
  const backupSelected = affected.some((person) => person.usingBackupRoute);
  const disruption = travel.disruptionAlert;
  const [overview, setOverview] = useState(travel);
  useEffect(() => {
    let active = true;
    if (overviewParticipants === participants) {
      setOverview(travel);
    } else {
      void import("../demo/engine.js").then(({ computeConfirmedMeetup }) => {
        if (active) setOverview(computeConfirmedMeetup({
          venueId: travel.venueId, meetingTime: travel.meetingTime, participants: overviewParticipants,
          scenarioId: travel.scenarioId, useBackupRoute: travel.participantCards.some((person) => person.usingBackupRoute),
        }) as ConfirmedMeetupView);
      });
    }
    return () => { active = false; };
  }, [travel, participants, overviewParticipants]);

  return (
    <section className="cv-card" aria-labelledby="cv-travel-heading">
      <div className="cv-card-head">
        <h2 id="cv-travel-heading" ref={heading} tabIndex={-1}>Get to your meetup</h2>
      </div>
      <p><strong>{travel.venueName}</strong> · {travel.meetingTime} SGT · {travel.mrtStation}</p>
      <p><a className="cv-travel-map-link" href="#cv-real-map" onClick={jumpTo}>
        <MapPin size={18} aria-hidden="true" /> View real map and directions
      </a></p>
      <TravelOverview travel={overview} participants={overviewParticipants} />
      {!disruption.active && (
        <button className="cv-btn-secondary" disabled={pending}
          onClick={() => void updateTravel("rain_mrt_disruption")}>Try a disruption example</button>
      )}
      <LiveTravel key={travel.venueId} travel={travel} participants={participants} />
      <details className="cv-details" open={disruption.active || undefined}>
        <summary>Disruption demo and sample routes</summary>
        {disruption.active && (
          <section className="cv-disruption-warning" aria-labelledby="cv-simulated-disruption">
            <h3 id="cv-simulated-disruption">Simulated MRT disruption</h3>
            <p><strong>Affected segment</strong> · {disruption.affectedLine} · {disruption.segment}</p>
            {affected.length ? (
              <ul className="cv-travel-arrivals" aria-label="Simulated travel estimates">
                {affected.map((person) => <RouteComparison key={person.participantId} person={person} meetingTime={travel.meetingTime} />)}
              </ul>
            ) : <p>This disruption doesn’t affect the routes shown.</p>}
            <p><a href="#cv-real-map" onClick={jumpTo}>View real map and directions</a></p>
            {canSelectBackup && (
              <button className="cv-btn-primary" disabled={pending}
                onClick={() => void updateTravel("rain_mrt_disruption", true)}>
                <Train size={16} aria-hidden="true" /> Use backup route
              </button>
            )}
            {backupSelected && <p role="status"><strong>Backup selected.</strong>{" "}
              {travel.participantCards.some((person) => person.statusBadge === "Late risk")
                ? "There’s still a risk of arriving late."
                : `Estimated to arrive by ${travel.meetingTime} SGT.`}
            </p>}
          </section>
        )}
        <TravelMap travel={travel} />
        <aside className="cv-slim-result">
          <strong>Simulated weather</strong>
          <p>{travel.scenarioId === "normal_evening"
            ? travel.weatherBanner
            : "Heavy showers are simulated. The venue is indoors. Bring an umbrella if your route includes an uncovered walk."}</p>
        </aside>
        <ul className="cv-travel-arrivals" aria-label="Sample routes and estimated arrivals" aria-live="polite">
          {travel.participantCards.map((person) => (
            <li key={person.participantId}>
              <strong>{person.name}</strong> · {person.eta ? `ETA ${person.eta} SGT` : "ETA private"} · {person.statusBadge}
              <div>{person.lineSummary}</div>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
