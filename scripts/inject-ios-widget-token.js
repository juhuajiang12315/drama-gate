// 构建期把 API token 注入 iOS Widget Swift 源，避免明文进 Git。
const fs = require('fs');
const path = require('path');
const token = process.env.API_TOKEN || '';
if (!token) { console.error('ERROR: API_TOKEN empty'); process.exit(1); }
const target = path.join(__dirname, '..', 'ios', 'App', 'CarWidget', 'CarWidget.swift');
let s = fs.readFileSync(target, 'utf8');
s = s.replace(/private let API_TOKEN = "[^"]*"/, 'private let API_TOKEN = "' + token + '"');
fs.writeFileSync(target, s, 'utf8');
console.log('CarWidget.swift token injected (len=' + token.length + ')');
