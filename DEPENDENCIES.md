# 依赖与环境说明（DEPENDENCIES）

## 运行环境

- Node.js 26.13.1（最低要求 Node.js ≥ 22.5，因为后端使用内置 `node:sqlite`；无需单独安装 SQLite）
- npm 12.2.2
- 操作系统：Windows 11 验证通过；Linux / macOS 同样适用

## 后端依赖

| 依赖 | 版本 | 用途 |
|---|---|---|
| express | ^5.3.0 | HTTP API 与静态资源服务 |
| node:sqlite | 内置 | SQLite 持久化（无需原生编译的 better-sqlite3） |
| node:crypto | 内置 | scrypt 密码哈希、SHA-256 会话令牌 |

## 前端依赖（apps/web）

| 依赖 | 版本 | 用途 |
|---|---|---|
| vue | ^3.5.47 | 前端框架 |
| vue-router | ^5.6.1 | 路由与需登录页面守卫 |
| @lucide/vue | ^1.89.0 | 图标 |
| vite | ^8.4.2 | 开发服务器与构建 |
| typescript | ^6 | 类型检查 |
| vue-tsc | ^3.4.1 | 单文件组件类型检查 |
| tailwindcss | ^4.3.5 | 样式工具 |
| @tailwindcss/vite | ^4.3.5 | Tailwind Vite 插件 |
| daisyui | ^5.8.3 | 组件样式与主题 |
| @vitejs/plugin-vue | ^6.1.1 | Vue 插件 |

## 数据库初始化

首次启动会自动建表；`npm run seed` 写入演示数据（`server/seed.js`）。数据库文件默认为 `data/teammate.sqlite`（已被 `.gitignore` 忽略）。表结构见 `docs/schema.sql`。

## 启动顺序

1. `npm install`
2. `npm run seed`（可选，已有数据时跳过）
3. `npm run build`
4. `npm start` → http://127.0.0.1:3001

## 测试命令

```bash
npm test
npm run build
```

## 常见故障

| 现象 | 处理 |
|---|---|
| 启动报 `ERR_UNKNOWN_BUILTIN_MODULE: node:sqlite` | Node.js 版本过低，升级到 22.5+（推荐 26） |
| 端口 3001 被占用 | 设置 `PORT` 环境变量，例如 PowerShell：`$env:PORT=3101; npm start` |
| 前端页面旧内容 | 重新执行 `npm run build` 后再 `npm start` |
| 登录后刷新变成未登录 | 本机 http 下检查是否清除了 Cookie；生产 HTTPS 请设置 `COOKIE_SECURE=true` |
| 需要重置演示数据 | `npm run seed` 会清空并重新写入种子数据 |

## 第三方许可

`apps/web/src/components/effects/SpotlightCard.vue`、`ShinyText.vue` 复用自 `campus-coin-platform`，原始许可保留在 `apps/web/src/components/effects/LICENSE.md`。
