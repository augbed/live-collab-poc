CREATE TABLE IF NOT EXISTS documents (
  id          UUID        PRIMARY KEY,
  name        TEXT        NOT NULL,
  content     TEXT        NOT NULL DEFAULT '',
  version     INTEGER     NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
