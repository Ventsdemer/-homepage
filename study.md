# 从零到上线：个人网页制作全流程教程

本文档基于一个真实项目的对话记录整理，完整展示从零开始构建一个个人主页并部署到服务器的全过程。

---

## 目录

1. [项目规划与设计](#1-项目规划与设计)
2. [技术选型](#2-技术选型)
3. [HTML 结构搭建](#3-html-结构搭建)
4. [CSS 样式设计](#4-css-样式设计)
5. [JavaScript 交互](#5-javascript-交互)
6. [中英双语实现](#6-中英双语实现)
7. [后端与 API](#7-后端与-api)
8. [文件共享功能](#8-文件共享功能)
9. [域名与部署](#9-域名与部署)
10. [进阶功能](#10-进阶功能)
11. [常见问题排查](#11-常见问题排查)

---

## 1. 项目规划与设计

### 1.1 先列大纲，再动手

在写代码之前，先确定：
- 技术栈：纯 HTML/CSS/JS、React、Vue？
- 设计风格：极简、科技、温暖、玻璃拟态？
- 页面板块：Hero、关于、技能、项目、联系？
- 是否需要多语言？

**本项目的选择过程**：
- 初版使用了**玻璃拟态**（Glass Morphism），被认为「AI 味太足」
- 二版使用了**杂志编辑风**（Editorial），被认为「过于简洁」
- 最终版：**温暖现代风**（Warm Modern），奶油底色、柔和阴影、珊瑚色点缀

### 1.2 设计迭代是正常的

好的设计很少一次到位。三个版本的对比如下：

| 版本 | 风格 | 特点 | 被拒绝原因 |
|------|------|------|------------|
| v1 | 玻璃拟态 | 暗色背景、毛玻璃、霓虹渐变 | 太像 AI 模板 |
| v2 | 杂志编辑 | 衬线字体、黑白留白、全屏滑动 | 太过素净 |
| v3 | 温暖现代 | 奶油底、软阴影、珊瑚点缀 | ✅ 采纳 |

**经验**：如果用户说「太 AI 了」，意味着缺少辨识度。给设计加入不完美的、有人味的东西。

---

## 2. 技术选型

### 2.1 前端：零依赖 vs 框架

| 方案 | 适合场景 |
|------|----------|
| 纯 HTML/CSS/JS | 个人主页、简单的展示型网站 |
| React / Vue | 复杂交互、组件复用、团队协作 |

本项目选择纯 HTML/CSS/JS：
- 零构建工具，直接打开即可运行
- 文件少，部署简单
- 对个人主页来说完全够用

### 2.2 后端：Node.js + Express

需要文件上传功能时，前端静态方案不够用，引入：
- **Express**：Web 框架，处理路由和静态文件
- **Multer**：处理 multipart/form-data 文件上传
- **UUID**：为上传文件生成唯一名称，防止冲突
- **PM2**：进程守护，崩溃自动重启

### 2.3 部署：Nginx + PM2

```
浏览器 → Nginx (:80) → 静态文件直接返回
                      → /api/* 转发到 Express (:3000)
```

Nginx 的优势：
- 高效处理静态文件
- 反向代理隔离后端端口
- 可以配置 HTTPS、限流、缓存

---

## 3. HTML 结构搭建

### 3.1 语义化结构

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>名字 · 身份</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <header class="nav"><!-- 导航栏 --></header>
  <section class="hero" id="hero"><!-- 首屏 --></section>
  <section class="section" id="about"><!-- 关于 --></section>
  <section class="section section-alt" id="skills"><!-- 技能 --></section>
  <section class="section" id="projects"><!-- 项目 --></section>
  <section class="section section-alt" id="contact"><!-- 联系 --></section>
  <script src="js/main.js"></script>
</body>
</html>
```

**要点**：
- 用 `<section>` 不用 `<div>` 区分板块
- `section-alt` 类实现交替背景色，视觉节奏更好
- 每个 section 有 `id`，配合导航锚点滚动
- CSS 的 `scroll-behavior: smooth` 实现平滑滚动

### 3.2 data-i18n 属性

所有需要翻译的文本用 `data-i18n` 标记：

```html
<h1 data-i18n="hero.name">默认中文名</h1>
<p data-i18n="hero.role">默认身份</p>
```

JS 加载后自动替换为对应语言的文本。HTML 内联文本作为加载前的兜底。

### 3.3 头像处理

可以用外部服务生成占位头像：
```html
<img src="https://api.dicebear.com/8.x/avataaars/svg?seed=你的名字">
```

正式上线时替换为本地图片：
```html
<img src="assets/images/avatar.jpg" alt="avatar">
```

---

## 4. CSS 样式设计

### 4.1 CSS 变量：统一管理配色

把所有颜色、阴影、圆角定义为 CSS 变量，放在 `:root` 中：

```css
:root {
  --cream: #fef9f2;        /* 页面背景 */
  --white: #fffdfa;        /* 卡片背景 */
  --text: #2d2a26;         /* 主文字 */
  --text-soft: #5e5952;    /* 次级文字 */
  --text-muted: #9b958c;   /* 辅助文字 */
  --accent: #d4734c;       /* 强调色（珊瑚） */
  --border: #e8e0d5;       /* 边框 */
  --shadow-sm: 0 1px 3px rgba(45,42,38,0.06);
  --shadow-md: 0 4px 16px rgba(45,42,38,0.08);
  --radius: 14px;
  --font: 'Segoe UI', 'PingFang SC', sans-serif;
}
```

**好处**：换主题只需改几十个变量，不用全局搜索替换。

### 4.2 温暖现代的卡片样式

```css
.skill-card {
  background: var(--white);           /* 白色底 */
  border: 1px solid var(--border);     /* 淡色边框 */
  border-radius: var(--radius);        /* 圆角 */
  box-shadow: var(--shadow-sm);        /* 柔和阴影 */
  transition: box-shadow 0.3s, transform 0.3s;
}

.skill-card:hover {
  box-shadow: var(--shadow-md);        /* 阴影加深 */
  transform: translateY(-3px);         /* 微微上浮 */
}
```

**关键**：阴影用 `rgba(45,42,38,0.06)` 而不是 `rgba(0,0,0,0.1)`，暖色调阴影比纯黑更自然。

### 4.3 响应式布局

```css
/* 桌面：3 列 */
.skills-grid { grid-template-columns: repeat(3, 1fr); }

/* 平板：2 列 */
@media (max-width: 860px) {
  .skills-grid { grid-template-columns: 1fr 1fr; }
}

/* 手机：1 列 + 汉堡菜单 */
@media (max-width: 640px) {
  .skills-grid { grid-template-columns: 1fr; }
  .nav-menu { /* 折叠菜单 */ }
}
```

### 4.4 背景装饰 blob

用固定定位的大圆 + 高模糊创建柔和氛围：

```css
.blob {
  position: fixed;
  border-radius: 50%;
  filter: blur(100px);
  opacity: 0.35;
  pointer-events: none;  /* 关键：不阻挡点击 */
  animation: drift 16s ease-in-out infinite;
}
```

---

## 5. JavaScript 交互

### 5.1 模块模式（IIFE）

用立即执行函数封装代码，避免全局变量污染：

```js
const myModule = (() => {
  // 私有变量和函数
  let privateData = [];

  function privateHelper() { /* ... */ }

  // 公开 API
  function init() { /* ... */ }

  return { init };
})();
```

### 5.2 IntersectionObserver：滚动动画

不用监听 scroll 事件，用 `IntersectionObserver` 更高效：

```js
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in-view');
    }
  });
}, { rootMargin: '0px 0px -40px 0px' });

// 给需要动画的元素加上 .reveal
document.querySelectorAll('.card').forEach(el => {
  el.classList.add('reveal');
  observer.observe(el);
});
```

配合 CSS：
```css
.reveal {
  opacity: 0;
  transform: translateY(28px);
  transition: opacity 0.7s ease, transform 0.7s ease;
}
.reveal.in-view {
  opacity: 1;
  transform: translateY(0);
}
```

### 5.3 导航栏滚动效果

用 `requestAnimationFrame` 节流 scroll 事件：

```js
let ticking = false;
window.addEventListener('scroll', () => {
  if (!ticking) {
    requestAnimationFrame(() => {
      nav.classList.toggle('scrolled', window.scrollY > 32);
      ticking = false;
    });
    ticking = true;
  }
}, { passive: true });
```

### 5.4 自定义光标效果

替换浏览器默认光标：

```js
// 创建光标元素
const dot = document.createElement('div');
dot.className = 'cursor-dot';
document.body.appendChild(dot);

// 跟踪鼠标
document.addEventListener('mousemove', e => {
  dot.style.transform = `translate(${e.clientX - 4}px, ${e.clientY - 4}px)`;
});

// 隐藏默认光标
document.body.style.cursor = 'none';
```

CSS：
```css
.cursor-dot {
  position: fixed;
  width: 8px; height: 8px;
  background: var(--accent);
  border-radius: 50%;
  pointer-events: none;   /* 不阻挡点击！ */
  z-index: 9999;
}
```

**延迟跟随光环**用插值实现：
```js
cursorX += (mouseX - cursorX) * 0.2;  // 每帧追 20%
```

---

## 6. 中英双语实现

### 6.1 翻译数据结构

```js
const translations = {
  zh: {
    'hero.name': '无尽夏',
    'hero.role': '华中科技大学本科生',
  },
  en: {
    'hero.name': 'Ventsdemer',
    'hero.role': 'Undergraduate at HUST',
  },
};
```

### 6.2 切换逻辑

```js
function apply(lang) {
  const dict = translations[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key] !== undefined) {
      el.textContent = dict[key];
    }
  });
  localStorage.setItem('lang', lang);
}

function toggle() {
  currentLang = currentLang === 'zh' ? 'en' : 'zh';
  apply(currentLang);
}
```

### 6.3 语言偏好持久化

初始化时读取 `localStorage`，没有则用浏览器语言：

```js
function init() {
  const saved = localStorage.getItem('lang');
  if (saved) {
    currentLang = saved;
  } else {
    currentLang = navigator.language.startsWith('zh') ? 'zh' : 'en';
  }
  apply(currentLang);
}
```

---

## 7. 后端与 API

### 7.1 Express 基础

```js
const express = require('express');
const app = express();

// 静态文件
app.use(express.static(__dirname));

// API 路由
app.get('/api/files', (req, res) => { /* ... */ });
app.post('/api/files', upload.single('file'), (req, res) => { /* ... */ });

app.listen(3000);
```

### 7.2 文件上传（Multer）

```js
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, uuidv4() + ext);  // 防止文件名冲突
  },
});

