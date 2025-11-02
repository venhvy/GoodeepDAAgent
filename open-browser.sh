#!/bin/bash

echo "🌐 正在启动浏览器访问T5Qwen系统..."

# 方法1: 尝试用Safari打开（Safari通常受系统代理影响较小）
if command -v osascript >/dev/null 2>&1; then
    echo "📱 使用Safari打开应用..."
    osascript -e 'tell application "Safari"
        activate
        open location "http://localhost:5173"
    end tell' 2>/dev/null
    sleep 2
fi

# 方法2: 尝试用Chrome的无代理模式打开
if [ -d "/Applications/Google Chrome.app" ]; then
    echo "🌟 使用Chrome无代理模式打开应用..."
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
        --no-proxy-server \
        --disable-web-security \
        --user-data-dir="/tmp/chrome-no-proxy" \
        "http://localhost:5173" >/dev/null 2>&1 &
    sleep 2
fi

# 方法3: 使用网络IP地址
echo "🔗 备用访问地址："
echo "   http://127.0.0.1:5173"
echo "   http://10.0.0.197:5173"

# 方法4: 提供手动配置指引
echo ""
echo "🛠️  如果以上方法都无效，请手动配置浏览器："
echo "1. 打开浏览器设置"
echo "2. 搜索'代理'或'proxy'"  
echo "3. 在绕过代理的地址中添加: localhost;127.0.0.1;*.local"
echo "4. 然后访问: http://localhost:5173"
echo ""
echo "✅ 服务器正在运行，请检查浏览器是否已打开应用页面"