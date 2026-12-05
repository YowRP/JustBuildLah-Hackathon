const ltaBase = "https://datamall2.mytransport.sg/ltaodataservice/";
const travelStations = {
  "venue-clarke-quay": { name: "Clarke Quay MRT", lat: 1.28861, lng: 103.84667, platforms: [["NEL", "NE5"]] },
  "venue-plaza-sing": { name: "Dhoby Ghaut MRT", lat: 1.29944, lng: 103.845, platforms: [["NEL", "NE6"], ["NSL", "NS24"], ["CCL", "CC1"]] },
};
const crowdLabels = { l: "Low", m: "Moderate", h: "High" };
const lineLabels = { NEL: "North East Line", NSL: "North South Line", CCL: "Circle Line" };
const unavailableConditions = { rail: null, roads: null, crowd: null };

async function readLta(endpoint, key) {
  const response = await fetch(ltaBase + endpoint, {
    headers: { AccountKey: key, Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("LTA feed unavailable");
  return (await response.json()).value;
}

function busAdvisory(messages) {
  if (!Array.isArray(messages)) return null;
  for (const item of messages) {
    if (typeof item.Content !== "string") continue;
    const services = item.Content.match(/\bbus services?\s+((?:\d{1,3}[A-Z]?(?:\s*(?:,|and|&|\/)\s*)?)+)/i)?.[1]
      .match(/\d{1,3}[A-Z]?/gi);
    if (!services?.length) continue;
    const skipped = item.Content.match(/\b(?:bus stops? skipped|skipped bus stops?)\s*:\s*((?:(?:BS\s*)?\d{5}(?:\s*(?:,|and|&|\/)\s*)?)+)/i)?.[1]
      .match(/\d{5}/g) ?? [];
    return { services: [...new Set(services.map((service) => service.toUpperCase()))], skippedStops: [...new Set(skipped)] };
  }
  return null;
}

async function railConditions(key) {
  const value = await readLta("TrainServiceAlerts", key);
  if (![1, 2].includes(value?.Status)) return null;
  const message = value.Message?.find?.((item) => typeof item.Content === "string" && item.Content.trim())?.Content;
  const stationCodes = (entry) => typeof entry === "string" ? [...new Set(entry.match(/\b[A-Z]{1,3}\d{1,3}\b/g) ?? [])] : [];
  const segments = Array.isArray(value.AffectedSegments) ? value.AffectedSegments
    .filter((segment) => typeof segment.Line === "string")
    .map((segment) => ({
      line: segment.Line, stations: stationCodes(segment.Stations), freeShuttle: stationCodes(segment.FreeMRTShuttle),
    })) : [];
  const lines = [...new Set(segments.map(({ line }) => line))];
  return {
    title: value.Status === 2 ? "MRT disruption reported" : message || lines.length ? "Public transport advisory" : "No major MRT disruption reported",
    affectedLines: lines,
    affectedSegments: segments,
    busAdvisory: busAdvisory(value.Message),
    detail: message?.slice(0, 260) || lines.map((line) => lineLabels[line] ?? line).join(", ") || "Network-wide LTA status",
  };
}

async function roadConditions(key, station) {
  const value = await readLta("TrafficIncidents", key);
  if (!Array.isArray(value)) return null;
  const nearby = value.flatMap(({ Latitude, Longitude, Message }) => {
    if (!Latitude || !Longitude || typeof Message !== "string") return [];
    const distance = Math.hypot((Number(Latitude) - station.lat) * 111, (Number(Longitude) - station.lng) * 111);
    return distance <= 1 ? [{ distance, message: Message, lat: Number(Latitude), lng: Number(Longitude) }] : [];
  }).sort((a, b) => a.distance - b.distance);
  return nearby.length
    ? { title: `${nearby.length} road ${nearby.length === 1 ? "incident" : "incidents"} nearby`, detail: nearby[0].message, incident: { lat: nearby[0].lat, lng: nearby[0].lng } }
    : { title: "No road incidents reported nearby", detail: `Within 1 km of ${station.name}` };
}

async function crowdConditions(key, station) {
  const now = Date.now();
  const readings = await Promise.allSettled(station.platforms.map(async ([line, code]) => {
    const value = await readLta("PCDRealTime?TrainLine=" + line, key);
    const reading = Array.isArray(value) && value.filter((row) => row.Station === code &&
      Date.parse(row.StartTime) <= now && now - Date.parse(row.EndTime) <= 30 * 60 * 1000 &&
      Object.hasOwn(crowdLabels, row.CrowdLevel))
      .sort((a, b) => Date.parse(b.EndTime) - Date.parse(a.EndTime))[0];
    return reading ? { line, level: crowdLabels[reading.CrowdLevel], end: Date.parse(reading.EndTime) } : null;
  }));
  const reported = readings.flatMap((result) => result.status === "fulfilled" && result.value ? [result.value] : []);
  if (!reported.length) return null;
  const clock = new Intl.DateTimeFormat("en-SG", { timeZone: "Asia/Singapore", hour: "numeric", minute: "2-digit" });
  return {
    title: `${station.name} platform crowds`,
    detail: reported.map(({ line, level, end }) => {
      const time = end < now ? ` · Reading ended ${clock.format(end)} SGT` : "";
      return `${lineLabels[line]}: ${level.toLowerCase()}${time}`;
    }).join(" · "),
  };
}

async function liveTravelConditions(request, env) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const venue = new URL(request.url).searchParams.get("venue");
  if (!Object.hasOwn(travelStations, venue)) return Response.json({ error: "Unknown meetup venue" }, { status: 400 });
  const key = env.LTA_DATAMALL_ACCOUNT_KEY?.trim();
  if (!key) return Response.json({ ...unavailableConditions, checkedAt: null });
  const station = travelStations[venue];
  const [rail, roads, crowd] = await Promise.allSettled([
    railConditions(key), roadConditions(key, station), crowdConditions(key, station),
  ]);
  const result = (response) => response.status === "fulfilled" ? response.value : null;
  const conditions = { rail: result(rail), roads: result(roads), crowd: result(crowd) };
  const hasData = Object.values(conditions).some(Boolean);
  return Response.json({
    ...conditions, checkedAt: hasData ? new Date().toISOString() : null,
  }, { headers: { "Cache-Control": hasData ? "public, max-age=60" : "no-store" } });
}

async function bus191Arrivals(request, env) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const key = env.LTA_DATAMALL_ACCOUNT_KEY?.trim();
  if (!key) return Response.json({ arrivals: [] }, { status: 503 });
  try {
    const response = await fetch(ltaBase + "v3/BusArrival?BusStopCode=18051&ServiceNo=191", {
      headers: { AccountKey: key, Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return Response.json({ arrivals: [] }, { status: 502 });
    const data = await response.json();
    const service = data.Services?.find((item) => item.ServiceNo === "191");
    const now = Date.now();
    const arrivals = service ? [service.NextBus, service.NextBus2, service.NextBus3]
      .filter((bus) => Date.parse(bus?.EstimatedArrival) >= now)
      .map((bus) => ({ time: bus.EstimatedArrival, monitored: Number(bus.Monitored) === 1 })) : [];
    return Response.json({ arrivals }, { headers: { "Cache-Control": "public, max-age=20" } });
  } catch {
    return Response.json({ arrivals: [] }, { status: 502 });
  }
}