const upload = multer({ storage });
```

### 7.3 文件元数据管理

用 JSON 文件记录文件信息，避免遍历目录：

```json
{
  "uuid-1": {
    "originalName": "报告.pdf",
    "size": 102400,
    "mimeType": "application/pdf",
    "uploadedAt": "2026-06-19T12:00:00Z",
    "storedName": "uuid-1.pdf"
  }
}
```

### 7.4 中文文件名编码

上传中文文件名可能出现乱码（UTF-8 被当 Latin-1 解析）：

```js
let originalName = req.file.originalname;
try {
  const fixed = Buffer.from(originalName, 'latin1').toString('utf8');
  if (!fixed.includes('�')) {
    originalName = fixed;
  }
} catch (_) { /* 保持原名 */ }
```

下载时用 RFC 5987 编码：
```js
const encoded = encodeURIComponent(entry.originalName);
res.setHeader('Content-Disposition',
  `attachment; filename="${encoded}"; filename*=UTF-8''${encoded}`);
```

---

## 8. 文件共享功能

### 8.1 独立页面 vs 嵌入式

在主页嵌入文件共享 → 用户觉得需要独立页面。

实现方式：
1. 新建 `files.html`
2. 服务端添加路由：
```js
app.get('/files', (req, res) => {
  res.sendFile(path.join(__dirname, 'files.html'));
});
```
3. 主页用 `<a href="/files">` 跳转

**Nginx 注意**：需要单独配置 `/files` 路径转发到 Express，否则会被 `try_files` 回退到 `index.html`：
```nginx
location = /files {
    proxy_pass http://127.0.0.1:3000;
}
```

### 8.2 上传进度条

`fetch` 不支持上传进度，需用 `XMLHttpRequest`：

```js
const xhr = new XMLHttpRequest();
xhr.open('POST', '/api/files');

