# 格物·问数 (GoodeepDAAgent)

## 🎯 项目概述
基于 Vue3 + Vite + Ant Design Vue 的自然语言转SQL智能查询系统

## 🚀 快速启动

### 1. 启动服务器
```bash
# 一键启动（推荐）
./start.sh

# 或分别启动
npm run proxy  # 启动CORS代理 (端口8001)
npm run dev    # 启动前端应用 (端口5173)
```

### 2. 访问应用
```bash
# 自动打开浏览器
./open-browser.sh
```

## 📍 访问地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 主应用 | http://localhost:5173 | Vite开发服务器 |
| CORS代理 | http://localhost:8001 | API请求代理 |
| 备用访问 | http://127.0.0.1:5173 | 直接IP访问 |
| 网络访问 | http://10.0.0.197:5173 | 局域网访问 |

## 🔧 代理问题解决

如果无法访问localhost，原因是系统运行MonoProxy代理服务器：

### 解决方案1：配置浏览器绕过代理
1. 打开浏览器设置，搜索"代理"
2. 在"绕过代理服务器的地址"中添加：
   ```
   localhost;127.0.0.1;10.0.0.197;*.local
   ```

### 解决方案2：使用Chrome无代理模式
```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --no-proxy-server \
  --disable-web-security \
  --user-data-dir="/tmp/chrome-no-proxy" \
  "http://localhost:5173"
```

### 解决方案3：直接使用IP访问
- http://127.0.0.1:5173
- http://10.0.0.197:5173

## 🏗️ 技术架构

### 前端技术栈
- **Vue 3** - 响应式前端框架
- **Vite** - 快速构建工具
- **Ant Design Vue 4** - UI组件库
- **Ant Design Pro** - 企业级UI解决方案
- **Axios** - HTTP客户端
- **Monaco Editor** - 代码编辑器

### 组件结构
```
App.vue                 # 主应用布局 (已修复)
├── IndicatorPanel.vue  # 指标面板 (左侧)
├── ChatBox.vue        # 聊天界面 (中间)
└── ResultTable.vue    # 结果展示 (右侧)
```

### 核心功能
- 🤖 自然语言转SQL查询
- 📊 数据可视化展示
- 🌙 亮色/暗色主题切换
- 📱 移动端响应式设计
- 📁 多格式数据导出 (CSV/JSON/SQL)
- 🔍 智能指标搜索和分类

## 🔗 API集成
- **后端服务**: http://8.130.12.35:8000
- **健康检查**: /health
- **查询接口**: /api/nl2sql
- **指标接口**: /api/indicators

## 📦 项目文件

| 文件/目录 | 说明 |
|-----------|------|
| `App.vue` | 主应用组件 |
| `main.js` | 应用入口文件 |
| `components/` | Vue组件目录 |
| `utils/request.js` | HTTP请求工具 |
| `cors-proxy.js` | CORS代理服务器 |
| `vite.config.js` | Vite配置文件 |
| `start.sh` | 一键启动脚本 |
| `open-browser.sh` | 浏览器启动脚本 |

## 🎨 主题系统
- 支持亮色/暗色模式切换
- 主题设置自动保存到localStorage
- 全面的Pro级别UI设计

## 📱 响应式设计
- 桌面端：三栏布局
- 平板端：自适应布局
- 移动端：堆叠布局

## 🐛 常见问题

### Q: 页面无法加载？
A: 检查代理设置，使用 `./open-browser.sh` 启动浏览器

### Q: API请求失败？
A: 确保CORS代理服务器运行正常，端口8001可访问

### Q: 主题切换无效？
A: 清除浏览器缓存，重新访问页面

## 📞 技术支持
- 项目目录包含详细的启动脚本和说明文档
- 所有配置都已优化，支持一键启动
- 如有问题请检查控制台输出的错误信息
