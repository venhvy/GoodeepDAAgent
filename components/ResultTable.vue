<template>
  <a-card 
    class="result-card" 
    :bordered="false"
    :body-style="{ padding: 0 }"
  >
    <template #title>
      <div class="result-title">
        <bar-chart-outlined class="title-icon" />
        <span>查询结果</span>
        <a-tag color="blue" v-if="tableData.length > 0">
          {{ tableData.length }}条记录
        </a-tag>
        <a-tag color="green" v-if="sqlCode">
          SQL已生成
        </a-tag>
      </div>
    </template>

    <template #extra>
      <a-space size="small" v-if="tableData.length > 0 || sqlCode">
        <a-tooltip title="复制SQL语句">
          <a-button
            v-if="sqlCode"
            type="primary"
            size="small"
            @click="copySql"
            :loading="copyLoading"
          >
            <copy-outlined />
            复制SQL
          </a-button>
        </a-tooltip>
        <a-dropdown>
          <a-button size="small">
          <download-outlined />
            导出
            <down-outlined />
          </a-button>
          <template #overlay>
            <a-menu @click="handleExport">
              <a-menu-item key="csv">
                <file-excel-outlined />
                导出CSV
              </a-menu-item>
              <a-menu-item key="json">
                <file-outlined />
                导出JSON
              </a-menu-item>
              <a-menu-item key="sql">
                <code-outlined />
                导出SQL
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>
        <a-tooltip title="刷新数据">
          <a-button 
            type="text" 
            size="small"
            @click="refreshData"
          >
            <reload-outlined />
          </a-button>
        </a-tooltip>
      </a-space>
    </template>

    <div class="result-content">
      <div v-if="loading" class="loading-container">
        <a-spin size="large" />
        <div class="loading-text">
          <p>正在执行查询...</p>
          <p class="loading-tip">AI正在为您生成SQL并执行查询</p>
        </div>
      </div>
      
      <div v-else-if="!result" class="empty-state">
        <a-empty 
          image="https://gw.alipayobjects.com/zos/antfincdn/ZHrcdLPrvN/empty.svg"
          :image-style="{ height: '120px' }"
          description="暂无查询结果"
        >
          <template #description>
            <span class="empty-description">
              请在中间对话框中发送查询请求
            </span>
          </template>
          <a-button type="primary" @click="showExamples">
            查看示例查询
          </a-button>
        </a-empty>
      </div>
      
      <div v-else>
        <a-tabs v-model:activeKey="activeTab" type="card" class="result-tabs">
          <a-tab-pane key="table" tab="数据表格" v-if="tableData.length > 0">
            <div class="table-container">
              <div class="table-summary" v-if="tableData.length > 0">
                <a-row :gutter="16">
                  <a-col :span="8">
                    <a-statistic title="总记录数" :value="tableData.length" />
                  </a-col>
                  <a-col :span="8">
                    <a-statistic title="列数" :value="tableColumns.length" />
                  </a-col>
                  <a-col :span="8">
                    <a-statistic title="查询时间" :value="`< 1`" suffix="秒" />
                  </a-col>
                </a-row>
              </div>
              
              <a-table
                :columns="enhancedColumns"
                :data-source="tableData"
                :pagination="tablePagination"
                :scroll="{ x: 'max-content', y: 400 }"
                size="small"
                :row-key="(record, index) => index"
                class="pro-table"
              >
                <template #headerCell="{ column }">
                  <div class="table-header-cell">
                    <span class="header-title">{{ column.title }}</span>
                    <a-tooltip :title="`列类型: ${column.dataType || '文本'}`">
                      <info-circle-outlined class="header-info" />
                    </a-tooltip>
                  </div>
                </template>
                
                <template #bodyCell="{ column, text, record }">
                  <div class="table-cell" v-if="column.dataIndex && text !== null && text !== undefined">
                    <span v-if="isNumeric(text)" class="numeric-cell">
                      {{ formatNumber(text) }}
                    </span>
                    <span v-else-if="isDate(text)" class="date-cell">
                      {{ formatDate(text) }}
                    </span>
                    <span v-else class="text-cell">{{ text }}</span>
                  </div>
                  <span v-else class="null-cell">-</span>
                </template>
              </a-table>
            </div>
          </a-tab-pane>
          
          <a-tab-pane key="sql" tab="SQL语句" v-if="sqlCode">
            <div class="sql-container">
              <div class="sql-header">
                <div class="sql-info">
                  <h4>生成的SQL查询语句</h4>
                  <a-tag color="green">{{ getSqlType() }}</a-tag>
                </div>
                <a-space>
                  <a-button size="small" @click="copySql">
                    <copy-outlined />
                    复制
                  </a-button>
                  <a-button size="small" @click="formatSql">
                    <code-outlined />
                    格式化
                  </a-button>
                </a-space>
              </div>
              <div class="sql-editor-container">
                <pre class="sql-code">{{ formattedSql || sqlCode }}</pre>
              </div>
            </div>
          </a-tab-pane>
          
          <a-tab-pane key="raw" tab="原始数据">
            <div class="raw-container">
              <a-textarea
                :value="result"
                :auto-size="{ minRows: 10, maxRows: 20 }"
                readonly
                class="raw-textarea"
              />
            </div>
          </a-tab-pane>
        </a-tabs>
      </div>
    </div>
  </a-card>
