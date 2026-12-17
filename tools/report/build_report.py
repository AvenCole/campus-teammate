# -*- coding: utf-8 -*-
import os, re, sys, json
from datetime import datetime
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(ROOT, "deliverables")
os.makedirs(OUT_DIR, exist_ok=True)

# 从课程设计提交说明中读取真实姓名，不在脚本中硬编码
with open(r"D:\Code\A_Project\worth-it\submission\00-提交说明.md", "r", encoding="utf-8") as f:
    head = f.read(500)
m = re.search(r"作者：(.+?)\s*学号：(\d+)", head)
if not m:
    raise SystemExit("无法读取姓名/学号")
NAME = m.group(1).strip()
STUDENT_ID = m.group(2).strip()
NOW = datetime.now()
SHOT_TIME = "2026-12-17 21:55"
DOCX_PATH = os.path.join(OUT_DIR, f"{STUDENT_ID}-{NAME}-项目报告.docx")
PDF_PATH = os.path.join(OUT_DIR, f"{STUDENT_ID}-{NAME}-项目报告.pdf")

FIG = os.path.join(ROOT, "docs", "figures")
SHOTS = os.path.join(ROOT, "docs", "screenshots")

CN_FONT = "宋体"
EN_FONT = "Times New Roman"


def set_run_font(run, size=12, bold=None, color=None):
    run.font.name = EN_FONT
    run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color:
        run.font.color.rgb = RGBColor(*color)
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:ascii"), EN_FONT)
    rFonts.set(qn("w:hAnsi"), EN_FONT)
    rFonts.set(qn("w:eastAsia"), CN_FONT)


def style_font(style, size, bold=False):
    style.font.name = EN_FONT
    style.font.size = Pt(size)
    style.font.bold = bold
    style.font.color.rgb = RGBColor(0, 0, 0)
    rPr = style.element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:ascii"), EN_FONT)
    rFonts.set(qn("w:hAnsi"), EN_FONT)
    rFonts.set(qn("w:eastAsia"), CN_FONT)


doc = Document()
section = doc.sections[0]
section.page_width = Cm(21)
section.page_height = Cm(29.7)
section.top_margin = Cm(2.54)
section.bottom_margin = Cm(2.54)
section.left_margin = Cm(3.17)
section.right_margin = Cm(2.54 if False else 3.17)

# Normal style
normal = doc.styles["Normal"]
style_font(normal, 12)
normal.paragraph_format.line_spacing = 1.5
normal.paragraph_format.space_before = Pt(0)
normal.paragraph_format.space_after = Pt(0)

for name, size in (("Heading 1", 16), ("Heading 2", 14)):
    st = doc.styles[name]
    style_font(st, size, True)
    st.paragraph_format.space_before = Pt(10)
    st.paragraph_format.space_after = Pt(6)
    st.paragraph_format.line_spacing = 1.5
    st.paragraph_format.keep_with_next = True

# Footer page number
footer_p = section.footer.paragraphs[0]
footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = footer_p.add_run("第 ")
set_run_font(r, 10.5)
fld_begin = OxmlElement("w:fldChar"); fld_begin.set(qn("w:fldCharType"), "begin")
instr = OxmlElement("w:instrText"); instr.set(qn("xml:space"), "preserve"); instr.text = " PAGE "
fld_end = OxmlElement("w:fldChar"); fld_end.set(qn("w:fldCharType"), "end")
r2 = footer_p.add_run(); set_run_font(r2, 10.5)
r2._r.append(fld_begin); r2._r.append(instr); r2._r.append(fld_end)
r3 = footer_p.add_run(" 页"); set_run_font(r3, 10.5)


def para(text="", size=12, bold=False, align=None, indent=True, space_after=0, line=1.5):
    p = doc.add_paragraph()
    if align is not None:
        p.alignment = align
    pf = p.paragraph_format
    pf.line_spacing = line
    pf.space_before = Pt(0)
    pf.space_after = Pt(space_after)
    if indent:
        pf.first_line_indent = Pt(size * 2)
    if text:
        run = p.add_run(text)
        set_run_font(run, size, bold)
    return p


def bullet(text, size=12):
    p = doc.add_paragraph(style="List Bullet")
    pf = p.paragraph_format
    pf.line_spacing = 1.5
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)
    r = p.add_run(text)
    set_run_font(r, size)
    return p


def h1(text):
    p = doc.add_paragraph(style="Heading 1")
    run = p.add_run(text)
    set_run_font(run, 16, True)
    return p


def h2(text):
    p = doc.add_paragraph(style="Heading 2")
    run = p.add_run(text)
    set_run_font(run, 14, True)
    return p


def set_cell_shading(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear"); shd.set(qn("w:color"), "auto"); shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def set_table_borders(table):
    tbl = table._tbl
    tblPr = tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "single"); el.set(qn("w:sz"), "4"); el.set(qn("w:space"), "0"); el.set(qn("w:color"), "000000")
        borders.append(el)
    tblPr.append(borders)


def repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    tblHeader = OxmlElement("w:tblHeader")
    tblHeader.set(qn("w:val"), "true")
    trPr.append(tblHeader)


def cell_text(cell, text, bold=False, size=10.5, align=WD_ALIGN_PARAGRAPH.LEFT):
    cell.text = ""
    p = cell.paragraphs[0]
    p.alignment = align
    pf = p.paragraph_format
    pf.line_spacing = 1.25
    pf.space_before = Pt(0)
    pf.space_after = Pt(0)
    r = p.add_run(str(text))
    set_run_font(r, size, bold)


def make_table(rows, widths=None, header=True, caption=None):
    if caption:
        cp = doc.add_paragraph()
        cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cp.paragraph_format.line_spacing = 1.25
        cp.paragraph_format.space_before = Pt(4)
        cp.paragraph_format.space_after = Pt(3)
        rr = cp.add_run(caption)
        set_run_font(rr, 10.5, True)
    table = doc.add_table(rows=len(rows), cols=len(rows[0]))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    set_table_borders(table)
    for i, row in enumerate(rows):
        for j, val in enumerate(row):
            cell = table.cell(i, j)
            is_head = header and i == 0
            cell_text(cell, val, bold=is_head, align=WD_ALIGN_PARAGRAPH.CENTER if is_head else WD_ALIGN_PARAGRAPH.LEFT)
            if is_head:
                set_cell_shading(cell, "D9D9D9")
            if widths and j < len(widths):
                cell.width = Cm(widths[j])
        if header and i == 0:
            repeat_header(table.rows[0])
    # spacing after table
    sp = doc.add_paragraph()
    sp.paragraph_format.line_spacing = 1.0
    sp.paragraph_format.space_after = Pt(2)
    return table


def add_figure(path, caption, width_cm=14.0):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.line_spacing = 1.0
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run()
    run.add_picture(path, width=Cm(width_cm))
    cp = doc.add_paragraph()
    cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cp.paragraph_format.line_spacing = 1.25
    cp.paragraph_format.space_before = Pt(0)
    cp.paragraph_format.space_after = Pt(6)
    r = cp.add_run(caption)
    set_run_font(r, 10.5)


def add_toc():
    p = doc.add_paragraph()
    run = p.add_run()
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), 'TOC \\o "1-2" \\h \\z \\u')
    inner_r = OxmlElement("w:r")
    t = OxmlElement("w:t")
    t.text = "右键选择“更新域”以生成目录"
    inner_r.append(t)
    fld.append(inner_r)
    p._p.append(fld)


# ---------------- 封面 ----------------
for _ in range(3):
    para("", indent=False)
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("《创新创业管理》"); set_run_font(r, 26, True)
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_after = Pt(30)
r = p.add_run("期末项目报告"); set_run_font(r, 26, True)

cover_rows = [
    ["姓名", NAME, "学号", STUDENT_ID],
    ["班级", "2024级", "项目名称", "队友——校园项目制组队与协作平台"],
    ["产品类型", "☑ 网页应用　□ B 应用程序", "提交日期", "2026 年 12 月 17 日"],
]
t = doc.add_table(rows=len(cover_rows), cols=4)
t.alignment = WD_TABLE_ALIGNMENT.CENTER
set_table_borders(t)
for i, row in enumerate(cover_rows):
    for j, val in enumerate(row):
        cell = t.cell(i, j)
        is_label = j in (0, 2)
        cell_text(cell, val, bold=is_label, size=12, align=WD_ALIGN_PARAGRAPH.CENTER if is_label else WD_ALIGN_PARAGRAPH.LEFT)
        if is_label:
            set_cell_shading(cell, "E7E6E6")
for _ in range(5):
    para("", indent=False)
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("河北金融学院"); set_run_font(r, 16, True)

doc.add_page_break()

# ---------------- 目录 ----------------
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_after = Pt(12)
r = p.add_run("目　录"); set_run_font(r, 16, True)
add_toc()
doc.add_page_break()

# ---------------- 一、项目摘要 ----------------
h1("一、项目摘要")
para("「队友」是一个面向高校学科竞赛与创新创业项目的项目制组队与协作平台。它把“找队友”从群聊里刷屏的「还招人吗」，变成一张结构化招募卡、一套可解释的匹配分和一份成队前必须对齐的 5 项清单：项目发起人写清缺什么角色、需要什么技能、每周投入多少小时、截止到什么时候；同学填好自己的技能名片后，系统按角色 40 分、技能 25 分、每周时间 20 分、目标赛事 15 分计算 0—100 分的匹配度，并逐条说明理由；双方都确认后，联系方式才向团队成员可见。")
para("产品主要给正在参加大创计划、挑战杯、中国国际大学生创新大赛、三创赛等比赛的本科生使用，尤其是跨学院组队、缺技术或设计队友的低年级项目发起人，以及想进项目但不知道从哪找起、也不愿在群里反复自我推销的同学。它解决的核心麻烦是：组队信息分散且不完整，判断合不合适全靠感觉，申请过程缺少筛选，成队后又常因分工、投入时间、署名和退出机制没提前说清而中途散伙。")
para("产品分为线上全栈体验版和本机完整多用户版。线上版地址为 https://teammate.alexai.work/ ，打开即可浏览 12 个在招项目、使用演示账号体验申请与审核；本机版通过 Node.js + Express 5 + 内置 SQLite 运行，可长期保存数据。源码仓库为 https://github.com/AvenCole/campus-teammate ，Release 提供完整可部署源码压缩包。")
make_table([
    ["核心指标", "当前实现"],
    ["演示数据规模", "10 位同学、12 个在招项目、30 条申请、21 条成员记录、8 支已组队项目"],
    ["匹配规则", "角色 40 + 技能 25 + 每周时间 20 + 目标赛事 15 = 100 分，返回逐条理由"],
    ["成队前清单", "分工、投入时间、目标节点、成果归属、退出机制 5 项，团队成员可逐项勾选"],
    ["权限边界", "联系方式仅项目发起人与已通过成员可见；未登录只能浏览公开项目"],
    ["技术形态", "Vue 3 + TypeScript 前端；Express 5 / Hono + 内存或 SQLite 数据层；Cloudflare Workers 线上部署"],
], caption="表 1　项目核心信息一览")

