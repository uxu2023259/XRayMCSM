<script setup lang="ts">
import { useSchedule } from "@/hooks/useSchedule";
import { reportErrorMsg } from "@/tools/validator";
import type { Schedule, ScheduleAction, ScheduleTaskForm } from "@/types";
import {
  ScheduleActionType,
  ScheduleActionTypeEnum,
  ScheduleCreateType,
  ScheduleType
} from "@/types/const";
import { Flex, notification } from "ant-design-vue";
import dayjs from "dayjs";
import _ from "lodash";
import { reactive, ref } from "vue";

const props = defineProps<{
  daemonId: string;
  instanceId: string;
}>();
const isLoading = ref(false);
const editMode = ref(false);
const {
  createTaskTypeInterval,
  createTaskTypeCycle,
  createTaskTypeSpecify,
  calculateIntervalFromTime,
  calculateTimeFromCycle,
  parseTaskTime,
  createState,
  deleteSchedule
} = useSchedule(props.instanceId, props.daemonId);

const parseTime = {
  [ScheduleCreateType.INTERVAL]: (time: string) =>
    (newTask.cycle = calculateIntervalFromTime(time)),
  [ScheduleCreateType.CYCLE]: (time: string) => {
    const { objTime, weekend } = calculateTimeFromCycle(time);
    newTask.objTime = objTime;
    newTask.weekend = weekend;
  },
  [ScheduleCreateType.SPECIFY]: (time: string) => (newTask.objTime = parseTaskTime(time))
};
const emit = defineEmits(["getScheduleList"]);
const open = ref(false);
const openDialog = (task?: Schedule) => {
  newTask = reactive({
    ..._.cloneDeep(defaultTask),
    ...task,
    count: Number(task?.count) === -1 ? "" : Number(task?.count)
  });

  editMode.value = !!task;

  if (editMode.value) parseTime[newTask.type](newTask.time);

  open.value = true;
};

const weeks = [
  { label: "周一", value: 1 },
  { label: "周二", value: 2 },
  { label: "周三", value: 3 },
  { label: "周四", value: 4 },
  { label: "周五", value: 5 },
  { label: "周六", value: 6 },
  { label: "周日", value: 7 }
];

const defaultAction: ScheduleAction = {
  type: "command",
  payload: ""
};

const defaultTask: ScheduleTaskForm = {
  name: "",
  count: 0,
  type: ScheduleCreateType.INTERVAL,
  time: "",
  actions: [_.clone(defaultAction)],
  weekend: [],
  cycle: ["0", "0", "0"],
  objTime: dayjs()
};

let newTask = reactive<ScheduleTaskForm>(_.cloneDeep(defaultTask));

const create = {
  [ScheduleCreateType.INTERVAL]: (newTask: ScheduleTaskForm) => createTaskTypeInterval(newTask),
  [ScheduleCreateType.CYCLE]: (newTask: ScheduleTaskForm) => createTaskTypeCycle(newTask),
  [ScheduleCreateType.SPECIFY]: (newTask: ScheduleTaskForm) => createTaskTypeSpecify(newTask)
};

const getInputPlaceholder = (action: ScheduleAction) => {
  if (action.type === ScheduleActionTypeEnum.Delay) {
    return "请填写时间，单位毫秒，1000ms = 1s";
  }
  if (action.type === ScheduleActionTypeEnum.Command) {
    return "请填写要发送到实例的命令，比如 stop、exit 等";
  }
  return;
};
const submit = async () => {
  try {
    isLoading.value = true;
    if (editMode.value) await deleteSchedule(newTask.name, false);
    await create[newTask.type](newTask);
    if (createState.value) {
      emit("getScheduleList");
      notification.success({
        message: editMode.value ? "更新成功" : "创建成功"
      });
      newTask = reactive(_.cloneDeep(defaultTask));
      open.value = false;
    }
  } catch (err: any) {
    return reportErrorMsg(err.message);
  } finally {
    isLoading.value = false;
  }
};

const addEmptyAction = () => {
  newTask.actions[newTask.actions.length] = _.clone(defaultAction);
};

const delAction = (index: number) => {
  if (newTask.actions.length === 1) {
    return reportErrorMsg("操作不能为空");
  }
  newTask.actions.splice(index, 1);
};

defineExpose({
  openDialog
});
</script>

