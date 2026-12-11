<script setup lang="ts">
import { useDialog } from "@/hooks/useDialog";
import type { MountComponent } from "@/types";

interface Props extends MountComponent<number> {}

const props = defineProps<Props>();
const { isVisible, openDialog, submit } = useDialog<number>(props);

const selectNormalVersion = () => {
  submit(1);
};

const selectDockerVersion = () => {
  submit(2);
};

defineExpose({
  openDialog
});
</script>

<template>
  <a-modal
    v-model:open="isVisible"
    :title="'安装方式选择'"
    :width="860"
    :footer="null"
    :destroy-on-close="true"
    :closable="false"
    :mask-closable="false"
    :keyboard="false"
  >
    <a-typography-paragraph class="desc">
      {{ "我们检测到你的系统已安装 Docker，请问是否选择 Docker 版本？" }}
    </a-typography-paragraph>
    <div class="cards">
      <a-card class="choose-card docker-card" hoverable @click="selectDockerVersion">
        <template #title>
          <div class="card-title">
            <span>{{ "使用 Docker 镜像部署" }}</span>
          </div>
        </template>
        <a-typography-text type="secondary">
          {{ "Docker 部署需要额外安装 Docker 软件，但是无需在主机上自己再安装任何环境，是 Linux 系统的首选。" }}
        </a-typography-text>
        <div class="card-action">
          <a-button type="primary">
            {{ "使用 Docker 版" }}
          </a-button>
        </div>
      </a-card>

      <a-card class="choose-card normal-card" hoverable @click="selectNormalVersion">
        <template #title>
          <div class="card-title">
            <span>{{ "直接安装到主机" }}</span>
          </div>
        </template>
        <a-typography-text type="secondary">
          {{ "普通安装方式则相当于裸奔在机器上，你需要自己安装运行环境，比如 Java 环境，Python 环境。" }}
        </a-typography-text>
        <div class="card-action">
          <a-button>
            {{ "使用普通版" }}
          </a-button>
        </div>
      </a-card>
    </div>
  </a-modal>
</template>

<style lang="scss" scoped>
.desc {
  margin-bottom: 16px;
}

.cards {
  display: flex;
  align-items: stretch;
  gap: 12px;
}

.choose-card {
  flex: 1;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.choose-card:hover {
  transform: translateY(-2px);
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-action {
  margin-top: 16px;
  text-align: right;
}

.docker-card {
  // border-color: var(--color-primary, #1677ff);
}
</style>
