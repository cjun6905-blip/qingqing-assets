(() => {
    'use strict';
    var _a;
    const SCRIPT_ID = typeof getScriptId === 'function' ? getScriptId() : 'cg-helper';
    const SCOPE = { type: 'script', script_id: SCRIPT_ID };
    const ROOT_ID = `cg-helper-root-${SCRIPT_ID}`;
    const STYLE_ID = `cg-helper-style-${SCRIPT_ID}`;
    const ROOT_SELECTOR = `#${cssEscape(ROOT_ID)}`;
    const BUTTON_NAME = 'CG设置';
    const INSERT_MARK = 'cg-helper-image';
    const INSERT_WRAP_MARK = 'cg-helper-image-wrap';
    const PANEL_POS_KEY = `cg-helper-panel-pos-${SCRIPT_ID}`;
    const GALLERY_ID = `cg-helper-gallery-${SCRIPT_ID}`;
    const LIGHTBOX_ID = `cg-helper-lightbox-${SCRIPT_ID}`;
    const GUIDANCE_PROMPT_ID = `cg-helper-guidance-${SCRIPT_ID}`;
    const DIAGNOSTIC_ID = `cg-helper-diagnostic-${SCRIPT_ID}`;
    const SCRIPT_VERSION = '2026.08.01.1';
    const PALETTE = [
        ['#fff7ed', '#9a3412'],
        ['#fef3c7', '#92400e'],
        ['#ecfdf5', '#065f46'],
        ['#e0f2fe', '#075985'],
        ['#eef2ff', '#3730a3'],
        ['#fdf2f8', '#9d174d'],
        ['#f3e8ff', '#6b21a8'],
        ['#f1f5f9', '#334155'],
    ];
    const DEFAULT_TAGS = [
        { type: 'character', name: '主角' },
        { type: 'character', name: '女主' },
        { type: 'character', name: '男主' },
        { type: 'state', name: '日常' },
        { type: 'state', name: '战斗' },
        { type: 'state', name: '受伤' },
        { type: 'state', name: '睡眠' },
        { type: 'state', name: '沐浴' },
        { type: 'state', name: '约会' },
        { type: 'state', name: '开心' },
        { type: 'state', name: '悲伤' },
        { type: 'state', name: '羞涩' },
        { type: 'state', name: '愤怒' },
        { type: 'custom', name: '特写' },
    ];
    let state = loadState();
    let selectedTagIds = new Set();
    let activeClassId = ((_a = state.classes[0]) === null || _a === void 0 ? void 0 : _a.id) || null;
    let activeTagEditId = null;
    let renderTimer = null;
    let galleryOpen = false;
    let galleryClassId = null;
    let galleryTagFilter = new Set();
    let lightboxOpen = false;
    let lightboxClassId = null;
    let lightboxIndex = 0;
    let guidanceInjection = null;
    let modalScrollState = null;
    const diagnosticKeys = new Set();
    const pendingMessageRetries = new Map();
    const MESSAGE_RETRY_DELAYS = [120, 320, 800, 1600, 3000];
    function parentDocument() {
        var _a;
        try {
            return ((_a = window.parent) === null || _a === void 0 ? void 0 : _a.document) || document;
        }
        catch (_) {
            return document;
        }
    }
    function parentWindow() {
        try {
            return window.parent || window;
        }
        catch (_) {
            return window;
        }
    }
    const doc = parentDocument();
    const win = parentWindow();
    function uid(prefix) {
        return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    }
    function cssEscape(value) {
        if (window.CSS && typeof window.CSS.escape === 'function')
            return window.CSS.escape(String(value));
        return String(value).replace(/[^a-zA-Z0-9_-]/g, match => `\\${match.charCodeAt(0).toString(16)} `);
    }
    function clone(value) {
        try {
            return JSON.parse(JSON.stringify(value));
        }
        catch (_) {
            return null;
        }
    }
    function colorFor(index) {
        return PALETTE[index % PALETTE.length];
    }
    function defaultState() {
        return {
            enabled: true,
            autoInsert: true,
            insertMode: 'all',
            matchMode: 'strict',
            imageWidth: 560,
            scanLimit: 30,
            diagnosticPopups: true,
            injectGuidance: false,
            guidanceMode: 'combined',
            tags: DEFAULT_TAGS.map((tag, index) => {
                const [bg, fg] = colorFor(index);
                return { id: uid('tag'), type: tag.type, name: tag.name, bg, fg };
            }),
            classes: [],
        };
    }
    function normalizeState(raw) {
        const base = defaultState();
        const data = raw && typeof raw === 'object' ? raw : {};
        const tags = Array.isArray(data.tags) ? data.tags : base.tags;
        const classes = Array.isArray(data.classes) ? data.classes : [];
        return {
            enabled: data.enabled !== false,
            autoInsert: data.autoInsert !== false,
            insertMode: data.insertMode === 'first' ? 'first' : data.insertMode === 'random' ? 'random' : 'all',
            matchMode: data.matchMode === 'fuzzy' ? 'fuzzy' : 'strict',
            imageWidth: Number.isFinite(Number(data.imageWidth)) ? Math.min(1200, Math.max(160, Number(data.imageWidth))) : 560,
            scanLimit: Number.isFinite(Number(data.scanLimit)) ? Math.min(500, Math.max(1, Math.floor(Number(data.scanLimit)))) : 30,
            diagnosticPopups: data.diagnosticPopups !== false,
            injectGuidance: data.injectGuidance === true,
            guidanceMode: data.guidanceMode === 'grouped' ? 'grouped' : 'combined',
            tags: tags
                .map((tag, index) => {
                const [bg, fg] = colorFor(index);
                return {
                    id: String(tag.id || uid('tag')),
                    type: ['character', 'state', 'custom'].includes(tag.type) ? tag.type : 'custom',
                    name: String(tag.name || '').trim(),
                    bg: /^#[0-9a-f]{6}$/i.test(tag.bg || '') ? tag.bg : bg,
                    fg: /^#[0-9a-f]{6}$/i.test(tag.fg || '') ? tag.fg : fg,
                };
            })
                .filter(tag => tag.name),
            classes: classes
                .map(item => ({
                id: String(item.id || uid('class')),
                name: String(item.name || '未命名CG类').trim() || '未命名CG类',
                tagIds: Array.isArray(item.tagIds) ? item.tagIds.map(String) : [],
                links: Array.isArray(item.links) ? item.links.map(String).map(link => link.trim()).filter(Boolean) : [],
            }))
                .filter(item => item.tagIds.length || item.links.length),
        };
    }
    function loadState() {
        try {
            if (typeof getVariables !== 'function') {
                console.error('[CG脚本] 缺少 getVariables API，无法读取 CG 数据。请更新酒馆助手。');
                return defaultState();
            }
            const raw = getVariables(SCOPE);
            if (!raw || typeof raw !== 'object') {
                console.error('[CG脚本] 未读取到脚本数据。请确认导入时包含 data，或重新导入脚本。');
                return defaultState();
            }
            const normalized = normalizeState(raw);
            if (!normalized.classes.length)
                console.error('[CG脚本] CG 类数据为空，消息标签不会渲染图片。');
            return normalized;
        }
        catch (error) {
            console.error('[CG脚本] 读取设置失败，已使用默认设置。', error);
            return defaultState();
        }
    }
    function saveState() {
        try {
            if (typeof insertOrAssignVariables === 'function')
                insertOrAssignVariables(clone(state), SCOPE);
        }
        catch (error) {
            console.error('[CG脚本] 保存设置失败。', error);
            toast('error', 'CG脚本设置保存失败，请查看控制台。');
        }
        syncOutputGuidance();
    }
    function toast(type, message) {
        try {
            const api = win.toastr || window.toastr;
            if (api && typeof api[type] === 'function')
                api[type](message, 'CG脚本');
        }
        catch (_) { }
    }
    function diagnosticText(type, message, error, context) {
        let lastMessageId = -1;
        try {
            lastMessageId = typeof getLastMessageId === 'function' ? getLastMessageId() : -1;
        }
        catch (_) { }
        const errorText = error ? String(error.stack || error.message || error) : '无';
        const userAgent = win.navigator && win.navigator.userAgent ? win.navigator.userAgent : '未知';
        return [
            `CG 脚本诊断（${type === 'error' ? '错误' : '警告'}）`,
            `版本：${SCRIPT_VERSION}`,
            `消息：${message}`,
            `阶段：${context || '运行时'}`,
            `最新楼层：${lastMessageId}`,
            `异常：${errorText}`,
            `User-Agent：${userAgent}`,
        ].join('\n');
    }
    function showDiagnosticDialog(type, message, error, context) {
        if (state && state.diagnosticPopups === false)
            return;
        try {
            const hostDocument = parentDocument();
            if (!hostDocument || !hostDocument.body)
                return;
            const old = hostDocument.getElementById(DIAGNOSTIC_ID);
            if (old)
                old.remove();
            const text = diagnosticText(type, message, error, context);
            const overlay = hostDocument.createElement('div');
            overlay.id = DIAGNOSTIC_ID;
            overlay.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:rgba(0,0,0,.72);font-family:Arial,Microsoft YaHei,sans-serif;';
            const box = hostDocument.createElement('div');
            box.style.cssText = 'width:100%;max-width:620px;max-height:85vh;overflow:auto;box-sizing:border-box;border:1px solid rgba(248,113,113,.65);border-radius:14px;background:#111827;color:#f8fafc;padding:18px;box-shadow:0 24px 80px rgba(0,0,0,.65);';
            const title = hostDocument.createElement('div');
            title.textContent = type === 'error' ? 'CG 脚本发生错误' : 'CG 脚本兼容性警告';
            title.style.cssText = 'font-size:17px;font-weight:700;color:#fca5a5;margin-bottom:10px;';
            const summary = hostDocument.createElement('div');
            summary.textContent = message;
            summary.style.cssText = 'font-size:14px;line-height:1.65;margin-bottom:12px;word-break:break-word;';
            const details = hostDocument.createElement('pre');
            details.textContent = text;
            details.style.cssText = 'margin:0 0 14px;padding:12px;border-radius:10px;background:#020617;color:#cbd5e1;font-size:12px;line-height:1.55;white-space:pre-wrap;word-break:break-word;user-select:text;';
            const actions = hostDocument.createElement('div');
            actions.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;';
            const copy = hostDocument.createElement('button');
            copy.type = 'button';
            copy.textContent = '复制诊断';
            copy.style.cssText = 'border:1px solid #475569;border-radius:9px;background:#1e293b;color:#f8fafc;padding:8px 14px;font-size:13px;';
            copy.onclick = function () {
                try {
                    if (win.navigator && win.navigator.clipboard && typeof win.navigator.clipboard.writeText === 'function')
                        win.navigator.clipboard.writeText(text);
                    else {
                        const area = hostDocument.createElement('textarea');
                        area.value = text;
                        hostDocument.body.appendChild(area);
                        area.select();
                        hostDocument.execCommand('copy');
                        area.remove();
                    }
                    copy.textContent = '已复制';
                }
                catch (_) {
                    copy.textContent = '复制失败';
                }
            };
            const close = hostDocument.createElement('button');
            close.type = 'button';
            close.textContent = '关闭';
            close.style.cssText = 'border:0;border-radius:9px;background:#dc2626;color:white;padding:8px 18px;font-size:13px;font-weight:700;';
            close.onclick = function () { overlay.remove(); };
            actions.appendChild(copy);
            actions.appendChild(close);
            box.appendChild(title);
            box.appendChild(summary);
            box.appendChild(details);
            box.appendChild(actions);
            overlay.appendChild(box);
            hostDocument.body.appendChild(overlay);
        }
        catch (dialogError) {
            try {
                if (typeof window.alert === 'function')
                    window.alert(diagnosticText(type, message, error || dialogError, context));
            }
            catch (_) { }
        }
    }
    function reportDiagnosticOnce(key, type, message, error, context) {
        if (diagnosticKeys.has(key))
            return;
        diagnosticKeys.add(key);
        const method = type === 'error' ? 'error' : 'warn';
        console[method](`[CG脚本] ${message}`, error || '');
        if (state && state.diagnosticPopups !== false) {
            toast(type === 'error' ? 'error' : 'warning', message);
            showDiagnosticDialog(type, message, error, context);
        }
    }
    function replaceAllText(value, search, replacement) {
        return String(value).split(search).join(replacement);
    }
    function escapeHtml(value) {
        let output = String(value == null ? '' : value);
        output = replaceAllText(output, '&', '&amp;');
        output = replaceAllText(output, '<', '&lt;');
        output = replaceAllText(output, '>', '&gt;');
        output = replaceAllText(output, '"', '&quot;');
        return replaceAllText(output, "'", '&#39;');
    }
    function escapeAttribute(value) {
        return replaceAllText(escapeHtml(value), '`', '&#96;');
    }
    function tagTypeName(type) {
        return { character: '角色', state: '状态', custom: '自定义' }[type] || '自定义';
    }
    function formatTagBlock(tagNames) {
        return `（${tagNames.map(name => `[${name}]`).join('')}）`;
    }
    function recognizedTagBlocks() {
        const seen = new Set();
        return state.classes
            .filter(item => item.links.length)
            .map(item => ({
            tags: item.tagIds.map(id => state.tags.find(tag => tag.id === id)).filter(Boolean),
        }))
            .filter(item => item.tags.length)
            .filter(item => {
            const key = item.tags.map(tag => tag.name).join('\u0000');
            if (seen.has(key))
                return false;
            seen.add(key);
            return true;
        });
    }
    function buildGuidanceRules(tagBlocks) {
        return [
            '# CG标签插入规则',
            '',
            '## 标签格式',
            '（[角色名][状态]）',
            '',
            '格式要求：',
            '- 外层必须使用中文全角圆括号（）。',
            '- 内层必须使用半角方括号[]。',
            '- 角色名与状态之间不得有空格或分隔符。',
            '- 禁止使用半角圆括号或改写下方列出的标签。',
            `- 正确：${tagBlocks.length ? formatTagBlock(tagBlocks[0].tags.map(tag => tag.name)) : '（[角色名][状态]）'}`,
            '- 错误：(角色名+状态)、（角色名/状态）、[角色名][状态]',
            '',
        ];
    }
    function buildInsertionRules() {
        return [
            '',
            '## 插入规则',
            '1. 场景匹配：根据角色当前情绪或动作，选择最匹配的标签插入。',
            '2. 插入位置：紧跟描写该情绪或动作的句子之后，自然嵌入叙事中。不得在正文开头或结尾集中堆放。',
            '3. 频率控制：每段正文中每个角色插入 1 至 3 个标签。角色不在场时不得插入。',
            '4. 状态优先级：同时包含情绪和动作时，优先匹配当前描写焦点。',
            '5. 禁止重复：同一标签在同一段回复中不得出现超过 1 次。',
            '6. 角色专属：每个角色只能使用其名下的标签，严禁跨角色使用。',
            '7. 多角色共存时，各角色独立插入对应标签，并分别计算频率上限。',
            '8. 仅在正文中输出标签；不要解释标签规则、标签列表或插入原因。',
        ];
    }
    function buildOutputGuidance() {
        const tagBlocks = recognizedTagBlocks();
        const tagList = tagBlocks.map(item => formatTagBlock(item.tags.map(tag => tag.name)));
        return [
            ...buildGuidanceRules(tagBlocks),
            '## 可识别组合标签',
            tagList.length ? tagList.join('\n') : '暂无可识别标签。请先为 CG 类添加标签和图片链接。',
            ...buildInsertionRules(),
        ].join('\n');
    }
    function buildGroupedOutputGuidance() {
        const tagBlocks = recognizedTagBlocks();
        const characterGroups = new Map();
        const otherBlocks = [];
        tagBlocks.forEach(item => {
            const characters = item.tags.filter(tag => tag.type === 'character');
            if (characters.length === 1) {
                const character = characters[0];
                const states = item.tags.filter(tag => tag.id !== character.id).map(tag => tag.name);
                const entries = characterGroups.get(character.name) || [];
                entries.push({ state: states.join('、') || '默认', tag: formatTagBlock(item.tags.map(tag => tag.name)) });
                characterGroups.set(character.name, entries);
            }
            else {
                otherBlocks.push(formatTagBlock(item.tags.map(tag => tag.name)));
            }
        });
        const tagList = [];
        characterGroups.forEach((entries, character) => {
            tagList.push(`### ${character}`, '| 状态 | 标签 |', '|------|------|', ...entries.map(entry => `| ${entry.state} | ${entry.tag} |`), '');
        });
        if (otherBlocks.length)
            tagList.push('### 其他组合标签', ...otherBlocks, '');
        return [
            ...buildGuidanceRules(tagBlocks),
            '## 按角色合并的标签列表',
            tagList.length ? tagList.join('\n').replace(/\s+$/, '') : '暂无可识别标签。请先为 CG 类添加标签和图片链接。',
            ...buildInsertionRules(),
        ].join('\n');
    }
    function syncOutputGuidance() {
        var _a;
        const guidance = buildOutputGuidance();
        const groupedGuidance = buildGroupedOutputGuidance();
        const preview = doc.querySelector(`${ROOT_SELECTOR} [data-field="output-guidance"]`);
        if (preview)
            preview.value = guidance;
        const groupedPreview = doc.querySelector(`${ROOT_SELECTOR} [data-field="grouped-output-guidance"]`);
        if (groupedPreview)
            groupedPreview.value = groupedGuidance;
        try {
            (_a = guidanceInjection === null || guidanceInjection === void 0 ? void 0 : guidanceInjection.uninject) === null || _a === void 0 ? void 0 : _a.call(guidanceInjection);
            guidanceInjection = null;
            if (!state.injectGuidance || typeof injectPrompts !== 'function')
                return;
            const content = state.guidanceMode === 'grouped' ? groupedGuidance : guidance;
            guidanceInjection = injectPrompts([
                {
                    id: GUIDANCE_PROMPT_ID,
                    position: 'in_chat',
                    depth: 0,
                    role: 'system',
                    content,
                    filter: () => state.enabled && state.injectGuidance && recognizedTagBlocks().length > 0,
                },
            ]);
        }
        catch (error) {
            console.warn('[CG脚本] 同步输出指导失败。', error);
        }
    }
    async function copyOutputGuidance(grouped = false) {
        var _a, _b;
        const guidance = grouped ? buildGroupedOutputGuidance() : buildOutputGuidance();
        try {
            await ((_b = (_a = win.navigator) === null || _a === void 0 ? void 0 : _a.clipboard) === null || _b === void 0 ? void 0 : _b.writeText(guidance));
            toast('success', grouped ? '角色合并版指导已复制。' : '组合逐条版指导已复制。');
        }
        catch (_) {
            const field = grouped ? 'grouped-output-guidance' : 'output-guidance';
            const textarea = doc.querySelector(`${ROOT_SELECTOR} [data-field="${field}"]`);
            textarea === null || textarea === void 0 ? void 0 : textarea.focus();
            textarea === null || textarea === void 0 ? void 0 : textarea.select();
            try {
                if (doc.execCommand('copy'))
                    toast('success', grouped ? '角色合并版指导已复制。' : '组合逐条版指导已复制。');
                else
                    toast('warning', '复制失败，请手动复制指导内容。');
            }
            catch (_) {
                toast('warning', '复制失败，请手动复制指导内容。');
            }
        }
    }
    function removeOwnedElements() {
        var _a, _b, _c, _d;
        (_a = doc.getElementById(ROOT_ID)) === null || _a === void 0 ? void 0 : _a.remove();
        (_b = doc.getElementById(STYLE_ID)) === null || _b === void 0 ? void 0 : _b.remove();
        (_c = doc.getElementById(GALLERY_ID)) === null || _c === void 0 ? void 0 : _c.remove();
        (_d = doc.getElementById(LIGHTBOX_ID)) === null || _d === void 0 ? void 0 : _d.remove();
    }
    function readPanelPosition() {
        var _a;
        try {
            const raw = (_a = win.localStorage) === null || _a === void 0 ? void 0 : _a.getItem(PANEL_POS_KEY);
            if (!raw)
                return null;
            const pos = JSON.parse(raw);
            if (!Number.isFinite(pos.left) || !Number.isFinite(pos.top))
                return null;
            return pos;
        }
        catch (_) {
            return null;
        }
    }
    function savePanelPosition(left, top) {
        var _a;
        try {
            (_a = win.localStorage) === null || _a === void 0 ? void 0 : _a.setItem(PANEL_POS_KEY, JSON.stringify({ left, top }));
        }
        catch (_) { }
    }
    function clampPanelPosition(panel, left, top) {
        const rect = panel.getBoundingClientRect();
        const maxLeft = Math.max(8, win.innerWidth - rect.width - 8);
        const maxTop = Math.max(8, win.innerHeight - rect.height - 8);
        return {
            left: Math.min(Math.max(8, left), maxLeft),
            top: Math.min(Math.max(8, top), maxTop),
        };
    }
    function applyPanelPosition(panel, left, top) {
        const pos = clampPanelPosition(panel, left, top);
        panel.style.left = `${pos.left}px`;
        panel.style.top = `${pos.top}px`;
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
        return pos;
    }
    function restorePanelPosition() {
        const panel = doc.querySelector(`${ROOT_SELECTOR} .cg-panel`);
        if (!panel)
            return;
        const saved = readPanelPosition();
        if (saved)
            applyPanelPosition(panel, saved.left, saved.top);
    }
    function ensureStyle() {
        var _a;
        (_a = doc.getElementById(STYLE_ID)) === null || _a === void 0 ? void 0 : _a.remove();
        const style = doc.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
      @keyframes cgHelperFlow{0%{background-position:0% 50%}100%{background-position:200% 50%}}
      @keyframes cgHelperPulse{0%,100%{opacity:1;box-shadow:0 0 0 0 rgba(34,211,238,.55)}50%{opacity:.55;box-shadow:0 0 0 6px rgba(34,211,238,0)}}
      @keyframes cgHelperIn{from{opacity:0;transform:translateY(12px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
      @keyframes cgHelperFadeIn{from{opacity:0}to{opacity:1}}
      @keyframes cgHelperSheen{0%{transform:translateX(-150%) skewX(-18deg)}100%{transform:translateX(350%) skewX(-18deg)}}

      ${ROOT_SELECTOR} .cg-panel{position:fixed;right:28px;bottom:88px;z-index:10050;width:min(920px,calc(100vw - 32px));max-height:min(760px,calc(100vh - 120px));display:none;overflow:hidden;border:1px solid rgba(148,163,184,.18);border-radius:18px;background:linear-gradient(170deg,rgba(17,23,36,.97) 0%,rgba(11,15,25,.98) 100%);backdrop-filter:blur(18px);box-shadow:0 32px 90px rgba(0,0,0,.55),0 0 0 1px rgba(56,189,248,.06),inset 0 1px 0 rgba(255,255,255,.05);color:#dbe4f0;font-family:"Microsoft YaHei",Arial,sans-serif;}
      ${ROOT_SELECTOR} .cg-panel::before{content:"";position:absolute;top:0;left:0;right:0;height:2px;z-index:2;background:linear-gradient(90deg,transparent 0%,rgba(56,189,248,.1) 18%,#38bdf8 42%,#5eead4 52%,#38bdf8 62%,rgba(56,189,248,.1) 82%,transparent 100%);background-size:200% 100%;animation:cgHelperFlow 3.2s linear infinite;pointer-events:none;}
      ${ROOT_SELECTOR}.cg-open .cg-panel{display:flex;flex-direction:column;animation:cgHelperIn .32s cubic-bezier(.21,1.02,.47,1) both;}
      ${ROOT_SELECTOR} *::-webkit-scrollbar{width:8px;height:8px;}
      ${ROOT_SELECTOR} *::-webkit-scrollbar-track{background:transparent;}
      ${ROOT_SELECTOR} *::-webkit-scrollbar-thumb{background:rgba(148,163,184,.22);border-radius:8px;}
      ${ROOT_SELECTOR} *::-webkit-scrollbar-thumb:hover{background:rgba(148,163,184,.38);}
      ${ROOT_SELECTOR} .cg-head{position:relative;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px 18px 13px;border-bottom:1px solid rgba(148,163,184,.14);background:rgba(255,255,255,.025);cursor:grab;user-select:none;touch-action:none;}
      ${ROOT_SELECTOR}.cg-dragging .cg-head{cursor:grabbing;}
      ${ROOT_SELECTOR} .cg-title{display:flex;align-items:center;gap:9px;font-size:16px;font-weight:700;letter-spacing:.03em;background:linear-gradient(90deg,#e8eef7 0%,#7dd3fc 35%,#5eead4 50%,#7dd3fc 65%,#e8eef7 100%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#e8eef7;animation:cgHelperFlow 5s linear infinite;}
      ${ROOT_SELECTOR} .cg-dot{flex:none;width:8px;height:8px;border-radius:999px;background:#22d3ee;animation:cgHelperPulse 2.2s ease-in-out infinite;}
      ${ROOT_SELECTOR} .cg-subtitle{margin-top:4px;font-size:11.5px;color:#7c8aa0;letter-spacing:.01em;}
      ${ROOT_SELECTOR} .cg-close{flex:none;border:1px solid rgba(148,163,184,.2);border-radius:999px;background:rgba(255,255,255,.04);color:#9fb0c7;width:32px;height:32px;cursor:pointer;font-size:17px;line-height:30px;transition:all .18s ease;}
      ${ROOT_SELECTOR} .cg-close:hover{background:rgba(244,63,94,.14);border-color:rgba(244,63,94,.4);color:#fda4af;transform:rotate(90deg);}
      ${ROOT_SELECTOR} .cg-body{display:grid;grid-template-columns:1fr 1.15fr;gap:12px;padding:14px;overflow:auto;}
      ${ROOT_SELECTOR} .cg-card{min-width:0;border:1px solid rgba(148,163,184,.13);border-radius:14px;background:rgba(255,255,255,.028);padding:14px;transition:border-color .2s ease;}
      ${ROOT_SELECTOR} .cg-card:hover{border-color:rgba(94,234,212,.22);}
      ${ROOT_SELECTOR} .cg-card h3{margin:0 0 11px;font-size:12px;font-weight:600;color:#93a5bd;letter-spacing:.12em;display:flex;align-items:center;justify-content:space-between;text-transform:uppercase;}
      ${ROOT_SELECTOR} .cg-card h3::before{content:"";display:inline-block;width:3px;height:12px;margin-right:8px;border-radius:2px;background:linear-gradient(180deg,#38bdf8,#5eead4);vertical-align:-2px;}
      ${ROOT_SELECTOR} .cg-card h3 span{display:inline-flex;align-items:center;}
      ${ROOT_SELECTOR} .cg-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;}
      ${ROOT_SELECTOR} .cg-row-nowrap{display:flex;gap:8px;align-items:center;margin-bottom:10px;}
      ${ROOT_SELECTOR} .cg-row label,${ROOT_SELECTOR} .cg-row-nowrap label{font-size:12px;color:#8b9bb3;white-space:nowrap;}
      ${ROOT_SELECTOR} input,${ROOT_SELECTOR} select,${ROOT_SELECTOR} textarea{border:1px solid rgba(148,163,184,.2);border-radius:10px;background:#0b111d !important;color:#eaf1fb !important;-webkit-text-fill-color:#eaf1fb !important;caret-color:#5eead4;padding:7px 10px;font-size:13px;outline:none;min-width:0;transition:border-color .18s ease,box-shadow .18s ease;}
      ${ROOT_SELECTOR} input::placeholder,${ROOT_SELECTOR} textarea::placeholder{color:#7386a0 !important;-webkit-text-fill-color:#7386a0 !important;opacity:1;}
      ${ROOT_SELECTOR} input:focus,${ROOT_SELECTOR} select:focus,${ROOT_SELECTOR} textarea:focus{border-color:rgba(56,189,248,.65);box-shadow:0 0 0 3px rgba(56,189,248,.14),0 0 18px rgba(56,189,248,.1);}
      ${ROOT_SELECTOR} select option{background:#101623 !important;color:#eaf1fb !important;-webkit-text-fill-color:#eaf1fb !important;}
      ${ROOT_SELECTOR} input[type="color"]{padding:3px;width:34px;height:32px;cursor:pointer;background:rgba(8,12,20,.72) !important;}
      ${ROOT_SELECTOR} input[type="checkbox"]{accent-color:#22d3ee;width:15px;height:15px;cursor:pointer;}
      ${ROOT_SELECTOR} textarea{width:100%;min-height:170px;resize:vertical;line-height:1.55;font-family:Consolas,Menlo,"Microsoft YaHei",monospace;font-size:12px;}
      ${ROOT_SELECTOR} .cg-input-grow{flex:1;}
      ${ROOT_SELECTOR} .cg-btn{position:relative;overflow:hidden;border:1px solid rgba(148,163,184,.2);border-radius:10px;background:rgba(255,255,255,.05);color:#cdd9e8;padding:7px 13px;font-size:13px;cursor:pointer;transition:all .18s ease;}
      ${ROOT_SELECTOR} .cg-btn:hover{transform:translateY(-1px);border-color:rgba(148,163,184,.4);background:rgba(255,255,255,.09);}
      ${ROOT_SELECTOR} .cg-btn:active{transform:translateY(0);}
      ${ROOT_SELECTOR} .cg-btn-primary{border:0;background:linear-gradient(135deg,#0284c7 0%,#0891b2 55%,#0d9488 100%);color:#f0fdff;font-weight:600;box-shadow:0 4px 16px rgba(8,145,178,.32);}
      ${ROOT_SELECTOR} .cg-btn-primary::after{content:"";position:absolute;top:0;bottom:0;left:0;width:45%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.32),transparent);animation:cgHelperSheen 3.4s ease-in-out infinite;pointer-events:none;}
      ${ROOT_SELECTOR} .cg-btn-primary:hover{box-shadow:0 6px 22px rgba(8,145,178,.5);}
      ${ROOT_SELECTOR} .cg-btn-warn{background:rgba(244,63,94,.09);border-color:rgba(244,63,94,.35);color:#fb8ba0;}
      ${ROOT_SELECTOR} .cg-btn-warn:hover{background:rgba(244,63,94,.18);border-color:rgba(244,63,94,.55);}
      ${ROOT_SELECTOR} .cg-btn-light{background:rgba(148,163,184,.12);color:#cdd9e8;}
      ${ROOT_SELECTOR} label.cg-switch{position:relative;display:inline-flex;align-items:center;gap:9px;font-size:13px;color:#8b9bb3;cursor:pointer;user-select:none;padding:4px 10px 4px 4px;border:1px solid rgba(148,163,184,.16);border-radius:999px;background:rgba(255,255,255,.03);transition:border-color .2s ease,background .2s ease,color .2s ease;}
      ${ROOT_SELECTOR} label.cg-switch:hover{border-color:rgba(148,163,184,.32);background:rgba(255,255,255,.06);}
      ${ROOT_SELECTOR} label.cg-switch input[type="checkbox"]{position:absolute;opacity:0;width:0;height:0;margin:0;padding:0;border:0;pointer-events:none;}
      ${ROOT_SELECTOR} .cg-track{position:relative;flex:none;display:block;width:40px;height:22px;border-radius:999px;background:#3a4457;border:1px solid rgba(148,163,184,.3);box-shadow:inset 0 1px 3px rgba(0,0,0,.45);transition:background .22s ease,border-color .22s ease,box-shadow .22s ease;}
      ${ROOT_SELECTOR} .cg-thumb{position:absolute;top:50%;left:2px;width:16px;height:16px;margin-top:-8px;border-radius:50%;background:#e6edf7;box-shadow:0 1px 3px rgba(0,0,0,.5);transition:transform .22s cubic-bezier(.4,.900,.35,1.2),background .22s ease;}
      ${ROOT_SELECTOR} label.cg-switch input[type="checkbox"]:checked ~ .cg-track{background:linear-gradient(135deg,#0891b2,#0d9488);border-color:rgba(34,211,238,.75);box-shadow:inset 0 1px 2px rgba(0,0,0,.25),0 0 12px rgba(34,211,238,.45);}
      ${ROOT_SELECTOR} label.cg-switch input[type="checkbox"]:checked ~ .cg-track .cg-thumb{transform:translateX(18px);background:#ffffff;}
      ${ROOT_SELECTOR} label.cg-switch input[type="checkbox"]:checked ~ .cg-switch-text{color:#7fe6dd;font-weight:600;text-shadow:0 0 10px rgba(94,234,212,.35);}
      ${ROOT_SELECTOR} label.cg-switch input[type="checkbox"]:focus-visible ~ .cg-track{box-shadow:0 0 0 3px rgba(56,189,248,.3);}
      ${ROOT_SELECTOR} .cg-switch-text{white-space:nowrap;transition:color .2s ease,text-shadow .2s ease;}
      ${ROOT_SELECTOR} .cg-chip-wrap{display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start;max-height:230px;overflow:auto;padding:4px 2px;}
      ${ROOT_SELECTOR} .cg-chip{border:1px solid transparent;border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;transition:transform .15s ease,box-shadow .15s ease,filter .15s ease;filter:saturate(.92);}
      ${ROOT_SELECTOR} .cg-chip:hover{transform:translateY(-1px);filter:saturate(1.05);}
      ${ROOT_SELECTOR} .cg-chip.cg-selected{box-shadow:0 0 0 2px #0b0f19,0 0 0 4px #22d3ee,0 0 16px rgba(34,211,238,.45);filter:saturate(1.05);}
      ${ROOT_SELECTOR} .cg-chip small{opacity:.68;font-weight:600;margin-left:5px;font-size:11px;}
      ${ROOT_SELECTOR} .cg-list{display:flex;flex-direction:column;gap:8px;max-height:280px;overflow:auto;padding-right:3px;}
      ${ROOT_SELECTOR} .cg-item{position:relative;border:1px solid rgba(148,163,184,.14);border-radius:12px;background:rgba(255,255,255,.03);padding:10px 12px;cursor:pointer;transition:all .18s ease;}
      ${ROOT_SELECTOR} .cg-item:hover{border-color:rgba(56,189,248,.35);background:rgba(56,189,248,.05);}
      ${ROOT_SELECTOR} .cg-item.cg-active{border-color:rgba(56,189,248,.55);background:linear-gradient(135deg,rgba(56,189,248,.1),rgba(94,234,212,.06));box-shadow:0 0 20px rgba(56,189,248,.1);}
      ${ROOT_SELECTOR} .cg-item.cg-active::before{content:"";position:absolute;left:0;top:9px;bottom:9px;width:3px;border-radius:0 3px 3px 0;background:linear-gradient(180deg,#38bdf8,#5eead4);}
      ${ROOT_SELECTOR} .cg-item-title{font-weight:700;color:#e8eef7;font-size:13px;margin-bottom:4px;}
      ${ROOT_SELECTOR} .cg-item-meta{font-size:11.5px;color:#7c8aa0;line-height:1.5;}
      ${ROOT_SELECTOR} .cg-help{font-size:11.5px;color:#71809a;line-height:1.6;margin:7px 0 0;}
      ${ROOT_SELECTOR} .cg-help b{color:#9fd7f5;font-weight:600;}
      ${ROOT_SELECTOR} .cg-footer{padding:12px 16px;border-top:1px solid rgba(148,163,184,.14);display:flex;justify-content:space-between;gap:10px;align-items:center;background:rgba(255,255,255,.02);}
      ${ROOT_SELECTOR} .cg-preview{margin-top:2px;margin-bottom:10px;padding:9px 12px;border:1px dashed rgba(94,234,212,.3);border-radius:10px;background:rgba(94,234,212,.05);color:#8fe6d6;font-size:12px;line-height:1.55;}
      ${ROOT_SELECTOR} .cg-guidance{min-height:250px;font-size:12px;line-height:1.6;white-space:pre;}
      .${INSERT_WRAP_MARK}{display:flex!important;justify-content:center!important;align-items:center!important;width:100%!important;max-width:100%!important;margin:12px 0!important;padding:0!important;float:none!important;clear:both!important;text-align:center!important;box-sizing:border-box!important;}
      .${INSERT_MARK}{display:block!important;float:none!important;position:static!important;left:auto!important;right:auto!important;max-width:100%!important;height:auto!important;margin:0 auto!important;border-radius:14px;box-shadow:0 12px 32px rgba(2,6,23,.35);object-fit:contain!important;}
      #${GALLERY_ID}{position:fixed;top:0;right:0;bottom:0;left:0;inset:0;width:100%;height:100%;width:100vw;height:100vh;z-index:10060;display:none;box-sizing:border-box;overflow:hidden;font-family:"Microsoft YaHei",Arial,sans-serif;isolation:isolate;}
      #${GALLERY_ID}.cg-open{display:flex;flex-direction:column;align-items:center;justify-content:center;}
      #${GALLERY_ID} *::-webkit-scrollbar{width:8px;height:8px;}
      #${GALLERY_ID} *::-webkit-scrollbar-track{background:transparent;}
      #${GALLERY_ID} *::-webkit-scrollbar-thumb{background:rgba(148,163,184,.22);border-radius:8px;}
      #${GALLERY_ID} .cg-gv-backdrop{position:absolute;top:0;right:0;bottom:0;left:0;inset:0;width:100%;height:100%;background:rgba(2,6,15,.7);backdrop-filter:blur(6px);animation:cgHelperFadeIn .22s ease both;}
      #${GALLERY_ID} .cg-gv-box{position:relative;z-index:1;margin:16px;width:calc(100% - 32px);max-width:1080px;height:calc(100% - 32px);max-height:720px;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;border:1px solid rgba(148,163,184,.18);border-radius:18px;background:linear-gradient(170deg,rgba(17,23,36,.98) 0%,rgba(11,15,25,.99) 100%);box-shadow:0 36px 100px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.05);color:#dbe4f0;animation:cgHelperIn .32s cubic-bezier(.21,1.02,.47,1) both;}
      #${GALLERY_ID} .cg-gv-box::before{content:"";position:absolute;top:0;left:0;right:0;height:2px;z-index:2;background:linear-gradient(90deg,transparent 0%,rgba(56,189,248,.1) 18%,#38bdf8 42%,#5eead4 52%,#38bdf8 62%,rgba(56,189,248,.1) 82%,transparent 100%);background-size:200% 100%;animation:cgHelperFlow 3.2s linear infinite;pointer-events:none;}
      #${GALLERY_ID} .cg-gv-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid rgba(148,163,184,.14);background:rgba(255,255,255,.025);}
      #${GALLERY_ID} .cg-gv-title{font-size:15px;font-weight:700;letter-spacing:.03em;background:linear-gradient(90deg,#e8eef7 0%,#7dd3fc 35%,#5eead4 50%,#7dd3fc 65%,#e8eef7 100%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#e8eef7;animation:cgHelperFlow 5s linear infinite;}
      #${GALLERY_ID} .cg-gv-close{border:1px solid rgba(148,163,184,.2);border-radius:999px;background:rgba(255,255,255,.04);color:#9fb0c7;width:32px;height:32px;cursor:pointer;font-size:17px;line-height:30px;transition:all .18s ease;}
      #${GALLERY_ID} .cg-gv-close:hover{background:rgba(244,63,94,.14);border-color:rgba(244,63,94,.4);color:#fda4af;transform:rotate(90deg);}
      #${GALLERY_ID} .cg-gv-body{flex:1;display:grid;grid-template-columns:230px minmax(0,1fr);min-width:0;min-height:0;overflow:hidden;}
      #${GALLERY_ID} .cg-gv-side{min-width:0;min-height:0;border-right:1px solid rgba(148,163,184,.12);overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:10px;background:rgba(255,255,255,.015);}
      #${GALLERY_ID} .cg-gv-main{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;}
      #${GALLERY_ID} .cg-gv-filter{display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px;border-bottom:1px solid rgba(148,163,184,.1);overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;max-height:96px;}
      #${GALLERY_ID} .cg-gv-chip{border:1px solid transparent;border-radius:999px;padding:4px 11px;font-size:12px;font-weight:700;cursor:pointer;transition:transform .15s ease,box-shadow .15s ease,filter .15s ease;filter:saturate(.92);}
      #${GALLERY_ID} .cg-gv-chip:hover{transform:translateY(-1px);filter:saturate(1.05);}
      #${GALLERY_ID} .cg-gv-chip.cg-selected{box-shadow:0 0 0 2px #0b0f19,0 0 0 4px #22d3ee,0 0 14px rgba(34,211,238,.45);filter:saturate(1.05);}
      #${GALLERY_ID} .cg-gv-grid{flex:1;min-width:0;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;align-content:start;}
      #${GALLERY_ID} .cg-gv-side-item{position:relative;border:1px solid rgba(148,163,184,.14);border-radius:12px;background:rgba(255,255,255,.03);padding:9px 11px;margin-bottom:8px;cursor:pointer;transition:all .18s ease;}
      #${GALLERY_ID} .cg-gv-side-item:hover{border-color:rgba(56,189,248,.35);background:rgba(56,189,248,.05);}
      #${GALLERY_ID} .cg-gv-side-item.cg-active{border-color:rgba(56,189,248,.55);background:linear-gradient(135deg,rgba(56,189,248,.1),rgba(94,234,212,.06));box-shadow:0 0 18px rgba(56,189,248,.1);}
      #${GALLERY_ID} .cg-gv-side-item.cg-active::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:3px;border-radius:0 3px 3px 0;background:linear-gradient(180deg,#38bdf8,#5eead4);}
      #${GALLERY_ID} .cg-gv-side-title{font-weight:700;color:#e8eef7;font-size:12.5px;margin-bottom:3px;}
      #${GALLERY_ID} .cg-gv-side-meta{font-size:11px;color:#7c8aa0;}
      #${GALLERY_ID} .cg-gv-thumb{position:relative;border:1px solid rgba(148,163,184,.12);border-radius:12px;overflow:hidden;cursor:zoom-in;background:rgba(255,255,255,.03);aspect-ratio:3/4;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease;}
      #${GALLERY_ID} .cg-gv-thumb:hover{transform:translateY(-3px);border-color:rgba(56,189,248,.45);box-shadow:0 12px 30px rgba(2,6,15,.5),0 0 20px rgba(56,189,248,.15);}
      #${GALLERY_ID} .cg-gv-thumb img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .25s ease;}
      #${GALLERY_ID} .cg-gv-thumb:hover img{transform:scale(1.06);}
      #${GALLERY_ID} .cg-gv-thumb-num{position:absolute;left:7px;top:7px;background:rgba(2,6,15,.68);border:1px solid rgba(148,163,184,.25);color:#cdd9e8;font-size:10.5px;padding:1px 8px;border-radius:999px;backdrop-filter:blur(4px);}
      #${GALLERY_ID} .cg-gv-empty{padding:36px;text-align:center;color:#71809a;font-size:13px;}
      #${LIGHTBOX_ID}{position:fixed;top:0;right:0;bottom:0;left:0;inset:0;width:100%;height:100%;width:100vw;height:100vh;z-index:10070;display:none;align-items:center;justify-content:center;box-sizing:border-box;overflow:hidden;background:rgba(2,6,15,.9);backdrop-filter:blur(8px);}
      #${LIGHTBOX_ID}.cg-open{display:flex;animation:cgHelperFadeIn .2s ease both;}
      #${LIGHTBOX_ID} img{display:block;max-width:calc(100% - 96px);max-height:calc(100% - 112px);object-fit:contain;border-radius:12px;box-shadow:0 24px 80px rgba(0,0,0,.7),0 0 0 1px rgba(148,163,184,.15);user-select:none;-webkit-user-drag:none;}
      #${LIGHTBOX_ID} .cg-lb-close{position:fixed;right:22px;top:18px;border:1px solid rgba(148,163,184,.25);border-radius:999px;background:rgba(255,255,255,.08);color:#e8eef7;width:44px;height:44px;cursor:pointer;font-size:21px;line-height:42px;backdrop-filter:blur(8px);transition:all .18s ease;}
      #${LIGHTBOX_ID} .cg-lb-close:hover{background:rgba(244,63,94,.2);border-color:rgba(244,63,94,.5);transform:rotate(90deg);}
      #${LIGHTBOX_ID} .cg-lb-nav{position:fixed;top:50%;transform:translateY(-50%);border:1px solid rgba(148,163,184,.25);border-radius:999px;background:rgba(255,255,255,.07);color:#e8eef7;width:52px;height:52px;cursor:pointer;font-size:26px;line-height:50px;backdrop-filter:blur(8px);transition:background .18s ease,border-color .18s ease,box-shadow .18s ease;}
      #${LIGHTBOX_ID} .cg-lb-nav:hover{background:rgba(56,189,248,.18);border-color:rgba(56,189,248,.5);box-shadow:0 0 20px rgba(56,189,248,.25);}
      #${LIGHTBOX_ID} .cg-lb-prev{left:22px;}
      #${LIGHTBOX_ID} .cg-lb-next{right:22px;}
      #${LIGHTBOX_ID} .cg-lb-bar{position:fixed;left:0;right:0;bottom:0;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;color:#dbe4f0;font-size:13px;background:linear-gradient(0deg,rgba(2,6,15,.75),transparent);}
      #${LIGHTBOX_ID} .cg-lb-bar small{opacity:.75;font-variant-numeric:tabular-nums;}
      @media (max-width:900px){#${GALLERY_ID}{padding-top:env(safe-area-inset-top,0px);padding-right:env(safe-area-inset-right,0px);padding-bottom:env(safe-area-inset-bottom,0px);padding-left:env(safe-area-inset-left,0px);}#${GALLERY_ID} .cg-gv-box{margin:8px;width:calc(100% - 16px);height:calc(100% - 16px);max-width:none;max-height:none;border-radius:16px;}#${GALLERY_ID} .cg-gv-body{grid-template-columns:190px minmax(0,1fr);}#${LIGHTBOX_ID}{padding-top:env(safe-area-inset-top,0px);padding-right:env(safe-area-inset-right,0px);padding-bottom:env(safe-area-inset-bottom,0px);padding-left:env(safe-area-inset-left,0px);}#${LIGHTBOX_ID} img{max-width:calc(100% - 72px);max-height:calc(100% - 104px);}}
      @media (max-width:760px){${ROOT_SELECTOR} .cg-panel{right:8px;bottom:64px;width:calc(100vw - 16px);max-height:calc(100vh - 80px);border-radius:16px;}${ROOT_SELECTOR} .cg-body{grid-template-columns:1fr;padding:12px;}${ROOT_SELECTOR} .cg-head{padding:12px 14px;}${ROOT_SELECTOR} .cg-footer{flex-direction:column;align-items:stretch;}#${GALLERY_ID} .cg-gv-box{margin:4px;width:calc(100% - 8px);height:calc(100% - 8px);border-radius:13px;}#${GALLERY_ID} .cg-gv-head{flex:0 0 auto;padding:10px 12px;}#${GALLERY_ID} .cg-gv-body{grid-template-columns:1fr;grid-template-rows:minmax(72px,26vh) minmax(0,1fr);}#${GALLERY_ID} .cg-gv-side{max-height:none;border-right:0;border-bottom:1px solid rgba(148,163,184,.12);padding:7px;}#${GALLERY_ID} .cg-gv-filter{flex:0 0 auto;max-height:82px;padding:7px 9px;}#${GALLERY_ID} .cg-gv-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:9px;}#${LIGHTBOX_ID} img{max-width:calc(100% - 28px);max-height:calc(100% - 104px);}#${LIGHTBOX_ID} .cg-lb-close{right:max(10px,env(safe-area-inset-right,0px));top:max(10px,env(safe-area-inset-top,0px));width:40px;height:40px;line-height:38px;}#${LIGHTBOX_ID} .cg-lb-nav{width:40px;height:40px;font-size:22px;line-height:38px;}#${LIGHTBOX_ID} .cg-lb-prev{left:8px;}#${LIGHTBOX_ID} .cg-lb-next{right:8px;}#${LIGHTBOX_ID} .cg-lb-bar{padding:12px max(12px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));}}
      @media (max-height:520px) and (orientation:landscape){#${GALLERY_ID} .cg-gv-box{margin:4px;width:calc(100% - 8px);height:calc(100% - 8px);}#${GALLERY_ID} .cg-gv-body{grid-template-columns:180px minmax(0,1fr);grid-template-rows:1fr;}#${GALLERY_ID} .cg-gv-side{max-height:none;border-right:1px solid rgba(148,163,184,.12);border-bottom:0;}#${GALLERY_ID} .cg-gv-filter{max-height:58px;}#${GALLERY_ID} .cg-gv-grid{grid-template-columns:repeat(auto-fill,minmax(105px,1fr));padding:8px;}#${LIGHTBOX_ID} img{max-width:calc(100% - 100px);max-height:calc(100% - 58px);}#${LIGHTBOX_ID} .cg-lb-bar{padding:8px 14px;}}
      @media (prefers-reduced-motion:reduce){${ROOT_SELECTOR} .cg-panel::before,${ROOT_SELECTOR} .cg-title,${ROOT_SELECTOR} .cg-dot,${ROOT_SELECTOR} .cg-btn-primary::after,#${GALLERY_ID} .cg-gv-box::before,#${GALLERY_ID} .cg-gv-title{animation:none;}}
    `;
        doc.head.appendChild(style);
    }
    function render() {
        clearTimeout(renderTimer);
        renderTimer = setTimeout(renderNow, 0);
    }
    const regionCache = new Map();
    function buildPanelShell(root) {
        regionCache.clear();
        root.innerHTML = `
      <div class="cg-panel" role="dialog" aria-label="CG脚本设置">
        <div class="cg-head">
          <div>
            <div class="cg-title"><span class="cg-dot"></span>CG 标签脚本</div>
            <div class="cg-subtitle">只格式化页面显示：读取正文中的 ([标签][标签])，在原位置显示随机 CG 图片。</div>
          </div>
          <button class="cg-close" data-action="close" title="关闭">×</button>
        </div>
        <div class="cg-body">
          <section class="cg-card">
            <h3>运行设置</h3>
            <div class="cg-row">
              <label class="cg-switch"><input type="checkbox" data-action="toggle-enabled"><span class="cg-track"><span class="cg-thumb"></span></span><span class="cg-switch-text">启用脚本</span></label>
              <label class="cg-switch"><input type="checkbox" data-action="toggle-auto"><span class="cg-track"><span class="cg-thumb"></span></span><span class="cg-switch-text">自动插入</span></label>
              <label class="cg-switch"><input type="checkbox" data-action="toggle-guidance-injection"><span class="cg-track"><span class="cg-thumb"></span></span><span class="cg-switch-text">注入 AI 请求</span></label>
              <label class="cg-switch"><input type="checkbox" data-action="toggle-diagnostic-popups"><span class="cg-track"><span class="cg-thumb"></span></span><span class="cg-switch-text">诊断弹窗</span></label>
            </div>
            <div class="cg-row-nowrap">
              <label>注入提示词</label>
              <select data-action="set-guidance-mode">
                <option value="combined">组合逐条版</option>
                <option value="grouped">角色合并版</option>
              </select>
              <span class="cg-help" style="margin:0">默认关闭；打开后才会向 AI 请求注入所选指导。</span>
            </div>
            <div class="cg-row-nowrap">
              <label>插入方式</label>
              <select data-action="set-mode">
                <option value="all">插入全部匹配CG类</option>
                <option value="first">只插入第一个匹配CG类</option>
                <option value="random">随机插入一张匹配CG</option>
              </select>
              <label>匹配模式</label>
              <select data-action="set-match-mode">
                <option value="strict">严格：标签完全一致</option>
                <option value="fuzzy">模糊：部分标签匹配</option>
              </select>
              <label>宽度</label>
              <input data-action="set-width" type="number" min="160" max="1200" style="width:92px">
              <label>扫描层数</label>
              <input data-action="set-scan-limit" type="number" min="1" max="500" style="width:82px" title="仅自动扫描最新 N 层消息">
            </div>
            <p class="cg-help">标签必须写成 <b>（[女主][战斗]）</b> 或 <b>([女主][战斗])</b>。脚本只修改页面显示，不写回聊天正文，也不会清理发送给 AI 的标签（如需对 AI 隐藏标签，请用酒馆「正则」功能自行去除）。</p>
            <p class="cg-help">插入方式：全部=每个匹配 CG 类各插一张；第一个=只插最优先的一张；随机=从所有匹配 CG 类中随机抽一张。扫描层数只限制自动补扫最近楼层，不影响新消息即时渲染。关闭“诊断弹窗”后错误仅写入浏览器控制台，不再弹窗或通知。</p>
          </section>

          <section class="cg-card">
            <h3>新增/编辑标签</h3>
            <div class="cg-row-nowrap">
              <select data-field="tag-type" style="width:96px">
                <option value="character">角色</option>
                <option value="state">状态</option>
                <option value="custom">自定义</option>
              </select>
              <input class="cg-input-grow" data-field="tag-name" placeholder="标签名，例如：女主、战斗、雨夜">
              <input data-field="tag-bg" type="color" value="#eef2ff" title="背景色">
              <input data-field="tag-fg" type="color" value="#3730a3" title="字体色">
              <button class="cg-btn cg-btn-primary" data-action="add-tag">添加标签</button>
            </div>
            <div class="cg-chip-wrap" data-region="tags"></div>
            <p class="cg-help">点击标签可选中/取消；双击标签可编辑名称、类型和颜色。每个标签默认配色已保证可读性。</p>
          </section>

          <section class="cg-card" style="grid-column:1 / -1">
            <h3><span>组合逐条版指导</span><button class="cg-btn cg-btn-primary" data-action="copy-guidance">复制指导</button></h3>
            <textarea class="cg-guidance" data-field="output-guidance" readonly spellcheck="false"></textarea>
            <p class="cg-help">每个已配置图片的 CG 类独立列出完整标签组合。这一版本会自动同步给 AI，适合要求严格匹配完整组合标签。</p>
          </section>

          <section class="cg-card" style="grid-column:1 / -1">
            <h3><span>角色合并版指导</span><button class="cg-btn cg-btn-primary" data-action="copy-grouped-guidance">复制指导</button></h3>
            <textarea class="cg-guidance" data-field="grouped-output-guidance" readonly spellcheck="false"></textarea>
            <p class="cg-help">自动将同一角色的所有已识别状态合并到同一张表。标签、CG 类或图片链接变更后会实时更新；未配置图片的标签不会出现。</p>
          </section>

          <div data-region="tag-editor" style="display:none;grid-column:1 / -1"></div>

          <section class="cg-card">
            <h3><span>CG 类</span><button class="cg-btn cg-btn-primary" data-action="add-class">用已选标签创建</button></h3>
            <div class="cg-preview" data-region="preview"></div>
            <div class="cg-list" data-region="classes"></div>
          </section>

          <section class="cg-card">
            <h3>图片链接</h3>
            <div data-region="editor"></div>
          </section>
        </div>
        <div class="cg-footer">
          <span class="cg-help">正文标签块示例：（[角色][状态][自定义]）。图片居中显示在标签块原位置，标签本身不会显示。</span>
          <div class="cg-row" style="margin:0">
            <button class="cg-btn cg-btn-primary" data-action="open-gallery">立绘查看</button>
            <button class="cg-btn cg-btn-light" data-action="test-last">测试最新楼层</button>
            <button class="cg-btn cg-btn-warn" data-action="reset-default">恢复默认标签</button>
          </div>
        </div>
      </div>
    `;
    }
    function setRegion(root, name, html) {
        var _a;
        const el = root.querySelector(`[data-region="${name}"]`);
        if (!el)
            return;
        if (regionCache.get(name) === html)
            return;
        regionCache.set(name, html);
        const focused = doc.activeElement;
        const focusInfo = focused && el.contains(focused) && focused.dataset
            ? {
                action: focused.dataset.action || '',
                id: focused.dataset.id || '',
                selStart: focused.selectionStart,
                selEnd: focused.selectionEnd,
            }
            : null;
        const scrollTop = el.scrollTop;
        el.innerHTML = html;
        el.scrollTop = scrollTop;
        if (name === 'tag-editor')
            el.style.display = html ? '' : 'none';
        if (focusInfo && focusInfo.action) {
            const idSel = focusInfo.id ? `[data-id="${cssEscape(focusInfo.id)}"]` : '';
            const next = el.querySelector(`[data-action="${focusInfo.action}"]${idSel}`);
            if (next) {
                try {
                    next.focus({ preventScroll: true });
                    if (typeof focusInfo.selStart === 'number' && typeof next.setSelectionRange === 'function') {
                        next.setSelectionRange(focusInfo.selStart, (_a = focusInfo.selEnd) !== null && _a !== void 0 ? _a : focusInfo.selStart);
                    }
                }
                catch (_) { }
            }
        }
    }
    function syncControl(root, action, key, value) {
        const el = root.querySelector(`[data-action="${action}"]`);
        if (!el || doc.activeElement === el)
            return;
        if (key === 'checked') {
            if (el.checked !== value)
                el.checked = value;
        }
        else if (String(el.value) !== String(value)) {
            el.value = value;
        }
    }
    function renderNow() {
        ensureStyle();
        let root = doc.getElementById(ROOT_ID);
        if (!root) {
            root = doc.createElement('div');
            root.id = ROOT_ID;
            doc.body.appendChild(root);
        }
        if (!root.querySelector('.cg-panel')) {
            buildPanelShell(root);
            restorePanelPosition();
        }
        const activeClass = state.classes.find(item => item.id === activeClassId) || state.classes[0] || null;
        activeClassId = (activeClass === null || activeClass === void 0 ? void 0 : activeClass.id) || null;
        const tagOptions = state.tags
            .map(tag => `<option value="${escapeHtml(tag.id)}">${escapeHtml(tag.name)}（${tagTypeName(tag.type)}）</option>`)
            .join('');
        const selectedNames = [...selectedTagIds]
            .map(id => { var _a; return (_a = state.tags.find(tag => tag.id === id)) === null || _a === void 0 ? void 0 : _a.name; })
            .filter(Boolean)
            .join(' + ') || '尚未选择标签';
        const activeTag = state.tags.find(tag => tag.id === activeTagEditId) || null;
        syncControl(root, 'toggle-enabled', 'checked', state.enabled);
        syncControl(root, 'toggle-auto', 'checked', state.autoInsert);
        syncControl(root, 'toggle-guidance-injection', 'checked', state.injectGuidance);
        syncControl(root, 'toggle-diagnostic-popups', 'checked', state.diagnosticPopups);
        syncControl(root, 'set-guidance-mode', 'value', state.guidanceMode);
        syncControl(root, 'set-mode', 'value', state.insertMode);
        syncControl(root, 'set-match-mode', 'value', state.matchMode);
        syncControl(root, 'set-width', 'value', state.imageWidth);
        syncControl(root, 'set-scan-limit', 'value', state.scanLimit);
        setRegion(root, 'tags', renderTags());
        setRegion(root, 'tag-editor', renderTagEditor(activeTag));
        setRegion(root, 'preview', `当前选择：${escapeHtml(selectedNames)}`);
        setRegion(root, 'classes', renderClasses());
        setRegion(root, 'editor', activeClass ? renderEditor(activeClass, tagOptions) : '<p class="cg-help">请先选择标签并创建一个 CG 类。</p>');
        syncOutputGuidance();
    }
    function renderTags() {
        if (!state.tags.length)
            return '<p class="cg-help">暂无标签。</p>';
        return state.tags
            .map(tag => {
            const selected = selectedTagIds.has(tag.id) ? ' cg-selected' : '';
            return `<button class="cg-chip${selected}" data-action="select-tag" data-id="${escapeHtml(tag.id)}" style="background:${tag.bg};color:${tag.fg}" title="单击选择，双击编辑">${escapeHtml(tag.name)}<small>${tagTypeName(tag.type)}</small></button>`;
        })
            .join('');
    }
    function renderClasses() {
        if (!state.classes.length)
            return '<p class="cg-help">暂无 CG 类。先点击上方标签，再创建 CG 类。</p>';
        return state.classes
            .map(item => {
            const tags = item.tagIds.map(id => { var _a; return (_a = state.tags.find(tag => tag.id === id)) === null || _a === void 0 ? void 0 : _a.name; }).filter(Boolean).join(' + ') || '无标签';
            const active = item.id === activeClassId ? ' cg-active' : '';
            return `<div class="cg-item${active}" data-action="select-class" data-id="${escapeHtml(item.id)}"><div class="cg-item-title">${escapeHtml(item.name)}</div><div class="cg-item-meta">标签：${escapeHtml(tags)}<br>图片：${item.links.length} 条</div></div>`;
        })
            .join('');
    }
    function renderEditor(item, tagOptions) {
        const tags = item.tagIds.map(id => state.tags.find(tag => tag.id === id)).filter(Boolean);
        return `
      <div class="cg-row-nowrap">
        <input class="cg-input-grow" data-action="rename-class" data-id="${escapeHtml(item.id)}" value="${escapeHtml(item.name)}" placeholder="CG类名称">
        <button class="cg-btn cg-btn-warn" data-action="delete-class" data-id="${escapeHtml(item.id)}">删除类</button>
      </div>
      <div class="cg-row">
        ${tags.map(tag => `<span class="cg-chip" style="background:${tag.bg};color:${tag.fg}">${escapeHtml(tag.name)}<small>${tagTypeName(tag.type)}</small></span>`).join('')}
      </div>
      <div class="cg-row-nowrap">
        <select data-action="append-class-tag" data-id="${escapeHtml(item.id)}"><option value="">添加标签到此类</option>${tagOptions}</select>
        <button class="cg-btn cg-btn-light" data-action="replace-class-tags" data-id="${escapeHtml(item.id)}">用当前选择替换标签</button>
      </div>
      <textarea data-action="edit-links" data-id="${escapeHtml(item.id)}" placeholder="每行一个图片链接。支持 http(s)、相对路径或 data:image。">${escapeHtml(item.links.join('\n'))}</textarea>
      <p class="cg-help">当正文同时出现此类下所有标签时，将从这些链接中随机抽取一张插入。</p>
    `;
    }
    function renderTagEditor(tag) {
        if (!tag)
            return '';
        return `
      <div class="cg-card" data-tag-editor="${escapeHtml(tag.id)}" style="grid-column:1 / -1">
        <h3>编辑标签</h3>
        <div class="cg-row-nowrap">
          <select data-action="edit-tag-type" data-id="${escapeHtml(tag.id)}" style="width:96px">
            <option value="character" ${tag.type === 'character' ? 'selected' : ''}>角色</option>
            <option value="state" ${tag.type === 'state' ? 'selected' : ''}>状态</option>
            <option value="custom" ${tag.type === 'custom' ? 'selected' : ''}>自定义</option>
          </select>
          <input class="cg-input-grow" data-action="edit-tag-name" data-id="${escapeHtml(tag.id)}" value="${escapeHtml(tag.name)}">
          <input data-action="edit-tag-bg" data-id="${escapeHtml(tag.id)}" type="color" value="${escapeHtml(tag.bg)}" title="背景色">
          <input data-action="edit-tag-fg" data-id="${escapeHtml(tag.id)}" type="color" value="${escapeHtml(tag.fg)}" title="字体色">
          <button class="cg-btn cg-btn-warn" data-action="delete-tag" data-id="${escapeHtml(tag.id)}">删除标签</button>
        </div>
        <p class="cg-help">删除标签会同时从所有 CG 类中移除它；不会删除已填写的图片链接。</p>
      </div>
    `;
    }
    function bindUiEvents() {
        doc.addEventListener('click', async (event) => {
            var _a, _b, _c;
            const target = (_b = (_a = event.target).closest) === null || _b === void 0 ? void 0 : _b.call(_a, `${ROOT_SELECTOR} [data-action]`);
            if (!target)
                return;
            const action = target.dataset.action;
            if (action === 'close')
                (_c = doc.getElementById(ROOT_ID)) === null || _c === void 0 ? void 0 : _c.classList.remove('cg-open');
            if (action === 'select-tag')
                toggleTag(target.dataset.id);
            if (action === 'add-tag')
                addTag();
            if (action === 'add-class')
                addClass();
            if (action === 'select-class') {
                activeClassId = target.dataset.id;
                render();
            }
            if (action === 'delete-class')
                deleteClass(target.dataset.id);
            if (action === 'replace-class-tags')
                replaceClassTags(target.dataset.id);
            if (action === 'test-last')
                await processMessage(getLastIdSafe(), true);
            if (action === 'reset-default')
                resetDefaultTags();
            if (action === 'delete-tag')
                deleteTag(target.dataset.id);
            if (action === 'open-gallery')
                openGallery();
            if (action === 'copy-guidance')
                copyOutputGuidance();
            if (action === 'copy-grouped-guidance')
                copyOutputGuidance(true);
        });
        doc.addEventListener('dblclick', event => {
            var _a, _b;
            const target = (_b = (_a = event.target).closest) === null || _b === void 0 ? void 0 : _b.call(_a, `${ROOT_SELECTOR} [data-action="select-tag"]`);
            if (!target)
                return;
            showTagEditor(target.dataset.id);
        });
        doc.addEventListener('change', event => {
            var _a, _b;
            const target = (_b = (_a = event.target).closest) === null || _b === void 0 ? void 0 : _b.call(_a, `${ROOT_SELECTOR} [data-action]`);
            if (!target)
                return;
            const action = target.dataset.action;
            if (action === 'toggle-enabled')
                state.enabled = Boolean(target.checked);
            if (action === 'toggle-auto')
                state.autoInsert = Boolean(target.checked);
            if (action === 'toggle-guidance-injection')
                state.injectGuidance = Boolean(target.checked);
            if (action === 'toggle-diagnostic-popups') {
                state.diagnosticPopups = Boolean(target.checked);
                if (!state.diagnosticPopups) {
                    const dialog = doc.getElementById(DIAGNOSTIC_ID);
                    if (dialog)
                        dialog.remove();
                }
            }
            if (action === 'set-guidance-mode')
                state.guidanceMode = target.value === 'grouped' ? 'grouped' : 'combined';
            if (action === 'set-mode')
                state.insertMode = target.value === 'first' ? 'first' : target.value === 'random' ? 'random' : 'all';
            if (action === 'set-match-mode')
                state.matchMode = target.value === 'fuzzy' ? 'fuzzy' : 'strict';
            if (action === 'set-width')
                state.imageWidth = Math.min(1200, Math.max(160, Number(target.value) || 560));
            if (action === 'set-scan-limit')
                state.scanLimit = Math.min(500, Math.max(1, Math.floor(Number(target.value) || 30)));
            if (action === 'append-class-tag')
                appendClassTag(target.dataset.id, target.value);
            if (action === 'edit-tag-type')
                editTag(target.dataset.id, { type: target.value }, true);
            if (action === 'edit-tag-bg')
                editTag(target.dataset.id, { bg: target.value }, true);
            if (action === 'edit-tag-fg')
                editTag(target.dataset.id, { fg: target.value }, true);
            if (['toggle-enabled', 'toggle-auto', 'toggle-guidance-injection', 'toggle-diagnostic-popups', 'set-guidance-mode', 'set-mode', 'set-match-mode', 'set-width', 'set-scan-limit'].includes(action))
                saveState();
        });
        doc.addEventListener('input', event => {
            var _a, _b;
            const target = (_b = (_a = event.target).closest) === null || _b === void 0 ? void 0 : _b.call(_a, `${ROOT_SELECTOR} [data-action]`);
            if (!target)
                return;
            if (target.dataset.action === 'rename-class')
                renameClass(target.dataset.id, target.value);
            if (target.dataset.action === 'edit-links')
                editLinks(target.dataset.id, target.value);
            if (target.dataset.action === 'edit-tag-name')
                editTag(target.dataset.id, { name: target.value }, false);
        });
    }
    function bindPanelDrag() {
        var _a;
        let dragState = null;
        doc.addEventListener('pointerdown', event => {
            var _a, _b, _c, _d, _e, _f;
            const header = (_b = (_a = event.target).closest) === null || _b === void 0 ? void 0 : _b.call(_a, `${ROOT_SELECTOR} .cg-head`);
            if (!header)
                return;
            if ((_d = (_c = event.target).closest) === null || _d === void 0 ? void 0 : _d.call(_c, 'button,input,select,textarea'))
                return;
            const panel = header.closest('.cg-panel');
            if (!panel)
                return;
            const rect = panel.getBoundingClientRect();
            dragState = {
                panel,
                startX: event.clientX,
                startY: event.clientY,
                left: rect.left,
                top: rect.top,
            };
            (_e = doc.getElementById(ROOT_ID)) === null || _e === void 0 ? void 0 : _e.classList.add('cg-dragging');
            try {
                (_f = header.setPointerCapture) === null || _f === void 0 ? void 0 : _f.call(header, event.pointerId);
            }
            catch (_) { }
            event.preventDefault();
        });
        doc.addEventListener('pointermove', event => {
            if (!dragState)
                return;
            const left = dragState.left + event.clientX - dragState.startX;
            const top = dragState.top + event.clientY - dragState.startY;
            applyPanelPosition(dragState.panel, left, top);
            event.preventDefault();
        });
        doc.addEventListener('pointerup', () => {
            var _a;
            if (!dragState)
                return;
            const rect = dragState.panel.getBoundingClientRect();
            savePanelPosition(rect.left, rect.top);
            (_a = doc.getElementById(ROOT_ID)) === null || _a === void 0 ? void 0 : _a.classList.remove('cg-dragging');
            dragState = null;
        });
        (_a = win.addEventListener) === null || _a === void 0 ? void 0 : _a.call(win, 'resize', () => {
            const panel = doc.querySelector(`${ROOT_SELECTOR} .cg-panel`);
            if (!panel)
                return;
            const rect = panel.getBoundingClientRect();
            const pos = applyPanelPosition(panel, rect.left, rect.top);
            savePanelPosition(pos.left, pos.top);
        });
    }
    function toggleTag(id) {
        if (!id)
            return;
        if (selectedTagIds.has(id))
            selectedTagIds.delete(id);
        else
            selectedTagIds.add(id);
        render();
    }
    function addTag() {
        var _a, _b, _c, _d, _e;
        const root = doc.getElementById(ROOT_ID);
        const name = (_b = (_a = root.querySelector('[data-field="tag-name"]')) === null || _a === void 0 ? void 0 : _a.value) === null || _b === void 0 ? void 0 : _b.trim();
        if (!name)
            return toast('warning', '请先输入标签名。');
        const type = ((_c = root.querySelector('[data-field="tag-type"]')) === null || _c === void 0 ? void 0 : _c.value) || 'custom';
        const bg = ((_d = root.querySelector('[data-field="tag-bg"]')) === null || _d === void 0 ? void 0 : _d.value) || '#eef2ff';
        const fg = ((_e = root.querySelector('[data-field="tag-fg"]')) === null || _e === void 0 ? void 0 : _e.value) || '#3730a3';
        const tag = { id: uid('tag'), type, name, bg, fg };
        state.tags.push(tag);
        selectedTagIds.add(tag.id);
        saveState();
        render();
    }
    function addClass() {
        const tagIds = [...selectedTagIds].filter(id => state.tags.some(tag => tag.id === id));
        if (!tagIds.length)
            return toast('warning', '请先选择至少一个标签。');
        const name = tagIds.map(id => { var _a; return (_a = state.tags.find(tag => tag.id === id)) === null || _a === void 0 ? void 0 : _a.name; }).filter(Boolean).join(' + ');
        const item = { id: uid('class'), name: name || '新CG类', tagIds, links: [] };
        state.classes.push(item);
        activeClassId = item.id;
        saveState();
        render();
        refreshGalleryIfOpen();
    }
    function deleteClass(id) {
        var _a;
        state.classes = state.classes.filter(item => item.id !== id);
        if (activeClassId === id)
            activeClassId = ((_a = state.classes[0]) === null || _a === void 0 ? void 0 : _a.id) || null;
        saveState();
        render();
        refreshGalleryIfOpen();
    }
    function renameClass(id, name) {
        const item = state.classes.find(entry => entry.id === id);
        if (!item)
            return;
        item.name = name.trim() || '未命名CG类';
        saveState();
    }
    function editLinks(id, value) {
        const item = state.classes.find(entry => entry.id === id);
        if (!item)
            return;
        item.links = value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        saveState();
    }
    function showTagEditor(id) {
        if (!state.tags.some(tag => tag.id === id))
            return;
        activeTagEditId = id;
        render();
    }
    function editTag(id, patch, shouldRender) {
        const tag = state.tags.find(entry => entry.id === id);
        if (!tag)
            return;
        if (Object.prototype.hasOwnProperty.call(patch, 'name'))
            tag.name = String(patch.name || '').trim() || tag.name;
        if (Object.prototype.hasOwnProperty.call(patch, 'type'))
            tag.type = ['character', 'state', 'custom'].includes(patch.type) ? patch.type : tag.type;
        if (Object.prototype.hasOwnProperty.call(patch, 'bg') && /^#[0-9a-f]{6}$/i.test(patch.bg))
            tag.bg = patch.bg;
        if (Object.prototype.hasOwnProperty.call(patch, 'fg') && /^#[0-9a-f]{6}$/i.test(patch.fg))
            tag.fg = patch.fg;
        saveState();
        if (shouldRender)
            render();
    }
    function deleteTag(id) {
        if (!id)
            return;
        state.tags = state.tags.filter(tag => tag.id !== id);
        state.classes.forEach(item => {
            item.tagIds = item.tagIds.filter(tagId => tagId !== id);
        });
        state.classes = state.classes.filter(item => item.tagIds.length || item.links.length);
        selectedTagIds.delete(id);
        if (activeTagEditId === id)
            activeTagEditId = null;
        saveState();
        render();
        refreshGalleryIfOpen();
    }
    function appendClassTag(classId, tagId) {
        const item = state.classes.find(entry => entry.id === classId);
        if (!item || !tagId || item.tagIds.includes(tagId))
            return;
        item.tagIds.push(tagId);
        saveState();
        render();
    }
    function replaceClassTags(classId) {
        const item = state.classes.find(entry => entry.id === classId);
        if (!item)
            return;
        const tagIds = [...selectedTagIds].filter(id => state.tags.some(tag => tag.id === id));
        if (!tagIds.length)
            return toast('warning', '请先选择至少一个标签。');
        item.tagIds = tagIds;
        saveState();
        render();
    }
    function resetDefaultTags() {
        const existingClasses = state.classes;
        state = { ...defaultState(), enabled: state.enabled, autoInsert: state.autoInsert, diagnosticPopups: state.diagnosticPopups, injectGuidance: state.injectGuidance, guidanceMode: state.guidanceMode, insertMode: state.insertMode, matchMode: state.matchMode, imageWidth: state.imageWidth, scanLimit: state.scanLimit, classes: existingClasses };
        selectedTagIds = new Set();
        galleryTagFilter = new Set();
        saveState();
        render();
        refreshGalleryIfOpen();
    }
    function galleryClasses() {
        return state.classes.filter(item => item.links.length);
    }
    function galleryFilteredClasses() {
        const list = galleryClasses();
        if (!galleryTagFilter.size)
            return list;
        return list.filter(item => item.tagIds.some(id => galleryTagFilter.has(id)));
    }
    function ensureGalleryElements() {
        let gallery = doc.getElementById(GALLERY_ID);
        if (!gallery) {
            gallery = doc.createElement('div');
            gallery.id = GALLERY_ID;
            doc.body.appendChild(gallery);
        }
        let lightbox = doc.getElementById(LIGHTBOX_ID);
        if (!lightbox) {
            lightbox = doc.createElement('div');
            lightbox.id = LIGHTBOX_ID;
            doc.body.appendChild(lightbox);
        }
    }
    function syncModalViewport() {
        const viewport = win.visualViewport;
        const width = Math.max(1, Math.round(viewport ? viewport.width : win.innerWidth || doc.documentElement.clientWidth || 1));
        const height = Math.max(1, Math.round(viewport ? viewport.height : win.innerHeight || doc.documentElement.clientHeight || 1));
        const left = Math.round(viewport ? viewport.offsetLeft : 0);
        const top = Math.round(viewport ? viewport.offsetTop : 0);
        [doc.getElementById(GALLERY_ID), doc.getElementById(LIGHTBOX_ID)].forEach(element => {
            if (!element)
                return;
            element.style.left = `${left}px`;
            element.style.top = `${top}px`;
            element.style.right = 'auto';
            element.style.bottom = 'auto';
            element.style.width = `${width}px`;
            element.style.height = `${height}px`;
        });
    }
    function lockModalScroll() {
        if (modalScrollState)
            return;
        const html = doc.documentElement;
        const body = doc.body;
        modalScrollState = {
            htmlOverflow: html ? html.style.overflow : '',
            bodyOverflow: body ? body.style.overflow : '',
        };
        if (html)
            html.style.overflow = 'hidden';
        if (body)
            body.style.overflow = 'hidden';
    }
    function unlockModalScrollIfClosed() {
        if (!modalScrollState || galleryOpen || lightboxOpen)
            return;
        const html = doc.documentElement;
        const body = doc.body;
        if (html)
            html.style.overflow = modalScrollState.htmlOverflow;
        if (body)
            body.style.overflow = modalScrollState.bodyOverflow;
        modalScrollState = null;
    }
    function openGallery() {
        var _a;
        ensureGalleryElements();
        galleryOpen = true;
        lockModalScroll();
        syncModalViewport();
        if (!galleryClassId || !galleryClasses().some(item => item.id === galleryClassId)) {
            galleryClassId = ((_a = galleryClasses()[0]) === null || _a === void 0 ? void 0 : _a.id) || null;
        }
        renderGallery();
    }
    function closeGallery() {
        galleryOpen = false;
        const gallery = doc.getElementById(GALLERY_ID);
        if (gallery)
            gallery.classList.remove('cg-open');
        unlockModalScrollIfClosed();
    }
    function refreshGalleryIfOpen() {
        if (galleryOpen)
            renderGallery();
    }
    function renderGallery() {
        var _a;
        const gallery = doc.getElementById(GALLERY_ID);
        if (!gallery || !galleryOpen)
            return;
        const scrollState = {};
        ['.cg-gv-side', '.cg-gv-filter', '.cg-gv-grid'].forEach(selector => {
            const element = gallery.querySelector(selector);
            if (element)
                scrollState[selector] = { top: element.scrollTop, left: element.scrollLeft };
        });
        const classes = galleryFilteredClasses();
        if (!galleryClassId || !classes.some(item => item.id === galleryClassId)) {
            galleryClassId = ((_a = classes[0]) === null || _a === void 0 ? void 0 : _a.id) || null;
        }
        const active = state.classes.find(item => item.id === galleryClassId) || null;
        const filterChips = state.tags.length
            ? state.tags
                .map(tag => {
                const sel = galleryTagFilter.has(tag.id) ? ' cg-selected' : '';
                return `<button class="cg-gv-chip${sel}" data-ga="filter-tag" data-id="${escapeHtml(tag.id)}" style="background:${tag.bg};color:${tag.fg}">${escapeHtml(tag.name)}</button>`;
            })
                .join('')
            : '<span style="font-size:12px;color:#64748b">暂无标签</span>';
        const sideItems = classes.length
            ? classes
                .map(item => {
                const names = item.tagIds.map(id => { var _a; return (_a = state.tags.find(t => t.id === id)) === null || _a === void 0 ? void 0 : _a.name; }).filter(Boolean).join('、') || '无标签';
                const act = item.id === galleryClassId ? ' cg-active' : '';
                return `<div class="cg-gv-side-item${act}" data-ga="select-class" data-id="${escapeHtml(item.id)}"><div class="cg-gv-side-title">${escapeHtml(item.name)}</div><div class="cg-gv-side-meta">${escapeHtml(names)} · ${item.links.length} 张</div></div>`;
            })
                .join('')
            : '<div class="cg-gv-empty">没有匹配的 CG 类。</div>';
        let main;
        if (!active) {
            main = '<div class="cg-gv-empty">请先在设置中为 CG 类添加图片链接，或调整上方标签筛选。</div>';
        }
        else {
            const thumbs = active.links
                .map((link, index) => `
        <div class="cg-gv-thumb" data-ga="open-image" data-id="${escapeHtml(active.id)}" data-index="${index}">
          <span class="cg-gv-thumb-num">${index + 1}</span>
          <img src="${escapeAttribute(link)}" alt="${escapeAttribute(active.name)} ${index + 1}" loading="lazy">
        </div>`)
                .join('');
            main = `<div class="cg-gv-grid">${thumbs}</div>`;
        }
        gallery.innerHTML = `
      <div class="cg-gv-backdrop" data-ga="close"></div>
      <div class="cg-gv-box">
        <div class="cg-gv-head">
          <div class="cg-gv-title">立绘查看模式</div>
          <button class="cg-gv-close" data-ga="close" title="关闭 (Esc)">×</button>
        </div>
        <div class="cg-gv-body">
          <div class="cg-gv-side">${sideItems}</div>
          <div class="cg-gv-main">
            <div class="cg-gv-filter">${filterChips}</div>
            ${main}
          </div>
        </div>
      </div>
    `;
        gallery.classList.add('cg-open');
        Object.entries(scrollState).forEach(([selector, position]) => {
            const element = gallery.querySelector(selector);
            if (element) {
                element.scrollTop = position.top;
                element.scrollLeft = position.left;
            }
        });
        syncModalViewport();
    }
    function openLightbox(classId, index) {
        const item = state.classes.find(entry => entry.id === classId);
        if (!item || !item.links.length)
            return;
        ensureGalleryElements();
        lightboxOpen = true;
        lockModalScroll();
        syncModalViewport();
        lightboxClassId = classId;
        lightboxIndex = Math.min(Math.max(0, Number(index) || 0), item.links.length - 1);
        renderLightbox();
    }
    function closeLightbox() {
        lightboxOpen = false;
        const lightbox = doc.getElementById(LIGHTBOX_ID);
        if (lightbox)
            lightbox.classList.remove('cg-open');
        unlockModalScrollIfClosed();
    }
    function lightboxNav(delta) {
        const item = state.classes.find(entry => entry.id === lightboxClassId);
        if (!item || !item.links.length)
            return;
        const len = item.links.length;
        lightboxIndex = (lightboxIndex + delta + len) % len;
        renderLightbox();
    }
    function renderLightbox() {
        const lightbox = doc.getElementById(LIGHTBOX_ID);
        if (!lightbox || !lightboxOpen)
            return;
        const item = state.classes.find(entry => entry.id === lightboxClassId);
        if (!item || !item.links.length) {
            closeLightbox();
            return;
        }
        const len = item.links.length;
        const link = item.links[lightboxIndex];
        lightbox.innerHTML = `
      <button class="cg-lb-close" data-la="close" title="关闭 (Esc)">×</button>
      <img src="${escapeAttribute(link)}" alt="${escapeAttribute(item.name)} ${lightboxIndex + 1}" data-la="image">
      ${len > 1 ? '<button class="cg-lb-nav cg-lb-prev" data-la="prev" title="上一张 (←)">‹</button><button class="cg-lb-nav cg-lb-next" data-la="next" title="下一张 (→)">›</button>' : ''}
      <div class="cg-lb-bar"><span>${escapeHtml(item.name)}</span><small>${lightboxIndex + 1} / ${len}</small></div>
    `;
        lightbox.classList.add('cg-open');
        syncModalViewport();
    }
    function bindGalleryEvents() {
        doc.addEventListener('click', event => {
            var _a, _b, _c, _d;
            const gTarget = (_b = (_a = event.target).closest) === null || _b === void 0 ? void 0 : _b.call(_a, `#${cssEscape(GALLERY_ID)} [data-ga]`);
            if (gTarget) {
                const ga = gTarget.dataset.ga;
                if (ga === 'close')
                    return closeGallery();
                if (ga === 'select-class') {
                    galleryClassId = gTarget.dataset.id;
                    return renderGallery();
                }
                if (ga === 'filter-tag') {
                    const id = gTarget.dataset.id;
                    if (galleryTagFilter.has(id))
                        galleryTagFilter.delete(id);
                    else
                        galleryTagFilter.add(id);
                    return renderGallery();
                }
                if (ga === 'open-image')
                    return openLightbox(gTarget.dataset.id, Number(gTarget.dataset.index) || 0);
            }
            const lTarget = (_d = (_c = event.target).closest) === null || _d === void 0 ? void 0 : _d.call(_c, `#${cssEscape(LIGHTBOX_ID)} [data-la]`);
            if (lTarget) {
                const la = lTarget.dataset.la;
                if (la === 'close')
                    return closeLightbox();
                if (la === 'prev')
                    return lightboxNav(-1);
                if (la === 'next')
                    return lightboxNav(1);
                if (la === 'image')
                    return;
            }
            const lb = doc.getElementById(LIGHTBOX_ID);
            if (lb && lightboxOpen && event.target === lb)
                closeLightbox();
        });
        doc.addEventListener('keydown', event => {
            if (lightboxOpen) {
                if (event.key === 'Escape') {
                    closeLightbox();
                    event.preventDefault();
                }
                else if (event.key === 'ArrowLeft') {
                    lightboxNav(-1);
                    event.preventDefault();
                }
                else if (event.key === 'ArrowRight') {
                    lightboxNav(1);
                    event.preventDefault();
                }
            }
            else if (galleryOpen && event.key === 'Escape') {
                closeGallery();
                event.preventDefault();
            }
        });
    }
    function setupButton() {
        try {
            if (typeof appendInexistentScriptButtons === 'function')
                appendInexistentScriptButtons([{ name: BUTTON_NAME, visible: true }]);
            else if (typeof replaceScriptButtons === 'function')
                replaceScriptButtons([{ name: BUTTON_NAME, visible: true }]);
            if (typeof eventOn === 'function' && typeof getButtonEvent === 'function') {
                eventOn(getButtonEvent(BUTTON_NAME), () => {
                    var _a;
                    (_a = doc.getElementById(ROOT_ID)) === null || _a === void 0 ? void 0 : _a.classList.toggle('cg-open');
                    restorePanelPosition();
                });
            }
        }
        catch (error) {
            console.warn('[CG脚本] 注册按钮失败。', error);
        }
    }
    function normalizeText(value) {
        return String(value || '').replace(/\s+/g, '').toLowerCase();
    }
    function uniqueValues(values) {
        const seen = new Set();
        return values.filter(value => {
            const key = normalizeText(value);
            if (!key || seen.has(key))
                return false;
            seen.add(key);
            return true;
        });
    }
    function classTagNames(item) {
        return item.tagIds.map(id => { var _a; return (_a = state.tags.find(tag => tag.id === id)) === null || _a === void 0 ? void 0 : _a.name; }).filter(Boolean);
    }
    function sameTagSet(left, right) {
        const leftKeys = uniqueValues(left).map(normalizeText).sort();
        const rightKeys = uniqueValues(right).map(normalizeText).sort();
        return leftKeys.length === rightKeys.length && leftKeys.every((key, index) => key === rightKeys[index]);
    }
    function fuzzyScore(classTags, blockTags) {
        const blockKeys = uniqueValues(blockTags).map(normalizeText);
        const classKeys = uniqueValues(classTags).map(normalizeText);
        const matchedBlockIndexes = [];
        const matchedClassIndexes = [];
        blockKeys.forEach((key, blockIndex) => {
            const classIndex = classKeys.indexOf(key);
            if (classIndex !== -1) {
                matchedBlockIndexes.push(blockIndex);
                matchedClassIndexes.push(classIndex);
            }
        });
        if (!matchedBlockIndexes.length)
            return null;
        const firstBlockIndex = matchedBlockIndexes[0];
        const blockOrderScore = matchedBlockIndexes.reduce((sum, index) => sum + (blockKeys.length - index), 0);
        const classOrderScore = matchedClassIndexes.reduce((sum, index) => sum + (classKeys.length - index), 0);
        return {
            matchedCount: matchedBlockIndexes.length,
            firstBlockIndex,
            blockOrderScore,
            classOrderScore,
            coverage: matchedBlockIndexes.length / Math.max(1, classKeys.length),
        };
    }
    function compareFuzzyMatch(left, right) {
        if (left.score.matchedCount !== right.score.matchedCount)
            return right.score.matchedCount - left.score.matchedCount;
        if (left.score.firstBlockIndex !== right.score.firstBlockIndex)
            return left.score.firstBlockIndex - right.score.firstBlockIndex;
        if (left.score.blockOrderScore !== right.score.blockOrderScore)
            return right.score.blockOrderScore - left.score.blockOrderScore;
        if (left.score.classOrderScore !== right.score.classOrderScore)
            return right.score.classOrderScore - left.score.classOrderScore;
        if (left.score.coverage !== right.score.coverage)
            return right.score.coverage - left.score.coverage;
        return state.classes.indexOf(left.item) - state.classes.indexOf(right.item);
    }
    function matchedClassesForTags(blockTags) {
        if (!blockTags.length)
            return [];
        if (state.matchMode === 'strict') {
            return state.classes.filter(item => item.links.length && item.tagIds.length && sameTagSet(classTagNames(item), blockTags));
        }
        const scored = state.classes
            .filter(item => item.links.length && item.tagIds.length)
            .map(item => ({ item, score: fuzzyScore(classTagNames(item), blockTags) }))
            .filter(entry => entry.score)
            .sort(compareFuzzyMatch);
        return scored.map(entry => entry.item);
    }
    function parseTagBlocks(message) {
        const blocks = [];
        const pattern = /[\(（]\s*((?:\[[^\]\r\n]+\]\s*)+)[\)）]/g;
        let match;
        while ((match = pattern.exec(message))) {
            const tags = [];
            const tagPattern = /\[([^\]\r\n]+)\]/g;
            let tagMatch;
            while ((tagMatch = tagPattern.exec(match[1]))) {
                const tagName = tagMatch[1].trim();
                if (tagName)
                    tags.push(tagName);
            }
            if (tags.length)
                blocks.push({ start: match.index, end: match.index + match[0].length, raw: match[0], tags });
        }
        return blocks;
    }
    function randomItem(items) {
        return items[Math.floor(Math.random() * items.length)];
    }
    function createImageNode(item, link) {
        const wrapper = doc.createElement('span');
        wrapper.className = INSERT_WRAP_MARK;
        wrapper.dataset.cgHelper = item.id;
        const image = doc.createElement('img');
        image.className = INSERT_MARK;
        image.src = link;
        image.alt = item.name.replace(/[\[\]<>]/g, '');
        image.style.width = `${state.imageWidth}px`;
        image.style.maxWidth = '100%';
        image.style.height = 'auto';
        image.addEventListener('error', () => {
            wrapper.dataset.cgLoadFailed = 'true';
            image.alt = `CG 图片加载失败：${item.name}`;
            reportDiagnosticOnce(`image-load:${link}`, 'error', `CG 图片加载失败，请检查网络、图床访问或链接：${link}`);
        }, { once: true });
        wrapper.appendChild(image);
        return wrapper;
    }
    function buildDisplayNodes(text) {
        const blocks = parseTagBlocks(text);
        if (!blocks.length)
            return { nodes: [doc.createTextNode(text)], count: 0, changed: false };
        let count = 0;
        let cursor = 0;
        let changed = false;
        const nodes = [];
        const usedClassIds = new Set();
        for (const block of blocks) {
            let matches = matchedClassesForTags(block.tags).filter(item => !usedClassIds.has(item.id));
            if (state.insertMode === 'first')
                matches = matches.slice(0, 1);
            if (state.insertMode === 'random')
                matches = matches.length ? [randomItem(matches)] : [];
            if (!matches.length)
                continue;
            const before = text.slice(cursor, block.start);
            if (before)
                nodes.push(doc.createTextNode(before));
            matches.forEach(item => {
                usedClassIds.add(item.id);
                count += 1;
                nodes.push(createImageNode(item, randomItem(item.links)));
            });
            cursor = block.end;
            changed = true;
        }
        if (!changed)
            return { nodes: [doc.createTextNode(text)], count: 0, changed: false };
        const after = text.slice(cursor);
        if (after)
            nodes.push(doc.createTextNode(after));
        return { nodes, count, changed: true };
    }
    function isInsideCgNode(node) {
        var _a, _b;
        return Boolean((_b = (_a = node === null || node === void 0 ? void 0 : node.parentElement) === null || _a === void 0 ? void 0 : _a.closest) === null || _b === void 0 ? void 0 : _b.call(_a, `.${INSERT_WRAP_MARK}, .${INSERT_MARK}`));
    }
    function shouldSkipDisplayNode(node) {
        const element = node === null || node === void 0 ? void 0 : node.parentElement;
        if (!element)
            return true;
        return Boolean(element.closest([
            'script',
            'style',
            'textarea',
            'input',
            'select',
            'button',
            'iframe',
            '.mes_reasoning',
            '.mes_buttons',
            '.mes_edit_buttons',
            '.mes_status',
            '.status',
            '.status-bar',
            '.char_status',
            '.stscript',
            '.displayNone',
            `.${INSERT_WRAP_MARK}`,
            `.${INSERT_MARK}`,
        ].join(',')));
    }
    function replaceTextNodeWithCg(textNode) {
        var _a;
        if (!(textNode === null || textNode === void 0 ? void 0 : textNode.nodeValue) || isInsideCgNode(textNode) || shouldSkipDisplayNode(textNode))
            return 0;
        const result = buildDisplayNodes(textNode.nodeValue);
        if (!result.changed)
            return 0;
        const fragment = doc.createDocumentFragment();
        result.nodes.forEach(node => fragment.appendChild(node));
        (_a = textNode.parentNode) === null || _a === void 0 ? void 0 : _a.replaceChild(fragment, textNode);
        return result.count;
    }
    function crossNodeContainer(node, root) {
        const blockTags = /^(P|DIV|LI|BLOCKQUOTE|TD|TH|PRE|H[1-6]|FIGCAPTION)$/;
        let element = node && node.parentElement;
        while (element && element !== root) {
            if (blockTags.test(element.tagName || ''))
                return element;
            element = element.parentElement;
        }
        return root;
    }
    function collectDisplayTextGroups(root, filterApi) {
        const groups = new Map();
        const walker = doc.createTreeWalker(root, filterApi.SHOW_TEXT, {
            acceptNode(node) {
                if (!node.nodeValue || isInsideCgNode(node) || shouldSkipDisplayNode(node))
                    return filterApi.FILTER_REJECT;
                return filterApi.FILTER_ACCEPT;
            },
        });
        while (walker.nextNode()) {
            const node = walker.currentNode;
            const container = crossNodeContainer(node, root);
            if (!groups.has(container))
                groups.set(container, []);
            groups.get(container).push(node);
        }
        return Array.from(groups.values());
    }
    function locateTextBoundary(entries, offset, isEnd) {
        for (let index = 0; index < entries.length; index += 1) {
            const entry = entries[index];
            if (isEnd) {
                if (offset > entry.start && offset <= entry.end)
                    return { node: entry.node, offset: offset - entry.start };
            }
            else if (offset >= entry.start && offset < entry.end) {
                return { node: entry.node, offset: offset - entry.start };
            }
        }
        return null;
    }
    function renderCgAcrossTextNodes(root, filterApi) {
        if (typeof doc.createRange !== 'function') {
            reportDiagnosticOnce('missing-range-api', 'warning', '当前浏览器不支持 DOM Range，无法处理被拆分到多个节点的 CG 标签。');
            return 0;
        }
        let totalCount = 0;
        const groups = collectDisplayTextGroups(root, filterApi);
        groups.forEach(nodes => {
            if (nodes.length < 2)
                return;
            let combinedText = '';
            const entries = nodes.map(node => {
                const start = combinedText.length;
                combinedText += node.nodeValue || '';
                return { node, start, end: combinedText.length };
            });
            const blocks = parseTagBlocks(combinedText);
            if (!blocks.length)
                return;
            const operations = [];
            const usedClassIds = new Set();
            blocks.forEach(block => {
                const startBoundary = locateTextBoundary(entries, block.start, false);
                const endBoundary = locateTextBoundary(entries, block.end, true);
                if (!startBoundary || !endBoundary || startBoundary.node === endBoundary.node)
                    return;
                let matches = matchedClassesForTags(block.tags).filter(item => !usedClassIds.has(item.id));
                if (state.insertMode === 'first')
                    matches = matches.slice(0, 1);
                if (state.insertMode === 'random')
                    matches = matches.length ? [randomItem(matches)] : [];
                if (!matches.length)
                    return;
                matches.forEach(item => usedClassIds.add(item.id));
                operations.push({ startBoundary, endBoundary, matches });
            });
            operations.reverse().forEach(operation => {
                try {
                    const range = doc.createRange();
                    range.setStart(operation.startBoundary.node, operation.startBoundary.offset);
                    range.setEnd(operation.endBoundary.node, operation.endBoundary.offset);
                    const fragment = doc.createDocumentFragment();
                    operation.matches.forEach(item => {
                        fragment.appendChild(createImageNode(item, randomItem(item.links)));
                        totalCount += 1;
                    });
                    range.deleteContents();
                    range.insertNode(fragment);
                    if (typeof range.detach === 'function')
                        range.detach();
                }
                catch (error) {
                    reportDiagnosticOnce('cross-node-range-failed', 'warning', '跨节点 CG 标签替换失败，请检查楼层美化或正则插件。', error);
                }
            });
        });
        return totalCount;
    }
    function renderCgInDisplayedMessage($message) {
        const root = $message === null || $message === void 0 ? void 0 : $message[0];
        if (!root)
            return 0;
        const filterApi = win.NodeFilter || window.NodeFilter;
        if (!filterApi) {
            reportDiagnosticOnce('missing-node-filter', 'error', '当前浏览器缺少 NodeFilter，无法扫描消息正文。请更新系统 WebView 或浏览器。', null, '创建文本扫描器');
            return 0;
        }
        if (typeof doc.createTreeWalker !== 'function') {
            reportDiagnosticOnce('missing-tree-walker', 'error', '当前浏览器缺少 createTreeWalker，无法扫描消息正文。请更新系统 WebView 或浏览器。', null, '创建文本扫描器');
            return 0;
        }
        const walker = doc.createTreeWalker(root, filterApi.SHOW_TEXT, {
            acceptNode(node) {
                if (!node.nodeValue || !/[\(（]\s*(?:\[[^\]\r\n]+\]\s*)+[\)）]/.test(node.nodeValue))
                    return filterApi.FILTER_REJECT;
                if (isInsideCgNode(node))
                    return filterApi.FILTER_REJECT;
                if (shouldSkipDisplayNode(node))
                    return filterApi.FILTER_REJECT;
                return filterApi.FILTER_ACCEPT;
            },
        });
        const nodes = [];
        while (walker.nextNode())
            nodes.push(walker.currentNode);
        const directCount = nodes.reduce((sum, node) => sum + replaceTextNodeWithCg(node), 0);
        const crossNodeCount = renderCgAcrossTextNodes(root, filterApi);
        return directCount + crossNodeCount;
    }
    function getLastIdSafe() {
        try {
            return typeof getLastMessageId === 'function' ? getLastMessageId() : -1;
        }
        catch (_) {
            return -1;
        }
    }
    function normalizeMessageId(value) {
        if (Number.isFinite(Number(value)) && Number(value) >= 0)
            return Number(value);
        if (value && typeof value === 'object') {
            const candidates = [value.messageId, value.message_id, value.mesId, value.id];
            for (const candidate of candidates) {
                if (Number.isFinite(Number(candidate)) && Number(candidate) >= 0)
                    return Number(candidate);
            }
        }
        return getLastIdSafe();
    }
    function scheduleMessageRetry(messageId, manual, attempt, watchLatest, observedDom) {
        if (attempt >= MESSAGE_RETRY_DELAYS.length) {
            if (manual && !observedDom)
                toast('warning', '楼层尚未完成渲染，已停止重试。');
            else if (!manual && !observedDom)
                reportDiagnosticOnce('message-render-timeout', 'warning', '部分设备楼层渲染较慢，CG 在多次重试后仍未找到目标楼层。');
            return;
        }
        const key = `${messageId}:${attempt}:${watchLatest ? 'watch' : 'scan'}`;
        if (pendingMessageRetries.has(key))
            return;
        const timer = setTimeout(() => {
            pendingMessageRetries.delete(key);
            processMessage(messageId, manual, attempt + 1, watchLatest, observedDom);
        }, MESSAGE_RETRY_DELAYS[attempt]);
        pendingMessageRetries.set(key, timer);
    }
    async function processMessage(messageId, manual = false, attempt = 0, watchLatest = false, observedDom = false) {
        if (!state.enabled)
            return;
        if (!manual && !state.autoInsert)
            return;
        const normalizedId = normalizeMessageId(messageId);
        if (!Number.isFinite(normalizedId) || normalizedId < 0) {
            reportDiagnosticOnce('invalid-message-id', 'warning', '消息事件没有提供有效楼层 ID，且无法取得最新楼层。请检查酒馆助手版本。');
            return;
        }
        if (typeof getChatMessages !== 'function' || typeof retrieveDisplayedMessage !== 'function') {
            reportDiagnosticOnce('missing-message-api', 'error', '缺少消息读取 API（getChatMessages/retrieveDisplayedMessage），请更新酒馆助手。');
            return;
        }
        try {
            const $message = retrieveDisplayedMessage(normalizedId);
            if (!$message || !$message.length) {
                scheduleMessageRetry(normalizedId, manual, attempt, watchLatest, observedDom);
                return;
            }
            observedDom = true;
            const root = $message[0];
            const rawText = root && typeof root.textContent === 'string' ? root.textContent : '';
            const visibleBlocks = parseTagBlocks(rawText);
            const count = renderCgInDisplayedMessage($message);
            if (visibleBlocks.length && !count && !root.querySelector(`.${INSERT_MARK}`)) {
                const tagSummary = visibleBlocks.slice(0, 3).map(block => block.tags.join(' + ')).join('；');
                reportDiagnosticOnce(`unmatched-tags:${normalizedId}:${tagSummary}`, 'warning', `楼层 ${normalizedId} 检测到 CG 标签但没有成功渲染：${tagSummary}。请检查分类标签、严格匹配或 DOM 包装。`, null, '标签匹配');
            }
            if (manual)
                toast('success', count ? `已显示 ${count} 张 CG。` : '最新楼层没有匹配到可显示的 CG 标签块。');
            if (watchLatest)
                scheduleMessageRetry(normalizedId, false, attempt, true, observedDom);
        }
        catch (error) {
            console.error('[CG脚本] 显示CG失败。', error);
            toast('error', '显示 CG 失败，请查看控制台。');
        }
    }
    function recentMessageIdsForScan() {
        if (typeof getChatMessages !== 'function') {
            reportDiagnosticOnce('missing-chat-list-api', 'error', '缺少 getChatMessages API，无法按实际楼层扫描 CG。请更新酒馆助手。');
            return [];
        }
        try {
            const messages = getChatMessages('0-{{lastMessageId}}', { role: 'all', hide_state: 'unhidden', include_swipes: false });
            if (!Array.isArray(messages))
                return [];
            const ids = messages
                .map(message => Number(message && message.message_id))
                .filter(messageId => Number.isFinite(messageId) && messageId >= 0)
                .sort((left, right) => right - left);
            return Array.from(new Set(ids)).slice(0, state.scanLimit);
        }
        catch (error) {
            reportDiagnosticOnce('chat-list-failed', 'warning', '读取实际消息楼层失败，将退回按最新楼层号扫描。', error);
            return [];
        }
    }
    function refreshDisplayedMessages() {
        let messageIds = recentMessageIdsForScan();
        if (!messageIds.length) {
            if (typeof getLastMessageId !== 'function') {
                reportDiagnosticOnce('missing-last-id-api', 'error', '缺少 getLastMessageId API，无法自动扫描已有楼层。请更新酒馆助手。');
                return;
            }
            const lastId = Number(getLastMessageId());
            if (!Number.isFinite(lastId) || lastId < 0)
                return;
            const firstId = Math.max(0, lastId - state.scanLimit + 1);
            messageIds = [];
            for (let messageId = lastId; messageId >= firstId; messageId -= 1)
                messageIds.push(messageId);
        }
        messageIds.forEach((messageId, index) => {
            setTimeout(() => processMessage(messageId), Math.min(300, index * 20));
        });
    }
    function setupMessageListeners() {
        if (typeof eventOn !== 'function' || typeof tavern_events !== 'object') {
            reportDiagnosticOnce('missing-event-api', 'error', '缺少事件 API（eventOn/tavern_events），CG 无法监听新消息。请更新酒馆助手。');
            return;
        }
        const delayed = messageId => setTimeout(() => processMessage(normalizeMessageId(messageId), false, 0, true, false), 80);
        let listenerCount = 0;
        const bind = (eventName, handler) => {
            if (!tavern_events[eventName])
                return;
            eventOn(tavern_events[eventName], handler);
            listenerCount += 1;
        };
        bind('GENERATION_ENDED', delayed);
        bind('MESSAGE_SENT', delayed);
        bind('MESSAGE_RECEIVED', delayed);
        bind('MESSAGE_UPDATED', delayed);
        bind('MESSAGE_SWIPED', delayed);
        bind('CHARACTER_MESSAGE_RENDERED', delayed);
        bind('USER_MESSAGE_RENDERED', delayed);
        bind('MORE_MESSAGES_LOADED', () => setTimeout(refreshDisplayedMessages, 80));
        bind('CHAT_CHANGED', () => {
            syncOutputGuidance();
            setTimeout(refreshDisplayedMessages, 180);
        });
        if (!listenerCount)
            reportDiagnosticOnce('missing-message-events', 'error', '当前版本没有可用的消息事件，CG 无法自动渲染。请更新酒馆助手。');
    }
    function init() {
        var _a;
        try {
            removeOwnedElements();
        ensureStyle();
        renderNow();
        bindUiEvents();
        bindPanelDrag();
        bindGalleryEvents();
        setupButton();
        setupMessageListeners();
        syncOutputGuidance();
        setTimeout(refreshDisplayedMessages, 250);
        if (typeof win.addEventListener === 'function')
            win.addEventListener('resize', syncModalViewport);
        if (win.visualViewport && typeof win.visualViewport.addEventListener === 'function') {
            win.visualViewport.addEventListener('resize', syncModalViewport);
            win.visualViewport.addEventListener('scroll', syncModalViewport);
        }
        (_a = win.addEventListener) === null || _a === void 0 ? void 0 : _a.call(win, 'pagehide', () => {
            var _a;
            (_a = guidanceInjection === null || guidanceInjection === void 0 ? void 0 : guidanceInjection.uninject) === null || _a === void 0 ? void 0 : _a.call(guidanceInjection);
            galleryOpen = false;
            lightboxOpen = false;
            unlockModalScrollIfClosed();
            removeOwnedElements();
        }, { once: true });
            console.info('[CG脚本] 已加载。');
        }
        catch (error) {
            console.error('[CG脚本] 初始化失败。', error);
            showDiagnosticDialog('error', 'CG 脚本初始化失败，按钮和图片渲染可能全部不可用。', error, 'init');
        }
    }
    try {
        if (doc.readyState === 'loading')
            doc.addEventListener('DOMContentLoaded', init, { once: true });
        else
            init();
    }
    catch (error) {
        console.error('[CG脚本] 启动失败。', error);
        showDiagnosticDialog('error', 'CG 脚本启动失败，当前设备可能存在兼容性问题。', error, 'bootstrap');
    }
})();
