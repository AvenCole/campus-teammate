/**
 * 静态在线演示模式（GitHub Pages）使用的前端本地 API。
 * 接口路径、数据结构与 Express 后端保持一致，数据保存在浏览器 localStorage。
 */
import seedData from "../demo/seed.json";

export class DemoApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const STORAGE_KEY = "teammate-demo-v2";
const seed: any = seedData;

interface DemoState {
  users: any[];
  projects: any[];
  members: any[];
  applications: any[];
  currentUserId: number | null;
  nextIds: { user: number; project: number; member: number; application: number };
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function freshState(): DemoState {
  const users = clone(seed.users);
  const projects = clone(seed.projects);
  const members = clone(seed.members);
  const applications = clone(seed.applications);
  return {
    users,
    projects,
    members,
    applications,
    currentUserId: null,
    nextIds: {
      user: Math.max(0, ...users.map((u: any) => u.id)) + 1,
      project: Math.max(0, ...projects.map((p: any) => p.id)) + 1,
      member: Math.max(0, ...members.map((m: any) => m.id)) + 1,
      application: Math.max(0, ...applications.map((a: any) => a.id)) + 1,
    },
  };
}

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.users && parsed.projects) return parsed;
    }
  } catch {
    // 损坏时回退初始种子数据
  }
  return freshState();
}

let state = loadState();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 浏览器禁用 localStorage 时仍可在内存中使用
  }
}

function currentUser(): any | null {
  return state.currentUserId ? state.users.find((u) => u.id === state.currentUserId) || null : null;
}

function getUser(id: number) {
  return state.users.find((u) => u.id === Number(id));
}

function computeMatch(profile: any, project: any) {
  const roles: string[] = profile.roles || [];
  const skills: string[] = profile.skills || [];
  const competitions: string[] = profile.competitions || [];
  if (!roles.length && !skills.length && !profile.weeklyHours) return null;
  const needRoles: string[] = project.rolesNeeded || [];
  const needSkills: string[] = project.skillsNeeded || [];
  const matchedRoles = needRoles.filter((r) => roles.includes(r));
  const matchedSkills = needSkills.filter((s) => skills.includes(s));
  const roleScore = needRoles.length ? (matchedRoles.length / needRoles.length) * 40 : 0;
  const skillBase = Math.max(1, Math.min(needSkills.length, 2));
  const skillScore = needSkills.length ? Math.min(1, matchedSkills.length / skillBase) * 25 : 0;
  const needHours = Number(project.weeklyHours) || 0;
  const myHours = Number(profile.weeklyHours) || 0;
  const timeScore = needHours <= 0 ? 20 : Math.min(1, myHours / needHours) * 20;
  const compScore = competitions.includes(project.competition) ? 15 : 0;
  const score = Math.max(0, Math.min(100, Math.round(roleScore + skillScore + timeScore + compScore)));
  const reasons: string[] = [];
  if (matchedRoles.length) reasons.push(`匹配所需角色：${matchedRoles.join("、")}`);
  if (matchedSkills.length) reasons.push(`具备相关技能：${matchedSkills.join("、")}`);
  if (needHours > 0) {
    if (myHours >= needHours) reasons.push(`每周可投入 ${myHours} 小时，满足项目要求的 ${needHours} 小时`);
    else if (myHours > 0) reasons.push(`每周可投入 ${myHours} 小时，略低于项目期望的 ${needHours} 小时`);
    else reasons.push("尚未填写每周可投入时间");
  }
  if (competitions.includes(project.competition)) reasons.push(`目标赛事一致：${project.competition}`);
  if (!reasons.length) reasons.push("完善技能名片后可获得更准确的匹配理由");
  let level = "匹配度较低";
  if (score >= 80) level = "高度匹配";
  else if (score >= 60) level = "比较匹配";
  else if (score >= 35) level = "可以聊聊";
  return {
    score,
    level,
    reasons,
    matchedRoles,
    matchedSkills,
    missingRoles: needRoles.filter((r) => !roles.includes(r)),
  };
}

function publicMember(member: any) {
  const user = getUser(member.userId);
  return {
    userId: member.userId,
    displayName: user.displayName,
    college: user.college,
    major: user.major,
    grade: user.grade,
    roles: [...(user.roles || [])],
    skills: [...(user.skills || [])],
    role: member.role,
    joinedAt: member.joinedAt,
  };
}

function getMembers(projectId: number) {
  return state.members
    .filter((m) => m.projectId === projectId)
    .sort((a, b) => (a.role === "项目发起人" ? -1 : 0) - (b.role === "项目发起人" ? -1 : 0) || a.id - b.id)
    .map(publicMember);
}

