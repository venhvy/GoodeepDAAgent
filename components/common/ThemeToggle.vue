<template>
  <a-tooltip :title="tooltipText">
    <a-button
      type="text"
      @click="handleToggle"
      class="theme-toggle-button"
    >
      <component :is="themeIcon" />
    </a-button>
  </a-tooltip>
</template>

<script setup>
import { computed } from 'vue'
import { BulbOutlined, BulbFilled } from '@ant-design/icons-vue'
import { currentTheme, toggleTheme, THEME_DARK } from '../../utils/theme.js'

const themeIcon = computed(() => {
  return currentTheme.value === THEME_DARK ? BulbFilled : BulbOutlined
})

const tooltipText = computed(() => {
  return currentTheme.value === THEME_DARK ? '切换到亮色主题' : '切换到暗色主题'
})

const handleToggle = () => {
  toggleTheme()
}
</script>

<style scoped>
.theme-toggle-button {
  font-size: 18px;
  transition: all 0.3s var(--ease-in-out, cubic-bezier(0.4, 0, 0.2, 1));
}

.theme-toggle-button:hover {
  color: var(--color-primary, #1890ff);
  transform: rotate(180deg);
}

.theme-toggle-button:active {
  transform: rotate(180deg) scale(0.9);
}
</style>

