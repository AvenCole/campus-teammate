/**
 * EdgeOne Pages / 无服务器环境使用的纯 JS 内存数据库适配器。
 * 不依赖原生模块或 WASM，按项目中使用到的 SQL 语句进行精确匹配执行；
 * 每次冷启动从种子数据初始化（10 位用户、12 个项目、30 条申请、成员与清单）。
 * 同一函数实例存活期间，读写与会话状态保持一致。
 */
import seedData from "../apps/web/src/demo/seed.json" with { type: "json" };
import { hashPassword } from "./auth.js";

const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const nowIso = () => new Date().toISOString();

function createTables() {
  const users = seedData.users.map((u) => ({
    id: u.id,
    username: u.username,
    password_hash: hashPassword(seedData.meta.demo.password),
    display_name: u.displayName,
    college: u.college,
    major: u.major,
    grade: u.grade,
    roles_json: JSON.stringify(u.roles || []),
    skills_json: JSON.stringify(u.skills || []),
    competitions_json: JSON.stringify(u.competitions || []),
    weekly_hours: u.weeklyHours,
    bio: u.bio,
    contact: u.contact,
    created_at: u.createdAt,
  }));
  const projects = seedData.projects.map((p) => ({
    id: p.id,
    owner_id: p.ownerId,
    title: p.title,
    tagline: p.tagline,
    competition: p.competition,
    description: p.description,
    roles_needed_json: JSON.stringify(p.rolesNeeded || []),
    skills_needed_json: JSON.stringify(p.skillsNeeded || []),
    weekly_hours: p.weeklyHours,
    team_size: p.teamSize,
    deadline: p.deadline,
    status: p.status,
    contact: p.contact,
    checklist_json: JSON.stringify(p.checklist || []),
    created_at: p.createdAt,
  }));
  const members = seedData.members.map((m) => ({
    id: m.id,
    project_id: m.projectId,
    user_id: m.userId,
    role: m.role,
    joined_at: m.joinedAt,
  }));
  const applications = seedData.applications.map((a) => ({
    id: a.id,
    project_id: a.projectId,
    user_id: a.userId,
    role: a.role,
    message: a.message,
    weekly_hours: a.weeklyHours,
    status: a.status,
    created_at: a.createdAt,
    decided_at: a.decidedAt,
  }));
  return {
    users,
    projects,
    members,
    applications,
    sessions: [],
    nextId: {
      users: Math.max(0, ...users.map((r) => r.id)) + 1,
      projects: Math.max(0, ...projects.map((r) => r.id)) + 1,
      members: Math.max(0, ...members.map((r) => r.id)) + 1,
      applications: Math.max(0, ...applications.map((r) => r.id)) + 1,
    },
  };
}

