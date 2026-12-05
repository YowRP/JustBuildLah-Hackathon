function decodeJourneyPath(encoded) {
  if (typeof encoded !== "string" || !encoded || encoded.length > 25000) return [];
  const coordinates = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  function part() {
    let value = 0;
    let shift = 0;
    while (index < encoded.length && shift < 30) {
      const bit = encoded.charCodeAt(index++) - 63;
      if (bit < 0 || bit > 63) break;
      value |= (bit & 31) << shift;
      if (bit < 32) return value & 1 ? ~(value >> 1) : value >> 1;
      shift += 5;
    }
    throw new Error("Invalid route path");
  }
  try {
    while (index < encoded.length) {
      lat += part();
      lng += part();
      const point = [lat / 1e5, lng / 1e5];
      if (point[0] < 1.1 || point[0] > 1.55 || point[1] < 103.5 || point[1] > 104.1) return [];
      coordinates.push(point);
    }
    return coordinates.length > 1 ? coordinates : [];
  } catch {
    return [];
  }
}

async function groupJourney(request, env) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const { searchParams } = new URL(request.url);
  const [start, end, date, departure] = ["start", "end", "date", "departure"].map((param) => searchParams.get(param));
  if (!["one-north", "telok ayer", "serangoon"].includes(start) ||
      !["venue-clarke-quay", "venue-plaza-sing", "dhoby-exit-a"].includes(end) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(departure ?? "") ||
      !Number.isFinite(Date.parse(`${date}T${departure}:00+08:00`))) {
    return Response.json({ journey: null }, { status: 400 });
  }
  const token = env.ONEMAP_ROUTING_TOKEN?.trim();
  if (!token) return Response.json({ journey: null });
  const params = new URLSearchParams({
    start: journeyPoints[start].join(","), end: journeyPoints[end].join(","),
    routeType: "pt", date: date.split("-").reverse().join("-"), time: departure + ":00",
    mode: "TRANSIT", maxWalkDistance: "1000", numItineraries: "1",
  });
  try {
    const response = await fetch("https://www.onemap.gov.sg/api/public/routingsvc/route?" + params, {
      headers: { Authorization: token }, signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return Response.json({ journey: null }, { status: 502 });
    const data = await response.json();
    const itinerary = data.plan?.itineraries?.[0];
    if (!itinerary || !Number.isFinite(itinerary.duration) || itinerary.duration <= 0 || !Array.isArray(itinerary.legs)) {
      return Response.json({ journey: null });
    }
    const paths = itinerary.legs.map((leg) => decodeJourneyPath(leg.legGeometry?.points));
    if (!paths.length || paths.some((path) => path.length < 2)) return Response.json({ journey: null });
    const connections = itinerary.legs.map((leg) => {
      const type = ({ WALK: "Walk", BUS: "Bus", SUBWAY: "MRT", RAIL: "Rail" })[leg.mode] ?? "Transit";
      const service = leg.routeShortName || leg.route;
      const destination = leg.to?.name;
      return [type, service, typeof destination === "string" ? "to " + destination : ""].filter(Boolean).join(" ");
    });
    const fare = itinerary.fare;
    return Response.json({ journey: {
      paths, connections, minutes: Math.ceil(itinerary.duration / 60),
      fare: (typeof fare === "string" || typeof fare === "number") && String(fare).trim() && Number.isFinite(Number(fare))
        ? Number(fare) : null,
    } }, { headers: { "Cache-Control": "private, max-age=120" } });
  } catch {
    return Response.json({ journey: null }, { status: 502 });
  }
}
