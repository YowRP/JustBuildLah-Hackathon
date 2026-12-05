CREATE TABLE meetup_outings (
  meetup_id TEXT PRIMARY KEY REFERENCES meetups(id) ON DELETE CASCADE,
  outing_date TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  published_version INTEGER NOT NULL DEFAULT 0,
  proposal TEXT,
  approvals TEXT NOT NULL DEFAULT '{}'
);
--> statement-breakpoint
CREATE TRIGGER invalidate_outing_after_reply
AFTER UPDATE OF reply ON meetup_guests
WHEN OLD.reply IS NOT NEW.reply
BEGIN
  UPDATE meetup_outings
  SET version = version + 1, proposal = NULL, approvals = '{}'
  WHERE meetup_id = NEW.meetup_id;
END;
