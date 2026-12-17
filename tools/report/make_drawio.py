# -*- coding: utf-8 -*-
"""生成 4 张 draw.io 图（.drawio 源文件），供 draw.io CLI 导出 PNG。"""
import json, os, html
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(BASE, "docs", "figures")
SRC = os.path.join(OUT, "drawio")
os.makedirs(SRC, exist_ok=True)
stats = json.load(open(os.path.join(HERE, "stats.json"), encoding="utf-8"))

FONT = "Microsoft YaHei"
BLUE = "#1F4E79"; LBLUE = "#EAF2FB"; GOLD = "#B7860B"; LGOLD = "#FFF7E0"; GREEN = "#548235"; LGREEN = "#E8F3E2"; GRAY = "#595959"; LGRAY = "#F4F4F4"; RED = "#C00000"; LRED = "#FDEDED"; INK = "#1F2937"

class Diagram:
    def __init__(self, name, w, h):
        self.name = name; self.w = w; self.h = h; self.cells = []; self.n = 2
    def _id(self):
        self.n += 1; return f"{self.n}"
    def vertex(self, value, x, y, w, h, style="", attr=""):
        cid = self._id()
        safe = html.escape(value.replace("\n", "<br>"), quote=True)
        self.cells.append(f'<mxCell id="{cid}" value="{safe}" style="{style}" vertex="1" parent="1"><mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')
        return cid
    def box(self, value, x, y, w, h, fill="#FFFFFF", stroke=BLUE, fs=13, bold=False, rounded=1, align="center", color=INK, extra=""):
        style = (f"rounded={rounded};whiteSpace=wrap;html=1;fillColor={fill};strokeColor={stroke};strokeWidth=1.5;"
                 f"fontFamily={FONT};fontSize={fs};fontColor={color};fontStyle={1 if bold else 0};align={align};verticalAlign=middle;"
                 f"spacingLeft=10;spacingRight=10;spacingTop=4;spacingBottom=4;{extra}")
        return self.vertex(value, x, y, w, h, style)
    def text(self, value, x, y, w, h, fs=13, bold=False, color=INK, align="left", extra=""):
        style = (f"text;html=1;strokeColor=none;fillColor=none;fontFamily={FONT};fontSize={fs};fontColor={color};"
                 f"fontStyle={1 if bold else 0};align={align};verticalAlign=middle;whiteSpace=wrap;spacing=2;{extra}")
        return self.vertex(value, x, y, w, h, style)
    def line(self, value, x, y, w, h, color="#D0D7E2", pattern="solid"):
        style = f"line;strokeWidth=1.2;html=1;strokeColor={color};dashed={1 if pattern=='dash' else 0};dashPattern=6 4;"
        return self.vertex(value, x, y, w, h, style)
    def edge(self, source, target, value="", color=GRAY, width=1.8, dashed=False, extra="", label_bg="#FFFFFF", fs=11):
        cid = self._id()
        style = (f"edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;strokeColor={color};strokeWidth={width};"
                 f"endArrow=blockThin;endFill=1;endSize=8;dashed={1 if dashed else 0};dashPattern=6 4;"
                 f"fontFamily={FONT};fontSize={fs};fontColor={color};labelBackgroundColor={label_bg};{extra}")
        self.cells.append(f'<mxCell id="{cid}" value="{html.escape(value, quote=True)}" style="{style}" edge="1" parent="1" source="{source}" target="{target}"><mxGeometry relative="1" as="geometry"/></mxCell>')
        return cid
    def save(self, filename, page_bg="#FFFFFF"):
        xml = ('<mxfile host="app.diagrams.net" agent="drawio" version="24.0.0" type="device">'
               f'<diagram id="{self.name}" name="{self.name}">'
               f'<mxGraphModel dx="1400" dy="1000" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="{self.w}" pageHeight="{self.h}" background="{page_bg}" math="0" shadow="0">'
               '<root><mxCell id="0"/><mxCell id="1" parent="0"/>' + "".join(self.cells) + '</root></mxGraphModel></diagram></mxfile>')
        with open(os.path.join(SRC, filename), "w", encoding="utf-8") as f:
            f.write(xml)
        print("written", filename)

