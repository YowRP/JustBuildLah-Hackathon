const ltaMap = "https://www.lta.gov.sg/content/ltagov/en/map/train.html";
const circleSegment = [
  "Botanic Gardens", "Farrer Road", "Holland Village", "Buona Vista",
  "one-north", "Kent Ridge", "Haw Par Villa", "Pasir Panjang",
  "Labrador Park", "Telok Blangah", "HarbourFront",
];

export type RailSegment = { line: string; stations: string[]; freeShuttle: string[] };

const displayLine: Record<string, string> = {
  CCL: "Circle Line", CEL: "Circle Line extension", NEL: "North East Line",
  DTL: "Downtown Line", EWL: "East West Line", NSL: "North South Line", TEL: "Thomson-East Coast Line",
  BPL: "Bukit Panjang LRT", STL: "Sengkang LRT", PTL: "Punggol LRT",
};

export function SingaporeRailMapLink() {
  return <a className="cv-travel-map-link" href={ltaMap} target="_blank" rel="noopener noreferrer">
    Open full Singapore MRT/LRT map
  </a>;
}

export function RailDisruptionMap({ simulated, segments }: {
  simulated: boolean; segments: RailSegment[];
}) {
  const activeSegments = simulated ? [{ line: "CCL", stations: circleSegment, freeShuttle: [] }] : segments;
  if (!activeSegments.length) return null;
  return <section className="cv-disruption-rail" aria-labelledby="cv-disruption-rail">
    <h4 id="cv-disruption-rail">Affected MRT stops</h4>
    {activeSegments.map(({ line, stations, freeShuttle }, index) => <div key={line + index}>
      <p><strong>{displayLine[line] ?? line}</strong> · {simulated ? "Example disruption" : "Reported by LTA"}</p>
      {stations.length > 0
        ? <ol className="cv-affected-stops" aria-label="Affected stations">
          {stations.map((station) => <li key={station}>{station}</li>)}
        </ol>
        : <p>LTA did not list the affected stations.</p>}
      {freeShuttle.length > 0 && <p>Free shuttle reported at <strong>{freeShuttle.join(", ")}</strong>.</p>}
    </div>)}
  </section>;
}
