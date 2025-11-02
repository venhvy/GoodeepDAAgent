<template>
  <a-card 
    class="indicator-panel-card" 
    :bordered="false"
    :body-style="{ padding: 0 }"
  >
    <template #title>
      <div class="panel-title">
        <fund-outlined class="title-icon" />
        <span>指标速览</span>
        <a-tag color="blue" style="margin-left: 8px" v-if="totalCount > 0">
          {{ totalCount }}个指标
        </a-tag>
      </div>
    </template>

    <template #extra>
      <a-button 
        type="text" 
        size="small"
        @click="refreshData"
        :loading="refreshLoading"
      >
        <reload-outlined />
      </a-button>
    </template>

    <div class="search-section">
      <a-input-search
        v-model:value="searchKeyword"
        placeholder="搜索指标名称或编码..."
        @search="handleSearch"
        @input="handleSearch"
        :prefix-icon="h(SearchOutlined)"
        allow-clear
      />
    </div>
    
    <div class="panel-content">
      <a-collapse 
        v-model:activeKey="activeKeys" 
        :bordered="false"
        expand-icon-position="end"
      >
        <a-collapse-panel
          v-for="category in categories"
          :key="category.key"
          @click="handlePanelClick(category.key)"
        >
          <template #header>
            <div class="category-header">
              <component :is="category.icon" class="category-icon" />
              <span class="category-name">{{ category.name }}</span>
              <a-badge 
                :count="getCategoryCount(category.key)" 
                :number-style="{ backgroundColor: '#52c41a' }"
                style="margin-left: auto; margin-right: 16px;"
              />
            </div>
          </template>

          <div class="indicator-list">
            <a-list
              :data-source="getIndicatorsByCategory(category.key)"
              :loading="isLoading(category.key)"
              size="small"
            >
              <template #renderItem="{ item: indicator }">
                <a-list-item 
                  class="indicator-item"
                  @click="selectIndicator(indicator)"
                >
                  <a-list-item-meta>
                    <template #title>
                      <div class="indicator-name" v-html="highlightKeyword(indicator.indicator_name_cn)"></div>
                    </template>
                    <template #description>
                      <a-space size="small">
                        <a-tag size="small" color="geekblue">{{ indicator.indicator_code }}</a-tag>
                        <a-tag size="small" color="green">{{ indicator.unit }}</a-tag>
                        <a-tag size="small" color="orange">{{ indicator.update_frequency }}</a-tag>
                      </a-space>
                    </template>
                  </a-list-item-meta>
                </a-list-item>
              </template>
            </a-list>
            
            <div v-if="canLoadMore(category.key)" class="load-more-section">
              <a-button
                type="dashed"
                size="small"
                @click="loadMore(category.key)"
                :loading="isLoading(category.key)"
                block
              >
                <template #icon>
                  <down-outlined />
                </template>
                加载更多
              </a-button>
            </div>
          </div>
        </a-collapse-panel>
      </a-collapse>
    </div>
  </a-card>
</template>

<script setup>
import { ref, reactive, computed, h } from 'vue'
import { debounce } from 'lodash-es'
import {
  FundOutlined,
  ReloadOutlined,
  SearchOutlined,
  DownOutlined,
  BankOutlined,
  DollarOutlined,
  UserOutlined,
  LineChartOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
  PropertySafetyOutlined,
  CreditCardOutlined,
  GlobalOutlined,
  AccountBookOutlined
} from '@ant-design/icons-vue'
import request from '../utils/request.js'

const emit = defineEmits(['select-indicator'])

const searchKeyword = ref('')
const activeKeys = ref([])
const loadingCategories = ref(new Set())
const refreshLoading = ref(false)
const totalCount = ref(0)

const categories = [
  { key: 'Deposit', name: '存款类', icon: BankOutlined },
  { key: 'Loan', name: '贷款类', icon: DollarOutlined },
  { key: 'Customer', name: '客户类', icon: UserOutlined },
  { key: 'Revenue', name: '收益类', icon: LineChartOutlined },
  { key: 'Risk', name: '风险类', icon: SafetyCertificateOutlined },
  { key: 'Transaction', name: '交易类', icon: SwapOutlined },
  { key: 'Asset', name: '资产类', icon: PropertySafetyOutlined },
  { key: 'Liability', name: '负债类', icon: AccountBookOutlined },
  { key: 'Card', name: '银行卡类', icon: CreditCardOutlined },
  { key: 'Channel', name: '渠道类', icon: GlobalOutlined }
]

const indicatorData = reactive({})
const pagination = reactive({})

const getIndicatorsByCategory = (category) => {
  if (searchKeyword.value) {
    return indicatorData.search || []
  }
  return indicatorData[category] || []
}

const isLoading = (category) => {
  return loadingCategories.value.has(category)
}

const canLoadMore = (category) => {
  if (searchKeyword.value) return false
  const page = pagination[category]
  return page && page.current < page.total
}

const handlePanelClick = async (categoryKey) => {
  if (!indicatorData[categoryKey]) {
    await loadIndicators(categoryKey, 1)
  }
}

const getTotalCount = () => {
  return Object.values(indicatorData).reduce((total, category) => {
    return total + (Array.isArray(category) ? category.length : 0)
  }, 0)
}

