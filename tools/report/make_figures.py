# -*- coding: utf-8 -*-
import json, os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
from matplotlib import font_manager

for f in [r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\simhei.ttf"]:
    if os.path.exists(f):
        font_manager.fontManager.addfont(f)
plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei"]
plt.rcParams["axes.unicode_minus"] = False

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(BASE, "docs", "figures")
os.makedirs(OUT, exist_ok=True)
stats = json.load(open(os.path.join(HERE, "stats.json"), encoding="utf-8"))

BLUE = "#1f4e79"; LBLUE = "#dbe8f4"; GOLD = "#bf9000"; LGOLD = "#f7ecc8"; GREEN = "#548235"; LGREEN = "#e2efda"; GRAY = "#595959"; LGRAY = "#f2f2f2"; RED = "#c00000"

def box(ax, x, y, w, h, title, lines=None, fc=LBLUE, ec=BLUE, fs=10, tfs=11):
    patch = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.012,rounding_size=0.025", linewidth=1.2, edgecolor=ec, facecolor=fc)
    ax.add_patch(patch)
    ax.text(x + w / 2, y + h - 0.07, title, ha="center", va="top", fontsize=tfs, fontweight="bold", color=ec)
    if lines:
        for i, line in enumerate(lines):
            ax.text(x + w / 2, y + h - 0.16 - i * 0.065, line, ha="center", va="top", fontsize=fs, color="#222222")

def arrow(ax, p1, p2, color=GRAY, style="-|>", lw=1.4, ls="-"):
    a = FancyArrowPatch(p1, p2, arrowstyle=style, mutation_scale=12, linewidth=lw, color=color, linestyle=ls, shrinkA=2, shrinkB=2)
    ax.add_patch(a)

# ---------------- 图 1 系统架构图 ----------------
fig, ax = plt.subplots(figsize=(8.2, 5.4), dpi=200)
ax.set_xlim(0, 1); ax.set_ylim(0, 1); ax.axis("off")

box(ax, 0.04, 0.80, 0.92, 0.14, "用户层：在校大学生（项目发起人 / 申请加入的队友）", ["浏览器访问在线演示（GitHub Pages）或本机 npm start 启动的完整服务"], fc=LGOLD, ec=GOLD, fs=9, tfs=10.5)
box(ax, 0.04, 0.54, 0.92, 0.21, "前端层：Vue 3 + Vue Router + Vite + TypeScript + Tailwind CSS 4 + daisyUI 5", [
    "发现项目（筛选 / 排序） · 项目详情（匹配理由 / 申请 / 审核） · 发布招募 · 我的组队 · 技能名片 · 登录注册",
    "API 适配层：生产模式调用 Express /api；静态演示模式由 demoApi.ts 在浏览器 localStorage 模拟同一接口"],
    fc=LBLUE, ec=BLUE, fs=9, tfs=10.5)
box(ax, 0.04, 0.26, 0.92, 0.22, "后端层：Node.js 26 + Express 5（server/）", [
    "认证与会话：scrypt 密码哈希 + HttpOnly 会话 Cookie（7 天） · 权限校验：仅发起人可审核 / 仅成员可勾选清单",
    "业务路由：/api/auth/* · /api/profile · /api/projects* · /api/applications/* · /api/me/overview",
    "领域逻辑：match.js 可解释匹配度引擎（角色 40 + 技能 25 + 时间 20 + 赛事 15）",
    "校验与错误处理：字段长度 / 角色与技能白名单 / 状态机校验 / 联系方式仅成员可见"],
    fc=LGREEN, ec=GREEN, fs=9, tfs=10.5)
box(ax, 0.04, 0.04, 0.60, 0.16, "数据层：SQLite（node:sqlite 内置驱动）", [
    "users · sessions · projects · applications · members"],
    fc=LGRAY, ec=GRAY, fs=9, tfs=10.5)
box(ax, 0.68, 0.04, 0.28, 0.16, "交付与部署", ["GitHub 仓库 + Actions 自动部署 Pages", "Release：完整可部署源码包"], fc="#fdf2f2", ec=RED, fs=8.5, tfs=10)

arrow(ax, (0.5, 0.80), (0.5, 0.75), BLUE)
arrow(ax, (0.5, 0.54), (0.5, 0.48), BLUE)
ax.text(0.515, 0.51, "HTTP / JSON（同源，Cookie 会话）", fontsize=8.5, color=GRAY, ha="left", va="center")
arrow(ax, (0.5, 0.26), (0.5, 0.20), GREEN)
ax.text(0.515, 0.23, "SQL 读写（参数化预编译语句）", fontsize=8.5, color=GRAY, ha="left", va="center")
arrow(ax, (0.96, 0.54), (0.96, 0.44), GOLD, style="-", ls="--")
ax.text(0.955, 0.49, "静态构建", fontsize=8.5, color=GOLD, ha="right", va="center")
ax.set_title("「队友」系统架构：前后端同源部署 + 无后端静态演示双模式", fontsize=12, fontweight="bold", pad=10)
fig.tight_layout()
fig.savefig(os.path.join(OUT, "fig1-architecture.png"), bbox_inches="tight")
plt.close(fig)

# ---------------- 图 2 业务流程图 ----------------
fig, ax = plt.subplots(figsize=(8.4, 4.2), dpi=200)
ax.set_xlim(0, 1); ax.set_ylim(0, 1); ax.axis("off")

# swimlane bands
ax.add_patch(FancyBboxPatch((0.02, 0.53), 0.96, 0.40, boxstyle="round,pad=0.01", facecolor="#f5f9fd", edgecolor="#c9d9ea"))
ax.add_patch(FancyBboxPatch((0.02, 0.08), 0.96, 0.40, boxstyle="round,pad=0.01", facecolor="#fbf8ef", edgecolor="#eadfb8"))
ax.text(0.035, 0.895, "申请人（找队友的同学）", fontsize=10, fontweight="bold", color=BLUE)
ax.text(0.035, 0.445, "项目发起人（缺队友的团队）", fontsize=10, fontweight="bold", color=GOLD)

steps_top = [
    (0.04, 0.62, 0.19, 0.20, "① 填写技能名片", "角色 / 技能 / 每周时间 / 目标赛事"),
    (0.27, 0.62, 0.19, 0.20, "② 浏览与匹配", "筛选赛事与角色，查看匹配分与理由"),
    (0.50, 0.62, 0.19, 0.20, "③ 查看详情并申请", "选择招募角色，填写自荐与每周投入"),
    (0.73, 0.62, 0.23, 0.20, "⑥ 成队后协作", "查看联系方式，共同确认 5 项清单"),
]
for x, y, w, h, t, s in steps_top:
    box(ax, x, y, w, h, t, [s], fc=LBLUE, ec=BLUE, fs=8, tfs=9.5)
steps_bottom = [
    (0.04, 0.14, 0.22, 0.20, "发布结构化招募卡", "缺什么角色 / 技能 / 每周小时 / 截止日"),
    (0.31, 0.14, 0.22, 0.20, "④ 处理收到的申请", "查看自荐与技能名片，通过或婉拒"),
    (0.58, 0.14, 0.22, 0.20, "⑤ 通过后加入团队", "成员数 +1，联系方式对成员可见"),
]
for x, y, w, h, t, s in steps_bottom:
    box(ax, x, y, w, h, t, [s], fc=LGOLD, ec=GOLD, fs=8, tfs=9.5)

arrow(ax, (0.23, 0.72), (0.27, 0.72))
arrow(ax, (0.46, 0.72), (0.50, 0.72))
arrow(ax, (0.69, 0.72), (0.73, 0.72))
arrow(ax, (0.595, 0.62), (0.42, 0.34), BLUE, lw=1.2)
ax.text(0.455, 0.47, "提交申请（pending）", fontsize=8, color=BLUE, ha="right")
arrow(ax, (0.53, 0.24), (0.58, 0.24))
arrow(ax, (0.69, 0.34), (0.76, 0.62), GOLD, lw=1.2)
ax.text(0.725, 0.47, "审核通过（accepted）", fontsize=8, color=GOLD, ha="left")

ax.set_title("核心业务闭环：从技能名片到组队确认（申请状态机：pending → accepted / rejected）", fontsize=11.5, fontweight="bold", pad=8)
fig.tight_layout()
fig.savefig(os.path.join(OUT, "fig2-flow.png"), bbox_inches="tight")
plt.close(fig)

# ---------------- 图 3 角色需求分布 ----------------
role_counts = stats["roleCounts"]
roles = sorted(role_counts.items(), key=lambda kv: kv[1])
names = [k for k, v in roles]; vals = [v for k, v in roles]
fig, ax = plt.subplots(figsize=(7.0, 3.6), dpi=200)
bars = ax.barh(names, vals, color=["#9dc3e6" if v < 5 else BLUE for v in vals], height=0.62)
for b, v in zip(bars, vals):
    ax.text(v + 0.08, b.get_y() + b.get_height() / 2, str(v), va="center", fontsize=9)
ax.set_xlabel("在 12 个种子项目中「正在招募」该角色的项目数", fontsize=9)
ax.set_xlim(0, max(vals) + 1.2)
ax.tick_params(labelsize=9)
ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
ax.set_title("种子项目最缺谁：视觉设计 6 个项目、技术开发与财务分析各 4 个", fontsize=10.5, pad=8)
fig.tight_layout()
fig.savefig(os.path.join(OUT, "fig3-roles.png"), bbox_inches="tight")
plt.close(fig)

# ---------------- 图 4 演示账号匹配分 ----------------
matches = stats["matches"]
labels = [f"{m['title']}" for m in matches]
scores = [m["score"] for m in matches]
order = sorted(range(len(scores)), key=lambda i: scores[i])
labels = [labels[i] for i in order]; scores = [scores[i] for i in order]
colors = [BLUE if s >= 60 else (GOLD if s >= 35 else "#a6a6a6") for s in scores]
fig, ax = plt.subplots(figsize=(7.4, 3.8), dpi=200)
bars = ax.barh(labels, scores, color=colors, height=0.62)
for b, v in zip(bars, scores):
    ax.text(v + 1.2, b.get_y() + b.get_height() / 2, str(v), va="center", fontsize=8.5)
ax.axvline(60, color=GOLD, linestyle="--", linewidth=1.2)
ax.text(60.8, len(labels) - 0.6, "60 分：比较匹配线", fontsize=7.5, color=GOLD, va="top")
ax.set_xlim(0, 100)
ax.set_xlabel("匹配度（分）：角色 40 + 技能 25 + 时间 20 + 赛事 15", fontsize=9)
ax.tick_params(axis="y", labelsize=8.5); ax.tick_params(axis="x", labelsize=8)
ax.spines["top"].set_visible(False); ax.spines["right"].set_visible(False)
ax.set_title("演示账号林溪（财务分析 / 市场调研）对 11 个非本人项目的匹配分", fontsize=10.5, pad=8)
fig.tight_layout()
fig.savefig(os.path.join(OUT, "fig4-match.png"), bbox_inches="tight")
plt.close(fig)
print("figures written to", OUT)
