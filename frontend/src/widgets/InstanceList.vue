<script setup lang="ts">
import { t } from "@/lang/i18n";
import type { LayoutCard } from "@/types/index";
import { computed, h, onMounted, ref } from "vue";

import BetweenMenus from "@/components/BetweenMenus.vue";
import { router } from "@/config/router";
import { useInstanceTagSearch, useInstanceTagTips } from "@/hooks/useInstanceTag";
import { useScreen } from "@/hooks/useScreen";
import { QUICKSTART_METHOD } from "@/hooks/widgets/quickStartFlow";
import { remoteInstances, remoteNodeList } from "@/services/apis";
import {
  batchDelete,
  batchKill,
  batchRestart,
  batchStart,
  batchStop
} from "@/services/apis/instance";
import { useAppStateStore } from "@/stores/useAppStateStore";
import { reportErrorMsg } from "@/tools/validator";
import { INSTANCE_STATUS } from "@/types/const";
import { Modal, notification } from "ant-design-vue";
import { throttle } from "lodash";
import type { InstanceMoreDetail } from "../hooks/useInstance";
import { useInstanceMoreDetail } from "../hooks/useInstance";
import type { NodeStatus } from "../types/index";
import Shortcut from "./instance/Shortcut.vue";
import CreateInstanceForm from "./setupApp/CreateInstanceForm.vue";

defineProps<{
  card: LayoutCard;
}>();

const { isPhone } = useScreen();
const DEFAULT_INSTANCE_GROUP = t("TXT_CODE_INSTANCE_GROUP_UNGROUPED");
const ALL_INSTANCE_GROUP = "__ALL_INSTANCE_GROUP__";
const INSTANCE_GROUP_STORAGE_KEY = "xraymc.instance-list.last-group";
const LEGACY_INSTANCE_GROUP_STORAGE_KEY = "mcsmanager.instance-list.last-group";
const appState = useAppStateStore();
const isAdmin = computed(() => appState.isAdmin.value);
const operationForm = ref({
  instanceName: "",
  currentPage: 1,
  pageSize: 20,
  status: ""
});

const currentRemoteNode = ref<NodeStatus>();
const createInstanceModalOpen = ref(false);
const currentInstanceGroup = ref(DEFAULT_INSTANCE_GROUP);

const { execute: getNodes, state: nodes, isLoading: loadingNodes } = remoteNodeList();
const { execute: getInstances, state: instances, isLoading: loadingInstance } = remoteInstances();
const { updateTagTips, tagTips } = useInstanceTagTips();
const {
  tags: selectedTags,
  setRefreshFn,
  selectTag,
  removeTag,
  isTagSelected,
  clearTags
} = useInstanceTagSearch();

const isLoading = computed(() => loadingNodes.value || loadingInstance.value);

const normalizeInstanceGroup = (value?: string | null) => {
  return String(value || "").trim() || DEFAULT_INSTANCE_GROUP;
};

const getInstanceGroupStorageKey = () =>
  `${INSTANCE_GROUP_STORAGE_KEY}:${appState.state.userInfo?.uuid || "guest"}`;

const readSavedInstanceGroup = () => {
  try {
    if (typeof localStorage === "undefined") return undefined;
    const currentKey = getInstanceGroupStorageKey();
    const legacyKey = `${LEGACY_INSTANCE_GROUP_STORAGE_KEY}:${appState.state.userInfo?.uuid || "guest"}`;
    const toSavedGroup = (value: string | null) => {
      if (!value || value.length > 64) return undefined;
      return value === ALL_INSTANCE_GROUP ? value : normalizeInstanceGroup(value);
    };
    const currentGroup = toSavedGroup(localStorage.getItem(currentKey));
    if (currentGroup) return currentGroup;
    const legacyGroup = toSavedGroup(localStorage.getItem(legacyKey));
    if (legacyGroup) {
      localStorage.setItem(currentKey, legacyGroup);
      return legacyGroup;
    }
    return undefined;
  } catch {
    return undefined;
  }
};

const saveInstanceGroup = (group: string) => {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(getInstanceGroupStorageKey(), group);
    }
  } catch {
    // Storage can be disabled by the browser; group filtering remains usable in memory.
  }
};

