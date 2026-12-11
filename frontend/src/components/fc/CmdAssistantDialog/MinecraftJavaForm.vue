<script lang="ts" setup>
import { ref } from "vue";

interface FormDataType {
  javaPath: string;
  jarName: string;
  maxMemory: string;
  minMemory: string;
  suffix: string;
  additional: string;
}

const props = defineProps<{
  data: FormDataType;
}>();

const formRef = ref();

const form = ref<FormDataType>(props.data);

const validate = async () => {
  return await formRef.value.validate();
};

defineExpose({ validate });
</script>

<template>
  <a-form ref="formRef" layout="vertical" :model="form">
    <a-form-item name="jarName" :label="'服务端软件文件名'" required>
      <a-input v-model:value="form.jarName" :placeholder="'一般为 .jar 文件，列如 server.jar 等'" />
    </a-form-item>
    <a-row :gutter="[10, 10]">
      <a-col :span="12">
        <a-form-item name="maxMemory" :label="'最大内存'">
          <a-input v-model:value="form.maxMemory" :placeholder="'选填，-Xmx 参数，如：1024M'" />
        </a-form-item>
      </a-col>
      <a-col :span="12">
        <a-form-item name="minMemory" :label="'初始内存'">
          <a-input v-model:value="form.minMemory" :placeholder="'选填，-Xms 参数，如：1024M'" />
        </a-form-item>
      </a-col>

      <a-col :span="24">
        <a-form-item name="javaPath" :label="'Java 路径'">
          <a-input v-model:value="form.javaPath" :placeholder="'选填，请输入 Java 绝对路径，不填默认取环境变量'" />
        </a-form-item>
      </a-col>

      <a-col :span="24">
        <a-form-item name="additional" :label="'附加参数'">
          <a-input v-model:value="form.additional" :placeholder="'选填，在 -jar 之前的参数'" />
        </a-form-item>
      </a-col>

      <a-col :span="24">
        <a-form-item name="suffix" :label="'后缀参数'">
          <a-input v-model:value="form.suffix" :placeholder="'选填，Java 程序之后的附加参数，如 -nogui 等，多个参数用空格分隔'" />
        </a-form-item>
      </a-col>
    </a-row>
  </a-form>
</template>