</template>

<script setup>
import { ref, reactive, watch, nextTick, onMounted, onUnmounted, shallowRef, computed, h } from 'vue'
import { message } from 'ant-design-vue'
import { 
  BarChartOutlined,
  CopyOutlined,
  DownloadOutlined,
  ReloadOutlined,
  DownOutlined,
  FileExcelOutlined,
  FileOutlined,
  CodeOutlined,
  InfoCircleOutlined
} from '@ant-design/icons-vue'
// Monaco Editor已移除以避免样式冲突
import dayjs from 'dayjs'

const props = defineProps({
  result: String,
  loading: Boolean
})

const tableData = shallowRef([])
const tableColumns = ref([])
const sqlCode = ref('')
const formattedSql = ref('')
const copyLoading = ref(false)
// Monaco Editor refs已移除
const activeTab = ref('table')

const tablePagination = reactive({
  current: 1,
  pageSize: 10,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (total, range) => `显示 ${range[0]}-${range[1]} 条，共 ${total} 条`
})

const parseTableData = (content) => {
  try {
    if (!content || typeof content !== 'string') return false
    
    const lines = content.trim().split('\n').filter(line => line.trim())
    if (lines.length < 2) return false
    
    const hasSelectKeyword = content.toUpperCase().includes('SELECT')
    const hasTableStructure = lines.some(line => line.includes('||') || line.includes('|'))
    
    if (!hasSelectKeyword && !hasTableStructure) return false
    
    let headerLine = ''
    let dataLines = []
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      if (line.includes('||') || (line.includes('|') && line.split('|').length > 2)) {
        if (!headerLine) {
          headerLine = line
        } else {
          dataLines.push(line)
        }
      }
    }
    
    if (!headerLine || dataLines.length === 0) return false
    
    const delimiter = headerLine.includes('||') ? '||' : '|'
    const headers = headerLine.split(delimiter).map(h => h.trim()).filter(h => h)
    
    if (headers.length === 0) return false
    
    const columns = headers.map((header, index) => ({
      title: header,
      dataIndex: `col_${index}`,
      key: `col_${index}`,
      ellipsis: true,
      sorter: (a, b) => {
        const aVal = a[`col_${index}`] || ''
        const bVal = b[`col_${index}`] || ''
        
        const aNum = parseFloat(aVal)
        const bNum = parseFloat(bVal)
        
        if (!isNaN(aNum) && !isNaN(bNum)) {
          return aNum - bNum
        }
        
        return aVal.toString().localeCompare(bVal.toString())
      },
      filterDropdown: true,
      onFilter: (value, record) => {
        const cellValue = record[`col_${index}`] || ''
        return cellValue.toString().toLowerCase().includes(value.toLowerCase())
      }
    }))
    
    const data = dataLines.map((line, rowIndex) => {
      const values = line.split(delimiter).map(v => v.trim())
      const row = { key: rowIndex }
      
      headers.forEach((_, colIndex) => {
        row[`col_${colIndex}`] = values[colIndex] || ''
      })
      
      return row
    })
    
    tableColumns.value = columns
    tableData.value = data
    
    return true
  } catch (error) {
    console.error('Parse table data error:', error)
    return false
  }
}

