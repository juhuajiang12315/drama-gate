// 构建期注入：从环境变量写入 public/config.js，密钥不进入 Git 仓库。
const fs = require('fs');
const path = require('path');

const origin = (process.env.API_ORIGIN || 'https://bluelyk.fun').replace(/\/$/, '');
const token = process.env.API_TOKEN || '';

if (!token) {
  console.error('ERROR: API_TOKEN is empty. Set it in GitHub Actions secrets.');
  process.exit(1);
}

const content = `// Generated at build time. DO NOT COMMIT.\nwindow.APP_CONFIG = {\n  apiOrigin: ${JSON.stringify(origin)},\n  apiToken: ${JSON.stringify(token)}\n};\n`;
const target = path.join(__dirname, '..', 'public', 'config.js');
fs.writeFileSync(target, content, 'utf8');
console.log('config.js injected (origin=' + origin + ', token length=' + token.length + ')');