const instanceGroups = computed(() => {
  const defaultGroup = normalizeInstanceGroup(appState.state.settings.defaultInstanceGroup);
  const groups = new Set<string>([defaultGroup]);
  for (const group of instances.value?.allGroups || []) {
    groups.add(normalizeInstanceGroup(group));
  }
  if (currentInstanceGroup.value !== ALL_INSTANCE_GROUP) {
    groups.add(normalizeInstanceGroup(currentInstanceGroup.value));
  }
  return [
    defaultGroup,
    ...Array.from(groups)
      .filter((group) => group !== defaultGroup)
      .sort((left, right) => left.localeCompare(right, "zh-CN"))
  ];
});

const instancesMoreInfo = computed(() => {
  const newInstances: InstanceMoreDetail[] = [];
  for (const instance of instances.value?.data || []) {
    const instanceMoreInfo = useInstanceMoreDetail(instance);
    newInstances.push(instanceMoreInfo);
  }
  return newInstances || [];
});

const initNodes = async () => {
  await getNodes();
  nodes?.value?.sort((a, b) => (a.available === b.available ? 0 : a.available ? -1 : 1));
  if (nodes.value?.length === 0) {
    currentRemoteNode.value = undefined;
    if (isAdmin.value) return reportErrorMsg(t("TXT_CODE_e3d96a26"));
    return;
  }
  currentRemoteNode.value = nodes.value?.find((item) => item.available) || nodes.value?.[0];
};

const getInstanceQueryParams = () => ({
  page: operationForm.value.currentPage,
  page_size: operationForm.value.pageSize,
  status: operationForm.value.status,
  instance_name: operationForm.value.instanceName.trim(),
  tag: JSON.stringify(selectedTags.value),
  group:
    currentInstanceGroup.value === ALL_INSTANCE_GROUP ? "" : normalizeInstanceGroup(currentInstanceGroup.value),
  daemonId: currentRemoteNode.value?.uuid ?? ""
});

const recoverUnavailableInstanceGroup = () => {
  const allGroups = instances.value?.allGroups;
  if (
    currentInstanceGroup.value === ALL_INSTANCE_GROUP ||
    !Array.isArray(allGroups) ||
    allGroups.length >= 60
  ) {
    return false;
  }

  const availableGroups = new Set(allGroups.map((group: string) => normalizeInstanceGroup(group)));
  if (availableGroups.has(normalizeInstanceGroup(currentInstanceGroup.value))) return false;

  const defaultGroup = normalizeInstanceGroup(appState.state.settings.defaultInstanceGroup);
  currentInstanceGroup.value = availableGroups.has(defaultGroup) ? defaultGroup : ALL_INSTANCE_GROUP;
  saveInstanceGroup(currentInstanceGroup.value);
  return true;
};

const initInstancesData = async (resetPage?: boolean) => {
  try {
    selectedInstance.value = [];
    if (resetPage) operationForm.value.currentPage = 1;
    if (!currentRemoteNode.value) await initNodes();
    if (!currentRemoteNode.value?.uuid || !currentRemoteNode.value.available) {
      updateTagTips([]);
      return;
    }
    await getInstances({ params: getInstanceQueryParams() });
    if (recoverUnavailableInstanceGroup()) {
      await getInstances({ params: getInstanceQueryParams() });
    }
    updateTagTips(instances.value?.allTags || []);
  } catch (err) {
    updateTagTips([]);
    if (!isAdmin.value) return;
    return reportErrorMsg(t("TXT_CODE_e109c091"));
  }
};

const handleQueryInstance = throttle(async () => {
  selectedInstance.value = [];
  await initInstancesData();
}, 600);

const switchInstanceGroup = async (group: string) => {
  currentInstanceGroup.value =
    group === ALL_INSTANCE_GROUP ? ALL_INSTANCE_GROUP : normalizeInstanceGroup(group);
  saveInstanceGroup(currentInstanceGroup.value);
  await initInstancesData(true);
};

const toAppDetailPage = (daemonId: string, instanceId: string) => {
  router.push({
    path: `/instances/terminal`,
    query: {
      daemonId,
      instanceId
    }
  });
};

const getInstanceDaemonId = (item: InstanceMoreDetail) => {
  return (item as InstanceMoreDetail & { daemonId?: string }).daemonId || currentRemoteNode.value?.uuid || "";
};

const toCreateAppPage = () => {
  if (!isAdmin.value) return;
  if (!currentRemoteNode.value?.available) {
    return reportErrorMsg(t("TXT_CODE_SINGLE_NODE_UNAVAILABLE"));
  }
  createInstanceModalOpen.value = true;
};

