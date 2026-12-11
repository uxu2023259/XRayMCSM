<script setup lang="ts">
import { reactive, onMounted } from "vue";
import { notification } from "ant-design-vue";
import { imageList } from "@/services/apis/envImage";
import { reportErrorMsg } from "@/tools/validator";

const props = defineProps<{
  dockerFile: string;
  name: string;
  version: string;
  daemonId: string;
}>();

const emit = defineEmits(["close"]);

const options = reactive({
  dockerFile: "",
  name: "",
  version: ""
});

const { execute } = imageList();
const submit = async () => {
  try {
    if (!options.dockerFile || !options.name || !options.version)
      return reportErrorMsg("请填写表单完整");
    await execute({
      params: {
        daemonId: props.daemonId
      },
      data: {
        dockerFile: options.dockerFile,
        name: options.name,
        tag: options.version
      },
      method: "POST"
    });
    notification["info"]({
      message: "创建镜像任务已经开始",
      description: "请耐心等待"
    });
    emit("close");
  } catch (err: any) {
    console.error(err.message);
    return reportErrorMsg(err.message);
  }
};

onMounted(() => {
  options.dockerFile = props.dockerFile;
  options.name = props.name;
  options.version = props.version;
});
</script>

<template>
  <a-typography>
    <a-typography-paragraph>
      <a-typography-title :level="5">{{ "关于 DockerFile 文件" }}</a-typography-title>
      <a-typography-text>
        {{ "官方参考文档：https://docs.docker.com/engine/reference/builder/" }}
      </a-typography-text>
    </a-typography-paragraph>
    <a-typography-paragraph>
      <a-typography-title :level="5">{{ "注意事项" }}</a-typography-title>
      <a-typography-text>
        {{ "必须创建 /workspace 目录，此目录将自动挂载到实例的文件根目录" }}
      </a-typography-text>
    </a-typography-paragraph>
  </a-typography>

  <a-form-item>
    <a-textarea v-model:value="options.dockerFile" :rows="8" />
  </a-form-item>

  <a-form-item>
    <a-typography-text>
      {{ "创建后的镜像名与版本标识" }}
    </a-typography-text>
    <a-input-group compact>
      <a-input v-model:value="options.name" style="width: 65%" />
      <a-input v-model:value="options.version" style="width: 35%" />
    </a-input-group>
  </a-form-item>

  <a-popconfirm :title="'此构建过程可能需要几分钟时间，请确保网络畅通，是否继续？'" @confirm="submit">
    <a-button type="primary">{{ "创建镜像" }}</a-button>
  </a-popconfirm>
</template>
