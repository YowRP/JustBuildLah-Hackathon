const outingBudgets = [4500, 5500, 6500];
const outingAnchor = "venue-plaza-sing";

const craft = {
  name: "Guided art jamming",
  place: "Visual Arts Centre · Dhoby Ghaut Green",
  minutes: 75, cost: 3500,
  source: "https://visualartscentre.sg/frequently-asked-questions/",
};
const meals = {
  original: {
    name: "Pizza and shared sides", place: "PM+ by Pizza Maru · Plaza Singapura", walk: 8, minutes: 35, cost: 1600,
    source: "https://www.capitaland.com/sg/malls/plazasingapura/en/stores/pm-by-pizza-maruchegobyseoulyummy.html",
  },
  cheaper: {
    name: "Food hall dinner", place: "The Food Place · Plaza Singapura", walk: 11, minutes: 30, cost: 900,
    source: "https://www.capitaland.com/sg/en/shop/malls/discover/curated-for-you/participating-stores.html",
  },
};
const tripAllowance = 250;

function tryOuting(people, mode, lockedStart) {
  const venue = DEMO_VENUES.find((entry) => entry.id === outingAnchor);
  const costs = meals[mode];
  const total = craft.cost + costs.cost + tripAllowance;
  if (people.some((person) => person.maxBudgetCents < total)) {
    const canTryCheaper = mode === "original" && people.every(
      (person) => person.maxBudgetCents >= craft.cost + meals.cheaper.cost + tripAllowance,
    );
    return { reason: "The estimated itinerary exceeds someone’s budget.", suggestion: canTryCheaper
      ? "Try the cheaper dinner while keeping the craft." : "Ask the group whether to choose another activity.",
      canTryCheaper };
  }
  const trips = people.map((person) => {
    const duration = getJourneyForParticipant(venue, person).normalMinutes;
    return { duration, earliest: parseTimeMinutes(person.availabilityStart) };
  });
  const firstArrival = Math.max(...trips.map((trip) => trip.earliest + trip.duration));
  const start = lockedStart === undefined ? Math.ceil(firstArrival / 15) * 15 : parseTimeMinutes(lockedStart);
  const dinner = start + craft.minutes + costs.walk;
  const finish = dinner + costs.minutes;
  if (start < firstArrival || finish >= 1440 || people.some((person) => parseTimeMinutes(person.availabilityEnd) < finish)) {
    return { reason: "The sample craft and dinner don’t fit everyone’s travel and availability.",
      suggestion: "Ask whether anyone can leave earlier or stay later, then have them update their own reply." };
  }
  const craftStart = formatMinutesToHHMM(start);
  const plan = {
    activity: { ...craft, start: craftStart },
    dinner: { ...costs, start: formatMinutesToHHMM(dinner) },
    finish: formatMinutesToHHMM(finish), total, transport: tripAllowance,
    reason: people.some((person) => person.preference === "quiet_talk")
      ? "A guided, hands-on painting session gives the group something to do together. A quieter setting was requested, so confirm the session’s noise level with the studio."
      : "The group gets a hands-on painting activity and a meal within walking distance of the same MRT interchange.",
  };
  const arrivals = people.map((person, index) => {
    const { earliest, duration } = trips[index];
    const leave = Math.max(earliest, start - duration - 5);
    return { label: person.name, eta: formatMinutesToHHMM(earliest + duration),
      leaveBy: formatMinutesToHHMM(leave), departureBuffer: start - duration - leave };
  });
  return { plan, travel: { venue: "Dhoby Ghaut MRT Exit A", venueId: outingAnchor,
    meetingTime: craftStart, station: venue.mrtStation, arrivals } };
}

function cleanReply(body, budgets) {
  const { startingArea, availabilityStart, availabilityEnd, preference, maxBudgetCents } = body;
  if (!stations.includes(startingArea) || typeof availabilityStart !== "string" ||
    typeof availabilityEnd !== "string" || !time.test(availabilityStart) || !time.test(availabilityEnd) ||
    availabilityStart >= availabilityEnd || !["", ...preferences].includes(preference) ||
    !budgets.includes(maxBudgetCents)) return null;
  return { startingArea, availabilityStart, availabilityEnd, preference, maxBudgetCents };
}