function serializeUser(user: any) {
  const { demoPassword: _omit, ...safe } = user;
  return clone(safe);
}

function serializeProject(project: any, viewer: any | null, detail = false) {
  const owner = getUser(project.ownerId);
  const members = getMembers(project.id);
  const viewerId = viewer ? viewer.id : null;
  const isOwner = viewerId === project.ownerId;
  const membership = viewerId ? state.members.find((m) => m.projectId === project.id && m.userId === viewerId) : null;
  const application = viewerId ? state.applications.find((a) => a.projectId === project.id && a.userId === viewerId) : null;
  const canSeeContact = Boolean(isOwner || membership);
  const pendingCount = state.applications.filter((a) => a.projectId === project.id && a.status === "pending").length;
  const base: any = {
    id: project.id,
    title: project.title,
    tagline: project.tagline,
    competition: project.competition,
    description: project.description,
    rolesNeeded: [...project.rolesNeeded],
    skillsNeeded: [...project.skillsNeeded],
    weeklyHours: project.weeklyHours,
    teamSize: project.teamSize,
    deadline: project.deadline,
    status: project.status,
    createdAt: project.createdAt,
    owner: {
      id: owner.id,
      displayName: owner.displayName,
      college: owner.college,
      major: owner.major,
      grade: owner.grade,
    },
    members,
    membersCount: members.length,
    pendingCount,
    isOwner,
    isMember: Boolean(membership),
    appliedStatus: application ? application.status : null,
    contact: canSeeContact ? project.contact : null,
    checklist: clone(project.checklist || []),
    isFull: members.length >= project.teamSize,
    match: viewerId && !isOwner ? computeMatch(viewer, project) : null,
  };
  if (detail && isOwner) {
    base.applications = state.applications
      .filter((a) => a.projectId === project.id)
      .sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1) || String(b.createdAt).localeCompare(String(a.createdAt)))
      .map((a) => {
        const applicant = getUser(a.userId);
        return {
          id: a.id,
          role: a.role,
          message: a.message,
          weeklyHours: a.weeklyHours,
          status: a.status,
          createdAt: a.createdAt,
          decidedAt: a.decidedAt,
          applicant: {
            id: applicant.id,
            displayName: applicant.displayName,
            college: applicant.college,
            major: applicant.major,
            grade: applicant.grade,
            roles: [...applicant.roles],
            skills: [...applicant.skills],
            bio: applicant.bio,
            contact: applicant.contact,
          },
        };
      });
  }
  return base;
}

function stats() {
  return {
    totalProjects: state.projects.length,
    openProjects: state.projects.filter((p) => p.status === "open").length,
    students: state.users.length,
    teams: new Set(state.members.filter((m) => m.role !== "项目发起人").map((m) => m.projectId)).size,
    pendingApplications: state.applications.filter((a) => a.status === "pending").length,
    totalMembers: state.members.length,
    loggedIn: Boolean(currentUser()),
  };
}

function requireUser() {
  const user = currentUser();
  if (!user) throw new DemoApiError("请先登录", 401);
  return user;
}

function validateProject(body: any, partial = false) {
  const errors: string[] = [];
  const data: any = {};
  const fields: [string, number, number, string][] = [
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
    const value = String(body[key] ?? "").trim().slice(0, max + 1);
    if (key === "deadline" && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) errors.push("截止日期格式应为 YYYY-MM-DD");
    else if (value.length < min || value.length > max) errors.push(message);
    data[key] = value;
  }
  if (body.competition !== undefined) {
    if (!seed.meta.competitions.includes(body.competition)) errors.push("请选择有效的赛事");
    else data.competition = body.competition;
  } else if (!partial) errors.push("请选择目标赛事");
  if (body.rolesNeeded !== undefined) {
    if (!Array.isArray(body.rolesNeeded) || body.rolesNeeded.length < 1 || body.rolesNeeded.length > 4 || body.rolesNeeded.some((r: string) => !seed.meta.roles.includes(r)))
      errors.push("所需角色请选择 1—4 项");
    else data.rolesNeeded = [...new Set(body.rolesNeeded)];
  } else if (!partial) errors.push("请至少选择一个所需角色");
  if (body.skillsNeeded !== undefined) {
    if (!Array.isArray(body.skillsNeeded) || body.skillsNeeded.length > 4 || body.skillsNeeded.some((s: string) => !seed.meta.skills.includes(s)))
      errors.push("期望技能最多选 4 项");
    else data.skillsNeeded = [...new Set(body.skillsNeeded)];
  } else if (!partial) data.skillsNeeded = [];
  if (body.weeklyHours !== undefined) {
    const n = Number(body.weeklyHours);
    if (!Number.isInteger(n) || n < 1 || n > 40) errors.push("每周投入需为 1—40 小时的整数");
    else data.weeklyHours = n;
  } else if (!partial) errors.push("请填写每周预计投入时间");
  if (body.teamSize !== undefined) {
    const n = Number(body.teamSize);
    if (!Number.isInteger(n) || n < 2 || n > 10) errors.push("团队规模需为 2—10 人");
    else data.teamSize = n;
  } else if (!partial) errors.push("请填写团队规模");
  return { errors, data };
}

