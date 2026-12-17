export interface User {
  id: number;
  username: string;
  displayName: string;
  college: string;
  major: string;
  grade: string;
  roles: string[];
  skills: string[];
  competitions: string[];
  weeklyHours: number;
  bio: string;
  contact?: string;
  createdAt: string;
}

export interface Member {
  userId: number;
  displayName: string;
  college: string;
  major: string;
  grade: string;
  roles: string[];
  skills: string[];
  role: string;
  joinedAt: string;
}

export interface MatchResult {
  score: number;
  level: string;
  reasons: string[];
  matchedRoles: string[];
  matchedSkills: string[];
  missingRoles: string[];
}

export interface ChecklistItem {
  key: string;
  label: string;
  hint: string;
  done: boolean;
}

export interface ProjectApplication {
  id: number;
  role: string;
  message: string;
  weeklyHours: number;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
  decidedAt: string | null;
  applicant: {
    id: number;
    displayName: string;
    college: string;
    major: string;
    grade: string;
    roles: string[];
    skills: string[];
    bio: string;
    contact: string;
  };
}

export interface Project {
  id: number;
  title: string;
  tagline: string;
  competition: string;
  description: string;
  rolesNeeded: string[];
  skillsNeeded: string[];
  weeklyHours: number;
  teamSize: number;
  deadline: string;
  status: "open" | "closed";
  createdAt: string;
  owner: {
    id: number;
    displayName: string;
    college: string;
    major: string;
    grade: string;
  };
  members: Member[];
  membersCount: number;
  pendingCount: number;
  isOwner: boolean;
  isMember: boolean;
  appliedStatus: "pending" | "accepted" | "rejected" | null;
  contact: string | null;
  checklist: ChecklistItem[];
  isFull: boolean;
  match: MatchResult | null;
  applications?: ProjectApplication[];
}

export interface SentApplication {
  id: number;
  role: string;
  message: string;
  weeklyHours: number;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
  decidedAt: string | null;
  project: {
    id: number;
    title: string;
    competition: string;
    status: "open" | "closed";
    ownerName: string;
  };
}

export interface Overview {
  user: User;
  created: Project[];
  joined: Project[];
  sentApplications: SentApplication[];
}

export interface Meta {
  competitions: string[];
  roles: string[];
  skills: string[];
  grades: string[];
  checklistItems: { key: string; label: string; hint: string }[];
  demo?: { username: string; password: string };
}

export interface Stats {
  totalProjects: number;
  openProjects: number;
  students: number;
  teams: number;
  pendingApplications: number;
  totalMembers: number;
  loggedIn: boolean;
}
