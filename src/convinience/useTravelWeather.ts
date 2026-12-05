import { useEffect, useState } from "react";

const baseUrl = "https://api-open.data.gov.sg/v2/real-time/api/";
const clock = new Intl.DateTimeFormat("en-SG", { timeZone: "Asia/Singapore", hour: "numeric", minute: "2-digit" });

type ShortForecast = {
  valid_period: { start: string; end: string };
  forecasts: { area: string; forecast: string }[];
};
type RegionalPeriod = {
  regions: { central?: { text: string } };
  timePeriod: { start: string; end: string };
};
type Weather = { text: string; context: string; validUntil: string };

async function readForecast<T>(endpoint: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(baseUrl + endpoint, { signal });
  if (!response.ok) throw new Error("Forecast unavailable");
  return response.json();
}

function covers(start: string, end: string, instant: number) {
  return Date.parse(start) <= instant && instant < Date.parse(end);
}

export function useTravelWeather(meetingTime: string) {
  const [weather, setWeather] = useState<Weather>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const now = Date.now();
    const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Singapore" }).format(now);
    const meetup = Date.parse(`${day}T${meetingTime}:00+08:00`);
    const upcoming = meetup >= now;
    const target = upcoming ? meetup : now;
    let active = true;
    setLoading(true);
    setWeather(undefined);

    const shortRequest = readForecast<{ data?: { items?: ShortForecast[] } }>("two-hr-forecast", controller.signal);
    const regionalRequest = readForecast<{ data?: { records?: { periods: RegionalPeriod[] }[] } }>(
      "twenty-four-hr-forecast", controller.signal,
    );
    void Promise.allSettled([shortRequest, regionalRequest]).then(([short, regional]) => {
      if (!active) return;
      const cityItems = short.status === "fulfilled" ? short.value.data?.items ?? [] : [];
      const period = cityItems.find((item) => covers(item.valid_period.start, item.valid_period.end, target));
      const city = period?.forecasts.find((item) => item.area === "City");
      if (period && city) {
        setWeather({
          text: city.forecast,
          context: upcoming ? "City forecast at meetup time" : "City forecast now",
          validUntil: clock.format(Date.parse(period.valid_period.end)),
        });
      } else if (regional.status === "fulfilled") {
        const match = regional.value.data?.records?.flatMap((record) => record.periods)
          .find((item) => covers(item.timePeriod.start, item.timePeriod.end, target) && item.regions.central);
        if (match?.regions.central) {
          setWeather({
            text: match.regions.central.text,
            context: upcoming ? "Central Singapore forecast at meetup time" : "Central Singapore forecast now",
            validUntil: clock.format(Date.parse(match.timePeriod.end)),
          });
        }
      }
      setLoading(false);
    }).finally(() => window.clearTimeout(timeout));

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [meetingTime]);

  return { weather, loading };
}
