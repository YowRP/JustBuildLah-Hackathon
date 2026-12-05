import { useEffect, useRef, useState } from "react";
import { MapPin, Train } from "lucide-react";
import { TravelOverview, jumpTo } from "./TravelOverview";
import { SingaporeRailMapLink } from "./RailDisruptionMap";
import { GroupJourneyMap, type MapParticipant } from "./GroupJourneyMap";
import { LiveTravel } from "./LiveTravel";
import { routeToMeetingPoint, stationExit } from "./rendezvous";
import type { ConfirmedMeetupView, ParticipantLiveCard, ParticipantPrivateInput, ScenarioId } from "./contract";

function delayedEta(backupEta: string, savings: number) {
  const [hours, minutes] = backupEta.split(":").map(Number);
  const total = hours * 60 + minutes + savings;
  return [Math.floor(total / 60), total % 60].map((value) => String(value).padStart(2, "0")).join(":");
}

function RouteComparison({ person, meetingTime, exit }: {
  person: ParticipantLiveCard; meetingTime: string; exit: ReturnType<typeof stationExit>;
}) {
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
        {routeToMeetingPoint(person.backupRouteSummary, exit)}
        {person.backupSavesMinutes > 0 && <> · Saves <strong>{person.backupSavesMinutes} min</strong></>}
      </p>}
    </li>
  );
}

export function TravelPanel({ travel, participants, pending, updateTravel, overviewParticipants = participants, mapParticipants, meetingDate }: {
  travel: ConfirmedMeetupView;
  participants: ParticipantPrivateInput[];
  pending: boolean;
  overviewParticipants?: ParticipantPrivateInput[];
  mapParticipants?: MapParticipant[];
  meetingDate?: string;
  updateTravel: (scenario: ScenarioId, useBackupRoute?: boolean) => Promise<void>;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const affected = travel.participantCards.filter((person) => person.isDisrupted);
  const canSelectBackup = affected.some((person) => person.backupRouteSummary && !person.usingBackupRoute);
  const backupSelected = affected.some((person) => person.usingBackupRoute);
  const disruption = travel.disruptionAlert;
  const exit = stationExit(travel);
  const [overview, setOverview] = useState(travel);
  useEffect(() => {
    let active = true;
    if (overviewParticipants === participants) {
      setOverview(travel);
    } else {
      void import("../demo/engine.js").then(({ computeConfirmedMeetup }) => {
        if (active) setOverview({ ...computeConfirmedMeetup({
          venueId: travel.venueId, meetingTime: travel.meetingTime, participants: overviewParticipants,
          scenarioId: travel.scenarioId, useBackupRoute: travel.participantCards.some((person) => person.usingBackupRoute),
        }) as ConfirmedMeetupView, venueName: travel.venueName });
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
      <p className="cv-map-actions"><a className="cv-travel-map-link" href="#cv-real-map" onClick={jumpTo}>
        <MapPin size={18} aria-hidden="true" /> View real map and directions
      </a><SingaporeRailMapLink /></p>
      <TravelOverview travel={overview} participants={overviewParticipants} exit={exit} />
      {!disruption.active && (
        <button className="cv-btn-secondary" disabled={pending}
          onClick={() => void updateTravel("rain_mrt_disruption")}>Try a disruption example</button>
      )}
      <GroupJourneyMap travel={overview} participants={mapParticipants ?? participants}
        meetingDate={meetingDate} privateOrigins={overviewParticipants !== participants || Boolean(mapParticipants)} />
      <LiveTravel key={travel.venueId} travel={travel} participants={participants} />
      <details className="cv-details" open={disruption.active || undefined}>
        <summary>Disruption demo and sample routes</summary>
        {disruption.active && (
          <section className="cv-disruption-warning" aria-labelledby="cv-simulated-disruption">
            <h3 id="cv-simulated-disruption">Simulated MRT disruption</h3>
            <p><strong>Affected segment</strong> · {disruption.affectedLine} · {disruption.segment}</p>
            {affected.length ? (
              <ul className="cv-travel-arrivals" aria-label="Simulated travel estimates">
                {affected.map((person) => <RouteComparison key={person.participantId} person={person} meetingTime={travel.meetingTime} exit={exit} />)}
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
              <div>{routeToMeetingPoint(person.lineSummary, exit)}</div>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
