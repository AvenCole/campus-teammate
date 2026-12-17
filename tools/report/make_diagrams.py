# -*- coding: utf-8 -*-
"""生成 fig1 系统架构图与 fig2 业务流程图（修正版）"""
import os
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

BASE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.path.join(BASE, "docs", "figures")
os.makedirs(OUT, exist_ok=True)
BLUE = "#1f4e79"; LBLUE = "#dbe8f4"; GOLD = "#b7860b"; LGOLD = "#f7ecc8"; GREEN = "#548235"; LGREEN = "#e2efda"; GRAY = "#595959"; LGRAY = "#f2f2f2"; RED = "#c00000"

def box(ax, x, y, w, h, title, lines, fc, ec, tfs=10.5, fs=8.8):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.006,rounding_size=0.02", linewidth=1.3, edgecolor=ec, facecolor=fc))
    ax.text(x + w / 2, y + h - 0.035, title, ha="center", va="top", fontsize=tfs, fontweight="bold", color=ec)
    n = max(1, len(lines))
    body_top = y + h - 0.105
    body_bottom = y + 0.02
    step = (body_top - body_bottom) / n
    for i, line in enumerate(lines):
        cy = body_top - step * (i + 0.45)
        ax.text(x + w / 2, cy, line, ha="center", va="center", fontsize=fs, color="#1f1f1f")

def arrow(ax, p1, p2, color=GRAY, lw=1.5, ls="-"):
    ax.add_patch(FancyArrowPatch(p1, p2, arrowstyle="-|>", mutation_scale=12, linewidth=lw, color=color, linestyle=ls, shrinkA=1, shrinkB=1))

fig, ax = plt.subplots(figsize=(8.4, 6.4), dpi=200)
ax.set_xlim(0, 1); ax.set_ylim(0, 1); ax.axis("off")

box(ax, 0.03, 0.855, 0.94, 0.11, "用户层：在校大学生（项目发起人 / 申请加入的队友）",
    ["浏览器访问 GitHub Pages 在线演示，或访问本机 npm start 启动的完整服务"], LGOLD, GOLD, 10.5, 8.8)
box(ax, 0.03, 0.615, 0.94, 0.185, "前端层：Vue 3 + Vue Router + Vite + TypeScript + Tailwind CSS 4 + daisyUI 5",
    ["页面：发现项目 · 项目详情 · 发布招募 · 我的组队 · 技能名片 · 登录 / 注册",
     "适配层：生产模式调用 Express /api；静态演示模式由 demoApi.ts 用同一接口读写 localStorage"], LBLUE, BLUE, 10.5, 8.6)
box(ax, 0.03, 0.30, 0.94, 0.25, "后端层：Node.js 26 + Express 5（server/）",
    ["认证与会话：scrypt 密码哈希 + HttpOnly 会话 Cookie（7 天）；权限校验：仅发起人审核、仅成员勾选清单",
     "业务路由：/api/auth/* · /api/profile · /api/projects* · /api/applications/* · /api/me/overview",
     "领域逻辑：match.js 可解释匹配度（角色 40 + 技能 25 + 时间 20 + 赛事 15）",
     "输入校验：字段长度 / 角色与技能白名单 / 项目与申请状态机 / 联系方式仅成员可见"], LGREEN, GREEN, 10.5, 8.4)
box(ax, 0.03, 0.045, 0.57, 0.155, "数据层：SQLite（node:sqlite 内置驱动）",
    ["users · sessions · projects · applications · members", "参数化预编译语句；外键约束与唯一索引"], LGRAY, GRAY, 10.5, 8.6)
box(ax, 0.64, 0.045, 0.33, 0.155, "交付与部署",
    ["GitHub 仓库 + Actions → Pages", "Release：完整可部署源码包"], "#fdf1f1", RED, 10, 8.4)

arrow(ax, (0.5, 0.855), (0.5, 0.80), BLUE)
arrow(ax, (0.5, 0.615), (0.5, 0.55), BLUE)
ax.text(0.515, 0.582, "HTTP / JSON（同源 + Cookie 会话）", fontsize=8.2, color=GRAY, ha="left", va="center")
arrow(ax, (0.32, 0.30), (0.32, 0.20), GREEN)
ax.text(0.335, 0.25, "SQL 读写", fontsize=8.2, color=GRAY, ha="left", va="center")
arrow(ax, (0.93, 0.615), (0.93, 0.20), GOLD, ls="--")
ax.text(0.92, 0.40, "静态构建\n(演示模式)", fontsize=8, color=GOLD, ha="right", va="center")
ax.set_title("「队友」系统架构：前后端同源部署 + 无后端静态演示双模式", fontsize=12, fontweight="bold", pad=10)
fig.tight_layout()
fig.savefig(os.path.join(OUT, "fig1-architecture.png"), bbox_inches="tight")
plt.close(fig)

