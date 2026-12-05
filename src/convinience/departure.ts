export const ARRIVAL_BUFFER_MINUTES = 5;

export interface DepartureAdvice {
  leaveBy: string | null;
  departureBuffer: number | null;
}

function toMinutes(value: string) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function getDepartureAdvice(
  meetingTime: string, earliestDeparture: string, journeyMinutes: number | null,
): DepartureAdvice {
  const unavailable = { leaveBy: null, departureBuffer: null };
  if (journeyMinutes === null || !Number.isInteger(journeyMinutes) || journeyMinutes < 0) return unavailable;

  const earliest = toMinutes(earliestDeparture);
  const lastPossible = toMinutes(meetingTime) - journeyMinutes;
  if (!Number.isFinite(earliest) || !Number.isFinite(lastPossible) || lastPossible < earliest) return unavailable;

  const departure = Math.max(earliest, lastPossible - ARRIVAL_BUFFER_MINUTES);
  const leaveBy = [Math.floor(departure / 60), departure % 60]
    .map((part) => String(part).padStart(2, "0")).join(":");
  return { leaveBy, departureBuffer: lastPossible - departure };
}
