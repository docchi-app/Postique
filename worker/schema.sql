-- The only table: how many posts were saved with each template on each UTC day. Nothing about a person or a device.
CREATE TABLE IF NOT EXISTS counts (
  day TEXT NOT NULL,
  tid TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, tid)
) WITHOUT ROWID;
