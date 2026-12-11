<script setup lang="ts">
import { useVModel } from "@vueuse/core";
import { Form } from "ant-design-vue";
import _ from "lodash";
import { watch, type PropType } from "vue";

type RemoteMappingItem = IPanelOverviewRemoteMappingResponse;

type ListRenderItem = {
  item: RemoteMappingItem;
  index: number;
};

const formItemContext = Form.useInjectFormItemContext();

const DEFAULT_MAPPING = {
  from: {
    ip: "",
    port: 23333,
    prefix: ""
  },
  to: {
    ip: "",
    port: 24444,
    prefix: ""
  }
};

/**
 * Here we follow the convention of `ant-design-vue` and name the model prop as
 * `value`. It should be used like `v-model:value="..."`.
 *
 * To be compatible with lower Vue runtime versions, we use `useVModel` from
 * `vueuse` instead of `defineModel`, which is available in Vue 3.4+. Also,
 * runtime declaration forms of `defineProps` and `defineEmits` are used
 * instead of type declaration forms for better compatibility.
 */

const props = defineProps({
  value: {
    type: Array as PropType<RemoteMappingItem[]>,
    required: true
  }
});

const emit = defineEmits({
  "update:value": (value: RemoteMappingItem[]) => null
});

const remoteMappings = useVModel(props, "value", emit);

watch(remoteMappings, () => {
  formItemContext.onFieldChange();
});
</script>

<template>
  <template v-if="remoteMappings.length > 0">
    <a-list item-layout="horizontal" :data-source="remoteMappings">
      <template #header>
        <a-list-item>
          <a-row class="w-full" :gutter="8">
            <a-col class="center-container" :span="9">
              {{ "从此处访问面板时" }}
            </a-col>
            <a-col :span="2" />
            <a-col class="center-container" :span="9">
              {{ "从此处访问节点" }}
            </a-col>
            <a-col :span="4" />
          </a-row>
        </a-list-item>
      </template>
      <template #footer>
        <a-list-item>
          <div class="center-container w-full">
            <a-button @click="remoteMappings.push(_.cloneDeep(DEFAULT_MAPPING))">
              {{ "添加一条映射" }}
            </a-button>
          </div>
        </a-list-item>
      </template>
      <template #renderItem="{ item: mapping, index }: ListRenderItem">
        <a-list-item>
          <a-row class="w-full" :gutter="8">
            <a-col :span="9">
              <a-space direction="vertical">
                {{ "地址与端口" }}
                <a-row :gutter="8">
                  <a-col :span="15">
                    <a-textarea v-model:value="mapping.from.ip" auto-size />
                  </a-col>
                  <a-col :span="9">
                    <a-input-number
                      v-model:value="mapping.from.port"
                      class="w-full"
                      :min="1"
                      :max="65535"
                    />
                  </a-col>
                </a-row>
                {{ "路径前缀" }}
                <a-row :gutter="8">
                  <a-col :span="24">
                    <a-textarea v-model:value="mapping.from.prefix" auto-size />
                  </a-col>
                </a-row>
              </a-space>
            </a-col>
            <a-col class="center-container" :span="2"> -&gt; </a-col>
            <a-col :span="9">
              <a-space direction="vertical">
                {{ "地址与端口" }}
                <a-row :gutter="8">
                  <a-col :span="15">
                    <a-textarea v-model:value="mapping.to.ip" auto-size />
                  </a-col>
                  <a-col :span="9">
                    <a-input-number
                      v-model:value="mapping.to.port"
                      class="w-full"
                      :min="1"
                      :max="65535"
                    />
                  </a-col>
                </a-row>
                {{ "路径前缀" }}
                <a-row :gutter="8">
                  <a-col :span="24">
                    <a-textarea v-model:value="mapping.to.prefix" auto-size />
                  </a-col>
                </a-row>
              </a-space>
            </a-col>
            <a-col class="center-container" :span="4">
              <a-button danger @click="remoteMappings.splice(index, 1)">
                {{ "删除" }}
              </a-button>
            </a-col>
          </a-row>
        </a-list-item>
      </template>
    </a-list>
  </template>
  <template v-else>
    <a-space>
      {{ "未设置任何映射。" }}
      <a-button @click="remoteMappings.push(_.cloneDeep(DEFAULT_MAPPING))">
        {{ "添加一条映射" }}
      </a-button>
    </a-space>
  </template>
</template>

<style lang="css" scoped>
.center-container {
  display: flex;
  align-items: center;
  justify-content: center;
}

.w-full {
  width: 100%;
}
</style>