const extractSqlCode = (content) => {
  if (!content) return ''
  
  const sqlMatch = content.match(/```sql\n([\s\S]*?)\n```/) || 
                   content.match(/```\n(SELECT[\s\S]*?)\n```/) ||
                   content.match(/(SELECT[\s\S]*?)(?:\n\n|$)/i)
  
  return sqlMatch ? sqlMatch[1].trim() : ''
}

// Monaco Editor相关函数已移除

const copySql = async () => {
  if (!sqlCode.value) return
  
  copyLoading.value = true
  try {
    await navigator.clipboard.writeText(sqlCode.value)
    message.success('SQL已复制到剪贴板')
  } catch (error) {
    message.error('复制失败，请手动复制')
  } finally {
    copyLoading.value = false
  }
}

const copyResult = async () => {
  try {
    await navigator.clipboard.writeText(props.result || '')
    message.success('结果已复制到剪贴板')
  } catch (error) {
    message.error('复制失败，请手动复制')
  }
}

// 计算属性：增强的表格列
const enhancedColumns = computed(() => {
  return tableColumns.value.map(col => ({
    ...col,
    align: isNumericColumn(col) ? 'right' : 'left',
    dataType: getColumnDataType(col),
    sorter: (a, b) => {
      const aVal = a[col.dataIndex] || ''
      const bVal = b[col.dataIndex] || ''
      
      if (isNumericColumn(col)) {
        return parseFloat(aVal) - parseFloat(bVal)
      }
      return aVal.toString().localeCompare(bVal.toString())
    },
    filterDropdown: true,
    onFilter: (value, record) => {
      const cellValue = record[col.dataIndex] || ''
      return cellValue.toString().toLowerCase().includes(value.toLowerCase())
    }
  }))
})

// 工具方法
const isNumeric = (value) => {
  return !isNaN(parseFloat(value)) && isFinite(value)
}

const isDate = (value) => {
  return dayjs(value).isValid() && value.toString().match(/^\d{4}-\d{2}-\d{2}/)
}

const isNumericColumn = (column) => {
  const sampleData = tableData.value.slice(0, 5)
  return sampleData.every(row => isNumeric(row[column.dataIndex]))
}

const getColumnDataType = (column) => {
  const sampleData = tableData.value.slice(0, 5)
  if (sampleData.every(row => isNumeric(row[column.dataIndex]))) {
    return '数值'
  }
  if (sampleData.every(row => isDate(row[column.dataIndex]))) {
    return '日期'
  }
  return '文本'
}

const formatNumber = (value) => {
  const num = parseFloat(value)
  if (num >= 10000) {
    return (num / 10000).toFixed(2) + '万'
  }
  return num.toLocaleString()
}

const formatDate = (value) => {
  return dayjs(value).format('YYYY-MM-DD')
}

const getSqlType = () => {
  if (!sqlCode.value) return ''
  const upperSql = sqlCode.value.toUpperCase()
  if (upperSql.includes('SELECT')) return 'SELECT'
  if (upperSql.includes('INSERT')) return 'INSERT'
  if (upperSql.includes('UPDATE')) return 'UPDATE'
  if (upperSql.includes('DELETE')) return 'DELETE'
  return 'OTHER'
}

