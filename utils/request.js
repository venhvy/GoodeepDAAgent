import axios from 'axios'
import { message } from 'ant-design-vue'

const request = axios.create({
  baseURL: 'http://localhost:8001',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: false
})

// 添加请求拦截器来调试
request.interceptors.request.use(
  config => {
    console.log('🚀 Sending request:', {
      url: config.url,
      method: config.method,
      data: config.data,
      headers: config.headers
    })
    return config
  },
  error => {
    console.error('Request interceptor error:', error)
    return Promise.reject(error)
  }
)

request.interceptors.response.use(
  response => {
    console.log('✅ API Success:', response.status, response.config.url)
    return response
  },
  error => {
    console.error('❌ API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      message: error.message,
      code: error.code,
      status: error.response?.status,
      responseData: error.response?.data
    })
    
    // 只在真正的错误时才显示错误消息
    if (error.response?.status >= 400) {
      const errorMsg = error.response.data?.detail || error.response.data?.message || `HTTP ${error.response.status}`
      message.error(`服务器错误 (${error.response.status})：${errorMsg}`)
    } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      message.error('请求超时，请检查网络')
    } else if (error.code === 'ERR_NETWORK') {
      message.error('网络连接失败，请检查网络设置')
    } else {
      message.error(`网络错误：${error.message}`)
    }
    return Promise.reject(error)
  }
)

export default request