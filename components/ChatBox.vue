<template>
  <a-card
    class="chat-card"
    :bordered="false"
    :body-style="{ padding: 0 }"
  >
    <template #title>
      <div class="chat-title">
        <robot-outlined class="title-icon" />
        <span>AI智能助手</span>
        <a-tag color="green" v-if="messages.length > 0">
          {{ messages.length }}条对话
        </a-tag>
      </div>
    </template>

    <template #extra>
      <a-space size="small">
        <a-tooltip title="清空对话">
          <a-button 
            type="text" 
            size="small"
            @click="clearMessages"
          >
            <clear-outlined />
          </a-button>
        </a-tooltip>
        <a-tooltip title="导出对话">
          <a-button 
            type="text" 
            size="small"
            @click="exportChat"
          >
            <export-outlined />
          </a-button>
        </a-tooltip>
      </a-space>
    </template>

    <div class="chat-container">
      <div class="chat-content" ref="chatContentRef">
        <div class="welcome-message" v-if="messages.length === 0">
          <div class="welcome-avatar">
            <robot-outlined />
          </div>
          <div class="welcome-text">
            <p>您好，我是格物·问数智能查询助手。</p>
            <p>支持自然语言转SQL，轻松查询银行业务指标，智能生成语句、可视化展示、多维度分析，助您高效洞察数据。请开始提问！</p>
          </div>
        </div>

        <div
          v-for="(message, index) in messages"
          :key="index"
          class="message-wrapper"
          :class="message.type"
        >
          <div class="message-avatar">
            <a-avatar
              :size="32"
              :style="{ backgroundColor: message.type === 'user' ? '#1890ff' : '#52c41a' }"
            >
              <template #icon>
                <user-outlined v-if="message.type === 'user'" />
                <robot-outlined v-else />
              </template>
            </a-avatar>
          </div>

          <div class="message-content">
            <div class="message-bubble" :class="message.type">
              <div class="message-text" v-html="formatMessage(message.content)"></div>
              <div class="message-actions" v-if="message.type === 'system'">
                <a-space size="small">
                  <a-button
                    type="link"
                    size="small"
                    @click="copyMessage(message.content)"
                  >
                    <copy-outlined />
                    复制
                  </a-button>
                  <a-button
                    type="link"
                    size="small"
                  >
                    <like-outlined />
                    点赞
                  </a-button>
                </a-space>
              </div>
            </div>
            <div class="message-time">{{ message.time }}</div>
          </div>
        </div>

        <div v-if="isLoading" class="message-wrapper system">
          <div class="message-avatar">
            <a-avatar :size="32" style="backgroundColor: #52c41a">
              <template #icon>
                <robot-outlined />
              </template>
            </a-avatar>
          </div>
          <div class="message-content">
            <div class="message-bubble system">
              <div class="typing-indicator">
                <a-spin size="small" />
                <span>AI正在分析您的问题...</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="chat-input-section">
        <div class="quick-queries-above-input" v-if="quickQueries.length > 0 && messages.length === 0">
          <div class="quick-queries-title">
            <thunderbolt-outlined />
            <span>快捷查询</span>
          </div>
          <div class="quick-queries-list">
            <a-tag
              v-for="query in quickQueries.slice(0, 3)"
              :key="query.id"
              color="blue"
              class="quick-query-tag"
              @click="selectQuickQuery(query.query)"
            >
              {{ query.query }}
            </a-tag>
          </div>
        </div>
        
        <div class="input-area">
          <div class="selected-indicator" v-if="selectedIndicator">
            <a-tag color="green" closable @close="clearSelectedIndicator">
              <template #icon>
                <check-circle-outlined />
              </template>
              已选择：{{ selectedIndicator }}
            </a-tag>
          </div>
          
          <div class="input-wrapper">
            <a-textarea
              v-model:value="inputText"
              :placeholder="getPlaceholder()"
              :auto-size="{ minRows: 1, maxRows: 4 }"
              @keydown="handleKeydown"
              @input="handleInput"
              class="chat-textarea"
              :disabled="isLoading"
            />
            <div class="input-actions">
              <a-tooltip title="Ctrl+Enter 快速发送">
                <a-button
                  type="primary"
                  :loading="isLoading"
                  @click="sendMessage"
                  :disabled="!inputText.trim()"
                  class="send-button"
                >
                  <send-outlined />
                </a-button>
              </a-tooltip>
            </div>
          </div>
        </div>
      </div>
    </div>
  </a-card>
