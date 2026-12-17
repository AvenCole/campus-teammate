import { writeFileSync } from "node:fs";
import { openDatabase } from "../../server/db.js";
import { seedDatabase } from "../../server/seed.js";
import { computeMatch } from "../../server/match.js";
const db = openDatabase(":memory:");
seedDatabase(db);
const users = db.prepare("SELECT * FROM users").all();
const projects = db.prepare("SELECT * FROM projects ORDER BY id").all();
const apps = db.prepare("SELECT * FROM applications").all();
const members = db.prepare("SELECT * FROM members").all();
const linxi = users.find(u => u.username === "linxi");
const p = (t) => JSON.parse(t || "[]");
const roleCounts = {};
const compCounts = {};
const skillCounts = {};
for (const pr of projects) {
  compCounts[pr.competition] = (compCounts[pr.competition] || 0) + 1;
  for (const r of p(pr.roles_needed_json)) roleCounts[r] = (roleCounts[r] || 0) + 1;
  for (const s of p(pr.skills_needed_json)) skillCounts[s] = (skillCounts[s] || 0) + 1;
}
const matches = projects.filter(pr => pr.owner_id !== linxi.id).map(pr => {
  const m = computeMatch(linxi, pr);
  return { id: pr.id, title: pr.title.split("——")[0], competition: pr.competition, score: m ? m.score : null, reasons: m ? m.reasons : [] };
});
const pendingByProject = {};
for (const a of apps) if (a.status === "pending") pendingByProject[a.project_id] = (pendingByProject[a.project_id] || 0) + 1;
const out = {
  counts: {
    users: users.length, projects: projects.length, applications: apps.length,
    pending: apps.filter(a => a.status === "pending").length,
    rejected: apps.filter(a => a.status === "rejected").length,
    accepted: apps.filter(a => a.status === "accepted").length,
    members: members.length,
    teams: new Set(members.filter(m => m.role !== "项目发起人").map(m => m.project_id)).size,
    checklists: projects.reduce((s, pr) => s + p(pr.checklist_json).filter(i => i.done).length, 0),
    checklistTotal: projects.reduce((s, pr) => s + p(pr.checklist_json).length, 0),
  },
  roleCounts, compCounts, skillCounts, matches,
  linxiProfile: { roles: p(linxi.roles_json), skills: p(linxi.skills_json), competitions: p(linxi.competitions_json), weeklyHours: linxi.weekly_hours },
};
writeFileSync("tools/report/stats.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out.counts));
console.log("roleCounts", roleCounts);
console.log("matches", matches.map(m => `${m.id}:${m.title}:${m.score}`).join(" | "));
db.close();

