# 队友 · 校园项目制组队与协作平台

> 找对队友，把项目真正做出来。

「队友」是一个面向大学生的**项目制组队与协作平台**：用结构化招募卡说明「缺什么角色、需要什么技能、每周投入多少时间、什么时候截止」，用可解释的匹配度告诉同学「为什么适合」，并在成队后用 5 项清单把分工、时间、成果归属和退出机制提前对齐。

- **在线体验（Cloudflare Workers 全栈部署）**：<https://teammate.alexai.work/>
- **源码仓库**：<https://github.com/AvenCole/campus-teammate>
- **Release 下载**：<https://github.com/AvenCole/campus-teammate/releases/latest>
- **主界面截图**：`docs/screenshots/online-home.png`

![主界面](docs/screenshots/online-home.png)

## 是什么

- **技能名片**：学院、年级、擅长角色、技能标签、目标赛事、每周可投入时间与一句自我介绍；
- **招募卡与发现页**：按赛事 / 角色 / 关键词筛选，按最新、匹配度或截止日期排序；
- **可解释匹配度（0—100 分）**：角色 40 + 技能 25 + 每周时间 20 + 目标赛事 15，逐条展示匹配理由与还缺的角色；
- **申请与审核**：申请人选择招募中的角色、填写一句自荐与每周投入；发起人通过或婉拒；**联系方式只在通过后对团队成员可见**；
- **组队前 5 件事清单**：分工、投入时间、目标节点、成果归属、退出机制，团队成员可逐项勾选；
- **我的组队**：我发起的、我加入的、我申请的（支持撤回审核中的申请）。

## 给谁用

- 正在参加或准备参加 **大创计划、挑战杯、中国国际大学生创新大赛、三创赛、学科竞赛** 的在校大学生；
- 有项目缺技术 / 设计 / 财务 / 文案 / 路演队友的项目发起人；
- 想跨学院、跨专业找互补队友的低年级同学；
- 后续可扩展到学院创新创业中心、社团与指导老师（内测阶段先服务本校同学）。

## 怎么用

### 方式一：直接打开在线全栈版

打开 <https://teammate.alexai.work/>，点击右上角「登录 / 注册」，再点「一键填入演示账号」即可体验。线上版部署在 Cloudflare Workers：前端静态资源由 Workers Assets 托管，`/api/*` 由 Hono + Durable Object 处理，数据与种子一致（10 位同学、12 个在招项目、30 条申请）。

> 线上版使用内存型演示数据（Durable Object 单实例），适合课程展示与体验；长期运行与持久化请按下面的本机完整版启动 SQLite。

### 方式二：在本机运行完整多用户版

前置环境：**Node.js ≥ 22.5**（使用内置 `node:sqlite`；本项目在 Node.js 26.13.1 与 npm 12.2.2 下验证）、npm。不需要 Docker、不需要单独安装数据库。

```bash
npm install
npm run seed      # 初始化 SQLite 并写入演示种子数据（10 位同学、12 个项目、30 条申请）
npm run build     # 构建前端到 apps/web/dist
npm start         # 启动 http://127.0.0.1:3001
```

开发模式（后端热重载 + Vite 前端热更新，访问 <http://127.0.0.1:5173>）：

```bash
npm run dev
```

其他命令：

```bash
npm test          # Node 内置测试运行器执行后端接口集成测试（5 个用例）
npm run seed      # 可在需要时重置演示数据
```

### 演示账号

所有种子账号的密码相同，登录页点击「一键填入演示账号」会自动填入 `linxi` 的凭据。其他可登录体验不同视角的账号：

| 用户名 | 昵称 | 视角 |
|---|---|---|
| `linxi` | 林溪 | 发起项目「小满仓」，有待处理申请；同时向 4 个项目发出过申请 |
| `liuyang` | 刘洋 | 发起项目「寻味食堂」，可处理申请 |
| `wangning` | 王宁 | 发起 2 个项目，可体验项目发起人视角 |

