import { useEffect, useState } from "react";
import type { ParticipantPrivateInput, PreferenceTag } from "./contract";

export const stations = ["one-north", "Telok Ayer", "Serangoon"];
export const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export interface MeetupLink {
  id: string;
  token: string;
}

export interface MeetupReply {
  startingArea: string;
  availabilityStart: string;
  availabilityEnd: string;
  preference: PreferenceTag | "";
  maxBudgetCents: number;
}

export interface MeetupArrival {
  label: string;
  eta: string | null;
  leaveBy?: string | null;
  departureBuffer?: number | null;
}

export interface MeetupResult {
  venue: string;
  meetingTime: string;
  station: string;
  arrivals?: MeetupArrival[];
  venueId?: string;
}

interface Guest {
  slot: number;
  label: string;
  token: string;
  reply: MeetupReply | null;
  replyReceived?: boolean;
}

interface GuestStatus {
  label: string;
  brief: string;
  outing?: boolean;
  reply: MeetupReply | null;
  result: MeetupResult | null;
}

interface OutingStop {
  name: string;
  place: string;
  start: string;
  minutes: number;
  cost: number;
  source: string;
}

interface OutingPlan {
  activity: OutingStop;
  dinner: OutingStop & { walk: number };
  total: number;
  finish: string;
  transport: number;
  reason: string;
  revision: { beforeDinner: string; beforeTime: string; beforeTotal: number } | null;
  cheaper: boolean;
}

export interface OutingState {
  date: string;
  version: number;
  publishedVersion: number;
  proposal: OutingPlan | null;
  approvals: { label: string; approved: boolean }[];
  selfApproved: boolean;
  everyoneReplied: boolean;
  result: MeetupResult | null;
}

interface SharedApi {
  create: { id: string; host: string; tokens: string[] };
  host: { guests: Guest[]; brief: string; result: MeetupResult | null; outing?: boolean };
  guest: GuestStatus;
  reply: { ok: true };
  confirm: { ok: true };
  outing: OutingState;
  "outing-propose": { ok: true; blocked?: { reason: string; suggestion: string; canTryCheaper?: boolean } };
  "outing-approve": { ok: true };
}

class MeetupRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function sharedPost<K extends keyof SharedApi>(
  endpoint: K, body: object, signal?: AbortSignal,
): Promise<SharedApi[K]> {
  const timeout = AbortSignal.timeout(10000);
  let response: Response;
  try {
    response = await fetch(`/api/shared/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch {
    throw new MeetupRequestError(0, "Couldn’t reach the meetup service. Try again.");
  }
  if (!response.ok) {
    const message = response.status === 403 ? "This meetup link is invalid."
      : response.status === 404 ? "This meetup link has expired or is unavailable."
      : response.status === 409 ? "The meetup changed. Refresh and check its current status."
      : response.status === 400 ? "Check the details and try again."
      : "The meetup service is temporarily unavailable. Try again.";
    throw new MeetupRequestError(response.status, message);
  }
  try {
    return await response.json() as SharedApi[K];
  } catch {
    throw new MeetupRequestError(0, "The meetup service is temporarily unavailable. Try again.");
  }
}

export function useMeetupFragment() {
  const [fragment, setFragment] = useState(() => window.location.hash);
  useEffect(() => {
    const syncFragment = () => setFragment(window.location.hash);
    window.addEventListener("hashchange", syncFragment);
    return () => window.removeEventListener("hashchange", syncFragment);
  }, []);
  return fragment;
}

export function meetupUrl(role: "guest" | "host", { id, token }: MeetupLink) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = `${role}/${id}/${token}`;
  return url.href;
}

export function parseMeetupFragment(fragment: string) {
  const uuid = "[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}";
  const match = new RegExp(`^#(guest|host)/(${uuid})/(${uuid})$`, "i").exec(fragment);
  return match ? { role: match[1], id: match[2], token: match[3] } : null;
}

export function useMeetupStatus<T>(
  load: (signal: AbortSignal) => Promise<T>, paused: boolean,
) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    if (paused) return;
    const controller = new AbortController();
    let timer: number | undefined;

    async function refresh() {
      try {
        const next = await load(controller.signal);
        if (controller.signal.aborted) return;
        setData(next);
        setError("");
      } catch (problem) {
        if (controller.signal.aborted) return;
        if (problem instanceof MeetupRequestError) {
          setError(problem.message);
          if (problem.status === 403 || problem.status === 404) {
            setData(undefined);
            return;
          }
        } else {
          setError("Couldn’t load this meetup. Try again.");
        }
      }
      timer = window.setTimeout(() => void refresh(), 8000);
    }

    void refresh();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [load, paused, refreshCount]);

  return { data, error, refresh: () => setRefreshCount((count) => count + 1) };
}

export async function loadHost(link: MeetupLink, signal?: AbortSignal) {
  return sharedPost("host", link, signal);
}

export function validReply(reply: MeetupReply) {
  return validTime.test(reply.availabilityStart) && validTime.test(reply.availabilityEnd) &&
    reply.availabilityStart < reply.availabilityEnd;
}

export function participant(id: string, name: string, reply: MeetupReply): ParticipantPrivateInput {
  const { preference, ...details } = reply;
  return {
    ...details, id, name, role: "", requirements: [],
    preferences: preference ? [preference] : [], shareLiveEta: true, liveStatus: "",
  };
}
