// 个人站公共脚本：导航、主题、数据加载，以及首页 / 博客 / 关于页的渲染。
// 每个页面在 <body data-root="..." data-page="..."> 里声明自己到站点根目录的相对路径和页面类型。
(function () {
    const body = document.body;
    const ROOT = body.dataset.root || '';
    const PAGE = body.dataset.page || '';

    const NAV_ITEMS = [
        { key: 'home', label: '首页', href: '' },
        { key: 'news', label: 'AI 资讯', href: 'news/' },
        { key: 'projects', label: '项目', href: 'projects/' },
        { key: 'about', label: '关于', href: 'about/' }
    ];

    function esc(value) {
        return String(value ?? '').replace(/[&<>"']/g, ch => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[ch]));
    }

    // 站内相对链接（不以协议或 / 开头）补上根路径；目录链接显式指向 index.html，本地文件和预览环境也能打开
    function href(url) {
        url = url || '';
        if (/^(https?:|mailto:|tel:|#|\/)/i.test(url)) return url;
        if (url === '' || url.endsWith('/')) url += 'index.html';
        return ROOT + url;
    }

    async function loadJSON(path) {
        const res = await fetch(ROOT + path + '?v=' + Date.now());
        if (!res.ok) throw new Error(path + ' ' + res.status);
        return res.json();
    }

    // ---------- 主题 ----------
    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        const btn = document.querySelector('.nav-theme');
        if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    }

    // ---------- 导航 ----------
    function renderNav(siteName) {
        const nav = document.getElementById('site-nav');
        if (!nav) return;
        const showTheme = !nav.hasAttribute('data-no-theme');
        nav.className = 'site-nav';
        nav.innerHTML = `
            <a class="site-name" href="${href('')}">${esc(siteName)}</a>
            <div class="nav-links">
                ${NAV_ITEMS.map(item => `<a href="${href(item.href)}" class="${item.key === PAGE || (PAGE === 'project' && item.key === 'projects') ? 'active' : ''}">${item.label}</a>`).join('')}
                ${showTheme ? '<button class="nav-theme" title="切换主题">🌙</button>' : ''}
            </div>`;
        const btn = nav.querySelector('.nav-theme');
        if (btn) {
            btn.addEventListener('click', () => {
                const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
                localStorage.setItem('theme', next);
                applyTheme(next);
            });
        }
    }

    // ---------- 首页 ----------
    function renderHero(profile) {
        const el = document.getElementById('hero');
        if (!el) return;
        el.innerHTML = `
            <img src="${esc(href(profile.avatar))}" alt="${esc(profile.name)}">
            <div>
                <h1>${esc(profile.name)}</h1>
                <p class="tagline">${esc(profile.tagline)}</p>
                <div class="links">${(profile.links || []).map(l =>
                    `<a href="${esc(href(l.url))}"${/^https?:/.test(l.url) ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)}</a>`).join('')}</div>
            </div>`;
    }

    function projectCard(p) {
        const page = href('projects/view.html#' + encodeURIComponent(p.slug));
        return `
            <div class="project">
                <h3><a class="title" href="${page}">${esc(p.title)}</a></h3>
                <p>${esc(p.summary)}</p>
                <div>${(p.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
                <div class="actions">
                    <a href="${page}">项目记录</a>
                    ${p.link ? `<a href="${esc(href(p.link))}">去看看</a>` : ''}
                    ${p.repo ? `<a href="${esc(p.repo)}" target="_blank" rel="noopener">源码</a>` : ''}
                    ${p.date ? `<span class="muted">${esc(p.date)}</span>` : ''}
                </div>
            </div>`;
    }

    async function renderProjects(limit) {
        const el = document.getElementById('projects');
        if (!el) return;
        try {
            const data = await loadJSON('content/projects.json');
            const projects = (data.projects || []).slice(0, limit || undefined);
            el.innerHTML = projects.length ? projects.map(projectCard).join('') : '<p class="muted">还没有项目记录。</p>';
        } catch (err) {
            console.error(err);
            el.innerHTML = '<p class="muted">项目列表加载失败。</p>';
        }
    }

    async function renderNewsPreview() {
        const el = document.getElementById('news-preview');
        if (!el) return;
        try {
            const archive = await loadJSON('public/data/latest.json');
            const day = Object.keys(archive).sort().reverse()[0];
            const articles = [...(archive[day]?.articles || [])]
                .sort((a, b) => (b.score || 0) - (a.score || 0))
                .slice(0, 5);
            const dayLabel = document.getElementById('news-day');
            if (dayLabel && day) dayLabel.textContent = `${day} ${archive[day].week || ''}`;
            el.innerHTML = articles.length ? articles.map(a => `<li>
                <span class="tag">${esc(a.category)}</span>
                <a class="title" href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.title)}</a>
                ${a.comment ? `<div class="muted">💬 ${esc(a.comment)}</div>` : ''}
            </li>`).join('') : '<li class="muted">今天还没有资讯。</li>';
        } catch (err) {
            console.error(err);
            el.innerHTML = '<li class="muted">资讯加载失败，<a href="' + href('news/') + '">去资讯页看看</a>。</li>';
        }
    }

    // ---------- 关于页 ----------
    function renderAbout(profile) {
        const el = document.getElementById('about');
        if (!el) return;
        el.innerHTML = `
            <div class="hero" style="margin-bottom:20px">
                <img src="${esc(href(profile.avatar))}" alt="${esc(profile.name)}">
                <div>
                    <h1>${esc(profile.name)}</h1>
                    <p class="tagline">${esc(profile.tagline)}${profile.location ? ' · ' + esc(profile.location) : ''}</p>
                </div>
            </div>
            <div class="prose">${(profile.bio || []).map(p => `<p>${esc(p)}</p>`).join('')}</div>
            <div class="links">${(profile.links || []).map(l =>
                `<a href="${esc(href(l.url))}"${/^https?:/.test(l.url) ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)}</a>`).join('')}</div>`;
    }

    // ---------- 项目记录页 ----------
    async function renderProject() {
        const el = document.getElementById('project');
        if (!el) return;
        const slug = decodeURIComponent(location.hash.slice(1)) || new URLSearchParams(location.search).get('slug') || '';
        if (!/^[\w\-一-龥]+$/.test(slug)) {
            el.innerHTML = '<p class="muted">没有找到这个项目。</p>';
            return;
        }
        try {
            const res = await fetch(ROOT + 'content/projects/' + encodeURIComponent(slug) + '.md?v=' + Date.now());
            if (!res.ok) throw new Error('post ' + res.status);
            let text = await res.text();
            const meta = {};
            const fm = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
            if (fm) {
                fm[1].split('\n').forEach(line => {
                    const i = line.indexOf(':');
                    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
                });
                text = text.slice(fm[0].length);
            }
            const title = meta.title || slug;
            document.title = title + ' · ' + document.title;
            el.innerHTML = `<h1>${esc(title)}</h1>
                <p class="muted" style="margin-bottom:0.6em">${esc(meta.date || '')}${meta.summary ? ' · ' + esc(meta.summary) : ''}</p>
                <div style="margin-bottom:1.5em">
                    ${(meta.tags || '').split(',').map(t => t.trim()).filter(Boolean).map(t => `<span class="tag">${esc(t)}</span>`).join('')}
                    ${meta.link ? `<a href="${esc(href(meta.link))}" style="margin-left:6px">去看看 →</a>` : ''}
                    ${meta.repo ? `<a href="${esc(meta.repo)}" target="_blank" rel="noopener" style="margin-left:10px">源码 →</a>` : ''}
                </div>
                ${window.marked ? window.marked.parse(text) : `<pre>${esc(text)}</pre>`}`;
        } catch (err) {
            console.error(err);
            el.innerHTML = '<p class="muted">没有找到这个项目。</p>';
        }
    }

    // ---------- 启动 ----------
    async function init() {
        if (PAGE !== 'news') applyTheme(localStorage.getItem('theme') || 'light');
        let profile = { name: '美时美刻' };
        try { profile = await loadJSON('content/profile.json'); } catch (err) { console.error(err); }
        renderNav(profile.name);
        if (PAGE !== 'news') applyTheme(localStorage.getItem('theme') || 'light');
        const year = document.getElementById('year');
        if (year) year.textContent = new Date().getFullYear();
        const footerName = document.getElementById('footer-name');
        if (footerName) footerName.textContent = profile.name;

        if (PAGE === 'home') {
            renderHero(profile);
            renderProjects(4);
            renderNewsPreview();
        } else if (PAGE === 'projects') {
            renderProjects(0);
        } else if (PAGE === 'project') {
            renderProject();
        } else if (PAGE === 'about') {
            renderAbout(profile);
        }
    }

    init();
})();
