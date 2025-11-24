<template>
  <div class="app-container">
    <a-layout class="main-layout">
      <a-layout-header class="app-header">
        <div class="header-content">
          <div class="logo">
            <img src="/logo.png" alt="格物·问数 Logo" class="logo-image" />
            <h1>格物·问数</h1>
          </div>
          <div class="header-actions">
            <a-space>
              <a-badge :count="queryHistory.length" :number-style="{ backgroundColor: '#52c41a' }">
                <a-button type="text" @click="historyDrawerVisible = true">
                  <history-outlined />
                  查询历史
                </a-button>
              </a-badge>
              <a-button type="text">
                <setting-outlined />
                设置
              </a-button>
            </a-space>
          </div>
        </div>
      </a-layout-header>

      <a-layout class="content-layout">
        <a-layout-sider
          v-model:collapsed="leftSiderCollapsed"
          :width="350"
          :collapsed-width="0"
          :trigger="null"
          collapsible
          class="left-sider"
          :class="{ 'sider-collapsed': leftSiderCollapsed }"
        >
          <IndicatorPanel
            @select-indicator="handleSelectIndicator"
          />
        </a-layout-sider>

        <!-- 左侧折叠按钮 -->
        <div class="sider-trigger left-trigger" @click="leftSiderCollapsed = !leftSiderCollapsed">
          <menu-unfold-outlined v-if="leftSiderCollapsed" />
          <menu-fold-outlined v-else />
        </div>

        <a-layout-content class="main-content">
          <ChatBox
            :selected-indicator="selectedIndicator"
            @send-query="handleSendQuery"
            @select-indicator="handleSelectIndicator"
            ref="chatBoxRef"
          />
        </a-layout-content>

        <a-layout-sider
          v-model:collapsed="rightSiderCollapsed"
          :width="450"
          :collapsed-width="0"
          :trigger="null"
          collapsible
          class="right-sider"
          :class="{ 'sider-collapsed': rightSiderCollapsed }"
        >
          <ResultTable
            :result="queryResult"
            :loading="isLoading"
          />
        </a-layout-sider>

        <!-- 右侧折叠按钮 -->
        <div class="sider-trigger right-trigger"
             :class="{ 'trigger-collapsed': rightSiderCollapsed }"
             @click="rightSiderCollapsed = !rightSiderCollapsed">
          <menu-unfold-outlined v-if="rightSiderCollapsed" />
          <menu-fold-outlined v-else />
        </div>
      </a-layout>
    </a-layout>

    <!-- 查询历史抽屉 -->
    <history-drawer
      v-model:open="historyDrawerVisible"
      :history="queryHistory"
      @reuse-query="handleReuseQuery"
      @clear-history="handleClearHistory"
      @delete-item="handleDeleteHistoryItem"
    />
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { message } from 'ant-design-vue'
import {
  HistoryOutlined,
  SettingOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined
} from '@ant-design/icons-vue'
import ChatBox from './components/ChatBox.vue'
import IndicatorPanel from './components/IndicatorPanel.vue'
import ResultTable from './components/ResultTable.vue'
import HistoryDrawer from './components/common/HistoryDrawer.vue'
import request from './utils/request.js'

const selectedIndicator = ref('')
const queryResult = ref('')
const isLoading = ref(false)
const queryCount = ref(0)
const chatBoxRef = ref(null)
const leftSiderCollapsed = ref(false)
const rightSiderCollapsed = ref(false)
const historyDrawerVisible = ref(false)
const queryHistory = reactive([])

// 添加查询到历史记录
const addToHistory = (query, indicator, sql, success, error = null) => {
  queryHistory.unshift({
    id: Date.now(),
    query,
    indicator,
    sql,
    success,
    error,
    timestamp: new Date()
  })

  // 限制历史记录数量
  if (queryHistory.length > 100) {
    queryHistory.pop()
  }

  // 保存到localStorage
  try {
    localStorage.setItem('gewu_wenshu_query_history', JSON.stringify(queryHistory.slice(0, 50)))
  } catch (e) {
    console.error('Failed to save history:', e)
  }
}

// 从localStorage加载历史记录
const loadHistory = () => {
  try {
    const saved = localStorage.getItem('gewu_wenshu_query_history')
    if (saved) {
      const parsed = JSON.parse(saved)
      queryHistory.push(...parsed)
    }
  } catch (e) {
    console.error('Failed to load history:', e)
  }
}

