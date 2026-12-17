# API 文档

基础路径：`/api`。除健康检查、元数据、项目列表与详情外，写操作均需登录会话 Cookie `teammate_session`（HttpOnly、SameSite=Lax、7 天有效）。

统一响应：

```json
{ "ok": true, "data": { } }
{ "ok": false, "error": "中文错误信息" }
```

| 方法 | 路径 | 登录 | 说明 |
|---|---|---|---|
| GET | `/api/health` | 否 | 健康检查 |
| GET | `/api/meta` | 否 | 赛事、角色、技能、年级、清单项、演示账号提示 |
| GET | `/api/stats` | 否 | 首页统计：在招项目、入驻同学、已组成队伍、待处理申请 |
| POST | `/api/auth/register` | 否 | `{username, password, displayName}` 注册并登录 |
| POST | `/api/auth/login` | 否 | `{username, password}` 登录 |
| POST | `/api/auth/logout` | 是 | 退出并清除会话 |
| GET | `/api/auth/me` | 否 | 当前登录用户或 `null` |
| PUT | `/api/profile` | 是 | 更新技能名片（昵称、学院、专业、年级、角色、技能、赛事、每周时间、简介、联系方式） |
| GET | `/api/projects` | 否 | 列表。查询参数：`competition`、`role`、`keyword`、`status`（默认 `open`，`all` 为全部）、`sort`（`new` / `match` / `deadline`）。登录后返回 `match`、`appliedStatus` 等个性化字段 |
| GET | `/api/projects/:id` | 否 | 详情。发起人可见 `applications`；仅团队成员/发起人可见 `contact` |
| POST | `/api/projects` | 是 | 发布招募；自动创建成员记录（角色：项目发起人）与 5 项默认清单 |
| PUT | `/api/projects/:id` | 是（发起人） | 修改项目；`teamSize` 不能小于当前成员数 |
| PATCH | `/api/projects/:id/status` | 是（发起人） | `{status: "open" \| "closed"}` 开放/停止招募 |
| PUT | `/api/projects/:id/checklist` | 是（团队成员） | `{key, done}` 勾选组队清单项 |
| POST | `/api/projects/:id/apply` | 是 | `{role, message, weeklyHours}` 申请加入；角色必须是当前招募角色；每人每项目仅一条申请 |
| PATCH | `/api/applications/:id` | 是（发起人） | `{action: "accept" \| "reject"}` 处理申请；通过时校验项目开放、未满员并加入成员表 |
| DELETE | `/api/applications/:id` | 是（申请人） | 撤回审核中的申请 |
| GET | `/api/me/overview` | 是 | 我发起的项目、我加入的项目、我发出的申请 |

## 匹配度规则（server/match.js）

| 维度 | 满分 | 计算 |
|---|---:|---|
| 角色 | 40 | 用户擅长角色 ∩ 项目所需角色 / 项目所需角色数 × 40 |
| 技能 | 25 | 用户技能 ∩ 项目期望技能，最多按前 2 项计满 |
| 时间 | 20 | min(1, 用户每周可投入 / 项目每周要求) × 20 |
| 赛事 | 15 | 用户目标赛事包含项目赛事得 15 分，否则 0 |

总分四舍五入为 0—100；同时返回 `reasons`（逐条理由）、`matchedRoles`、`matchedSkills`、`missingRoles`。自己发起的项目不计算匹配度。

## 状态机

- 项目：`open`（招募中）↔ `closed`（已停止招募，发起人可重新开放）；成员数达到 `team_size` 时 `isFull = true`，不再允许通过申请与提交申请。
- 申请：`pending` → `accepted`（同时写入 `members`）或 `rejected`；`pending` 可被申请人撤回删除。
- 联系方式 `contact`：非公开字段，仅发起人与已加入成员在接口响应中可见。
