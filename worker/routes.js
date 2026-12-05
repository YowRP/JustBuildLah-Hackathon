const stations = ["one-north", "Telok Ayer", "Serangoon"];
const time = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;
const lifetime = 7 * 24 * 60 * 60 * 1000;
const preferences = ["quiet_talk", "less_walking", "near_interchange", "river_or_atrium_vibe"];

const json = (body, status = 200) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store" },
});

export async function sharedMeetups(request, db) {
  const path = new URL(request.url).pathname;
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const raw = await request.text();
  if (raw.length > 12000) return json({ error: "Request too large" }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: "Invalid request" }, 400); }
  if (!body || typeof body !== "object") return json({ error: "Invalid request" }, 400);

  if (path === "/api/shared/create") {
    const { brief, labels, outingDate } = body;
    if (typeof brief !== "string" || !brief.trim() || brief.length > 500 ||
      !Array.isArray(labels) || labels.length < 1 || labels.length > 5 ||
      !labels.every(label => typeof label === "string" && label.length <= 60)) {
      return json({ error: "Enter a brief and choose one to five guests." }, 400);
    }
    if (outingDate !== undefined && (typeof outingDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(outingDate) ||
      !Number.isFinite(Date.parse(outingDate)) || new Date(outingDate).toISOString().slice(0, 10) !== outingDate)) {
      return json({ error: "Choose a valid outing date." }, 400);
    }
    const id = crypto.randomUUID();
    const host = crypto.randomUUID();
    const tokens = labels.map(() => crypto.randomUUID());
    await db.batch([
      db.prepare("INSERT INTO meetups (id,owner_token,brief,expires_at) VALUES (?,?,?,?)")
        .bind(id, host, brief.trim(), Date.now() + lifetime),
      ...labels.map((label, slot) => db.prepare("INSERT INTO meetup_guests (meetup_id,slot,token,label) VALUES (?,?,?,?)")
        .bind(id, slot, tokens[slot], label)),
      ...(outingDate ? [db.prepare("INSERT INTO meetup_outings(meetup_id,outing_date) VALUES (?,?)")
        .bind(id, outingDate)] : []),
    ]);
    return json({ id, host, tokens });
  }

  if (typeof body.id !== "string" || typeof body.token !== "string") return json({ error: "Invalid link" }, 400);
  const meetup = await db.prepare("SELECT owner_token,brief,result FROM meetups WHERE id=? AND expires_at>?")
    .bind(body.id, Date.now()).first();
  if (!meetup) return json({ error: "This link has expired or is unavailable." }, 404);
  const outing = await db.prepare("SELECT * FROM meetup_outings WHERE meetup_id=?").bind(body.id).first();
  if (path.startsWith("/api/shared/outing")) {
    return outing ? outingReview(path, body, db, meetup, outing) : json({ error: "This meetup has no outing draft." }, 404);
  }

  if (path === "/api/shared/host") {
    if (body.token !== meetup.owner_token) return json({ error: "Invalid host link" }, 403);
    const { results } = await db.prepare("SELECT slot,label,token,reply FROM meetup_guests WHERE meetup_id=? ORDER BY slot")
      .bind(body.id).all();
    return json({ brief: meetup.brief, result: meetup.result ? JSON.parse(meetup.result) : null, outing: Boolean(outing),
      guests: results.map(({ reply, ...guest }) => ({
        ...guest, replyReceived: Boolean(reply), reply: !outing && reply ? JSON.parse(reply) : null,
      })) });
  }

  if (path === "/api/shared/confirm") {
    if (outing) return json({ error: "All participants must approve the current outing version." }, 409);
    if (body.token !== meetup.owner_token) return json({ error: "Invalid host link" }, 403);
    const { venue, meetingTime, station, etas, departures } = body;
    if (typeof venue !== "string" || venue.length > 120 || !time.test(meetingTime) ||
      typeof station !== "string" || station.length > 120) return json({ error: "Invalid plan" }, 400);
    let arrivals;
    if (etas !== undefined) {
      const { results: guests } = await db.prepare("SELECT label FROM meetup_guests WHERE meetup_id=? ORDER BY slot")
        .bind(body.id).all();
      if (!Array.isArray(etas) || etas.length !== guests.length + 1 ||
        !etas.every(eta => eta === null || (typeof eta === "string" && time.test(eta)))) {
        return json({ error: "Provide one estimated arrival for each participant." }, 400);
      }
      if (departures !== undefined && (!Array.isArray(departures) || departures.length !== etas.length ||
        !departures.every((entry) => entry &&
          ((entry.leaveBy === null && entry.departureBuffer === null) ||
            (typeof entry.leaveBy === "string" && time.test(entry.leaveBy) && entry.leaveBy <= meetingTime &&
              Number.isInteger(entry.departureBuffer) && entry.departureBuffer >= 0 && entry.departureBuffer <= 5))))) {
        return json({ error: "Provide one valid departure recommendation for each participant." }, 400);
      }
      arrivals = ["Host", ...guests.map(guest => guest.label)].map((label, index) => {
        const departure = departures?.[index];
        return { label, eta: etas[index], ...(departure && {
          leaveBy: departure.leaveBy, departureBuffer: departure.departureBuffer,
        }) };
      });
    }
    const result = await db.prepare(`UPDATE meetups SET result=? WHERE id=? AND result IS NULL AND NOT EXISTS
      (SELECT 1 FROM meetup_guests WHERE meetup_id=? AND reply IS NULL)`)
      .bind(JSON.stringify({ venue, meetingTime, station, arrivals }), body.id, body.id).run();
    if (!result.meta.changes) return json({ error: "Meetup already confirmed or still waiting for guest replies." }, 409);
    return json({ ok: true });
  }

  const guest = await db.prepare("SELECT label,reply FROM meetup_guests WHERE meetup_id=? AND token=?")
    .bind(body.id, body.token).first();
  if (!guest) return json({ error: "Invalid guest link." }, 403);
  if (path === "/api/shared/guest") return json({
    label: guest.label, brief: meetup.brief, outing: Boolean(outing), reply: guest.reply ? JSON.parse(guest.reply) : null,
    result: meetup.result ? JSON.parse(meetup.result) : null,
  });
  if (path !== "/api/shared/reply") return json({ error: "Not found" }, 404);
  const payload = cleanReply(body, outing ? outingBudgets : [1800, 2000, 3000]);
  if (!payload) return json({ error: "Check your station, time and preferences." }, 400);
  const reply = JSON.stringify(payload);
  const saved = await db.prepare(`UPDATE meetup_guests SET reply=? WHERE meetup_id=? AND token=? AND
    EXISTS (SELECT 1 FROM meetups WHERE id=? AND result IS NULL)`)
    .bind(reply, body.id, body.token, body.id).run();
  if (!saved.meta.changes) return json({ error: "The organiser already confirmed this meetup." }, 409);
  return json({ ok: true });
}