const formatSql = () => {
  // 简单的SQL格式化
  formattedSql.value = sqlCode.value
    .replace(/SELECT/gi, '\nSELECT')
    .replace(/FROM/gi, '\nFROM')
    .replace(/WHERE/gi, '\nWHERE')
    .replace(/ORDER BY/gi, '\nORDER BY')
    .replace(/GROUP BY/gi, '\nGROUP BY')
    .replace(/HAVING/gi, '\nHAVING')
    .trim()
}

const refreshData = () => {
  // 触发重新查询
  message.info('刷新数据功能开发中...')
}

const showExamples = () => {
  message.info('示例查询功能开发中...')
}

const handleExport = ({ key }) => {
  switch (key) {
    case 'csv':
      exportCsv()
      break
    case 'json':
      exportJson()
      break
    case 'sql':
      exportSql()
      break
  }
}

const exportCsv = () => {
  if (tableData.value.length === 0) return
  
  try {
    const headers = tableColumns.value.map(col => col.title)
    const csvContent = [
      headers.join(','),
      ...tableData.value.map(row => {
        return tableColumns.value.map(col => {
          const value = row[col.dataIndex] || ''
          return `"${value.toString().replace(/"/g, '""')}"`
        }).join(',')
      })
    ].join('\n')
    
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `查询结果_${new Date().toLocaleDateString()}.csv`
    link.click()
    
    URL.revokeObjectURL(link.href)
    message.success('CSV文件已下载')
  } catch (error) {
    message.error('导出失败')
  }
}

const exportJson = () => {
  if (tableData.value.length === 0) return
  
  try {
    const jsonContent = JSON.stringify(tableData.value, null, 2)
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `查询结果_${new Date().toLocaleDateString()}.json`
    link.click()
    
    URL.revokeObjectURL(link.href)
    message.success('JSON文件已下载')
  } catch (error) {
    message.error('导出失败')
  }
}