function projectParam(path: string, re: RegExp) {
  const match = path.match(re);
  return match ? Number(match[1]) : null;
}

function handle(method: string, rawPath: string, body: any): any {
  const url = new URL(rawPath, "http://demo.local");
  const path = url.pathname;
  const viewer = currentUser();

  if (path === "/api/health") return { status: "up", time: new Date().toISOString(), demo: true };
  if (path === "/api/meta") return clone(seed.meta);
  if (path === "/api/stats") return stats();

  // auth
  if (path === "/api/auth/me" && method === "GET") return { user: viewer ? serializeUser(viewer) : null };
  if (path === "/api/auth/login" && method === "POST") {
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");
    const user = state.users.find((u) => u.username === username);
    if (!user || password !== (user.demoPassword || seed.meta.demo.password)) throw new DemoApiError("用户名或密码不对", 401);
    state.currentUserId = user.id;
    save();
    return { user: serializeUser(user) };
  }
  if (path === "/api/auth/register" && method === "POST") {
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");
    const displayName = String(body?.displayName || "").trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) throw new DemoApiError("用户名需为 3—20 位字母、数字或下划线");
    if (password.length < 6 || password.length > 72) throw new DemoApiError("密码长度需为 6—72 位");
    if (!displayName || displayName.length > 20) throw new DemoApiError("请填写 1—20 字的昵称");
    if (state.users.some((u) => u.username === username)) throw new DemoApiError("该用户名已被注册，换一个试试", 409);
    const user = {
      id: state.nextIds.user++,
      username,
      displayName,
      college: "",
      major: "",
      grade: "",
      roles: [],
      skills: [],
      competitions: [],
      weeklyHours: 0,
      bio: "",
      contact: "",
      createdAt: new Date().toISOString(),
      demoPassword: password,
    };
    state.users.push(user);
    state.currentUserId = user.id;
    save();
    const { demoPassword: _omit, ...safe } = user;
    return { user: serializeUser(safe) };
  }
  if (path === "/api/auth/logout" && method === "POST") {
    state.currentUserId = null;
    save();
    return { loggedOut: true };
  }

  // profile
  if (path === "/api/profile" && method === "PUT") {
    const user = requireUser();
    const b = body || {};
    const displayName = b.displayName !== undefined ? String(b.displayName).trim().slice(0, 20) : user.displayName;
    if (!displayName) throw new DemoApiError("昵称不能为空");
    const roles = b.roles !== undefined ? b.roles : user.roles;
    const skills = b.skills !== undefined ? b.skills : user.skills;
    const competitions = b.competitions !== undefined ? b.competitions : user.competitions;
    if (!Array.isArray(roles) || roles.length > 4 || roles.some((r: string) => !seed.meta.roles.includes(r))) throw new DemoApiError("擅长角色最多选 4 项，且须在可选范围内");
    if (!Array.isArray(skills) || skills.length > 8 || skills.some((s: string) => !seed.meta.skills.includes(s))) throw new DemoApiError("技能标签最多选 8 项，且须在可选范围内");
    if (!Array.isArray(competitions) || competitions.length > 6 || competitions.some((c: string) => !seed.meta.competitions.includes(c))) throw new DemoApiError("目标赛事选择有误");
    const weeklyHours = b.weeklyHours !== undefined ? Number(b.weeklyHours) : user.weeklyHours;
    if (!Number.isInteger(weeklyHours) || weeklyHours < 0 || weeklyHours > 60) throw new DemoApiError("每周可投入时间需为 0—60 的整数");
    const grade = b.grade !== undefined ? String(b.grade).trim().slice(0, 10) : user.grade;
    if (grade && !seed.meta.grades.includes(grade)) throw new DemoApiError("年级不在可选范围内");
    Object.assign(user, {
      displayName,
      college: b.college !== undefined ? String(b.college).trim().slice(0, 30) : user.college,
      major: b.major !== undefined ? String(b.major).trim().slice(0, 30) : user.major,
      grade,
      roles: [...roles],
      skills: [...skills],
      competitions: [...competitions],
      weeklyHours,
      bio: b.bio !== undefined ? String(b.bio).trim().slice(0, 300) : user.bio,
      contact: b.contact !== undefined ? String(b.contact).trim().slice(0, 60) : user.contact,
    });
    save();
    return { user: serializeUser(user) };
  }

  // projects list
  if (path === "/api/projects" && method === "GET") {
    const competition = url.searchParams.get("competition") || "";
    const role = url.searchParams.get("role") || "";
    const keyword = (url.searchParams.get("keyword") || "").trim().toLowerCase();
    const sort = url.searchParams.get("sort") || "new";
    const status = url.searchParams.get("status") || "open";
    let rows = [...state.projects];
    if (status !== "all") rows = rows.filter((p) => p.status === status);
    let items = rows.map((p) => serializeProject(p, viewer, false));
    if (competition) items = items.filter((p) => p.competition === competition);
    if (role) items = items.filter((p) => p.rolesNeeded.includes(role));
    if (keyword) {
      items = items.filter((p) =>
        [p.title, p.tagline, p.description, p.competition, p.owner.displayName, p.owner.college, ...p.rolesNeeded, ...p.skillsNeeded]
          .join(" ")
          .toLowerCase()
          .includes(keyword),
      );
    }
    if (sort === "match") items.sort((a, b) => (b.match?.score ?? -1) - (a.match?.score ?? -1) || String(b.createdAt).localeCompare(String(a.createdAt)));
    else if (sort === "deadline") items.sort((a, b) => String(a.deadline || "9999").localeCompare(String(b.deadline || "9999")));
    else items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return { items, total: items.length };
  }

  // create project
  if (path === "/api/projects" && method === "POST") {
    const user = requireUser();
    const { errors, data } = validateProject(body || {});
    if (errors.length) throw new DemoApiError(errors[0]);
    const now = new Date().toISOString();
    const project = {
      id: state.nextIds.project++,
      ownerId: user.id,
      title: data.title,
      tagline: data.tagline,
      competition: data.competition,
      description: data.description,
      rolesNeeded: data.rolesNeeded,
      skillsNeeded: data.skillsNeeded,
      weeklyHours: data.weeklyHours,
      teamSize: data.teamSize,
      deadline: data.deadline || "",
      status: "open",
      contact: data.contact,
      checklist: seed.meta.checklistItems.map((i: any) => ({ ...i, done: false })),
      createdAt: now,
    };
    state.projects.push(project);
    state.members.push({ id: state.nextIds.member++, projectId: project.id, userId: user.id, role: "项目发起人", joinedAt: now });
    save();
    return { project: serializeProject(project, user, true) };
  }

  const projectId = projectParam(path, /^\/api\/projects\/(\d+)(?:\/(status|checklist|apply))?$/);
  if (projectId) {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) throw new DemoApiError("项目不存在", 404);
    const action = path.match(/^\/api\/projects\/\d+(?:\/(status|checklist|apply))?$/)?.[1] || "";

    if (!action && method === "GET") return { project: serializeProject(project, viewer, true) };

    if (!action && method === "PUT") {
      const user = requireUser();
      if (project.ownerId !== user.id) throw new DemoApiError("只有项目发起人可以修改", 403);
      const { errors, data } = validateProject(body || {}, true);
      if (errors.length) throw new DemoApiError(errors[0]);
      const teamSize = data.teamSize ?? project.teamSize;
      const memberCount = state.members.filter((m) => m.projectId === project.id).length;
      if (teamSize < memberCount) throw new DemoApiError(`团队规模不能小于当前成员数（${memberCount} 人）`);
      Object.assign(project, data);
      save();
      return { project: serializeProject(project, user, true) };
    }

    if (action === "status" && method === "PATCH") {
      const user = requireUser();
      if (project.ownerId !== user.id) throw new DemoApiError("只有项目发起人可以操作", 403);
      if (!["open", "closed"].includes(body?.status)) throw new DemoApiError("状态有误");
      project.status = body.status;
      save();
      return { project: serializeProject(project, user, true) };
    }

    if (action === "checklist" && method === "PUT") {
      const user = requireUser();
      const isMember = state.members.some((m) => m.projectId === project.id && m.userId === user.id);
      if (!isMember) throw new DemoApiError("只有团队成员可以勾选组队清单", 403);
      const { key, done } = body || {};
      const target = project.checklist.find((i: any) => i.key === key);
      if (!target) throw new DemoApiError("清单项不存在");
      target.done = Boolean(done);
      save();
      return { project: serializeProject(project, user, true) };
    }

    if (action === "apply" && method === "POST") {
      const user = requireUser();
      if (project.ownerId === user.id) throw new DemoApiError("你是项目发起人，不用申请自己的项目");
      if (project.status !== "open") throw new DemoApiError("该项目已停止招募");
      const role = String(body?.role || "").trim();
      if (!project.rolesNeeded.includes(role)) throw new DemoApiError("请选择项目正在招募的角色");
      const message = String(body?.message || "").trim().slice(0, 300);
      if (message.length < 5) throw new DemoApiError("自我介绍需为 5—300 个字，说清你能做什么");
      const weeklyHours = Number(body?.weeklyHours || 0);
      if (!Number.isInteger(weeklyHours) || weeklyHours < 0 || weeklyHours > 60) throw new DemoApiError("每周可投入时间需为 0—60 的整数");
      if (state.members.some((m) => m.projectId === project.id && m.userId === user.id)) throw new DemoApiError("你已经是该项目成员");
      const existing = state.applications.find((a) => a.projectId === project.id && a.userId === user.id);
      if (existing) throw new DemoApiError(existing.status === "pending" ? "你的申请正在等待发起人处理" : "你已经申请过该项目，不能重复申请");
      if (state.members.filter((m) => m.projectId === project.id).length >= project.teamSize) throw new DemoApiError("团队人数已满");
      state.applications.push({
        id: state.nextIds.application++,
        projectId: project.id,
        userId: user.id,
        role,
        message,
        weeklyHours,
        status: "pending",
        createdAt: new Date().toISOString(),
        decidedAt: null,
      });
      save();
      return { project: serializeProject(project, user, true) };
    }
  }

  const appId = projectParam(path, /^\/api\/applications\/(\d+)$/);
  if (appId) {
    const application = state.applications.find((a) => a.id === appId);
    if (!application) throw new DemoApiError("申请不存在", 404);
    const project = state.projects.find((p) => p.id === application.projectId);
    if (method === "PATCH") {
      const user = requireUser();
      if (!project || project.ownerId !== user.id) throw new DemoApiError("只有项目发起人可以处理申请", 403);
      if (application.status !== "pending") throw new DemoApiError("该申请已处理过");
      const action = body?.action;
      if (!["accept", "reject"].includes(action)) throw new DemoApiError("操作有误");
      if (action === "accept") {
        if (project.status !== "open") throw new DemoApiError("项目已关闭招募");
        if (state.members.filter((m) => m.projectId === project.id).length >= project.teamSize) throw new DemoApiError("团队人数已满，无法继续通过");
        if (!state.members.some((m) => m.projectId === project.id && m.userId === application.userId)) {
          state.members.push({ id: state.nextIds.member++, projectId: project.id, userId: application.userId, role: application.role, joinedAt: new Date().toISOString() });
        }
      }
      application.status = action === "accept" ? "accepted" : "rejected";
      application.decidedAt = new Date().toISOString();
      save();
      return { project: serializeProject(project, user, true) };
    }
    if (method === "DELETE") {
      const user = requireUser();
      if (application.userId !== user.id) throw new DemoApiError("只能撤回自己的申请", 403);
      if (application.status !== "pending") throw new DemoApiError("已处理的申请不能撤回");
      state.applications = state.applications.filter((a) => a.id !== appId);
      save();
      return { withdrawn: true };
    }
  }

  if (path === "/api/me/overview" && method === "GET") {
    const user = requireUser();
    const created: any[] = [];
    const joined: any[] = [];
    for (const p of state.projects) {
      if (p.ownerId === user.id) created.push(serializeProject(p, user, false));
      else if (state.members.some((m) => m.projectId === p.id && m.userId === user.id)) joined.push(serializeProject(p, user, false));
    }
    const sentApplications = state.applications
      .filter((a) => a.userId === user.id)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .map((a) => {
        const p = state.projects.find((x) => x.id === a.projectId);
        const owner = getUser(p.ownerId);
        return {
          id: a.id,
          role: a.role,
          message: a.message,
          weeklyHours: a.weeklyHours,
          status: a.status,
          createdAt: a.createdAt,
          decidedAt: a.decidedAt,
          project: {
            id: p.id,
            title: p.title,
            competition: p.competition,
            status: p.status,
            ownerName: owner.displayName,
          },
        };
      });
    return { user: serializeUser(user), created, joined, sentApplications };
  }

  throw new DemoApiError("接口不存在", 404);
}

export async function demoRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  return handle(method, path, body) as T;
}
