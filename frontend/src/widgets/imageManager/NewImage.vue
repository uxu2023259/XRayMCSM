<script setup lang="ts">
import { ref, onMounted } from "vue";
import { reportErrorMsg } from "@/tools/validator";
import CardPanel from "@/components/CardPanel.vue";
import BetweenMenus from "@/components/BetweenMenus.vue";
import { useScreen } from "@/hooks/useScreen";
import { useLayoutCardTools } from "@/hooks/useCardTools";
import { useAppRouters } from "@/hooks/useAppRouters";
import type { LayoutCard } from "@/types";
import {
  defaultDockerfile,
  jdk17Dockerfile,
  jdk17DockerfileCN,
  jdk8Dockerfile,
  jdk8DockerfileCN,
  ubuntu22Dockerfile,
  ubuntu22DockerfileCN
} from "@/types/const";
import DockerFileForm from "./DockerFileForm.vue";
import BuildProgress from "./BuildProgress.vue";

const props = defineProps<{
  card: LayoutCard;
}>();

const { toPage } = useAppRouters();
const { getMetaOrRouteValue } = useLayoutCardTools(props.card);
const daemonId: string | undefined = getMetaOrRouteValue("daemonId");
const { isPhone } = useScreen();
const buildProgressDialog = ref<InstanceType<typeof BuildProgress>>();
const dockerFileDrawer = ref(false);
const imageList = [
  {
    title: "创建 OpenJDK 8 环境镜像",
    description: "内置 Java 8 运行时环境，适用于 Minecraft 1.7 ~ 1.16 版本的服务端",
    type: 1
  },
  {
    title: "创建 OpenJDK 17 环境镜像",
    description: "内置 Java 17 运行时环境，适用于 Minecraft 1.18 以上版本的服务端",
    type: 2
  },
  {
    title: "创建 Ubuntu 22.04 环境镜像",
    description: "适用于 MC 基岩版服务端运行环境或者其他 Linux 程序",
    type: 3
  },
  {
    title: "使用 DockerFile 自定义创建",
    description: "使用 DockerFile 自定义创建任何环境镜像，建议技术人员进行此操作",
    type: 4
  }
];

const dockerFile = ref("");
const name = ref("");
const version = ref("");
const isZH = true;
const selectType = (type: number) => {
  switch (type) {
    case 1:
      dockerFile.value = isZH ? jdk8DockerfileCN : jdk8Dockerfile;
      name.value = "xraymcsm-eclipse-temurin";
      version.value = "8";
      break;
    case 2:
      dockerFile.value = isZH ? jdk17DockerfileCN : jdk17Dockerfile;
      name.value = "xraymcsm-eclipse-temurin";
      version.value = "17";
      break;
    case 3:
      dockerFile.value = isZH ? ubuntu22DockerfileCN : ubuntu22Dockerfile;
      name.value = "xraymcsm-ubuntu";
      version.value = "22.04";
      break;
    case 4:
      dockerFile.value = defaultDockerfile;
      name.value = "xraymcsm-custom";
      version.value = "latest";
      break;
    default:
      return reportErrorMsg("未知的环境类型");
  }
  dockerFileDrawer.value = true;
};

const toImageListPage = () => {
  toPage({
    path: "/node/image",
    query: {
      daemonId
    }
  });
};

onMounted(async () => {});
</script>

<template>
  <div style="height: 100%" class="container">
    <a-row :gutter="[10, 10]" style="height: 100%">
      <a-col :span="24">
        <BetweenMenus>
          <template v-if="!isPhone" #left>
            <a-typography-title class="mb-0" :level="4">
              {{ card.title }}
            </a-typography-title>
          </template>
          <template #right>
            <a-button @click="toImageListPage">
              {{ "回到镜像列表" }}
            </a-button>
            <a-button type="primary" @click="buildProgressDialog?.openDialog()">
              {{ "查看构建进度" }}
            </a-button>
          </template>
        </BetweenMenus>
      </a-col>

      <a-col :span="24">
        <CardPanel style="height: 100%">
          <template #body>
            <a-typography>
              <a-typography-paragraph>
                <a-typography-title :level="5">{{ "什么是环境镜像？" }}</a-typography-title>
                <a-typography-text>
                  {{ "由于 Minecraft 或其他程序需要特定的运行环境，比如 Java/Python/.NET 等等，不同版本在同一台机器上安装管理十分复杂，使用不同的环境镜像可以很方便的管理不同版本不同类型的服务环境。" }}
                </a-typography-text>
              </a-typography-paragraph>
              <a-typography-paragraph>
                <a-typography-title :level="5">
                  {{ "什么是 Docker？为什么需要它？" }}
                </a-typography-title>
                <a-typography-text>
                  {{ "Docker 是一款轻量级虚拟化软件，能够利用环境镜像来创建容器（就像一个盒子）包裹你的实际应用程序，让你的应用程序在一个虚拟的沙箱环境中运行，不论应用程序做任何恶意操作，都不会影响到宿主机的任何文件。" }}
                </a-typography-text>
              </a-typography-paragraph>
            </a-typography>
          </template>
        </CardPanel>
      </a-col>

      <a-col
        v-for="i in imageList"
        :key="i.title + i.description + i.type"
        :span="24"
        :lg="6"
        :md="8"
        :sm="12"
      >
        <CardPanel class="images-card" @click="selectType(i.type)">
          <template #title>{{ i.title }}</template>
          <template #body>
            <a-typography-text>
              {{ i.description }}
            </a-typography-text>
          </template>
        </CardPanel>
      </a-col>
    </a-row>
  </div>

  <a-drawer
    v-model:open="dockerFileDrawer"
    :width="isPhone ? 'auto' : '768px'"
    title="DockerFile"
    placement="right"
    destroy-on-close
  >
    <DockerFileForm
      :docker-file="dockerFile"
      :name="name"
      :version="version"
      :daemon-id="daemonId ?? ''"
      @close="dockerFileDrawer = false"
    />
  </a-drawer>

  <BuildProgress ref="buildProgressDialog" :daemon-id="daemonId ?? ''" />
</template>

<style lang="scss" scoped>
.images-card {
  cursor: pointer;

  &:hover {
    border-color: var(--card-border-hover-color);
    box-shadow: 0 2px 4px 0 rgba(0, 0, 0, 0.16);
  }
}

.drawer {
  width: 500px;
}
</style>
