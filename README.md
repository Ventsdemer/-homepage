# 个人主页 + 文件共享平台

基于纯 HTML/CSS/JS + Node.js 构建的个人主页与文件共享平台，采用温暖现代设计风格，支持中英双语。

**在线地址**：http://ventsdemer.top

## 功能

- **个人主页**：Hero、关于我、技能、项目作品、联系方式
- **文件共享**：独立页面，支持上传/下载/分享/重命名/批量操作
- **中英双语**：一键切换，偏好自动保存
- **响应式**：桌面/平板/手机适配
- **光标特效**：自定义光标、光晕、拖尾粒子、卡片磁吸
- **文件无限制**：不限类型、不限大小

## 技术栈

| 层 | 技术 |
|-----|------|
| 前端 | HTML5 + CSS3 + Vanilla JS |
| 后端 | Node.js + Express |
| 文件处理 | Multer |
| 部署 | Nginx + PM2 (阿里云 ECS) |
| 图标 | Font Awesome 6 |
| 字体 | DiceBear (头像) |

## 项目结构

```
├── index.html              # 主页面
├── files.html              # 文件共享独立页面
├── css/
│   ├── style.css           # 主页样式
│   └── files.css           # 文件页样式
├── js/
│   ├── i18n.js             # 中英双语模块
│   ├── main.js             # 主页交互
│   ├── files.js            # 文件共享模块
│   └── cursor.js           # 光标特效
├── server.js               # Express 服务端
├── package.json            # 依赖管理
├── nginx.conf              # Nginx 配置
├── ecosystem.config.js     # PM2 配置
└── uploads/                # 文件存储目录
```

## 快速开始

```bash
npm install
npm start        # http://localhost:3000
npm run dev      # 开发模式 (Node 22+)
```

## API

| Method | Path | 说明 |
|--------|------|------|
| POST | /api/files | 上传文件 |
| GET | /api/files | 文件列表 |
| GET | /api/files/:id | 下载文件 |
| PATCH | /api/files/:id | 重命名 |
| DELETE | /api/files/:id | 删除文件 |
| GET | /files | 文件共享页面 |

## 部署

```bash
# 1. 安装环境
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs nginx
npm install -g pm2

# 2. 上传项目到 /home/app/
scp -r . root@<IP>:/home/app/

# 3. 安装依赖 & 配置
cd /home/app && npm ci --production
cp nginx.conf /etc/nginx/conf.d/homepage.conf
nginx -t && systemctl restart nginx

# 4. 启动
pm2 start ecosystem.config.js
pm2 save && pm2 startup
```

## 自定义

- **个人信息**：编辑 `js/i18n.js` 中 `zh` / `en` 对象
- **配色**：修改 `css/style.css` 中 `:root` CSS 变量
- **头像**：替换 `index.html` 中 `.hero-avatar img` 的 `src`
- **项目卡片**：在 `index.html` 中增删 `.proj-card` 块
- **文件限制**：修改 `server.js` 中 multer 配置

## 浏览器兼容

支持所有现代浏览器（Chrome、Firefox、Safari、Edge）。