</template>

<script setup>
import { ref, reactive, watch, nextTick, onMounted, h } from 'vue'
import { message } from 'ant-design-vue'
import { 
  RobotOutlined,
  UserOutlined,
  ClearOutlined,
  ExportOutlined,
  CopyOutlined,
  LikeOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  SendOutlined
} from '@ant-design/icons-vue'

const props = defineProps({
  selectedIndicator: String
})

const emit = defineEmits(['send-query'])

const chatContentRef = ref(null)
const inputText = ref('')
const isLoading = ref(false)
const messages = reactive([])
const quickQueries = ref([])

const allQueries = [
  { id: 1, query: "查询最近一周的新增存款余额" },
  { id: 2, query: "个人贷款余额在2024年10月的平均值是多少" },
  { id: 3, query: "不良贷款率最高的是哪一天" },
  { id: 4, query: "对比活期存款余额和定期存款余额在最近30天的趋势" },
  { id: 5, query: "新增客户数同比去年增长了多少" },
  { id: 6, query: "查询所有风险类指标的最新数据" },
  { id: 7, query: "资本充足率低于10%的日期有哪些" },
  { id: 8, query: "统计手机银行交易笔数在最近一个月的总和" },
  { id: 9, query: "查询信用卡发卡量的增长趋势" },
  { id: 10, query: "最近3个月日均营业收入是多少" }
]

const getRandomQueries = () => {
  const shuffled = [...allQueries].sort(() => 0.5 - Math.random())
  return shuffled.slice(0, 3)
}

const formatMessage = (content) => {
  if (typeof content !== 'string') return content

  // 先处理代码块(避免内部内容被其他规则处理)
  let formatted = content
    .replace(/```sql\n([\s\S]*?)\n```/g, '<pre class="sql-code">$1</pre>')
    .replace(/```([\s\S]*?)```/g, '<pre class="code-block">$1</pre>')

  // 处理表格 (Markdown格式)
  formatted = formatted.replace(/(\|[^\n]+\|\n)+/g, (match) => {
    const lines = match.trim().split('\n')
    if (lines.length < 2) return match

    const headers = lines[0].split('|').filter(cell => cell.trim())
    const separator = lines[1]
    const rows = lines.slice(2).map(line =>
      line.split('|').filter(cell => cell.trim())
    )

    let table = '<table class="result-table">'
    table += '<thead><tr>'
    headers.forEach(header => {
      table += `<th>${header.trim()}</th>`
    })
    table += '</tr></thead><tbody>'

    rows.forEach(row => {
      table += '<tr>'
      row.forEach(cell => {
        table += `<td>${cell.trim()}</td>`
      })
      table += '</tr>'
    })

    table += '</tbody></table>'
    return table
  })

  // 处理其他Markdown格式
  formatted = formatted
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')  // 加粗
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')  // 行内代码
    .replace(/\n/g, '<br>')  // 换行

  return formatted
}

const scrollToBottom = async () => {
  await nextTick()
  if (chatContentRef.value) {
    chatContentRef.value.scrollTop = chatContentRef.value.scrollHeight
  }
}

