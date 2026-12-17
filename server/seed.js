import { hashPassword } from "./auth.js";
import { CHECKLIST_ITEMS } from "./constants.js";
import { isSeeded, openDatabase } from "./db.js";

export const DEMO_PASSWORD = "demo2026";

const users = [
  {
    username: "linxi",
    display_name: "林溪",
    college: "金融学院",
    major: "金融学",
    grade: "大二",
    roles: ["财务分析", "市场调研"],
    skills: ["财务建模", "商业计划书", "问卷调研", "数据分析"],
    competitions: ["大创计划", "挑战杯"],
    weekly_hours: 10,
    bio: "做过两年班级学习委员，擅长把想法写成能落地的计划书，正在补前端基础。",
    contact: "QQ 10001",
  },
  {
    username: "chenyu",
    display_name: "陈屿",
    college: "信息工程学院",
    major: "计算机科学与技术",
    grade: "大三",
    bio: "做过两个校园小程序，负责过前端和接口联调，想找懂业务的队友一起打国创赛。",
    roles: ["技术开发", "产品策划"],
    skills: ["前端开发", "后端开发", "小程序开发", "AI 应用"],
    competitions: ["中国国际大学生创新大赛", "挑战杯"],
    weekly_hours: 15,
    contact: "微信 chenyu_dev",
  },
  {
    username: "suxiao",
    display_name: "苏晓",
    college: "艺术设计学院",
    major: "视觉传达设计",
    grade: "大二",
    roles: ["视觉设计", "文案撰写"],
    skills: ["UI/UX 设计", "PPT 设计", "短视频剪辑", "文案写作"],
    competitions: ["三创赛", "大创计划"],
    weekly_hours: 8,
    bio: "喜欢做有温度的品牌和界面，作品集里有适老化界面和校园文创练习。",
    contact: "微信 suxiao_design",
  },
  {
    username: "zhaoming",
    display_name: "赵明",
    college: "会计学院",
    major: "会计学",
    grade: "大二",
    roles: ["财务分析"],
    skills: ["财务建模", "数据分析", "商业计划书"],
    competitions: ["大创计划", "学科竞赛"],
    weekly_hours: 6,
    bio: "对数字敏感，熟练使用 Excel 做成本测算和三年财务预测。",
    contact: "QQ 10004",
  },
  {
    username: "wangning",
    display_name: "王宁",
    college: "经济管理学院",
    major: "市场营销",
    grade: "大二",
    roles: ["市场调研", "路演答辩"],
    skills: ["问卷调研", "路演演讲", "文案写作", "短视频剪辑"],
    competitions: ["中国国际大学生创新大赛", "挑战杯"],
    weekly_hours: 12,
    bio: "社牛型选手，做过校园问卷 300+ 份，负责过两次路演答辩。",
    contact: "微信 wangning_team",
  },
  {
    username: "liuyang",
    display_name: "刘洋",
    college: "信息工程学院",
    major: "软件工程",
    grade: "大一",
    roles: ["技术开发"],
    skills: ["前端开发", "小程序开发", "AI 应用"],
    competitions: ["大创计划", "学科竞赛"],
    weekly_hours: 10,
    bio: "大一，写过 Vue 和微信小程序，想通过比赛把项目经历补起来。",
    contact: "QQ 10006",
  },
  {
    username: "heyan",
    display_name: "何妍",
    college: "外国语学院",
    major: "商务英语",
    grade: "大二",
    roles: ["文案撰写", "路演答辩"],
    skills: ["英语写作", "路演演讲", "文案写作"],
    competitions: ["挑战杯", "三创赛"],
    weekly_hours: 8,
    bio: "英语演讲比赛校二等奖，能写中英文商业计划书和路演稿。",
    contact: "微信 heyan_en",
  },
  {
    username: "zhoukai",
    display_name: "周凯",
    college: "金融学院",
    major: "保险学",
    grade: "大三",
    roles: ["产品策划", "市场调研"],
    skills: ["商业计划书", "数据分析", "PPT 设计"],
    competitions: ["大创计划", "挑战杯"],
    weekly_hours: 10,
    bio: "做过一年大创项目负责人，擅长拆解问题、写 PPT 和推动进度。",
    contact: "QQ 10008",
  },
  {
    username: "mengqi",
    display_name: "孟琪",
    college: "经济管理学院",
    major: "电子商务",
    grade: "大二",
    roles: ["视频剪辑", "市场调研"],
    skills: ["短视频剪辑", "文案写作", "问卷调研"],
    competitions: ["三创赛", "中国国际大学生创新大赛"],
    weekly_hours: 9,
    bio: "运营过校园生活类短视频账号，粉丝 3000+，会拍也会剪。",
    contact: "微信 mengqi_video",
  },
  {
    username: "gulin",
    display_name: "顾林",
    college: "信息工程学院",
    major: "数据科学与大数据技术",
    grade: "大二",
    roles: ["技术开发"],
    skills: ["后端开发", "数据分析", "AI 应用"],
    competitions: ["学科竞赛", "大创计划"],
    weekly_hours: 12,
    bio: "熟悉 Python 和 Node.js，做过数据清洗和可视化小工具。",
    contact: "QQ 10010",
  },
];

