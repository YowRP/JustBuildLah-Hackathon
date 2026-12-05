import type { ConfirmedMeetupView } from "./contract";

export const dhobyExitA = {
  name: "Dhoby Ghaut MRT Exit A",
  coordinates: [1.298445092, 103.846787972] as [number, number],
};

export function stationExit(travel: ConfirmedMeetupView) {
  return travel.venueId === "venue-plaza-sing" && travel.venueName === dhobyExitA.name
    ? dhobyExitA : undefined;
}

export function routeToMeetingPoint(summary: string, exit?: ReturnType<typeof stationExit>) {
  if (!exit) return summary;
  return summary.replace(/\s+B2 (?:Direct Link|underground exit)$/i, "") + " · Meet at " + exit.name;
}

export function mapsDestination(exit: NonNullable<ReturnType<typeof stationExit>>) {
  return exit.coordinates.join(",");
}

export function exitMapUrl(exit: NonNullable<ReturnType<typeof stationExit>>) {
  return "https://www.google.com/maps/search/?" + new URLSearchParams({api: "1", query: mapsDestination(exit)});
}