const exportSql = () => {
  if (!sqlCode.value) return
  
  try {
    const blob = new Blob([sqlCode.value], { type: 'text/plain;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `SQL查询_${new Date().toLocaleDateString()}.sql`
    link.click()
    
    URL.revokeObjectURL(link.href)
    message.success('SQL文件已下载')
  } catch (error) {
    message.error('导出失败')
  }
}

watch(() => props.result, async (newResult) => {
  if (!newResult) {
    tableData.value = []
    tableColumns.value = []
    sqlCode.value = ''
    return
  }
  
  sqlCode.value = extractSqlCode(newResult)
  parseTableData(newResult)
}, { immediate: true })

// Monaco Editor生命周期已移除
</script>

<style scoped>
.result-card {
  height: 100%;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.result-title {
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

.result-content {
  height: calc(100vh - 160px);
  overflow-y: auto;
  overflow-x: hidden;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  gap: 16px;
  transition: all 0.3s ease;
}

.loading-text p {
  margin: 4px 0;
  text-align: center;
}

.loading-tip {
  color: #8c8c8c;
  font-size: 14px;
}

.empty-state {
  padding: 40px;
  text-align: center;
}

.empty-description {
  color: #8c8c8c;
  font-size: 14px;
}

.result-tabs {
  height: 100%;
}

.result-tabs :deep(.ant-tabs-content-holder) {
  height: calc(100% - 46px);
  overflow: auto;
}

.result-tabs :deep(.ant-tabs-tabpane) {
  height: 100%;
  overflow: auto;
}

/* 表格容器 */
.table-container {
  height: 100%;
  padding: 16px;
  overflow: auto;
}

.table-summary {
  margin-bottom: 16px;
  padding: 16px;
  background: #fafafa;
  border-radius: 6px;
}

.table-summary :deep(.ant-statistic) {
  text-align: center;
}

.pro-table {
  background: white;
  border-radius: 6px;
}

.table-header-cell {
  display: flex;
  align-items: center;
  gap: 4px;
}

.header-title {
  font-weight: 600;
  color: #262626;
}

.header-info {
  color: #8c8c8c;
  font-size: 12px;
}

.table-cell {
  display: flex;
  align-items: center;
}

.numeric-cell {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 600;
  color: #1890ff;
}

.date-cell {
  color: #52c41a;
  font-family: monospace;
}

.text-cell {
  color: #262626;
}

.null-cell {
  color: #bfbfbf;
  font-style: italic;
}

/* SQL容器 */
.sql-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.sql-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.sql-info h4 {
  margin: 0;
  color: #262626;
  font-size: 16px;
}

.sql-editor-container {
  flex: 1;
  overflow: auto;
  padding: 16px;
}

.sql-code {
  background: #f6f8fa;
  border: 1px solid #e1e4e8;
  border-radius: 8px;
  padding: 20px;
  margin: 0;
  font-family: 'JetBrains Mono', 'Monaco', 'Menlo', monospace;
  font-size: 14px;
  line-height: 1.6;
  color: #24292e;
  white-space: pre-wrap;
  word-break: break-all;
  overflow-x: auto;
}

/* 原始数据容器 */
.raw-container {
  height: 100%;
  padding: 16px;
  overflow: hidden;
}

.raw-textarea {
  width: 100%;
  font-family: 'JetBrains Mono', 'Monaco', 'Menlo', monospace;
  font-size: 13px;
  line-height: 1.5;
}

/* 表格样式增强 */
:deep(.ant-table-thead > tr > th) {
  background: linear-gradient(135deg, #f5f7fa, #c3cfe2);
  border-bottom: 2px solid #1890ff;
  font-weight: 600;
  color: #262626;
}

:deep(.ant-table-tbody > tr:hover > td) {
  background: #e6f7ff;
}

:deep(.ant-table-tbody > tr:nth-child(even)) {
  background: #fafafa;
}

:deep(.ant-table-pagination) {
  margin: 16px;
  text-align: center;
}

/* 标签页样式 */
:deep(.ant-tabs-tab) {
  font-weight: 500;
}

:deep(.ant-tabs-tab-active) {
  font-weight: 600;
}

/* 统计数据样式 */
:deep(.ant-statistic-title) {
  color: #8c8c8c;
  font-size: 12px;
}

:deep(.ant-statistic-content) {
  color: #262626;
  font-weight: 600;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .result-content {
    height: calc(100vh - 200px);
  }
  
  .table-container,
  .sql-container,
  .raw-container {
    padding: 8px;
  }
  
  .table-summary {
    padding: 8px;
  }
  
  .sql-header {
    flex-direction: column;
    gap: 8px;
    align-items: flex-start;
  }
  
  .sql-code {
    font-size: 12px;
    padding: 12px;
  }
  
  .table-summary :deep(.ant-row) {
    justify-content: space-around;
  }
}

/* 滚动条样式 */
.result-content::-webkit-scrollbar,
.table-container::-webkit-scrollbar,
.sql-editor-container::-webkit-scrollbar,
.raw-container::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.result-content::-webkit-scrollbar-track,
.table-container::-webkit-scrollbar-track,
.sql-editor-container::-webkit-scrollbar-track,
.raw-container::-webkit-scrollbar-track {
  background: #f5f5f5;
  border-radius: 3px;
}

.result-content::-webkit-scrollbar-thumb,
.table-container::-webkit-scrollbar-thumb,
.sql-editor-container::-webkit-scrollbar-thumb,
.raw-container::-webkit-scrollbar-thumb {
  background: #d9d9d9;
  border-radius: 3px;
}

.result-content::-webkit-scrollbar-thumb:hover,
.table-container::-webkit-scrollbar-thumb:hover,
.sql-editor-container::-webkit-scrollbar-thumb:hover,
.raw-container::-webkit-scrollbar-thumb:hover {
  background: #bfbfbf;
}

/* 空状态优化 */
:deep(.ant-empty-img-simple-ellipse) {
  fill: #f5f5f5;
}

:deep(.ant-empty-img-simple-path) {
  fill: #fafafa;
}
</style>