# ---------------- 二、客户与使用故事 ----------------
h1("二、客户与使用故事")
para("说明：以下两个人物故事是基于校园竞赛组队公开讨论、常见群聊场景与产品种子数据整理的典型使用情境，人物均为化名，不是实名访谈记录；它们用于把需求落到具体的人、时间和场景上。")
h2("（一）林溪：金融学院大二，第一次牵头打比赛")
para("2026 年 11 月，保定，河北金融学院。林溪和同学想用「小满仓——大学生小额闲置资金规划工具」参加学科竞赛。她熟悉财务分析和市场调研，也能写商业计划书，但团队只有两个人，缺一个能把网页做出来的技术同学和一个愿意打磨界面的视觉设计同学。")
para("她先在三个 QQ 群和两个微信群发了「招人」：没有写每周要投入多少时间，也没有写截止日期。两天里收到 20 多条「还招吗」「可以试试」，有人问她是不是做金融产品推销，有人加了微信后才知道每周只能投入 2 小时。她一条条回复、解释、再约时间，前后花了三个晚上，仍然没有找到合适的技术队友。")
para("后来她打开「队友」（teammate.alexai.work），用演示账号登录后先发布结构化招募卡：所需角色选「技术开发、视觉设计」，期望技能选「前端开发、UI/UX 设计、数据分析」，每周预计投入 10 小时，团队规模 4 人，截止日期 2027-01-05，并留下仅团队成员可见的联系方式。系统把这张卡放进了发现页，也会按角色、技能、时间和赛事为每位申请人计算匹配度。")
para("陈屿是信息工程学院计算机专业大三学生，做过两个校园小程序，想找懂业务的队友一起打比赛。他在发现页看到「小满仓」后，详情页告诉他：每周要求 10 小时，自己可投入 15 小时；需要技术开发，自己正好匹配；同时能看到林溪在项目介绍里写清了“已完成产品逻辑和合规口径梳理，现缺能把网页做出来的技术同学”。他选择「技术开发」提交申请，写了 70 多字的自述。林溪在后台看到的不是一句「还招吗」，而是陈屿的角色、每周可投入时长、技能标签和自述；她点了「通过」。陈屿加入后，成员从 2/4 变成 3/4，项目联系方式对他可见，两人第一次线下沟通就照着「组队前 5 件事」清单，把分工、每周例会、目标节点和退出机制过了一遍。")
para("变化：林溪从“在群里反复解释条件”变成“用一张卡筛选申请”，第一次收到 2 条信息完整的申请，并在当天处理完其中 1 条；陈屿从“不知道自己该投什么”变成“先看匹配理由，再决定要不要聊”。")
h2("（二）郭雨桐：视觉传达大二，想进比赛但没项目")
para("2026 年 11 月底，同样的校园场景。郭雨桐擅长 UI/UX 设计与演示文稿，但没有自己的项目，也不知道哪些队伍真的缺设计。她在「队友」的发现页按角色筛选「视觉设计」、按赛事筛选「三创赛」，看到「遗韵新生——保定非遗文创电商品牌」正在招视觉设计，每周投入 10 小时，并且她的技能与项目期望匹配；详情页逐条写出“匹配所需角色：视觉设计”“具备相关技能：UI/UX 设计”“满足每周 10 小时”。她提交了申请，不需要先在群里发作品集再等陌生人回复。虽然这条申请尚在等待处理，但她第一次清楚知道：自己为什么适合这个项目、对方最看重什么。")