# ============================================================
# 图 1 系统架构
# ============================================================
d = Diagram("图1 系统架构", 1180, 880)
d.text("「队友」系统架构", 50, 22, 760, 44, fs=26, bold=True)
d.text("前后端同源部署（Express + SQLite） + 无后端静态演示双模式（GitHub Pages）", 50, 62, 900, 26, fs=13, color="#6B7280")
d.box("v1.0.0 · Vue 3 + Node.js 26", 930, 34, 200, 34, fill="#EEF4FA", stroke="#9DB9D6", fs=11, color=BLUE, extra="rounded=1;arcSize=40;")

# 用户层
u0 = d.box("", 50, 106, 1080, 72, fill=LGOLD, stroke=GOLD, rounded=1)
d.text("用户层", 68, 114, 120, 22, fs=13, bold=True, color=GOLD)
d.text("在校大学生（项目发起人 / 申请加入的队友）", 68, 140, 480, 24, fs=13, bold=True, color=INK)
d.text("浏览器访问 GitHub Pages 在线演示，或本机 npm start 启动的完整多服务", 560, 140, 550, 24, fs=11, color="#6B7280", align="right")

# 前端层
f0 = d.box("", 50, 220, 1080, 196, fill=LBLUE, stroke=BLUE, rounded=1)
d.text("前端层", 68, 228, 80, 22, fs=13, bold=True, color=BLUE)
d.text("Vue 3 · Vue Router 5 · Vite 8 · TypeScript 6 · Tailwind CSS 4 · daisyUI 5", 140, 228, 700, 22, fs=12, bold=True, color=BLUE)
d.text("SPA", 1040, 228, 74, 22, fs=10, color="#6B7280", align="right")
pages = ["发现项目", "项目详情", "发布招募", "我的组队", "技能名片", "登录 / 注册"]
px = 68
for p in pages:
    d.box(p, px, 262, 145, 38, fill="#FFFFFF", stroke="#8FB3D9", fs=12, extra="arcSize=30;")
    px += 156
d.box("API 适配层：生产模式调用 Express /api；静态演示模式由 demoApi.ts 以同一接口读写 localStorage", 68, 314, 1044, 40, fill="#F8FBFF", stroke="#B7CEE6", fs=11.5, color="#334155", extra="arcSize=16;")
d.text("组件：ProjectCard · MatchBadge · SpotlightCard（复用自 campus-coin-platform，保留原始许可）", 68, 364, 900, 22, fs=10.5, color="#6B7280")

# 后端层
b0 = d.box("", 50, 456, 1080, 220, fill=LGREEN, stroke=GREEN, rounded=1)
d.text("后端层", 68, 464, 80, 22, fs=13, bold=True, color=GREEN)
d.text("Node.js 26 · Express 5（server/）", 140, 464, 500, 22, fs=12, bold=True, color=GREEN)
d.text("REST /api", 1020, 464, 94, 22, fs=10, color="#6B7280", align="right")
mods = [
    ("认证与会话", "scrypt 密码哈希 · HttpOnly Cookie · 会话 7 天有效 · 过期清理", "#F7FCF5", GREEN),
    ("业务路由", "/api/auth/* · /api/profile · /api/projects* · /api/applications/* · /api/me/overview", "#F7FCF5", GREEN),
    ("匹配度引擎 match.js", "角色 40 + 技能 25 + 每周时间 20 + 目标赛事 15，返回逐条理由", "#F7FCF5", GREEN),
    ("校验与权限", "字段长度 / 角色与技能白名单 / 项目与申请状态机 / 联系方式仅成员可见", "#F7FCF5", GREEN),
]
mx = 68
for title, desc, fill, stroke in mods:
    d.box("", mx, 502, 249, 158, fill=fill, stroke="#A9C9A0", rounded=1)
    d.text(title, mx + 10, 510, 229, 24, fs=12.5, bold=True, color=GREEN)
    d.text(desc, mx + 10, 540, 229, 108, fs=10.5, color="#334155", align="left")
    mx += 259