const addMessage = (content, type = 'system') => {
  const message = {
    content,
    type,
    time: new Date().toLocaleTimeString('zh-CN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }
  messages.push(message)
  scrollToBottom()
}

const selectQuickQuery = (query) => {
  inputText.value = query
}

const sendMessage = async () => {
  if (!inputText.value.trim() || isLoading.value) return
  
  let finalQuery = inputText.value.trim()
  
  if (props.selectedIndicator) {
    finalQuery = `${finalQuery} (${props.selectedIndicator})`
  }
  
  addMessage(inputText.value, 'user')
  
  const currentInput = inputText.value
  inputText.value = ''
  isLoading.value = true
  
  emit('send-query', finalQuery)
}

const handleKeydown = (event) => {
  if (event.ctrlKey && event.key === 'Enter') {
    event.preventDefault()
    sendMessage()
  }
}

watch(() => props.selectedIndicator, (newIndicator) => {
  if (newIndicator && inputText.value) {
    const hasIndicator = inputText.value.includes(newIndicator)
    if (!hasIndicator) {
      inputText.value = `${inputText.value} ${newIndicator}`.trim()
    }
  }
})

const getPlaceholder = () => {
  if (props.selectedIndicator) {
    return `已选择指标：${props.selectedIndicator}，请输入您的问题...`
  }
  return '请输入您的查询问题，支持自然语言...'
}

const clearSelectedIndicator = () => {
  // 触发父组件清除选中的指标
  emit('select-indicator', '')
}

const clearMessages = () => {
  messages.splice(0)
  message.success('对话已清空')
}

const exportChat = () => {
  const chatContent = messages.map(msg => `[${msg.time}] ${msg.type === 'user' ? '用户' : 'AI'}: ${msg.content}`).join('\n\n')
  const blob = new Blob([chatContent], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `格物问数对话记录_${new Date().toLocaleDateString()}.txt`
  link.click()
  URL.revokeObjectURL(url)
  message.success('对话记录已导出')
}

const copyMessage = async (content) => {
  try {
    await navigator.clipboard.writeText(content)
    message.success('内容已复制到剪贴板')
  } catch (error) {
    message.error('复制失败，请手动复制')
  }
}

const handleInput = () => {
  // 可以在这里添加输入提示逻辑
}

onMounted(() => {
  quickQueries.value = getRandomQueries()
})

defineExpose({
  addMessage,
  setLoading: (loading) => {
    isLoading.value = loading
  },
  setInputText: (text) => {
    inputText.value = text
  }
})
</script>

<style scoped>
.chat-card {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  height: calc(100vh - 64px);
  display: flex;
  flex-direction: column;
}

.chat-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
}

.title-icon {
  color: #1890ff;
  font-size: 18px;
}

.chat-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  position: relative;
  overflow: hidden;
  height: 100%;
}

.chat-content {
  padding: 12px;
  padding-bottom: 180px;
  overflow-y: auto;
  overflow-x: hidden;
  background: #ffffff;
  flex: 1;
  min-height: 0;
  max-height: calc(100vh - 64px - 60px);
  height: 100%;
}

/* 欢迎消息样式 */
.welcome-message {
  display: flex;
  gap: 10px;
  padding: 12px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  margin-bottom: 8px;
}

.welcome-avatar {
  font-size: 32px;
  color: #1890ff;
  flex-shrink: 0;
}

.welcome-text h4 {
  margin: 0 0 6px 0;
  color: #262626;
  font-size: 15px;
}

.welcome-text p {
  margin: 2px 0;
  color: #595959;
  line-height: 1.4;
  font-size: 12px;
}

.welcome-text ul {
  margin: 6px 0;
  padding-left: 18px;
  color: #595959;
}

.welcome-text li {
  margin: 1px 0;
  font-size: 12px;
  line-height: 1.4;
}

/* 消息样式 */
.message-wrapper {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  animation: fadeInUp 0.3s ease-out;
}

.message-wrapper.user {
  flex-direction: row-reverse;
}

.message-avatar {
  flex-shrink: 0;
}

.message-content {
  flex: 1;
  max-width: 80%;
}

.message-wrapper.user .message-content {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.message-bubble {
  padding: 12px 16px;
  border-radius: 12px;
  position: relative;
  word-break: break-word;
}

.message-bubble.user {
  background: linear-gradient(135deg, #1890ff, #40a9ff);
  color: white;
  border-radius: 12px 4px 12px 12px;
}

.message-bubble.system {
  background: white;
  border: 1px solid #f0f0f0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border-radius: 4px 12px 12px 12px;
}

.message-text {
  line-height: 1.6;
  font-size: 14px;
}

.message-actions {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
}

.message-time {
  font-size: 12px;
  color: #8c8c8c;
  margin-top: 4px;
}

.typing-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #666;
  font-style: italic;
}

/* 输入区域样式 */
.chat-input-section {
  position: fixed;
  bottom: 10px;
  left: 351px;
  right: 451px;
  z-index: 1000;
  background: white;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.08);
  transition: left 0.3s cubic-bezier(0.4, 0, 0.2, 1),
              right 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 输入框上方的快捷查询 */
.quick-queries-above-input {
  padding: 2px 12px;
  background: #ffffff;
}

.quick-queries-above-input .quick-queries-title {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 2px;
  font-size: 10px;
  color: #1890ff;
  font-weight: 500;
}

.quick-queries-above-input .quick-queries-list {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

/* 快速查询样式 */
.quick-queries {
  padding: 6px 12px;
  border-bottom: 1px solid #f5f5f5;
}

.quick-queries-title {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
  font-size: 11px;
  color: #8c8c8c;
  font-weight: 500;
}

.quick-queries-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-query-tag {
  cursor: pointer;
  transition: all 0.2s;
  border-radius: 10px;
  font-size: 12px;
  padding: 4px 12px;
  line-height: 1.5;
}

.quick-query-tag:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(24, 144, 255, 0.2);
}

.input-area {
  padding: 2px 12px 6px 12px;
  background-color: #ffffff;
}

.selected-indicator {
  margin-bottom: 2px;
}

.input-wrapper {
  display: flex;
  gap: 6px;
  align-items: flex-end;
  background-color: #ffffff;
  border-radius: 6px;
  padding: 0;
}

.chat-textarea {
  flex: 1;
  border-radius: 6px;
  border: 1px solid #d9d9d9 !important;
  background-color: #ffffff !important;
  color: #262626 !important;
  font-size: 14px !important;
  padding: 8px 12px !important;
  transition: border-color 0.2s;
  min-height: 40px !important;
}

.chat-textarea:focus {
  border-color: #1890ff !important;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.1) !important;
  outline: none !important;
}

.input-actions {
  flex-shrink: 0;
}

.send-button {
  height: 40px;
  width: 40px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 代码块样式 */
:deep(.sql-code) {
  background: #f6f8fa;
  border: 1px solid #e1e4e8;
  border-radius: 8px;
  padding: 16px;
  margin: 12px 0;
  font-family: 'JetBrains Mono', 'Monaco', 'Menlo', monospace;
  font-size: 13px;
  line-height: 1.5;
  overflow-x: auto;
  color: #24292e;
  position: relative;
}

:deep(.code-block) {
  background: #f6f8fa;
  border: 1px solid #e1e4e8;
  border-radius: 8px;
  padding: 16px;
  margin: 12px 0;
  font-family: 'JetBrains Mono', 'Monaco', 'Menlo', monospace;
  font-size: 13px;
  line-height: 1.5;
  overflow-x: auto;
}

:deep(.inline-code) {
  background: #f1f3f4;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'JetBrains Mono', 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  color: #c41d7f;
}

/* 表格样式 */
:deep(.result-table) {
  width: 100%;
  border-collapse: collapse;
  margin: 12px 0;
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

:deep(.result-table thead) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

:deep(.result-table th) {
  padding: 12px 16px;
  text-align: left;
  font-weight: 600;
  font-size: 14px;
  border-bottom: 2px solid #e8e8e8;
}

:deep(.result-table td) {
  padding: 10px 16px;
  border-bottom: 1px solid #f0f0f0;
  font-size: 13px;
  color: #333;
}

:deep(.result-table tbody tr:hover) {
  background: #f5f7fa;
  transition: background 0.2s ease;
}

:deep(.result-table tbody tr:last-child td) {
  border-bottom: none;
}

/* 加粗文本样式 */
:deep(strong) {
  font-weight: 600;
  color: #1890ff;
}

/* 动画效果 */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 加载状态过渡动画 */
.loading-container {
  transition: all 0.3s ease;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .chat-content {
    padding: 12px;
    min-height: 300px;
  }
  
  .welcome-message {
    flex-direction: column;
    text-align: center;
    padding: 16px;
  }
  
  .welcome-avatar {
    align-self: center;
  }
  
  .message-wrapper {
    margin-bottom: 16px;
  }
  
  .message-content {
    max-width: 90%;
  }
  
  .input-area {
    padding: 12px;
  }
  
  .input-wrapper {
    flex-direction: column;
    gap: 8px;
  }
  
  .send-button {
    width: 100%;
    height: 36px;
  }
}

/* 滚动条样式 */
.chat-content::-webkit-scrollbar {
  width: 8px;
}

.chat-content::-webkit-scrollbar-track {
  background: #f5f5f5;
  border-radius: 4px;
}

.chat-content::-webkit-scrollbar-thumb {
  background: #d9d9d9;
  border-radius: 4px;
}

.chat-content::-webkit-scrollbar-thumb:hover {
  background: #bfbfbf;
}


</style>