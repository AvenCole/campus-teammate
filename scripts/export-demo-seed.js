import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { openDatabase } from "../server/db.js";
import { seedDatabase, DEMO_PASSWORD } from "../server/seed.js";
import { CHECKLIST_ITEMS, COMPETITIONS, GRADES, ROLES, SKILLS } from "../server/constants.js";

const db = openDatabase(":memory:");
seedDatabase(db);

const parse = (t) => JSON.parse(t || "[]");

const users = db.prepare("SELECT * FROM users ORDER BY id").all().map((u) => ({
  id: Number(u.id),
  username: u.username,
  displayName: u.display_name,
  college: u.college,
  major: u.major,
  grade: u.grade,
  roles: parse(u.roles_json),
  skills: parse(u.skills_json),
  competitions: parse(u.competitions_json),
  weeklyHours: Number(u.weekly_hours),
  bio: u.bio,
  contact: u.contact,
  createdAt: u.created_at,
}));

const projects = db.prepare("SELECT * FROM projects ORDER BY id").all().map((p) => ({
  id: Number(p.id),
  ownerId: Number(p.owner_id),
  title: p.title,
  tagline: p.tagline,
  competition: p.competition,
  description: p.description,
  rolesNeeded: parse(p.roles_needed_json),
  skillsNeeded: parse(p.skills_needed_json),
  weeklyHours: Number(p.weekly_hours),
  teamSize: Number(p.team_size),
  deadline: p.deadline,
  status: p.status,
  contact: p.contact,
  checklist: parse(p.checklist_json),
  createdAt: p.created_at,
}));

const members = db.prepare("SELECT * FROM members ORDER BY id").all().map((m) => ({
  id: Number(m.id),
  projectId: Number(m.project_id),
  userId: Number(m.user_id),
  role: m.role,
  joinedAt: m.joined_at,
}));

const applications = db.prepare("SELECT * FROM applications ORDER BY id").all().map((a) => ({
  id: Number(a.id),
  projectId: Number(a.project_id),
  userId: Number(a.user_id),
  role: a.role,
  message: a.message,
  weeklyHours: Number(a.weekly_hours),
  status: a.status,
  createdAt: a.created_at,
  decidedAt: a.decided_at,
}));

const out = {
  meta: {
    competitions: COMPETITIONS,
    roles: ROLES,
    skills: SKILLS,
    grades: GRADES,
    checklistItems: CHECKLIST_ITEMS,
    demo: { username: "linxi", password: DEMO_PASSWORD },
  },
  users,
  projects,
  members,
  applications,
};

const target = path.resolve("apps/web/src/demo/seed.json");
mkdirSync(path.dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify(out, null, 2), "utf8");
console.log("written", target, { users: users.length, projects: projects.length, applications: applications.length });
db.close();