# 数据层 & 交付
d0 = d.box("", 50, 726, 640, 118, fill=LGRAY, stroke=GRAY, rounded=1)
d.text("数据层", 68, 734, 80, 22, fs=13, bold=True, color=GRAY)
d.text("SQLite（Node 内置 node:sqlite，无需安装数据库）", 132, 734, 520, 22, fs=11, color="#6B7280")
px = 68
for tb in ["users", "sessions", "projects", "applications", "members"]:
    w = 54 + len(tb) * 6.5
    d.box(tb, px, 774, w, 34, fill="#FFFFFF", stroke="#9AA3AE", fs=11, color="#334155", extra="arcSize=24;fontFamily=Consolas;")
    px += w + 10
dep0 = d.box("", 710, 726, 420, 118, fill=LRED, stroke=RED, rounded=1)
d.text("交付与部署", 728, 734, 120, 22, fs=13, bold=True, color=RED)
d.text("GitHub Actions → GitHub Pages 静态演示", 728, 764, 384, 22, fs=11, color=INK)
d.text("前端以 VITE_DEMO_MODE=true 静态构建", 728, 790, 384, 22, fs=11, color=INK)
d.text("GitHub Release：完整可部署源码包（Express + SQLite）", 728, 816, 384, 22, fs=11, color=INK)