> 种子数据中的姓名、联系方式均为虚构化名与演示号码，不对应任何真实个人。

### 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `3001` | Express 监听端口 |
| `HOST` | `127.0.0.1` | 监听地址；局域网访问可设为 `0.0.0.0` |
| `DB_PATH` | `data/teammate.sqlite` | SQLite 文件路径 |
| `CORS_ORIGIN` | 空 | 允许跨域访问 API 的来源，逗号分隔；`*` 表示任意来源 |
| `COOKIE_SECURE` | 空 | 设为 `true` 时会话 Cookie 带 `Secure`（HTTPS 部署时使用） |

## 去哪下载

- **在线体验**：<https://teammate.alexai.work/>
- **Release 附件**：在 [Releases](https://github.com/AvenCole/campus-teammate/releases/latest) 下载 `campus-teammate-v1.0.0-source.zip`（完整可部署项目源码 + 运行说明），解压后按上面的「本机运行完整多用户版」步骤启动。

## 技术栈

| 层 | 技术 |
|---|---|
| 后端 | Node.js 26 + Express 5 + 内置 `node:sqlite` + Node `crypto`（scrypt 密码哈希、会话 Cookie） |
| 前端 | Vue 3.5 + Vue Router 5 + Vite 8 + TypeScript 6 + Tailwind CSS 4 + daisyUI 5 + `@lucide/vue` |
| 测试 | Node.js 内置测试运行器（`node --test`）覆盖接口与权限 |
| 部署 | 线上：Cloudflare Workers（Workers Assets + Hono + Durable Object，自定义域名 `teammate.alexai.work`）；本机：`npm start` 由 Express 同时提供 API 与前端静态站点 |

### 目录结构

```text
teammate-platform/
├── server/
│   ├── index.js          # 启动入口（读取 PORT / HOST）
│   ├── app.js            # Express 路由、鉴权、项目/申请/个人概览接口
│   ├── db.js             # SQLite 连接与建表
│   ├── seed.js           # 演示种子数据（10 用户 / 12 项目 / 30 申请）
│   ├── auth.js           # scrypt 哈希、会话 Cookie
│   ├── match.js          # 可解释匹配度规则
│   ├── edgeone-db.js     # 无服务器内存 SQL 适配器（Cloudflare / EdgeOne 共用）
│   └── constants.js      # 赛事、角色、技能、清单项
├── apps/web/             # Vue 3 前端
│   ├── src/pages/        # 首页、项目详情、发布招募、我的组队、技能名片、登录
│   ├── src/components/   # 导航、项目卡、匹配徽章等
│   ├── src/services/     # API 封装 + 静态演示模式本地 API
│   └── src/demo/seed.json# 演示模式种子数据（由 scripts/export-demo-seed.js 生成）
├── tests/api.test.js     # 后端接口集成测试
├── docs/                 # API 文档、数据库结构、截图、交付说明
└── scripts/              # 开发启动、种子导出
```

## 已知限制

- **在线演示版**是纯静态站点，数据只存在浏览器 `localStorage`，不支持多人实时共享；要体验真实的多用户审核流，请按 README 本机启动 Express + SQLite 版本；
- 未提供站内即时聊天与文件上传，申请通过后通过用户预留的微信/QQ 联系；
- 匹配度是基于明确规则的启发式计算，不是 AI 推荐，也不承诺组队一定获奖；
- 不收集学号、身份证等敏感信息；不做在线支付；
- 内测种子数据为化名演示内容，未接入学校真实赛事系统。

## 致敬与复用说明

界面主题、`SpotlightCard` / `ShinyText` 组件与动效思路复用自本人此前的 Vue 项目 `campus-coin-platform`（前端依赖与动效组件原始许可保留在 `apps/web/src/components/effects/LICENSE.md`）。本项目的业务模型、接口、页面与测试均为重新实现。

## 许可

课程项目，仅用于学习与展示。第三方组件许可见 `apps/web/src/components/effects/LICENSE.md`。