// 初始化时加载历史记录
loadHistory()

const handleSelectIndicator = (indicator) => {
  selectedIndicator.value = indicator
  if (indicator) {
    message.success(`已选择指标：${indicator}`)
  } else {
    selectedIndicator.value = ''
  }
}

// 添加重试机制
const retryRequest = async (query, retries = 3) => {
  for (let i = 0; i < retries; i++) {
    try {
      console.log(`Sending query (attempt ${i + 1}):`, query)
      
      const response = await request.post('/api/nl2sql', {
        query: query.trim(),
        indicator: selectedIndicator.value
      })
      
      return response
    } catch (error) {
      console.error(`Attempt ${i + 1} failed:`, error)
      
      // 如果是最后一次尝试，抛出错误
      if (i === retries - 1) {
        throw error
      }
      
      // 等待一段时间后重试
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)))
    }
  }
}

const handleSendQuery = async (query) => {
  if (!query.trim()) {
    message.warning('请输入查询内容')
    return
  }

  isLoading.value = true
  queryResult.value = ''
  queryCount.value++

  let sql = ''
  let success = false
  let errorMsg = null

  try {
    console.log('Sending query:', query)

    const response = await retryRequest(query)

    console.log('Query response:', response.data)

    if (response.data && response.data.success) {
      let result = ''

      // 保存SQL语句
      if (response.data.sql) {
        sql = response.data.sql
      }

      // 构建结果显示
      const parts = []

      // 显示匹配的指标
      if (response.data.selected_indicators && response.data.selected_indicators.length > 0) {
        const indicators = response.data.selected_indicators
          .map(ind => `${ind.indicator_name_cn} (${ind.indicator_code})`)
          .join('、')
        parts.push(`📊 **匹配指标**: ${indicators}`)
      }

      // 显示SQL语句
      if (response.data.sql) {
        parts.push(`\n💻 **SQL查询语句**:\n\`\`\`sql\n${response.data.sql}\n\`\`\``)
      }

      // 显示查询结果
      if (response.data.results && response.data.results.length > 0) {
        parts.push(`\n📈 **查询结果** (共${response.data.row_count}条):\n${formatTableData(response.data.results)}`)
      } else {
        parts.push('\n暂无查询结果')
      }

      result = parts.join('\n')
      queryResult.value = result
      success = true

      if (chatBoxRef.value) {
        chatBoxRef.value.addMessage(result, 'system')
        chatBoxRef.value.setLoading(false)
      }

      message.success('查询完成')
    } else if (response.data && response.data.error) {
      throw new Error(response.data.error)
    } else {
      throw new Error('未收到有效响应')
    }
  } catch (error) {
    console.error('Query failed:', error)

    errorMsg = error.response?.data?.detail ||
               error.response?.data?.message ||
               error.message ||
               '查询失败，请重试'

    // 如果是500错误，显示更友好的消息
    if (error.response?.status === 500) {
      errorMsg = '服务器内部错误，请稍后重试或联系管理员'
    }

    queryResult.value = `查询出错：${errorMsg}`

    if (chatBoxRef.value) {
      chatBoxRef.value.addMessage(`抱歉，查询过程中出现错误：${errorMsg}`, 'system')
      chatBoxRef.value.setLoading(false)
    }

    message.error(`查询失败：${errorMsg}`)
  } finally {
    isLoading.value = false

    // 添加到历史记录
    addToHistory(query, selectedIndicator.value, sql, success, errorMsg)
  }
}

// 重新使用历史查询
const handleReuseQuery = (historyItem) => {
  if (chatBoxRef.value) {
    chatBoxRef.value.setInputText(historyItem.query)
  }
  if (historyItem.indicator) {
    selectedIndicator.value = historyItem.indicator
  }
}

// 清空历史记录
const handleClearHistory = () => {
  queryHistory.splice(0)
  localStorage.removeItem('t5qwen_query_history')
}

// 删除单条历史记录
const handleDeleteHistoryItem = (id) => {
  const index = queryHistory.findIndex(item => item.id === id)
  if (index > -1) {
    queryHistory.splice(index, 1)
    localStorage.setItem('gewu_wenshu_query_history', JSON.stringify(queryHistory.slice(0, 50)))
  }
}

