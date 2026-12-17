// 构建期把密钥写入安卓 widget_secrets.xml，避免明文进 Git。
const fs = require('fs');
const path = require('path');
const token = process.env.API_TOKEN || '';
if (!token) { console.error('ERROR: API_TOKEN empty'); process.exit(1); }
const target = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', 'values', 'widget_secrets.xml');
const xml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="widget_api_token">${token}</string>
    <string name="widget_api_origin">https://bluelyk.fun</string>
    <string name="widget_vehicle_id">c97322137ad74ed297ff7ba7a01431ff</string>
</resources>
`;
fs.writeFileSync(target, xml, 'utf8');
console.log('widget_secrets.xml injected (token length=' + token.length + ')');
