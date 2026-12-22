CREATE TABLE diary (
  owner TEXT NOT NULL,
  day TEXT NOT NULL,
  data TEXT NOT NULL,
  revision TEXT NOT NULL,
  PRIMARY KEY (owner, day)
) WITHOUT ROWID;
