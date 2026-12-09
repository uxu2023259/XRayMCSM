<template>
  <div class="inner-card-wrapper">
    <div class="inner-card-container">
      <a-typography-text strong>
        <slot name="title"></slot>
      </a-typography-text>
      <div class="mt-10">
        <a-typography-text>
          <slot name="body"></slot>
        </a-typography-text>

      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.inner-card-wrapper {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--card-border-color);
  background: var(--background-color-white);
  padding: 14px;
  cursor: pointer;
  border-radius: var(--card-radius-small);
  box-shadow: none;
  transition: border-color var(--duration-base) ease, background-color var(--duration-base) ease;
}

.inner-card-wrapper:hover {
  border-color: var(--card-border-hover-color);
  background: var(--inner-card-hover-bg);
  box-shadow: none;
}
</style>
