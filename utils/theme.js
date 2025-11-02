/**
 * 主题管理工具
 * 支持亮色/暗色主题切换，并持久化到localStorage
 */

import { ref, watch } from 'vue'

// 主题类型
export const THEME_LIGHT = 'light'
export const THEME_DARK = 'dark'

// 本地存储键名
const THEME_STORAGE_KEY = 't5qwen_theme'

// 当前主题状态
export const currentTheme = ref(THEME_LIGHT)

/**
 * 初始化主题
 * 从localStorage读取用户偏好，如果没有则使用系统偏好
 */
export function initTheme() {
  // 尝试从localStorage读取
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY)
  
  if (savedTheme && [THEME_LIGHT, THEME_DARK].includes(savedTheme)) {
    currentTheme.value = savedTheme
  } else {
    // 检测系统主题偏好
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    currentTheme.value = prefersDark ? THEME_DARK : THEME_LIGHT
  }
  
  // 应用主题
  applyTheme(currentTheme.value)
  
  // 监听系统主题变化
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem(THEME_STORAGE_KEY)) {
      const newTheme = e.matches ? THEME_DARK : THEME_LIGHT
      setTheme(newTheme)
    }
  })
}

/**
 * 应用主题到DOM
 * @param {string} theme - 主题名称
 */
export function applyTheme(theme) {
  const root = document.documentElement
  
  if (theme === THEME_DARK) {
    root.setAttribute('data-theme', 'dark')
    root.classList.add('dark-theme')
    root.classList.remove('light-theme')
  } else {
    root.setAttribute('data-theme', 'light')
    root.classList.add('light-theme')
    root.classList.remove('dark-theme')
  }
}

/**
 * 设置主题
 * @param {string} theme - 主题名称
 */
export function setTheme(theme) {
  if (![THEME_LIGHT, THEME_DARK].includes(theme)) {
    console.warn(`Invalid theme: ${theme}`)
    return
  }
  
  currentTheme.value = theme
  applyTheme(theme)
  localStorage.setItem(THEME_STORAGE_KEY, theme)
}

/**
 * 切换主题
 */
export function toggleTheme() {
  const newTheme = currentTheme.value === THEME_LIGHT ? THEME_DARK : THEME_LIGHT
  setTheme(newTheme)
}

/**
 * 获取当前主题
 * @returns {string} 当前主题名称
 */
export function getTheme() {
  return currentTheme.value
}

/**
 * 判断是否为暗色主题
 * @returns {boolean}
 */
export function isDarkTheme() {
  return currentTheme.value === THEME_DARK
}

/**
 * 判断是否为亮色主题
 * @returns {boolean}
 */
export function isLightTheme() {
  return currentTheme.value === THEME_LIGHT
}

/**
 * 监听主题变化
 * @param {Function} callback - 回调函数
 * @returns {Function} 取消监听的函数
 */
export function watchTheme(callback) {
  return watch(currentTheme, (newTheme, oldTheme) => {
    callback(newTheme, oldTheme)
  })
}

// 主题配置对象
export const themeConfig = {
  [THEME_LIGHT]: {
    name: '亮色主题',
    icon: '☀️',
    description: '适合白天使用的明亮主题',
    colors: {
      primary: '#1890ff',
      success: '#52c41a',
      warning: '#faad14',
      error: '#f5222d',
      background: '#f0f2f5',
      surface: '#ffffff',
      text: '#262626',
      textSecondary: '#8c8c8c',
      border: '#d9d9d9'
    }
  },
  [THEME_DARK]: {
    name: '暗色主题',
    icon: '🌙',
    description: '适合夜间使用的深色主题',
    colors: {
      primary: '#1890ff',
      success: '#52c41a',
      warning: '#faad14',
      error: '#f5222d',
      background: '#141414',
      surface: '#1f1f1f',
      text: '#ffffff',
      textSecondary: '#a6a6a6',
      border: '#434343'
    }
  }
}

/**
 * 获取主题配置
 * @param {string} theme - 主题名称，默认为当前主题
 * @returns {object} 主题配置对象
 */
export function getThemeConfig(theme = currentTheme.value) {
  return themeConfig[theme] || themeConfig[THEME_LIGHT]
}

/**
 * 获取主题颜色
 * @param {string} colorKey - 颜色键名
 * @param {string} theme - 主题名称，默认为当前主题
 * @returns {string} 颜色值
 */
export function getThemeColor(colorKey, theme = currentTheme.value) {
  const config = getThemeConfig(theme)
  return config.colors[colorKey] || ''
}

// 导出默认对象
export default {
  currentTheme,
  initTheme,
  setTheme,
  toggleTheme,
  getTheme,
  isDarkTheme,
  isLightTheme,
  watchTheme,
  getThemeConfig,
  getThemeColor,
  THEME_LIGHT,
  THEME_DARK
}

