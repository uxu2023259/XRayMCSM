<script setup lang="ts">
import type { MountComponent } from "@/types";
import type { AntColumnsType, AntTableCell } from "@/types/ant";
import { type FormInstance } from "ant-design-vue";
import _ from "lodash";
import { computed, h, onMounted, ref } from "vue";
import { emptyValueValidator, reportValidatorError } from "../../tools/validator";

type Protocol = "tcp" | "udp";
interface DockerPortMapping {
  protocol: Protocol;
  container: string;
  host: string;
}

interface DockerPortMappingWithAutoAssign extends DockerPortMapping {
  autoAssignContainerPort: boolean;
  autoAssignHostPort: boolean;
}

interface Props extends MountComponent {
  data: DockerPortMapping[];
}

const props = defineProps<Props>();
const dataSource = ref<DockerPortMappingWithAutoAssign[]>([]);
const usedPorts = ref<number[]>([]);
const open = ref(true);
const formInstance = ref<FormInstance>();

const columns = computed<AntColumnsType[]>(() => [
  {
    align: "center",
    dataIndex: "host",
    title: "主机端口",
    placeholder: "eg: 8080 or {xraymcsm_port1}"
  },
  {
    align: "center",
    dataIndex: "container",
    title: "容器端口",
    placeholder: "eg: 25565 or {xraymcsm_port1}"
  },
  {
    align: "center",
    dataIndex: "protocol",
    title: "协议",
    placeholder: "tcp/udp"
  },
  {
    align: "center",
    key: "operation",
    dataIndex: "operation",
    title: "操作"
  }
]);

const emptyPortMapping: DockerPortMappingWithAutoAssign = {
  protocol: "tcp",
  container: "",
  host: "",
  autoAssignContainerPort: false,
  autoAssignHostPort: false
};

const hasXRayMCSMPort = (str: string) => String(str).match(/\{(?:xraymcsm|xraymc|mcsm)_port(\d+)\}/i);

const cleanupPort = (portValue: string, currentIndex: number) => {
  const portMatch = hasXRayMCSMPort(portValue);
  if (portMatch) {
    const port = parseInt(portMatch[1]);
    const isPortStillUsed = dataSource.value.some(
      (rec, idx) =>
        idx !== currentIndex &&
        ((rec.autoAssignHostPort && hasXRayMCSMPort(rec.host)?.[1] === portMatch[1]) ||
          (rec.autoAssignContainerPort && hasXRayMCSMPort(rec.container)?.[1] === portMatch[1]))
    );
    if (!isPortStillUsed) {
      usedPorts.value = usedPorts.value.filter((p) => p !== port);
    }
  }
};

type OperationType = "add" | "del";
const operation = (type: OperationType, index = 0) => {
  if (type === "add") {
    dataSource.value.push(_.cloneDeep(emptyPortMapping));
  } else {
    // Remove port from usedPorts
    const removedRecord = dataSource.value[index];

    // check and clean host port
    if (removedRecord.autoAssignHostPort) {
      cleanupPort(removedRecord.host, index);
    }

    // check and clean container port
    if (removedRecord.autoAssignContainerPort) {
      cleanupPort(removedRecord.container, index);
    }

    dataSource.value.splice(index, 1);
  }
};

const getNextNumber = (numArr: number[]): number => {
  if (numArr.length === 0) return 1;

  for (let i = 1; i <= numArr.length + 1; i++) {
    if (!numArr.includes(i)) return i;
  }

  return numArr.length + 1;
};

