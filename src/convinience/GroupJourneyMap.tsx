import { useEffect, useMemo, useRef, useState } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import points from "./journeyPoints.json";
import { routeToMeetingPoint, stationExit } from "./rendezvous";
import type { ConfirmedMeetupView, ParticipantPrivateInput } from "./contract";

export type MapParticipant = Pick<ParticipantPrivateInput, "id" | "name" | "startingArea">;
type Coordinate = [number, number];
type Journey = { paths: Coordinate[][]; connections: string[]; minutes: number; fare: number | null };
type RouteRequest = { start: string; end: string; date: string; departure: string };

const coordinates: Record<string, Coordinate | undefined> = Object.fromEntries(
  Object.entries(points).map(([id, [lat, lng]]) => [id, [lat, lng]]),
);
const colors = ["#2554ad", "#ab2d65", "#087b64", "#9a4d07", "#7441a0", "#39485e"];
const source = '<img src="https://www.onemap.gov.sg/web-assets/images/logo/om_logo.png" width="20" height="20" alt=""> <a href="https://www.onemap.gov.sg/" target="_blank" rel="noopener noreferrer">OneMap</a> © contributors | <a href="https://www.sla.gov.sg/" target="_blank" rel="noopener noreferrer">Singapore Land Authority</a>';
const fare = new Intl.NumberFormat("en-SG", { style: "currency", currency: "SGD" });

function leaveBy(time: string, minutes: number) {
  const [h, m] = time.split(":").map(Number);
  const departure = h * 60 + m - minutes - 5;
  if (departure < 0) return "Previous day";
  return [Math.floor(departure / 60), departure % 60].map((part) => String(part).padStart(2, "0")).join(":") + " SGT";
}

function markerIcon(label: string, color: string, meetup = false, offset = 0) {
  const element = document.createElement("span");
  element.className = meetup ? "cv-journey-pin cv-journey-meetup" : "cv-journey-pin";
  element.style.backgroundColor = color;
  element.textContent = label;
  return L.divIcon({ className: "cv-journey-marker", html: element, iconSize: [30, 30], iconAnchor: [15 - offset, 15] });
}

