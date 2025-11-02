<template>
  <a-drawer
    v-model:open="visible"
    title="查询历史"
    placement="right"
    :width="480"
    :body-style="{ padding: 0 }"
    class="history-drawer"
  >
    <template #extra>
      <a-space>
        <a-button size="small" @click="handleClearAll" danger>
          <delete-outlined />
          清空全部
        </a-button>
      </a-space>
    </template>

    <div class="history-content">
      <!-- 搜索框 -->
      <div class="history-search">
        <a-input-search
          v-model:value="searchKeyword"
          placeholder="搜索历史记录..."
          allow-clear
        />
      </div>

      <!-- 统计信息 -->
      <div class="history-stats">
        <a-row :gutter="16">
          <a-col :span="8">
            <a-statistic 
              title="总查询数" 
              :value="filteredHistory.length" 
              :value-style="{ fontSize: '20px' }"
            />
          </a-col>
          <a-col :span="8">
            <a-statistic 
              title="今日查询" 
              :value="todayCount" 
              :value-style="{ fontSize: '20px', color: '#52c41a' }"
            />
          </a-col>
          <a-col :span="8">
            <a-statistic 
              title="成功率" 
              :value="successRate" 
              suffix="%" 
              :value-style="{ fontSize: '20px', color: '#1890ff' }"
            />
          </a-col>
        </a-row>
      </div>

      <!-- 历史记录列表 -->
      <div class="history-list">
        <a-empty
          v-if="filteredHistory.length === 0"
          description="暂无查询历史"
        />
        
        <a-timeline v-else>
          <a-timeline-item
            v-for="item in filteredHistory"
            :key="item.id"
            :color="item.success ? 'green' : 'red'"
          >
            <template #dot>
              <check-circle-outlined v-if="item.success" style="color: #52c41a" />
              <close-circle-outlined v-else style="color: #f5222d" />
            </template>
            
            <div class="history-item">
              <div class="history-item-header">
                <span class="history-time">{{ formatTime(item.timestamp) }}</span>
                <a-space size="small">
                  <a-button 
                    type="link" 
                    size="small"
                    @click="handleReuse(item)"
                  >
                    <redo-outlined />
                    重新查询
                  </a-button>
                  <a-button 
                    type="link" 
                    size="small"
                    danger
                    @click="handleDelete(item.id)"
                  >
                    <delete-outlined />
                  </a-button>
                </a-space>
              </div>
              
              <div class="history-item-content">
                <div class="history-query">
                  <strong>查询：</strong>
                  <span v-html="highlightKeyword(item.query)"></span>
                </div>
                
                <div v-if="item.indicator" class="history-indicator">
                  <a-tag color="blue" size="small">
                    {{ item.indicator }}
                  </a-tag>
                </div>
                
                <div v-if="item.sql" class="history-sql">
                  <a-typography-paragraph
                    :copyable="{ text: item.sql }"
                    :ellipsis="{ rows: 2, expandable: true }"
                    class="sql-preview"
                  >
                    {{ item.sql }}
                  </a-typography-paragraph>
                </div>
                
                <div v-if="item.error" class="history-error">
                  <a-alert
                    :message="item.error"
                    type="error"
                    show-icon
                    closable
                    size="small"
                  />
                </div>
              </div>
            </div>
          </a-timeline-item>
        </a-timeline>
      </div>
    </div>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { message, Modal } from 'ant-design-vue'
import dayjs from 'dayjs'
import {
  DeleteOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  RedoOutlined
} from '@ant-design/icons-vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false
  },
  history: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:open', 'reuse-query', 'clear-history', 'delete-item'])

const visible = ref(props.open)
const searchKeyword = ref('')

// 同步visible状态
watch(() => props.open, (val) => {
  visible.value = val
})

watch(visible, (val) => {
  emit('update:open', val)
})

// 过滤后的历史记录
const filteredHistory = computed(() => {
  if (!searchKeyword.value) {
    return props.history
  }
  
  const keyword = searchKeyword.value.toLowerCase()
  return props.history.filter(item => 
    item.query.toLowerCase().includes(keyword) ||
    (item.indicator && item.indicator.toLowerCase().includes(keyword)) ||
    (item.sql && item.sql.toLowerCase().includes(keyword))
  )
})

