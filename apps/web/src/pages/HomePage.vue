<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import {
  ArrowRight,
  FileCheck2,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Target,
  UsersRound,
  X,
} from "@lucide/vue";
import ProjectCard from "../components/ProjectCard.vue";
import { api } from "../services/api";
import { meta, notify, stats, user } from "../stores/state";
import type { Project } from "../types";

const projects = ref<Project[]>([]);
const loading = ref(true);
const competition = ref("");
const role = ref("");
const keyword = ref("");
const sort = ref<"new" | "match" | "deadline">("new");
let timer: number | undefined;

const hasFilters = computed(() => Boolean(competition.value || role.value || keyword.value.trim()));
const sortOptions = [
  { value: "new", label: "最新发布" },
  { value: "match", label: "匹配度优先" },
  { value: "deadline", label: "即将截止" },
];
const publishTarget = computed(() => (user.value ? "/publish" : "/login?redirect=/publish"));

async function loadProjects() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    if (competition.value) params.set("competition", competition.value);
    if (role.value) params.set("role", role.value);
    if (keyword.value.trim()) params.set("keyword", keyword.value.trim());
    params.set("sort", sort.value);
    const data = await api.get<{ items: Project[]; total: number }>(`/api/projects?${params.toString()}`);
    projects.value = data.items;
  } catch (error) {
    notify(error instanceof Error ? error.message : "加载项目失败", "error");
  } finally {
    loading.value = false;
  }
}

function resetFilters() {
  competition.value = "";
  role.value = "";
  keyword.value = "";
}

watch([competition, role, sort], () => void loadProjects());
watch(keyword, () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void loadProjects(), 280);
});

onMounted(() => void loadProjects());
</script>

