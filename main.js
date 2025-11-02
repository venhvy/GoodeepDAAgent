import { createApp } from 'vue'
import App from './App.vue'
import Antd from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import './utils/design-tokens.css'
import { initTheme } from './utils/theme.js'

// 重置所有样式冲突
const resetStyle = document.createElement('style')
resetStyle.textContent = `
  /* 强制重置所有可能的样式冲突 */
  * {
    box-sizing: border-box;
  }
  
  /* 确保Ant Design样式优先级 */
  .ant-layout {
    background: #f0f2f5 !important;
  }
  
  .ant-card {
    background: #fff !important;
    border: 1px solid #d9d9d9 !important;
  }
  
  .ant-btn {
    border: 1px solid #d9d9d9 !important;
    background: #fff !important;
  }
  
  .ant-btn-primary {
    background: #1890ff !important;
    border-color: #1890ff !important;
    color: #fff !important;
  }
  
  /* 清除所有VSCode和Monaco Editor相关的变量 */
  :root {
    --vscode-sash-size: unset !important;
    --vscode-sash-hover-size: unset !important;
    --vscode-editor-background: unset !important;
    --vscode-editor-foreground: unset !important;
  }
  
  /* 确保图标正确显示 */
  .anticon {
    display: inline-block !important;
    color: inherit !important;
    font-style: normal !important;
    line-height: 0 !important;
    text-align: center !important;
    text-transform: none !important;
    vertical-align: -0.125em !important;
    text-rendering: optimizeLegibility !important;
    -webkit-font-smoothing: antialiased !important;
    -moz-osx-font-smoothing: grayscale !important;
  }
  
  .anticon svg {
    display: inline-block !important;
  }
`
document.head.appendChild(resetStyle)

// 初始化主题
initTheme()

const app = createApp(App)
app.use(Antd)
app.mount('#app')