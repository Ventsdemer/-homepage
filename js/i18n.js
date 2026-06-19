/**
 * i18n — Chinese / English bilingual
 * Warm Modern edition
 */
const i18n = (() => {
  const STORAGE_KEY = 'homepage-lang';

  const translations = {
    zh: {
      'nav.about': '关于',
      'nav.skills': '技能',
      'nav.projects': '项目',
      'nav.contact': '联系',

      'hero.greeting': '你好，我是',
      'hero.name': '无尽夏',
      'hero.role': '华中科技大学本科生',
      'hero.sub': '华科学子，用代码探索无尽可能。',

      'about.label': '关于我',
      'about.big': '华中科技大学在读本科生。喜欢把想法变成代码，把代码变成产品。',
      'about.p1': '目前在校学习计算机相关课程，课余时间专注于 Web 开发与前端技术。现居武汉，享受用代码解决实际问题的过程。',
      'about.p2': '学习之外，喜欢探索不同领域——好玩的工具、有趣的项目、没接触过的技术栈。保持好奇，保持建造。',
      'about.years': '华科在读',
      'about.projects': '课余项目',
      'about.oss': 'GitHub Stars',

      'skills.label': '技能',
      'skills.frontend': '前端开发',
      'skills.backend': '后端开发',
      'skills.tools': '工具 & 平台',

      'projects.label': '项目作品',
      'projects.p1': '实时天气预报，城市搜索，7 日趋势，天气动画',
      'projects.p2': '团队看板，拖拽排序，实时同步，多项目管理',
      'projects.p3': 'GitHub 仪表盘，贡献者分析，提交趋势，代码热力图',
      'projects.p4': 'AI 配色生成器，关键词 → 协调调色板',

      'nav.files': '文件共享',

      'files.title': '文件共享',
      'files.back': '返回主页',
      'files.label': '文件共享',
      'files.dropzone': '拖拽文件至此，或点击选择',
      'files.browse': '选择文件',
      'files.upload': '上传',
      'files.cancel': '取消',
      'files.cancelSelect': '取消选择',
      'files.uploading': '上传中...',
      'files.empty': '暂无文件，上传第一个吧',
      'files.list': '文件列表',
      'files.download': '下载',
      'files.share': '分享',
      'files.rename': '重命名',
      'files.delete': '删除',
      'files.copied': '链接已复制',
      'files.deleted': '已删除',
      'files.cancelUpload': '取消上传',
      'files.cancelDownload': '取消下载',
      'files.uploadFail': '上传失败，请重试',
      'files.networkError': '网络异常，请检查连接',
      'files.fileType': '保存类型',
      'files.permanent': '永久保存',
      'files.temporary': '临时文件',
      'files.expireIn': '过期时间',
      'files.hour': '小时',
      'files.custom': '自定义',
      'files.expired': '已过期',
      'files.remain': '剩余',
      'files.minute': '分钟',
      'files.hourUnit': '小时',
      'files.dayUnit': '天',

      'contact.label': '联系',
      'contact.intro': '欢迎交流，期待与你相遇。',
    },

    en: {
      'nav.about': 'About',
      'nav.skills': 'Skills',
      'nav.projects': 'Work',
      'nav.contact': 'Contact',

      'hero.greeting': 'Hi, I\'m',
      'hero.name': 'Ventsdemer',
      'hero.role': 'Undergraduate at HUST',
      'hero.sub': 'Exploring infinite possibilities through code.',

      'about.label': 'About',
      'about.big': 'An undergraduate at Huazhong University of Science and Technology. I enjoy turning ideas into code, and code into products.',
      'about.p1': 'Studying computer science while focusing on web development and frontend technologies in my spare time. Based in Wuhan — I love solving real problems with code.',
      'about.p2': 'Beyond coursework, I explore tools, projects, and tech stacks I haven\'t touched before. Stay curious, keep building.',
      'about.years': 'HUST',
      'about.projects': 'Projects',
      'about.oss': 'GitHub Stars',

      'skills.label': 'Skills',
      'skills.frontend': 'Frontend',
      'skills.backend': 'Backend',
      'skills.tools': 'Tools & Platforms',

      'projects.label': 'Work',
      'projects.p1': 'Real-time weather with city search, 7-day forecast, and animations',
      'projects.p2': 'Team kanban with drag-and-drop, live sync, multi-project management',
      'projects.p3': 'GitHub dashboard — contributor analytics, trends, code heatmaps',
      'projects.p4': 'AI color palette generator — keywords to harmonious schemes',

      'nav.files': 'Files',

      'files.title': 'File Sharing',
      'files.back': 'Back to Home',
      'files.label': 'File Sharing',
      'files.dropzone': 'Drop files here, or click to select',
      'files.browse': 'Browse Files',
      'files.upload': 'Upload',
      'files.cancel': 'Cancel',
      'files.cancelSelect': 'Clear',
      'files.uploading': 'Uploading...',
      'files.empty': 'No files yet — upload the first one',
      'files.list': 'File List',
      'files.download': 'Download',
      'files.share': 'Share',
      'files.rename': 'Rename',
      'files.delete': 'Delete',
      'files.copied': 'Link copied!',
      'files.deleted': 'Deleted',
      'files.cancelUpload': 'Cancel Upload',
      'files.cancelDownload': 'Cancel Download',
      'files.uploadFail': 'Upload failed, please try again',
      'files.networkError': 'Network error, check your connection',
      'files.fileType': 'Storage Type',
      'files.permanent': 'Permanent',
      'files.temporary': 'Temporary',
      'files.expireIn': 'Expires In',
      'files.hour': 'hours',
      'files.custom': 'Custom',
      'files.expired': 'Expired',
      'files.remain': 'Remaining',
      'files.minute': 'min',
      'files.hourUnit': 'h',
      'files.dayUnit': 'd',

      'contact.label': 'Contact',
      'contact.intro': 'Let\'s connect — I\'d love to hear from you.',
    },
  };

  let currentLang = 'zh';

  function getLang() { return currentLang; }

  function init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && (saved === 'zh' || saved === 'en')) {
      currentLang = saved;
    } else {
      currentLang = (navigator.language || '').startsWith('zh') ? 'zh' : 'en';
    }
    apply(currentLang);
  }

  function toggle() {
    currentLang = currentLang === 'zh' ? 'en' : 'zh';
    localStorage.setItem(STORAGE_KEY, currentLang);
    apply(currentLang);
    return currentLang;
  }

  function apply(lang) {
    const dict = translations[lang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';

    // Update language toggle button
    const zhSpan = document.querySelector('[data-lang="zh"]');
    const enSpan = document.querySelector('[data-lang="en"]');
    if (zhSpan) zhSpan.classList.toggle('active', lang === 'zh');
    if (enSpan) enSpan.classList.toggle('active', lang === 'en');
  }

  return { init, toggle, getLang, apply };
})();