# ---- 业务流程图（修正文字溢出） ----
fig, ax = plt.subplots(figsize=(8.6, 4.4), dpi=200)
ax.set_xlim(0, 1); ax.set_ylim(0, 1); ax.axis("off")
ax.add_patch(FancyBboxPatch((0.02, 0.53), 0.96, 0.40, boxstyle="round,pad=0.008", facecolor="#f5f9fd", edgecolor="#c9d9ea"))
ax.add_patch(FancyBboxPatch((0.02, 0.08), 0.96, 0.40, boxstyle="round,pad=0.008", facecolor="#fbf8ef", edgecolor="#eadfb8"))
ax.text(0.035, 0.895, "申请人（找队友的同学）", fontsize=10, fontweight="bold", color=BLUE)
ax.text(0.035, 0.445, "项目发起人（缺队友的团队）", fontsize=10, fontweight="bold", color=GOLD)

def fbox(x, y, w, h, title, lines, fc, ec):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.006,rounding_size=0.02", linewidth=1.2, edgecolor=ec, facecolor=fc))
    ax.text(x + w / 2, y + h - 0.035, title, ha="center", va="top", fontsize=9.3, fontweight="bold", color=ec)
    for i, line in enumerate(lines):
        ax.text(x + w / 2, y + h - 0.105 - i * 0.05, line, ha="center", va="top", fontsize=7.6, color="#1f1f1f")

top = [
    (0.035, 0.60, 0.20, 0.22, "① 填写技能名片", ["角色 / 技能 / 每周时间", "目标赛事 / 一句自我介绍"]),
    (0.275, 0.60, 0.20, 0.22, "② 浏览与匹配", ["筛选赛事与角色", "查看匹配分与逐条理由"]),
    (0.515, 0.60, 0.20, 0.22, "③ 查看详情并申请", ["选择招募角色", "填写自荐与每周投入"]),
    (0.755, 0.60, 0.21, 0.22, "⑥ 成队后协作", ["查看联系方式", "共同确认 5 项组队清单"]),
]
for x, y, w, h, t, ls in top:
    fbox(x, y, w, h, t, ls, LBLUE, BLUE)
bottom = [
    (0.035, 0.13, 0.23, 0.21, "发布结构化招募卡", ["缺什么角色 / 技能", "每周小时 / 截止日期"]),
    (0.335, 0.13, 0.23, 0.21, "④ 处理收到的申请", ["查看自荐与技能名片", "通过或婉拒"]),
    (0.635, 0.13, 0.23, 0.21, "⑤ 通过后加入团队", ["成员数 +1，状态改 accepted", "联系方式对成员可见"]),
]
for x, y, w, h, t, ls in bottom:
    fbox(x, y, w, h, t, ls, LGOLD, GOLD)

arrow(ax, (0.235, 0.71), (0.275, 0.71))
arrow(ax, (0.475, 0.71), (0.515, 0.71))
arrow(ax, (0.715, 0.71), (0.755, 0.71))
arrow(ax, (0.615, 0.60), (0.45, 0.34), BLUE, lw=1.2)
ax.text(0.52, 0.48, "提交申请（pending）", fontsize=7.8, color=BLUE, ha="right")
arrow(ax, (0.565, 0.235), (0.635, 0.235))
arrow(ax, (0.75, 0.34), (0.81, 0.60), GOLD, lw=1.2)
ax.text(0.77, 0.48, "审核通过（accepted）", fontsize=7.8, color=GOLD, ha="left")
ax.set_title("核心业务闭环：从技能名片到组队确认（申请状态机：pending → accepted / rejected）", fontsize=11.3, fontweight="bold", pad=8)
fig.tight_layout()
fig.savefig(os.path.join(OUT, "fig2-flow.png"), bbox_inches="tight")
plt.close(fig)
print("fig1 & fig2 regenerated")
