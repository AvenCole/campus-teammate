import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { seedDatabase, DEMO_PASSWORD } from "./seed.js";
import {
  clearSession,
  createSession,
  getSessionUser,
  hashPassword,
  verifyPassword,
} from "./auth.js";
import { CHECKLIST_ITEMS, COMPETITIONS, GRADES, ROLES, SKILLS } from "./constants.js";
import { computeMatch, safeParse } from "./match.js";

// 静态目录仅在本地 Node.js 完整版中需要；Worker 环境由平台托管静态资源。

const ok = (res, data, status = 200) => res.status(status).json({ ok: true, data });
const fail = (res, error, status = 400) => res.status(status).json({ ok: false, error });

function cleanString(value, max = 2000) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function parseJsonArray(text) {
  return safeParse(text, []);
}

export function createApp(db, { seed = true, secureCookie = process.env.COOKIE_SECURE === "true", serveStatic = true } = {}) {
  if (!db) throw new Error("createApp(db) 需要传入数据库实例");
  if (seed) {
    const count = Number(db.prepare("SELECT COUNT(*) AS c FROM users").get().c);
    if (count === 0) seedDatabase(db);
  }

  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "120kb" }));

  // 可选跨域（用于前端静态托管在独立域名时访问 API）
  const allowedOrigins = (process.env.CORS_ORIGIN || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && (allowedOrigins.includes("*") || allowedOrigins.includes(origin))) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      if (req.method === "OPTIONS") return res.status(204).end();
    }
    next();
  });

  app.use((req, _res, next) => {
    req.user = getSessionUser(db, req);
    next();
  });

  // ---------------- serializers ----------------
  function serializeUser(row, { includeContact = false } = {}) {
    return {
      id: Number(row.id),
      username: row.username,
      displayName: row.display_name,
      college: row.college,
      major: row.major,
      grade: row.grade,
      roles: parseJsonArray(row.roles_json),
      skills: parseJsonArray(row.skills_json),
      competitions: parseJsonArray(row.competitions_json),
      weeklyHours: Number(row.weekly_hours || 0),
      bio: row.bio || "",
      ...(includeContact ? { contact: row.contact || "" } : {}),
      createdAt: row.created_at,
    };
  }

  function getUserById(id) {
    return db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  }

  function publicMember(row) {
    return {
      userId: Number(row.user_id ?? row.id),
      displayName: row.display_name,
      college: row.college,
      major: row.major,
      grade: row.grade,
      roles: parseJsonArray(row.roles_json),
      skills: parseJsonArray(row.skills_json),
      role: row.role || "项目发起人",
      joinedAt: row.joined_at || row.created_at || "",
    };
  }

  function getMembers(projectId) {
    return db
      .prepare(
        `SELECT m.user_id, m.role, m.joined_at, u.display_name, u.college, u.major, u.grade, u.roles_json, u.skills_json
         FROM members m JOIN users u ON u.id = m.user_id
         WHERE m.project_id = ?
         ORDER BY CASE WHEN m.role = '项目发起人' THEN 0 ELSE 1 END, m.id ASC`,
      )
      .all(projectId)
      .map(publicMember);
  }

  function serializeProject(row, viewer, { detail = false } = {}) {
    const owner = getUserById(row.owner_id);
    const members = getMembers(row.id);
    const viewerId = viewer ? Number(viewer.id) : null;
    const isOwner = viewerId === Number(row.owner_id);
    const membership = viewerId
      ? db.prepare("SELECT * FROM members WHERE project_id = ? AND user_id = ?").get(row.id, viewerId)
      : null;
    const app = viewerId
      ? db.prepare("SELECT * FROM applications WHERE project_id = ? AND user_id = ?").get(row.id, viewerId)
      : null;
    const canSeeContact = Boolean(isOwner || membership);
    const pendingCount = Number(
      db.prepare("SELECT COUNT(*) AS c FROM applications WHERE project_id = ? AND status = 'pending'").get(row.id).c,
    );
    const checklist = parseJsonArray(row.checklist_json).map((item) => ({ ...item, done: Boolean(item.done) }));

    const base = {
      id: Number(row.id),
      title: row.title,
      tagline: row.tagline,
      competition: row.competition,
      description: row.description,
      rolesNeeded: parseJsonArray(row.roles_needed_json),
      skillsNeeded: parseJsonArray(row.skills_needed_json),
      weeklyHours: Number(row.weekly_hours),
      teamSize: Number(row.team_size),
      deadline: row.deadline,
      status: row.status,
      createdAt: row.created_at,
      owner: {
        id: Number(owner.id),
        displayName: owner.display_name,
        college: owner.college,
        major: owner.major,
        grade: owner.grade,
      },
      members,
      membersCount: members.length,
      pendingCount,
      isOwner,
      isMember: Boolean(membership),
      appliedStatus: app ? app.status : null,
      contact: canSeeContact ? row.contact : null,
      checklist,
      isFull: members.length >= Number(row.team_size),
      match: viewerId && !isOwner ? computeMatch(viewer, row) : null,
    };

    if (detail) {
      if (isOwner) {
        const applications = db
          .prepare(
            `SELECT a.*, u.display_name, u.college, u.major, u.grade, u.roles_json, u.skills_json, u.bio, u.contact
             FROM applications a JOIN users u ON u.id = a.user_id
             WHERE a.project_id = ? ORDER BY CASE a.status WHEN 'pending' THEN 0 ELSE 1 END, a.created_at DESC`,
          )
          .all(row.id)
          .map((a) => ({
            id: Number(a.id),
            role: a.role,
            message: a.message,
            weeklyHours: Number(a.weekly_hours),
            status: a.status,
            createdAt: a.created_at,
            decidedAt: a.decided_at,
            applicant: {
              id: Number(a.user_id),
              displayName: a.display_name,
              college: a.college,
              major: a.major,
              grade: a.grade,
              roles: parseJsonArray(a.roles_json),
              skills: parseJsonArray(a.skills_json),
              bio: a.bio,
              contact: a.contact,
            },
          }));
        base.applications = applications;
      } else {
        base.applications = undefined;
      }
    }
    return base;
  }

  function getProjectRow(id) {
    return db.prepare("SELECT * FROM projects WHERE id = ?").get(Number(id));
  }

  function wrap(handler) {
    return (req, res) => {
      try {
        handler(req, res);
      } catch (error) {
        console.error(error);
        fail(res, error?.message || "服务器开小差了，请稍后再试", 500);
      }
    };
  }

  // ---------------- meta & stats ----------------
  app.get("/api/health", (_req, res) => ok(res, { status: "up", time: new Date().toISOString() }));

  app.get(
    "/api/meta",
    wrap((_req, res) => {
      ok(res, {
        competitions: COMPETITIONS,
        roles: ROLES,
        skills: SKILLS,
        grades: GRADES,
        checklistItems: CHECKLIST_ITEMS,
        demo: { username: "linxi", password: DEMO_PASSWORD },
      });
    }),
  );

  app.get(
    "/api/stats",
    wrap((req, res) => {
      const totalProjects = Number(db.prepare("SELECT COUNT(*) AS c FROM projects").get().c);
      const openProjects = Number(db.prepare("SELECT COUNT(*) AS c FROM projects WHERE status = 'open'").get().c);
      const students = Number(db.prepare("SELECT COUNT(*) AS c FROM users").get().c);
      const teams = Number(
        db.prepare("SELECT COUNT(DISTINCT project_id) AS c FROM members WHERE role != '项目发起人'").get().c,
      );
      const pending = Number(db.prepare("SELECT COUNT(*) AS c FROM applications WHERE status = 'pending'").get().c);
      const totalMembers = Number(db.prepare("SELECT COUNT(*) AS c FROM members").get().c);
      ok(res, { totalProjects, openProjects, students, teams, pendingApplications: pending, totalMembers, loggedIn: Boolean(req.user) });
    }),
  );

  // ---------------- auth ----------------
  app.post(
    "/api/auth/register",
    wrap((req, res) => {
      const username = cleanString(req.body?.username, 20);
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      const displayName = cleanString(req.body?.displayName, 20);
      if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return fail(res, "用户名需为 3—20 位字母、数字或下划线");
      if (password.length < 6 || password.length > 72) return fail(res, "密码长度需为 6—72 位");
      if (!displayName || displayName.length > 20) return fail(res, "请填写 1—20 字的昵称");
      const exists = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
      if (exists) return fail(res, "该用户名已被注册，换一个试试", 409);
      const info = db
        .prepare(
          `INSERT INTO users (username, password_hash, display_name, created_at) VALUES (?, ?, ?, ?)`,
        )
        .run(username, hashPassword(password), displayName, new Date().toISOString());
      const user = getUserById(Number(info.lastInsertRowid));
      createSession(db, Number(user.id), res, secureCookie);
      ok(res, { user: serializeUser(user, { includeContact: true }) }, 201);
    }),
  );

  app.post(
    "/api/auth/login",
    wrap((req, res) => {
      const username = cleanString(req.body?.username, 40);
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      if (!username || !password) return fail(res, "请输入用户名和密码");
      const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username);
      if (!user || !verifyPassword(password, user.password_hash)) return fail(res, "用户名或密码不对", 401);
      createSession(db, Number(user.id), res, secureCookie);
      ok(res, { user: serializeUser(user, { includeContact: true }) });
    }),
  );

  app.post(
    "/api/auth/logout",
    wrap((req, res) => {
      clearSession(db, req, res);
      ok(res, { loggedOut: true });
    }),
  );

  app.get(
    "/api/auth/me",
    wrap((req, res) => {
      ok(res, { user: req.user ? serializeUser(req.user, { includeContact: true }) : null });
    }),
  );

  // ---------------- profile ----------------
  app.put(
    "/api/profile",
    wrap((req, res) => {
      if (!req.user) return fail(res, "请先登录", 401);
      const body = req.body || {};
      const displayName = body.displayName !== undefined ? cleanString(body.displayName, 20) : req.user.display_name;
      if (!displayName) return fail(res, "昵称不能为空");
      const college = body.college !== undefined ? cleanString(body.college, 30) : req.user.college;
      const major = body.major !== undefined ? cleanString(body.major, 30) : req.user.major;
      const grade = body.grade !== undefined ? cleanString(body.grade, 10) : req.user.grade;
      if (grade && !GRADES.includes(grade)) return fail(res, "年级不在可选范围内");
      const roles = body.roles !== undefined ? body.roles : parseJsonArray(req.user.roles_json);
      const skills = body.skills !== undefined ? body.skills : parseJsonArray(req.user.skills_json);
      const competitions = body.competitions !== undefined ? body.competitions : parseJsonArray(req.user.competitions_json);
      if (!isStringArray(roles ?? []) || (roles ?? []).length > 4 || (roles ?? []).some((r) => !ROLES.includes(r))) {
        return fail(res, "擅长角色最多选 4 项，且须在可选范围内");
      }
      if (!isStringArray(skills ?? []) || (skills ?? []).length > 8 || (skills ?? []).some((s) => !SKILLS.includes(s))) {
        return fail(res, "技能标签最多选 8 项，且须在可选范围内");
      }
      if (
        !isStringArray(competitions ?? []) ||
        (competitions ?? []).length > 6 ||
        (competitions ?? []).some((c) => !COMPETITIONS.includes(c))
      ) {
        return fail(res, "目标赛事选择有误");
      }
      const weeklyHours = body.weeklyHours !== undefined ? Number(body.weeklyHours) : Number(req.user.weekly_hours);
      if (!Number.isInteger(weeklyHours) || weeklyHours < 0 || weeklyHours > 60) return fail(res, "每周可投入时间需为 0—60 的整数");
      const bio = body.bio !== undefined ? cleanString(body.bio, 300) : req.user.bio;
      const contact = body.contact !== undefined ? cleanString(body.contact, 60) : req.user.contact;

      db.prepare(
        `UPDATE users SET display_name=?, college=?, major=?, grade=?, roles_json=?, skills_json=?, competitions_json=?, weekly_hours=?, bio=?, contact=? WHERE id=?`,
      ).run(
        displayName,
        college,
        major,
        grade,
        JSON.stringify(roles ?? []),
        JSON.stringify(skills ?? []),
        JSON.stringify(competitions ?? []),
        weeklyHours,
        bio,
        contact,
        Number(req.user.id),
      );
      const updated = getUserById(Number(req.user.id));
      ok(res, { user: serializeUser(updated, { includeContact: true }) });
    }),
  );

  // ---------------- projects ----------------
  app.get(
    "/api/projects",
    wrap((req, res) => {
      const { competition = "", role = "", keyword = "", sort = "new", status = "open" } = req.query;
      let rows = db.prepare("SELECT * FROM projects ORDER BY created_at DESC").all();
      if (status && status !== "all") rows = rows.filter((row) => row.status === status);
      const viewer = req.user;
      let items = rows.map((row) => serializeProject(row, viewer));
      if (competition) items = items.filter((item) => item.competition === competition);
      if (role) items = items.filter((item) => item.rolesNeeded.includes(role));
      const kw = String(keyword).trim().toLowerCase();
      if (kw) {
        items = items.filter((item) =>
          [item.title, item.tagline, item.description, item.competition, item.owner.displayName, item.owner.college, ...item.rolesNeeded, ...item.skillsNeeded]
            .join(" ")
            .toLowerCase()
            .includes(kw),
        );
      }
      if (sort === "match") {
        items.sort((a, b) => (b.match?.score ?? -1) - (a.match?.score ?? -1) || Date.parse(b.createdAt) - Date.parse(a.createdAt));
      } else if (sort === "deadline") {
        items.sort((a, b) => String(a.deadline || "9999").localeCompare(String(b.deadline || "9999")));
      } else {
        items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      }
      ok(res, { items, total: items.length });
    }),
  );

  app.get(
    "/api/projects/:id",
    wrap((req, res) => {
      const row = getProjectRow(req.params.id);
      if (!row) return fail(res, "项目不存在或已下线", 404);
      ok(res, { project: serializeProject(row, req.user, { detail: true }) });
    }),
  );

  function validateProjectBody(body, { partial = false } = {}) {
    const errors = [];
    const data = {};
    const fields = [
      ["title", 4, 60, "项目名称需为 4—60 个字"],
      ["tagline", 4, 80, "一句话介绍需为 4—80 个字"],
      ["description", 20, 2000, "项目介绍需为 20—2000 个字"],
      ["contact", 2, 60, "请填写方便通过的队友联系你的方式（2—60 字）"],
      ["deadline", 0, 10, "截止日期格式有误"],
    ];
    for (const [key, min, max, message] of fields) {
      if (body[key] === undefined) {
        if (!partial) errors.push(`缺少字段：${key}`);
        continue;
      }
      const value = cleanString(body[key], max + 1);
      if (key === "deadline" && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) errors.push("截止日期格式应为 YYYY-MM-DD");
      else if (value.length < min || value.length > max) errors.push(message);
      data[key] = value;
    }
    if (body.competition !== undefined) {
      if (!COMPETITIONS.includes(body.competition)) errors.push("请选择有效的赛事");
      else data.competition = body.competition;
    } else if (!partial) errors.push("请选择目标赛事");
    if (body.rolesNeeded !== undefined) {
      if (!isStringArray(body.rolesNeeded) || body.rolesNeeded.length < 1 || body.rolesNeeded.length > 4 || body.rolesNeeded.some((r) => !ROLES.includes(r)))
        errors.push("所需角色请选择 1—4 项");
      else data.roles_needed_json = JSON.stringify([...new Set(body.rolesNeeded)]);
    } else if (!partial) errors.push("请至少选择一个所需角色");
    if (body.skillsNeeded !== undefined) {
      if (!isStringArray(body.skillsNeeded) || body.skillsNeeded.length > 4 || body.skillsNeeded.some((s) => !SKILLS.includes(s)))
        errors.push("期望技能最多选 4 项");
      else data.skills_needed_json = JSON.stringify([...new Set(body.skillsNeeded)]);
    } else if (!partial) data.skills_needed_json = "[]";
    if (body.weeklyHours !== undefined) {
      const n = Number(body.weeklyHours);
      if (!Number.isInteger(n) || n < 1 || n > 40) errors.push("每周投入需为 1—40 小时的整数");
      else data.weekly_hours = n;
    } else if (!partial) errors.push("请填写每周预计投入时间");
    if (body.teamSize !== undefined) {
      const n = Number(body.teamSize);
      if (!Number.isInteger(n) || n < 2 || n > 10) errors.push("团队规模需为 2—10 人");
      else data.team_size = n;
    } else if (!partial) errors.push("请填写团队规模");
    if (body.status !== undefined && body.status !== undefined) {
      if (!["open", "closed"].includes(body.status)) errors.push("状态有误");
      else data.status = body.status;
    }
    return { errors, data };
  }

  app.post(
    "/api/projects",
    wrap((req, res) => {
      if (!req.user) return fail(res, "请先登录", 401);
      const { errors, data } = validateProjectBody(req.body || {});
      if (errors.length) return fail(res, errors[0]);
      const now = new Date().toISOString();
      const checklist = JSON.stringify(CHECKLIST_ITEMS.map((item) => ({ ...item, done: false })));
      const info = db
        .prepare(
          `INSERT INTO projects (owner_id, title, tagline, competition, description, roles_needed_json, skills_needed_json, weekly_hours, team_size, deadline, status, contact, checklist_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`,
        )
        .run(
          Number(req.user.id),
          data.title,
          data.tagline,
          data.competition,
          data.description,
          data.roles_needed_json,
          data.skills_needed_json,
          data.weekly_hours,
          data.team_size,
          data.deadline || "",
          data.contact,
          checklist,
          now,
        );
      const projectId = Number(info.lastInsertRowid);
      db.prepare("INSERT INTO members (project_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)").run(
        projectId,
        Number(req.user.id),
        "项目发起人",
        now,
      );
      const row = getProjectRow(projectId);
      ok(res, { project: serializeProject(row, req.user, { detail: true }) }, 201);
    }),
  );

  app.put(
    "/api/projects/:id",
    wrap((req, res) => {
      if (!req.user) return fail(res, "请先登录", 401);
      const row = getProjectRow(req.params.id);
      if (!row) return fail(res, "项目不存在", 404);
      if (Number(row.owner_id) !== Number(req.user.id)) return fail(res, "只有项目发起人可以修改", 403);
      const { errors, data } = validateProjectBody(req.body || {}, { partial: true });
      if (errors.length) return fail(res, errors[0]);
      const keys = Object.keys(data);
      if (keys.length === 0) return fail(res, "没有需要修改的内容");
      const teamSize = data.team_size ?? Number(row.team_size);
      const memberCount = Number(db.prepare("SELECT COUNT(*) AS c FROM members WHERE project_id = ?").get(row.id).c);
      if (teamSize < memberCount) return fail(res, `团队规模不能小于当前成员数（${memberCount} 人）`);
      const setSql = keys.map((key) => `${key} = ?`).join(", ");
      const values = keys.map((key) => data[key]);
      db.prepare(`UPDATE projects SET ${setSql} WHERE id = ?`).run(...values, Number(row.id));
      ok(res, { project: serializeProject(getProjectRow(row.id), req.user, { detail: true }) });
    }),
  );

  app.patch(
    "/api/projects/:id/status",
    wrap((req, res) => {
      if (!req.user) return fail(res, "请先登录", 401);
      const row = getProjectRow(req.params.id);
      if (!row) return fail(res, "项目不存在", 404);
      if (Number(row.owner_id) !== Number(req.user.id)) return fail(res, "只有项目发起人可以操作", 403);
      const status = req.body?.status;
      if (!["open", "closed"].includes(status)) return fail(res, "状态有误");
      db.prepare("UPDATE projects SET status = ? WHERE id = ?").run(status, Number(row.id));
      ok(res, { project: serializeProject(getProjectRow(row.id), req.user, { detail: true }) });
    }),
  );

  app.put(
    "/api/projects/:id/checklist",
    wrap((req, res) => {
      if (!req.user) return fail(res, "请先登录", 401);
      const row = getProjectRow(req.params.id);
      if (!row) return fail(res, "项目不存在", 404);
      const isMember = db.prepare("SELECT 1 AS x FROM members WHERE project_id = ? AND user_id = ?").get(row.id, Number(req.user.id));
      if (!isMember) return fail(res, "只有团队成员可以勾选组队清单", 403);
      const { key, done } = req.body || {};
      if (typeof key !== "string" || typeof done !== "boolean") return fail(res, "参数有误");
      const items = parseJsonArray(row.checklist_json);
      const target = items.find((item) => item.key === key);
      if (!target) return fail(res, "清单项不存在");
      target.done = done;
      db.prepare("UPDATE projects SET checklist_json = ? WHERE id = ?").run(JSON.stringify(items), Number(row.id));
      ok(res, { project: serializeProject(getProjectRow(row.id), req.user, { detail: true }) });
    }),
  );

  // ---------------- applications ----------------
  app.post(
    "/api/projects/:id/apply",
    wrap((req, res) => {
      if (!req.user) return fail(res, "请先登录", 401);
      const row = getProjectRow(req.params.id);
      if (!row) return fail(res, "项目不存在", 404);
      const viewerId = Number(req.user.id);
      if (Number(row.owner_id) === viewerId) return fail(res, "你是项目发起人，不用申请自己的项目");
      if (row.status !== "open") return fail(res, "该项目已停止招募");
      const role = cleanString(req.body?.role, 20);
      const needed = parseJsonArray(row.roles_needed_json);
      if (!needed.includes(role)) return fail(res, "请选择项目正在招募的角色");
      const message = cleanString(req.body?.message, 300);
      if (message.length < 5 || message.length > 300) return fail(res, "自我介绍需为 5—300 个字，说清你能做什么");
      const weeklyHours = Number(req.body?.weeklyHours || 0);
      if (!Number.isInteger(weeklyHours) || weeklyHours < 0 || weeklyHours > 60) return fail(res, "每周可投入时间需为 0—60 的整数");
      const member = db.prepare("SELECT 1 AS x FROM members WHERE project_id = ? AND user_id = ?").get(row.id, viewerId);
      if (member) return fail(res, "你已经是该项目成员");
      const existing = db.prepare("SELECT * FROM applications WHERE project_id = ? AND user_id = ?").get(row.id, viewerId);
      if (existing) return fail(res, existing.status === "pending" ? "你的申请正在等待发起人处理" : "你已经申请过该项目，不能重复申请");
      const memberCount = Number(db.prepare("SELECT COUNT(*) AS c FROM members WHERE project_id = ?").get(row.id).c);
      if (memberCount >= Number(row.team_size)) return fail(res, "团队人数已满");
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO applications (project_id, user_id, role, message, weekly_hours, status, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
      ).run(row.id, viewerId, role, message, weeklyHours, now);
      ok(res, { project: serializeProject(getProjectRow(row.id), req.user, { detail: true }) }, 201);
    }),
  );

  app.patch(
    "/api/applications/:id",
    wrap((req, res) => {
      if (!req.user) return fail(res, "请先登录", 401);
      const appRow = db.prepare("SELECT * FROM applications WHERE id = ?").get(Number(req.params.id));
      if (!appRow) return fail(res, "申请不存在", 404);
      const project = getProjectRow(appRow.project_id);
      if (!project) return fail(res, "项目不存在", 404);
      if (Number(project.owner_id) !== Number(req.user.id)) return fail(res, "只有项目发起人可以处理申请", 403);
      if (appRow.status !== "pending") return fail(res, "该申请已处理过");
      const action = req.body?.action;
      if (!["accept", "reject"].includes(action)) return fail(res, "操作有误");
      if (action === "accept") {
        if (project.status !== "open") return fail(res, "项目已关闭招募");
        const memberCount = Number(db.prepare("SELECT COUNT(*) AS c FROM members WHERE project_id = ?").get(project.id).c);
        if (memberCount >= Number(project.team_size)) return fail(res, "团队人数已满，无法继续通过");
        const exists = db.prepare("SELECT 1 AS x FROM members WHERE project_id = ? AND user_id = ?").get(project.id, appRow.user_id);
        if (!exists) {
          db.prepare("INSERT INTO members (project_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)").run(
            project.id,
            appRow.user_id,
            appRow.role,
            new Date().toISOString(),
          );
        }
      }
      db.prepare("UPDATE applications SET status = ?, decided_at = ? WHERE id = ?").run(
        action === "accept" ? "accepted" : "rejected",
        new Date().toISOString(),
        appRow.id,
      );
      ok(res, { project: serializeProject(getProjectRow(project.id), req.user, { detail: true }) });
    }),
  );

  app.delete(
    "/api/applications/:id",
    wrap((req, res) => {
      if (!req.user) return fail(res, "请先登录", 401);
      const appRow = db.prepare("SELECT * FROM applications WHERE id = ?").get(Number(req.params.id));
      if (!appRow) return fail(res, "申请不存在", 404);
      if (Number(appRow.user_id) !== Number(req.user.id)) return fail(res, "只能撤回自己的申请", 403);
      if (appRow.status !== "pending") return fail(res, "已处理的申请不能撤回");
      db.prepare("DELETE FROM applications WHERE id = ?").run(appRow.id);
      ok(res, { withdrawn: true });
    }),
  );

  // ---------------- my overview ----------------
  app.get(
    "/api/me/overview",
    wrap((req, res) => {
      if (!req.user) return fail(res, "请先登录", 401);
      const viewerId = Number(req.user.id);
      const allProjects = db.prepare("SELECT * FROM projects ORDER BY created_at DESC").all();
      const created = [];
      const joined = [];
      for (const row of allProjects) {
        const isOwner = Number(row.owner_id) === viewerId;
        const member = db.prepare("SELECT * FROM members WHERE project_id = ? AND user_id = ?").get(row.id, viewerId);
        if (isOwner) created.push(serializeProject(row, req.user));
        else if (member) joined.push(serializeProject(row, req.user));
      }
      const sentApplications = db
        .prepare(
          `SELECT a.*, p.title AS project_title, p.competition, p.status AS project_status, p.owner_id, u.display_name AS owner_name
           FROM applications a JOIN projects p ON p.id = a.project_id JOIN users u ON u.id = p.owner_id
           WHERE a.user_id = ? ORDER BY a.created_at DESC`,
        )
        .all(viewerId)
        .map((a) => ({
          id: Number(a.id),
          role: a.role,
          message: a.message,
          weeklyHours: Number(a.weekly_hours),
          status: a.status,
          createdAt: a.created_at,
          decidedAt: a.decided_at,
          project: {
            id: Number(a.project_id),
            title: a.project_title,
            competition: a.competition,
            status: a.project_status,
            ownerName: a.owner_name,
          },
        }));
      ok(res, {
        user: serializeUser(req.user, { includeContact: true }),
        created,
        joined,
        sentApplications,
      });
    }),
  );

  // ---------------- static frontend ----------------
  const webDistDir = serveStatic
    ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "apps", "web", "dist")
    : "";
  if (serveStatic && fs.existsSync(webDistDir)) {
    app.use(express.static(webDistDir));
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
      res.sendFile(path.join(webDistDir, "index.html"));
    });
  }

  app.use((req, res) => {
    if (req.path.startsWith("/api/")) return fail(res, "接口不存在", 404);
    fail(res, "页面不存在", 404);
  });

  app.use((error, _req, res, _next) => {
    console.error(error);
    if (error?.type === "entity.parse.failed") return fail(res, "请求内容不是有效的 JSON");
    fail(res, "服务器开小差了，请稍后再试", 500);
  });

  return app;
}