# ---------------- 三、市场与竞品 ----------------
h1("三、市场与竞品")
para("高校竞赛组队目前并不是没有渠道，而是渠道各自只解决一段问题：群聊擅长曝光，表单擅长收集，竞赛平台擅长展示项目，但很少有工具把“结构化招募—匹配筛选—成队前对齐”串成闭环。以下把最常见的四类做法放在一起比较。")
make_table([
    ["现有做法", "好在哪", "差在哪", "「队友」的不同"],
    ["QQ / 微信群、校园墙发“招人”", "零门槛、熟人多、发布即时", "信息被刷屏淹没；缺角色、时间、截止等关键条件；只能反复私聊问答", "招募卡强制写清角色、技能、每周时长、团队规模与截止日期，可被筛选和搜索"],
    ["竞赛网站 / 小组组队帖（如赛氪等）", "项目集中、可长期浏览", "多数是项目展示或组队帖，缺少申请人信息与匹配理由；站内私信往来效率低", "按个人名片返回可解释匹配分与逐条理由，申请时带角色、自述和每周投入"],
    ["Excel / 腾讯文档 / 问卷登记表", "字段可自定义，适合小范围统计", "靠人工维护，更新不及时；不解决匹配，也不能处理申请状态", "内建申请状态机（待处理 / 通过 / 婉拒 / 撤回）与成员自动入队"],
    ["泛社交平台（小红书、贴吧、表白墙）", "流量大、表达自由", "身份与场景不精准，大量非本校、非竞赛用户；个人信息暴露风险高", "先限定校园与赛事场景，联系方式仅在通过后对团队成员可见"],
], caption="表 2　现有组队做法对比")
para("从竞品对比可以看出，「队友」的差异化不是“再做一个组队墙”，而是“先对齐，再连接”：第一步用结构化卡片把条件说清楚，第二步用可解释规则降低筛选成本，第三步用 5 项清单把最容易导致散伙的分工、时间、署名和退出机制提前谈明白。尤其“可解释匹配”和“成队前清单”是现有群聊与表单都不具备的。")
para("为什么这件事能成立？一是高校竞赛组队具有明显的季节性：每学期开学、比赛报名前两三周是集中找队友的高峰，需求密集、决策时间短；二是跨学院信息差真实存在，金融、设计、计算机、文案的同学往往不在同一个群；三是组队失败的成本高，一个 4 人队缺一个技术，整个项目可能直接停摆。只要能在单所学校的一个比赛周期里把足够多的真实项目组织起来，就能让发起人和申请者同时获得价值。")
add_figure(os.path.join(FIG, "fig3-roles.png"), "图 1　种子项目中各角色需求分布（12 个在招项目，同一项目同一角色计 1 次）")

# ---------------- 四、产品说明 ----------------
h1("四、产品说明")
para("「队友」是一个浏览器打开即用的 Web 应用。首页是发现页：顶部展示当前在招项目、入驻同学、已组成队伍与待处理申请数量；下方可以按赛事、角色、关键词筛选，并按最新发布、匹配度优先或即将截止排序；每个项目卡片直接露出赛事、在招角色、期望技能、团队规模、每周投入和截止日期。")
add_figure(os.path.join(SHOTS, "online-home.png"), "图 2　「队友」主界面（线上版，浅色主题，2026-12-17 截图）")
h2("（一）三步完成一次完整组队")
para("第一步，填写技能名片。新用户注册后进入「技能名片」，选择学院、专业、年级、最多 4 个擅长角色、最多 8 个技能标签、最多 6 个目标赛事、每周可投入小时数、一句自我介绍和仅对团队成员可见的联系方式。系统会给出名片完整度提示，并实时预览别人看到的样子。")
para("第二步，发布或发现招募。发起人在「发布招募」填写项目名称、一句话介绍、目标赛事、项目介绍、所需角色、期望技能、每周预计投入、团队规模、截止日期和联系方式，右侧实时预览招募卡；发布后自动成为项目发起人并被计入成员。找队友的同学在发现页按赛事、角色、关键词筛选，点击项目进入详情页，查看匹配分、匹配理由、成员构成、组队清单进度与发起人提示。")
para("第三步，申请、审核与成队。申请人选择项目正在招募的角色，填写自荐和每周可投入时间；发起人在项目详情页的「收到的申请」中看到申请人的角色、自述、每周时长和技能名片，选择「通过」或「婉拒」。通过后系统把申请人写入成员表并更新成员数，联系方式对双方可见；团队成员可以在「组队前先确认的 5 件事」中逐项勾选，在「我的组队」里集中查看我发起的、我加入的和我发出的申请状态，并撤回仍在等待的申请。")
add_figure(os.path.join(FIG, "fig2-flow.png"), "图 3　核心业务闭环：从技能名片到组队确认")
h2("（二）核心功能清单与明确边界")
make_table([
    ["已实现的核心功能", "明确不做什么（边界）"],
    ["技能名片：学院、专业、年级、角色、技能、目标赛事、每周投入、简介、联系方式", "不做即时聊天 / 私聊 IM：沟通仍回到微信、QQ，避免消息存储、骚扰与运营成本"],
    ["结构化招募卡：角色、期望技能、每周时长、团队规模、截止日期、联系方式、项目介绍", "不做在线支付、押金、集资或资金托管"],
    ["发现页：赛事 / 角色 / 关键词筛选，最新 / 匹配度 / 截止日期排序", "不做简历精修、AI 面试、比赛代做或论文写作"],
    ["可解释匹配度：0—100 分，按角色、技能、时间、赛事计算并逐条给出理由", "不做全站实名认证与学籍核验：当前使用普通账号体系，演示数据均为化名"],
    ["申请与审核：申请角色、自述、每周时长、通过 / 婉拒 / 撤回、成员自动入队", "不做开放式内容社区、动态流与陌生人交友"],
    ["权限控制：联系方式仅项目发起人与通过成员可见；未登录只能浏览公开项目", "不做原生 iOS / Android 客户端：先验证 Web 核心流程"],
    ["组队前 5 件事清单：分工、投入时间、目标节点、成果归属、退出机制", "不做复杂项目管理和甘特图：清单只服务于成队前的关键对齐"],
    ["我的组队：我发起的 / 我加入的 / 我申请的（含申请状态与撤回）", "不做跨校大规模撮合与商业化交易平台（先单校试点）"],
], widths=[7.6, 7.0], caption="表 3　核心功能清单与不做什么")
para("当前已实现并验证的线上流程覆盖：注册登录、完善名片、发布招募、筛选与排序、查看匹配理由、提交申请、发起人通过/婉拒、成员入队、清单勾选与我的组队。演示数据包含 10 位同学、12 个项目、30 条申请，其中 29 条待处理、1 条已婉拒，8 支项目已有发起人之外的成员。")

