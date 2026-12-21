// 个人站公共脚本：导航、主题、页脚、进场动效，以及首页 / 项目 / 关于页的渲染。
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
    const ICON = {
        arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
        out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>',
        moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
        sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
    };
    // 资讯分类配色
    const CAT_COLORS = { '人工智能': '#6d8bff', '数码科技': '#22b8cf', '游戏影视': '#f06595', '时事热点': '#ff922b', 'X动态': '#94a3b8' };
    // 项目封面配色（按项目名稳定地挑一组）
    const ART = [
        ['#1e3a8a', '#6d28d9', '#f472b6'], ['#0f766e', '#2563eb', '#a5f3fc'], ['#7c2d12', '#db2777', '#fde68a'],
        ['#1e293b', '#4f46e5', '#93c5fd'], ['#134e4a', '#65a30d', '#fef08a'], ['#4c1d95', '#be185d', '#fbcfe8']
    ];

    function esc(value) {
        return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }
    // 站内相对链接补上根路径；目录链接显式指向 index.html，本地文件和预览环境也能打开
    function href(url) {
        url = url || '';
        if (/^(https?:|mailto:|tel:|#|\/)/i.test(url)) return url;
        if (url === '' || url.endsWith('/')) url += 'index.html';
        return ROOT + url;
    }
    const isExternal = url => /^https?:/i.test(url || '');
    const target = url => isExternal(url) ? ' target="_blank" rel="noopener"' : '';
    async function loadJSON(path) {
        const res = await fetch(ROOT + path + '?v=' + Date.now());
        if (!res.ok) throw new Error(path + ' ' + res.status);
        return res.json();
    }
    function hash(text) { let h = 0; for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h; }
    function parseFrontMatter(text) {
        const meta = {};
        const fm = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
        if (!fm) return { meta, body: text };
        fm[1].split('\n').forEach(line => {
            const i = line.indexOf(':');
            if (i > 0 && !line.trim().startsWith('#')) meta[line.slice(0, i).trim()] = line.slice(i + 1).split(' #')[0].trim().replace(/^["']|["']$/g, '');
        });
        meta.tags = (meta.tags || '').split(',').map(t => t.trim()).filter(Boolean);
        return { meta, body: text.slice(fm[0].length) };
    }

    // ---------- 主题 ----------
    function currentTheme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        const btn = document.querySelector('.nav-theme');
        if (btn) { btn.innerHTML = theme === 'dark' ? ICON.sun : ICON.moon; btn.title = theme === 'dark' ? '切换到浅色' : '切换到深色'; }
    }

    // ---------- 导航 / 页脚 ----------
    function renderNav(profile) {
        const nav = document.getElementById('site-nav');
        if (!nav) return;
        const showTheme = !nav.hasAttribute('data-no-theme');
        nav.className = 'site-nav';
        nav.innerHTML = `<div class="nav-inner">
            <a class="site-name" href="${href('')}"><img src="${esc(href(profile.avatar || 'assets/avatar.svg'))}" alt=""><span>${esc(profile.name)}</span></a>
            <div class="nav-links">
                ${NAV_ITEMS.map(item => `<a href="${href(item.href)}" class="${item.key === PAGE || (PAGE === 'project' && item.key === 'projects') ? 'active' : ''}">${item.label}</a>`).join('')}
                ${showTheme ? '<button class="nav-theme" type="button" aria-label="切换主题"></button>' : ''}
            </div></div>`;
        const btn = nav.querySelector('.nav-theme');
        if (btn) {
            applyTheme(currentTheme());
            btn.addEventListener('click', () => {
                const next = currentTheme() === 'dark' ? 'light' : 'dark';
                try { localStorage.setItem('theme', next); } catch (e) { /* 无痕模式等 */ }
                applyTheme(next);
            });
        }
        const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 24);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    function renderFooter(profile) {
        const el = document.getElementById('footer');
        if (!el) return;
        el.innerHTML = `<div class="wrap">
            <div><p class="sign">${esc(profile.signoff || '一起做点好玩的东西。')}</p>
                <p class="small">© ${new Date().getFullYear()} ${esc(profile.name)} · AI 资讯每天自动更新 4 次</p></div>
            <nav>${NAV_ITEMS.map(i => `<a href="${href(i.href)}">${i.label}</a>`).join('')}
                ${(profile.links || []).filter(l => isExternal(l.url)).map(l => `<a href="${esc(l.url)}"${target(l.url)}>${esc(l.label)}</a>`).join('')}</nav>
        </div>`;
    }

    function linkButtons(links, cls) {
        return (links || []).map(l => `<a class="btn ${cls}" href="${esc(href(l.url))}"${target(l.url)}>${esc(l.label)}${isExternal(l.url) ? ICON.out : ''}</a>`).join('');
    }

    // ---------- 首页 ----------
    function renderWho(profile) {
        const el = document.getElementById('who');
        if (!el) return;
        el.innerHTML = `
            <img class="avatar" src="${esc(href(profile.avatar))}" alt="${esc(profile.name)}">
            <h1>${esc(profile.name)}</h1>
            <p class="tagline">${esc(profile.tagline)}</p>
            <div class="btns">
                <a class="btn primary" href="${href('projects/')}">看看项目 ${ICON.arrow}</a>
                ${linkButtons(profile.links, 'ghost')}
            </div>`;
    }

    function projectArt(p) {
        const [a, b, c] = ART[hash(p.slug) % ART.length];
        const glyph = Array.from(p.title || '·')[0];
        return `<div class="art" style="background:
                radial-gradient(120% 90% at 100% 0%, ${c}88 0%, transparent 55%),
                radial-gradient(90% 80% at 0% 100%, ${b} 0%, transparent 70%),
                linear-gradient(135deg, ${a}, ${b})">
            ${p.date ? `<span class="badge">${esc(p.date)}</span>` : ''}
            <span class="glyph">${esc(glyph)}</span></div>`;
    }

    function projectCard(p) {
        return `<a class="pcard" href="${href('projects/view.html#' + encodeURIComponent(p.slug))}">
            ${projectArt(p)}
            <div class="body">
                <h3>${esc(p.title)}</h3>
                <p>${esc(p.summary)}</p>
                <div class="tags">${(p.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
            </div></a>`;
    }

    async function loadProjects() {
        const data = await loadJSON('content/projects.json');
        return data.projects || [];
    }

    async function renderHomeProjects() {
        const el = document.getElementById('projects');
        if (!el) return;
        try {
            const projects = (await loadProjects()).slice(0, 5);
            if (projects.length === 1) { el.classList.remove('featured'); el.classList.add('solo'); }
            el.innerHTML = projects.length ? projects.map(projectCard).join('') : '<p class="muted">还没有项目记录。</p>';
        } catch (err) {
            console.error(err);
            el.innerHTML = '<p class="muted">项目列表加载失败。</p>';
        }
    }

    async function renderProjectsPage() {
        const el = document.getElementById('projects');
        const filters = document.getElementById('filters');
        let projects = [];
        try { projects = await loadProjects(); } catch (err) { console.error(err); el.innerHTML = '<p class="muted">项目列表加载失败。</p>'; return; }
        const tags = [...new Set(projects.flatMap(p => p.tags || []))];
        let active = '';
        const draw = () => {
            const shown = active ? projects.filter(p => (p.tags || []).includes(active)) : projects;
            el.classList.toggle('solo', shown.length === 1);
            el.innerHTML = shown.length ? shown.map(projectCard).join('') : '<p class="muted">还没有项目记录。</p>';
            filters.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tag === active));
        };
        if (tags.length > 1) {
            filters.innerHTML = ['', ...tags].map(t => `<button type="button" data-tag="${esc(t)}">${t ? esc(t) : '全部'}</button>`).join('');
            filters.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { active = b.dataset.tag; draw(); } });
        }
        draw();
    }

    async function renderNews() {
        const box = document.getElementById('news');
        const brief = document.getElementById('brief');
        let archive, status = null;
        try {
            [archive, status] = await Promise.all([loadJSON('public/data/latest.json'), loadJSON('public/data/status.json').catch(() => null)]);
        } catch (err) {
            console.error(err);
            if (box) box.innerHTML = `<p class="muted">资讯加载失败，<a href="${href('news/')}">去资讯站看看</a>。</p>`;
            if (brief) brief.innerHTML = '<p class="quote">资讯暂时没加载出来。</p>';
            return;
        }
        const day = Object.keys(archive).sort().reverse()[0];
        const articles = [...(archive[day]?.articles || [])].sort((a, b) => (b.score || 0) - (a.score || 0));
        const [lead, ...rest] = articles;
        const finished = status && (status.finished_at || status.completed_at);
        const when = finished ? new Date(finished).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '';
        const dayLabel = document.getElementById('news-day');
        if (dayLabel && day) dayLabel.textContent = `${day} ${archive[day].week || ''} · 共 ${articles.length} 条${when ? ' · ' + when + ' 更新' : ''}`;
        const cat = a => `<span class="cat" style="--dot:${CAT_COLORS[a.category] || 'var(--accent)'}"><i></i>${esc(a.category)}</span>`;

        if (brief) {
            brief.innerHTML = lead ? `
                <div class="head"><span>今日简报 · ${esc(day)}</span><span class="live"><i></i>${when ? esc(when) + ' 更新' : '自动更新'}</span></div>
                <a class="lead" href="${esc(lead.link)}" target="_blank" rel="noopener">${esc(lead.title)}</a>
                ${lead.comment ? `<p class="quote">“${esc(lead.comment)}”</p>` : ''}
                <a class="more" href="${href('news/')}">今天还有 ${articles.length - 1} 条 →</a>` : '<p class="quote">今天还没有资讯。</p>';
        }
        if (!box) return;
        if (!lead) { box.innerHTML = '<p class="muted">今天还没有资讯。</p>'; return; }
        box.innerHTML = `
            <article class="news-lead">
                ${cat(lead)}
                <h3><a href="${esc(lead.link)}" target="_blank" rel="noopener">${esc(lead.title)}</a></h3>
                ${lead.summary ? `<p class="summary">${esc(lead.summary)}</p>` : ''}
                ${lead.comment ? `<blockquote>${esc(lead.comment)}</blockquote>` : ''}
            </article>
            <ul class="news-list">${rest.slice(0, 4).map(a => `<li>
                ${cat(a)}
                <div><a href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.title)}</a></div>
                ${a.comment ? `<p class="c">${esc(a.comment)}</p>` : ''}
            </li>`).join('') || '<li class="muted">今天就这一条。</li>'}</ul>`;
    }

    // ---------- 关于页 ----------
    function renderAbout(profile) {
        const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
        set('a-name', esc(profile.name));
        set('a-tagline', esc(profile.tagline) + (profile.location ? ' · ' + esc(profile.location) : ''));
        const bio = profile.bio || [];
        set('about', bio.map((p, i) => `<p${i === 0 ? ' class="lede"' : ''}>${esc(p)}</p>`).join(''));
        set('a-aside', `
            <img class="avatar" src="${esc(href(profile.avatar))}" alt="${esc(profile.name)}">
            <div><dt>名字</dt><dd>${esc(profile.name)}</dd></div>
            ${profile.location ? `<div><dt>所在</dt><dd>${esc(profile.location)}</dd></div>` : ''}
            ${(profile.links || []).map((l, i) => `<a class="btn ${i === 0 ? 'solid' : 'line'}" href="${esc(href(l.url))}"${target(l.url)}>${esc(l.label)}</a>`).join('')}`);
    }

    // ---------- 项目记录页 ----------
    async function renderProject() {
        const el = document.getElementById('project');
        const titleEl = document.getElementById('p-title');
        const metaEl = document.getElementById('p-meta');
        const aside = document.getElementById('p-aside');
        const fail = () => { titleEl.textContent = '没有找到这个项目'; el.innerHTML = `<p><a href="${href('projects/')}">回到项目列表</a></p>`; aside.style.display = 'none'; };
        const slug = decodeURIComponent(location.hash.slice(1)) || new URLSearchParams(location.search).get('slug') || '';
        if (!/^[\w\-一-龥]+$/.test(slug)) return fail();
        try {
            const res = await fetch(ROOT + 'content/projects/' + encodeURIComponent(slug) + '.md?v=' + Date.now());
            if (!res.ok) throw new Error('project ' + res.status);
            const { meta, body: text } = parseFrontMatter(await res.text());
            const title = meta.title || slug;
            document.title = title + ' · 美时美刻';
            titleEl.textContent = title;
            metaEl.textContent = meta.summary || '';
            el.innerHTML = window.marked ? window.marked.parse(text) : `<pre>${esc(text)}</pre>`;
            aside.innerHTML = `
                ${meta.date ? `<div><dt>时间</dt><dd>${esc(meta.date)}</dd></div>` : ''}
                ${meta.tags.length ? `<div><dt>用到的东西</dt><dd class="tags">${meta.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</dd></div>` : ''}
                ${meta.link ? `<a class="btn solid" href="${esc(href(meta.link))}"${target(meta.link)}>去看看</a>` : ''}
                ${meta.repo ? `<a class="btn line" href="${esc(meta.repo)}" target="_blank" rel="noopener">查看源码</a>` : ''}`;
        } catch (err) {
            console.error(err);
            fail();
        }
    }

    // ---------- 进场动效 ----------
    function reveal() {
        const items = document.querySelectorAll('.reveal');
        if (!('IntersectionObserver' in window)) { items.forEach(i => i.classList.add('in')); return; }
        const io = new IntersectionObserver(entries => entries.forEach(e => {
            if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        }), { rootMargin: '0px 0px -8% 0px' });
        items.forEach(i => io.observe(i));
    }

    // ---------- 启动 ----------
    async function init() {
        let profile = { name: '美时美刻', links: [] };
        try { profile = await loadJSON('content/profile.json'); } catch (err) { console.error(err); }
        renderNav(profile);
        renderFooter(profile);
        reveal();
        if (PAGE === 'home') {
            renderWho(profile);
            renderHomeProjects();
            renderNews();
        } else if (PAGE === 'projects') {
            renderProjectsPage();
        } else if (PAGE === 'project') {
            renderProject();
            window.addEventListener('hashchange', renderProject);
        } else if (PAGE === 'about') {
            renderAbout(profile);
        }
    }

    init();
})();
