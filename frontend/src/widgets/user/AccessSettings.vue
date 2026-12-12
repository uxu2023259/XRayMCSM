<script setup lang="ts">
import CardPanel from "@/components/CardPanel.vue";
import type { LayoutCard } from "@/types";
import type { UserInstance } from "@/types/user";
import { computed, ref, onMounted } from "vue";
import BetweenMenus from "@/components/BetweenMenus.vue";
import { useScreen } from "@/hooks/useScreen";
import { arrayFilter } from "@/tools/array";
import { userInfoApiAdvanced } from "@/services/apis";
import { useLayoutCardTools } from "@/hooks/useCardTools";
import { updateUserInstance } from "@/services/apis";
import { useSelectInstances } from "@/components/fc";
import { message } from "ant-design-vue";
import { reportErrorMsg } from "@/tools/validator";
import { INSTANCE_STATUS } from "@/types/const";
import type { AntColumnsType, AntTableCell } from "@/types/ant";
import dayjs from "dayjs";
import WarningDialog from "@/components/fc/WarningDialog.vue";
import { useMountComponent } from "@/hooks/useMountComponent";

const props = defineProps<{
  card: LayoutCard;
  uuid: string;
}>();

const { isPhone } = useScreen();

const dataSource = ref<UserInstance[]>([]);
const { getMetaOrRouteValue } = useLayoutCardTools(props.card);
const userUuid = getMetaOrRouteValue("uuid");

const handleDelete = async (deletedInstance: UserInstance) => {
  try {
    for (let valueKey = 0; valueKey < dataSource.value.length; valueKey++) {
      const instance = dataSource.value[valueKey];
      if (
        deletedInstance.daemonId == instance.daemonId &&
        deletedInstance.instanceUuid == instance.instanceUuid
      ) {
        dataSource.value.splice(valueKey, 1);
        break;
      }
    }
    await saveData();
  } catch (error: any) {
    reportErrorMsg(error);
  }
};

const assignApp = async () => {
  try {
    const selectedInstances = await useSelectInstances(dataSource.value);
    let warningInstances: string[] = [];
    for (const instance of selectedInstances || []) {
      if (typeof instance.config?.docker?.image == "string" && !instance.config?.docker?.image)
        warningInstances.push(instance.nickname);
    }
    if (warningInstances.length > 0) {
      const component = (
        await useMountComponent({
          title: "安全警告",
          subTitle: "你所分配的实例中包含一些没有启用 “容器保护” 的实例，XRayMCSM 将无法控制此用户的行为，被分配的用户可以通过这些实例上传恶意软件入侵你的主机，请确保子用户是您信任的人。\n\n有安全风险的实例名字如下：" + warningInstances.join(", "),
          checkText: "我已知晓我可能会被入侵！忽略风险！"
        })
      ).load<InstanceType<typeof WarningDialog>>(WarningDialog);
      await component.openDialog();
    }
    if (selectedInstances) dataSource.value = selectedInstances;
    await saveData();
  } catch (err: any) {
    reportErrorMsg(err);
  }
};

const saveData = async () => {
  try {
    await updateUserInstance().execute({
      data: {
        config: {
          instances: dataSource.value
        },
        uuid: <string>userUuid
      }
    });
    message.success("更新成功");
    refreshTableData().catch(() => {
      // ignore
    });
  } catch (err: any) {
    reportErrorMsg(err.message);
  }
};

async function refreshTableData() {
  if (userUuid == null) {
    return;
  }
  const rawUserInfo = (
    await userInfoApiAdvanced().execute({
      params: {
        uuid: <string>userUuid,
        advanced: true
      },
      forceRequest: true
    })
  ).value;
  if (!rawUserInfo) {
    return;
  }
  const newDataSource: UserInstance[] = [];
  for (const instance of rawUserInfo.instances) {
    newDataSource.push(instance);
  }
  dataSource.value = newDataSource;
}

onMounted(() => {
  refreshTableData();
});

const columns = computed(() => {
  return arrayFilter<AntColumnsType>([
    {
      align: "center",
      title: "所属节点",
      dataIndex: "remarks",
      key: "remarks",
      minWidth: 200,
      condition: () => !isPhone.value,
      customRender: (row) => {
        return row.record.hostIp + ` (${row.record.remarks})`;
      }
    },
    {
      align: "center",
      title: "实例名称",
      dataIndex: "nickname",
      key: "name",
      minWidth: 200
    },
    {
      align: "center",
      title: "到期时间",
      dataIndex: "endTime",
      key: "endTime",
      minWidth: 200,
      condition: () => !isPhone.value,
      customRender: (row: { text: string | number }) => {
        if (Number(row.text) === 0) return "无限期";
        if (!isNaN(Number(row.text))) return dayjs(Number(row.text)).format("YYYY-MM-DD HH:mm:ss");
        return row.text;
      }
    },
    {
      align: "center",
      title: "实例状态",
      dataIndex: "status",
      key: "status",
      minWidth: 200,
      customRender: (e: { text: "-1" | "1" | "2" | "3" }) => {
        return INSTANCE_STATUS[e.text] || e.text;
      },
      condition: () => !isPhone.value
    },
    {
      align: "center",
      title: "操作",
      key: "operation",
      minWidth: 200,
      scopedSlots: { customRender: "operation" }
    }
  ]);
});
</script>

<template>
  <div style="height: 100%" class="container">
    <a-row v-if="userUuid" :gutter="[10, 10]" style="height: 100%">
      <a-col :span="24">
        <BetweenMenus>
          <template v-if="!isPhone" #left>
            <a-typography-title class="mb-0" :level="4">
              {{ "用户所有实例" }}
            </a-typography-title>
          </template>
          <template #right>
            <a-button @click="refreshTableData()">
              {{ "刷新" }}
            </a-button>
            <a-button type="primary" @click="assignApp">
              {{ "分配实例" }}
            </a-button>
          </template>
        </BetweenMenus>
      </a-col>

      <a-col :span="24">
        <CardPanel class="h-100">
          <template #body>
            <a-table :scroll="{ x: 'max-content' }" :data-source="dataSource" :columns="columns">
              <template #bodyCell="{ column, record }: AntTableCell">
                <template v-if="column.key === 'operation'">
                  <a-popconfirm :title="'你确定要删除吗?'" @confirm="handleDelete(record)">
                    <a-button danger size="large">
                      {{ "删除" }}
                    </a-button>
                  </a-popconfirm>
                </template>
              </template>
            </a-table>
          </template>
        </CardPanel>
      </a-col>
    </a-row>
  </div>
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
}
</style>