// 在loadIndicators函数中更新totalCount
const loadIndicators = async (category, page = 1) => {
  loadingCategories.value.add(category)
  
  try {
    const params = {
      category,
      page,
      page_size: 5
    }
    
    console.log('Loading indicators:', params)
    const response = await request.get('/api/indicators', { params })
    console.log('Indicators response:', response.data)
    
    if (response.data) {
      // API返回格式：{total, items, page, page_size}
      const data = Array.isArray(response.data.items) ? response.data.items : 
                  Array.isArray(response.data.data) ? response.data.data : 
                  Array.isArray(response.data) ? response.data : []
      
      console.log('Processed data:', data)
      
      if (page === 1) {
        indicatorData[category] = data
      } else {
        const existing = Array.isArray(indicatorData[category]) ? indicatorData[category] : []
        indicatorData[category] = [...existing, ...data]
      }
      
      pagination[category] = {
        current: page,
        total: Math.ceil((response.data.total || data.length || 10) / 5)
      }
      
      console.log('Updated indicatorData:', indicatorData[category])
      
      // 更新totalCount
      totalCount.value = getTotalCount()
    }
  } catch (error) {
    console.error('Load indicators failed:', error)
  } finally {
    loadingCategories.value.delete(category)
  }
}

const loadMore = async (category) => {
  const page = pagination[category]
  if (page && page.current < page.total) {
    await loadIndicators(category, page.current + 1)
  }
}

const performSearch = async () => {
  if (!searchKeyword.value.trim()) {
    delete indicatorData.search
    return
  }

  loadingCategories.value.add('search')

  try {
    const response = await request.get('/api/indicators', {
      params: { keyword: searchKeyword.value.trim() }
    })

    if (response.data) {
      // API返回格式：{total, items, page, page_size}
      const data = Array.isArray(response.data.items) ? response.data.items :
                  Array.isArray(response.data.data) ? response.data.data :
                  Array.isArray(response.data) ? response.data : []
      indicatorData.search = data
    }
  } catch (error) {
    console.error('Search failed:', error)
  } finally {
    loadingCategories.value.delete('search')
  }
}

// 使用防抖优化搜索
const handleSearch = debounce(performSearch, 300)

const highlightKeyword = (text) => {
  if (!searchKeyword.value || !text) return text
  
  const keyword = searchKeyword.value.trim()
  if (!keyword) return text
  
  const regex = new RegExp(`(${keyword})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}

const getCategoryCount = (category) => {
  const data = indicatorData[category] || []
  return data.length
}

const refreshData = async () => {
  refreshLoading.value = true
  try {
    // 重新加载所有已展开的分类数据
    for (const key of activeKeys.value) {
      await loadIndicators(key, 1)
    }
  } finally {
    refreshLoading.value = false
  }
}

const selectIndicator = (indicator) => {
  emit('select-indicator', indicator.indicator_name_cn)
}
</script>

<style scoped>
.indicator-panel-card {
  height: 100%;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.panel-title {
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

.search-section {
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.panel-content {
  height: calc(100vh - 280px);
  overflow-y: auto;
}

.category-header {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  font-weight: 500;
}

.category-icon {
  color: #1890ff;
  font-size: 16px;
}

.category-name {
  flex: 1;
}

.indicator-list {
  background: #fafafa;
}

.indicator-item {
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border-radius: 6px;
  margin: 4px 8px;
  background: white;
  overflow: hidden;
  position: relative;
}

.indicator-item:hover {
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.2);
  transform: translateY(-2px);
}

.indicator-item:active {
  transform: translateY(0);
}

/* 添加点击波纹效果 */
.indicator-item::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  border-radius: 50%;
  background: rgba(24, 144, 255, 0.1);
  transform: translate(-50%, -50%);
  transition: width 0.6s, height 0.6s;
}

.indicator-item:active::after {
  width: 300px;
  height: 300px;
}

.indicator-name {
  font-size: 14px;
  font-weight: 500;
  color: #262626;
}

.load-more-section {
  padding: 8px;
}

/* 自定义折叠面板样式 */
:deep(.ant-collapse) {
  background: transparent;
}

:deep(.ant-collapse-item) {
  border: none;
  margin-bottom: 8px;
}

:deep(.ant-collapse-header) {
  padding: 12px 16px !important;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #e8e8e8;
}

:deep(.ant-collapse-content) {
  border: none;
  background: transparent;
}

:deep(.ant-collapse-content-box) {
  padding: 8px 0;
}

/* 列表样式 */
:deep(.ant-list-item) {
  padding: 12px 16px;
  border: 1px solid #f0f0f0;
}

:deep(.ant-list-item-meta-title) {
  margin-bottom: 4px;
}

:deep(.ant-list-item-meta-description) {
  margin-top: 4px;
}

/* 标签样式 */
:deep(.ant-tag) {
  margin: 0 2px;
  border-radius: 4px;
}

/* 搜索高亮 */
:deep(mark) {
  background-color: #fff566;
  padding: 0 2px;
  border-radius: 2px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .panel-content {
    height: calc(100vh - 320px);
  }
  
  .search-section {
    padding: 12px;
  }
  
  .indicator-item {
    margin: 2px 4px;
  }
  
  :deep(.ant-collapse-header) {
    padding: 8px 12px !important;
  }
}
</style>