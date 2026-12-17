# 车况网关 App（Android APK + iOS IPA）

 Capacitor 原生壳，H5 界面，数据来自 https://bluelyk.fun 开放 API。
 两页：爱车（续航/车图 + 四宫格信息）、我的（其它车况数据）。

## 目录

- `public/`            H5 前端（index.html / app.css / app.js / config.js）
- `server.js`          本地预览用的代理（密钥从 config.local.json 读取，不入 Git）
- `android/` `ios/`    Capacitor 原生工程
- `scripts/inject-config.js`  构建期把密钥写入 public/config.js
- `.github/workflows/` 云编译工作流（Android / iOS）

## 密钥安全

- 密钥存 GitHub 仓库 Secrets：`API_TOKEN`
- 云编译时由 inject-config.js 注入到 App 内的 config.js，不进 Git 仓库源码
- 本地预览用 config.local.json（已在 .gitignore）

## 云编译步骤

1. 在 GitHub 建私有仓库（如 car-shell）
2. 添加 Secret：Settings → Secrets and variables → Actions → New repository secret
   - Name: `API_TOKEN`
   - Value: 车况 API 密钥
3. 本机推送：
   ```
   git init
   git remote add origin https://github.com/<用户>/<仓库>.git
   git add . && git commit -m "init"
   git push -u origin main
   ```
4. Actions 页手动触发 `Build Android APK` / `Build iOS IPA (unsigned)`
5. 运行情况里下载 artifact：APK 可直接装；IPA 为未签名包，需自查签名/分发

## iOS 说明

GitHub Actions 产出的是未签名 IPA（用于自签名/分发平台上传）。
如需可安装的签名 IPA，需提供 Apple 开发者证书 + 描述文件，或改用云编译平台（如 GitHub + 签名服务）。