<template>
  <div class="space-y-8">
    <!-- Hero -->
    <section class="hero-panel px-6 py-8 sm:px-10 sm:py-12 lg:px-14">
      <div class="relative z-[1] max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
          <span class="eyebrow">校园项目制组队 · 内测版</span>
          <span class="badge badge-sm border-0 bg-secondary/25 text-base-content/80">
            <Sparkles :size="12" class="mr-1" /> 河北金融学院首发
          </span>
        </div>
        <h1 class="mt-4 text-3xl font-extrabold leading-[1.2] tracking-tight sm:text-4xl lg:text-5xl">
          找对队友，<br class="sm:hidden" />
          <span class="text-primary">打好下一场比赛</span>
        </h1>
        <p class="mt-4 max-w-2xl text-base leading-relaxed text-base-content/70 sm:text-lg">
          大创、挑战杯、国创赛、三创赛……别再在群里刷屏找人了。填好你的技能名片，用结构化招募卡说明「缺什么角色、每周投多少时间、做到什么时候」，系统告诉你为什么匹配。
        </p>

        <div class="mt-6 flex flex-wrap items-center gap-3">
          <RouterLink :to="publishTarget" class="btn btn-primary gap-1.5">
            <Plus :size="17" aria-hidden="true" />
            发布招募
          </RouterLink>
          <RouterLink v-if="user" to="/profile" class="btn btn-outline gap-1.5">
            完善技能名片
            <ArrowRight :size="16" aria-hidden="true" />
          </RouterLink>
          <RouterLink v-else to="/login" class="btn btn-outline gap-1.5">
            登录 / 注册
            <ArrowRight :size="16" aria-hidden="true" />
          </RouterLink>
        </div>

        <div class="mt-7 flex flex-wrap gap-2">
          <span class="feature-chip"><FileCheck2 :size="14" class="text-primary" /> 结构化招募卡</span>
          <span class="feature-chip"><Target :size="14" class="text-primary" /> 可解释的匹配度</span>
          <span class="feature-chip"><UsersRound :size="14" class="text-primary" /> 成队前先确认 5 件事</span>
        </div>
      </div>

      <div class="relative z-[1] mt-8 grid grid-cols-2 gap-3 border-t border-base-300/60 pt-6 sm:grid-cols-4 lg:max-w-2xl">
        <div>
          <div class="text-2xl font-extrabold tracking-tight">{{ stats?.openProjects ?? "—" }}</div>
          <div class="mt-0.5 text-xs text-base-content/55">在招项目</div>
        </div>
        <div>
          <div class="text-2xl font-extrabold tracking-tight">{{ stats?.students ?? "—" }}</div>
          <div class="mt-0.5 text-xs text-base-content/55">入驻同学</div>
        </div>
        <div>
          <div class="text-2xl font-extrabold tracking-tight">{{ stats?.teams ?? "—" }}</div>
          <div class="mt-0.5 text-xs text-base-content/55">已组成队伍</div>
        </div>
        <div>
          <div class="text-2xl font-extrabold tracking-tight">{{ stats?.pendingApplications ?? "—" }}</div>
          <div class="mt-0.5 text-xs text-base-content/55">待处理申请</div>
        </div>
      </div>
    </section>

    <!-- 项目列表 -->
    <section aria-labelledby="projects-heading">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="projects-heading" class="section-title text-xl font-bold tracking-tight">正在招募的项目</h2>
          <p class="mt-1 text-sm text-base-content/55">
            {{ loading ? "正在加载…" : `共找到 ${projects.length} 个项目` }}
            <template v-if="!user"> · 登录后可查看与你技能名片的匹配度</template>
          </p>
        </div>
        <RouterLink v-if="user" to="/profile" class="text-sm font-medium text-primary hover:underline">
          我的技能名片 →
        </RouterLink>
      </div>

      <div class="mt-4 flex flex-col gap-3 rounded-2xl border border-base-300/70 bg-base-100/70 p-3 sm:flex-row sm:items-center">
        <label class="input input-bordered flex flex-1 items-center gap-2 bg-base-100">
          <Search :size="16" class="text-base-content/45" aria-hidden="true" />
          <input
            v-model="keyword"
            type="search"
            class="grow"
            placeholder="搜项目名、技能，如：小程序、财务建模、支教"
            aria-label="搜索项目"
          />
          <button v-if="keyword" type="button" class="btn btn-ghost btn-xs btn-circle" aria-label="清空搜索" @click="keyword = ''">
            <X :size="14" />
          </button>
        </label>
        <div class="flex flex-wrap items-center gap-2">
          <label class="select select-bordered select-sm w-[8.5rem] bg-base-100">
            <span class="sr-only">筛选赛事</span>
            <select v-model="competition" aria-label="按赛事筛选">
              <option value="">全部赛事</option>
              <option v-for="item in meta.competitions" :key="item" :value="item">{{ item }}</option>
            </select>
          </label>
          <label class="select select-bordered select-sm w-[8rem] bg-base-100">
            <span class="sr-only">筛选角色</span>
            <select v-model="role" aria-label="按所需角色筛选">
              <option value="">全部角色</option>
              <option v-for="item in meta.roles" :key="item" :value="item">{{ item }}</option>
            </select>
          </label>
          <label class="select select-bordered select-sm w-[8.5rem] bg-base-100">
            <span class="sr-only">排序</span>
            <select v-model="sort" aria-label="排序方式">
              <option v-for="item in sortOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
            </select>
          </label>
          <button v-if="hasFilters" type="button" class="btn btn-ghost btn-sm gap-1" @click="resetFilters">
            <SlidersHorizontal :size="14" /> 重置
          </button>
        </div>
      </div>

      <div v-if="loading" class="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <div v-for="n in 6" :key="n" class="skeleton h-72 rounded-2xl" />
      </div>

      <div v-else-if="projects.length" class="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <ProjectCard v-for="project in projects" :key="project.id" :project="project" />
      </div>

      <div v-else class="mt-6 rounded-2xl border border-dashed border-base-300 bg-base-100/60 px-6 py-14 text-center">
        <div class="mx-auto grid size-12 place-items-center rounded-full bg-base-200 text-base-content/45">
          <Search :size="22" aria-hidden="true" />
        </div>
        <h3 class="mt-4 font-semibold">没有找到符合条件的项目</h3>
        <p class="mt-1 text-sm text-base-content/55">换个关键词或角色试试，也可以自己发起一个项目招募。</p>
        <div class="mt-5 flex flex-wrap justify-center gap-2">
          <button v-if="hasFilters" type="button" class="btn btn-outline btn-sm" @click="resetFilters">清空筛选</button>
          <RouterLink :to="publishTarget" class="btn btn-primary btn-sm">发布招募</RouterLink>
        </div>
      </div>
    </section>

    <!-- 玩法说明 -->
    <section class="grid gap-4 rounded-2xl border border-base-300/70 bg-base-100/60 p-5 sm:grid-cols-3 sm:p-6">
      <div>
        <div class="text-xs font-bold text-primary">STEP 01</div>
        <h3 class="mt-1.5 font-bold">填一张技能名片</h3>
        <p class="mt-1.5 text-sm leading-relaxed text-base-content/60">专业、年级、擅长角色、技能标签、每周可投入时间和想打的比赛，不用写长篇简历。</p>
      </div>
      <div>
        <div class="text-xs font-bold text-primary">STEP 02</div>
        <h3 class="mt-1.5 font-bold">看懂为什么匹配</h3>
        <p class="mt-1.5 text-sm leading-relaxed text-base-content/60">匹配度按角色、技能、时间和赛事四项计算，每一项理由都写得明明白白，不是黑盒推荐。</p>
      </div>
      <div>
        <div class="text-xs font-bold text-primary">STEP 03</div>
        <h3 class="mt-1.5 font-bold">组队前先对齐 5 件事</h3>
        <p class="mt-1.5 text-sm leading-relaxed text-base-content/60">分工、时间、目标、成果归属、退出机制——一张清单在成队后逐项确认，减少中途扯皮。</p>
      </div>
    </section>
  </div>
</template>