type PortField = "host" | "container";
const handleAutoAssignChange = (record: DockerPortMappingWithAutoAssign, field: PortField) => {
  const otherField = field === "host" ? "container" : "host";
  const autoAssignField = field === "host" ? "autoAssignHostPort" : "autoAssignContainerPort";
  const otherAutoAssignField = field === "host" ? "autoAssignContainerPort" : "autoAssignHostPort";

  if (record[autoAssignField]) {
    const port = hasXRayMCSMPort(record[field]);
    if (port) {
      const portNum = parseInt(port[1]);
      // check if other field is using the same port
      const otherPort = hasXRayMCSMPort(record[otherField]);
      if (!otherPort || parseInt(otherPort[1]) !== portNum || !record[otherAutoAssignField]) {
        // if other field is not using the same port, or other field is not auto assign, then release the port
        usedPorts.value = usedPorts.value.filter((p) => p !== portNum);
      }
    }
    record[autoAssignField] = false;
    record[field] = "";
  } else {
    let portToUse: number;

    const otherPort = hasXRayMCSMPort(record[otherField]);
    if (otherPort && record[otherAutoAssignField]) {
      // Use port from other field
      portToUse = parseInt(otherPort[1]);
    } else {
      portToUse = getNextNumber(usedPorts.value);
      usedPorts.value.push(portToUse);
    }

    record[field] = `{xraymcsm_port${portToUse}}`;
    record[autoAssignField] = true;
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

  const result: DockerPortMapping[] = dataSource.value.map((item) => ({
    protocol: item.protocol,
    container: item.container,
    host: item.host
  }));

  if (props.emitResult) props.emitResult(result);
  await cancel();
};

onMounted(() => {
  dataSource.value =
    props.data instanceof Array
      ? props.data.map((item) => ({
          ...item,
          autoAssignHostPort: hasXRayMCSMPort(item.host) !== null,
          autoAssignContainerPort: hasXRayMCSMPort(item.container) !== null
        }))
      : [];

  // Initialize used ports
  dataSource.value.forEach((record: DockerPortMappingWithAutoAssign) => {
    (["host", "container"] as const).forEach((key) => {
      const match = hasXRayMCSMPort(record[key]);
      if (match) {
        const portNum = parseInt(match[1]);
        if (!usedPorts.value.includes(portNum)) {
          usedPorts.value.push(portNum);
        }
      }
    });
  });
});
</script>

<template>
  <a-modal
    v-model:open="open"
    centered
    width="1300px"
    :mask-closable="false"
    :title="'容器端口映射配置'"
    :ok-text="'确定'"
    :cancel-text="'取消'"
    @ok="submit"
    @cancel="cancel"
  >
    <div class="dialog-overflow-container">
      <div style="font-size: 14px" class="text-gray-400 mb-4">
        默认情况下，XRayMCSM 为每个实例按序分配 5 个端口。可填写 {xraymcsm_port1} 到 {xraymcsm_port5} 来引用对应端口。
      </div>
      <div class="flex justify-end mb-20">
        <a-button @click="operation('add')">
          {{ "新增配置" }}
        </a-button>
      </div>
      <a-form ref="formInstance" :model="dataSource" name="validate_other">
        <a-table
          :data-source="dataSource"
          :columns="columns"
          :pagination="false"
          :scroll="{ x: 542 }"
          size="small"
        >
          <template #bodyCell="{ column, record, index }: AntTableCell">
            <template v-if="column.dataIndex === 'host'">
              <div class="flex-center flex-row">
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
                    :disabled="record['autoAssignHostPort']"
                  />
                </a-form-item>
                <a-checkbox
                  class="ml-12"
                  style="width: 114px"
                  :checked="record['autoAssignHostPort']"
                  @change="() => handleAutoAssignChange(record, 'host')"
                >
                  {{ "自动分配" }}
                </a-checkbox>
              </div>
            </template>
            <template v-if="column.dataIndex === 'container'">
              <div class="flex-center flex-row">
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
                  <a-input-number
                    v-model:value="record[String(column.dataIndex)]"
                    class="w-full"
                    min="1"
                    max="65535"
                    size="large"
                    :placeholder="(column as any).placeholder"
                    :disabled="record['autoAssignContainerPort']"
                  />
                </a-form-item>
                <a-checkbox
                  class="ml-12"
                  style="width: 114px"
                  :checked="record['autoAssignContainerPort']"
                  @change="() => handleAutoAssignChange(record, 'container')"
                >
                  {{ "自动分配" }}
                </a-checkbox>
              </div>
            </template>
            <template v-else-if="column.dataIndex === 'protocol'">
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
                <a-select
                  v-model:value="record[String(column.dataIndex)]"
                  :placeholder="(column as any).placeholder"
                  :options="[
                    {
                      label: 'TCP',
                      value: 'tcp'
                    },
                    {
                      label: 'UDP',
                      value: 'udp'
                    }
                  ]"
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
