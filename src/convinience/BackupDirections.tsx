import { CarFront, Footprints, TrainFront } from "lucide-react";
import { exitMapUrl, mapsDestination, type stationExit } from "./rendezvous";
import { BusTransfer } from "./BusTransfer";
import { RailDisruptionMap, type RailSegment } from "./RailDisruptionMap";
import type { ParticipantPrivateInput } from "./contract";

const stationLines = {
  CCL: "Circle Line",
  DTL: "Downtown Line",
  EWL: "East West Line",
  NEL: "North East Line",
  NSL: "North South Line",
};
type Line = keyof typeof stationLines;
type Leg = { from: string; to: string; line?: Line };

const westernStart: Leg = { from: "one-north", to: "Buona Vista" };
const fromWestToOutram: Leg = { from: "Buona Vista", to: "Outram Park", line: "EWL" };
const fromWestToCityHall: Leg = { from: "Buona Vista", to: "City Hall", line: "EWL" };

const routesByStart: Record<string, { baseline: Line[]; options: Leg[][] }> = {
  "one-north": {
    baseline: ["CCL"],
    options: [
      [westernStart, fromWestToOutram, { from: "Outram Park", to: "destination", line: "NEL" }],
      [westernStart, fromWestToCityHall, { from: "City Hall", to: "Dhoby Ghaut", line: "NSL" }],
    ],
  },
  "telok ayer": {
    baseline: ["DTL", "NEL"],
    options: [[
      { from: "Telok Ayer", to: "Raffles Place" },
      { from: "Raffles Place", to: "Dhoby Ghaut", line: "NSL" },
    ]],
  },
  serangoon: {
    baseline: ["NEL"],
    options: [[
      { from: "Serangoon", to: "Bishan", line: "CCL" },
      { from: "Bishan", to: "Dhoby Ghaut", line: "NSL" },
    ]],
  },
};

function routeTo(origin: string, destination: string, affectedLines: string[]) {
  const profile = routesByStart[origin.toLowerCase()];
  if (!profile) return null;
  const baseline = origin === "one-north" && destination === "Clarke Quay"
    ? [...profile.baseline, "NEL"] : profile.baseline;
  if (!baseline.some((line) => affectedLines.includes(line))) return null;
  const option = profile.options.find((legs) => legs.every((leg) => !leg.line || !affectedLines.includes(leg.line)));
  if (!option) return [];
  const legs = option.map((leg) => ({ ...leg, to: leg.to === "destination" ? destination : leg.to }));
  const last = legs[legs.length - 1].to;
  return last === destination ? legs : [...legs, { from: last, to: destination }];
}

function mapDirections(destination: string, mode: string, origin?: string, exit?: ReturnType<typeof stationExit>) {
  const params = new URLSearchParams({ api: "1", destination: exit ? mapsDestination(exit) : `${destination} MRT Station, Singapore`, travelmode: mode });
  if (origin) params.set("origin", `${origin} MRT Station, Singapore`);
  return "https://www.google.com/maps/dir/?" + params;
}

export function BackupDirections({ participants, destination, affectedLines, affectedSegments, simulated, roadIncident, exit }: {
  participants: ParticipantPrivateInput[];
  destination: string;
  exit?: ReturnType<typeof stationExit>;
  affectedLines: string[];
  affectedSegments: RailSegment[];
  simulated: boolean;
  roadIncident?: { lat: number; lng: number };
}) {
  const alternatives = participants.flatMap((person) => {
    const legs = routeTo(person.startingArea, destination, affectedLines);
    return legs ? [{ person, legs }] : [];
  });

  const showRail = simulated || affectedSegments.length > 0;
  const showBus = alternatives.some(({ legs }) => legs.some((leg) =>
    leg.from === "one-north" && leg.to === "Buona Vista") && legs[1]?.line === "EWL");
  if (!alternatives.length && !roadIncident && !showRail) return null;

  return <section className="cv-backup-directions" aria-labelledby="cv-backup-directions">
    <h3 id="cv-backup-directions">Backup directions</h3>
    <RailDisruptionMap simulated={simulated} segments={affectedSegments} />
    {alternatives.length > 0 && <>
      <p>{simulated
        ? "Example disruption. The station changes below use Singapore’s MRT network."
        : "Suggested station changes avoid the lines listed in the current LTA alert."}</p>
      <ul className="cv-travel-arrivals">
        {alternatives.map(({ person, legs }) => <li key={person.id}>
          <strong>{person.name} · {person.startingArea} to {exit?.name ?? destination}</strong>
          {legs.length ? <ol aria-label="Backup route and transfer stations" className="cv-backup-legs">
            {legs.map((leg) => <li key={leg.from + leg.to}>
              {leg.line ? <TrainFront size={17} aria-hidden="true" /> : <Footprints size={17} aria-hidden="true" />}
              <div>
                <strong>{leg.line ? stationLines[leg.line] : "Walk"}</strong>
                <span>From {leg.from} to {leg.to}</span>
                <a href={mapDirections(leg.to, leg.line ? "transit" : "walking", leg.from)}
                  target="_blank" rel="noopener noreferrer">Map to {leg.to}</a>
              </div>
            </li>)}
            {exit && <li>
              <Footprints size={17} aria-hidden="true" />
              <div><strong>Follow station signs to Exit A</strong><span>Meet at {exit.name}.</span>
                <a href={exitMapUrl(exit)} target="_blank" rel="noopener noreferrer">Map to Exit A</a>
              </div>
            </li>}
          </ol> : <>
            <p>No station-by-station backup is available for these affected lines.</p>
            <a href={mapDirections(destination, "transit", person.startingArea, exit)} target="_blank" rel="noopener noreferrer">
              Open transit options in Google Maps
            </a>
          </>}
        </li>)}
      </ul>
    </>}
    {showBus && <BusTransfer />}
    {roadIncident && <div className="cv-road-detour">
      <CarFront size={20} aria-hidden="true" />
      <div>
        <strong>Driving around a reported incident</strong>
        <p>Google Maps can show current driving alternatives. The incident pin shows the reported location.</p>
        <a href={mapDirections(destination, "driving", undefined, exit)} target="_blank" rel="noopener noreferrer">Show driving alternatives</a>
        <a href={`https://www.google.com/maps/search/?api=1&query=${roadIncident.lat}%2C${roadIncident.lng}`}
          target="_blank" rel="noopener noreferrer">View incident on the map</a>
      </div>
    </div>}
  </section>;
}
