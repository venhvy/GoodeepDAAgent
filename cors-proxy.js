import express from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();

// 启用CORS
app.use(cors());

// 解析JSON
app.use(express.json());

// 代理API请求到后端API
app.use('/api', createProxyMiddleware({
  target: 'http://8.130.12.35:8000',
  changeOrigin: true,
  pathRewrite: {
    '^/api': '/api'  // 重写路径
  },
  onProxyReq: (proxyReq, req, res) => {
    console.log('Proxying request:', req.method, req.url);
    console.log('Request headers:', req.headers);
    if (req.body) {
      console.log('Request body:', req.body);
      const bodyData = JSON.stringify(req.body);
      proxyReq.setHeader('Content-Type', 'application/json');
      proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
      proxyReq.write(bodyData);
    }
  },
  onProxyRes: (proxyRes, req, res) => {
    console.log('Received response:', proxyRes.statusCode, req.url);
    console.log('Response headers:', proxyRes.headers);
  },
  onError: (err, req, res) => {
    console.error('Proxy error:', err);
    res.status(500).send('Proxy Error');
  }
}));

// 代理健康检查请求
app.use('/health', createProxyMiddleware({
  target: 'http://8.130.12.35:8000',
  changeOrigin: true,
  pathRewrite: {
    '^/health': '/health'
  }
}));

const PORT = 8001;
app.listen(PORT, () => {
  console.log(`CORS Proxy running on http://localhost:${PORT}`);
});