function checklist(doneKeys = []) {
  return JSON.stringify(
    CHECKLIST_ITEMS.map((item) => ({ ...item, done: doneKeys.includes(item.key) })),
  );
}

const projects = [
  {
    owner: "wangning",
    title: "银龄智享——社区老人智能设备陪诊小程序",
    tagline: "教爷爷奶奶用手机，也帮他们找到最近的陪诊志愿者",
    competition: "中国国际大学生创新大赛",
    description:
      "我们走访了学校周边两个社区，发现很多老人不是不想用智能手机，而是挂号、打车、出示医保码每一步都怕点错。项目想做一个小程序：一侧是适老化的「一步一图」教学卡片，另一侧连接经过培训的大学生志愿者，提供陪诊预约和电话回访。\n目前已完成 32 份社区问卷和 6 位老人的深访，商业计划书初稿已写好，最缺能把小程序做出来和把界面做得让老人敢点的人。",
    roles_needed: ["技术开发", "视觉设计"],
    skills_needed: ["小程序开发", "UI/UX 设计"],
    weekly_hours: 10,
    team_size: 5,
    deadline: "2027-01-15",
    contact: "微信 wangning_team",
    done: ["roles", "time"],
    members: [
      ["heyan", "文案撰写"],
      ["mengqi", "视频剪辑"],
    ],
    applications: [
      { user: "chenyu", role: "技术开发", status: "pending", message: "做过两个小程序，可以负责前端、接口联调和报名表单。", hours: 15 },
      { user: "suxiao", role: "视觉设计", status: "pending", message: "视觉传达大二，作品集里有适老化界面练习，可以提供 3 套主界面方案。", hours: 8 },
      { user: "liuyang", role: "技术开发", status: "pending", message: "大一软件工程，会 Vue 和小程序，可以先从教学卡片页面做起。", hours: 10 },
    ],
  },
  {
    owner: "zhoukai",
    title: "绿账本——校园二手教材循环与碳积分平台",
    tagline: "让每一本旧教材找到下一届主人，还能攒碳积分",
    competition: "大创计划",
    description:
      "毕业季宿舍楼下堆满了当废纸卖的教材，而新生一学期买新书要花四五百元。我们想按「课程—教材—下一届」做匹配：学长学姐扫码录入书名和课程，新生按本学期课表一键配齐，楼栋自提，成交后获得可兑换校园文创的碳积分。\n完成过一次 60 人的需求问卷，有 41 人表示愿意卖、38 人愿意买。现在缺一个能快速搭出原型的开发，以及能算清回收成本与积分成本的同学。",
    roles_needed: ["技术开发", "财务分析"],
    skills_needed: ["前端开发", "后端开发", "财务建模"],
    weekly_hours: 12,
    team_size: 4,
    deadline: "2027-03-01",
    contact: "QQ 10008",
    done: ["roles"],
    members: [["gulin", "技术开发"]],
    applications: [
      { user: "liuyang", role: "技术开发", status: "pending", message: "会小程序和 Vue，愿意负责前端页面和教材列表。", hours: 10 },
      { user: "zhaoming", role: "财务分析", status: "pending", message: "会计学，能搭回收价、差价、积分兑换的成本模型。", hours: 6 },
      { user: "linxi", role: "财务分析", status: "pending", message: "做过商业计划书财务部分，可以一起算单本教材的盈亏平衡。", hours: 10 },
    ],
  },
  {
    owner: "wangning",
    title: "乡野拾光——保定乡村文旅路线共创平台",
    tagline: "把太行山脚下的好风景，做成大学生愿意转发的周末路线",
    competition: "挑战杯",
    description:
      "保定周边有不少有故事的小村子，但学生周末想去玩时不知道去哪、怎么去、值不值得。计划做一个由本地学生共创的乡村路线库：每条路线包含交通、预算、拍照点、农家乐和避坑提醒，并邀请村民发布当季活动。\n已访谈 2 个村子和 8 位经常周边游的同学。现在缺会做市场调研问卷与访谈整理的同学，也缺能把页面做得有「旅行杂志感」的视觉设计。",
    roles_needed: ["市场调研", "视觉设计"],
    skills_needed: ["问卷调研", "短视频剪辑", "UI/UX 设计"],
    weekly_hours: 8,
    team_size: 5,
    deadline: "2027-01-20",
    contact: "微信 wangning_team",
    done: ["roles", "time", "goal"],
    members: [["suxiao", "视觉设计"]],
    applications: [
      { user: "zhaoming", role: "市场调研", status: "pending", message: "可以负责问卷设计、数据统计和访谈纪要整理。", hours: 6 },
      { user: "mengqi", role: "市场调研", status: "pending", message: "运营过本地生活账号，认识几位做乡村游的学长，可以帮访谈。", hours: 9 },
    ],
  },
  {
    owner: "chenyu",
    title: "AI 简历工坊——面向应届生的求职诊断助手",
    tagline: "不是改几个词，而是告诉你这份简历为什么进不了面试",
    competition: "中国国际大学生创新大赛",
    description:
      "很多同学投了 50 份简历没有回音，却不知道问题出在经历描述没有量化、岗位关键词不匹配，还是排版太花。产品希望做一份「诊断报告」：上传简历和岗位 JD，输出匹配度、缺失关键词、可改写的 STAR 句式和一份可执行的修改清单。\n技术侧已完成原型 Demo，正在接入岗位词库。缺懂应届生求职场景的产品策划，以及能一起打磨后端接口和 AI 提示词的同学。",
    roles_needed: ["产品策划", "后端开发"],
    skills_needed: ["后端开发", "AI 应用", "商业计划书"],
    weekly_hours: 12,
    team_size: 4,
    deadline: "2027-01-10",
    contact: "微信 chenyu_dev",
    done: ["roles", "time"],
    members: [["gulin", "后端开发"]],
    applications: [
      { user: "zhoukai", role: "产品策划", status: "pending", message: "大三求职季亲历过简历石沉大海，可以负责用户流程和求职场景需求。", hours: 10 },
      { user: "linxi", role: "产品策划", status: "rejected", message: "想试试产品方向。", hours: 10 },
      { user: "zhaoming", role: "产品策划", status: "pending", message: "可以整理岗位 JD 关键词库和评分规则。", hours: 6 },
    ],
  },
  {
    owner: "suxiao",
    title: "校园碳迹——宿舍节能打卡与绿色积分",
    tagline: "把随手关灯变成看得见的绿色积分",
    competition: "大创计划",
    description:
      "想做一个轻量的宿舍节能打卡工具：记录空调温度、随手关灯、旧物回收等行为，按估算的减碳量给宿舍发放积分，积分能兑换校园文创或公益捐赠证书。\n已完成产品原型草图和 1 个班的问卷，正在找能把小程序做出来、并且愿意一起写推文把活动办起来的队友。",
    roles_needed: ["技术开发", "文案撰写"],
    skills_needed: ["小程序开发", "前端开发", "文案写作"],
    weekly_hours: 9,
    team_size: 5,
    deadline: "2027-02-20",
    contact: "微信 suxiao_design",
    done: ["roles"],
    members: [],
    applications: [
      { user: "liuyang", role: "技术开发", status: "pending", message: "会小程序开发，想拿这个项目练手，可以每周投入 10 小时。", hours: 10 },
      { user: "heyan", role: "文案撰写", status: "pending", message: "可以写活动推文、打卡话术和一份中英文项目介绍。", hours: 8 },
    ],
  },
  {
    owner: "mengqi",
    title: "数智乡情——县域特色农产品直播数据分析",
    tagline: "用公开直播数据帮小农户看懂：什么时间播、讲什么话术",
    competition: "三创赛",
    description:
      "家乡的苹果和红薯干品质很好，但村里直播总是下午开播、只说「便宜好吃」。我们打算收集公开的农产品直播间数据，分析开播时段、话术结构和转化关系，做一份对农户看得懂的「直播诊断卡」。\n已经有 1 个合作社愿意提供真实直播脚本，缺会数据分析和财务测算的同学，也缺能把分析结论剪成案例短视频的人。",
    roles_needed: ["数据分析", "财务分析", "视频剪辑"],
    skills_needed: ["数据分析", "财务建模", "短视频剪辑"],
    weekly_hours: 10,
    team_size: 4,
    deadline: "2027-03-10",
    contact: "微信 mengqi_video",
    done: ["roles", "time"],
    members: [["gulin", "数据分析"]],
    applications: [
      { user: "zhaoming", role: "财务分析", status: "pending", message: "可以算直播投入产出和农户增收模型。", hours: 6 },
      { user: "wangning", role: "视频剪辑", status: "pending", message: "擅长短视频剪辑，可以把分析结果做成 3 条案例视频。", hours: 12 },
    ],
  },
  {
    owner: "linxi",
    title: "小满仓——大学生小额闲置资金规划工具",
    tagline: "每月省下的 300 块，怎样看清收益和风险",
    competition: "学科竞赛",
    description:
      "调查发现很多同学每月能省下两三百元，但钱就躺在余额里；也有人被高收益截图吸引，买了两周就亏着卖出。我们想做一个「小额闲钱规划」小工具：输入每月可结余金额和用钱时间，比较活期、定期、货币基金等常见方式的历史波动与流动性，提醒「这笔钱什么时候要用，就不该放哪里」。\n已完成产品逻辑和合规口径梳理，现缺能把网页做出来的技术同学，以及愿意一起打磨界面视觉的设计同学。",
    roles_needed: ["技术开发", "视觉设计"],
    skills_needed: ["前端开发", "UI/UX 设计", "数据分析"],
    weekly_hours: 10,
    team_size: 4,
    deadline: "2027-01-05",
    contact: "QQ 10001",
    done: ["roles", "time"],
    members: [["liuyang", "技术开发"]],
    applications: [
      { user: "chenyu", role: "技术开发", status: "pending", message: "可以负责 Vue 页面和图表，但国创赛后才能全投入；先看看进度。", hours: 15 },
      { user: "suxiao", role: "视觉设计", status: "pending", message: "可以出主界面和报告页的视觉稿，偏清爽的金融风。", hours: 8 },
    ],
  },
  {
    owner: "liuyang",
    title: "寻味食堂——校园食堂错峰与菜品评价地图",
    tagline: "哪家窗口今天不排队？哪道菜值得专门跑一趟",
    competition: "学科竞赛",
    description:
      "每天下课冲向食堂，最想知道的是「现在几楼人少」「哪个窗口出了新菜」。项目想做一个轻量网页：同学随手上报排队时长、给菜品打分并晒图，页面用热力图展示各食堂各楼层当前的拥挤程度和本周热菜榜。\n页面原型已画好，缺愿意一起做问卷调研、UI 设计和后端的同学。",
    roles_needed: ["市场调研", "视觉设计", "后端开发"],
    skills_needed: ["问卷调研", "UI/UX 设计", "后端开发"],
    weekly_hours: 8,
    team_size: 4,
    deadline: "2026-12-30",
    contact: "QQ 10006",
    done: ["roles"],
    members: [],
    applications: [
      { user: "wangning", role: "市场调研", status: "pending", message: "可以负责问卷和食堂窗口访谈，一周内出结果。", hours: 12 },
      { user: "suxiao", role: "视觉设计", status: "pending", message: "可以画食堂热力图和菜品卡片，颜色明快一点。", hours: 8 },
      { user: "gulin", role: "后端开发", status: "pending", message: "用 Node + SQLite 的话一周能搭好后端接口。", hours: 12 },
    ],
  },
  {
    owner: "heyan",
    title: "遗韵新生——保定非遗文创电商品牌",
    tagline: "把老手艺做成年轻人愿意发朋友圈的日常小物",
    competition: "三创赛",
    description:
      "我们去看了保定周边的非遗手作，手艺很好但产品偏「纪念品」，价格和审美都离大学生有点远。品牌想以「日常可用」为原则，和手艺人联名做帆布包、手机挂绳、冰箱贴等小件，每件附一张手艺人的故事卡。\n已经联系上 2 位手艺人，完成了第一个系列的草图。缺视觉设计、财务分析和会拍产品短视频的同学。",
    roles_needed: ["视觉设计", "财务分析", "视频剪辑"],
    skills_needed: ["UI/UX 设计", "财务建模", "短视频剪辑"],
    weekly_hours: 10,
    team_size: 5,
    deadline: "2027-03-20",
    contact: "微信 heyan_en",
    done: ["roles", "time"],
    members: [["suxiao", "视觉设计"]],
    applications: [
      { user: "zhaoming", role: "财务分析", status: "pending", message: "可以算第一批联名款的成本、定价和库存风险。", hours: 6 },
      { user: "mengqi", role: "视频剪辑", status: "pending", message: "可以跟拍手艺人并剪成系列短片，顺便做账号冷启动。", hours: 9 },
    ],
  },
  {
    owner: "zhoukai",
    title: "星火支教——城乡儿童数字素养课程包",
    tagline: "不是教打字，而是教孩子安全地使用 AI 与网络",
    competition: "挑战杯",
    description:
      "很多乡村小学已经有电脑和网络，但孩子对 AI、隐私保护、网络骗局几乎没有概念。项目计划做一套 8 课时的数字素养课程包：每节课有故事导入、互动任务和课后小挑战，配套大学生志愿者讲师手册。\n已完成 4 课时的初稿并在暑期支教中试讲过一次，正在补齐课程内容、做 PPT 视觉和产品化包装。",
    roles_needed: ["文案撰写", "产品策划", "视觉设计"],
    skills_needed: ["商业计划书", "PPT 设计", "UI/UX 设计"],
    weekly_hours: 8,
    team_size: 5,
    deadline: "2027-01-25",
    contact: "QQ 10008",
    done: ["roles", "time", "goal", "ownership"],
    members: [["heyan", "文案撰写"]],
    applications: [
      { user: "wangning", role: "文案撰写", status: "pending", message: "可以负责把课程故事写得更贴近孩子，并整理讲师手册。", hours: 12 },
      { user: "suxiao", role: "视觉设计", status: "pending", message: "可以统一课程 PPT 和小册子的视觉风格。", hours: 8 },
    ],
  },
  {
    owner: "chenyu",
    title: "校园时间银行——大学生技能互换互助平台",
    tagline: "你教我高数，我帮你剪视频，时间在这里可以存起来",
    competition: "大创计划",
    description:
      "想做一个不涉及金钱的技能互换平台：同学发布自己能提供的技能和想学的技能，匹配成功后完成一次互助，双方各获得「时间币」，时间币可以用于校园公益或兑换文创。\n已经梳理完时间币的防刷规则和页面流程，缺后端开发和产品策划一起把原型跑通。",
    roles_needed: ["后端开发", "产品策划"],
    skills_needed: ["后端开发", "商业计划书", "数据分析"],
    weekly_hours: 10,
    team_size: 4,
    deadline: "2027-02-28",
    contact: "微信 chenyu_dev",
    done: ["roles"],
    members: [],
    applications: [
      { user: "gulin", role: "后端开发", status: "pending", message: "可以负责后端接口、时间币流水和防刷校验。", hours: 12 },
      { user: "linxi", role: "产品策划", status: "pending", message: "想参与设计时间币规则和商业计划书，虽然没有产品头衔但愿意学。", hours: 10 },
      { user: "zhoukai", role: "产品策划", status: "pending", message: "做过大创负责人，可以梳理用户路径和冷启动方案。", hours: 10 },
    ],
  },
  {
    owner: "suxiao",
    title: "河金记忆——毕业季校园文创礼盒",
    tagline: "把校门、图书馆和四年的晚霞装进一份礼盒",
    competition: "三创赛",
    description:
      "每年毕业季，同学们想带走的不是贵重纪念品，而是一本能记录校园的册子和几件日常能用的小东西。项目计划做一个毕业季礼盒：校园地标插画本、金属书签、明信片和可手写的同学录，支持班级团购定制。\n插画风格和包装已经出了两版，需要财务同学一起算清定价与起订量，也需要市场调研同学帮忙确认毕业生的真实付费意愿。",
    roles_needed: ["财务分析", "市场调研"],
    skills_needed: ["财务建模", "问卷调研", "文案写作"],
    weekly_hours: 6,
    team_size: 4,
    deadline: "2027-03-05",
    contact: "微信 suxiao_design",
    done: ["roles"],
    members: [],
    applications: [
      { user: "zhaoming", role: "财务分析", status: "pending", message: "可以测算不同起订量下的单套成本和定价区间。", hours: 6 },
      { user: "wangning", role: "市场调研", status: "pending", message: "可以面向大三、大四发问卷，做价格敏感度测试。", hours: 12 },
      { user: "linxi", role: "市场调研", status: "pending", message: "可以帮忙做问卷和访谈，顺便把商业计划书补上。", hours: 10 },
    ],
  },
];