# ---------------- 五、设计逻辑 ----------------
h1("五、设计逻辑")
para("这一节把主要功能逐条对应回第二节的麻烦，并说明为什么保留、为什么砍掉其他功能。")
make_table([
    ["用户的麻烦", "对应功能", "为什么这样设计"],
    ["“不知道谁需要我、我能做什么”", "技能名片 + 角色 / 技能 / 赛事标签", "把“我是谁”压缩成结构化字段，既方便别人搜索，也作为匹配输入；不要求写长简历"],
    ["群里招人信息不全，要反复问", "结构化招募卡", "把角色、每周时长、团队规模、截止日期变成必填项；发布页实时预览，减少发完才后悔"],
    ["申请多但不知道谁合适", "可解释匹配度 + 申请时填写每周投入", "规则透明：角色 40、技能 25、时间 20、赛事 15；不靠黑盒模型，冷启动不需要历史数据，也能解释“为什么推荐你”"],
    ["申请与处理过程乱，容易丢消息", "申请状态机 + 我的组队", "pending → accepted / rejected；撤回只允许 pending；满员或项目停止招募后不能继续通过"],
    ["陌生人打扰与联系方式泄露", "联系方式仅团队成员可见", "详情页只提示“发起人联系方式（仅团队成员可见）”，通过前只看到申请人的自述，不暴露手机号或微信"],
    ["组队后分工、时间、署名、退出没说清", "成队前 5 件事清单", "把这 5 项放在成队后的显眼位置，由团队成员共同勾选；它不替代合同，但能提前暴露分歧"],
    ["信息过载，不知道该投哪个", "发现页筛选 + 匹配度排序", "先让用户按赛事和角色缩小范围，再按匹配度看；匹配分只做参考，详情页同时显示“匹配度只是参考，合不合拍还要聊过才知道”"],
], widths=[4.4, 4.6, 5.6], caption="表 4　功能与麻烦的对应关系")
h2("（一）为什么匹配用规则而不是大模型")
para("第一，组队场景是典型的小样本冷启动：一个学院一学期可能只有几十个项目，没有足够的历史行为训练推荐模型。第二，匹配结果必须能解释：申请人需要知道“为什么适合”，发起人需要知道“为什么该通过”，规则分可以把角色、技能、时间、赛事四项理由逐条写出来，见图 4。第三，规则在浏览器与服务器上的计算结果一致，成本低、没有外部 API 依赖，也不把学生的自我介绍和联系方式发给第三方模型。")
para("匹配公式为：角色分 = 命中所需角色数 ÷ 所需角色数 × 40；技能分 = min(1, 命中期望技能数 ÷ min(期望技能数, 2)) × 25；时间分 = min(1, 每周可投入 ÷ 项目期望投入) × 20；赛事分 = 目标赛事包含当前赛事则 15，否则 0。总分 0—100，≥80 为“高度匹配”，≥60 为“比较匹配”，≥35 为“可以聊聊”，其余为“匹配度较低”。用户发起自己的项目不显示匹配度，避免自己给自己打分。")
add_figure(os.path.join(FIG, "fig4-match.png"), "图 4　演示账号林溪对 11 个项目的匹配分实测（不包含本人发起的项目）")
h2("（二）为什么做这些取舍")
para("砍掉即时聊天，是因为聊天需要消息存储、已读未读、举报与风控，远超课程 MVP 的范围，而且学生本来就在微信和 QQ 里完成后续沟通；把联系方式设为通过后可见，已经能完成“从平台到私下沟通”的交接。砍掉支付与实名认证，是因为平台当前不涉及交易和资金，不收集身份证等敏感信息更符合最小化原则。选择 Web 而不是原生 App，是因为链接可以直接分享到群里、扫码即用，也便于在 Cloudflare Workers 上免费部署和持续迭代。")
para("保留“5 项清单”而不是做完整项目管理，是因为组队失败往往不是任务拆得不够细，而是最开始没有对齐时间、署名和退出机制。清单只做 5 项、支持逐项勾选，既不增加学习成本，也能在第一次线下沟通时当作谈话提纲。")