const formatTableData = (data) => {
  if (!Array.isArray(data) || data.length === 0) {
    return '暂无数据'
  }

  const headers = Object.keys(data[0])
  const headerRow = headers.join(' | ')
  const separatorRow = headers.map(() => '---').join(' | ')
  const dataRows = data.map(row => 
    headers.map(header => row[header] || '').join(' | ')
  )

  return [headerRow, separatorRow, ...dataRows].join('\n')
}
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  background: #ffffff;
}

.main-layout {
  min-height: 100vh;
}

.app-header {
  background: #fff;
  padding: 0 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border-bottom: 1px solid #f0f0f0;
  position: relative;
  z-index: 1000;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 100%;
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-image {
  height: 40px;
  width: auto;
  object-fit: contain;
  border-radius: 8px;
}

.logo h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #262626;
}

.header-actions {
  display: flex;
  align-items: center;
}

.content-layout {
  position: relative;
}

.left-sider {
  background: var(--color-bg-base, #fff);
  border-right: 1px solid var(--color-border-lighter, #f0f0f0);
  overflow: hidden;
  border-radius: 0 8px 0 0;
  transition: all 0.3s var(--ease-in-out, cubic-bezier(0.4, 0, 0.2, 1));
  height: calc(100vh - 64px);
}

.left-sider.sider-collapsed {
  width: 0 !important;
  min-width: 0 !important;
  max-width: 0 !important;
}

.main-content {
  background: #fff;
  padding: 0;
  margin: 0 1px;
  overflow: visible;
  height: auto;
}

.right-sider {
  background: var(--color-bg-base, #fff);
  border-left: 1px solid var(--color-border-lighter, #f0f0f0);
  overflow: hidden;
  border-radius: 8px 0 0 0;
  transition: all 0.3s var(--ease-in-out, cubic-bezier(0.4, 0, 0.2, 1));
  height: calc(100vh - 64px);
}

.right-sider.sider-collapsed {
  width: 0 !important;
  min-width: 0 !important;
  max-width: 0 !important;
}

/* 折叠按钮 */
.sider-trigger {
  position: fixed;
  top: 50%;
  transform: translateY(-50%);
  width: 24px;
  height: 48px;
  background: var(--color-primary, #1890ff);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: var(--radius-sm, 4px);
  z-index: 100;
  transition: all 0.3s var(--ease-in-out, cubic-bezier(0.4, 0, 0.2, 1));
  box-shadow: var(--shadow-md, 0 4px 12px rgba(0, 0, 0, 0.12));
}

.sider-trigger:hover {
  background: var(--color-primary-hover, #40a9ff);
  width: 28px;
  box-shadow: var(--shadow-lg, 0 8px 16px rgba(0, 0, 0, 0.15));
}

.sider-trigger:active {
  background: var(--color-primary-active, #096dd9);
}

.left-trigger {
  left: 350px;
  transition: left 0.3s var(--ease-in-out, cubic-bezier(0.4, 0, 0.2, 1));
}

.left-sider.sider-collapsed ~ .left-trigger {
  left: 0;
}

.right-trigger {
  right: calc(450px + 12px);
  transition: right 0.3s var(--ease-in-out, cubic-bezier(0.4, 0, 0.2, 1));
}

.right-trigger.trigger-collapsed {
  right: 12px;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .right-sider {
    width: 400px !important;
  }
}

@media (max-width: 768px) {
  .app-header {
    padding: 0 16px;
  }
  
  .logo h1 {
    font-size: 16px;
  }
  
  .left-sider {
    width: 280px !important;
  }
  
  .right-sider {
    width: 320px !important;
  }
}

/* 添加过渡动画 */
.left-sider,
.main-content,
.right-sider {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 折叠状态样式 */

/* 自定义滚动条 */
.left-sider::-webkit-scrollbar,
.right-sider::-webkit-scrollbar {
  width: 6px;
}

.left-sider::-webkit-scrollbar-track,
.right-sider::-webkit-scrollbar-track {
  background: #f5f5f5;
}

.left-sider::-webkit-scrollbar-thumb,
.right-sider::-webkit-scrollbar-thumb {
  background: #d9d9d9;
  border-radius: 3px;
}

.left-sider::-webkit-scrollbar-thumb:hover,
.right-sider::-webkit-scrollbar-thumb:hover {
  background: #bfbfbf;
}
</style>