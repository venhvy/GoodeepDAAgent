<template>
  <div class="loading-skeleton" :class="{ active: animated }">
    <!-- 列表骨架屏 -->
    <div v-if="type === 'list'" class="skeleton-list">
      <div 
        v-for="i in rows" 
        :key="i" 
        class="skeleton-list-item"
      >
        <div class="skeleton-avatar" v-if="avatar"></div>
        <div class="skeleton-content">
          <div class="skeleton-title"></div>
          <div class="skeleton-paragraph">
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- 卡片骨架屏 -->
    <div v-else-if="type === 'card'" class="skeleton-card">
      <div class="skeleton-image" v-if="image"></div>
      <div class="skeleton-card-content">
        <div class="skeleton-title"></div>
        <div class="skeleton-paragraph">
          <div class="skeleton-line"></div>
          <div class="skeleton-line"></div>
          <div class="skeleton-line short"></div>
        </div>
      </div>
    </div>

    <!-- 表格骨架屏 -->
    <div v-else-if="type === 'table'" class="skeleton-table">
      <div class="skeleton-table-header">
        <div 
          v-for="i in columns" 
          :key="i" 
          class="skeleton-table-cell"
        ></div>
      </div>
      <div 
        v-for="i in rows" 
        :key="i" 
        class="skeleton-table-row"
      >
        <div 
          v-for="j in columns" 
          :key="j" 
          class="skeleton-table-cell"
        ></div>
      </div>
    </div>

    <!-- 自定义骨架屏 -->
    <div v-else class="skeleton-custom">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
import { defineProps } from 'vue'

const props = defineProps({
  // 骨架屏类型：list, card, table, custom
  type: {
    type: String,
    default: 'list'
  },
  // 行数
  rows: {
    type: Number,
    default: 3
  },
  // 列数（仅表格类型）
  columns: {
    type: Number,
    default: 4
  },
  // 是否显示头像（仅列表类型）
  avatar: {
    type: Boolean,
    default: true
  },
  // 是否显示图片（仅卡片类型）
  image: {
    type: Boolean,
    default: true
  },
  // 是否启用动画
  animated: {
    type: Boolean,
    default: true
  }
})
</script>

<style scoped>
.loading-skeleton {
  width: 100%;
}

/* 骨架屏基础样式 */
.skeleton-title,
.skeleton-line,
.skeleton-avatar,
.skeleton-image,
.skeleton-table-cell {
  background: linear-gradient(
    90deg,
    var(--color-bg-lighter, #f5f5f5) 25%,
    var(--color-bg-light, #fafafa) 37%,
    var(--color-bg-lighter, #f5f5f5) 63%
  );
  background-size: 400% 100%;
  border-radius: var(--radius-sm, 4px);
}

/* 动画效果 */
.loading-skeleton.active .skeleton-title,
.loading-skeleton.active .skeleton-line,
.loading-skeleton.active .skeleton-avatar,
.loading-skeleton.active .skeleton-image,
.loading-skeleton.active .skeleton-table-cell {
  animation: skeleton-loading 1.4s ease infinite;
}

@keyframes skeleton-loading {
  0% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0 50%;
  }
}

/* 列表骨架屏 */
.skeleton-list-item {
  display: flex;
  gap: var(--spacing-base, 16px);
  padding: var(--spacing-base, 16px);
  margin-bottom: var(--spacing-sm, 8px);
  background: var(--color-bg-base, #ffffff);
  border-radius: var(--radius-md, 8px);
}

.skeleton-avatar {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-circle, 50%);
  flex-shrink: 0;
}

.skeleton-content {
  flex: 1;
}

.skeleton-title {
  height: 20px;
  width: 40%;
  margin-bottom: var(--spacing-sm, 8px);
}

.skeleton-paragraph {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm, 8px);
}

.skeleton-line {
  height: 16px;
  width: 100%;
}

.skeleton-line.short {
  width: 60%;
}

/* 卡片骨架屏 */
.skeleton-card {
  background: var(--color-bg-base, #ffffff);
  border-radius: var(--radius-md, 8px);
  overflow: hidden;
}

.skeleton-image {
  height: 200px;
  width: 100%;
  border-radius: 0;
}

.skeleton-card-content {
  padding: var(--spacing-base, 16px);
}

/* 表格骨架屏 */
.skeleton-table {
  background: var(--color-bg-base, #ffffff);
  border-radius: var(--radius-md, 8px);
  overflow: hidden;
}

.skeleton-table-header {
  display: flex;
  gap: var(--spacing-sm, 8px);
  padding: var(--spacing-base, 16px);
  background: var(--color-bg-light, #fafafa);
  border-bottom: 1px solid var(--color-border-lighter, #f0f0f0);
}

.skeleton-table-row {
  display: flex;
  gap: var(--spacing-sm, 8px);
  padding: var(--spacing-base, 16px);
  border-bottom: 1px solid var(--color-border-lighter, #f0f0f0);
}

.skeleton-table-row:last-child {
  border-bottom: none;
}

.skeleton-table-cell {
  flex: 1;
  height: 20px;
}

/* 响应式 */
@media (max-width: 768px) {
  .skeleton-list-item {
    padding: var(--spacing-sm, 8px);
  }
  
  .skeleton-avatar {
    width: 32px;
    height: 32px;
  }
  
  .skeleton-title {
    height: 16px;
  }
  
  .skeleton-line {
    height: 14px;
  }
}
</style>

