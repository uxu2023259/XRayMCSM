<script setup lang="ts">
import { useAddJavaDialog, useDownloadJavaDialog } from "@/components/fc";
import { updateInstanceConfig } from "@/services/apis/instance";
import { addJava, deleteJava, downloadJava, getJavaList, usingJava } from "@/services/apis/javaManager";
import { parseTimestamp } from "@/tools/time";
import type { InstanceDetail } from "@/types";
import type { AntColumnsType } from "@/types/ant";
import type { JavaInfo, JavaRuntime } from "@/types/javaManager";
import { message } from "ant-design-vue";
import { ref, type Ref } from "vue";

const props = defineProps<{
  instanceInfo?: InstanceDetail;
  daemonId?: string;
  instanceId?: string;
}>();

const columns: AntColumnsType[] = [
  {
    align: "center",
    title: "环境名称",
    dataIndex: ["info", "fullname"],
    key: "fullname"
  },
  {
    align: "center",
    title: "安装时间",
    dataIndex: ["info", "installTime"],
    key: "installTime",
    customRender: (e: { text: number }) => parseTimestamp(e.text)
  },
  {
    align: "center",
    title: "状态",
    key: "status",
    customRender: ({ record }: { record: JavaRuntime }) => {
      if (record.usingInstances.length > 0) return "运行中";
      else if (record.info.downloading) return "下载中";
      else return "未运行";
    }
  },
  {
    align: "center",
    title: "操作",
    key: "actions",
    width: 250
  }
];

const open = ref(false);
const javaList: Ref<JavaRuntime[] | undefined> = ref([]);
const openDialog = async () => {
  await refreshJavaList();
  open.value = true;
};

const { isLoading } = updateInstanceConfig();

const close = async () => {
  open.value = false;
};

const refreshJavaList = async (out: boolean = false) => {
  try {
    const list = await getJavaList().execute({
      params: {
        daemonId: props.daemonId ?? "",
        instanceId: props.instanceId ?? ""
      },
      forceRequest: true
    });
    javaList.value = list.value;
    if (out) message.success("已刷新");
  } catch (err: any) {
    message.error(err.message);
  }
};

const handleDownloadJava = async () => {
  const installedList = javaList.value?.map((item) => item.info.fullname) ?? [];
  const data = await useDownloadJavaDialog(installedList);
  if (!data) return;

  try {
    await downloadJava().execute({
      params: {
        daemonId: props.daemonId ?? "",
        instanceId: props.instanceId ?? ""

      },
      data: {
        name: data.name,
        version: data.version
      }
    });
    message.success("下载任务已开始，请稍后...");
    await refreshJavaList();
  } catch (err: any) {
    message.error(err.message);
  }
  await refreshJavaList();
};

const handleAddJava = async () => {
  const data = await useAddJavaDialog();
  if (!data) return;

  try {
    await addJava().execute({
      params: {
        daemonId: props.daemonId ?? ""
      },
      data: {
        name: data.name,
        path: data.path
      }
    });
  } catch (err: any) {
    message.error(err.message);
  }
  message.success("添加成功!");
  await refreshJavaList();
}

const handleDeleteJava = async (info: JavaInfo) => {
  try {
    await deleteJava().execute({
      params: {
        daemonId: props.daemonId ?? "",
        instanceId: props.instanceId ?? ""
      },
      data: {
        id: info.fullname
      }
    });
  } catch (err: any) {
    message.error(err.message);
  }
  await refreshJavaList();
};

const handleUsingJava = async (info: JavaInfo) => {
  try {
    await usingJava().execute({
      params: {
        daemonId: props.daemonId ?? "",
        instanceId: props.instanceId ?? ""
      },
      data: {
        id: info.fullname
      }
    });

    const instanceInfo = props.instanceInfo;
    if (instanceInfo) instanceInfo.config.java.id = info.fullname;

    message.success("更新成功");
  } catch (err: any) {
    message.error(err.message);
  }
  await refreshJavaList();
};

defineExpose({
  openDialog
});
</script>

<template>
  <a-modal
    v-model:open="open"
    width="1000px"
    centered
    :title="'Java 环境管理'"
    :confirm-loading="isLoading"
    @close="close"
  >
    <div>
      <a-typography-paragraph>
        <a-typography-text type="secondary">
          {{ "在 XRayMC 中选择并安装一个你需要的 Java 版本，仅适用于在没有使用 Docker 容器的情况下生效。" }}
          <br />
          {{ "完成配置后，将会使用 <mcsm_java> 来替代原本的 java应用命令。".replace("<xraymc_java>", "{xraymc_java}") }}
        </a-typography-text>
      </a-typography-paragraph>

      <div class="items-right">
        <a-button
          type="link"
          @click="handleAddJava()"
        >
          {{ "添加现有Java" }}
        </a-button>

        <a-button
          type="link"
          @click="handleDownloadJava()"
        >
          {{ "下载其他Java" }}
        </a-button>

        <a-button type="text" @click="refreshJavaList(true)">
          {{ "刷新" }}
        </a-button>
      </div>

      <a-table
        class="mt-12"
        :data-source="javaList"
        :columns="columns"
        :scroll="{ x: 'max-content' }"
        :pagination="{
          pageSize: 15
        }"
      >
        <template #bodyCell="{ column, record }">
          <div v-if="column.key === 'actions'" class="flex justify-end">
            <a-button v-if="record.info.fullname == instanceInfo?.config.java.id" class="mr-8" type="link" :disabled="true">
              {{ "使用中" }}
            </a-button>
            <a-button
              v-else
              class="mr-8"
              type="link"
              :disabled="record.info.downloading"
              @click="handleUsingJava(record.info as JavaInfo)"
            >
              {{ "使用" }}
            </a-button>
            <a-popconfirm
              :title="'你确定要删除这个Java环境吗?'"
              :description="'如果这个Java是从外部添加的, 并不会真的删除Java文件。'"
              @confirm="handleDeleteJava(record.info as JavaInfo)"
            >
              <a-button danger type="link" :disabled="record.info.downloading">
                {{ "删除" }}
              </a-button>
            </a-popconfirm>
          </div>
        </template>
      </a-table>
    </div>

    <template #footer>
      <a-button type="primary" @click="close">{{ "完成" }}</a-button>
    </template>
  </a-modal>
</template>
