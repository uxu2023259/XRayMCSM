<script lang="ts" setup>

defineProps<{
  title: string;
  error: Error;
}>();
</script>

<template>
  <CardPanel>
    <template #title>{{ title }}</template>
    <template #body>
      <div class="flex justify-center align-center h-100">
        <div class="">
          <div>
            <a-typography-paragraph>
              {{ "此卡片运行错误，请刷新网页重试" }}
            </a-typography-paragraph>

            <a-typography-paragraph>
              <div>
                {{ "错误信息：" }}
              </div>
              <pre>{{ error.message ? error.message : error }}</pre>
            </a-typography-paragraph>
          </div>
        </div>
      </div>
    </template>
  </CardPanel>
</template>
