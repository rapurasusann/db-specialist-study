PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS reportable_questions (
 qualification_id TEXT NOT NULL, material_id TEXT NOT NULL, question_id TEXT NOT NULL,
 material_version TEXT NOT NULL DEFAULT '', accepting INTEGER NOT NULL CHECK(accepting IN (0,1)),
 PRIMARY KEY(qualification_id,material_id,question_id,material_version)
);
CREATE TABLE IF NOT EXISTS issue_groups (
 group_id TEXT PRIMARY KEY, qualification_id TEXT NOT NULL, material_id TEXT NOT NULL, question_id TEXT NOT NULL,
 category TEXT NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('new','reviewing','fixed','dismissed')),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS reports (
 report_id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, payload_hash TEXT NOT NULL,
 qualification_id TEXT NOT NULL, material_id TEXT NOT NULL, question_id TEXT NOT NULL,
 material_version TEXT NOT NULL DEFAULT '', category TEXT NOT NULL,
 reporter_hash TEXT CHECK(reporter_hash IS NULL OR length(reporter_hash)=64),
 detail TEXT NOT NULL CHECK(length(detail) BETWEEN 1 AND 2000), received_at TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewing','fixed','dismissed')),
 group_id TEXT REFERENCES issue_groups(group_id)
);
CREATE INDEX IF NOT EXISTS reports_question ON reports(qualification_id,material_id,question_id,category);
CREATE INDEX IF NOT EXISTS reports_status_time ON reports(status,received_at);
CREATE INDEX IF NOT EXISTS reports_group ON reports(group_id);
CREATE TABLE IF NOT EXISTS report_actions (
 action_id TEXT PRIMARY KEY, report_id TEXT, group_id TEXT, action TEXT NOT NULL,
 before_json TEXT, after_json TEXT, memo TEXT, admin_id TEXT NOT NULL, created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS report_revision_links (
 link_id TEXT PRIMARY KEY, report_id TEXT NOT NULL REFERENCES reports(report_id) ON DELETE CASCADE,
 material_version TEXT NOT NULL, commit_sha TEXT NOT NULL, reason TEXT NOT NULL, admin_id TEXT NOT NULL, created_at TEXT NOT NULL,
 UNIQUE(report_id,material_version,commit_sha)
);
CREATE INDEX IF NOT EXISTS report_revision_report ON report_revision_links(report_id);

CREATE INDEX IF NOT EXISTS reports_group_reporter ON reports(group_id,material_version,reporter_hash);