# 连线
d.edge(u0, f0, "浏览器 / HTTP", BLUE, 2.0, extra="exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
d.edge(f0, b0, "同源 /api · JSON · Cookie 会话", BLUE, 2.0, extra="exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
d.edge(b0, d0, "SQL 读写 · 参数化预编译语句", GREEN, 2.0, extra="exitX=0.28;exitY=1;entryX=0.28;entryY=0;")
d.edge(f0, dep0, "", GOLD, 1.6, dashed=True, extra="exitX=1;exitY=0.5;entryX=1;entryY=0.5;")
d.save("fig1-architecture.drawio")

# ============================================================
# 图 2 核心业务闭环（泳道）
# ============================================================
d = Diagram("图2 业务闭环", 1180, 700)
d.text("核心业务闭环：从技能名片到组队确认", 40, 22, 800, 44, fs=26, bold=True)
d.text("申请状态机：pending → accepted / rejected · 联系方式仅对团队成员可见", 40, 62, 900, 26, fs=13, color="#6B7280")

# 申请人泳道
d.box("", 40, 108, 1100, 252, fill="#F5F9FD", stroke="#C9D9EA", rounded=1)
d.text("申请人（找队友的同学）", 62, 122, 320, 26, fs=14, bold=True, color=BLUE)
steps_top = [
    ("① 填写技能名片", "角色 / 技能 / 每周可投入时间\n目标赛事 / 一句自我介绍", 62),
    ("② 浏览与匹配", "筛选赛事与角色 / 关键词搜索\n查看匹配分与逐条匹配理由", 330),
    ("③ 查看详情并申请", "选择招募中的角色\n填写自荐与每周可投入时间", 598),
    ("⑥ 成队后协作", "查看发起人联系方式\n共同勾选 5 项组队前确认清单", 866),
]
top_ids = []
for title, desc, x in steps_top:
    cid = d.box("", x, 162, 214, 160, fill="#FFFFFF", stroke=BLUE, rounded=1)
    d.text(title, x + 12, 174, 190, 26, fs=14, bold=True, color=BLUE)
    d.text(desc, x + 12, 210, 190, 80, fs=11.5, color="#334155", align="left")
    top_ids.append(cid)

# 发起人泳道
d.box("", 40, 396, 1100, 252, fill="#FBF8EF", stroke="#EADFB8", rounded=1)
d.text("项目发起人（缺队友的团队）", 62, 410, 340, 26, fs=14, bold=True, color=GOLD)
steps_bottom = [
    ("发布结构化招募卡", "缺什么角色 / 希望技能\n每周小时 / 截止日期 / 联系方式", 62),
    ("④ 处理收到的申请", "查看自荐、技能名片与投入时间\n通过或婉拒；满员后不可再通过", 390),
    ("⑤ 通过后加入团队", "申请状态改为 accepted\n成员数 +1，联系方式对成员可见", 718),
]
bot_ids = []
for title, desc, x in steps_bottom:
    cid = d.box("", x, 450, 240, 160, fill="#FFFFFF", stroke=GOLD, rounded=1)
    d.text(title, x + 12, 462, 216, 26, fs=14, bold=True, color=GOLD)
    d.text(desc, x + 12, 498, 216, 80, fs=11.5, color="#334155", align="left")
    bot_ids.append(cid)

# 连线
d.edge(top_ids[0], top_ids[1], "", BLUE, 2, extra="exitX=1;exitY=0.5;entryX=0;entryY=0.5;")
d.edge(top_ids[1], top_ids[2], "", BLUE, 2, extra="exitX=1;exitY=0.5;entryX=0;entryY=0.5;")
d.edge(top_ids[2], top_ids[3], "", BLUE, 2, extra="exitX=1;exitY=0.5;entryX=0;entryY=0.5;")
d.edge(bot_ids[0], top_ids[1], "招募卡出现在发现页", GOLD, 1.5, dashed=True, extra="exitX=0.5;exitY=0;entryX=0.25;entryY=1;")
d.edge(top_ids[2], bot_ids[1], "提交申请（pending）", BLUE, 2, extra="exitX=0.35;exitY=1;entryX=0.5;entryY=0;")
d.edge(bot_ids[1], bot_ids[2], "", GOLD, 2, extra="exitX=1;exitY=0.5;entryX=0;entryY=0.5;")
d.edge(bot_ids[2], top_ids[3], "审核通过（accepted）", GOLD, 2, extra="exitX=0.62;exitY=0;entryX=0.5;entryY=1;")
d.text("婉拒：申请状态改为 rejected，申请人可在「我申请的」看到结果；项目满员或停止招募后不再允许新申请与通过。", 62, 650, 1060, 24, fs=11, color="#6B7280")
d.save("fig2-flow.drawio")

# ============================================================
# 图 3 角色需求分布（draw.io 条形图）
# ============================================================
role_counts = stats["roleCounts"]
roles = sorted(role_counts.items(), key=lambda kv: (-kv[1], kv[0]))
W, H = 1060, 760
d = Diagram("图3 角色需求分布", W, H)
d.text("种子项目最缺谁？——12 个项目中正在招募各角色的项目数", 50, 26, 940, 40, fs=24, bold=True)
d.text("统计口径：projects.roles_needed_json；同一项目同一角色计 1 次（种子数据，多角色项目分别计入）", 50, 66, 940, 24, fs=12, color="#6B7280")
top_y = 138; row_h = 58; bar_x = 250; unit = 105; max_len = 6
# 竖向参考线
for v in range(1, 7):
    x = bar_x + v * unit
    d.line("", x, 118, 1, 30 + len(roles) * row_h + 6, "#E2E8F0")
    d.text(str(v), x - 14, 92, 28, 20, fs=11, color="#6B7280", align="center")
d.line("", bar_x, 114, 1, 30 + len(roles) * row_h + 6, "#94A3B8")
for i, (role, cnt) in enumerate(roles):
    y = top_y + i * row_h
    d.text(role, 60, y, 170, 34, fs=14, bold=(i < 2), color=INK, align="right")
    color = BLUE if cnt >= 4 else ("#3E7CB1" if cnt == 3 else "#9DC3E6")
    d.box("", bar_x + 2, y + 2, cnt * unit, 30, fill=color, stroke=color, rounded=1, extra="arcSize=24;")
    d.text(str(cnt), bar_x + cnt * unit + 14, y, 40, 34, fs=14, bold=True, color=color, align="left")
d.text("单位：项目数（个）", bar_x, top_y + len(roles) * row_h + 8, 260, 22, fs=11, color="#6B7280")
d.text("数据来源：server/seed.js 种子数据 → tools/report/collect.mjs 统计；高亮为需求 ≥ 4 个项目的角色", 50, H - 40, 940, 22, fs=10.5, color="#9CA3AF")
d.save("fig3-roles.drawio")

# ============================================================
# 图 4 演示账号匹配分（draw.io 条形图）
# ============================================================
matches = sorted(stats["matches"], key=lambda m: -m["score"])
W, H = 1100, 800
d = Diagram("图4 演示账号匹配分", W, H)
d.text("可解释匹配度实测：演示账号林溪对 11 个项目的匹配分", 50, 26, 1000, 40, fs=24, bold=True)
d.text("匹配度 = 角色 40 + 技能 25 + 每周时间 20 + 目标赛事 15（0—100 分）；本人发起的项目不计算匹配度", 50, 66, 1000, 24, fs=12, color="#6B7280")
# 账号画像标签
d.box("林溪 · 金融学院 金融学 大二", 50, 106, 230, 32, fill="#EAF2FB", stroke="#8FB3D9", fs=12, bold=True, color=BLUE, extra="arcSize=30;")
d.box("角色：财务分析 / 市场调研", 290, 106, 215, 32, fill="#FFF7E0", stroke="#D6B45C", fs=11.5, color=GOLD, extra="arcSize=30;")
d.box("技能：财务建模 / 商业计划书 / 问卷调研 / 数据分析", 515, 106, 390, 32, fill="#F4F4F4", stroke="#9AA3AE", fs=11, color="#334155", extra="arcSize=30;")
d.box("每周 10h · 大创 / 挑战杯", 915, 106, 155, 32, fill="#F4F4F4", stroke="#9AA3AE", fs=10.5, color="#334155", extra="arcSize=30;")

bar_x = 260; unit = 7.2; top_y = 176; row_h = 47
# 60 分参考线
x60 = bar_x + 60 * unit
d.line("", x60, top_y - 12, 1, len(matches) * row_h + 10, GOLD, pattern="dash")
d.text("60 分 · 比较匹配线", x60 + 8, top_y - 34, 180, 20, fs=11, bold=True, color=GOLD, align="left")
for i, m in enumerate(matches):
    y = top_y + i * row_h
    score = m["score"]
    color = BLUE if score >= 60 else (GOLD if score >= 35 else "#9CA3AF")
    d.text(m["title"], 56, y, 190, 30, fs=13, bold=(i < 3), color=INK, align="right")
    d.box("", bar_x, y + 2, max(2, score * unit), 26, fill=color, stroke=color, rounded=1, extra="arcSize=20;")
    d.text(f"{score} 分", bar_x + score * unit + 10, y, 70, 30, fs=12.5, bold=True, color=color, align="left")
# 轴
d.text("0", bar_x - 5, top_y + len(matches) * row_h + 2, 24, 20, fs=10.5, color="#6B7280", align="center")
for v in (20, 40, 60, 80, 100):
    x = bar_x + v * unit
    d.line("", x, top_y + len(matches) * row_h + 2, 1, 8, "#94A3B8")
    d.text(str(v), x - 16, top_y + len(matches) * row_h + 12, 32, 20, fs=10.5, color="#6B7280", align="center")
d.text("匹配度（分）", bar_x + 60 * unit + 10, top_y + len(matches) * row_h + 34, 160, 20, fs=11, color="#6B7280", align="center")
d.text("数据来源：tools/report/collect.mjs 调用 server/match.js computeMatch() 实测；蓝色 ≥ 60，金色 35—59，灰色 < 35", 50, H - 34, 1000, 22, fs=10.5, color="#9CA3AF")
d.save("fig4-match.drawio")
