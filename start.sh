#!/bin/bash

# 格物·问数 智能查询系统启动脚本
echo "🚀 启动 格物·问数 智能查询系统..."

# 检查并清理端口
echo "🔍 检查端口占用情况..."
if lsof -i :5173 >/dev/null 2>&1; then
    echo "⚠️  端口 5173 被占用，尝试清理..."
    pkill -f "vite.*5173" 2>/dev/null || true
    sleep 2
fi

if lsof -i :8001 >/dev/null 2>&1; then
    echo "⚠️  端口 8001 被占用，尝试清理..."
    pkill -f "cors-proxy" 2>/dev/null || true
    sleep 2
fi

# 启动CORS代理服务器
echo "🌐 启动CORS代理服务器 (端口 8001)..."
node cors-proxy.js &
PROXY_PID=$!
sleep 3

echo "✅ CORS代理服务器启动成功"

# 清除可能干扰的代理环境变量
echo "🔧 配置环境变量..."
unset http_proxy
unset https_proxy
unset HTTP_PROXY  
unset HTTPS_PROXY

# 启动Vite开发服务器
echo "⚡ 启动Vite开发服务器 (端口 5173)..."
echo ""
echo "📍 访问地址："
echo "   主要地址: http://localhost:5173"
echo "   备用地址: http://127.0.0.1:5173"
echo ""
echo "✨ 应用功能："
echo "   左侧面板: 指标选择器"
echo "   中间区域: AI聊天对话"
echo "   右侧面板: 查询结果展示"
echo ""
echo "🚫 按 Ctrl+C 停止服务器"
echo ""

# 使用trap确保退出时清理进程
trap 'echo "🛑 正在停止服务器..."; kill $PROXY_PID 2>/dev/null || true; exit' INT TERM

# 启动vite（前台运行）
npm run dev

# 清理
kill $PROXY_PID 2>/dev/null || true