const handleCreateInstanceSuccess = async () => {
  createInstanceModalOpen.value = false;
  await initInstancesData(true);
};

const multipleMode = ref(false);
const selectedInstance = ref<InstanceMoreDetail[]>([]);

const findInstance = (item: InstanceMoreDetail) => {
  return selectedInstance.value.find((i) => i.instanceUuid === item.instanceUuid);
};

const selectInstance = (item: InstanceMoreDetail) => {
  if (findInstance(item)) {
    selectedInstance.value.splice(selectedInstance.value.indexOf(item), 1);
  } else {
    selectedInstance.value.push(item);
  }
};

const handleSelectInstance = (item: InstanceMoreDetail) => {
  if (multipleMode.value) {
    selectInstance(item);
  } else {
    toAppDetailPage(getInstanceDaemonId(item), item.instanceUuid);
  }
};

const selectAllInstances = () => {
  selectedInstance.value = [];

  for (const item of instancesMoreInfo.value) {
    if (findInstance(item)) continue;
    selectedInstance.value.push(item);
  }
};

const exitMultipleMode = () => {
  multipleMode.value = false;
  selectedInstance.value = [];
};

const instanceOperations = [
  {
    title: t("TXT_CODE_57245e94"),
    click: () => batchOperation("start")
  },
  {
    title: t("TXT_CODE_b1dedda3"),
    click: () => batchOperation("stop")
  },
  {
    title: t("TXT_CODE_47dcfa5"),
    click: () => batchOperation("restart")
  },
  {
    title: t("TXT_CODE_7b67813a"),
    click: () => {
      batchOperation("kill");
    }
  },
  {
    title: t("TXT_CODE_ecbd7449"),
    click: () => batchDeleteInstance(false)
  },
  {
    title: t("TXT_CODE_9ef27367"),
    click: () => batchDeleteInstance(true)
  }
];

const batchOperation = async (actName: "start" | "stop" | "kill" | "restart") => {
  if (selectedInstance.value.length === 0) return reportErrorMsg(t("TXT_CODE_a0a77be5"));
  const operationMap = {
    start: async () => exec(batchStart().execute, t("TXT_CODE_2b5fd76e")),
    stop: async () => exec(batchStop().execute, t("TXT_CODE_4822a21")),
    kill: async () => exec(batchKill().execute, t("TXT_CODE_effefaab")),
    restart: async () => exec(batchRestart().execute, t("TXT_CODE_effefaab"))
  };

  const exec = async (fn: Function, msg: string) => {
    try {
      const state = await fn({
        data: selectedInstance.value.map((item) => ({
          instanceUuid: item.instanceUuid,
          daemonId: getInstanceDaemonId(item)
        }))
      });
      if (state.value) {
        notification.success({
          message: msg,
          description: t("TXT_CODE_1514d08f")
        });
        exitMultipleMode();
        await initInstancesData();
      }
    } catch (err: any) {
      console.error(err);
      reportErrorMsg(err.message);
    }
  };

  operationMap[actName]();
};

const batchDeleteInstance = async (deleteFile: boolean) => {
  if (selectedInstance.value.length === 0) return reportErrorMsg(t("TXT_CODE_a0a77be5"));
  const { execute, state } = batchDelete();
  const uuids: string[] = [];
  const paths: string[] = [];
  for (const i of selectedInstance.value) {
    uuids.push(i.instanceUuid);
    if (i.config?.cwd) {
      paths.push(i.config.cwd);
    }
  }
  const confirmDeleteInstanceModal = Modal.confirm({
    title: t("TXT_CODE_2a3b0c17"),
    content: () =>
      h("div", {}, [
        h("p", {}, deleteFile ? t("TXT_CODE_18d2f8ae") : t("TXT_CODE_ac01315a")),
        paths.length > 1
          ? null
          : h("p", { style: "margin-top: 8px; color: #666;" }, [
              t("TXT_CODE_91d70059"),
              h("br"),
              paths.join()
            ])
      ]),
    okText: t("TXT_CODE_d507abff"),
    async onOk() {
      try {
        await execute({
          params: {
            daemonId: currentRemoteNode.value?.uuid ?? ""
          },
          data: {
            uuids: uuids,
            deleteFile: deleteFile
          }
        });
        if (state.value) {
          confirmDeleteInstanceModal.destroy();
          exitMultipleMode();
          notification.success({
            message: t("TXT_CODE_c3c06801"),
            description: t("TXT_CODE_50075e02")
          });
          await initInstancesData(true);
        }
      } catch (err: any) {
        console.error(err);
        reportErrorMsg(err.message);
      }
    },
    onCancel() {}
  });
};