xhr.upload.addEventListener('progress', e => {
  if (e.lengthComputable) {
    const pct = Math.round((e.loaded / e.total) * 100);
    progressBar.style.width = pct + '%';
  }
});
```

### 8.3 下载进度与取消

用 `fetch` + `AbortController` + `ReadableStream`：

```js
const controller = new AbortController();
const res = await fetch(url, { signal: controller.signal });
const reader = res.body.getReader();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  loaded += value.length;
  // 更新进度...
}
// 取消：controller.abort()
```

### 8.4 批量上传

关键点：**不要在上传过程中清空文件队列**。

错误做法：
```js
function uploadFile(file) {
  hidePreview();  // 把 pendingFiles = [] 清空了！
  xhr.send(formData);
}
```

正确做法：
```js
function uploadFile(file) {
  previewCard.style.opacity = '0.4';  // 仅降低透明度
  xhr.send(formData);
}

function uploadNext() {
  if (index >= pendingFiles.length) {
    hidePreview();  // 全部完成才清空
    return;
  }
  uploadFile(pendingFiles[index]);
}
```

### 8.5 批量删除

用 `Promise.allSettled` 而不是 `Promise.all`，防止一个失败中断全部：

```js
Promise.allSettled(ids.map(id =>
  fetch(`/api/files/${id}`, { method: 'DELETE' })
)).then(() => {
  clearCheckboxes();
  fetchList();
});
```

---

## 9. 域名与部署

### 9.1 服务器环境

Debian 11 上安装 Node.js 22 + Nginx + PM2：

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs nginx
npm install -g pm2
```

