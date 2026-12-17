<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { ArrowRight, KeyRound, Sparkles, Target, UserPlus, UsersRound } from "@lucide/vue";
import { api } from "../services/api";
import { meta, notify, setUser, user } from "../stores/state";
import type { User } from "../types";

const route = useRoute();
const router = useRouter();
const mode = ref<"login" | "register">("login");
const busy = ref(false);
const error = ref("");
const loginForm = reactive({ username: "", password: "" });
const registerForm = reactive({ username: "", displayName: "", password: "" });

const redirectTarget = computed(() => {
  const target = typeof route.query.redirect === "string" ? route.query.redirect : "/";
  return target.startsWith("/") && !target.startsWith("//") ? target : "/";
});

function fillDemo() {
  mode.value = "login";
  loginForm.username = meta.value.demo?.username || "linxi";
  loginForm.password = meta.value.demo?.password || "";
  error.value = "";
}

async function submitLogin() {
  error.value = "";
  busy.value = true;
  try {
    const data = await api.post<{ user: User }>("/api/auth/login", loginForm);
    setUser(data.user);
    notify(`欢迎回来，${data.user.displayName}`);
    await router.push(redirectTarget.value);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "登录失败";
  } finally {
    busy.value = false;
  }
}

async function submitRegister() {
  error.value = "";
  if (registerForm.password.length < 6) {
    error.value = "密码至少 6 位";
    return;
  }
  busy.value = true;
  try {
    const data = await api.post<{ user: User }>("/api/auth/register", registerForm);
    setUser(data.user);
    notify("注册成功，先完善一下技能名片吧");
    await router.push("/profile");
  } catch (e) {
    error.value = e instanceof Error ? e.message : "注册失败";
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="grid items-stretch gap-6 lg:grid-cols-[1.05fr_1fr]">
    <!-- 品牌侧 -->
    <section class="hero-panel hidden flex-col justify-between p-8 sm:flex lg:p-10">
      <div class="relative z-[1]">
        <div class="flex items-center gap-2.5">
          <span class="grid size-10 place-items-center rounded-xl bg-primary text-primary-content">
            <UsersRound :size="20" />
          </span>
          <span class="text-xl font-extrabold tracking-tight">队友</span>
        </div>
        <h1 class="mt-8 text-3xl font-extrabold leading-tight tracking-tight">
          别让好点子，<br />卡在「缺个队友」上
        </h1>
        <p class="mt-3 max-w-md text-sm leading-relaxed text-base-content/65">
          结构化招募卡 + 可解释匹配度 + 成队前 5 项确认。把找队友这件事，从群聊刷屏变成一次认真的双向选择。
        </p>
        <ul class="mt-8 space-y-3 text-sm text-base-content/75">
          <li class="flex items-start gap-2.5">
            <Target :size="17" class="mt-0.5 shrink-0 text-primary" />
            按角色、技能、每周投入时间和目标赛事计算匹配度，并告诉你为什么
          </li>
          <li class="flex items-start gap-2.5">
            <Sparkles :size="17" class="mt-0.5 shrink-0 text-primary" />
            项目方看到的是「申请哪个角色 + 能做什么 + 每周几小时」，不是一句「还招人吗」
          </li>
          <li class="flex items-start gap-2.5">
            <KeyRound :size="17" class="mt-0.5 shrink-0 text-primary" />
            联系方式只在申请通过后可见，减少陌生打扰
          </li>
        </ul>
      </div>
      <p class="relative z-[1] mt-10 text-xs text-base-content/45">内测阶段 · 河北金融学院站 · 所有演示数据均为化名</p>
    </section>

    <!-- 表单侧 -->
    <section class="rounded-2xl border border-base-300/70 bg-base-100/85 p-6 sm:p-8">
      <template v-if="user">
        <span class="grid size-11 place-items-center rounded-full bg-success/12 text-success"><UserPlus :size="20" /></span>
        <h2 class="mt-4 text-xl font-bold">你已登录为 {{ user.displayName }}</h2>
        <p class="mt-1.5 text-sm text-base-content/60">可以直接去发现项目，或者查看你的技能名片。</p>
        <div class="mt-5 flex flex-wrap gap-2">
          <RouterLink to="/" class="btn btn-primary btn-sm gap-1">发现项目 <ArrowRight :size="14" /></RouterLink>
          <RouterLink to="/profile" class="btn btn-outline btn-sm">技能名片</RouterLink>
        </div>
      </template>

      <template v-else>
        <div role="tablist" class="tabs tabs-box w-full bg-base-200/70 p-1">
          <button role="tab" type="button" class="tab flex-1" :class="{ 'tab-active font-semibold': mode === 'login' }" @click="mode = 'login'; error = ''">登录</button>
          <button role="tab" type="button" class="tab flex-1" :class="{ 'tab-active font-semibold': mode === 'register' }" @click="mode = 'register'; error = ''">注册新账号</button>
        </div>

        <form v-if="mode === 'login'" class="mt-6 space-y-4" @submit.prevent="submitLogin">
          <label class="form-control">
            <span class="label-text mb-1.5 text-sm font-medium">用户名</span>
            <input v-model="loginForm.username" type="text" class="input input-bordered w-full" autocomplete="username" placeholder="请输入用户名" required />
          </label>
          <label class="form-control">
            <span class="label-text mb-1.5 text-sm font-medium">密码</span>
            <input v-model="loginForm.password" type="password" class="input input-bordered w-full" autocomplete="current-password" placeholder="请输入密码" required />
          </label>
          <div v-if="error" class="alert alert-error py-2.5 text-sm">{{ error }}</div>
          <button class="btn btn-primary w-full" type="submit" :disabled="busy">{{ busy ? "登录中…" : "登录" }}</button>

          <div class="rounded-xl border border-dashed border-base-300 bg-base-200/40 px-4 py-3 text-xs leading-relaxed text-base-content/60">
            <div class="font-semibold text-base-content/75">评审体验账号</div>
            <div class="mt-1">用户名 <code class="rounded bg-base-100 px-1.5 py-0.5 font-mono">{{ meta.demo?.username || "linxi" }}</code>，密码 <code class="rounded bg-base-100 px-1.5 py-0.5 font-mono">{{ meta.demo?.password }}</code>（已预置待处理申请与已申请记录）</div>
            <button type="button" class="btn btn-outline btn-xs mt-2" @click="fillDemo">一键填入演示账号</button>
          </div>
        </form>

        <form v-else class="mt-6 space-y-4" @submit.prevent="submitRegister">
          <label class="form-control">
            <span class="label-text mb-1.5 text-sm font-medium">用户名</span>
            <input v-model="registerForm.username" type="text" class="input input-bordered w-full" maxlength="20" placeholder="3—20 位字母、数字或下划线" required />
          </label>
          <label class="form-control">
            <span class="label-text mb-1.5 text-sm font-medium">昵称</span>
            <input v-model="registerForm.displayName" type="text" class="input input-bordered w-full" maxlength="20" placeholder="同学怎么称呼你" required />
          </label>
          <label class="form-control">
            <span class="label-text mb-1.5 text-sm font-medium">密码</span>
            <input v-model="registerForm.password" type="password" class="input input-bordered w-full" minlength="6" autocomplete="new-password" placeholder="至少 6 位" required />
          </label>
          <div v-if="error" class="alert alert-error py-2.5 text-sm">{{ error }}</div>
          <button class="btn btn-primary w-full" type="submit" :disabled="busy">{{ busy ? "注册中…" : "注册并填写技能名片" }}</button>
          <p class="text-xs leading-relaxed text-base-content/50">只收集组队所需的用户名、昵称与技能信息，不收集学号、身份证等敏感信息。</p>
        </form>
      </template>
    </section>
  </div>
</template>