onMounted(async () => {
  currentInstanceGroup.value =
    readSavedInstanceGroup() ?? normalizeInstanceGroup(appState.state.settings.defaultInstanceGroup);
  await initInstancesData();
  setRefreshFn(initInstancesData);
});
</script>

<template>
  <div style="min-height: 100%" class="container">
    <a-row :gutter="[10, 10]" style="min-height: 100%">
      <a-col :span="24">
        <BetweenMenus>
          <template v-if="!isPhone" #left>
            <a-typography-title class="mb-0" :level="4">
              {{ card.title }}
            </a-typography-title>
          </template>
          <template #right>
            <a-button
              v-if="isAdmin"
              type="primary"
              :disabled="!currentRemoteNode?.available"
              @click="toCreateAppPage"
            >
              {{ t("TXT_CODE_53408064") }}
            </a-button>
          </template>
          <template #center>
            <div class="search-input">
              <a-input-group compact>
                <a-select
                  v-model:value="operationForm.status"
                  style="width: 112px"
                  @change="handleQueryInstance"
                >
                  <a-select-option value="">
                    {{ t("TXT_CODE_c48f6f64") }}
                  </a-select-option>
                  <a-select-option v-for="(p, i) in INSTANCE_STATUS" :key="i" :value="i">
                    {{ p }}
                  </a-select-option>
                </a-select>
                <a-input
                  v-model:value.trim="operationForm.instanceName"
                  :placeholder="t('TXT_CODE_ce132192')"
                  style="width: calc(100% - 112px)"
                  @press-enter="handleQueryInstance"
                  @change="handleQueryInstance"
                >
                </a-input>
              </a-input-group>
            </div>
          </template>
        </BetweenMenus>
      </a-col>
      <a-col :span="24">
        <BetweenMenus>
          <template v-if="instances" #left>
            <div v-if="multipleMode">
              <a-button class="mr-10" @click="exitMultipleMode">
                {{ t("TXT_CODE_5366af54") }}
              </a-button>

              <a-button
                v-if="instancesMoreInfo.length === selectedInstance.length"
                class="mr-10"
                @click="selectedInstance = []"
              >
                {{ t("TXT_CODE_df87c46d") }}
              </a-button>
              <a-button v-else class="mr-10" @click="selectAllInstances">
                {{ t("TXT_CODE_f466d7a") }}
              </a-button>
              <a-dropdown>
                <template #overlay>
                  <a-menu>
                    <a-menu-item
                      v-for="item in instanceOperations"
                      :key="item.title"
                      @click="item.click"
                    >
                      {{ item.title }}
                    </a-menu-item>
                  </a-menu>
                </template>
                <a-button type="primary">
                  {{ t("TXT_CODE_8fd8bfd3") }}
                </a-button>
              </a-dropdown>
            </div>
            <div v-else>
              <a-button @click="multipleMode = true">
                {{ t("TXT_CODE_5cb656b9") }}
              </a-button>
              <a-button class="ml-10" @click="handleQueryInstance">
                {{ t("TXT_CODE_b76d94e0") }}
              </a-button>
            </div>
          </template>
          <template v-if="multipleMode" #center>
            <a-typography-text>
              {{ t("TXT_CODE_432cbc38") }}{{ selectedInstance?.length || 0 }}
              {{ t("TXT_CODE_5cd3b4bd") }}
            </a-typography-text>
          </template>
          <template v-if="instances" #right>
            <a-pagination
              v-model:current="operationForm.currentPage"
              v-model:pageSize="operationForm.pageSize"
              :total="(instances?.maxPage || 0) * operationForm.pageSize"
              show-size-changer
              @change="initInstancesData()"
            />
          </template>
        </BetweenMenus>
      </a-col>
      <a-col :span="24">
        <div v-if="instances" class="instances-group-container">
          <a-typography-text type="secondary" class="mr-10">
            {{ t("TXT_CODE_INSTANCE_GROUP") }}
          </a-typography-text>
          <a-button
            size="small"
            :type="currentInstanceGroup === ALL_INSTANCE_GROUP ? 'primary' : 'default'"
            @click="switchInstanceGroup(ALL_INSTANCE_GROUP)"
          >
            {{ t("TXT_CODE_INSTANCE_GROUP_ALL") }}
          </a-button>
          <a-button
            v-for="group in instanceGroups"
            :key="group"
            size="small"
            :type="currentInstanceGroup === group ? 'primary' : 'default'"
            @click="switchInstanceGroup(group)"
          >
            {{ group }}
          </a-button>
        </div>
      </a-col>
      <a-col :span="24">
        <div v-if="tagTips && tagTips?.length > 0" class="instances-tag-container">
          <a-tag
            v-if="selectedTags.length > 0"
            color="red"
            class="group-name-tag"
            @click="clearTags"
          >
            {{ t("TXT_CODE_7333c7f7") }}
          </a-tag>
          <a-tag
            v-for="item in tagTips"
            :key="item"
            class="group-name-tag"
            :class="{ 'group-name-tag-active': isTagSelected(item) }"
            @click="isTagSelected(item) ? removeTag(item) : selectTag(item)"
          >
            {{ item }}
          </a-tag>
        </div>
      </a-col>
      <a-col v-if="isLoading" :span="24">
        <Loading></Loading>
      </a-col>

      <a-col v-else-if="instancesMoreInfo?.length > 0" :span="24">
        <a-row :gutter="[8, 8]">
          <a-col
            v-for="item in instancesMoreInfo"
            :key="item.instanceUuid"
            :span="24"
            :xl="6"
            :lg="8"
            :sm="12"
          >
            <Shortcut
              class="instance-card"
              :class="{ selected: multipleMode && findInstance(item) }"
              style="height: 100%"
              :card="card"
              :target-instance-info="item"
              :target-daemon-id="getInstanceDaemonId(item)"
              @click="handleSelectInstance(item)"
              @refresh-list="initInstancesData()"
            />
          </a-col>
        </a-row>
      </a-col>

      <a-col
        v-else-if="instancesMoreInfo?.length === 0"
        :span="24"
        class="flex align-center justify-center h-100 w-100 flex-col"
        style="position: relative"
      >
        <div>
          <Empty :description="t('TXT_CODE_5415f009')" />
        </div>
        <div v-if="isAdmin" class="mt-20">
          <a-button type="primary" :disabled="!currentRemoteNode?.available" @click="toCreateAppPage">
            {{ t("TXT_CODE_53408064") }}
          </a-button>
        </div>
      </a-col>
    </a-row>
  </div>
  <a-modal
    v-model:open="createInstanceModalOpen"
    :title="t('TXT_CODE_53408064')"
    :footer="null"
    width="900px"
    destroy-on-close
  >
    <CreateInstanceForm
      v-if="isAdmin && currentRemoteNode?.uuid"
      :create-method="QUICKSTART_METHOD.SELECT"
      :daemon-id="currentRemoteNode.uuid"
      @next-step="handleCreateInstanceSuccess"
    />
  </a-modal>
</template>

<style lang="scss" scoped>
.search-input {
  text-align: center;
  width: 100%;
  max-width: 460px;
}

@media (max-width: 992px) {
  .search-input {
    text-align: center;
    width: 100% !important;
    max-width: none;
  }

  .instances-tag-container {
    justify-content: flex-start;
    max-height: none;
  }

  .instances-group-container {
    flex-wrap: nowrap;
    margin-inline: -2px;
    padding: 2px 2px 6px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    :deep(.ant-btn),
    :deep(.ant-typography) {
      flex: 0 0 auto;
    }
  }
}

.instances-tag-container {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  margin-right: -4px;
  margin-left: -4px;
  max-height: 82px;
  overflow-y: auto;

  .group-name-tag {
    background-color: var(--color-gray-4);
    margin: 2px 4px;
    padding: 2px 7px;
    cursor: pointer;
    border-radius: var(--button-radius);
    &:hover {
      border-color: var(--card-border-hover-color);
    }
  }

  .group-name-tag-active {
    background-color: var(--color-green-1) !important;
    border-color: var(--color-green-3);
    color: var(--color-green-7);
  }
}

.instances-group-container {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 2px 0;
}
</style>