<template>
  <a-modal
    v-model:open="open"
    centered
    width="660px"
    :mask-closable="false"
    :title="editMode ? '编辑计划任务' : '新增计划任务'"
    :confirm-loading="isLoading"
    :destroy-on-close="true"
    :ok-text="'保存'"
    @ok="submit"
  >
    <a-form-item>
      <a-typography-title :level="5">{{ "计划任务名字" }}</a-typography-title>
      <a-typography-paragraph>
        <a-typography-text type="secondary">
          {{ "必填，且必须唯一" }}
        </a-typography-text>
      </a-typography-paragraph>
      <a-input v-model:value="newTask.name" :disabled="editMode" />
    </a-form-item>

    <a-form-item>
      <a-typography-title :level="5">{{ "任务类型" }}</a-typography-title>
      <a-select
        v-model:value="newTask.type"
        :placeholder="'请选择'"
        :dropdown-match-select-width="false"
      >
        <a-select-option v-for="(type, i) in ScheduleType" :key="i" :value="Number(i)">
          {{ type }}
        </a-select-option>
      </a-select>
    </a-form-item>

    <template v-if="newTask.type === ScheduleCreateType.INTERVAL">
      <a-form-item>
        <a-typography-paragraph>
          <a-typography-title :level="5">{{ "触发时间" }}</a-typography-title>
          <a-typography-text>
            {{ "每隔一定时间将执行一次，具体间隔可以仔细设置" }}
          </a-typography-text>
        </a-typography-paragraph>
        <a-row :gutter="[10, 10]">
          <a-col :xs="24" :md="8" :offset="0">
            <a-input
              v-model:value="newTask.cycle[2]"
              :placeholder="'不可为空，请写 0 代表每隔 0 时'"
              :addon-after="'时'"
            />
          </a-col>
          <a-col :xs="24" :md="8" :offset="0">
            <a-input
              v-model:value="newTask.cycle[1]"
              :placeholder="'不可为空，请写 0 代表每隔 0 时'"
              :addon-after="'分'"
            />
          </a-col>
          <a-col :xs="24" :md="8" :offset="0">
            <a-input
              v-model:value="newTask.cycle[0]"
              :placeholder="'不可为空，请写 0 代表每隔 0 时'"
              :addon-after="'秒'"
            />
          </a-col>
        </a-row>
      </a-form-item>
      <a-form-item>
        <a-typography-title :level="5">{{ "执行次数" }}</a-typography-title>
        <a-input-number
          v-model:value="newTask.count"
          size="large"
          class="w-100"
          :placeholder="'留空无限'"
        />
      </a-form-item>
    </template>

    <template v-if="newTask.type === ScheduleCreateType.CYCLE">
      <a-form-item>
        <a-typography-title :level="5">{{ "触发时间" }}</a-typography-title>
        <a-time-picker
          v-model:value="newTask.objTime"
          size="large"
          :placeholder="'具体时间点'"
          :clear-icon="'清空'"
          class="w-100"
        >
          <template #suffixIcon>{{ "打开" }}</template>
        </a-time-picker>
      </a-form-item>
      <a-form-item>
        <a-checkbox-group v-model:value="newTask.weekend" :options="weeks" />
      </a-form-item>

      <a-form-item>
        <a-typography-title :level="5">{{ "执行次数" }}</a-typography-title>
        <a-input-number
          v-model:value="newTask.count"
          size="large"
          class="w-100"
          :placeholder="'留空无限'"
        />
      </a-form-item>
    </template>

    <a-form-item v-if="newTask.type === ScheduleCreateType.SPECIFY">
      <a-typography-title :level="5">{{ "请选择日期和时间" }}</a-typography-title>
      <a-date-picker
        v-model:value="newTask.objTime"
        show-time
        size="large"
        :clear-icon="'清空'"
        class="w-100"
      >
        <template #suffixIcon>{{ "打开" }}</template>
        <template #superPrevIcon>
          <span :title="'上一年'">{{ "上一个" }}</span>
        </template>
        <template #prevIcon>
          <span :title="'上个月'">{{ "上一个" }}</span>
        </template>
        <template #nextIcon>
          <span :title="'下个月'">{{ "下一个" }}</span>
        </template>
        <template #superNextIcon>
          <span :title="'下一年'">{{ "下一个" }}</span>
        </template>
      </a-date-picker>
    </a-form-item>

    <a-form-item>
      <div class="flex justify-between items-center mb-20">
        <div>
          <a-typography-title :level="5" :style="{ marginBottom: 0 }">
            {{ "任务有效负载" }}
          </a-typography-title>
          <a-typography-paragraph>
            <a-typography-text type="secondary">
              {{ "比如命令，文件名或其他参数等" }}
            </a-typography-text>
          </a-typography-paragraph>
        </div>
        <a-button @click="addEmptyAction()">
          {{ "新增配置" }}
        </a-button>
      </div>
      <template v-for="(action, index) in newTask.actions" :key="index">
        <a-form-item>
          <a-row :gutter="[12, 24]">
            <a-col :xs="24" :md="6" :offset="0">
              <a-select
                v-model:value="action.type"
                :placeholder="'请选择'"
                :dropdown-match-select-width="false"
                @change="action.payload = ''"
              >
                <a-select-option v-for="(type, i) in ScheduleActionType" :key="i" :value="i">
                  {{ type }}
                </a-select-option>
              </a-select>
            </a-col>
            <a-col :xs="24" :md="16" :offset="0">
              <Flex>
                <a-input
                  v-model:value="action.payload"
                  :placeholder="getInputPlaceholder(action)"
                  :disabled="!getInputPlaceholder(action)"
                />
              </Flex>
            </a-col>
            <a-col :xs="24" :md="2" :offset="0">
              <div>
                <a-button
                  :aria-label="'删除'"
                  :title="'删除'"
                  danger
                  @click="delAction(index)"
                >{{ "删除" }}</a-button>
              </div>
            </a-col>
          </a-row>
        </a-form-item>
      </template>
    </a-form-item>
  </a-modal>
</template>