export function openEdgeOneDatabase() {
  const tables = createTables();
  const norm = (sql) => String(sql).replace(/\s+/g, " ").trim();
  const find = (table, pred) => tables[table].find(pred);

  function runInsert(sql, params) {
    const insertMatch = sql.match(/^INSERT INTO (\w+) \(([^)]+)\) VALUES \((.+)\)$/i);
    if (!insertMatch) throw new Error("memory-db 未支持的 INSERT: " + sql);
    const table = insertMatch[1];
    const cols = insertMatch[2].split(",").map((s) => s.trim());
    const tokens = insertMatch[3].split(",").map((s) => s.trim());
    let pi = 0;
    const row = {};
    for (const col of cols) row[col] = null;
    tokens.forEach((tok, idx) => {
      const col = cols[idx];
      if (tok === "?") row[col] = params[pi++];
      else if (tok.startsWith("'") && tok.endsWith("'")) row[col] = tok.slice(1, -1);
      else if (/^-?\d+(\.\d+)?$/.test(tok)) row[col] = Number(tok);
      else row[col] = tok;
    });
    if (table !== "sessions") {
      row.id = tables.nextId[table]++;
    }
    tables[table].push(row);
    return { changes: 1, lastInsertRowid: row.id ?? 0 };
  }

  function updateRows(sql, params) {
    // UPDATE projects SET a = ?, b = ?, ... WHERE id = ?
    const m = sql.match(/^UPDATE (\w+) SET (.+) WHERE (\w+)\s*=\s*\?$/i);
    if (!m) throw new Error("memory-db 未支持的 UPDATE: " + sql);
    const table = m[1];
    const sets = m[2].split(",").map((part) => part.trim().split("=")[0].trim());
    const whereCol = m[3];
    const whereVal = params[params.length - 1];
    const vals = params.slice(0, params.length - 1);
    let changes = 0;
    for (const row of tables[table]) {
      if (row[whereCol] == whereVal) {
        sets.forEach((col, i) => (row[col] = vals[i]));
        changes++;
      }
    }
    return { changes, lastInsertRowid: 0 };
  }

  function prepare(rawSql) {
    const sql = norm(rawSql);
    return {
      get(...params) {
        // ---- users ----
        let m;
        if ((m = sql.match(/^SELECT COUNT\(\*\) AS (\w+) FROM (\w+)$/i))) {
          const table = m[2];
          return { [m[1]]: tables[table].length };
        }
        if (sql === "SELECT COUNT(*) AS c FROM users") return { c: tables.users.length };
        if (sql === "SELECT COUNT(*) AS c FROM projects") return { c: tables.projects.length };
        if (sql === "SELECT COUNT(*) AS c FROM projects WHERE status = 'open'") return { c: tables.projects.filter((p) => p.status === "open").length };
        if (sql === "SELECT COUNT(*) AS c FROM applications WHERE status = 'pending'") return { c: tables.applications.filter((a) => a.status === "pending").length };
        if (sql === "SELECT COUNT(*) AS c FROM members") return { c: tables.members.length };
        if (sql === "SELECT COUNT(DISTINCT project_id) AS c FROM members WHERE role != '项目发起人'") {
          return { c: new Set(tables.members.filter((x) => x.role !== "项目发起人").map((x) => x.project_id)).size };
        }
        if (sql === "SELECT * FROM users WHERE id = ?") return clone(find("users", (u) => u.id == params[0]));
        if (sql === "SELECT id FROM users WHERE username = ?") {
          const u = find("users", (x) => x.username === params[0]);
          return u ? { id: u.id } : undefined;
        }
        if (sql === "SELECT * FROM users WHERE username = ?") return clone(find("users", (u) => u.username === params[0]));
        if (sql === "SELECT COUNT(*) AS c FROM users WHERE username = ?") {
          return { c: tables.users.filter((u) => u.username === params[0]).length };
        }
        // ---- projects ----
        if (sql === "SELECT * FROM projects WHERE id = ?") return clone(find("projects", (p) => p.id == params[0]));
        if (sql === "SELECT * FROM projects ORDER BY created_at DESC") {
          return clone([...tables.projects].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))));
        }
        if (sql === "SELECT COUNT(*) AS c FROM members WHERE project_id = ?") {
          return { c: tables.members.filter((x) => x.project_id == params[0]).length };
        }
        if (sql === "SELECT COUNT(*) AS c FROM applications WHERE project_id = ? AND status = 'pending'") {
          return { c: tables.applications.filter((x) => x.project_id == params[0] && x.status === "pending").length };
        }
        if (sql === "SELECT 1 AS x FROM members WHERE project_id = ? AND user_id = ?") {
          return find("members", (x) => x.project_id == params[0] && x.user_id == params[1]) ? { x: 1 } : undefined;
        }
        if (sql === "SELECT * FROM members WHERE project_id = ? AND user_id = ?") {
          return clone(find("members", (x) => x.project_id == params[0] && x.user_id == params[1]));
        }
        // ---- members join users (getMembers) ----
        if (sql.startsWith("SELECT m.user_id, m.role, m.joined_at, u.display_name")) {
          return tables.members
            .filter((x) => x.project_id == params[0])
            .sort((a, b) => ((a.role === "项目发起人" ? 0 : 1) - (b.role === "项目发起人" ? 0 : 1)) || a.id - b.id)
            .map((mem) => {
              const u = find("users", (x) => x.id === mem.user_id) || {};
              return clone({
                user_id: mem.user_id,
                role: mem.role,
                joined_at: mem.joined_at,
                display_name: u.display_name,
                college: u.college,
                major: u.major,
                grade: u.grade,
                roles_json: u.roles_json,
                skills_json: u.skills_json,
              });
            });
        }
        // ---- applications ----
        if (sql === "SELECT * FROM applications WHERE project_id = ? AND user_id = ?") {
          return clone(find("applications", (x) => x.project_id == params[0] && x.user_id == params[1]));
        }
        if (sql === "SELECT * FROM applications WHERE id = ?") return clone(find("applications", (x) => x.id == params[0]));
        if (sql.startsWith("SELECT a.*, u.display_name, u.college, u.major, u.grade, u.roles_json")) {
          return tables.applications
            .filter((a) => a.project_id == params[0])
            .sort((a, b) => ((a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1)) || String(b.created_at).localeCompare(String(a.created_at)))
            .map((a) => {
              const u = find("users", (x) => x.id === a.user_id) || {};
              return clone({
                ...a,
                display_name: u.display_name,
                college: u.college,
                major: u.major,
                grade: u.grade,
                roles_json: u.roles_json,
                skills_json: u.skills_json,
                bio: u.bio,
                contact: u.contact,
              });
            });
        }
        if (sql.startsWith("SELECT a.*, p.title AS project_title")) {
          return tables.applications
            .filter((a) => a.user_id == params[0])
            .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
            .map((a) => {
              const p = find("projects", (x) => x.id === a.project_id) || {};
              const owner = find("users", (x) => x.id === p.owner_id) || {};
              return clone({ ...a, project_title: p.title, competition: p.competition, project_status: p.status, owner_id: p.owner_id, owner_name: owner.display_name });
            });
        }
        // ---- sessions ----
        if (sql.startsWith("SELECT u.*, s.expires_at AS session_expires_at FROM sessions s JOIN users u")) {
          const s = find("sessions", (x) => x.token_hash === params[0]);
          if (!s) return undefined;
          const u = find("users", (x) => x.id === s.user_id);
          if (!u) return undefined;
          return clone({ ...u, session_expires_at: s.expires_at });
        }
        throw new Error("memory-db 未支持的 SELECT: " + sql);
      },
      all(...params) {
        if (sql === "SELECT * FROM projects ORDER BY created_at DESC") {
          return clone([...tables.projects].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))));
        }
        // 复用 get 的复杂查询（返回数组的分支）
        const single = this.get(...params);
        if (Array.isArray(single)) return single;
        return single === undefined ? [] : [single];
      },
      run(...params) {
        if (sql.startsWith("INSERT INTO ")) return runInsert(sql, params);
        if (sql.startsWith("UPDATE ")) return updateRows(sql, params);
        if (sql === "DELETE FROM sessions WHERE expires_at < ?") {
          const before = tables.sessions.length;
          tables.sessions = tables.sessions.filter((s) => !(Number(s.expires_at) < Number(params[0])));
          return { changes: before - tables.sessions.length, lastInsertRowid: 0 };
        }
        if (sql === "DELETE FROM sessions WHERE token_hash = ?") {
          const before = tables.sessions.length;
          tables.sessions = tables.sessions.filter((s) => s.token_hash !== params[0]);
          return { changes: before - tables.sessions.length, lastInsertRowid: 0 };
        }
        if (sql === "DELETE FROM applications WHERE id = ?") {
          const before = tables.applications.length;
          tables.applications = tables.applications.filter((a) => a.id != params[0]);
          return { changes: before - tables.applications.length, lastInsertRowid: 0 };
        }
        throw new Error("memory-db 未支持的写操作: " + sql);
      },
    };
  }

  return {
    prepare,
    exec(sql) {
      // 初始化语句在内存适配器中无需执行；重置类脚本仅用于本地 SQLite
      if (/^\s*DELETE FROM/i.test(sql)) {
        tables.applications = [];
        tables.members = [];
        tables.projects = [];
        tables.sessions = [];
        tables.users = [];
      }
    },
    close() {},
  };
}
