// 车况网关 App 壳 —— 静态托管 + API 反向代理
// 密钥只保存在服务端，前端通过同源 /api/* 调用，浏览器不接触真实密钥与上游地址。
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8787;
const UPSTREAM = 'bluelyk.fun';
// 本地预览代理密钥：优先读环境变量，其次读本地 config.local.json（均不入 Git）。
let API_KEY = process.env.API_TOKEN || '';
try {
  if (!API_KEY) API_KEY = require('./config.local.json').apiToken || '';
} catch (e) { /* 未配置时留空，前端会提示 */ }
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8'
};

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function proxyOpenAPI(req, res, urlPath) {
  // 只放行 /api/open/v1/ 白名单路径，避免被当成任意转发代理
  if (!/^\/api\/open\/v1\/[A-Za-z0-9_/-]+$/.test(urlPath)) {
    return sendJSON(res, 400, { error: 'invalid path' });
  }
  const options = {
    hostname: UPSTREAM,
    method: 'GET',
    path: urlPath,
    headers: {
      'Authorization': 'Bearer ' + API_KEY,
      'Accept': 'application/json',
      'User-Agent': 'car-shell/1.0'
    }
  };
  const upstreamReq = https.request(options, (upstreamRes) => {
    const chunks = [];
    upstreamRes.on('data', (c) => chunks.push(c));
    upstreamRes.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      res.writeHead(upstreamRes.statusCode || 502, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(raw);
    });
  });
  upstreamReq.on('error', (err) => {
    sendJSON(res, 502, { error: 'upstream_unreachable', detail: String(err.message || err) });
  });
  upstreamReq.setTimeout(12000, () => upstreamReq.destroy(new Error('upstream timeout')));
  upstreamReq.end();
}

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const safe = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(PUBLIC, safe);
  // 防目录穿越
  if (!filePath.startsWith(PUBLIC)) {
    res.writeHead(403); return res.end('forbidden');
  }
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      filePath = path.join(PUBLIC, 'index.html'); // SPA 回退
    }
    fs.readFile(filePath, (e, data) => {
      if (e) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      res.end(data);
    });
  });
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname.startsWith('/api/')) {
    return proxyOpenAPI(req, res, u.pathname + u.search);
  }
  serveStatic(req, res, u.pathname);
});

server.listen(PORT, () => {
  console.log('car-shell running at http://localhost:' + PORT);
});
