import { useCallback, useState } from "react";
import { sharedPost, useMeetupStatus } from "./meetupApi";
import type { MeetupLink, MeetupReply } from "./meetupApi";

const money = new Intl.NumberFormat("en-SG", { style: "currency", currency: "SGD", currencyDisplay: "narrowSymbol" });
const dollars = (cents: number) => "S" + money.format(cents / 100);

export function OutingReview({ link, hostReply }: { link: MeetupLink; hostReply?: MeetupReply }) {
  const { id, token } = link;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState<{ reason: string; suggestion: string; canTryCheaper?: boolean; version: number }>();
  const load = useCallback((signal: AbortSignal) => sharedPost("outing", { id, token }, signal), [id, token]);
  const status = useMeetupStatus(load, pending);
  const data = status.data;
  const plan = data?.proposal;

  async function propose(mode: "original" | "cheaper") {
    if (!data || !hostReply) return;
    setPending(true);
    setError("");
    setBlocked(undefined);
    try {
      const outcome = await sharedPost("outing-propose", { ...link, version: data.version, mode, reply: hostReply });
      if (outcome.blocked) setBlocked({ ...outcome.blocked, version: data.version });
      status.refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Couldn’t update the draft.");
    } finally {
      setPending(false);
    }
  }

  async function approve() {
    if (!data || !plan) return;
    setPending(true);
    setError("");
    try {
      await sharedPost("outing-approve", { ...link, version: data.version });
      status.refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Couldn’t save your approval.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="cv-card cv-outing-review">
      <div className="cv-card-head"><h2>{data?.result ? "Approved outing" : "Outing review"}</h2></div>
      {data && <p>{data.date} · Singapore time{plan && ` · Version ${data.publishedVersion}`}</p>}
      {!data && !status.error && <p role="status">Loading the outing…</p>}
      {data && !plan && (
        <p>{!data.everyoneReplied ? "Waiting for everyone’s private replies." : "Everyone has replied. The host can draft the outing."}</p>
      )}
      {hostReply && data?.everyoneReplied && !data.result && !plan && (
        <button className="cv-btn-primary" disabled={pending} onClick={() => void propose("original")}>Draft craft and dinner</button>
      )}
      {hostReply && !plan && blocked && data && blocked.version === data.version && (
        <aside className="cv-slim-result" role="status">
          <strong>No plan fits yet</strong><p>{blocked?.reason} {blocked?.suggestion}</p>
          {blocked.canTryCheaper && <button className="cv-btn-secondary" disabled={pending} onClick={() => void propose("cheaper")}>Try cheaper dinner</button>}
        </aside>
      )}
      {plan && data && <>
        <ol className="cv-outing-stops">
          <li><strong>{plan.activity.start} · {plan.activity.name}</strong><span>{plan.activity.place} · {dollars(plan.activity.cost)} estimate</span><a href={plan.activity.source} target="_blank" rel="noreferrer">Check with studio</a></li>
          <li><strong>{plan.dinner.start} · {plan.dinner.name}</strong><span>{plan.dinner.place} · {dollars(plan.dinner.cost)} estimate · {plan.dinner.walk} min sample walk</span><a href={plan.dinner.source} target="_blank" rel="noreferrer">Check dining information</a></li>
        </ol>
        <p><strong>{dollars(plan.total)} estimated per person</strong>, including {dollars(plan.transport)} for transport. Finish around {plan.finish}.</p>
        <p>{plan.reason}</p>
        <p className="cv-muted">Sample times and costs. Confirm session availability, pricing, and hours with the venues.</p>
        {plan.revision && <aside className="cv-slim-result">
          <strong>Craft and start time locked</strong>
          <p>Dinner changed from {plan.revision.beforeDinner} at {plan.revision.beforeTime} to {plan.dinner.name} at {plan.dinner.start}.</p>
          <p>Estimated total changed from {dollars(plan.revision.beforeTotal)} to {dollars(plan.total)} per person.</p>
        </aside>}
        {hostReply && !data.result && !plan.cheaper && (
          <button className="cv-btn-secondary" disabled={pending} onClick={() => void propose("cheaper")}>Make dinner cheaper, keep the craft</button>
        )}
        {blocked?.version === data.version && <p role="status">{blocked.reason} {blocked.suggestion}</p>}
        <h3>Approval for version {data.publishedVersion}</h3>
        <p role="status">{data.approvals.filter((person) => person.approved).length} of {data.approvals.length} approved</p>
        <ul className="cv-travel-arrivals cv-group-arrivals">{data.approvals.map((person) => (
          <li key={person.label}><strong>{person.label}</strong><span>{person.approved ? "Approved" : "Awaiting approval"}</span></li>
        ))}</ul>
        {!data.result && <button className="cv-btn-primary" disabled={pending || data.selfApproved} onClick={() => void approve()}>
          {data.selfApproved ? "You approved this version" : `Approve version ${data.publishedVersion}`}
        </button>}
        {data.result && <p role="status"><strong>Everyone approved.</strong> Your travel view is ready.</p>}
      </>}
      {(error || status.error) && <p className="cv-banner-error" role="alert">{error || status.error}</p>}
    </section>
  );
}
