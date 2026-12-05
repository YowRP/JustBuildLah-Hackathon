import { useEffect, useState } from "react";
import { BusFront } from "lucide-react";

type BusArrival = { time: string; monitored: boolean };

export const busStopLink = (code: string) => `https://www.google.com/maps/search/?api=1&query=${code}+bus+stop+Singapore`;
const clock = new Intl.DateTimeFormat("en-SG", { timeZone: "Asia/Singapore", hour: "numeric", minute: "2-digit" });

export function BusTransfer() {
  const [arrivals, setArrivals] = useState<BusArrival[]>();
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch("/api/bus-191-arrivals", { signal: controller.signal });
        if (!response.ok) throw new Error("Arrivals unavailable");
        const value: { arrivals: BusArrival[] } = await response.json();
        if (!controller.signal.aborted) setArrivals(value.arrivals);
      } catch {
        if (!controller.signal.aborted) setArrivals([]);
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60_000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  return <aside className="cv-bus-transfer">
    <BusFront size={21} aria-hidden="true" />
    <div>
      <strong>Bus 191 to Buona Vista</strong>
      <span>Board at <a href={busStopLink("18051")} target="_blank" rel="noopener noreferrer">one-north Stn / Galaxis · 18051</a></span>
      <span>Alight at <a href={busStopLink("11361")} target="_blank" rel="noopener noreferrer">Buona Vista Stn Exit C · 11361</a></span>
      <small>Regular SBS Transit service. Transfer to the East West Line at Buona Vista.</small>
      <p aria-live="polite">{arrivals === undefined ? "Getting bus arrivals…"
        : arrivals.length ? <>Next at stop 18051 · {arrivals.map(({ time, monitored }) =>
          `${clock.format(new Date(time))} SGT${monitored ? "" : " (scheduled)"}`).join(" · ")}</>
        : "No upcoming bus time returned by LTA."}</p>
    </div>
  </aside>;
}
