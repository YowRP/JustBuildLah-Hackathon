CREATE TABLE meetups (
  id TEXT PRIMARY KEY,
  owner_token TEXT NOT NULL,
  brief TEXT NOT NULL,
  result TEXT,
  expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE meetup_guests (
  meetup_id TEXT NOT NULL REFERENCES meetups(id) ON DELETE CASCADE,
  slot INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  reply TEXT,
  PRIMARY KEY (meetup_id, slot)
);
