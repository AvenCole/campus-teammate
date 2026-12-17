# -*- coding: utf-8 -*-
import os, glob, zipfile, json

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "deliverables")
pdf = glob.glob(os.path.join(OUT, "*项目报告.pdf"))[0]
BASE = os.path.basename(pdf)[:-len("项目报告.pdf")]
NAME = BASE.split("-")[1]
SID = BASE.split("-")[0]

RUN_DOC = f"""# 「队友」运行说明

## 一、在线访问（A 套网页应用）

- 访问地址：https://teammate.alexai.work/
- 无需登录即可浏览发现页与项目详情；点击右上角「登录 / 注册」，再点击「一键填入演示账号」即可体验申请、审核、成员入队与组队清单。
- 线上版运行于 Cloudflare Workers（Workers Assets + Hono + Durable Object），演示数据为内存态，冷启动后恢复为种子数据。

## 二、本机运行完整多用户版

环境要求：Node.js ≥ 22.5（使用内置 node:sqlite）、npm。

```bash
npm install
npm run seed      # 初始化 data/teammate.sqlite 并写入演示种子数据
npm run build     # 构建前端到 apps/web/dist
npm start         # 启动 http://127.0.0.1:3001
```

开发模式（后端热重载 + Vite 前端热更新）：

```bash
npm run dev
```

测试：

```bash
npm test          # 5 个接口集成测试
```

## 三、演示账号

登录页点击「一键填入演示账号」会自动填入演示账号 `linxi`；其他种子账号密码相同，可在登录页用同一密码登录不同视角。

## 四、线上重新部署（Cloudflare Workers）

```bash
npx wrangler login
npm run build
npx wrangler deploy
```

部署配置见 `wrangler.jsonc`，自定义域名为 `teammate.alexai.work`。自定义域名需要位于同一个 Cloudflare 账号下，部署时自动创建 DNS 记录与 HTTPS 证书。

## 五、已知限制

- 线上版为演示数据内存态，冷启动恢复种子数据；长期使用请按本机版启动 SQLite，或将线上数据层接入 D1/SQLite。
- 不提供站内即时聊天与文件上传，申请通过后通过预留的微信/QQ 联系。
- 匹配度是基于明确规则的启发式计算，不是 AI 推荐，也不承诺组队一定获奖。
- 不收集学号、身份证等敏感信息，不做在线支付。
- 种子数据为虚构化名演示内容，未接入学校真实赛事系统。
"""

CHECK_DOC = f"""# 产品合规与提交要求自检

学号：{SID}　姓名：{NAME}　项目：队友——校园项目制组队与协作平台

## 一、提交物清单

| 提交物 | 状态 | 文件 / 地址 |
| --- | --- | --- |
| 项目报告（PDF，正文八节＋附件） | 已完成 | {BASE}项目报告.pdf |
| 产品：Git 仓库地址 | 已完成 | https://github.com/AvenCole/campus-teammate （公开仓库） |
| 产品：Release 下载链接 | 已完成 | https://github.com/AvenCole/campus-teammate/releases/download/v1.0.0/campus-teammate-v1.0.0-source.zip |
| 产品：在线访问链接（A 套） | 已完成 | https://teammate.alexai.work/ |
| 项目包（ZIP：报告、源码、运行说明、合规自检） | 已完成 | {BASE}产品包.zip |
| 三张截图（PNG，随报告与产品包提交） | 已完成 | {BASE}截图1.png / 截图2.png / 截图3.png |

## 二、产品共同要求自查（考核方案 4.2）

| # | 要求 | 自查结果 |
| --- | --- | --- |
| 1 | 兑现承诺 | 报告第 1、2、4、5 节的技能名片、结构化招募卡、可解释匹配、申请审核、5 项清单均已实现 |
| 2 | 对准客户 | 页面文案、角色、赛事与示例围绕高校创新创业比赛组队场景 |
| 3 | 功能收敛 | 主流程为“填名片—发现/发布—申请/审核—成队清单”，无无关模块 |
| 4 | 有差异化 | 可解释匹配度＋成队前 5 项清单＋联系方式仅成员可见 |
| 5 | Git 仓库 | 源码已推送至公开仓库，仓库地址可访问 |
| 6 | README 门面 | README 按“是什么—给谁用—怎么用—去哪下载—已知限制”组织，配主界面截图 |
| 7 | Release 下载包 | Release v1.0.0 上传完整可部署源码 ZIP，下载链接为 /-/releases/download/ 直链 |
| 8 | 打包完整 | 解压后包含完整源码、package.json、README、运行说明、合规自检，按说明可运行 |
| 9 | 三张截图 | 截图1主界面（含地址栏）、截图2操作结果（申请通过后成员数 3/4）、截图3 Git 仓库首页；均标注时间、设备与浏览器 |

## 三、A 套网页应用附加要求自查

| # | 要求 | 自查结果 |
| --- | --- | --- |
| A1 | 链接可达、打开就能用 | https://teammate.alexai.work/ 可直接打开，无需登录即可浏览；已配置自动 HTTPS |
| A2 | 核心流程通 | 演示账号可完成登录、浏览项目、提交申请、发起人通过、成员入队、查看联系方式与勾选清单 |
| A3 | 内容真实 | 预置 10 位同学、12 个在招项目、30 条申请；页面按钮与数据均可交互，不是占位符 |
| A4 | 界面清楚 | 首页主标题、统计数字、筛选栏与项目卡片层级清晰，支持浅色/深色主题 |

## 四、合规与边界自查

- 演示数据中姓名、学校、联系方式均为虚构化名，不对应真实个人；未使用真实手机号、身份证号、学号等敏感信息。
- 联系方式仅项目发起人与已通过成员可见，未登录用户无法查看。
- 不提供站内即时聊天、文件上传、在线支付、资金托管、简历代写等服务。
- 匹配度是规则计算，不是 AI 推荐；页面已注明“匹配度只是参考，合不合拍还要聊过才知道”。
- 页面全部为浅色/深色主题适配，截图采用浅色主题。
- 源码中未硬编码任何第三方密钥、Token 或账号密码；演示账号为种子数据专用账号。
"""

