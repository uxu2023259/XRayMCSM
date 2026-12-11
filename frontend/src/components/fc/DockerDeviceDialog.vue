<script setup lang="ts">
import type { MountComponent } from "@/types";
import type { AntColumnsType, AntTableCell } from "@/types/ant";
import { type FormInstance } from "ant-design-vue";
import _ from "lodash";
import { computed, h, onMounted, ref } from "vue";
import { emptyValueValidator, reportValidatorError } from "../../tools/validator";

interface DockerDeviceItem {
  PathOnHost: string;
  PathInContainer: string | undefined;
  CgroupPermissions: string | undefined;
}

const emptyDeviceItem: DockerDeviceItem = {
  PathOnHost: "",
  PathInContainer: undefined,
  CgroupPermissions: undefined
};

interface Props extends MountComponent {
  data: DockerDeviceItem[];
  title?: string;
  subTitle?: string;
}

const props = defineProps<Props>();

const dataSource = ref<DockerDeviceItem[]>([]);
const open = ref(true);
const formInstance = ref<FormInstance>();

const columns = computed<AntColumnsType[]>(() => [
  {
    align: "center" as const,
    dataIndex: "PathOnHost",
    title: "宿主机路径",
    placeholder: "示例：/dev/ttyUSB0"
  },
  {
    align: "center" as const,
    dataIndex: "PathInContainer",
    title: "容器内路径",
    placeholder: "示例：/dev/ttyUSB0（可空）"
  },
  {
    align: "center" as const,
    dataIndex: "CgroupPermissions",
    title: "权限",
    placeholder: "示例：rwm（可空）"
  },
  {
    align: "center" as const,
    key: "operation",
    dataIndex: "operation",
    title: "操作"
  }
]);

type OperationType = "add" | "del";

const operation = (type: OperationType, index = 0) => {
  if (type === "add") {
    dataSource.value.push(_.cloneDeep(emptyDeviceItem));
  } else {
    dataSource.value.splice(index, 1);
  }
};

const cancel = async () => {
  open.value = false;
  if (props.destroyComponent) props.destroyComponent();
};

const submit = async () => {
  try {
    await formInstance.value?.validate();
  } catch (error: any) {
    return reportValidatorError(error);
  }

  const result: DockerDeviceItem[] = dataSource.value.map((item) => ({
    PathOnHost: item.PathOnHost,
    PathInContainer: item.PathInContainer,
    CgroupPermissions: item.CgroupPermissions
  }));

  if (props.emitResult) props.emitResult(result);
  await cancel();
};

onMounted(() => {
  dataSource.value =
    props.data instanceof Array
      ? props.data.map((item) => ({
          PathOnHost: item.PathOnHost,
          PathInContainer: item.PathInContainer,
          CgroupPermissions: item.CgroupPermissions
        }))
      : [];
});
</script>

<template>
  <a-modal
    v-model:open="open"
    centered
    width="1300px"
    :mask-closable="false"
    :title="props.title || '设备'"
    :ok-text="'确定'"
    :cancel-text="'取消'"
    @ok="submit"
    @cancel="cancel"
  >
    <div class="dialog-overflow-container">
      <div v-if="props.subTitle" style="font-size: 14px" class="text-gray-400 mb-4">
        <!-- eslint-disable-next-line vue/no-v-html -->
        <span v-html="props.subTitle"></span>
      </div>

      <div class="flex justify-end mb-20">
        <a-button @click="operation('add')">
          {{ "新增配置" }}
        </a-button>
      </div>

      <a-form ref="formInstance" :model="dataSource" name="validate_devices">
        <a-table
          :data-source="dataSource"
          :columns="columns"
          :pagination="false"
          :scroll="{ x: 542 }"
          size="small"
        >
          <template #bodyCell="{ column, record, index }: AntTableCell">
            <template v-if="column.dataIndex === 'PathOnHost'">
              <a-form-item
                :name="`${index}-${String(column.dataIndex)}`"
                no-style
                :rules="[
                  {
                    validator: () => emptyValueValidator(record[String(column.dataIndex)]),
                    trigger: 'change'
                  }
                ]"
              >
                <a-input
                  v-model:value="record[String(column.dataIndex)]"
                  class="w-full"
                  size="large"
                  :placeholder="(column as any).placeholder"
                />
              </a-form-item>
            </template>

            <template v-else-if="column.dataIndex === 'PathInContainer'">
              <a-form-item
                :name="`${index}-${String(column.dataIndex)}`"
                no-style
              >
                <a-input
                  v-model:value="record[String(column.dataIndex)]"
                  class="w-full"
                  size="large"
                  :placeholder="(column as any).placeholder"
                />
              </a-form-item>
            </template>

            <template v-else-if="column.dataIndex === 'CgroupPermissions'">
              <a-form-item
                :name="`${index}-${String(column.dataIndex)}`"
                no-style
              >
                <a-input
                  v-model:value="record[String(column.dataIndex)]"
                  class="w-full"
                  size="large"
                  :placeholder="(column as any).placeholder"
                />
              </a-form-item>
            </template>

            <template v-else-if="column.dataIndex === 'operation'">
              <div class="flex-center flex-between">
                <div>
                  <a-button
                  :aria-label="'删除'"
                  :title="'删除'"
                    danger
                    @click="operation('del', index)"
                  >{{ "删除" }}</a-button>
                </div>
              </div>
            </template>
          </template>
        </a-table>
      </a-form>
    </div>
  </a-modal>
</template>

<style lang="scss" scoped>
.dialog-overflow-container {
  max-height: 600px;
  overflow-y: auto;
}

.flex-center {
  display: flex;
  align-items: center;
}

.flex-between {
  justify-content: space-between;
}
</style>