# ---------------- 六、开发过程 ----------------
h1("六、开发过程")
para("项目从需求收敛到线上部署只用了一个课程设计周期，但中间经历了一次明显的“走不通再回头”。下面按时间列出关键版本、改动与原因。")
make_table([
    ["版本 / 时间", "改了什么", "为什么改", "结果"],
    ["V0.1　2026-12-17 上午", "收敛需求与数据模型：users / sessions / projects / applications / members 五张表；完成 Express 5 接口、种子数据、可解释匹配算法与 5 个接口集成测试", "先把“申请—审核—联系方式权限”主链路跑通，避免一开始堆页面", "npm test 5/5 通过；12 个种子项目、30 条申请、8 支已有成员队伍"],
    ["V0.2　2026-12-17 中午", "Vue 3 + Vite + Tailwind / daisyUI 前端：发现页、项目详情、发布招募（实时预览）、技能名片、我的组队、登录注册；复用 campus-coin-platform 的浅色主题变量、SpotlightCard、ShinyText 与 ThemeSwitch", "让主界面一眼看懂，并支持浅色/深色主题切换", "构建通过；修复表单控件纵向堆叠、匹配标签重复显示“匹配度”等 UI 问题"],
    ["V0.3　2026-12-17 下午", "用 draw.io 重画 4 张图（系统架构、业务闭环、角色需求、匹配实测），整理报告数据与截图脚本", "matplotlib 生成的图不够清晰、排版不统一，改为可编辑的 draw.io 源文件 + 2 倍导出 PNG", "4 张图统一配色与字号，源文件存入 docs/figures/drawio/"],
    ["V0.4　2026-12-17 傍晚（第一次部署尝试）", "尝试部署到腾讯云 EdgeOne Pages：因运行时没有 node:sqlite，改写纯 JS 内存 SQL 适配器；解决 esbuild 产物导出名不被识别、部署目录与根 .edgeone 冲突等问题", "需要一个国内可访问、同时支持前端与后端的免费托管", "函数部署成功、预览链接可访问；但默认域名不带 3 小时有效的 eo_token 会返回 401，自定义域名按钮要求账号实名认证，且加速区域含中国大陆还需 ICP 备案，无法满足“打开链接直接用”"],
    ["V0.5　2026-12-17 晚上（回头与切换）", "放弃 EdgeOne，改用 Cloudflare Workers：第一版用 node:http 跑 Express，发现 /api/projects 触发 CPU 超限 1104、且多实例内存态导致登录会话丢失；随后用 Hono 重写 API，并引入 Durable Object 单实例保存会话与演示数据；绑定自定义域名 teammate.alexai.work", "线上必须稳定、无需登录、支持真实写入；且用户域名已在 Cloudflare，可自动签发 HTTPS 与解析", "teammate.alexai.work 可直接访问；登录、列表、详情、申请、通过、个人概览全流程验证通过；工作台从“内存态多实例”收敛为“单实例 DO”"],
    ["V1.0　2026-12-17 夜间", "清理首页与发布页冗余小字、移除“内测版 / 河北金融学院首发”等标签；补写 README 线上部署说明；删除 GitHub Pages 站点与工作流；用浅色主题重拍 3 张带地址栏的截图并打包 Release 源码", "界面更干净、面向真实用户；交付物符合 A 套网页应用要求", "线上首页、项目详情审核结果与 GitHub 仓库首页截图齐备；线上版与源码包一致"],
], widths=[3.2, 5.0, 3.7, 2.9], caption="表 5　关键版本与迭代记录")
para("最值得记录的一次回头发生在部署环节。V0.4 在 EdgeOne 上已经能打开预览页，但预览域名只有 3 小时有效，自定义域名又受实名与备案限制；如果继续沿着“让预览链接不过期”这条路修，投入再多也无法满足“任何人点开链接就能用”。于是当天晚上改成 Cloudflare Workers。切换后遇到两个新问题：一是 Express 通过 node:http 兼容层运行时，项目列表接口超过了 Workers 免费版的 CPU 限额，返回 error code 1104；二是登录后下一个请求落到不同实例，内存数据库里的会话丢失，表现为“刚登录又变成未登录”。解决办法分别是：用更轻量的 Hono 重写 API 路由；把所有 API 请求路由到同一个 Durable Object 实例（TeammateStore），由它持有内存数据与会话。另一个小坑是内存 SQL 适配器的 UPDATE 正则要求 `id = ?` 两边有空格，而用户资料更新写成了 `id=?`，导致技能名片保存失败；修复为 `\\s*=\\s*` 后重新部署并通过接口验证。")
add_figure(os.path.join(FIG, "fig1-architecture.png"), "图 5　「队友」系统架构（线上 Cloudflare Workers 与本机 Express + SQLite 双入口）")