export function GroupJourneyMap({ travel, participants, meetingDate, privateOrigins }: {
  travel: ConfirmedMeetupView;
  participants: MapParticipant[];
  meetingDate?: string;
  privateOrigins: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const overlay = useRef<L.LayerGroup>(null);
  const routeLayers = useRef(new Map<string, L.Polyline[]>());
  const [selected, setSelected] = useState<string>();
  const [hidden, setHidden] = useState<string[]>([]);
  const [results, setResults] = useState<Record<string, Journey | null>>({});
  const [tilesUnavailable, setTilesUnavailable] = useState(false);
  const exit = stationExit(travel);
  const end = exit ? "dhoby-exit-a" : travel.venueId;
  const destination = coordinates[end];
  const members = participants.flatMap((person, index) => {
    const start = person.startingArea.toLowerCase();
    const point = coordinates[start];
    if (!point) return [];
    return [{ ...person, point, start, color: colors[index % colors.length],
      estimate: travel.participantCards.find((card) => card.participantId === person.id) }];
  });
  const requests = members.flatMap((person) => {
    if (!meetingDate || !destination || travel.scenarioId !== "normal_evening") return [];
    const estimate = person.estimate?.journeyMinutes ?? 25;
    const departure = leaveBy(travel.meetingTime, estimate).split(" ")[0];
    return /^\d\d:\d\d$/.test(departure) ? [{ start: person.start, end, date: meetingDate, departure }] : [];
  });
  const requestKey = JSON.stringify([...new Map(requests.map((item) => [item.start, item])).values()]);
  useEffect(() => {
    const controller = new AbortController();
    const pending = JSON.parse(requestKey) as RouteRequest[];
    setResults({});
    for (const request of pending) {
      const params = new URLSearchParams({ ...request });
      void fetch("/api/group-journey?" + params, { signal: controller.signal })
        .then((response) => response.ok ? response.json() as Promise<{ journey: Journey | null }> : { journey: null })
        .catch(() => ({ journey: null }))
        .then(({ journey }) => {
          if (!controller.signal.aborted) setResults((previous) => ({ ...previous, [request.start]: journey }));
        });
    }
    return () => controller.abort();
  }, [requestKey]);

  useEffect(() => {
    const target = container.current;
    if (!target) return;
    const instance = L.map(target, { scrollWheelZoom: false, minZoom: 11, maxZoom: 19 })
      .setView([1.31, 103.83], 12);
    const tiles = L.tileLayer("https://www.onemap.gov.sg/maps/tiles/GreyLite/{z}/{x}/{y}.png", {
      attribution: source, maxZoom: 19,
    }).addTo(instance);
    tiles.on("tileerror", () => setTilesUnavailable(true));
    tiles.on("load", () => {
      if (target.querySelector(".leaflet-tile-loaded")) setTilesUnavailable(false);
    });
    map.current = instance;
    overlay.current = L.layerGroup().addTo(instance);
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(target);
    return () => {
      observer.disconnect();
      overlay.current = null;
      map.current = null;
      instance.remove();
    };
  }, []);

  const markerKey = JSON.stringify(members.map(({ id, name, point, color, start }) => ({ id, name, point, color, start })));
  const visible = useMemo(() => (JSON.parse(markerKey) as {
    id: string; name: string; point: Coordinate; color: string; start: string;
  }[]).filter((person) => !hidden.includes(person.id)), [markerKey, hidden]);
  const current = members.find((person) => person.id === selected && !hidden.includes(person.id))
    ?? members.find((person) => !hidden.includes(person.id));
  const activeJourney = current ? results[current.start] : null;
  const keepInView = useRef<L.LatLngBounds>(null);
  const destinationName = travel.venueName;

  useEffect(() => {
    if (!map.current || !overlay.current || !destination) return;
    const layers = overlay.current.clearLayers();
    routeLayers.current.clear();
    const bounds = L.latLngBounds([destination]);
    L.marker(destination, { icon: markerIcon("★", "#173a46", true), title: destinationName }).addTo(layers);
    const groupByPoint = new Map<string, typeof visible>();
    for (const person of visible) {
      const key = person.point.join(",");
      groupByPoint.set(key, [...groupByPoint.get(key) ?? [], person]);
    }
    for (const group of groupByPoint.values()) {
      group.forEach((person, index) => {
        const initials = person.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
        const offset = (index - (group.length - 1) / 2) * 30;
        L.marker(person.point, { icon: markerIcon(initials, person.color, false, offset), title: person.name })
          .on("click", () => setSelected(person.id)).addTo(layers);
        bounds.extend(person.point);
        for (const path of results[person.start]?.paths ?? []) {
          const line = L.polyline(path, { color: person.color, weight: 5, opacity: .7 })
            .on("click", () => setSelected(person.id)).addTo(layers);
          const lines = routeLayers.current.get(person.id) ?? [];
          routeLayers.current.set(person.id, [...lines, line]);
          bounds.extend(line.getBounds());
        }
      });
    }
    keepInView.current = bounds;
    map.current.fitBounds(bounds, { maxZoom: 15, padding: [52, 34] });
  }, [destination, destinationName, results, visible]);

  useEffect(() => {
    for (const [id, lines] of routeLayers.current) {
      for (const line of lines) {
        const active = id === current?.id;
        line.setStyle({ weight: active ? 6 : 4, opacity: active ? .95 : .45 });
        if (active) line.bringToFront();
      }
    }
  }, [current?.id, results, visible]);

  if (!destination) return null;
  return <section className="cv-journey-map" aria-labelledby="cv-journey-map-title">
    <div className="cv-journey-map-heading">
      <h3 id="cv-journey-map-title">Group journey map</h3>
      <button className="cv-btn-secondary" onClick={() => {
        if (keepInView.current) map.current?.fitBounds(keepInView.current, { maxZoom: 15, padding: [52, 34] });
      }}>Fit visible trips</button>
    </div>
    <p><strong>Meetup:</strong> {travel.venueName} · {travel.meetingTime} SGT</p>
    {privateOrigins && <p>Only starting stations shared for this map are shown.</p>}
    <div ref={container} className="cv-journey-map-canvas" aria-label="Interactive OneMap of shared departure stations and the confirmed meetup" />
    {tilesUnavailable && <small>Map tiles are unavailable. Journey details and directions links are below.</small>}
    <ul className="cv-journey-map-legend" aria-label="Map participants">
      {members.map((person) => <li key={person.id}>
        <button type="button" className="cv-btn-secondary" disabled={hidden.includes(person.id)}
          aria-pressed={current?.id === person.id} onClick={() => setSelected(person.id)}>
          <i style={{ backgroundColor: person.color }} aria-hidden="true" />{person.name}
        </button>
        <label><input type="checkbox" checked={!hidden.includes(person.id)} onChange={(event) => {
          setHidden(event.currentTarget.checked ? hidden.filter((id) => id !== person.id) : [...hidden, person.id]);
        }} /> Show <span className="cv-map-sr-only">{person.name} on map</span></label>
      </li>)}
    </ul>
    {current && <div className="cv-slim-result" aria-live="polite">
      <strong>{current.name} · {current.startingArea}</strong>
      <p>{activeJourney ? activeJourney.connections.join(" · ")
        : current.estimate ? routeToMeetingPoint(current.estimate.lineSummary, exit) : "Transfer details are unavailable."}</p>
      {(activeJourney?.minutes ?? current.estimate?.journeyMinutes) != null && <p>
        {activeJourney?.minutes ?? current.estimate?.journeyMinutes} min {activeJourney ? "OneMap estimate" : "sample estimate"}
        {" · Leave by "}{leaveBy(travel.meetingTime, activeJourney?.minutes ?? current.estimate?.journeyMinutes ?? 0)} (5 min buffer)
      </p>}
      <p>{activeJourney?.fare == null ? "Fare unavailable" : `Estimated fare ${fare.format(activeJourney.fare)}`}</p>
      {!activeJourney && <p>{travel.scenarioId !== "normal_evening"
        ? "The disruption route is a sample. Its path is unavailable on the street map."
        : "Verified route lines are unavailable here."}</p>}
      <a href={"https://www.google.com/maps/dir/?" + new URLSearchParams({
        api: "1", travelmode: "transit", origin: current.point.join(","), destination: destination.join(","),
      })} target="_blank" rel="noopener noreferrer">Open transit directions</a>
    </div>}
  </section>;
}