SRC_ZIP = os.path.join(OUT, "campus-teammate-v1.0.0-source.zip")
PKG_ZIP = os.path.join(OUT, f"{BASE}产品包.zip")

EXCLUDE_DIRS = {"node_modules", ".git", "dist", "dist-edgeone", "dist-test-fn", ".edgeone", ".demo-site",
                "deliverables", "data", "drawio_src"}
EXCLUDE_FILES_PREFIX = ("edgeone-deploy", "fn-test-deploy", "screen-test")
EXCLUDE_EXACT = {os.path.join("tools", "drawio"), os.path.join("tools", "pw", "node_modules")}


def should_skip(rel):
    parts = rel.replace("\\", "/").split("/")
    if any(p in EXCLUDE_DIRS for p in parts[:-1]):
        return True
    if rel.replace("\\", "/").startswith("tools/drawio/") or rel.replace("\\", "/").startswith("tools/pw/node_modules/"):
        return True
    if rel.replace("\\", "/").startswith("tools/") and os.path.basename(rel).endswith(".log"):
        return True
    if rel.replace("\\", "/").startswith("tools/") and os.path.basename(rel) in ("screen-test.png",):
        return True
    if os.path.basename(rel).endswith(".sqlite") or os.path.basename(rel).endswith(".zip"):
        return True
    if os.path.basename(rel) in ("_check.pdf",) or rel.startswith("deliverables"):
        return True
    return False


# 1) Release source zip (project root files, single top folder)
with zipfile.ZipFile(SRC_ZIP, "w", zipfile.ZIP_DEFLATED) as z:
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
        for fn in filenames:
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, ROOT)
            if should_skip(rel):
                continue
            z.write(full, os.path.join("campus-teammate", rel))

# 2) Product package zip: report, screenshots, source zip, run doc, compliance doc
with zipfile.ZipFile(PKG_ZIP, "w", zipfile.ZIP_DEFLATED) as z:
    z.write(pdf, f"{BASE}项目报告.pdf")
    for i in range(1, 4):
        z.write(os.path.join(OUT, f"{BASE}截图{i}.png"), f"{BASE}截图{i}.png")
    z.write(SRC_ZIP, "产品源码/campus-teammate-v1.0.0-source.zip")
    z.writestr("运行说明.md", RUN_DOC)
    z.writestr("合规自检.md", CHECK_DOC)
    # include source tree itself too (unzipped) so reviewers can browse without extracting nested zip
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
        for fn in filenames:
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, ROOT)
            if should_skip(rel):
                continue
            z.write(full, os.path.join("产品源码", "campus-teammate", rel))

print("SRC_ZIP", SRC_ZIP, os.path.getsize(SRC_ZIP))
print("PKG_ZIP", PKG_ZIP, os.path.getsize(PKG_ZIP))