# ---------------- 七、预期使用效果 ----------------
h1("七、预期使用效果")
para("以下为预期效果与验证计划，不是已经取得的运营数据；目前产品处于课程项目与单校试点前阶段，尚无真实用户规模与留存数据。")
para("对项目发起人：发布招募时被强制补齐关键字段，预计能显著减少“发一句招人、再逐个解释条件”的重复沟通；后台把每条申请整理成“角色 + 每周投入 + 自述 + 技能标签”，并附匹配分与理由，预计发起人筛选 10 份申请的时间可从反复私聊的半小时以上缩短到十分钟以内，第一轮就能约到 2—3 个值得聊的人。")
para("对申请加入的同学：不用在群里先发作品集再等回复，可以先按赛事、角色筛选，再看匹配分和逐条理由决定要不要投；申请状态在「我的组队」可见，等待中还能撤回，减少“投了没回音”的不确定感。")
para("对团队协作：成队后必须面对 5 项清单——谁负责什么、每周投入和例会怎么定、报名/初稿/路演节点、论文与奖金如何署名、有人中途退出如何交接。预期在第一次线下见面时把最容易产生矛盾的问题提前说清楚，降低组队后一个月内散伙的概率。")
make_table([
    ["观察指标", "定义", "上线一个学期后的预期 / 验证方式"],
    ["名片完善率", "注册后填写至少 1 个角色、1 个技能、每周时长与目标赛事的用户占比", "≥60%；通过注册引导与“完善名片”按钮提升"],
    ["招募卡完整度", "发布项目中角色、技能、每周时长、团队规模、截止日期齐全的比例", "目标 100%（字段必填已保证），统计补充说明填写率"],
    ["首次申请时长", "项目发布到收到第一条申请的中位时间", "赛前组队周内 ≤ 24 小时；用数据库时间戳统计"],
    ["申请处理率", "待处理申请在 48 小时内被通过或婉拒的比例", "≥70%；发起人后台对待处理数量做提醒"],
    ["成队清单完成率", "已有成员的队伍中，5 项清单完成 ≥3 项的比例", "≥50%；在详情页显示完成进度"],
    ["匹配参考价值", "申请人在自述中提及匹配理由或所选角色的比例", "定性访谈 10—15 人；结合申请角色与自身角色一致率观察"],
], widths=[3.2, 6.0, 5.4], caption="表 6　预期效果与验证指标")
para("验证方式：先在河北金融学院的 2—3 门创新创业课程、2 个比赛集训营或学院科创部中做小范围试点，邀请 10—20 个项目发布招募；在获得授权的前提下记录上述聚合指标，并在试点结束后访谈 5 位发起人与 5 位申请人，重点确认“是否真的减少了找队友时间”“匹配理由是否有帮助”“5 项清单是否被实际使用”。若某个指标明显不达预期，再针对该环节迭代，而不是一次性增加更多功能。")