async function outingReview(path, body, db, meetup, outing) {
  const isHost = body.token === meetup.owner_token;
  const { results: guests } = await db.prepare("SELECT slot,label,token,reply FROM meetup_guests WHERE meetup_id=? ORDER BY slot")
    .bind(body.id).all();
  const self = isHost ? "host" : guests.find((guest) => guest.token === body.token);
  if (!self) return json({ error: "Invalid meetup link." }, 403);
  const key = isHost ? "host" : "guest" + self.slot;
  const proposal = outing.proposal ? JSON.parse(outing.proposal) : null;
  const votes = JSON.parse(outing.approvals);
  if (path === "/api/shared/outing") {
    return json({ date: outing.outing_date, version: outing.version, publishedVersion: outing.published_version, proposal: proposal?.plan ?? null,
      approvals: ["Host", ...guests.map((guest) => guest.label)].map((label, index) => ({
        label, approved: Boolean(votes[index === 0 ? "host" : "guest" + guests[index - 1].slot]),
      })),
      selfApproved: Boolean(votes[key]), everyoneReplied: guests.every((guest) => guest.reply),
      result: meetup.result ? JSON.parse(meetup.result) : null });
  }
  if (meetup.result || !Number.isSafeInteger(body.version) || body.version !== outing.version) {
    return json({ error: "The plan changed. Refresh before reviewing it." }, 409);
  }
  if (path === "/api/shared/outing-propose") {
    if (!isHost) return json({ error: "Only the host can publish a draft for review." }, 403);
    if (body.mode !== "original" && body.mode !== "cheaper") return json({ error: "Unsupported revision." }, 400);
    const host = cleanReply(body.reply ?? {}, outingBudgets);
    if (!host || guests.some((guest) => !guest.reply)) return json({ error: "Wait for every participant’s reply." }, 400);
    const people = [{ ...host, id: "host", name: "Host" }, ...guests.map((guest) => ({
      ...JSON.parse(guest.reply), id: "guest" + guest.slot, name: guest.label,
    }))];
    const option = tryOuting(people, body.mode, body.mode === "cheaper" ? proposal?.plan.activity.start : undefined);
    if (!option.plan) return json({ ok: true, blocked: option });
    const nextPlan = { ...option.plan, revision: body.mode === "cheaper" && proposal ? {
      beforeDinner: proposal.plan.dinner.name, beforeTime: proposal.plan.dinner.start, beforeTotal: proposal.plan.total,
    } : null, cheaper: body.mode === "cheaper" };
    const updated = await db.prepare(`UPDATE meetup_outings SET version=version+1,published_version=published_version+1,proposal=?,approvals='{}'
      WHERE meetup_id=? AND version=? AND EXISTS (SELECT 1 FROM meetups WHERE id=? AND result IS NULL)`)
      .bind(JSON.stringify({ plan: nextPlan, travel: option.travel }), body.id, body.version, body.id).run();
    if (!updated.meta.changes) return json({ error: "A reply changed. Refresh before proposing again." }, 409);
    return json({ ok: true });
  }
  if (path !== "/api/shared/outing-approve" || !proposal) return json({ error: "No current proposal." }, 409);
  const [approved] = await db.batch([
    db.prepare(`UPDATE meetup_outings SET approvals=json_set(approvals,?,1)
      WHERE meetup_id=? AND version=? AND proposal IS NOT NULL AND EXISTS (SELECT 1 FROM meetups WHERE id=? AND result IS NULL)`)
      .bind("$." + key, body.id, body.version, body.id),
    db.prepare(`UPDATE meetups SET result=?
      WHERE id=? AND result IS NULL AND EXISTS (
        SELECT 1 FROM meetup_outings WHERE meetup_id=? AND version=?
        AND (SELECT COUNT(*) FROM json_each(approvals))=?)`)
      .bind(JSON.stringify(proposal.travel), body.id, body.id, body.version, guests.length + 1),
  ]);
  if (!approved.meta.changes) return json({ error: "The plan changed. Refresh before approving it." }, 409);
  return json({ ok: true });
}
