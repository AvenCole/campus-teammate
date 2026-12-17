import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase } from "../server/db.js";
import { createApp } from "../server/app.js";
import { DEMO_PASSWORD } from "../server/seed.js";

function startServer() {
  const db = openDatabase(":memory:");
  const app = createApp(db);
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, db, base: `http://127.0.0.1:${port}` });
    });
  });
}

function makeClient(base) {
  let cookie = "";
  async function call(path, { method = "GET", body, headers = {} } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0];
    const json = await res.json().catch(() => null);
    return { status: res.status, json, res };
  }
  return { call, get cookie() { return cookie; } };
}

test("健康检查、元数据与统计", async () => {
  const { server, base } = await startServer();
  try {
    const client = makeClient(base);
    const health = await client.call("/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.json.data.status, "up");

    const meta = await client.call("/api/meta");
    assert.ok(meta.json.data.competitions.includes("大创计划"));
    assert.ok(meta.json.data.roles.includes("技术开发"));
    assert.equal(meta.json.data.checklistItems.length, 5);

    const stats = await client.call("/api/stats");
    assert.equal(stats.json.data.students, 10);
    assert.equal(stats.json.data.totalProjects, 12);
    assert.equal(stats.json.data.openProjects, 12);
    assert.ok(stats.json.data.teams >= 6, `已成队项目数 ${stats.json.data.teams}`);
  } finally {
    server.close();
  }
});

test("未登录可以浏览列表和详情，但不能申请或发布", async () => {
  const { server, base } = await startServer();
  try {
    const client = makeClient(base);
    const list = await client.call("/api/projects");
    assert.equal(list.status, 200);
    assert.equal(list.json.data.total, 12);
    assert.equal(list.json.data.items[0].match, null);
    assert.equal(list.json.data.items[0].contact, null);

    const filtered = await client.call("/api/projects?competition=" + encodeURIComponent("挑战杯"));
    assert.ok(filtered.json.data.items.length >= 2);
    assert.ok(filtered.json.data.items.every((p) => p.competition === "挑战杯"));

    const roleFiltered = await client.call("/api/projects?role=" + encodeURIComponent("视觉设计"));
    assert.ok(roleFiltered.json.data.items.every((p) => p.rolesNeeded.includes("视觉设计")));

    const keyword = await client.call("/api/projects?keyword=" + encodeURIComponent("小程序"));
    assert.ok(keyword.json.data.items.length >= 2);

    const detail = await client.call("/api/projects/1");
    assert.equal(detail.status, 200);
    assert.equal(detail.json.data.project.applications, undefined);

    const apply = await client.call("/api/projects/1/apply", {
      method: "POST",
      body: { role: "技术开发", message: "我来试试", weeklyHours: 8 },
    });
    assert.equal(apply.status, 401);

    const create = await client.call("/api/projects", { method: "POST", body: {} });
    assert.equal(create.status, 401);
  } finally {
    server.close();
  }
});

test("登录、技能名片与匹配度计算", async () => {
  const { server, base } = await startServer();
  try {
    const client = makeClient(base);
    const badLogin = await client.call("/api/auth/login", {
      method: "POST",
      body: { username: "linxi", password: "wrong-password" },
    });
    assert.equal(badLogin.status, 401);

    const login = await client.call("/api/auth/login", {
      method: "POST",
      body: { username: "linxi", password: DEMO_PASSWORD },
    });
    assert.equal(login.status, 200);
    assert.equal(login.json.data.user.displayName, "林溪");
    assert.ok(client.cookie.startsWith("teammate_session="));

    const me = await client.call("/api/auth/me");
    assert.equal(me.json.data.user.username, "linxi");

    // 项目 4 需要 产品策划/后端开发，林溪的角色不匹配；项目 12 需要 财务分析/市场调研，她匹配市场调研
    const list = await client.call("/api/projects?sort=match");
    const p12 = list.json.data.items.find((p) => p.id === 12);
    assert.ok(p12.match);
    assert.ok(p12.match.score >= 60, `期望项目 12 匹配分较高，实际 ${p12.match.score}`);
    assert.ok(p12.match.reasons.length >= 2);
    const p7 = list.json.data.items.find((p) => p.id === 7);
    assert.equal(p7.match, null, "自己发起的项目不展示匹配度");

    const update = await client.call("/api/profile", {
      method: "PUT",
      body: { skills: ["财务建模", "问卷调研", "前端开发"], weeklyHours: 12, bio: "更新后的简介，专注财务与调研。" },
    });
    assert.equal(update.status, 200);
    assert.deepEqual(update.json.data.user.skills, ["财务建模", "问卷调研", "前端开发"]);
    assert.equal(update.json.data.user.weeklyHours, 12);
  } finally {
    server.close();
  }
});

test("申请、审核通过、联系方式可见与权限控制", async () => {
  const { server, base } = await startServer();
  try {
    const student = makeClient(base);
    const owner = makeClient(base);
    await student.call("/api/auth/login", { method: "POST", body: { username: "linxi", password: DEMO_PASSWORD } });
    await owner.call("/api/auth/login", { method: "POST", body: { username: "liuyang", password: DEMO_PASSWORD } });

    // 项目 8 为刘洋发起，需要市场调研/视觉设计/后端开发
    const wrongRole = await student.call("/api/projects/8/apply", {
      method: "POST",
      body: { role: "文案撰写", message: "想加入这个项目一起做食堂地图", weeklyHours: 10 },
    });
    assert.equal(wrongRole.status, 400);

    const apply = await student.call("/api/projects/8/apply", {
      method: "POST",
      body: { role: "市场调研", message: "做过 300 份校园问卷，可以负责食堂窗口访谈和统计。", weeklyHours: 10 },
    });
    assert.equal(apply.status, 201);
    assert.equal(apply.json.data.project.appliedStatus, "pending");
    assert.equal(apply.json.data.project.contact, null);

    const duplicate = await student.call("/api/projects/8/apply", {
      method: "POST",
      body: { role: "市场调研", message: "再申请一次看看重复校验是否生效。", weeklyHours: 10 },
    });
    assert.equal(duplicate.status, 400);

    // 发起人查看收到的申请
    const detail = await owner.call("/api/projects/8");
    const apps = detail.json.data.project.applications;
    assert.ok(Array.isArray(apps));
    const mine = apps.find((a) => a.applicant.username === undefined && a.applicant.displayName === "林溪");
    assert.ok(mine, "发起人应该看到林溪的申请");
    assert.equal(mine.status, "pending");

    // 非发起人不能处理申请
    const forbidden = await student.call(`/api/applications/${mine.id}`, {
      method: "PATCH",
      body: { action: "accept" },
    });
    assert.equal(forbidden.status, 403);

    const accept = await owner.call(`/api/applications/${mine.id}`, {
      method: "PATCH",
      body: { action: "accept" },
    });
    assert.equal(accept.status, 200);
    assert.equal(accept.json.data.project.membersCount, 2);
    const newMember = accept.json.data.project.members.find((m) => m.displayName === "林溪");
    assert.ok(newMember);
    assert.equal(newMember.role, "市场调研");

    // 通过后成员可见联系方式
    const after = await student.call("/api/projects/8");
    assert.equal(after.json.data.project.isMember, true);
    assert.equal(after.json.data.project.contact, "QQ 10006");

    // 成员可以勾选清单，非成员不行
    const toggle = await student.call("/api/projects/8/checklist", {
      method: "PUT",
      body: { key: "roles", done: true },
    });
    assert.equal(toggle.status, 200);
    assert.equal(toggle.json.data.project.checklist.find((i) => i.key === "roles").done, true);

    const outsider = makeClient(base);
    await outsider.call("/api/auth/login", { method: "POST", body: { username: "chenyu", password: DEMO_PASSWORD } });
    const toggleForbidden = await outsider.call("/api/projects/8/checklist", {
      method: "PUT",
      body: { key: "time", done: true },
    });
    assert.equal(toggleForbidden.status, 403);
  } finally {
    server.close();
  }
});

test("发布招募、编辑、停止招募与完整流程", async () => {
  const { server, base } = await startServer();
  try {
    const owner = makeClient(base);
    const applicant = makeClient(base);
    await owner.call("/api/auth/login", { method: "POST", body: { username: "zhoukai", password: DEMO_PASSWORD } });
    const register = await applicant.call("/api/auth/register", {
      method: "POST",
      body: { username: "newmember", displayName: "新同学", password: "abc123456" },
    });
    assert.equal(register.status, 201);

    const invalid = await owner.call("/api/projects", {
      method: "POST",
      body: { title: "短", tagline: "不够长", competition: "不存在的比赛", description: "太短", rolesNeeded: [], weeklyHours: 8, teamSize: 4 },
    });
    assert.equal(invalid.status, 400);

    const created = await owner.call("/api/projects", {
      method: "POST",
      body: {
        title: "测试项目：校园阅读打卡",
        tagline: "用 21 天读完一本专业书",
        competition: "大创计划",
        description: "这是一个用于自动化测试的完整项目描述，围绕校园阅读打卡展开，包含调研、原型与试运行计划。",
        rolesNeeded: ["技术开发", "视觉设计"],
        skillsNeeded: ["前端开发", "UI/UX 设计"],
        weeklyHours: 8,
        teamSize: 3,
        deadline: "2027-02-01",
        contact: "微信 test_owner",
      },
    });
    assert.equal(created.status, 201);
    const project = created.json.data.project;
    assert.equal(project.isOwner, true);
    assert.equal(project.membersCount, 1);
    assert.equal(project.contact, "微信 test_owner");

    const applied = await applicant.call(`/api/projects/${project.id}/apply`, {
      method: "POST",
      body: { role: "技术开发", message: "我会前端开发，每周可以投入 10 小时。", weeklyHours: 10 },
    });
    assert.equal(applied.status, 201);

    const overview = await owner.call("/api/me/overview");
    assert.ok(overview.json.data.created.some((p) => p.id === project.id));
    const applicantOverview = await applicant.call("/api/me/overview");
    assert.equal(applicantOverview.json.data.sentApplications.length, 1);
    assert.equal(applicantOverview.json.data.sentApplications[0].status, "pending");

    // 申请人撤回
    const appId = applicantOverview.json.data.sentApplications[0].id;
    const withdrawn = await applicant.call(`/api/applications/${appId}`, { method: "DELETE" });
    assert.equal(withdrawn.status, 200);
    const afterWithdraw = await applicant.call("/api/me/overview");
    assert.equal(afterWithdraw.json.data.sentApplications.length, 0);

    // 重新申请后被通过
    const reapply = await applicant.call(`/api/projects/${project.id}/apply`, {
      method: "POST",
      body: { role: "技术开发", message: "重新提交申请，希望能加入这个项目。", weeklyHours: 10 },
    });
    assert.equal(reapply.status, 201);
    const ownerOverview = await owner.call("/api/me/overview");
    const ownerProject = ownerOverview.json.data.created.find((p) => p.id === project.id);
    const newAppId = ownerProject.pendingCount;
    assert.equal(newAppId, 1);
    const detail = await owner.call(`/api/projects/${project.id}`);
    const application = detail.json.data.project.applications[0];
    const accepted = await owner.call(`/api/applications/${application.id}`, { method: "PATCH", body: { action: "accept" } });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.json.data.project.membersCount, 2);

    const edit = await owner.call(`/api/projects/${project.id}`, {
      method: "PUT",
      body: { teamSize: 2, rolesNeeded: ["视觉设计"] },
    });
    assert.equal(edit.status, 200);
    assert.equal(edit.json.data.project.isFull, true);

    const close = await owner.call(`/api/projects/${project.id}/status`, { method: "PATCH", body: { status: "closed" } });
    assert.equal(close.status, 200);
    assert.equal(close.json.data.project.status, "closed");

    // 已关闭项目不能申请，且不出现在默认 open 列表中
    const list = await applicant.call("/api/projects");
    assert.ok(!list.json.data.items.some((p) => p.id === project.id));
    const listAll = await applicant.call("/api/projects?status=all");
    assert.ok(listAll.json.data.items.some((p) => p.id === project.id));
  } finally {
    server.close();
  }
});