# ---------------- 八、运营计划 ----------------
h1("八、运营计划")
h2("（一）冷启动：单校单赛事打透")
para("冷启动最大的难点是双边网络：项目少，找队友的同学就不来；申请者少，发起人也不愿发。因此第一阶段不追求多校扩张，而是集中在一所学校、一个比赛周期内做密度。具体做法：与河北金融学院创新创业学院、二级学院科创部和创业社团合作，把「队友」作为赛前组队工具推荐给正在准备大创、挑战杯、国创赛、三创赛的课程项目；每学期开学与比赛报名前两周举办“赛前组队周”，邀请 20—30 个项目发起人现场发布招募卡，同学扫码填名片；对前 20 个种子项目由运营同学一对一协助完善介绍与清单，确保页面不是空壳。")
h2("（二）资源与成本：先轻后重")
make_table([
    ["项目", "当前 / 试点期", "说明"],
    ["开发与服务器", "0 元 / 月（Cloudflare Workers 免费版 + 已有域名 alexai.work 子域）", "免费版有请求数与 CPU 限额；若试点期访问量上升，可升级 Workers Paid（约 5 美元 / 月）"],
    ["数据库与存储", "0 元（线上为演示内存态；本机为 SQLite）", "正式运营前需要接入 D1 / SQLite 持久化与定期备份"],
    ["域名", "已有域名分摊成本", "teammate.alexai.work 为自定义子域名，自动 HTTPS"],
    ["运营人力", "学生团队 3—5 人兼职（产品、内容、活动、技术）", "按课程实践 / 社团项目方式投入，试点期不设工资"],
    ["线下物料与活动", "约 500—1000 元 / 学期（海报、桌卡、小礼品）", "从学院创新创业活动经费或社团赞助中争取；优先做二维码与电子海报，压缩印刷"],
], widths=[3.0, 6.2, 5.4], caption="表 7　试点期资源与成本估算")
para("收入来源不向学生收会员费，也不出售任何个人信息。可持续的路径有三条：一是学校/学院采购或共建“学院版”，为创新创业中心提供项目库、组队数据看板与导师/校友资源对接（按年服务费，试点期免费）；二是与赛事组委会、企业赞助合作，在比赛季提供组队专区与服务，不向参赛学生收费；三是后续开放 API 或私有化部署给其他高校的学生组织，收取低额部署与维护费。前期以第一条为主，先把“帮助学校提升参赛组队效率”的价值讲清楚。")
h2("（三）现在最可能出问题的事与应对")
make_table([
    ["风险", "具体表现", "应对办法"],
    ["冷启动双边不足", "项目少、申请少，打开首页像空壳", "单校单赛事集中冷启动；运营人工邀请种子项目；设置“赛前组队周”；首页统计展示真实数量，不造假"],
    ["隐私与数据安全", "联系方式、年级专业等信息被陌生人获取；学生不愿填真实联系方式", "联系方式仅团队成员可见；注册只需用户名与昵称；演示与试点数据脱敏；提供删除账号/数据入口；不收集身份证、学号与银行卡"],
    ["内容与合规", "出现虚假项目、广告、代写代做等违规内容", "项目发布需登录；设置举报入口与人工下架；不涉支付、不涉金融交易；在报告和用户协议中明确边界"],
    ["技术持续性", "线上版为内存演示数据，冷启动会重置；免费版有 CPU 限额", "试点期接受演示态；正式运营前迁移到 D1/SQLite 持久化，增加定时备份与监控；保留本机完整版作为兜底演示"],
    ["只热闹不成交", "项目有浏览但缺少申请与通过", "运营每周跟进“发布后 24 小时无申请”的项目，帮助优化文案；提醒发起人处理待处理申请；把审核通过率与清单完成率作为核心指标"],
], widths=[3.0, 5.6, 6.0], caption="表 8　主要风险与应对")
para("结论：这件事可以继续做下去。它不需要烧钱买流量，先靠单校创新创业课程与比赛场景就能验证价值；技术成本低、边界清楚，最坏情况下也可以作为本机版或学院内部工具继续使用。接下来一个学期的关键是两件事：把单校单赛事的密度做出来，以及把线上内存数据升级为可长期保存的数据库。如果试点能证明“发布招募的项目能在 48 小时内收到并处理有效申请”，就具备向其他学院和其他高校复制的依据。")

# ---------------- 附件 产品交付信息 ----------------
doc.add_page_break()
h1("附件　产品交付信息")
para("本页必交但不计分。以下四项均已填写，三张截图见本页末尾及单独提交的 PNG 文件。")
make_table([
    ["项", "本人填写"],
    ["仓库地址", "https://github.com/AvenCole/campus-teammate （公开仓库，README.md 含产品说明、使用方式、下载与已知限制）"],
    ["访问链接", "https://teammate.alexai.work/ （A 套网页应用，浏览器打开即用，无需注册即可浏览；体验完整流程可点「一键填入演示账号」）"],
    ["下载链接", "https://github.com/AvenCole/campus-teammate/releases/download/v1.0.0/campus-teammate-v1.0.0-source.zip （Release 附件直链，完整可部署源码与运行说明）"],
    ["其他说明", "线上版运行于 Cloudflare Workers（Workers Assets + Hono + Durable Object），演示数据为内存态，冷启动会恢复为种子数据；本机完整多用户版需 Node.js ≥ 22.5，执行 npm install、npm run seed、npm run build、npm start 后访问 http://127.0.0.1:3001。当前不提供即时聊天、支付、实名认证；所有演示人物与联系方式均为化名。"],
], widths=[3.0, 11.6], caption="表 9　产品交付信息")
para("三张截图说明：截图 1 为主界面首屏（含浏览器地址栏）；截图 2 为通过一条申请后的项目详情状态（显示“已通过”与成员数 3/4）；截图 3 为 GitHub 公开仓库首页。截图时间均为 2026-12-17，设备为 Windows 11 电脑，浏览器为 Google Chrome 157，浅色主题，分辨率 1440×980。", indent=True)
para("截图 1　主界面（截图时间：2026-12-17 21:5x；设备：Windows 11；浏览器：Google Chrome 157）", indent=False, align=WD_ALIGN_PARAGRAPH.LEFT, space_after=2)
add_figure(os.path.join(SHOTS, "online-home.png"), "截图 1　主界面首屏：含地址栏 https://teammate.alexai.work/#/")
para("截图 2　操作结果（截图时间：2026-12-17 21:5x；设备：Windows 11；浏览器：Google Chrome 157）", indent=False, space_after=2)
add_figure(os.path.join(SHOTS, "online-operation.png"), "截图 2　操作结果：通过申请后显示“已通过”，成员数变为 3/4")
para("截图 3　Git 仓库首页（截图时间：2026-12-17 21:5x；设备：Windows 11；浏览器：Google Chrome 157）", indent=False, space_after=2)
add_figure(os.path.join(SHOTS, "online-repo.png"), "截图 3　Git 仓库首页：https://github.com/AvenCole/campus-teammate")

doc.save(DOCX_PATH)
print("DOCX saved:", DOCX_PATH)
print("NAME:", NAME, "ID:", STUDENT_ID)
