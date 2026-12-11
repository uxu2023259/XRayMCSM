import { useAppStateStore } from "@/stores/useAppStateStore";
import type { LoginUserInfo } from "@/types/user";
import InstallPage from "@/views/Install.vue";
import LayoutContainer from "@/views/LayoutContainer.vue";
import LoginPage from "@/views/Login.vue";
import {
  createRouter,
  createWebHashHistory,
  type RouteLocationNormalized,
  type RouteRecordRaw
} from "vue-router";

export interface RouterMetaInfo {
  icon?: string;
  mainMenu?: boolean;
  permission?: number;
  redirect?:
    | string
    | ((
        userInfo: LoginUserInfo | undefined,
        to: RouteLocationNormalized,
        from: RouteLocationNormalized
      ) => string);
  customClass?: string[];
  condition?: () => boolean;
  breadcrumbs?: Array<{
    name: string;
    path: string;
    mainMenu?: boolean;
    permission: number;
  }>;
}

export interface RouterConfig {
  path: string;
  name: string;
  component?: any;
  children?: RouterConfig[];
  meta: RouterMetaInfo;
  redirect?:
    | string
    | ((
        userInfo: LoginUserInfo,
        to: RouteLocationNormalized,
        from: RouteLocationNormalized
      ) => string);
}

export enum ROLE {
  // eslint-disable-next-line no-unused-vars
  ADMIN = 10,
  // eslint-disable-next-line no-unused-vars
  USER = 1,
  // eslint-disable-next-line no-unused-vars
  GUEST = 0
}

const originRouterConfig: RouterConfig[] = [
  {
    path: "/install",
    name: "安装界面",
    component: InstallPage,
    meta: {
      permission: ROLE.GUEST,
      mainMenu: false
    }
  },
  {
    path: "/",
    name: "",
    component: LayoutContainer,
    meta: {
      mainMenu: true,
      redirect: (user) => {
        if (user?.permission === ROLE.ADMIN) {
          return "/instances";
        }
        if (user?.permission && user.permission >= ROLE.USER) {
          return "/instances";
        }
        return "/login";
      },
      permission: ROLE.USER
    }
  },
  {
    path: "/instances",
    name: "应用实例",
    component: LayoutContainer,
    meta: {
      mainMenu: true,
      permission: ROLE.USER
    },
    children: [
      {
        path: `/instances/terminal`,
        name: "终端",
        component: LayoutContainer,
        meta: {
          permission: ROLE.USER
        },
        children: [
          {
            path: `/instances/terminal/files`,
            name: "文件管理",
            component: LayoutContainer,
            meta: {
              permission: ROLE.USER
            }
          },
          {
            path: `/instances/schedule`,
            name: "计划任务",
            component: LayoutContainer,
            meta: {
              permission: ROLE.USER
            }
          }
        ]
      }
    ]
  },
  {
    path: "/overview",
    name: "数据监控",
    component: LayoutContainer,
    meta: {
      mainMenu: true,
      permission: ROLE.ADMIN
    }
  },
  {
    path: "/users",
    name: "用户管理",
    component: LayoutContainer,
    meta: {
      mainMenu: true,
      permission: ROLE.ADMIN
    },
    children: [
      {
        path: "/users/resources",
        name: "用户配置",
        component: LayoutContainer,
        meta: {
          permission: ROLE.ADMIN
        }
      }
    ]
  },
  {
    path: "/node",
    name: "节点",
    component: LayoutContainer,
    meta: {
      permission: ROLE.ADMIN,
      mainMenu: false
    },
    children: [
      {
        path: "/node/image",
        name: "镜像管理",
        component: LayoutContainer,
        meta: {
          permission: ROLE.ADMIN,
          mainMenu: false
        },
        children: [
          {
            path: "/node/image/new",
            name: "创建镜像",
            component: LayoutContainer,
            meta: {
              permission: ROLE.ADMIN,
              mainMenu: false
            }
          }
        ]
      }
    ]
  },

  {
    path: "/audit",
    name: "审计日志",
    component: LayoutContainer,
    meta: {
      permission: ROLE.ADMIN,
      mainMenu: false
    }
  },

  {
    path: "/settings",
    name: "设置",
    component: LayoutContainer,
    meta: {
      permission: ROLE.ADMIN,
      mainMenu: true,
      customClass: ["nav-button-success"]
    }
  },
  {
    path: "/404",
    name: "页面不存在",
    component: LayoutContainer,
    meta: {
      permission: ROLE.GUEST,
      mainMenu: false
    }
  },
  {
    path: "/login",
    name: "登录页",
    component: LoginPage,
    meta: {
      permission: ROLE.GUEST,
      customClass: ["nav-button-warning"]
    }
  }
];

function routersConfigOptimize(
  config: RouterConfig[],
  list: Array<{ name: string; path: string; permission: number }> = []
) {
  for (const r of config) {
    r.meta.breadcrumbs = list;
    if (r.children && r.children instanceof Array) {
      const newList = JSON.parse(JSON.stringify(list));
      newList.push({
        name: r.name,
        path: r.path,
        mainMenu: r.meta.mainMenu,
        permission: r.meta.permission
      });
      routersConfigOptimize(r.children, newList);
    }
  }
  return config;
}

const router = createRouter({
  history: createWebHashHistory(),
  routes: routersConfigOptimize(originRouterConfig) as RouteRecordRaw[]
});

router.beforeEach(async (to, from, next) => {
  const { state, isAdmin } = useAppStateStore();

  const userPermission = state.userInfo?.permission ?? 0;
  const toPagePermission = Number(to.meta.permission ?? 0);
  const fromRoutePath = router.currentRoute.value.path.trim();
  const toRoutePath = to.path.trim();
  console.info(
    "Router Changed:",
    fromRoutePath,
    "->",
    toRoutePath,
    "\nMyPermission:",
    userPermission,
    "toPagePermission:",
    toPagePermission
  );

  if (!state.isInstall && toRoutePath !== "/install") {
    return next("/install");
  }

  if (to.meta?.redirect) {
    if (typeof to.meta.redirect === "function") {
      const userInfo = state.userInfo;
      return next(to.meta.redirect(userInfo, to, from));
    }
    return next(to.meta.redirect as string);
  }


  if (toRoutePath === "/login" && state.userInfo?.token) {
    if (isAdmin.value) {
      return next("/");
    }
    return next("/instances");
  }

  if (["/login", "/install", "/404"].includes(toRoutePath)) {
    return next();
  }

  if (!state.isInstall) {
    return next("/install");
  }

  if (!to.name) return next("/404");

  if (!state.userInfo?.token) return next("/login");

  if (toPagePermission > userPermission && userPermission !== ROLE.ADMIN) {
    return next("/instances");
  }

  if (toPagePermission <= userPermission) {
    next();
  } else {
    next("/404");
  }
});

export { originRouterConfig, router };


