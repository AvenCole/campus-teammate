export function safeParse(json, fallback = []) {
  try {
    const value = JSON.parse(json);
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

/**
 * 可解释的规则匹配：角色 40 + 技能 25 + 时间 20 + 赛事 15 = 100 分。
 * 不依赖黑盒模型，每一项都能说明理由。
 */
export function computeMatch(profile, project) {
  if (!profile) return null;
  const roles = safeParse(profile.roles_json);
  const skills = safeParse(profile.skills_json);
  const competitions = safeParse(profile.competitions_json);
  if (roles.length === 0 && skills.length === 0 && !profile.weekly_hours) return null;

  const needRoles = safeParse(project.roles_needed_json);
  const needSkills = safeParse(project.skills_needed_json);
  const matchedRoles = needRoles.filter((role) => roles.includes(role));
  const matchedSkills = needSkills.filter((skill) => skills.includes(skill));

  const roleScore = needRoles.length ? (matchedRoles.length / needRoles.length) * 40 : 0;
  const skillBase = Math.max(1, Math.min(needSkills.length, 2));
  const skillScore = needSkills.length
    ? Math.min(1, matchedSkills.length / skillBase) * 25
    : 0;

  const needHours = Number(project.weekly_hours) || 0;
  const myHours = Number(profile.weekly_hours) || 0;
  let timeScore = 0;
  if (needHours <= 0) timeScore = 20;
  else timeScore = Math.min(1, myHours / needHours) * 20;

  const compScore = competitions.includes(project.competition) ? 15 : 0;

  const score = Math.max(0, Math.min(100, Math.round(roleScore + skillScore + timeScore + compScore)));
  const reasons = [];
  if (matchedRoles.length) reasons.push(`匹配所需角色：${matchedRoles.join("、")}`);
  if (matchedSkills.length) reasons.push(`具备相关技能：${matchedSkills.join("、")}`);
  if (needHours > 0) {
    if (myHours >= needHours) reasons.push(`每周可投入 ${myHours} 小时，满足项目要求的 ${needHours} 小时`);
    else if (myHours > 0) reasons.push(`每周可投入 ${myHours} 小时，略低于项目期望的 ${needHours} 小时`);
    else reasons.push("尚未填写每周可投入时间");
  }
  if (competitions.includes(project.competition)) reasons.push(`目标赛事一致：${project.competition}`);
  if (reasons.length === 0) reasons.push("完善技能名片后可获得更准确的匹配理由");

  let level = "匹配度较低";
  if (score >= 80) level = "高度匹配";
  else if (score >= 60) level = "比较匹配";
  else if (score >= 35) level = "可以聊聊";

  return {
    score,
    level,
    reasons,
    matchedRoles,
    matchedSkills,
    missingRoles: needRoles.filter((role) => !roles.includes(role)),
  };
}