### 9.2 Nginx 配置

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 静态文件
    location / {
        root /home/app;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API 代理
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # 文件页面
    location = /files {
        proxy_pass http://127.0.0.1:3000;
    }
}
```

### 9.3 PM2 进程守护

```js
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'homepage',
    script: 'server.js',
    cwd: '/home/app',
    env: { NODE_ENV: 'production', PORT: 3000 },
    instances: 1,
    autorestart: true,
  }],
};
```

```bash
pm2 start ecosystem.config.js
pm2 save        # 保存进程列表
pm2 startup     # 开机自启
```

### 9.4 ICP 备案（中国服务器）

国内服务器在 80 端口提供 Web 服务需要 ICP 备案：

- **现象**：域名访问被拦截，提示「non-compliance ICP filing」
- **临时方案**：换非标端口（如 8080），或用 IP 直连
- **正式方案**：去阿里云/腾讯云提交个人备案，约 7-15 个工作日

### 9.5 DNS 解析

买域名后在 DNS 管理界面添加 A 记录：

| 类型 | 主机记录 | 记录值 |
|------|----------|--------|
| A | @ | 服务器IP |
| A | www | 服务器IP |

验证：
```bash
nslookup your-domain.com 8.8.8.8
```

---

## 10. 进阶功能

### 10.1 安全与放开限制

**默认限制**：
- 文件类型白名单（仅允许图片、文档等）
- 50MB 大小限制
- API 速率限制

**放开限制的风险**：
| 风险 | 说明 |
|------|------|
| 恶意文件 | 可上传 .exe/.sh，服务器变病毒分发站 |
| 磁盘耗尽 | 无大小限制可能填满 ECS 磁盘 |
| 违规内容 | 作为服务器所有者需承担连带责任 |

放开限制需谨慎，至少保留磁盘监控。

### 10.2 缓存问题

开发时如果 JS/CSS 被浏览器缓存，修改不会生效：

**服务端方案**（推荐）：
```js
// 开发环境禁用缓存
if (!isProduction) {
  res.setHeader('Cache-Control', 'no-cache');
}
```

**浏览器方案**：`Ctrl + Shift + R` 强制刷新。

---

## 11. 常见问题排查

### 11.1 页面显示旧内容

**原因**：浏览器缓存了 JS/CSS 文件。

**解决**：
1. 确认服务端文件已更新
2. `Ctrl + Shift + R` 强制刷新
3. 清除 `nginx.conf` 中的 `expires` 或改为 `no-cache`

### 11.2 上传文件报 413

**原因**：Nginx 默认 `client_max_body_size` 为 1MB。

**解决**：
```nginx
client_max_body_size 0;  # 0 = 不限制
```

### 11.3 上传中文文件名乱码

**原因**：UTF-8 字节被当作 Latin-1 解析。

**解决**：见第 7.4 节。

### 11.4 域名解析但打不开

**排查步骤**：
```bash
# 1. 服务器本地测试
curl -s http://127.0.0.1/ | head -5

# 2. 检查 Nginx
nginx -t && systemctl status nginx

# 3. 检查进程
pm2 status

# 4. 检查防火墙/安全组
iptables -L -n | grep 80
```

国内服务器别忘了检查阿里云安全组是否放行 80 端口。

### 11.5 点击按钮没反应

**原因**：JS 报错阻断了后续代码。

**排查**：
1. F12 打开开发者工具
2. 查看 Console 标签有没有红色报错
3. 常见错误：`Cannot read properties of null` 说明 DOM 元素不存在

### 11.6 SSH 免密登录

```bash
# 生成密钥
ssh-keygen -t ed25519

# 上传公钥（最后一次输密码）
type ~/.ssh/id_ed25519.pub | ssh root@IP "cat >> ~/.ssh/authorized_keys"
```

---

## 附录：项目时间线

| 阶段 | 内容 |
|------|------|
| 设计探索 | 玻璃拟态 → 编辑风 → 温暖现代（3 轮迭代） |
| 前端搭建 | HTML 结构 + CSS 样式 + 双语 + 动画 |
| 后端引入 | Express + Multer + REST API |
| 文件共享 | 独立页面 + 进度条 + 批量操作 |
| 部署上线 | Nginx + PM2 + 域名 + ICP |
| 增强功能 | 光标特效、分享链接、重命名、批量上传/删除 |

---

> 这个项目证明了：一个完整的网站不一定需要 React 和 Webpack。纯 HTML/CSS/JS + Node.js 同样可以做出功能完善、设计考究的个人主页。
