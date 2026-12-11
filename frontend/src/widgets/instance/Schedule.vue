<script setup lang="ts">
import BetweenMenus from "@/components/BetweenMenus.vue";
import CardPanel from "@/components/CardPanel.vue";
import { useAppRouters } from "@/hooks/useAppRouters";
import { useLayoutCardTools } from "@/hooks/useCardTools";
import { useSchedule } from "@/hooks/useSchedule";
import { useScreen } from "@/hooks/useScreen";
import { padZero } from "@/tools/common";
import { ScheduleActionType, ScheduleCreateType, ScheduleType } from "@/types/const";
import type { LayoutCard, Schedule } from "@/types/index";
import NewSchedule from "@/widgets/instance/dialogs/NewSchedule.vue";
import { message } from "ant-design-vue";
import { onMounted, ref } from "vue";
import type { AntColumnsType } from "../../types/ant";

const props = defineProps<{
  card: LayoutCard;
}>();

const { isPhone } = useScreen();
const { getMetaOrRouteValue } = useLayoutCardTools(props.card);
const instanceId = getMetaOrRouteValue("instanceId");
const daemonId = getMetaOrRouteValue("daemonId");
const { toPage } = useAppRouters();
const newScheduleDialog = ref<InstanceType<typeof NewSchedule>>();
const { getScheduleList, schedules, scheduleListLoading, deleteSchedule } = useSchedule(
  String(instanceId),
  String(daemonId)
);

const timeRender = (text: string, schedule: Schedule) => {
  const formatFunctions = {
    [ScheduleCreateType.INTERVAL]: (t: string) => {
      const time = Number(t);
      const h = padZero(Math.floor(time / 3600).toString());
      const m = padZero(Math.floor((time % 3600) / 60).toString());
      const s = padZero((time % 60).toString());
      return `${"每隔"} ${h} ${"小时"} ${m} ${"分钟"} ${s} ${"秒"}`;
    },
    [ScheduleCreateType.CYCLE]: (time: string) => {
      const [s, m, h, , , w] = time.split(" ");
      return `${"每星期"} ${w} / ${padZero(h)}:${padZero(m)}:${padZero(s)}`;
    },
    [ScheduleCreateType.SPECIFY]: (time: string) => {
      const [s, m, h, dd, mm] = time.split(" ");
      return `${mm}/${dd} ${padZero(h)}:${padZero(m)}:${padZero(s)}`;
    }
  };

  const formatFunction = formatFunctions[schedule.type as ScheduleCreateType];
  return formatFunction(text) ?? "未知时间";
};

const columns: AntColumnsType[] = [
  {
    align: "center",
    title: "任务名",
    dataIndex: "name",
    key: "name"
  },
  {
    align: "center",
    title: "有效载荷",
    dataIndex: "payload",
    key: "payload"
  },
  {
    align: "center",
    title: "剩余次数",
    dataIndex: "count",
    key: "count",
    minWidth: 80,
    customRender: (e: { text: number }) => (e.text > 0 ? e.text : "无限")
  },
  {
    align: "center",
    title: "动作",
    dataIndex: "action",
    key: "action",
    minWidth: 180,
    customRender: (e: { text: "delay" | "command" | "stop" | "start" | "restart" | "kill" }) =>
      ScheduleActionType[e.text]
  },
  {
    align: "center",
    title: "类型",
    dataIndex: "type",
    key: "type",
    minWidth: 180,
    customRender: (e: { text: 1 | 2 | 3 }) => ScheduleType[e.text]
  },
  {
    align: "center",
    title: "触发时间",
    dataIndex: "time",
    key: "time",
    minWidth: 240,
    customRender: (e: { text: string; record: Schedule }) => timeRender(e.text, e.record)
  },
  {
    align: "center",
    title: "操作",
    key: "actions",
    minWidth: 180
  }
];

const refresh = async () => {
  await getScheduleList();
  message.success("已刷新");
};

const toConsole = () => {
  toPage({
    path: "/instances/terminal",
    query: {
      daemonId,
      instanceId
    }
  });
};

onMounted(async () => {
  getScheduleList();
});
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
            <a-button @click="toConsole">
              {{ "返回" }}
            </a-button>
            <a-button @click="refresh">
              {{ "刷新" }}
            </a-button>
            <a-button type="primary" @click="newScheduleDialog?.openDialog()">
              {{ "新增" }}
            </a-button>
          </template>
        </BetweenMenus>
      </a-col>
      <a-col :span="24">
        <CardPanel style="height: 100%">
          <template #body>
            <a-spin :spinning="scheduleListLoading">
              <a-table
                :data-source="schedules"
                :columns="columns"
                :scroll="{ x: 'max-content' }"
                :pagination="{
                  pageSize: 15
                }"
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'actions'">
                    <a-button
                      class="mr-8"
                      size="large"
                      @click="newScheduleDialog?.openDialog(record as Schedule)"
                    >
                      {{ "编辑" }}
                    </a-button>
                    <a-popconfirm
                      :title="'你确定要删除这条计划任务吗?'"
                      @confirm="deleteSchedule(record.name)"
                    >
                      <a-button danger size="large">
                        {{ "删除" }}
                      </a-button>
                    </a-popconfirm>
                  </template>
                </template>
              </a-table>
            </a-spin>
          </template>
        </CardPanel>
      </a-col>
    </a-row>
  </div>

  <NewSchedule
    ref="newScheduleDialog"
    :daemon-id="daemonId ?? ''"
    :instance-id="instanceId ?? ''"
    @get-schedule-list="getScheduleList()"
  />
</template>

<style lang="scss" scoped>
.search-input {
  transition: all 0.4s;
  text-align: center;
  width: 50%;

  &:hover {
    width: 100%;
  }

  @media (max-width: 992px) {
    width: 100% !important;
  }
}
</style>