// 今日查询数
const todayCount = computed(() => {
  const today = dayjs().startOf('day')
  return props.history.filter(item => 
    dayjs(item.timestamp).isAfter(today)
  ).length
})

// 成功率
const successRate = computed(() => {
  if (props.history.length === 0) return 0
  const successCount = props.history.filter(item => item.success).length
  return Math.round((successCount / props.history.length) * 100)
})

// 格式化时间
const formatTime = (timestamp) => {
  const time = dayjs(timestamp)
  const now = dayjs()
  
  if (time.isSame(now, 'day')) {
    return '今天 ' + time.format('HH:mm:ss')
  } else if (time.isSame(now.subtract(1, 'day'), 'day')) {
    return '昨天 ' + time.format('HH:mm:ss')
  } else {
    return time.format('YYYY-MM-DD HH:mm:ss')
  }
}

// 高亮关键词
const highlightKeyword = (text) => {
  if (!searchKeyword.value || !text) return text
  
  const keyword = searchKeyword.value.trim()
  if (!keyword) return text
  
  const regex = new RegExp(`(${keyword})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}

// 重新使用查询
const handleReuse = (item) => {
  emit('reuse-query', item)
  visible.value = false
  message.success('已填充查询内容')
}

// 删除单条记录
const handleDelete = (id) => {
  Modal.confirm({
    title: '确认删除',
    content: '确定要删除这条历史记录吗？',
    okText: '删除',
    okType: 'danger',
    cancelText: '取消',
    onOk() {
      emit('delete-item', id)
      message.success('已删除')
    }
  })
}

// 清空全部
const handleClearAll = () => {
  Modal.confirm({
    title: '确认清空',
    content: '确定要清空所有历史记录吗？此操作不可恢复。',
    okText: '清空',
    okType: 'danger',
    cancelText: '取消',
    onOk() {
      emit('clear-history')
      message.success('已清空全部历史记录')
    }
  })
}
</script>

<style scoped>
.history-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.history-search {
  padding: var(--spacing-base, 16px);
  border-bottom: 1px solid var(--color-border-lighter, #f0f0f0);
}

.history-stats {
  padding: var(--spacing-base, 16px);
  background: var(--color-bg-light, #fafafa);
  border-bottom: 1px solid var(--color-border-lighter, #f0f0f0);
}

.history-list {
  flex: 1;
  padding: var(--spacing-base, 16px);
  overflow-y: auto;
}

.history-item {
  background: var(--color-bg-base, #ffffff);
  border: 1px solid var(--color-border-lighter, #f0f0f0);
  border-radius: var(--radius-md, 8px);
  padding: var(--spacing-md, 12px);
  margin-bottom: var(--spacing-sm, 8px);
}

.history-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-sm, 8px);
}

.history-time {
  font-size: var(--font-size-xs, 12px);
  color: var(--color-text-tertiary, #8c8c8c);
}

.history-item-content {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm, 8px);
}

.history-query {
  font-size: var(--font-size-base, 14px);
  color: var(--color-text-primary, #262626);
  line-height: var(--line-height-relaxed, 1.6);
}

.history-query strong {
  color: var(--color-text-secondary, #595959);
  margin-right: var(--spacing-xs, 4px);
}

.sql-preview {
  margin: 0;
  font-family: var(--font-family-code, monospace);
  font-size: var(--font-size-xs, 12px);
  background: var(--color-bg-lighter, #f5f5f5);
  padding: var(--spacing-sm, 8px);
  border-radius: var(--radius-sm, 4px);
}

.history-error {
  margin-top: var(--spacing-xs, 4px);
}

/* 搜索高亮 */
:deep(mark) {
  background-color: #fff566;
  padding: 0 2px;
  border-radius: 2px;
}

/* 滚动条样式 */
.history-list::-webkit-scrollbar {
  width: 6px;
}

.history-list::-webkit-scrollbar-track {
  background: var(--color-bg-lighter, #f5f5f5);
}

.history-list::-webkit-scrollbar-thumb {
  background: var(--color-border-base, #d9d9d9);
  border-radius: 3px;
}

.history-list::-webkit-scrollbar-thumb:hover {
  background: var(--color-text-disabled, #bfbfbf);
}
</style>