const timestamps = [
  "2026-12-16T09:20:00.000Z",
  "2026-12-15T13:10:00.000Z",
  "2026-12-14T10:05:00.000Z",
  "2026-12-13T15:40:00.000Z",
  "2026-12-12T11:30:00.000Z",
  "2026-12-11T09:00:00.000Z",
  "2026-12-10T16:25:00.000Z",
  "2026-12-09T08:45:00.000Z",
  "2026-12-08T14:15:00.000Z",
  "2026-12-07T10:50:00.000Z",
  "2026-12-06T17:30:00.000Z",
  "2026-12-05T12:00:00.000Z",
];

export function seedDatabase(db, { reset = false } = {}) {
  if (reset) {
    db.exec("DELETE FROM applications; DELETE FROM members; DELETE FROM projects; DELETE FROM sessions; DELETE FROM users;");
  }
  if (isSeeded(db)) return { seeded: false };

  const now = "2026-12-16T08:00:00.000Z";
  const passwordHash = hashPassword(DEMO_PASSWORD);
  const insertUser = db.prepare(
    `INSERT INTO users (username, password_hash, display_name, college, major, grade, roles_json, skills_json, competitions_json, weekly_hours, bio, contact, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const userIds = new Map();
  for (const user of users) {
    const info = insertUser.run(
      user.username,
      passwordHash,
      user.display_name,
      user.college,
      user.major,
      user.grade,
      JSON.stringify(user.roles || []),
      JSON.stringify(user.skills || []),
      JSON.stringify(user.competitions || []),
      Number(user.weekly_hours || 0),
      user.bio || "",
      user.contact || "",
      now,
    );
    userIds.set(user.username, Number(info.lastInsertRowid));
  }

  const insertProject = db.prepare(
    `INSERT INTO projects (owner_id, title, tagline, competition, description, roles_needed_json, skills_needed_json, weekly_hours, team_size, deadline, status, contact, checklist_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`,
  );
  const insertMember = db.prepare(
    `INSERT INTO members (project_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)`,
  );
  const insertApplication = db.prepare(
    `INSERT INTO applications (project_id, user_id, role, message, weekly_hours, status, created_at, decided_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  projects.forEach((project, index) => {
    const ownerId = userIds.get(project.owner);
    const createdAt = timestamps[index % timestamps.length];
    const info = insertProject.run(
      ownerId,
      project.title,
      project.tagline,
      project.competition,
      project.description,
      JSON.stringify(project.roles_needed),
      JSON.stringify(project.skills_needed),
      project.weekly_hours,
      project.team_size,
      project.deadline,
      project.contact,
      checklist(project.done || []),
      createdAt,
    );
    const projectId = Number(info.lastInsertRowid);

    insertMember.run(projectId, ownerId, "项目发起人", createdAt);
    for (const [username, role] of project.members || []) {
      insertMember.run(projectId, userIds.get(username), role, createdAt);
    }
    let offset = 1;
    for (const app of project.applications || []) {
      const appTime = new Date(Date.parse(createdAt) + offset * 3600 * 1000).toISOString();
      const decidedAt = app.status === "pending" ? null : appTime;
      insertApplication.run(
        projectId,
        userIds.get(app.user),
        app.role,
        app.message,
        app.hours,
        app.status,
        appTime,
        decidedAt,
      );
      if (app.status === "accepted") {
        insertMember.run(projectId, userIds.get(app.user), app.role, decidedAt || appTime);
      }
      offset += 1;
    }
  });

  return { seeded: true, users: users.length, projects: projects.length };
}

export function ensureSeed(db) {
  if (!isSeeded(db)) return seedDatabase(db);
  return { seeded: false };
}

// 作为脚本运行：node server/seed.js --reset
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const reset = process.argv.includes("--reset");
  const db = openDatabase();
  const result = seedDatabase(db, { reset });
  console.log(JSON.stringify(result));
  db.close();
}
