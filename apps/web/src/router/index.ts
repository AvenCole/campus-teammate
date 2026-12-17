import { createRouter, createWebHistory } from "vue-router";
import { user } from "../stores/state";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(_to, _from, saved) {
    return saved || { top: 0 };
  },
  routes: [
    { path: "/", name: "home", component: () => import("../pages/HomePage.vue"), meta: { title: "发现项目" } },
    {
      path: "/projects/:id",
      name: "project",
      component: () => import("../pages/ProjectDetailPage.vue"),
      meta: { title: "项目详情" },
    },
    {
      path: "/publish",
      name: "publish",
      component: () => import("../pages/PublishPage.vue"),
      meta: { title: "发布招募", requiresAuth: true },
    },
    {
      path: "/me",
      name: "me",
      component: () => import("../pages/MyTeamsPage.vue"),
      meta: { title: "我的组队", requiresAuth: true },
    },
    {
      path: "/profile",
      name: "profile",
      component: () => import("../pages/ProfilePage.vue"),
      meta: { title: "技能名片", requiresAuth: true },
    },
    { path: "/login", name: "login", component: () => import("../pages/LoginPage.vue"), meta: { title: "登录" } },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});

router.beforeEach((to) => {
  if (to.meta.title) document.title = `${to.meta.title} · 队友`;
  if (to.meta.requiresAuth && !user.value) {
    return { path: "/login", query: { redirect: to.fullPath } };
  }
  return true;
});

export default router;
