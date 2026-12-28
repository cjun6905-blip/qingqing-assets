/**
 * 角色图鉴 · 流光灵鉴（Luminous Codex）
 * 多主题单文件版（零依赖）· 酒馆助手与普通网页通用
 *
 * 本版在「图鉴33」基础上继续升级，不改变角色数据结构与持久化位置：
 * - 灵鉴印可拖动：指针与触摸通用，落点按视口比例记忆，换屏或转屏都不会出界
 * - 灵鉴印去掉黑色底片，只留印记与流光；面板改为随流光着色的半透明磨砂
 * - 流光可自由设计：纯色或渐变（最多三色）、四档流速、四档光晕，附主题预设
 * - 故事正文字体可调：七种字体族、12–26px 字号、三档行距，实时预览
 * - 常驻悬浮入口「灵鉴印」：展开后可直达「浏览图鉴 / 管理图鉴」
 * - 入口方式二选一：悬浮灵鉴印 或 输入区脚本按钮（在「外观」面板切换并持久化）
 * - 自动降级：prefers-reduced-motion 与移动端简化动效
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* 环境探测                                                            */
  /* ------------------------------------------------------------------ */

  var IS_TAVERN =
    typeof globalThis.getVariables === 'function' &&
    typeof globalThis.getScriptId === 'function';

  var HOST_DOC = document;
  var HOST_WIN = window;

  if (IS_TAVERN) {
    try {
      if (window.parent && window.parent !== window && window.parent.document) {
        HOST_DOC = window.parent.document;
        HOST_WIN = window.parent;
      }
    } catch (error) {
      HOST_DOC = document;
      HOST_WIN = window;
    }
  }

  var STORAGE_KEY = 'character-pokedex-settings';
  var ROOT_ID = 'cpx-host';
  var STYLE_ID = 'cpx-style';
  var SIGIL_ID = 'cpx-sigil';
  var BUTTON_NAME = '角色图鉴';

  /* ------------------------------------------------------------------ */
  /* 通用工具                                                            */
  /* ------------------------------------------------------------------ */

  var toast = {
    success: function (message) {
      if (typeof globalThis.toastr !== 'undefined') {
        globalThis.toastr.success(message);
      } else {
        console.log('[角色图鉴]', message);
      }
    },

    warning: function (message) {
      if (typeof globalThis.toastr !== 'undefined') {
        globalThis.toastr.warning(message);
      } else {
        console.warn('[角色图鉴]', message);
      }
    },

    error: function (message) {
      if (typeof globalThis.toastr !== 'undefined') {
        globalThis.toastr.error(message);
      } else {
        console.error('[角色图鉴]', message);
      }
    },
  };

  function deepClone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escAttr(value) {
    return esc(value);
  }

  function makeId() {
    return 'character-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  }

  function padNum(number) {
    return String(number).padStart(3, '0');
  }

  function firstNameChar(name) {
    return ((name || '').trim() || '?').slice(0, 1);
  }

  function isMobileWidth(width) {
    return width <= 760;
  }

  function prefersReducedMotion() {
    try {
      return !!(
        HOST_WIN.matchMedia &&
        HOST_WIN.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch (error) {
      return false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* 主题                                                                */
  /* ------------------------------------------------------------------ */

  var THEMES = [
    { id: 'wuxia', label: '武侠', subtitle: '江湖百晓生 · 人物志' },
    { id: 'xianxia', label: '仙侠', subtitle: '云隐仙庭 · 仙人名录' },
    { id: 'fantasy', label: '西幻', subtitle: 'Arcane Codex · 英雄图册' },
    { id: 'modern', label: '现代', subtitle: 'PROFILE INDEX · 人物档案' },
    { id: 'cyber', label: '科幻', subtitle: 'NEURAL DEX · 角色数据库' },
    { id: 'cthulhu', label: '克苏鲁', subtitle: 'FORBIDDEN ARCHIVE · 调查员卷宗' },
  ];

  var DEFAULT_THEME = 'xianxia';

  /*
   * 灵鉴印挂在图鉴根节点之外，无法继承 #cpx-host 的主题变量，
   * 因此这里保留一份与 CSS 同步的主色令牌，供浮窗着色使用。
   */
  var THEME_TOKENS = {
    wuxia: { accent: '#9e2b25', accent2: '#c96f4a' },
    xianxia: { accent: '#63e2c6', accent2: '#b7a3ff' },
    fantasy: { accent: '#d4a94e', accent2: '#4e8a63' },
    modern: { accent: '#2563eb', accent2: '#0ea5e9' },
    cyber: { accent: '#39d2ff', accent2: '#5b8cff' },
    cthulhu: { accent: '#c9a227', accent2: '#3d6b4f' },
  };

  var THEME_PRESETS = {
    wuxia: [
      { name: '朱砂', mode: 'solid', color: '#9e2b25', color2: '#c96f4a', color3: '', textColor: '#f8f0e0', angle: 135 },
      { name: '玄墨', mode: 'solid', color: '#33302a', color2: '#5a5347', color3: '', textColor: '#f2ead6', angle: 135 },
      { name: '青锋', mode: 'gradient', color: '#3d6b5e', color2: '#7ba296', color3: '', textColor: '#f4efe2', angle: 135 },
      { name: '鎏金', mode: 'gradient', color: '#a8842c', color2: '#d9b45f', color3: '', textColor: '#2c2114', angle: 120 },
      { name: '绛紫', mode: 'gradient', color: '#6d3b52', color2: '#9e2b25', color3: '', textColor: '#f6ecdd', angle: 135 },
    ],

    xianxia: [
      { name: '青玉', mode: 'gradient', color: '#63e2c6', color2: '#3aa8a0', color3: '', textColor: '#06211b', angle: 135 },
      { name: '紫霄', mode: 'gradient', color: '#b7a3ff', color2: '#63e2c6', color3: '', textColor: '#101426', angle: 120 },
      { name: '月华', mode: 'solid', color: '#dfe9ff', color2: '#b7c6ee', color3: '', textColor: '#1b2440', angle: 135 },
      { name: '流霞', mode: 'gradient', color: '#ffb2c7', color2: '#b7a3ff', color3: '#63e2c6', textColor: '#231327', angle: 135 },
      { name: '玄冥', mode: 'solid', color: '#28405c', color2: '#40628a', color3: '', textColor: '#cfe6ff', angle: 135 },
    ],

    fantasy: [
      { name: '王廷金', mode: 'gradient', color: '#d4a94e', color2: '#8f6a24', color3: '', textColor: '#241a12', angle: 135 },
      { name: '秘银', mode: 'solid', color: '#c8d0dc', color2: '#8f9bad', color3: '', textColor: '#232a35', angle: 135 },
      { name: '翡翠', mode: 'gradient', color: '#4e8a63', color2: '#2f5a41', color3: '', textColor: '#eaf4e8', angle: 135 },
      { name: '龙焰', mode: 'gradient', color: '#c04a2e', color2: '#7c2314', color3: '', textColor: '#ffe9d6', angle: 120 },
      { name: '暗影', mode: 'solid', color: '#3a2f4d', color2: '#584a73', color3: '', textColor: '#d9cff0', angle: 135 },
    ],

    modern: [
      { name: '蔚蓝', mode: 'solid', color: '#2563eb', color2: '#60a5fa', color3: '', textColor: '#ffffff', angle: 135 },
      { name: '石墨', mode: 'solid', color: '#374151', color2: '#6b7280', color3: '', textColor: '#f9fafb', angle: 135 },
      { name: '琥珀', mode: 'solid', color: '#d97706', color2: '#fbbf24', color3: '', textColor: '#ffffff', angle: 135 },
      { name: '薄荷', mode: 'gradient', color: '#0ea5e9', color2: '#22c55e', color3: '', textColor: '#ffffff', angle: 135 },
      { name: '玫瑰', mode: 'solid', color: '#e11d48', color2: '#fb7185', color3: '', textColor: '#ffffff', angle: 135 },
    ],

    cyber: [
      { name: 'Aqua', mode: 'gradient', color: '#39d2ff', color2: '#57f287', color3: '#ffffff', textColor: '#07111f', angle: 135 },
      { name: 'Blurple', mode: 'gradient', color: '#5865f2', color2: '#57f287', color3: '#eb459e', textColor: '#ffffff', angle: 135 },
      { name: 'Nitro', mode: 'gradient', color: '#ff73fa', color2: '#5865f2', color3: '#57f287', textColor: '#ffffff', angle: 120 },
      { name: 'Sunset', mode: 'gradient', color: '#fee75c', color2: '#f97316', color3: '#ed4245', textColor: '#ffffff', angle: 135 },
      { name: 'Royal', mode: 'gradient', color: '#a78bfa', color2: '#5865f2', color3: '#111827', textColor: '#ffffff', angle: 135 },
    ],

    cthulhu: [
      { name: '深渊绿', mode: 'gradient', color: '#3d6b4f', color2: '#152820', color3: '', textColor: '#d8e6cf', angle: 135 },
      { name: '黄衣王', mode: 'gradient', color: '#c9a227', color2: '#6e5410', color3: '', textColor: '#15130a', angle: 120 },
      { name: '血祭', mode: 'solid', color: '#7c1f1f', color2: '#4a0f0f', color3: '', textColor: '#f0ded2', angle: 135 },
      { name: '疯狂紫', mode: 'gradient', color: '#5d3a6e', color2: '#241430', color3: '', textColor: '#e3d3ee', angle: 135 },
      { name: '骸骨白', mode: 'solid', color: '#cfc4ad', color2: '#9b8f76', color3: '', textColor: '#26221a', angle: 135 },
    ],
  };

  /* ------------------------------------------------------------------ */
  /* 内联图标                                                            */
  /* ------------------------------------------------------------------ */

  var ICON_SIGIL =
    '<svg viewBox="0 0 32 32" fill="none" stroke="url(#cpxSigilFlow)" stroke-width="1.6" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<defs><linearGradient id="cpxSigilFlow" x1="0" y1="0" x2="1" y2="1">' +
    '<stop class="cpx-sigil-stop" offset="0%" stop-color="#63e2c6"></stop>' +
    '<stop class="cpx-sigil-stop" offset="52%" stop-color="#b7a3ff"></stop>' +
    '<stop class="cpx-sigil-stop" offset="100%" stop-color="#63e2c6"></stop>' +
    '</linearGradient></defs>' +
    '<circle cx="16" cy="16" r="12.4" opacity="0.45"></circle>' +
    '<path d="M16 3.4l1.5 2.6M16 28.6l-1.5-2.6M3.4 16l2.6 1.5M28.6 16l-2.6-1.5" opacity="0.6"></path>' +
    '<path d="M10.4 10h8.2a1.9 1.9 0 0 1 1.9 1.9V22H12a1.6 1.6 0 0 0-1.6 1.6z"></path>' +
    '<path d="M16 12.4l1.15 2.45L19.6 16l-2.45 1.15L16 19.6l-1.15-2.45L12.4 16l2.45-1.15z" ' +
    'fill="url(#cpxSigilFlow)" stroke="none" opacity="0.95"></path>' +
    '</svg>';

  var ICON_VIEWER =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 19.2A2.2 2.2 0 0 1 6.2 17H20"></path>' +
    '<path d="M6.2 3H20v19H6.2A2.2 2.2 0 0 1 4 19.8V5.2A2.2 2.2 0 0 1 6.2 3z"></path>' +
    '<path d="M9 8.5h7M9 12h5"></path>' +
    '</svg>';

  var ICON_ADMIN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M15.6 3.9l4.5 4.5L9.4 19.1l-5.6 1.1 1.1-5.6z"></path>' +
    '<path d="M13.6 5.9l4.5 4.5"></path>' +
    '</svg>';

  /* ------------------------------------------------------------------ */
  /* 数据规范化                                                          */
  /* ------------------------------------------------------------------ */

  var STORY_FONTS = [
    { id: 'theme', label: '随主题', stack: 'var(--cpx-font-body)' },
    {
      id: 'sans',
      label: '黑体',
      stack: '"PingFang SC", "Microsoft YaHei", "Heiti SC", "Noto Sans SC", system-ui, sans-serif',
    },
    { id: 'song', label: '宋体', stack: '"Songti SC", "STSong", "SimSun", "Noto Serif SC", serif' },
    { id: 'kai', label: '楷体', stack: '"Kaiti SC", "STKaiti", "KaiTi", "Noto Serif SC", serif' },
    { id: 'fangsong', label: '仿宋', stack: '"FangSong", "STFangsong", "Noto Serif SC", serif' },
    {
      id: 'round',
      label: '圆体',
      stack: '"Yuanti SC", "STYuanti", "Hiragino Sans GB", "PingFang SC", sans-serif',
    },
    {
      id: 'mono',
      label: '等宽',
      stack: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Noto Sans Mono CJK SC", monospace',
    },
  ];

  var FLOW_SPEEDS = [
    { id: 'still', label: '静止', duration: 0 },
    { id: 'slow', label: '缓流', duration: 13 },
    { id: 'normal', label: '常流', duration: 7 },
    { id: 'fast', label: '疾流', duration: 3.4 },
  ];

  var FLOW_GLOWS = [
    { id: 'off', label: '无晕', value: 0 },
    { id: 'soft', label: '微晕', value: 0.6 },
    { id: 'normal', label: '常晕', value: 1 },
    { id: 'strong', label: '盛晕', value: 1.5 },
  ];

  var LINE_HEIGHTS = [
    { id: 'tight', label: '紧凑', value: 1.55 },
    { id: 'normal', label: '标准', value: 1.8 },
    { id: 'loose', label: '宽松', value: 2.1 },
  ];

  var STORY_SIZE_MIN = 12;
  var STORY_SIZE_MAX = 26;

  var FONT_SAMPLE = '除夕的宫宴沉闷得像一潭死水，她悄悄从椅子上溜了下去。';

  function listMeta(list, id) {
    for (var index = 0; index < list.length; index++) {
      if (list[index].id === id) {
        return list[index];
      }
    }

    return list[0];
  }

  function flowSpeedMeta(id) {
    return listMeta(FLOW_SPEEDS, id);
  }

  function flowGlowMeta(id) {
    return listMeta(FLOW_GLOWS, id);
  }

  function storyFontMeta(id) {
    return listMeta(STORY_FONTS, id);
  }

  function hexToRgb(hex) {
    var value = String(hex == null ? '' : hex).trim().replace('#', '');

    if (value.length === 3) {
      value = value.charAt(0) + value.charAt(0) + value.charAt(1) + value.charAt(1) + value.charAt(2) + value.charAt(2);
    }

    if (!/^[0-9a-fA-F]{6}$/.test(value)) {
      return { r: 99, g: 226, b: 198 };
    }

    return {
      r: parseInt(value.slice(0, 2), 16),
      g: parseInt(value.slice(2, 4), 16),
      b: parseInt(value.slice(4, 6), 16),
    };
  }

  function rgbaFrom(hex, alpha) {
    var rgb = hexToRgb(hex);

    return 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + alpha + ')';
  }

  function luminanceOf(hex) {
    var rgb = hexToRgb(hex);

    return (rgb.r * 0.299 + rgb.g * 0.587 + rgb.b * 0.114) / 255;
  }

  /* 未选色时流光跟随当前主题，选色后完全由用户设计 */
  function resolvedFlow() {
    var flow = state.settings.sigilFlow;
    var tokens = themeTokens();

    var color = flow.color || tokens.accent;
    var color2 = flow.mode === 'gradient' ? flow.color2 || tokens.accent2 : color;
    var color3 = flow.mode === 'gradient' && flow.color3 ? flow.color3 : color;

    return {
      mode: flow.mode,
      color: color,
      color2: color2,
      color3: color3,
      speed: flow.speed,
      glow: flow.glow,
    };
  }

  function flowRingCss(flow) {
    if (flow.mode === 'solid') {
      return flow.color;
    }

    var stops = [flow.color, flow.color2];

    if (flow.color3 && flow.color3 !== flow.color) {
      stops.push(flow.color3);
    }

    stops.push(flow.color);

    return 'conic-gradient(from 0deg, ' + stops.join(', ') + ')';
  }

  function flowAuraCss(flow, strength) {
    return (
      'radial-gradient(circle, ' +
      rgbaFrom(flow.color, 0.44 * strength) +
      ' 0%, ' +
      rgbaFrom(flow.color2, 0.3 * strength) +
      ' 46%, ' +
      rgbaFrom(flow.color3, 0) +
      ' 72%)'
    );
  }

  function flowWashCss(flow) {
    return (
      'linear-gradient(150deg, ' +
      rgbaFrom(flow.color, 0.46) +
      ', ' +
      rgbaFrom(flow.color2, 0.36) +
      ' 54%, ' +
      rgbaFrom(flow.color3, 0.42) +
      ')'
    );
  }

  function flowChipCss() {
    return flowRingCss(resolvedFlow());
  }

  function normalizeFlow(raw) {
    var flow = raw && typeof raw === 'object' ? raw : {};

    var validSpeed = FLOW_SPEEDS.some(function (item) {
      return item.id === flow.speed;
    });

    var validGlow = FLOW_GLOWS.some(function (item) {
      return item.id === flow.glow;
    });

    return {
      mode: flow.mode === 'solid' ? 'solid' : 'gradient',
      color: typeof flow.color === 'string' ? flow.color : '',
      color2: typeof flow.color2 === 'string' ? flow.color2 : '',
      color3: typeof flow.color3 === 'string' ? flow.color3 : '',
      speed: validSpeed ? flow.speed : 'normal',
      glow: validGlow ? flow.glow : 'normal',
    };
  }

  function normalizeStoryFont(raw) {
    var font = raw && typeof raw === 'object' ? raw : {};

    var validFamily = STORY_FONTS.some(function (item) {
      return item.id === font.family;
    });

    var size = typeof font.size === 'number' && isFinite(font.size) ? Math.round(font.size) : 15;
    var lineHeight =
      typeof font.lineHeight === 'number' && isFinite(font.lineHeight) ? font.lineHeight : 1.8;

    return {
      family: validFamily ? font.family : 'theme',
      size: Math.min(STORY_SIZE_MAX, Math.max(STORY_SIZE_MIN, size)),
      lineHeight: Math.min(2.4, Math.max(1.4, lineHeight)),
    };
  }

  function normalizeSigilPos(raw) {
    if (!raw || typeof raw !== 'object') {
      return null;
    }

    var x = typeof raw.x === 'number' ? raw.x : NaN;
    var y = typeof raw.y === 'number' ? raw.y : NaN;

    if (!isFinite(x) || !isFinite(y)) {
      return null;
    }

    return { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
  }

  function normalizeColorStyle(raw) {
    var style = raw && typeof raw === 'object' ? raw : {};

    return {
      mode: style.mode === 'gradient' ? 'gradient' : 'solid',
      color: typeof style.color === 'string' && style.color ? style.color : '#f8fbff',
      color2: typeof style.color2 === 'string' ? style.color2 : '#a78bfa',
      color3: typeof style.color3 === 'string' ? style.color3 : '#ffffff',
      angle: typeof style.angle === 'number' ? style.angle : 135,
    };
  }

  function normalizeTag(raw) {
    var tag;

    if (typeof raw === 'string') {
      tag = { text: raw, color: '#39d2ff' };
    } else if (raw && typeof raw === 'object') {
      tag = raw;
    } else {
      tag = {};
    }

    return {
      text: typeof tag.text === 'string' ? tag.text : '',
      mode: tag.mode === 'gradient' ? 'gradient' : 'solid',
      color: typeof tag.color === 'string' && tag.color ? tag.color : '#39d2ff',
      color2: typeof tag.color2 === 'string' ? tag.color2 : '#a78bfa',
      color3: typeof tag.color3 === 'string' ? tag.color3 : '',
      textColor:
        typeof tag.textColor === 'string' && tag.textColor ? tag.textColor : '#f7fbff',
      angle: typeof tag.angle === 'number' ? tag.angle : 135,
    };
  }

  function normalizeStory(raw) {
    var story = raw && typeof raw === 'object' ? raw : {};

    return {
      title: typeof story.title === 'string' ? story.title : '',
      content: typeof story.content === 'string' ? story.content : '',
    };
  }

  function normalizeCg(raw) {
    var cg;

    if (typeof raw === 'string') {
      cg = { title: '', image: raw };
    } else if (raw && typeof raw === 'object') {
      cg = raw;
    } else if (raw !== null && raw !== undefined) {
      cg = { title: String(raw), image: '' };
    } else {
      cg = {};
    }

    var normalized = {};
    var key;

    for (key in cg) {
      if (Object.prototype.hasOwnProperty.call(cg, key)) {
        normalized[key] = cg[key];
      }
    }

    normalized.title = cg.title === null || cg.title === undefined ? '' : String(cg.title).trim();
    normalized.image = cg.image === null || cg.image === undefined ? '' : String(cg.image).trim();

    return normalized;
  }

  function normalizeCgs(raw) {
    return (Array.isArray(raw) ? raw : []).map(normalizeCg).filter(function (cg) {
      return cg.title || cg.image;
    });
  }

  function normalizeCharacter(raw) {
    var character = raw && typeof raw === 'object' ? raw : {};

    return {
      id: typeof character.id === 'string' && character.id ? character.id : makeId(),
      name: typeof character.name === 'string' ? character.name : '未命名角色',
      age: typeof character.age === 'string' ? character.age : '',
      race: typeof character.race === 'string' ? character.race : '',
      gender: typeof character.gender === 'string' ? character.gender : '',
      supplement: typeof character.supplement === 'string' ? character.supplement : '',
      image: typeof character.image === 'string' ? character.image : '',
      nameStyle: normalizeColorStyle(character.nameStyle),
      tags: Array.isArray(character.tags) ? character.tags.map(normalizeTag) : [],

      stories:
        Array.isArray(character.stories) && character.stories.length
          ? character.stories.map(normalizeStory)
          : [{ title: '角色故事', content: '' }],

      cgs: normalizeCgs(character.cgs),
    };
  }

  function normalizeSettings(raw) {
    var settings = raw && typeof raw === 'object' ? raw : {};

    var validTheme = THEMES.some(function (theme) {
      return theme.id === settings.theme;
    });

    return {
      theme: validTheme ? settings.theme : DEFAULT_THEME,
      sigilFlow: normalizeFlow(settings.sigilFlow),
      storyFont: normalizeStoryFont(settings.storyFont),
      sigilPos: normalizeSigilPos(settings.sigilPos),
      entryMode: settings.entryMode === 'button' ? 'button' : 'launcher',

      characters: Array.isArray(settings.characters)
        ? settings.characters.map(normalizeCharacter)
        : [],
    };
  }

  function normalizedTags(tags) {
    var seen = {};

    return (Array.isArray(tags) ? tags : [])
      .map(function (tag) {
        var normalized = normalizeTag(tag);
        normalized.text = normalized.text.trim();
        return normalized;
      })
      .filter(function (tag) {
        if (!tag.text || seen[tag.text]) {
          return false;
        }

        seen[tag.text] = true;
        return true;
      });
  }

  /* ------------------------------------------------------------------ */
  /* 持久化                                                              */
  /* ------------------------------------------------------------------ */

  function loadSettings() {
    var raw = {};

    if (IS_TAVERN) {
      try {
        raw =
          globalThis.getVariables({
            type: 'script',
            script_id: globalThis.getScriptId(),
          }) || {};
      } catch (error) {
        console.error('[角色图鉴] 读取脚本变量失败', error);
        raw = {};
      }
    } else {
      try {
        raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      } catch (error) {
        raw = {};
      }
    }

    return normalizeSettings(raw);
  }

  var persistTimer = null;

  function persistSettings(settings) {
    clearTimeout(persistTimer);

    persistTimer = setTimeout(function () {
      var data = deepClone(settings);

      if (IS_TAVERN) {
        try {
          globalThis.insertOrAssignVariables(data, {
            type: 'script',
            script_id: globalThis.getScriptId(),
          });
        } catch (error) {
          console.error('[角色图鉴] 保存失败', error);
          toast.error('角色图鉴保存失败');
        }
      } else {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (error) {
          console.error('[角色图鉴] 本地保存失败', error);
        }
      }
    }, 200);
  }

  /* ------------------------------------------------------------------ */
  /* 样式                                                                */
  /* ------------------------------------------------------------------ */

  var CSS = `
#${ROOT_ID},
#${ROOT_ID} * {
  box-sizing: border-box;
}

#${ROOT_ID} {
  --cpx-font-body: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --cpx-font-display: var(--cpx-font-body);
  --cpx-radius: 16px;
  --cpx-radius-sm: 10px;

  --cpx-story-font: var(--cpx-font-body);
  --cpx-story-size: 15px;
  --cpx-story-lh: 1.8;
  --cpx-story-ls: 0.01em;

  position: fixed;
  inset: 0;
  z-index: 2147483000;

  display: none;
  align-items: center;
  justify-content: center;

  /* 使用 JS 计算的补偿尺寸，避免宿主 body/html 的 zoom 或 scale 导致溢出 */
  width: var(--cpx-vw, 100%);
  height: var(--cpx-vh, 100%);
  margin: 0;
  padding: 18px;

  overflow: hidden;
  color: var(--cpx-text);
  background: var(--cpx-overlay);
  font-family: var(--cpx-font-body);

  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

#${ROOT_ID}[data-theme="wuxia"] {
  --cpx-font-body: "Kaiti SC", "STKaiti", "KaiTi", "Noto Serif SC", serif;
  --cpx-radius: 8px;
  --cpx-radius-sm: 4px;
  --cpx-overlay: rgba(24, 18, 10, 0.66);
  --cpx-shell-bg:
    radial-gradient(circle at 88% -4%, rgba(158, 43, 37, 0.12), transparent 34%),
    radial-gradient(circle at 0% 100%, rgba(61, 55, 44, 0.14), transparent 40%),
    linear-gradient(160deg, #f4ecda, #ece1c8 55%, #f1e8d3);
  --cpx-shell-border: #b9a67e;
  --cpx-surface: rgba(255, 252, 242, 0.72);
  --cpx-surface-2: rgba(58, 48, 34, 0.06);
  --cpx-border: rgba(96, 80, 52, 0.36);
  --cpx-text: #2c2317;
  --cpx-muted: #7c6d54;
  --cpx-accent: #9e2b25;
  --cpx-accent-2: #3f3a33;
  --cpx-accent-text: #f8f0e0;
  --cpx-eyebrow: #9e2b25;
  --cpx-shadow: 0 24px 70px rgba(48, 36, 18, 0.4);
  --cpx-media-bg: linear-gradient(160deg, #e7dcc2, #d9cba8);
  --cpx-glow-1: rgba(158, 43, 37, 0.20);
  --cpx-glow-2: rgba(61, 55, 44, 0.18);
  --cpx-glow-3: rgba(201, 111, 74, 0.16);
  --cpx-pattern: repeating-linear-gradient(45deg, rgba(96, 80, 52, 0.10) 0 1px, transparent 1px 9px);
  --cpx-pattern-size: auto;
  --cpx-pattern-opacity: 0.5;
  --cpx-sheen: rgba(158, 43, 37, 0.20);
}

#${ROOT_ID}[data-theme="xianxia"] {
  --cpx-font-body: "Songti SC", "STSong", "Noto Serif SC", serif;
  --cpx-radius: 18px;
  --cpx-radius-sm: 10px;
  --cpx-overlay: rgba(5, 10, 24, 0.74);
  --cpx-shell-bg:
    radial-gradient(circle at 16% 0%, rgba(99, 226, 198, 0.16), transparent 32%),
    radial-gradient(circle at 92% 18%, rgba(183, 163, 255, 0.14), transparent 36%),
    linear-gradient(155deg, #0c1424, #12203a 52%, #0b1322);
  --cpx-shell-border: rgba(120, 224, 200, 0.42);
  --cpx-surface: rgba(255, 255, 255, 0.055);
  --cpx-surface-2: rgba(255, 255, 255, 0.09);
  --cpx-border: rgba(150, 214, 205, 0.28);
  --cpx-text: #eaf6f3;
  --cpx-muted: #93b3ad;
  --cpx-accent: #63e2c6;
  --cpx-accent-2: #b7a3ff;
  --cpx-accent-text: #06211b;
  --cpx-eyebrow: #7de7cd;
  --cpx-shadow: 0 26px 80px rgba(2, 8, 20, 0.6);
  --cpx-media-bg: linear-gradient(160deg, rgba(99, 226, 198, 0.14), rgba(183, 163, 255, 0.12));
  --cpx-glow-1: rgba(99, 226, 198, 0.22);
  --cpx-glow-2: rgba(183, 163, 255, 0.20);
  --cpx-glow-3: rgba(223, 233, 255, 0.14);
  --cpx-pattern: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.10) 0 1px, transparent 1.6px);
  --cpx-pattern-size: 34px 34px;
  --cpx-pattern-opacity: 0.4;
  --cpx-sheen: rgba(255, 255, 255, 0.24);
}

#${ROOT_ID}[data-theme="fantasy"] {
  --cpx-font-body: Georgia, "Times New Roman", "Noto Serif SC", serif;
  --cpx-radius: 12px;
  --cpx-radius-sm: 6px;
  --cpx-overlay: rgba(14, 9, 5, 0.74);
  --cpx-shell-bg:
    radial-gradient(circle at 12% 0%, rgba(212, 169, 78, 0.14), transparent 30%),
    radial-gradient(circle at 100% 100%, rgba(78, 138, 99, 0.12), transparent 36%),
    linear-gradient(150deg, #221710, #2b1e13 55%, #1d130c);
  --cpx-shell-border: rgba(212, 169, 78, 0.52);
  --cpx-surface: rgba(255, 240, 210, 0.05);
  --cpx-surface-2: rgba(255, 240, 210, 0.09);
  --cpx-border: rgba(212, 169, 78, 0.32);
  --cpx-text: #f3e9d2;
  --cpx-muted: #b3a184;
  --cpx-accent: #d4a94e;
  --cpx-accent-2: #4e8a63;
  --cpx-accent-text: #241a12;
  --cpx-eyebrow: #d4a94e;
  --cpx-shadow: 0 26px 80px rgba(8, 4, 0, 0.66);
  --cpx-media-bg: linear-gradient(160deg, rgba(212, 169, 78, 0.16), rgba(78, 138, 99, 0.12));
  --cpx-glow-1: rgba(212, 169, 78, 0.20);
  --cpx-glow-2: rgba(78, 138, 99, 0.18);
  --cpx-glow-3: rgba(192, 74, 46, 0.14);
  --cpx-pattern:
    repeating-linear-gradient(0deg, rgba(212, 169, 78, 0.09) 0 1px, transparent 1px 13px),
    repeating-linear-gradient(90deg, rgba(212, 169, 78, 0.07) 0 1px, transparent 1px 13px);
  --cpx-pattern-size: auto;
  --cpx-pattern-opacity: 0.55;
  --cpx-sheen: rgba(212, 169, 78, 0.22);
}

#${ROOT_ID}[data-theme="modern"] {
  --cpx-font-body: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --cpx-radius: 16px;
  --cpx-radius-sm: 10px;
  --cpx-overlay: rgba(17, 24, 39, 0.5);
  --cpx-shell-bg: linear-gradient(170deg, #ffffff, #f4f6f9);
  --cpx-shell-border: #e2e6ec;
  --cpx-surface: #ffffff;
  --cpx-surface-2: #f1f3f7;
  --cpx-border: #e2e6ec;
  --cpx-text: #16181d;
  --cpx-muted: #6b7280;
  --cpx-accent: #2563eb;
  --cpx-accent-2: #0ea5e9;
  --cpx-accent-text: #ffffff;
  --cpx-eyebrow: #2563eb;
  --cpx-shadow: 0 24px 70px rgba(15, 23, 42, 0.22);
  --cpx-media-bg: linear-gradient(160deg, #eef2f7, #e3e9f2);
  --cpx-glow-1: rgba(37, 99, 235, 0.12);
  --cpx-glow-2: rgba(14, 165, 233, 0.12);
  --cpx-glow-3: rgba(148, 163, 184, 0.14);
  --cpx-pattern:
    linear-gradient(0deg, rgba(15, 23, 42, 0.05) 0 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 23, 42, 0.04) 0 1px, transparent 1px);
  --cpx-pattern-size: 30px 30px;
  --cpx-pattern-opacity: 0.6;
  --cpx-sheen: rgba(37, 99, 235, 0.14);
}

#${ROOT_ID}[data-theme="cyber"] {
  --cpx-font-body: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --cpx-radius: 22px;
  --cpx-radius-sm: 12px;
  --cpx-overlay: rgba(8, 10, 18, 0.74);
  --cpx-shell-bg:
    radial-gradient(circle at 18% 8%, rgba(104, 214, 255, 0.22), transparent 28%),
    radial-gradient(circle at 90% 90%, rgba(91, 140, 255, 0.16), transparent 34%),
    linear-gradient(145deg, #101728, #17243b 48%, #0f1624);
  --cpx-shell-border: rgba(119, 213, 255, 0.42);
  --cpx-surface: rgba(255, 255, 255, 0.05);
  --cpx-surface-2: rgba(255, 255, 255, 0.09);
  --cpx-border: rgba(140, 190, 255, 0.26);
  --cpx-text: #f4f8ff;
  --cpx-muted: #93a4bd;
  --cpx-accent: #39d2ff;
  --cpx-accent-2: #5b8cff;
  --cpx-accent-text: #06111f;
  --cpx-eyebrow: #7ddcff;
  --cpx-shadow: 0 26px 80px rgba(0, 0, 0, 0.6);
  --cpx-media-bg: linear-gradient(160deg, rgba(57, 210, 255, 0.14), rgba(91, 140, 255, 0.12));
  --cpx-glow-1: rgba(57, 210, 255, 0.22);
  --cpx-glow-2: rgba(91, 140, 255, 0.20);
  --cpx-glow-3: rgba(87, 242, 135, 0.12);
  --cpx-pattern: repeating-linear-gradient(0deg, rgba(140, 190, 255, 0.10) 0 1px, transparent 1px 4px);
  --cpx-pattern-size: auto;
  --cpx-pattern-opacity: 0.4;
  --cpx-sheen: rgba(125, 220, 255, 0.26);
}

#${ROOT_ID}[data-theme="cthulhu"] {
  --cpx-font-body: Georgia, "Times New Roman", "Noto Serif SC", serif;
  --cpx-radius: 6px;
  --cpx-radius-sm: 3px;
  --cpx-overlay: rgba(4, 8, 6, 0.82);
  --cpx-shell-bg:
    radial-gradient(circle at 82% -6%, rgba(201, 162, 39, 0.08), transparent 30%),
    radial-gradient(circle at 8% 104%, rgba(61, 107, 79, 0.18), transparent 42%),
    radial-gradient(circle at 50% 50%, rgba(93, 58, 110, 0.07), transparent 60%),
    linear-gradient(165deg, #0c1410, #101d16 50%, #0a110d);
  --cpx-shell-border: rgba(120, 144, 108, 0.4);
  --cpx-surface: rgba(216, 230, 207, 0.045);
  --cpx-surface-2: rgba(216, 230, 207, 0.08);
  --cpx-border: rgba(150, 168, 132, 0.26);
  --cpx-text: #d5ddc8;
  --cpx-muted: #8a9a80;
  --cpx-accent: #c9a227;
  --cpx-accent-2: #3d6b4f;
  --cpx-accent-text: #15130a;
  --cpx-eyebrow: #c9a227;
  --cpx-shadow: 0 30px 90px rgba(0, 0, 0, 0.78);
  --cpx-media-bg: linear-gradient(160deg, rgba(61, 107, 79, 0.2), rgba(93, 58, 110, 0.14));
  --cpx-glow-1: rgba(61, 107, 79, 0.26);
  --cpx-glow-2: rgba(93, 58, 110, 0.20);
  --cpx-glow-3: rgba(201, 162, 39, 0.10);
  --cpx-pattern: repeating-linear-gradient(135deg, rgba(150, 168, 132, 0.08) 0 1px, transparent 1px 7px);
  --cpx-pattern-size: auto;
  --cpx-pattern-opacity: 0.6;
  --cpx-sheen: rgba(201, 162, 39, 0.18);
}

#${ROOT_ID} .cpx-shell {
  position: relative;

  display: flex;
  flex-direction: column;

  width: min(1120px, 100%);
  min-width: 0;
  min-height: 0;
  max-height: min(calc(var(--cpx-vh, 100vh) * 0.92), 900px);

  overflow: hidden;

  border: 1px solid var(--cpx-shell-border);
  border-radius: var(--cpx-radius);

  color: var(--cpx-text);
  background: var(--cpx-shell-bg);
  box-shadow: var(--cpx-shadow), inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

/* 氛围底层：只用透明度与位移变化，永远位于内容之后 */
#${ROOT_ID} .cpx-ambience {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

#${ROOT_ID} .cpx-ambience i {
  position: absolute;
  display: block;
  border-radius: 50%;
  filter: blur(46px);
  animation: cpx-drift 16s ease-in-out infinite alternate;
}

#${ROOT_ID} .cpx-ambience i.g1 {
  top: -14%;
  left: -8%;
  width: 46%;
  padding-bottom: 46%;
  background: var(--cpx-glow-1);
  animation-duration: 15s;
}

#${ROOT_ID} .cpx-ambience i.g2 {
  right: -10%;
  bottom: -16%;
  width: 52%;
  padding-bottom: 52%;
  background: var(--cpx-glow-2);
  animation-duration: 19s;
  animation-delay: -6s;
}

#${ROOT_ID} .cpx-ambience i.g3 {
  top: 32%;
  left: 46%;
  width: 34%;
  padding-bottom: 34%;
  background: var(--cpx-glow-3);
  animation-duration: 13s;
  animation-delay: -3s;
}

#${ROOT_ID} .cpx-ambience b {
  position: absolute;
  inset: 0;
  display: block;
  background-image: var(--cpx-pattern);
  background-size: var(--cpx-pattern-size, auto);
  opacity: var(--cpx-pattern-opacity, 0.4);
}

/* 主题切换光幕 */
#${ROOT_ID} .cpx-veil {
  position: absolute;
  inset: 0;
  z-index: 6;
  opacity: 0;
  pointer-events: none;
  background: linear-gradient(100deg, transparent 20%, var(--cpx-accent) 50%, transparent 80%);
}

#${ROOT_ID}.cpx-sweep .cpx-veil {
  animation: cpx-veil-sweep 300ms ease-out;
}

#${ROOT_ID}.cpx-sweep .cpx-body {
  animation: cpx-fade-in 260ms ease-out both;
}

#${ROOT_ID}.cpx-opening .cpx-shell {
  animation: cpx-shell-in 240ms cubic-bezier(0.22, 0.9, 0.28, 1) both;
}

#${ROOT_ID}.cpx-opening .cpx-topbar {
  animation: cpx-fade-up 220ms ease-out 60ms both;
}

#${ROOT_ID}.cpx-opening .cpx-body {
  animation: cpx-fade-up 240ms ease-out 110ms both;
}

#${ROOT_ID}.cpx-closing {
  animation: cpx-fade-out 150ms ease-in both;
}

#${ROOT_ID}.cpx-closing .cpx-shell {
  animation: cpx-shell-out 150ms ease-in both;
}

#${ROOT_ID} .cpx-topbar {
  position: relative;
  z-index: 2;

  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;

  gap: 12px;
  padding: 16px 20px;

  border-bottom: 1px solid var(--cpx-border);
}

#${ROOT_ID} .cpx-eyebrow {
  margin: 0 0 3px;

  color: var(--cpx-eyebrow);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

#${ROOT_ID} .cpx-title {
  margin: 0;

  color: var(--cpx-text);
  font-family: var(--cpx-font-display);
  font-size: 22px;
  letter-spacing: 0.04em;
}

#${ROOT_ID} .cpx-top-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

#${ROOT_ID} .cpx-theme-switch {
  display: flex;
  flex-wrap: wrap;

  gap: 3px;
  padding: 3px;

  border: 1px solid var(--cpx-border);
  border-radius: 999px;

  background: var(--cpx-surface-2);
}

#${ROOT_ID} .cpx-theme-pill {
  min-height: 30px;

  border: 0;
  border-radius: 999px;
  padding: 5px 11px;

  color: var(--cpx-muted);
  background: transparent;

  font-family: inherit;
  font-size: 12px;
  font-weight: 700;

  cursor: pointer;
  transition: color 0.18s ease, background 0.18s ease;
}

#${ROOT_ID} .cpx-theme-pill.active {
  color: var(--cpx-accent-text);
  background: var(--cpx-accent);
}

/* 档案双态开关 */
#${ROOT_ID} .cpx-seg {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;

  gap: 3px;
  padding: 3px;

  border: 1px solid var(--cpx-border);
  border-radius: 999px;

  background: var(--cpx-surface-2);
}

#${ROOT_ID} .cpx-seg-btn {
  position: relative;

  min-height: 30px;

  border: 0;
  border-radius: 999px;
  padding: 5px 14px;

  color: var(--cpx-muted);
  background: transparent;

  font-family: inherit;
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;

  cursor: pointer;
  transition: color 0.18s ease, background 0.18s ease;
}

#${ROOT_ID} .cpx-seg-btn.active {
  color: var(--cpx-accent-text);
  background: var(--cpx-accent);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28);
}

#${ROOT_ID} .cpx-seg-btn.admin.active {
  background: var(--cpx-accent-2);
  color: var(--cpx-accent-text);
}

#${ROOT_ID} .cpx-seg-btn.active::after {
  content: "";

  position: absolute;
  right: 14%;
  bottom: 3px;
  left: 14%;

  height: 2px;
  border-radius: 2px;

  background: rgba(255, 255, 255, 0.5);
  animation: cpx-underline 400ms ease-out both;
}

/* 外观次级面板 */
#${ROOT_ID} .cpx-subpanel {
  position: relative;
  z-index: 2;

  flex: 0 1 auto;
  min-height: 0;
  max-height: min(calc(var(--cpx-vh, 100vh) * 0.52), 460px);
  padding: 13px 20px;

  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;

  border-bottom: 1px solid var(--cpx-border);
  background: var(--cpx-surface-2);

  animation: cpx-panel-in 200ms ease-out both;
}

#${ROOT_ID} .cpx-panel-row + .cpx-panel-row {
  margin-top: 13px;
}

#${ROOT_ID} .cpx-panel-label {
  display: block;

  margin-bottom: 7px;

  color: var(--cpx-muted);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

#${ROOT_ID} .cpx-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

#${ROOT_ID} .cpx-swatch {
  display: inline-flex;
  align-items: center;

  gap: 7px;
  min-height: 34px;

  border: 1px solid var(--cpx-border);
  border-radius: 999px;
  padding: 5px 12px;

  color: var(--cpx-text);
  background: var(--cpx-surface);

  font-family: inherit;
  font-size: 12px;
  font-weight: 700;

  cursor: pointer;
  transition: border-color 0.18s ease, transform 0.18s ease;
}

#${ROOT_ID} .cpx-swatch i {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18);
}

#${ROOT_ID} .cpx-swatch.active {
  border-color: var(--cpx-accent);
  box-shadow: 0 0 0 1px var(--cpx-accent);
}

#${ROOT_ID} .cpx-panel-hint {
  margin: 7px 0 0;
  color: var(--cpx-muted);
  font-size: 12px;
  line-height: 1.6;
}

#${ROOT_ID} .cpx-btn {
  min-height: 36px;

  border: 0;
  border-radius: 999px;
  padding: 7px 16px;

  color: var(--cpx-accent-text);
  background: var(--cpx-accent);

  font-family: inherit;
  font-size: 13px;
  font-weight: 800;

  cursor: pointer;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  transition:
    transform 0.15s ease,
    filter 0.15s ease,
    background 0.2s ease;
}

#${ROOT_ID} .cpx-btn:hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

#${ROOT_ID} .cpx-btn:active {
  transform: translateY(0) scale(0.98);
}

#${ROOT_ID} .cpx-btn.is-done {
  background: var(--cpx-accent-2);
  animation: cpx-pulse 600ms ease-out both;
}

#${ROOT_ID} .cpx-btn.ghost {
  border: 1px solid var(--cpx-border);
  color: var(--cpx-text);
  background: var(--cpx-surface-2);
  box-shadow: none;
}

#${ROOT_ID} .cpx-btn.ghost.active {
  border-color: var(--cpx-accent);
  color: var(--cpx-accent);
}

#${ROOT_ID} .cpx-btn.danger {
  color: #fff5f0;
  background: #c0392b;
}

#${ROOT_ID} .cpx-btn.small {
  min-height: 30px;
  padding: 4px 12px;
  font-size: 12px;
}

#${ROOT_ID} .cpx-body {
  position: relative;
  z-index: 2;

  display: block;
  flex: 1 1 auto;

  min-width: 0;
  min-height: 0;

  overflow-x: hidden;
  overflow-y: auto;

  padding: 20px;

  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

#${ROOT_ID} .cpx-body.cpx-flash {
  animation: cpx-fade-in 240ms ease-out both;
}

#${ROOT_ID} .cpx-muted {
  color: var(--cpx-muted);
}

#${ROOT_ID} .cpx-muted.small {
  font-size: 12px;
}

#${ROOT_ID} .cpx-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 10px;
  margin-bottom: 14px;
}

#${ROOT_ID} .cpx-list-head p {
  margin: 0;
  font-size: 13px;
}

#${ROOT_ID} .cpx-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 14px;
}

#${ROOT_ID} .cpx-card {
  position: relative;

  min-width: 0;
  overflow: hidden;

  border: 1px solid var(--cpx-border);
  border-radius: var(--cpx-radius-sm);

  background: var(--cpx-surface);

  cursor: pointer;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

#${ROOT_ID} .cpx-card::after {
  content: "";

  position: absolute;
  inset: 0;
  z-index: 3;

  opacity: 0;
  pointer-events: none;

  background: linear-gradient(115deg, transparent 34%, var(--cpx-sheen) 50%, transparent 66%);
  transform: translateX(-120%);
}

#${ROOT_ID} .cpx-card:hover,
#${ROOT_ID} .cpx-card:focus-visible {
  border-color: var(--cpx-accent);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.24);
  transform: translateY(-4px);
  outline: none;
}

#${ROOT_ID} .cpx-card:focus-visible {
  box-shadow: 0 0 0 2px var(--cpx-accent), 0 14px 34px rgba(0, 0, 0, 0.24);
}

#${ROOT_ID} .cpx-card:hover::after,
#${ROOT_ID} .cpx-card:focus-visible::after {
  animation: cpx-sheen 550ms ease-out;
}

#${ROOT_ID} .cpx-card:active {
  transform: scale(0.985);
}

#${ROOT_ID} .cpx-card-media {
  position: relative;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  background: var(--cpx-media-bg);
}

#${ROOT_ID} .cpx-card-media img,
#${ROOT_ID} .cpx-detail-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

#${ROOT_ID} .cpx-card-media img {
  transition: transform 0.35s ease;
}

#${ROOT_ID} .cpx-card:hover .cpx-card-media img,
#${ROOT_ID} .cpx-card:focus-visible .cpx-card-media img {
  transform: scale(1.03);
}

#${ROOT_ID}.cpx-enter .cpx-card {
  animation: cpx-card-in 300ms ease-out both;
}

#${ROOT_ID}.cpx-enter .cpx-detail-media {
  animation: cpx-media-in 320ms cubic-bezier(0.22, 0.9, 0.28, 1) both;
}

#${ROOT_ID}.cpx-enter .cpx-detail-main {
  animation: cpx-fade-up 300ms ease-out 90ms both;
}

#${ROOT_ID} .cpx-avatar {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;
  height: 100%;

  color: var(--cpx-accent);

  font-family: var(--cpx-font-display);
  font-size: 52px;
  font-weight: 800;

  opacity: 0.85;
}

#${ROOT_ID} .cpx-avatar.large {
  font-size: 88px;
}

#${ROOT_ID} .cpx-num {
  position: absolute;
  top: 8px;
  left: 8px;

  padding: 2px 9px;
  border-radius: 999px;

  color: var(--cpx-accent-text);
  background: var(--cpx-accent);

  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.1em;
}

#${ROOT_ID} .cpx-card-info {
  position: relative;
  z-index: 2;

  min-width: 0;
  padding: 10px 12px 12px;
}

#${ROOT_ID} .cpx-card-info h3 {
  overflow: hidden;

  margin: 0 0 7px;

  color: var(--cpx-text);
  font-family: var(--cpx-font-display);
  font-size: 15px;

  text-overflow: ellipsis;
  white-space: nowrap;
}

#${ROOT_ID} .cpx-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

#${ROOT_ID} .cpx-tag {
  display: inline-flex;
  align-items: center;

  max-width: 100%;
  border: 1px solid transparent;
  border-radius: 999px;
  padding: 2px 9px;

  overflow: hidden;

  font-size: 11px;
  font-weight: 700;
  line-height: 1.5;

  text-overflow: ellipsis;
  white-space: nowrap;
}

#${ROOT_ID} .cpx-tag-x {
  flex: 0 0 auto;

  margin-left: 6px;
  border: 0;
  padding: 0;

  color: inherit;
  background: none;

  font-size: 12px;
  font-weight: 900;
  line-height: 1;

  cursor: pointer;
}

#${ROOT_ID} .cpx-empty {
  display: flex;
  flex-direction: column;
  align-items: center;

  gap: 12px;
  padding: 56px 20px;

  border: 1px dashed var(--cpx-border);
  border-radius: var(--cpx-radius-sm);

  color: var(--cpx-muted);
  text-align: center;
}

#${ROOT_ID} .cpx-empty p {
  margin: 0;
  font-size: 15px;
}

#${ROOT_ID} .cpx-detail {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 20px;
}

#${ROOT_ID} .cpx-detail-media {
  position: relative;

  align-self: start;
  aspect-ratio: 3 / 4;

  overflow: hidden;
  border: 1px solid var(--cpx-border);
  border-radius: var(--cpx-radius-sm);

  background: var(--cpx-media-bg);
}

#${ROOT_ID} .cpx-detail-main {
  min-width: 0;
}

#${ROOT_ID} .cpx-detail-main h3 {
  margin: 0 0 10px;

  color: var(--cpx-text);

  font-family: var(--cpx-font-display);
  font-size: 26px;
}

#${ROOT_ID} .cpx-detail-tags {
  margin-bottom: 14px;
}

#${ROOT_ID} .cpx-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));

  gap: 8px;
  margin: 0 0 16px;
}

#${ROOT_ID} .cpx-stat {
  padding: 9px 12px;

  border: 1px solid var(--cpx-border);
  border-radius: var(--cpx-radius-sm);

  background: var(--cpx-surface);
}

#${ROOT_ID} .cpx-stat dt {
  margin: 0;

  color: var(--cpx-muted);

  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

#${ROOT_ID} .cpx-stat dd {
  margin: 3px 0 0;
  font-size: 14px;
  font-weight: 600;
}

#${ROOT_ID} .cpx-story {
  margin-bottom: 12px;
  padding: 13px 15px;

  border: 1px solid var(--cpx-border);
  border-left: 3px solid var(--cpx-accent);
  border-radius: var(--cpx-radius-sm);

  background: var(--cpx-surface);
}

#${ROOT_ID} .cpx-story h5 {
  margin: 0 0 6px;

  color: var(--cpx-accent);

  font-family: var(--cpx-font-display);
  font-size: 14px;
}

#${ROOT_ID} .cpx-story p {
  margin: 0;

  font-family: var(--cpx-story-font);
  font-size: var(--cpx-story-size);
  line-height: var(--cpx-story-lh);
  letter-spacing: var(--cpx-story-ls);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

#${ROOT_ID} .cpx-cg-section { margin-top: 16px; }
#${ROOT_ID} .cpx-cg-section > h4 {
  margin: 0 0 10px;
  color: var(--cpx-accent);
  font-family: var(--cpx-font-display);
  font-size: 15px;
}
#${ROOT_ID} .cpx-cg-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}
#${ROOT_ID} .cpx-cg-card {
  overflow: hidden;
  border: 1px solid var(--cpx-border);
  border-radius: var(--cpx-radius-sm);
  background: var(--cpx-surface);
  transition: border-color 0.18s ease, transform 0.18s ease;
}
#${ROOT_ID} .cpx-cg-card:hover {
  border-color: var(--cpx-accent);
  transform: translateY(-2px);
}
#${ROOT_ID} .cpx-cg-thumb,
#${ROOT_ID} .cpx-cg-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: 16 / 10;
  border: 0;
  padding: 0;
  background: var(--cpx-media-bg);
}
#${ROOT_ID} .cpx-cg-thumb { cursor: zoom-in; }
#${ROOT_ID} .cpx-cg-thumb img,
#${ROOT_ID} .cpx-cg-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
#${ROOT_ID} .cpx-cg-placeholder {
  padding: 16px;
  color: var(--cpx-muted);
  text-align: center;
  font-size: 12px;
}
#${ROOT_ID} .cpx-cg-title {
  margin: 0;
  padding: 9px 11px;
  font-size: 13px;
  font-weight: 700;
  overflow-wrap: anywhere;
}
#${ROOT_ID} .cpx-cg-empty {
  margin: 0;
  color: var(--cpx-muted);
  font-size: 13px;
}

#${ROOT_ID} .cpx-detail-actions,
#${ROOT_ID} .cpx-editor-actions {
  display: flex;
  flex-wrap: wrap;

  gap: 8px;
  margin-top: 16px;
}

#${ROOT_ID} .cpx-edit {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

#${ROOT_ID} .cpx-section {
  min-width: 0;
  padding: 16px;

  border: 1px solid var(--cpx-border);
  border-radius: var(--cpx-radius-sm);

  background: var(--cpx-surface);
}

#${ROOT_ID} .cpx-section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;

  gap: 8px;
  margin-bottom: 12px;
}

#${ROOT_ID} .cpx-section-head h4 {
  margin: 0;

  color: var(--cpx-accent);

  font-family: var(--cpx-font-display);
  font-size: 15px;
}

#${ROOT_ID} .cpx-form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

#${ROOT_ID} .cpx-field {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 5px;
}

#${ROOT_ID} .cpx-field.wide {
  grid-column: 1 / -1;
}

#${ROOT_ID} .cpx-field label {
  color: var(--cpx-muted);

  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

#${ROOT_ID} .cpx-field input[type="text"],
#${ROOT_ID} .cpx-field textarea,
#${ROOT_ID} .cpx-field select,
#${ROOT_ID} .cpx-tag-composer input[type="text"],
#${ROOT_ID} .cpx-tag-composer select {
  width: 100%;
  min-width: 0;

  border: 1px solid var(--cpx-border);
  border-radius: var(--cpx-radius-sm);
  padding: 8px 11px;

  color: var(--cpx-text);
  background: var(--cpx-surface-2);

  font-family: inherit;
  font-size: 13px;
}

#${ROOT_ID} .cpx-field textarea {
  min-height: 88px;
  resize: vertical;
  line-height: 1.6;
}

#${ROOT_ID} .cpx-field input:focus,
#${ROOT_ID} .cpx-field textarea:focus,
#${ROOT_ID} .cpx-field select:focus,
#${ROOT_ID} .cpx-tag-composer input:focus,
#${ROOT_ID} .cpx-tag-composer select:focus {
  outline: 2px solid var(--cpx-accent);
  outline-offset: 1px;
}

#${ROOT_ID} .cpx-color-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;

  min-width: 0;
  gap: 8px;
}

#${ROOT_ID} .cpx-color-row input[type="color"] {
  width: 36px;
  height: 36px;

  border: 1px solid var(--cpx-border);
  border-radius: 8px;
  padding: 2px;

  background: var(--cpx-surface-2);
  cursor: pointer;
}

#${ROOT_ID} .cpx-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

#${ROOT_ID} .cpx-preset-btn {
  min-height: 30px;

  border: 1px solid var(--cpx-border);
  border-radius: 999px;
  padding: 4px 12px;

  font-family: inherit;
  font-size: 12px;
  font-weight: 700;

  cursor: pointer;
}

#${ROOT_ID} .cpx-tag-composer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;

  gap: 8px;
  margin-top: 10px;
}

#${ROOT_ID} .cpx-tag-composer input[type="text"] {
  flex: 1 1 180px;
}

#${ROOT_ID} .cpx-tag-composer select {
  width: auto;
}

#${ROOT_ID} .cpx-story-edit {
  margin-bottom: 12px;
  padding: 13px;

  border: 1px solid var(--cpx-border);
  border-radius: var(--cpx-radius-sm);

  background: var(--cpx-surface-2);
}

#${ROOT_ID} .cpx-story-edit .cpx-field + .cpx-field {
  margin-top: 8px;
}

#${ROOT_ID} .cpx-story-edit-head {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 8px;
  margin-bottom: 8px;
}

#${ROOT_ID} .cpx-cg-preview {
  width: min(100%, 320px);
  aspect-ratio: 16 / 10;
  margin-top: 9px;
  overflow: hidden;
  border: 1px solid var(--cpx-border);
  border-radius: var(--cpx-radius-sm);
  background: var(--cpx-media-bg);
}

#${ROOT_ID} .cpx-cg-lightbox {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 22px;
  background: rgba(3, 5, 10, 0.88);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  animation: cpx-fade-in 180ms ease-out both;
}
#${ROOT_ID} .cpx-cg-lightbox-panel {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  width: min(100%, 1080px);
  max-height: 100%;
}
#${ROOT_ID} .cpx-cg-lightbox-figure {
  min-width: 0;
  margin: 0;
  text-align: center;
}
#${ROOT_ID} .cpx-cg-lightbox-figure img {
  display: block;
  max-width: 100%;
  max-height: calc(var(--cpx-vh, 100vh) - 150px);
  margin: 0 auto;
  border-radius: var(--cpx-radius-sm);
  object-fit: contain;
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.55);
  animation: cpx-cg-in 240ms ease-out both;
}
#${ROOT_ID} .cpx-cg-lightbox-caption {
  margin-top: 10px;
  color: #f5f7fb;
  font-size: 13px;
}
#${ROOT_ID} .cpx-cg-lightbox-caption strong {
  display: block;
  margin-bottom: 3px;
  font-size: 16px;
}
#${ROOT_ID} .cpx-cg-lightbox-nav,
#${ROOT_ID} .cpx-cg-lightbox-close {
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: #fff;
  background: rgba(20, 24, 34, 0.82);
  cursor: pointer;
}
#${ROOT_ID} .cpx-cg-lightbox-nav {
  width: 44px;
  height: 44px;
  border-radius: 999px;
  font-size: 23px;
}
#${ROOT_ID} .cpx-cg-lightbox-close {
  position: absolute;
  top: 0;
  right: 0;
  min-width: 40px;
  min-height: 40px;
  border-radius: 999px;
  font-size: 20px;
  transform: translate(35%, -35%);
}

#${ROOT_ID} .cpx-body::-webkit-scrollbar,
#${ROOT_ID} .cpx-subpanel::-webkit-scrollbar,
#${ROOT_ID} .cpx-top-actions::-webkit-scrollbar,
#${ROOT_ID} .cpx-presets::-webkit-scrollbar {
  width: 8px;
  height: 5px;
}

#${ROOT_ID} .cpx-body::-webkit-scrollbar-thumb,
#${ROOT_ID} .cpx-subpanel::-webkit-scrollbar-thumb,
#${ROOT_ID} .cpx-top-actions::-webkit-scrollbar-thumb,
#${ROOT_ID} .cpx-presets::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--cpx-border);
}

/* 手机端由 JavaScript 按 visualViewport.width 强制启用。 */
#${ROOT_ID}.cpx-mobile {
  position: fixed !important;
  top: 0 !important;
  right: auto !important;
  bottom: auto !important;
  left: 0 !important;

  display: flex !important;
  align-items: stretch !important;
  justify-content: stretch !important;

  width: var(--cpx-vw, 100vw) !important;
  height: var(--cpx-vh, 100dvh) !important;
  min-height: 0 !important;
  max-height: var(--cpx-vh, 100dvh) !important;

  margin: 0 !important;

  padding-top: env(safe-area-inset-top) !important;
  padding-right: env(safe-area-inset-right) !important;
  padding-bottom: env(safe-area-inset-bottom) !important;
  padding-left: env(safe-area-inset-left) !important;

  overflow: hidden !important;

  background: var(--cpx-shell-bg) !important;

  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

#${ROOT_ID}.cpx-mobile .cpx-shell {
  display: flex !important;
  flex: 1 1 auto !important;
  flex-direction: column !important;

  width: 100% !important;
  height: 100% !important;
  min-width: 0 !important;
  min-height: 0 !important;
  max-width: none !important;
  max-height: none !important;

  margin: 0 !important;

  border: 0 !important;
  border-radius: 0 !important;

  overflow: hidden !important;
  box-shadow: none !important;
}

/* 移动端默认使用简化动效：仅保留按压、面板展开、页面切换与保存反馈 */
#${ROOT_ID}.cpx-mobile .cpx-ambience i {
  animation: none !important;
}

#${ROOT_ID}.cpx-mobile .cpx-card::after {
  display: none !important;
}

#${ROOT_ID}.cpx-mobile.cpx-enter .cpx-card {
  animation: none !important;
}

#${ROOT_ID}.cpx-mobile .cpx-theme-switch {
  display: none !important;
}

#${ROOT_ID}.cpx-mobile .cpx-topbar {
  display: flex !important;
  flex: 0 0 auto !important;
  flex-direction: column !important;
  align-items: stretch !important;
  justify-content: flex-start !important;

  gap: 9px !important;
  padding: 10px 12px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-topbar > div:first-child {
  min-width: 0 !important;
}

#${ROOT_ID}.cpx-mobile .cpx-eyebrow {
  overflow: hidden !important;

  margin-bottom: 2px !important;

  font-size: 9px !important;
  line-height: 1.3 !important;
  letter-spacing: 0.08em !important;

  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

#${ROOT_ID}.cpx-mobile .cpx-title {
  overflow: hidden !important;

  margin: 0 !important;

  font-size: 17px !important;
  line-height: 1.25 !important;

  text-overflow: ellipsis !important;
  white-space: nowrap !important;
}

#${ROOT_ID}.cpx-mobile .cpx-top-actions {
  display: flex !important;
  flex: 0 0 auto !important;
  flex-wrap: nowrap !important;
  align-items: center !important;

  width: 100% !important;
  min-width: 0 !important;

  gap: 6px !important;
  padding-bottom: 2px !important;

  overflow-x: auto !important;
  overflow-y: hidden !important;

  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

#${ROOT_ID}.cpx-mobile .cpx-top-actions::-webkit-scrollbar,
#${ROOT_ID}.cpx-mobile .cpx-theme-switch::-webkit-scrollbar,
#${ROOT_ID}.cpx-mobile .cpx-presets::-webkit-scrollbar {
  display: none;
}

#${ROOT_ID}.cpx-mobile .cpx-seg {
  flex: 0 0 auto !important;
}

#${ROOT_ID}.cpx-mobile .cpx-seg-btn {
  min-height: 34px !important;
  padding: 6px 13px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-subpanel {
  max-height: calc(var(--cpx-vh, 100dvh) * 0.62) !important;
  padding: 11px 12px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-swatches {
  flex-wrap: nowrap !important;
  padding-bottom: 3px !important;
  overflow-x: auto !important;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

#${ROOT_ID}.cpx-mobile .cpx-swatch {
  flex: 0 0 auto !important;
  min-height: 38px !important;
  white-space: nowrap !important;
}

#${ROOT_ID}.cpx-mobile .cpx-entry-seg {
  display: flex !important;
  width: 100% !important;
}

#${ROOT_ID}.cpx-mobile .cpx-entry-seg .cpx-seg-btn {
  flex: 1 1 0 !important;
  min-height: 44px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-top-actions > .cpx-btn {
  flex: 0 0 auto !important;

  min-height: 36px !important;
  padding: 7px 13px !important;

  white-space: nowrap !important;
}

#${ROOT_ID}.cpx-mobile .cpx-body {
  display: block !important;
  flex: 1 1 auto !important;

  width: 100% !important;
  min-width: 0 !important;
  min-height: 0 !important;

  overflow-x: hidden !important;
  overflow-y: auto !important;

  padding: 12px !important;

  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

#${ROOT_ID}.cpx-mobile .cpx-list-head {
  align-items: flex-start !important;
  margin-bottom: 11px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-list-head .cpx-btn {
  flex: 0 0 auto !important;
}

#${ROOT_ID}.cpx-mobile .cpx-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 10px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-card,
#${ROOT_ID}.cpx-mobile .cpx-card-info {
  min-width: 0 !important;
}

#${ROOT_ID}.cpx-mobile .cpx-card-info {
  padding: 8px 9px 10px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-card-info h3 {
  margin-bottom: 6px !important;
  font-size: 14px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-tag {
  padding: 2px 7px !important;
  font-size: 10px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-detail {
  display: flex !important;
  flex-direction: column !important;
  gap: 14px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-detail-media {
  width: min(72vw, 280px) !important;
  max-width: 100% !important;
  margin: 0 auto !important;
}

#${ROOT_ID}.cpx-mobile .cpx-detail-main {
  width: 100% !important;
  min-width: 0 !important;
}

#${ROOT_ID}.cpx-mobile .cpx-detail-main h3 {
  font-size: 23px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-stats {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
}

#${ROOT_ID}.cpx-mobile .cpx-story {
  padding: 11px 12px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-cg-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 9px !important;
}
#${ROOT_ID}.cpx-mobile .cpx-cg-lightbox { padding: 12px !important; }
#${ROOT_ID}.cpx-mobile .cpx-cg-lightbox-panel {
  grid-template-columns: 42px minmax(0, 1fr) 42px !important;
  gap: 7px !important;
}
#${ROOT_ID}.cpx-mobile .cpx-cg-lightbox-nav {
  width: 42px !important;
  height: 42px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-edit {
  gap: 12px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-section {
  min-width: 0 !important;
  padding: 12px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-section-head {
  align-items: flex-start !important;
}

#${ROOT_ID}.cpx-mobile .cpx-form-grid {
  grid-template-columns: 1fr !important;
  gap: 10px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-field,
#${ROOT_ID}.cpx-mobile .cpx-field.wide {
  min-width: 0 !important;
  grid-column: auto !important;
}

#${ROOT_ID}.cpx-mobile .cpx-field input[type="text"],
#${ROOT_ID}.cpx-mobile .cpx-field textarea,
#${ROOT_ID}.cpx-mobile .cpx-field select,
#${ROOT_ID}.cpx-mobile .cpx-tag-composer input[type="text"],
#${ROOT_ID}.cpx-mobile .cpx-tag-composer select {
  min-width: 0 !important;
  font-size: 16px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-tag-composer {
  align-items: stretch !important;
}

#${ROOT_ID}.cpx-mobile .cpx-tag-composer input[type="text"] {
  flex: 1 1 100% !important;
  width: 100% !important;
}

#${ROOT_ID}.cpx-mobile .cpx-tag-composer select {
  flex: 1 1 auto !important;
  width: auto !important;
}

#${ROOT_ID}.cpx-mobile .cpx-color-row input[type="color"] {
  width: 42px !important;
  height: 42px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-presets {
  display: flex !important;
  flex-wrap: nowrap !important;

  max-width: 100% !important;
  padding-bottom: 3px !important;

  overflow-x: auto !important;
  overflow-y: hidden !important;

  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

#${ROOT_ID}.cpx-mobile .cpx-preset-btn {
  flex: 0 0 auto !important;
  min-height: 36px !important;
  white-space: nowrap !important;
}

#${ROOT_ID}.cpx-mobile .cpx-editor-actions,
#${ROOT_ID}.cpx-mobile .cpx-detail-actions {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;

  gap: 8px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-editor-actions .cpx-btn,
#${ROOT_ID}.cpx-mobile .cpx-detail-actions .cpx-btn {
  width: 100% !important;
  min-height: 44px !important;
  padding: 9px 10px !important;
}

#${ROOT_ID}.cpx-mobile .cpx-empty {
  padding: 38px 12px !important;
}

/* ------------------------------------------------------------------ */
/* 灵鉴印浮窗（挂在图鉴根节点之外，主色由 JS 注入）                    */
/* ------------------------------------------------------------------ */

.cpx-sigil-root,
.cpx-sigil-root * {
  box-sizing: border-box;
}

.cpx-sigil-root {
  position: fixed;
  top: var(--cpx-sigil-top, auto);
  right: var(--cpx-sigil-x, 24px);
  bottom: var(--cpx-sigil-y, 24px);
  left: var(--cpx-sigil-left, auto);
  z-index: 2147482000;

  width: var(--cpx-sigil-size, 56px);
  height: var(--cpx-sigil-size, 56px);

  font-family: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;

  transform: scale(var(--cpx-sigil-scale, 1));
  transform-origin: var(--cpx-sigil-origin, 100% 100%);
  transition: opacity 0.2s ease;

  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}

.cpx-sigil-root.is-hidden {
  opacity: 0;
  pointer-events: none;
}

.cpx-sigil-root.is-dragging {
  transition: none;
}

/* 面板绝对定位在灵鉴印四周，按落点自动翻转方向，拖到任何角落都不出屏 */
.cpx-sigil-panel {
  position: absolute;
  right: calc(100% + 12px);
  bottom: 0;

  width: min(224px, calc(var(--cpx-sigil-vw, 100vw) - 28px));
  max-height: calc(var(--cpx-sigil-vh, 100vh) - 28px);
  padding: 12px;

  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;

  border: 1px solid var(--cpx-flow-line, rgba(99, 226, 198, 0.7));
  border-radius: 16px;

  color: var(--cpx-sigil-ink, #f2f6ff);
  background: var(--cpx-flow-wash, rgba(99, 226, 198, 0.26));

  box-shadow: 0 14px 40px var(--cpx-flow-shadow, rgba(8, 14, 26, 0.26));
  backdrop-filter: blur(14px) saturate(1.35);
  -webkit-backdrop-filter: blur(14px) saturate(1.35);

  opacity: 0;
  transform: translateX(10px) scale(0.96);
  transform-origin: 100% 100%;
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.cpx-sigil-root.side-left .cpx-sigil-panel {
  right: auto;
  left: calc(100% + 12px);
  transform: translateX(-10px) scale(0.96);
  transform-origin: 0% 100%;
}

.cpx-sigil-root.side-top .cpx-sigil-panel {
  top: 0;
  bottom: auto;
  transform-origin: 100% 0%;
}

.cpx-sigil-root.side-top.side-left .cpx-sigil-panel {
  transform-origin: 0% 0%;
}

.cpx-sigil-root.is-stack .cpx-sigil-panel {
  top: auto;
  right: 0;
  bottom: calc(100% + 12px);
  left: auto;

  width: min(258px, calc(var(--cpx-sigil-vw, 100vw) - 32px));

  transform: translateY(10px) scale(0.96);
  transform-origin: 100% 100%;
}

.cpx-sigil-root.is-stack.side-left .cpx-sigil-panel {
  right: auto;
  left: 0;
  transform-origin: 0% 100%;
}

.cpx-sigil-root.is-stack.side-top .cpx-sigil-panel {
  top: calc(100% + 12px);
  bottom: auto;
  transform: translateY(-10px) scale(0.96);
  transform-origin: 100% 0%;
}

.cpx-sigil-root.is-stack.side-top.side-left .cpx-sigil-panel {
  transform-origin: 0% 0%;
}

.cpx-sigil-root.is-open .cpx-sigil-panel {
  opacity: 1;
  transform: translate(var(--cpx-sigil-panel-dx, 0px), var(--cpx-sigil-panel-dy, 0px));
  pointer-events: auto;
}

.cpx-sigil-title {
  margin: 0 0 9px;
  color: var(--cpx-sigil-sub, rgba(242, 246, 255, 0.66));
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.16em;
}

.cpx-sigil-hint {
  margin: 9px 0 0;
  color: var(--cpx-sigil-sub, rgba(242, 246, 255, 0.66));
  font-size: 11px;
  line-height: 1.5;
}

.cpx-sigil-mode {
  display: flex;
  align-items: center;

  width: 100%;
  gap: 10px;
  min-height: 46px;

  border: 1px solid var(--cpx-sigil-chip-line, rgba(255, 255, 255, 0.24));
  border-radius: 12px;
  padding: 8px 10px;

  color: inherit;
  background: var(--cpx-sigil-chip, rgba(255, 255, 255, 0.16));

  font-family: inherit;
  text-align: left;

  cursor: pointer;
  transition: border-color 0.18s ease, background 0.18s ease, transform 0.15s ease;
}

.cpx-sigil-mode + .cpx-sigil-mode {
  margin-top: 8px;
}

.cpx-sigil-mode svg {
  flex: none;
  width: 20px;
  height: 20px;
}

.cpx-sigil-copy {
  flex: 1 1 auto;
  min-width: 0;
}

.cpx-sigil-mode b {
  display: block;
  font-size: 13px;
  font-weight: 800;
}

.cpx-sigil-mode span {
  display: block;
  margin-top: 2px;
  color: var(--cpx-sigil-sub, rgba(242, 246, 255, 0.62));
  font-size: 11px;
}

.cpx-sigil-mode.viewer svg {
  color: var(--cpx-flow-1, #63e2c6);
}

.cpx-sigil-mode.admin svg {
  color: var(--cpx-flow-2, #b7a3ff);
}

.cpx-sigil-mode:hover,
.cpx-sigil-mode:focus-visible {
  border-color: var(--cpx-flow-1, #63e2c6);
  background: var(--cpx-sigil-chip-hover, rgba(255, 255, 255, 0.26));
  outline: none;
}

.cpx-sigil-mode.admin:hover,
.cpx-sigil-mode.admin:focus-visible {
  border-color: var(--cpx-flow-2, #b7a3ff);
}

.cpx-sigil-mode:active {
  transform: scale(0.98);
}

/* 灵鉴印本体：不再有黑色底片，只剩用户自定义的流光 */
.cpx-sigil-btn {
  position: relative;

  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;
  height: 100%;

  border: 0;
  border-radius: 50%;
  padding: 0;

  color: var(--cpx-flow-1, #63e2c6);
  background: transparent;

  cursor: grab;
  box-shadow: none;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;

  filter: drop-shadow(0 2px 5px var(--cpx-flow-shadow, rgba(8, 14, 26, 0.3)));
  transition: transform 0.15s ease;
}

.cpx-sigil-btn svg {
  position: relative;
  z-index: 2;
  width: 76%;
  height: 76%;
}

/* 流光环：锥形渐变遮罩成圆环，颜色与流速由用户设计 */
.cpx-sigil-btn::before {
  content: "";

  position: absolute;
  inset: 0;
  z-index: 1;

  border-radius: 50%;
  background: transparent;
  pointer-events: none;
}

@supports ((-webkit-mask: radial-gradient(#000, #000)) or (mask: radial-gradient(#000, #000))) {
  .cpx-sigil-btn::before {
    background: var(--cpx-flow-ring, conic-gradient(from 0deg, #63e2c6, #b7a3ff, #63e2c6));
    -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2.5px));
    mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2.5px));
    animation: cpx-flow-spin var(--cpx-flow-duration, 7s) linear infinite;
    animation-play-state: var(--cpx-flow-play, running);
  }
}

.cpx-sigil-btn::after {
  content: "";

  position: absolute;
  inset: -18%;
  z-index: 0;

  border-radius: 50%;
  background: var(--cpx-flow-aura, radial-gradient(circle, rgba(99, 226, 198, 0.34), transparent 68%));

  filter: blur(5px);
  opacity: var(--cpx-flow-aura-opacity, 1);
  pointer-events: none;

  animation: cpx-flow-breathe var(--cpx-flow-duration, 7s) ease-in-out infinite;
  animation-play-state: var(--cpx-flow-play, running);
}

.cpx-sigil-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--cpx-flow-1, #63e2c6);
}

.cpx-sigil-btn:active {
  transform: scale(0.94);
}

.cpx-sigil-root.is-dragging .cpx-sigil-btn {
  cursor: grabbing;
  transform: scale(1.06);
}

/* 外观面板里的流光与字体控件 */
#${ROOT_ID} .cpx-panel-inline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

#${ROOT_ID} .cpx-flow-chip {
  width: 34px;
  height: 34px;
  border: 1px solid var(--cpx-border);
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.2);
}

#${ROOT_ID} .cpx-stepper {
  display: inline-flex;
  align-items: center;

  gap: 6px;
  padding: 3px;

  border: 1px solid var(--cpx-border);
  border-radius: 999px;
  background: var(--cpx-surface-2);
}

#${ROOT_ID} .cpx-stepper span {
  min-width: 54px;
  color: var(--cpx-text);
  font-size: 12px;
  font-weight: 800;
  text-align: center;
}

#${ROOT_ID} .cpx-stepper button {
  width: 28px;
  height: 28px;

  border: 0;
  border-radius: 50%;

  color: var(--cpx-accent-text);
  background: var(--cpx-accent);

  font-family: inherit;
  font-size: 15px;
  font-weight: 900;
  line-height: 1;

  cursor: pointer;
}

#${ROOT_ID} .cpx-font-sample {
  display: block;

  margin-top: 8px;
  padding: 10px 12px;

  border: 1px dashed var(--cpx-border);
  border-radius: var(--cpx-radius-sm);

  color: var(--cpx-text);
  background: var(--cpx-surface);

  font-family: var(--cpx-story-font);
  font-size: var(--cpx-story-size);
  line-height: var(--cpx-story-lh);
  letter-spacing: var(--cpx-story-ls);
  white-space: pre-wrap;
}

/* 普通网页的兼容入口：文字胶囊按钮 */
.cpx-launcher {
  position: fixed;
  right: max(22px, env(safe-area-inset-right));
  bottom: max(22px, env(safe-area-inset-bottom));
  z-index: 2147482000;

  display: inline-flex;
  align-items: center;

  gap: 9px;
  min-height: 46px;
  padding: 11px 20px 11px 16px;

  border: 1px solid var(--cpx-flow-line, rgba(99, 226, 198, 0.7));
  border-radius: 999px;

  color: var(--cpx-sigil-ink, #f2f6ff);
  background: var(--cpx-flow-wash, rgba(99, 226, 198, 0.26));

  font-family: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  font-size: 14px;
  font-weight: 700;

  cursor: pointer;
  box-shadow: 0 10px 30px var(--cpx-flow-shadow, rgba(8, 14, 26, 0.26));
  backdrop-filter: blur(12px) saturate(1.3);
  -webkit-backdrop-filter: blur(12px) saturate(1.3);
}

.cpx-launcher svg {
  flex: none;
  width: 18px;
  height: 18px;
  color: var(--cpx-flow-1, #63e2c6);
}

@keyframes cpx-flow-spin {
  to {
    transform: rotate(1turn);
  }
}

@keyframes cpx-flow-breathe {
  0%, 100% { opacity: 0.55; transform: scale(0.96); }
  50% { opacity: 1; transform: scale(1.06); }
}

@keyframes cpx-shell-in {
  from { opacity: 0; transform: translateY(14px) scale(0.985); }
  to { opacity: 1; transform: none; }
}

@keyframes cpx-shell-out {
  from { opacity: 1; transform: none; }
  to { opacity: 0; transform: translateY(6px) scale(0.99); }
}

@keyframes cpx-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes cpx-fade-out {
  from { opacity: 1; }
  to { opacity: 0; }
}

@keyframes cpx-fade-up {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}

@keyframes cpx-card-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: none; }
}

@keyframes cpx-media-in {
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: none; }
}

@keyframes cpx-cg-in {
  from { opacity: 0; transform: translateX(12px); }
  to { opacity: 1; transform: none; }
}

@keyframes cpx-sheen {
  from { opacity: 0.9; transform: translateX(-120%); }
  to { opacity: 0; transform: translateX(120%); }
}

@keyframes cpx-veil-sweep {
  0% { opacity: 0; transform: translateX(-40%); }
  35% { opacity: 0.28; }
  100% { opacity: 0; transform: translateX(40%); }
}

@keyframes cpx-drift {
  from { opacity: 0.45; transform: translate3d(0, 0, 0); }
  to { opacity: 0.68; transform: translate3d(4%, -5%, 0); }
}

@keyframes cpx-panel-in {
  from { opacity: 0; transform: translateY(-6px); }
  to { opacity: 1; transform: none; }
}

@keyframes cpx-underline {
  from { opacity: 0; transform: scaleX(0.2); }
  to { opacity: 1; transform: none; }
}

@keyframes cpx-pulse {
  0% { transform: scale(1); }
  40% { transform: scale(1.04); }
  100% { transform: scale(1); }
}


@media (max-width: 380px) {
  #${ROOT_ID}.cpx-mobile .cpx-grid {
    grid-template-columns: 1fr !important;
  }

  #${ROOT_ID}.cpx-mobile .cpx-stats,
  #${ROOT_ID}.cpx-mobile .cpx-editor-actions,
  #${ROOT_ID}.cpx-mobile .cpx-detail-actions {
    grid-template-columns: 1fr !important;
  }

  #${ROOT_ID}.cpx-mobile .cpx-cg-grid {
    grid-template-columns: 1fr !important;
  }
}

/* 低动态偏好：保留焦点色与结果文案，停止漂移、流光与进场 */
@media (prefers-reduced-motion: reduce) {
  #${ROOT_ID} .cpx-ambience i,
  #${ROOT_ID} .cpx-card::after,
  #${ROOT_ID} .cpx-veil,
  .cpx-sigil-btn,
  .cpx-sigil-btn::before,
  .cpx-sigil-btn::after {
    animation: none !important;
  }

  #${ROOT_ID}.cpx-enter .cpx-card,
  #${ROOT_ID}.cpx-enter .cpx-detail-media,
  #${ROOT_ID}.cpx-enter .cpx-detail-main,
  #${ROOT_ID}.cpx-opening .cpx-shell,
  #${ROOT_ID}.cpx-opening .cpx-topbar,
  #${ROOT_ID}.cpx-opening .cpx-body {
    animation-duration: 120ms !important;
    animation-delay: 0ms !important;
    animation-name: cpx-fade-in !important;
  }

  #${ROOT_ID} .cpx-card:hover,
  #${ROOT_ID} .cpx-card:focus-visible {
    transform: none;
  }

  #${ROOT_ID} .cpx-card-media img {
    transition: none !important;
  }
}
`;

  /* ------------------------------------------------------------------ */
  /* 状态                                                                */
  /* ------------------------------------------------------------------ */

  var state = {
    settings: loadSettings(),

    visible: false,
    mode: 'viewer',
    view: 'list',
    selectedId: '',
    lightboxIndex: -1,

    panelOpen: false,
    enter: false,
    opening: false,
    closing: false,

    newTagText: '',
    newTagMode: 'solid',
    newTagColor: '#39d2ff',
    newTagColor2: '#5865f2',
    newTagColor3: '#eb459e',
    newTagTextColor: '#f7fbff',
  };

  function save() {
    persistSettings(state.settings);
  }

  function selectedCharacter() {
    for (var index = 0; index < state.settings.characters.length; index++) {
      if (state.settings.characters[index].id === state.selectedId) {
        return state.settings.characters[index];
      }
    }

    return null;
  }

  function selectedIndex() {
    for (var index = 0; index < state.settings.characters.length; index++) {
      if (state.settings.characters[index].id === state.selectedId) {
        return index;
      }
    }

    return -1;
  }

  function themeMeta() {
    for (var index = 0; index < THEMES.length; index++) {
      if (THEMES[index].id === state.settings.theme) {
        return THEMES[index];
      }
    }

    return THEMES[0];
  }

  function themeTokens() {
    return THEME_TOKENS[state.settings.theme] || THEME_TOKENS.xianxia;
  }

  function currentPresets() {
    return THEME_PRESETS[state.settings.theme] || THEME_PRESETS.cyber;
  }

  function headerTitle() {
    if (state.view === 'edit') {
      return '后台编辑';
    }

    if (state.view === 'detail') {
      var character = selectedCharacter();
      return (character && character.name) || '角色信息';
    }

    return state.mode === 'admin' ? '图鉴后台' : '角色图鉴';
  }

  /* ------------------------------------------------------------------ */
  /* 样式计算                                                            */
  /* ------------------------------------------------------------------ */

  function buildColorBackground(style) {
    if (style.mode !== 'gradient') {
      return style.color || '#39d2ff';
    }

    var colors = [style.color || '#39d2ff', style.color2 || '#5865f2', style.color3].filter(
      Boolean
    );

    return 'linear-gradient(' + (style.angle || 135) + 'deg, ' + colors.join(', ') + ')';
  }

  function tagStyleCss(tag) {
    var background =
      tag.mode === 'gradient' ? buildColorBackground(tag) : tag.color || '#39d2ff';

    return (
      'border-color:' +
      (tag.color || '#39d2ff') +
      ';background:' +
      background +
      ';color:' +
      (tag.textColor || '#f7fbff') +
      ';box-shadow:0 0 14px ' +
      (tag.color || '#39d2ff') +
      '33;'
    );
  }

  function nameStyleCss(character) {
    var style = character.nameStyle || { mode: 'solid', color: '#f8fbff' };

    if (style.mode === 'gradient') {
      return (
        'background:' +
        buildColorBackground(style) +
        ';background-clip:text;-webkit-background-clip:text;color:transparent;' +
        '-webkit-text-fill-color:transparent;text-shadow:0 0 18px ' +
        (style.color || '#f8fbff') +
        '55;'
      );
    }

    return (
      'color:' +
      (style.color || 'inherit') +
      ';text-shadow:0 0 16px ' +
      (style.color || '#f8fbff') +
      '44;'
    );
  }

  function presetChipCss(preset) {
    var background = buildColorBackground({
      mode: 'gradient',
      color: preset.color,
      color2: preset.color2,
      color3: preset.color3,
      angle: preset.angle,
    });

    return (
      'background:' + background + ';border-color:' + preset.color + ';color:' + preset.textColor + ';'
    );
  }

  /* ------------------------------------------------------------------ */
  /* HTML 渲染                                                           */
  /* ------------------------------------------------------------------ */

  function renderTagsHtml(tags, editable) {
    if (!tags.length) {
      return (
        '<span class="cpx-muted small">' +
        (editable ? '还没有标签，在下方添加' : '暂无标签') +
        '</span>'
      );
    }

    return tags
      .map(function (tag, index) {
        var inner = esc(tag.text);

        if (editable) {
          inner +=
            '<button type="button" class="cpx-tag-x" data-action="remove-tag" data-index="' +
            index +
            '" aria-label="删除标签 ' +
            escAttr(tag.text) +
            '">×</button>';
        }

        return (
          '<span class="cpx-tag" style="' + escAttr(tagStyleCss(tag)) + '">' + inner + '</span>'
        );
      })
      .join('');
  }

  function renderListView() {
    var characters = state.settings.characters;

    var head =
      '<div class="cpx-list-head">' +
      '<p class="cpx-muted">共收录 ' +
      characters.length +
      ' 位角色' +
      (state.mode === 'admin' ? ' · 管理模式' : '') +
      '</p>' +
      (state.mode === 'admin'
        ? '<button type="button" class="cpx-btn" data-action="add-character">+ 新增角色</button>'
        : '') +
      '</div>';

    if (!characters.length) {
      return (
        head +
        '<div class="cpx-empty">' +
        '<p>图鉴还是一片空白</p>' +
        '<button type="button" class="cpx-btn" data-action="add-character">收录第一位角色</button>' +
        '</div>'
      );
    }

    var cards = characters
      .map(function (character, index) {
        var media = character.image
          ? '<img src="' +
            escAttr(character.image) +
            '" alt="' +
            escAttr(character.name) +
            '" loading="lazy">'
          : '<div class="cpx-avatar" aria-hidden="true">' +
            esc(firstNameChar(character.name)) +
            '</div>';

        var delay = Math.min(index * 32, 384);

        return (
          '<article class="cpx-card" data-action="select-character" data-id="' +
          escAttr(character.id) +
          '" role="button" tabindex="0" style="animation-delay:' +
          delay +
          'ms">' +
          '<div class="cpx-card-media">' +
          media +
          '<span class="cpx-num">No.' +
          padNum(index + 1) +
          '</span>' +
          '</div>' +
          '<div class="cpx-card-info">' +
          '<h3 style="' +
          escAttr(nameStyleCss(character)) +
          '">' +
          esc(character.name || '未命名角色') +
          '</h3>' +
          '<div class="cpx-tags">' +
          renderTagsHtml(normalizedTags(character.tags), false) +
          '</div>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');

    return head + '<div class="cpx-grid">' + cards + '</div>';
  }

  function renderDetailView() {
    var character = selectedCharacter();

    if (!character) {
      return renderListView();
    }

    var index = selectedIndex();

    var media = character.image
      ? '<img src="' + escAttr(character.image) + '" alt="' + escAttr(character.name) + '">'
      : '<div class="cpx-avatar large" aria-hidden="true">' +
        esc(firstNameChar(character.name)) +
        '</div>';

    var stories = character.stories
      .filter(function (story) {
        return story.title.trim() || story.content.trim();
      })
      .map(function (story) {
        return (
          '<div class="cpx-story">' +
          '<h5>' +
          esc(story.title || '角色故事') +
          '</h5>' +
          '<p>' +
          esc(story.content) +
          '</p>' +
          '</div>'
        );
      })
      .join('');

    var supplement = character.supplement
      ? '<div class="cpx-story"><h5>补充设定</h5><p>' + esc(character.supplement) + '</p></div>'
      : '';

    var cgs = normalizeCgs(character.cgs);

    var cgsHtml = cgs.length
      ? '<div class="cpx-cg-grid">' +
        cgs
          .map(function (cg, cgIndex) {
            var title = cg.title || 'CG ' + (cgIndex + 1);

            var thumb = cg.image
              ? '<button type="button" class="cpx-cg-thumb" data-action="open-cg" data-index="' +
                cgIndex +
                '" aria-label="查看 ' +
                escAttr(title) +
                '"><img src="' +
                escAttr(cg.image) +
                '" alt="' +
                escAttr(title) +
                '" loading="lazy"></button>'
              : '<div class="cpx-cg-placeholder">暂无图片</div>';

            return (
              '<article class="cpx-cg-card">' +
              thumb +
              '<h5 class="cpx-cg-title">' +
              esc(title) +
              '</h5></article>'
            );
          })
          .join('') +
        '</div>'
      : '<p class="cpx-cg-empty">暂无角色CG。</p>';

    var cgSection = '<section class="cpx-cg-section"><h4>角色CG</h4>' + cgsHtml + '</section>';

    var actionsHtml =
      state.mode === 'admin'
        ? '<div class="cpx-detail-actions">' +
          '<button type="button" class="cpx-btn" data-action="start-edit">编辑</button>' +
          '<button type="button" class="cpx-btn ghost" data-action="duplicate">复制</button>' +
          '<button type="button" class="cpx-btn danger" data-action="delete">删除</button>' +
          '</div>'
        : '';

    return (
      '<section class="cpx-detail">' +
      '<div class="cpx-detail-media">' +
      media +
      '</div>' +
      '<div class="cpx-detail-main">' +
      '<p class="cpx-eyebrow">No.' +
      padNum(index + 1) +
      '</p>' +
      '<h3 style="' +
      escAttr(nameStyleCss(character)) +
      '">' +
      esc(character.name || '未命名角色') +
      '</h3>' +
      '<div class="cpx-tags cpx-detail-tags">' +
      renderTagsHtml(normalizedTags(character.tags), false) +
      '</div>' +
      '<dl class="cpx-stats">' +
      '<div class="cpx-stat"><dt>年龄</dt><dd>' +
      esc(character.age || '未知') +
      '</dd></div>' +
      '<div class="cpx-stat"><dt>种族</dt><dd>' +
      esc(character.race || '未知') +
      '</dd></div>' +
      '<div class="cpx-stat"><dt>性别</dt><dd>' +
      esc(character.gender || '未知') +
      '</dd></div>' +
      '</dl>' +
      supplement +
      stories +
      cgSection +
      actionsHtml +
      '</div>' +
      '</section>'
    );
  }

  function renderPresetButtons(action) {
    return currentPresets()
      .map(function (preset, index) {
        return (
          '<button type="button" class="cpx-preset-btn" style="' +
          escAttr(presetChipCss(preset)) +
          '" data-action="' +
          action +
          '" data-index="' +
          index +
          '">' +
          esc(preset.name) +
          '</button>'
        );
      })
      .join('');
  }

  function renderEditView() {
    var character = selectedCharacter();

    if (!character) {
      return renderListView();
    }

    var nameColorInputs =
      '<input type="color" value="' +
      escAttr(character.nameStyle.color) +
      '" data-bind="nameStyle.color" aria-label="名字主色">';

    if (character.nameStyle.mode === 'gradient') {
      nameColorInputs +=
        '<input type="color" value="' +
        escAttr(character.nameStyle.color2 || '#a78bfa') +
        '" data-bind="nameStyle.color2" aria-label="名字第二色">' +
        '<input type="color" value="' +
        escAttr(character.nameStyle.color3 || '#ffffff') +
        '" data-bind="nameStyle.color3" aria-label="名字第三色">';
    }

    var draftTag = {
      text: state.newTagText.trim() || '标签预览',
      mode: state.newTagMode,
      color: state.newTagColor,
      color2: state.newTagColor2,
      color3: state.newTagColor3,
      textColor: state.newTagTextColor,
      angle: 135,
    };

    var tagColorInputs =
      '<input type="color" value="' +
      escAttr(state.newTagColor) +
      '" data-bind="draft.color" aria-label="标签主色">';

    if (state.newTagMode === 'gradient') {
      tagColorInputs +=
        '<input type="color" value="' +
        escAttr(state.newTagColor2) +
        '" data-bind="draft.color2" aria-label="标签第二色">' +
        '<input type="color" value="' +
        escAttr(state.newTagColor3) +
        '" data-bind="draft.color3" aria-label="标签第三色">';
    }

    tagColorInputs +=
      '<input type="color" value="' +
      escAttr(state.newTagTextColor) +
      '" data-bind="draft.textColor" aria-label="标签文字颜色">';

    var storiesHtml = character.stories
      .map(function (story, index) {
        return (
          '<div class="cpx-story-edit">' +
          '<div class="cpx-story-edit-head">' +
          '<span class="cpx-muted small">段落 ' +
          (index + 1) +
          '</span>' +
          '<button type="button" class="cpx-btn ghost small" data-action="remove-story" data-index="' +
          index +
          '">删除</button>' +
          '</div>' +
          '<div class="cpx-field">' +
          '<label>标题</label>' +
          '<input type="text" value="' +
          escAttr(story.title) +
          '" data-bind="story.title" data-index="' +
          index +
          '" placeholder="如：初入江湖">' +
          '</div>' +
          '<div class="cpx-field">' +
          '<label>内容</label>' +
          '<textarea data-bind="story.content" data-index="' +
          index +
          '" placeholder="写下这段故事...">' +
          esc(story.content) +
          '</textarea>' +
          '</div>' +
          '</div>'
        );
      })
      .join('');

    var cgsHtml = (Array.isArray(character.cgs) ? character.cgs : [])
      .map(normalizeCg)
      .map(function (cg, index) {
        var preview =
          '<div class="cpx-cg-preview"' +
          (cg.image ? '' : ' hidden') +
          '>' +
          (cg.image
            ? '<img src="' +
              escAttr(cg.image) +
              '" alt="' +
              escAttr(cg.title || 'CG ' + (index + 1)) +
              '" loading="lazy">'
            : '') +
          '</div>';

        return (
          '<div class="cpx-story-edit">' +
          '<div class="cpx-story-edit-head">' +
          '<span class="cpx-muted small">CG ' +
          (index + 1) +
          '</span>' +
          '<button type="button" class="cpx-btn ghost small" data-action="removeCg" data-index="' +
          index +
          '">删除</button></div>' +
          '<div class="cpx-field"><label>标题</label>' +
          '<input type="text" value="' +
          escAttr(cg.title) +
          '" data-bind="cg.title" data-index="' +
          index +
          '" placeholder="如：月下初见"></div>' +
          '<div class="cpx-field"><label>图片 URL</label>' +
          '<input type="text" value="' +
          escAttr(cg.image) +
          '" data-bind="cg.image" data-index="' +
          index +
          '" placeholder="https://..."></div>' +
          preview +
          '</div>'
        );
      })
      .join('');

    return (
      '<section class="cpx-edit">' +
      '<div class="cpx-section">' +
      '<div class="cpx-section-head"><h4>基础信息</h4></div>' +
      '<div class="cpx-form-grid">' +
      '<div class="cpx-field"><label>名字</label>' +
      '<input type="text" value="' +
      escAttr(character.name) +
      '" data-bind="name" placeholder="角色名字"></div>' +
      '<div class="cpx-field"><label>年龄</label>' +
      '<input type="text" value="' +
      escAttr(character.age) +
      '" data-bind="age" placeholder="如：二十有三"></div>' +
      '<div class="cpx-field"><label>种族</label>' +
      '<input type="text" value="' +
      escAttr(character.race) +
      '" data-bind="race" placeholder="如：人族"></div>' +
      '<div class="cpx-field"><label>性别</label>' +
      '<input type="text" value="' +
      escAttr(character.gender) +
      '" data-bind="gender" placeholder="性别"></div>' +
      '<div class="cpx-field wide"><label>立绘图片 URL</label>' +
      '<input type="text" value="' +
      escAttr(character.image) +
      '" data-bind="image" placeholder="https://..."></div>' +
      '<div class="cpx-field wide"><label>补充设定</label>' +
      '<textarea data-bind="supplement" placeholder="其他补充说明...">' +
      esc(character.supplement) +
      '</textarea></div>' +
      '</div>' +
      '</div>' +
      '<div class="cpx-section">' +
      '<div class="cpx-section-head">' +
      '<h4>名字样式</h4>' +
      '<div class="cpx-presets">' +
      renderPresetButtons('name-preset') +
      '</div>' +
      '</div>' +
      '<div class="cpx-form-grid">' +
      '<div class="cpx-field"><label>模式</label>' +
      '<select data-bind="nameStyle.mode">' +
      '<option value="solid"' +
      (character.nameStyle.mode === 'solid' ? ' selected' : '') +
      '>纯色</option>' +
      '<option value="gradient"' +
      (character.nameStyle.mode === 'gradient' ? ' selected' : '') +
      '>渐变</option>' +
      '</select></div>' +
      '<div class="cpx-field"><label>颜色</label>' +
      '<div class="cpx-color-row">' +
      nameColorInputs +
      '</div></div>' +
      '</div>' +
      '<p style="margin:12px 0 0;">预览：' +
      '<span id="cpx-name-preview" style="font-size:20px;font-weight:800;' +
      escAttr(nameStyleCss(character)) +
      '">' +
      esc(character.name || '角色名字') +
      '</span></p>' +
      '</div>' +
      '<div class="cpx-section">' +
      '<div class="cpx-section-head">' +
      '<h4>标签</h4>' +
      '<div class="cpx-presets">' +
      renderPresetButtons('tag-preset') +
      '</div>' +
      '</div>' +
      '<div class="cpx-tags">' +
      renderTagsHtml(normalizedTags(character.tags), true) +
      '</div>' +
      '<div class="cpx-tag-composer">' +
      '<input type="text" value="' +
      escAttr(state.newTagText) +
      '" data-bind="draft.text" placeholder="标签内容，回车添加" aria-label="新标签内容">' +
      '<select data-bind="draft.mode" aria-label="标签配色模式">' +
      '<option value="solid"' +
      (state.newTagMode === 'solid' ? ' selected' : '') +
      '>纯色</option>' +
      '<option value="gradient"' +
      (state.newTagMode === 'gradient' ? ' selected' : '') +
      '>渐变</option>' +
      '</select>' +
      '<div class="cpx-color-row">' +
      tagColorInputs +
      '</div>' +
      '<span id="cpx-draft-tag" class="cpx-tag" style="' +
      escAttr(tagStyleCss(draftTag)) +
      '">' +
      esc(draftTag.text) +
      '</span>' +
      '<button type="button" class="cpx-btn small" data-action="add-tag">添加</button>' +
      '</div>' +
      '</div>' +
      '<div class="cpx-section">' +
      '<div class="cpx-section-head">' +
      '<h4>角色故事</h4>' +
      '<button type="button" class="cpx-btn ghost small" data-action="add-story">+ 添加段落</button>' +
      '</div>' +
      storiesHtml +
      '</div>' +
      '<div class="cpx-section">' +
      '<div class="cpx-section-head">' +
      '<h4>角色CG</h4>' +
      '<button type="button" class="cpx-btn ghost small" data-action="addCg">+ 新增CG</button>' +
      '</div>' +
      cgsHtml +
      '</div>' +
      '<div class="cpx-editor-actions">' +
      '<button type="button" class="cpx-btn" data-action="finish-edit">保存并预览</button>' +
      '<button type="button" class="cpx-btn ghost" data-action="duplicate">复制此角色</button>' +
      '<button type="button" class="cpx-btn danger" data-action="delete">删除此角色</button>' +
      '</div>' +
      '</section>'
    );
  }

  function renderModeSwitch() {
    var viewerActive = state.mode === 'viewer';

    return (
      '<div class="cpx-seg" role="group" aria-label="图鉴模式">' +
      '<button type="button" class="cpx-seg-btn' +
      (viewerActive ? ' active' : '') +
      '" data-action="to-viewer" aria-pressed="' +
      (viewerActive ? 'true' : 'false') +
      '">阅览</button>' +
      '<button type="button" class="cpx-seg-btn admin' +
      (viewerActive ? '' : ' active') +
      '" data-action="to-admin" aria-pressed="' +
      (viewerActive ? 'false' : 'true') +
      '">管理</button>' +
      '</div>'
    );
  }

  function renderFlowRow() {
    var flow = state.settings.sigilFlow;
    var resolved = resolvedFlow();
    var gradient = flow.mode === 'gradient';

    var colorInputs =
      '<input type="color" value="' +
      escAttr(resolved.color) +
      '" data-bind="flow.color" aria-label="流光主色">';

    if (gradient) {
      colorInputs +=
        '<input type="color" value="' +
        escAttr(resolved.color2) +
        '" data-bind="flow.color2" aria-label="流光第二色">' +
        '<input type="color" value="' +
        escAttr(resolved.color3) +
        '" data-bind="flow.color3" aria-label="流光第三色">';
    }

    var speeds = FLOW_SPEEDS.map(function (item) {
      return (
        '<button type="button" class="cpx-swatch' +
        (flow.speed === item.id ? ' active' : '') +
        '" data-action="set-flow-speed" data-speed="' +
        escAttr(item.id) +
        '" aria-pressed="' +
        (flow.speed === item.id ? 'true' : 'false') +
        '">' +
        esc(item.label) +
        '</button>'
      );
    }).join('');

    var glows = FLOW_GLOWS.map(function (item) {
      return (
        '<button type="button" class="cpx-swatch' +
        (flow.glow === item.id ? ' active' : '') +
        '" data-action="set-flow-glow" data-glow="' +
        escAttr(item.id) +
        '" aria-pressed="' +
        (flow.glow === item.id ? 'true' : 'false') +
        '">' +
        esc(item.label) +
        '</button>'
      );
    }).join('');

    return (
      '<div class="cpx-panel-row">' +
      '<span class="cpx-panel-label">灵鉴印流光（可自由设计）</span>' +
      '<div class="cpx-seg cpx-entry-seg" role="group" aria-label="流光配色模式">' +
      '<button type="button" class="cpx-seg-btn' +
      (gradient ? '' : ' active') +
      '" data-action="set-flow-mode" data-flow-mode="solid" aria-pressed="' +
      (gradient ? 'false' : 'true') +
      '">纯色流光</button>' +
      '<button type="button" class="cpx-seg-btn admin' +
      (gradient ? ' active' : '') +
      '" data-action="set-flow-mode" data-flow-mode="gradient" aria-pressed="' +
      (gradient ? 'true' : 'false') +
      '">渐变流光</button>' +
      '</div>' +
      '<div class="cpx-panel-inline">' +
      colorInputs +
      '<span class="cpx-flow-chip" id="cpx-flow-chip" style="background:' +
      escAttr(flowChipCss()) +
      '" aria-hidden="true"></span>' +
      '<button type="button" class="cpx-btn ghost small" data-action="reset-flow">回归主题色</button>' +
      '</div>' +
      '<div class="cpx-swatches" style="margin-top:8px">' +
      speeds +
      '</div>' +
      '<div class="cpx-swatches" style="margin-top:8px">' +
      glows +
      '</div>' +
      '<div class="cpx-presets" style="margin-top:8px">' +
      renderPresetButtons('flow-preset') +
      '</div>' +
      '<div class="cpx-panel-inline">' +
      '<span class="cpx-muted small">灵鉴印已去掉黑色底片，按住即可拖到任意位置，手机与电脑通用。</span>' +
      '<button type="button" class="cpx-btn ghost small" data-action="reset-sigil-pos">位置复位</button>' +
      '</div>' +
      '</div>'
    );
  }

  function renderFontRow() {
    var font = state.settings.storyFont;

    var families = STORY_FONTS.map(function (item) {
      return (
        '<button type="button" class="cpx-swatch' +
        (font.family === item.id ? ' active' : '') +
        '" data-action="set-story-font" data-font="' +
        escAttr(item.id) +
        '" style="font-family:' +
        escAttr(item.stack) +
        '" aria-pressed="' +
        (font.family === item.id ? 'true' : 'false') +
        '">' +
        esc(item.label) +
        '</button>'
      );
    }).join('');

    var lines = LINE_HEIGHTS.map(function (item) {
      var active = Math.abs(font.lineHeight - item.value) < 0.06;

      return (
        '<button type="button" class="cpx-seg-btn' +
        (active ? ' active' : '') +
        '" data-action="set-line-height" data-line-height="' +
        item.value +
        '" aria-pressed="' +
        (active ? 'true' : 'false') +
        '">' +
        esc(item.label) +
        '</button>'
      );
    }).join('');

    return (
      '<div class="cpx-panel-row">' +
      '<span class="cpx-panel-label">故事正文字体</span>' +
      '<div class="cpx-swatches">' +
      families +
      '</div>' +
      '<div class="cpx-panel-inline">' +
      '<span class="cpx-stepper">' +
      '<button type="button" data-action="story-size-down" aria-label="减小字号">−</button>' +
      '<span>' +
      font.size +
      ' px</span>' +
      '<button type="button" data-action="story-size-up" aria-label="增大字号">+</button>' +
      '</span>' +
      '<span class="cpx-muted small">行距</span>' +
      '<span class="cpx-seg">' +
      lines +
      '</span>' +
      '</div>' +
      '<span class="cpx-font-sample">' +
      esc(FONT_SAMPLE) +
      '</span>' +
      '</div>'
    );
  }

  function renderSubpanel() {
    if (!state.panelOpen) {
      return '';
    }

    var swatches = THEMES.map(function (theme) {
      var tokens = THEME_TOKENS[theme.id] || THEME_TOKENS.xianxia;

      return (
        '<button type="button" class="cpx-swatch' +
        (state.settings.theme === theme.id ? ' active' : '') +
        '" data-action="set-theme" data-theme-id="' +
        escAttr(theme.id) +
        '" aria-pressed="' +
        (state.settings.theme === theme.id ? 'true' : 'false') +
        '"><i style="background:linear-gradient(135deg,' +
        escAttr(tokens.accent) +
        ',' +
        escAttr(tokens.accent2) +
        ')"></i>' +
        esc(theme.label) +
        '</button>'
      );
    }).join('');

    var launcherActive = state.settings.entryMode !== 'button';
    var buttonLabel = IS_TAVERN ? '输入区按钮' : '页面按钮';

    var hint = launcherActive
      ? '右下角常驻「灵鉴印」浮窗，可拖动摆放，展开后直达浏览或管理模式。'
      : IS_TAVERN
      ? '使用酒馆输入区的「' + BUTTON_NAME + '」按钮打开图鉴，浮窗不再显示。'
      : '使用页面右下角的「' + BUTTON_NAME + '」按钮打开图鉴，灵鉴印浮窗不再显示。';

    return (
      '<div class="cpx-subpanel">' +
      '<div class="cpx-panel-row">' +
      '<span class="cpx-panel-label">主题</span>' +
      '<div class="cpx-swatches">' +
      swatches +
      '</div>' +
      '</div>' +
      '<div class="cpx-panel-row">' +
      '<span class="cpx-panel-label">图鉴入口（二选一）</span>' +
      '<div class="cpx-seg cpx-entry-seg" role="group" aria-label="图鉴入口方式">' +
      '<button type="button" class="cpx-seg-btn' +
      (launcherActive ? ' active' : '') +
      '" data-action="set-entry" data-entry="launcher" aria-pressed="' +
      (launcherActive ? 'true' : 'false') +
      '">悬浮灵鉴印</button>' +
      '<button type="button" class="cpx-seg-btn admin' +
      (launcherActive ? '' : ' active') +
      '" data-action="set-entry" data-entry="button" aria-pressed="' +
      (launcherActive ? 'false' : 'true') +
      '">' +
      esc(buttonLabel) +
      '</button>' +
      '</div>' +
      '<p class="cpx-panel-hint">' +
      esc(hint) +
      '</p>' +
      '</div>' +
      renderFlowRow() +
      renderFontRow() +
      '</div>'
    );
  }

  function renderShell() {
    var meta = themeMeta();

    var pills = THEMES.map(function (theme) {
      return (
        '<button type="button" class="cpx-theme-pill' +
        (state.settings.theme === theme.id ? ' active' : '') +
        '" data-action="set-theme" data-theme-id="' +
        escAttr(theme.id) +
        '">' +
        esc(theme.label) +
        '</button>'
      );
    }).join('');

    var topActions =
      '<div class="cpx-theme-switch" role="group" aria-label="切换主题">' + pills + '</div>';

    topActions += renderModeSwitch();

    topActions +=
      '<button type="button" class="cpx-btn ghost' +
      (state.panelOpen ? ' active' : '') +
      '" data-action="toggle-panel" aria-expanded="' +
      (state.panelOpen ? 'true' : 'false') +
      '">外观</button>';

    if (state.view !== 'list') {
      topActions += '<button type="button" class="cpx-btn ghost" data-action="back">返回</button>';
    }

    topActions += '<button type="button" class="cpx-btn ghost" data-action="close">关闭</button>';

    var bodyHtml;

    if (state.view === 'detail') {
      bodyHtml = renderDetailView();
    } else if (state.view === 'edit') {
      bodyHtml = renderEditView();
    } else {
      bodyHtml = renderListView();
    }

    return (
      '<div class="cpx-shell">' +
      '<div class="cpx-ambience" aria-hidden="true">' +
      '<i class="g1"></i><i class="g2"></i><i class="g3"></i><b></b>' +
      '</div>' +
      '<header class="cpx-topbar">' +
      '<div>' +
      '<p class="cpx-eyebrow">' +
      esc(meta.subtitle) +
      '</p>' +
      '<h2 class="cpx-title">' +
      esc(headerTitle()) +
      '</h2>' +
      '</div>' +
      '<div class="cpx-top-actions">' +
      topActions +
      '</div>' +
      '</header>' +
      renderSubpanel() +
      '<main class="cpx-body">' +
      bodyHtml +
      '</main>' +
      '<div class="cpx-veil" aria-hidden="true"></div>' +
      '</div>' +
      renderLightbox()
    );
  }

  function renderLightbox() {
    var character = selectedCharacter();

    if (!character || state.lightboxIndex < 0) {
      return '';
    }

    var cgs = normalizeCgs(character.cgs).filter(function (cg) {
      return cg.image;
    });

    if (!cgs.length) {
      state.lightboxIndex = -1;
      return '';
    }

    var index = ((state.lightboxIndex % cgs.length) + cgs.length) % cgs.length;
    var cg = cgs[index];
    var title = cg.title || 'CG ' + (index + 1);

    return (
      '<div class="cpx-cg-lightbox" role="dialog" aria-modal="true" aria-label="角色CG预览">' +
      '<div class="cpx-cg-lightbox-panel">' +
      '<button type="button" class="cpx-cg-lightbox-nav" data-action="prev-cg" aria-label="上一张">‹</button>' +
      '<figure class="cpx-cg-lightbox-figure">' +
      '<img src="' +
      escAttr(cg.image) +
      '" alt="' +
      escAttr(title) +
      '">' +
      '<figcaption class="cpx-cg-lightbox-caption"><strong>' +
      esc(character.name || '未命名角色') +
      '</strong>' +
      esc(title) +
      ' · ' +
      (index + 1) +
      ' / ' +
      cgs.length +
      '</figcaption></figure>' +
      '<button type="button" class="cpx-cg-lightbox-nav" data-action="next-cg" aria-label="下一张">›</button>' +
      '<button type="button" class="cpx-cg-lightbox-close" data-action="close-cg" aria-label="关闭CG预览">×</button>' +
      '</div></div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* 根节点、缩放探针与视口同步                                          */
  /* ------------------------------------------------------------------ */

  var modalEl = null;
  var probeEl = null;
  var insetProbeEl = null;
  var sigilPlacement = null;
  var sigilPanelHeight = 0;
  var sigilCorrectionFrame = 0;
  var sigilCorrectionPasses = 0;
  var sigilPanelFrame = 0;
  var sigilPanelTimer = null;
  var sigilSettleTimers = [];
  var removeViewportListeners = null;
  var sweepTimer = null;
  var openingTimer = null;
  var closingTimer = null;

  /*
   * 缩放探针宽度固定 100px，用 getBoundingClientRect 实测宿主
   * （SillyTavern 手机端「UI 缩放」会给 body/html 加 zoom 或 scale）
   * 对该区域的缩放倍率，再把可视尺寸换算回本地坐标系。
   */
  function measureZoom() {
    var zoom = 1;

    if (probeEl) {
      try {
        var probeRect = probeEl.getBoundingClientRect();

        if (probeRect.width > 0 && isFinite(probeRect.width)) {
          zoom = probeRect.width / 100;
        }
      } catch (error) {
        zoom = 1;
      }
    }

    if (!zoom || !isFinite(zoom) || zoom <= 0) {
      zoom = 1;
    }

    return zoom;
  }

  function viewportSize() {
    var viewport = HOST_WIN.visualViewport;

    var fallbackWidth =
      HOST_WIN.innerWidth || HOST_DOC.documentElement.clientWidth || 1024;

    var fallbackHeight =
      HOST_WIN.innerHeight || HOST_DOC.documentElement.clientHeight || 768;

    return {
      width: Math.round(viewport && viewport.width ? viewport.width : fallbackWidth),
      height: Math.round(viewport && viewport.height ? viewport.height : fallbackHeight),
    };
  }

  function coarsePointer() {
    try {
      return !!(
        HOST_WIN.matchMedia &&
        (HOST_WIN.matchMedia('(hover: none)').matches ||
          HOST_WIN.matchMedia('(pointer: coarse)').matches)
      );
    } catch (error) {
      return false;
    }
  }

  function deviceTier(width) {
    if (width <= 600) {
      return 'phone';
    }

    if (width <= 1024) {
      return 'tablet';
    }

    return 'desktop';
  }

  /* 安全区用带 env() 内边距的探针实测出来，JS 才能把它算进夹取范围 */
  function safeAreaInsets() {
    if (!insetProbeEl) {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }

    try {
      var computed = HOST_WIN.getComputedStyle(insetProbeEl);

      return {
        top: parseFloat(computed.paddingTop) || 0,
        right: parseFloat(computed.paddingRight) || 0,
        bottom: parseFloat(computed.paddingBottom) || 0,
        left: parseFloat(computed.paddingLeft) || 0,
      };
    } catch (error) {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
  }

  /*
   * 可见区域一律用「客户端坐标」描述：position: fixed 的 left/top 与
   * getBoundingClientRect 都在这套坐标系里。平板上视觉视口与布局视口经常不一致
   * （宿主缩放、分屏、软键盘、页面缩放），只按 visualViewport 的宽高算 right/bottom
   * 就会把灵鉴印推到屏幕之外，这里改成实测可见矩形再夹取。
   */
  function visibleRect() {
    var docEl = HOST_DOC.documentElement;

    var layoutWidth = (docEl && docEl.clientWidth) || HOST_WIN.innerWidth || 1024;
    var layoutHeight = (docEl && docEl.clientHeight) || HOST_WIN.innerHeight || 768;

    var viewport = HOST_WIN.visualViewport;

    var width = layoutWidth;
    var height = layoutHeight;
    var left = 0;
    var top = 0;

    if (viewport && viewport.width > 0 && viewport.height > 0) {
      width = Math.min(viewport.width, layoutWidth);
      height = Math.min(viewport.height, layoutHeight);
      left = viewport.offsetLeft || 0;
      top = viewport.offsetTop || 0;
    }

    left = Math.max(0, Math.min(left, Math.max(0, layoutWidth - width)));
    top = Math.max(0, Math.min(top, Math.max(0, layoutHeight - height)));

    return {
      left: left,
      top: top,
      width: Math.max(160, width),
      height: Math.max(160, height),
    };
  }


  function clearViewportBinding() {
    if (typeof removeViewportListeners === 'function') {
      removeViewportListeners();
    }
  }

  function bindVisibleViewport() {
    clearViewportBinding();

    if (!modalEl || !state.visible) {
      return;
    }

    var visualViewport = HOST_WIN.visualViewport;
    var frameId = 0;

    function updateViewport() {
      frameId = 0;

      if (!modalEl || !state.visible) {
        return;
      }

      /*
       * 只同步宽度判断和可视尺寸。
       * 不使用 offsetTop 或 offsetLeft，避免手机端重复位移。
       */
      var size = viewportSize();
      var zoom = measureZoom();

      modalEl.style.setProperty('--cpx-vw', Math.round(size.width / zoom) + 'px');
      modalEl.style.setProperty(
        '--cpx-vh',
        Math.round(Math.max(240, size.height) / zoom) + 'px'
      );

      modalEl.classList.toggle('cpx-mobile', isMobileWidth(size.width));
    }

    function scheduleViewportUpdate() {
      if (frameId) {
        HOST_WIN.cancelAnimationFrame(frameId);
      }

      frameId = HOST_WIN.requestAnimationFrame(updateViewport);
    }

    updateViewport();

    HOST_WIN.addEventListener('resize', scheduleViewportUpdate);
    HOST_WIN.addEventListener('orientationchange', scheduleViewportUpdate);

    if (visualViewport) {
      visualViewport.addEventListener('resize', scheduleViewportUpdate);
      visualViewport.addEventListener('scroll', scheduleViewportUpdate);
    }

    removeViewportListeners = function () {
      if (frameId) {
        HOST_WIN.cancelAnimationFrame(frameId);
        frameId = 0;
      }

      HOST_WIN.removeEventListener('resize', scheduleViewportUpdate);
      HOST_WIN.removeEventListener('orientationchange', scheduleViewportUpdate);

      if (visualViewport) {
        visualViewport.removeEventListener('resize', scheduleViewportUpdate);
        visualViewport.removeEventListener('scroll', scheduleViewportUpdate);
      }

      if (modalEl) {
        modalEl.classList.remove('cpx-mobile');
        modalEl.style.removeProperty('--cpx-vw');
        modalEl.style.removeProperty('--cpx-vh');
      }

      removeViewportListeners = null;
    };
  }

  /* ------------------------------------------------------------------ */
  /* 动效播放（只在状态切换时运行，正文保持静态）                        */
  /* ------------------------------------------------------------------ */

  function playThemeSweep() {
    if (!modalEl || !state.visible || prefersReducedMotion()) {
      return;
    }

    clearTimeout(sweepTimer);
    modalEl.classList.remove('cpx-sweep');

    try {
      modalEl.getBoundingClientRect();
    } catch (error) {
      /* 忽略：只为触发重排 */
    }

    modalEl.classList.add('cpx-sweep');

    sweepTimer = setTimeout(function () {
      if (modalEl) {
        modalEl.classList.remove('cpx-sweep');
      }
    }, 340);
  }

  function playBodyFlash() {
    if (!modalEl || !state.visible || prefersReducedMotion()) {
      return;
    }

    var body = modalEl.querySelector('.cpx-body');

    if (!body) {
      return;
    }

    body.classList.add('cpx-flash');

    setTimeout(function () {
      body.classList.remove('cpx-flash');
    }, 280);
  }

  function applyStoryFont() {
    if (!modalEl) {
      return;
    }

    var font = state.settings.storyFont;
    var meta = storyFontMeta(font.family);

    modalEl.style.setProperty('--cpx-story-font', meta.stack);
    modalEl.style.setProperty('--cpx-story-size', font.size + 'px');
    modalEl.style.setProperty('--cpx-story-lh', String(font.lineHeight));
    modalEl.style.setProperty('--cpx-story-ls', font.size >= 17 ? '0.02em' : '0.01em');
  }

  function render() {
    if (!modalEl) {
      return;
    }

    if (!state.visible) {
      clearViewportBinding();

      modalEl.classList.remove('cpx-mobile');
      modalEl.classList.remove('cpx-enter');
      modalEl.classList.remove('cpx-opening');
      modalEl.classList.remove('cpx-sweep');
      modalEl.classList.remove('cpx-closing');

      modalEl.style.removeProperty('--cpx-vw');
      modalEl.style.removeProperty('--cpx-vh');

      modalEl.style.display = 'none';
      modalEl.innerHTML = '';

      syncSigilVisibility();

      return;
    }

    /*
     * 先渲染内容再显示，避免部分手机 WebView
     * 在空节点状态下计算出错误尺寸。
     */
    applyStoryFont();

    modalEl.setAttribute('data-theme', state.settings.theme);
    modalEl.setAttribute('aria-label', headerTitle());

    modalEl.classList.toggle('cpx-enter', state.enter && !prefersReducedMotion());
    modalEl.classList.toggle('cpx-opening', state.opening && !prefersReducedMotion());

    modalEl.innerHTML = renderShell();
    modalEl.style.display = 'flex';

    state.enter = false;

    if (state.opening) {
      state.opening = false;

      clearTimeout(openingTimer);

      openingTimer = setTimeout(function () {
        if (modalEl) {
          modalEl.classList.remove('cpx-opening');
        }
      }, 420);
    }

    if (state.lightboxIndex >= 0) {
      var lightboxClose = modalEl.querySelector('.cpx-cg-lightbox-close');

      if (lightboxClose) {
        lightboxClose.focus();
      }
    }

    syncSigilVisibility();
    bindVisibleViewport();

    HOST_WIN.requestAnimationFrame(function () {
      if (state.visible) {
        bindVisibleViewport();
      }
    });
  }

  function updateEditPreviews() {
    var character = selectedCharacter();

    if (!character || !modalEl) {
      return;
    }

    var namePreview = modalEl.querySelector('#cpx-name-preview');

    if (namePreview) {
      namePreview.textContent = character.name || '角色名字';

      namePreview.setAttribute(
        'style',
        'font-size:20px;font-weight:800;' + nameStyleCss(character)
      );
    }

    var draftElement = modalEl.querySelector('#cpx-draft-tag');

    if (draftElement) {
      var draftTag = {
        text: state.newTagText.trim() || '标签预览',
        mode: state.newTagMode,
        color: state.newTagColor,
        color2: state.newTagColor2,
        color3: state.newTagColor3,
        textColor: state.newTagTextColor,
        angle: 135,
      };

      draftElement.textContent = draftTag.text;
      draftElement.setAttribute('style', tagStyleCss(draftTag));
    }
  }

  function openPokedex(nextMode) {
    state.mode = nextMode === 'admin' ? 'admin' : 'viewer';
    state.visible = true;
    state.view = 'list';
    state.panelOpen = false;
    state.lightboxIndex = -1;
    state.enter = true;
    state.opening = true;

    if (!selectedCharacter() && state.settings.characters[0]) {
      state.selectedId = state.settings.characters[0].id;
    }

    render();
  }

  function closePokedex() {
    if (state.closing) {
      return;
    }

    var finish = function () {
      state.closing = false;
      state.visible = false;
      state.view = 'list';
      state.panelOpen = false;
      state.lightboxIndex = -1;

      render();
    };

    state.lightboxIndex = -1;

    if (!modalEl || prefersReducedMotion()) {
      finish();
      return;
    }

    state.closing = true;
    modalEl.classList.add('cpx-closing');

    clearTimeout(closingTimer);
    closingTimer = setTimeout(finish, 150);
  }

  /* ------------------------------------------------------------------ */
  /* 操作                                                                */
  /* ------------------------------------------------------------------ */

  var actions = {
    'set-theme': function (element) {
      var nextTheme = element.getAttribute('data-theme-id');

      if (
        !THEMES.some(function (theme) {
          return theme.id === nextTheme;
        })
      ) {
        return;
      }

      if (state.settings.theme === nextTheme) {
        return;
      }

      state.settings.theme = nextTheme;
      state.enter = true;

      save();
      render();

      applySigilTheme();
      playThemeSweep();
    },

    'toggle-panel': function () {
      state.panelOpen = !state.panelOpen;
      render();
    },

    'set-entry': function (element) {
      var nextMode = element.getAttribute('data-entry') === 'button' ? 'button' : 'launcher';

      if (state.settings.entryMode === nextMode) {
        return;
      }

      state.settings.entryMode = nextMode;

      save();
      applyEntryMode();
      render();

      toast.success(
        nextMode === 'button'
          ? '入口已切换为' + (IS_TAVERN ? '输入区按钮' : '页面按钮')
          : '入口已切换为悬浮灵鉴印'
      );
    },

    'to-admin': function () {
      if (state.mode === 'admin' && state.view === 'list') {
        return;
      }

      state.mode = 'admin';
      state.view = 'list';
      state.lightboxIndex = -1;
      state.enter = true;

      render();
      playBodyFlash();
    },

    'to-viewer': function () {
      if (state.mode === 'viewer' && state.view === 'list') {
        return;
      }

      state.mode = 'viewer';
      state.view = 'list';
      state.lightboxIndex = -1;
      state.enter = true;

      render();
      playBodyFlash();
    },

    back: function () {
      state.lightboxIndex = -1;
      state.view = 'list';
      state.enter = true;

      render();
    },

    close: function () {
      closePokedex();
    },

    'select-character': function (element) {
      state.selectedId = element.getAttribute('data-id');
      state.lightboxIndex = -1;
      state.enter = true;

      state.view = state.mode === 'admin' ? 'edit' : 'detail';

      render();
    },

    'add-character': function () {
      var character = normalizeCharacter({
        id: makeId(),
        name: '新角色' + (state.settings.characters.length + 1),
      });

      state.settings.characters.push(character);

      state.selectedId = character.id;
      state.mode = 'admin';
      state.view = 'edit';
      state.enter = true;

      save();
      render();
    },

    'start-edit': function () {
      if (!selectedCharacter()) {
        return;
      }

      state.mode = 'admin';
      state.view = 'edit';
      state.enter = true;

      render();
    },

    'finish-edit': function (element) {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      character.tags = normalizedTags(character.tags);

      character.stories = character.stories.filter(function (story) {
        return story.title.trim() || story.content.trim();
      });

      if (!character.stories.length) {
        character.stories.push({ title: '角色故事', content: '' });
      }

      character.cgs = normalizeCgs(character.cgs);

      save();

      var finish = function () {
        state.view = 'detail';
        state.enter = true;

        render();

        toast.success('角色图鉴已保存');
      };

      if (element && !prefersReducedMotion()) {
        element.classList.add('is-done');
        element.textContent = '已归档 ✓';
        element.disabled = true;

        setTimeout(finish, 700);
        return;
      }

      finish();
    },

    duplicate: function () {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      var copied = deepClone(character);

      copied.id = makeId();
      copied.name = (copied.name || '未命名角色') + ' 副本';

      state.settings.characters.push(copied);

      state.selectedId = copied.id;
      state.mode = 'admin';
      state.view = 'edit';
      state.enter = true;

      save();
      render();

      toast.success('已复制角色');
    },

    delete: function () {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      var deletedName = character.name || '未命名角色';
      var index = selectedIndex();

      if (index >= 0) {
        state.settings.characters.splice(index, 1);
      }

      state.selectedId = state.settings.characters[0]
        ? state.settings.characters[0].id
        : '';

      state.view = 'list';
      state.enter = true;

      save();
      render();

      toast.warning('已删除 ' + deletedName);
    },

    'add-tag': function () {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      var text = state.newTagText.trim();

      if (!text) {
        return;
      }

      var tags = normalizedTags(character.tags);

      var exists = tags.some(function (tag) {
        return tag.text === text;
      });

      if (!exists) {
        tags.push({
          text: text,
          mode: state.newTagMode,
          color: state.newTagColor || '#39d2ff',
          color2: state.newTagColor2 || '#5865f2',
          color3: state.newTagColor3 || '',
          textColor: state.newTagTextColor || '#f7fbff',
          angle: 135,
        });
      }

      character.tags = tags;
      state.newTagText = '';

      save();
      render();

      var input = modalEl.querySelector('[data-bind="draft.text"]');

      if (input) {
        input.focus();
      }
    },

    'remove-tag': function (element) {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      var index = parseInt(element.getAttribute('data-index'), 10);

      character.tags = normalizedTags(character.tags).filter(function (_, tagIndex) {
        return tagIndex !== index;
      });

      save();
      render();
    },

    'add-story': function () {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      character.stories.push({ title: '', content: '' });

      save();
      render();
    },

    'remove-story': function (element) {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      var index = parseInt(element.getAttribute('data-index'), 10);

      if (index >= 0 && index < character.stories.length) {
        character.stories.splice(index, 1);
      }

      save();
      render();
    },

    addCg: function () {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      if (!Array.isArray(character.cgs)) {
        character.cgs = [];
      }

      character.cgs.push({ title: '', image: '' });

      save();
      render();
    },

    removeCg: function (element) {
      var character = selectedCharacter();

      if (!character || !Array.isArray(character.cgs)) {
        return;
      }

      var index = parseInt(element.getAttribute('data-index'), 10);

      if (index >= 0 && index < character.cgs.length) {
        character.cgs.splice(index, 1);
      }

      save();
      render();
    },

    'open-cg': function (element) {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      var sourceIndex = parseInt(element.getAttribute('data-index'), 10);
      var cgs = normalizeCgs(character.cgs);
      var imageIndex = -1;

      cgs.forEach(function (cg, index) {
        if (index <= sourceIndex && cg.image) {
          imageIndex++;
        }
      });

      if (imageIndex >= 0) {
        state.lightboxIndex = imageIndex;
        render();
      }
    },

    'close-cg': function () {
      state.lightboxIndex = -1;
      render();
    },

    'prev-cg': function () {
      state.lightboxIndex--;
      render();
    },

    'next-cg': function () {
      state.lightboxIndex++;
      render();
    },

    'set-flow-mode': function (element) {
      var mode = element.getAttribute('data-flow-mode') === 'solid' ? 'solid' : 'gradient';
      var flow = state.settings.sigilFlow;

      if (flow.mode === mode) {
        return;
      }

      var resolved = resolvedFlow();

      flow.mode = mode;

      if (!flow.color) {
        flow.color = resolved.color;
      }

      if (mode === 'gradient' && !flow.color2) {
        flow.color2 = resolved.color2;
      }

      save();
      applySigilFlow();
      render();
    },

    'set-flow-speed': function (element) {
      var speed = element.getAttribute('data-speed');

      if (
        !FLOW_SPEEDS.some(function (item) {
          return item.id === speed;
        })
      ) {
        return;
      }

      state.settings.sigilFlow.speed = speed;

      save();
      applySigilFlow();
      render();
    },

    'set-flow-glow': function (element) {
      var glow = element.getAttribute('data-glow');

      if (
        !FLOW_GLOWS.some(function (item) {
          return item.id === glow;
        })
      ) {
        return;
      }

      state.settings.sigilFlow.glow = glow;

      save();
      applySigilFlow();
      render();
    },

    'flow-preset': function (element) {
      var index = parseInt(element.getAttribute('data-index'), 10);
      var preset = currentPresets()[index];

      if (!preset) {
        return;
      }

      var flow = state.settings.sigilFlow;

      flow.mode = preset.mode === 'gradient' ? 'gradient' : 'solid';
      flow.color = preset.color;
      flow.color2 = preset.color2 || preset.color;
      flow.color3 = preset.color3 || '';

      save();
      applySigilFlow();
      render();
    },

    'reset-flow': function () {
      var flow = state.settings.sigilFlow;

      flow.color = '';
      flow.color2 = '';
      flow.color3 = '';

      save();
      applySigilFlow();
      render();

      toast.success('流光已回归主题配色');
    },

    'reset-sigil-pos': function () {
      state.settings.sigilPos = null;

      save();
      updateSigilLayout();

      toast.success('灵鉴印已回到右下角');
    },

    'set-story-font': function (element) {
      var family = element.getAttribute('data-font');

      if (
        !STORY_FONTS.some(function (item) {
          return item.id === family;
        })
      ) {
        return;
      }

      state.settings.storyFont.family = family;

      save();
      applyStoryFont();
      render();
    },

    'story-size-up': function () {
      var font = state.settings.storyFont;

      if (font.size >= STORY_SIZE_MAX) {
        return;
      }

      font.size = Math.min(STORY_SIZE_MAX, font.size + 1);

      save();
      applyStoryFont();
      render();
    },

    'story-size-down': function () {
      var font = state.settings.storyFont;

      if (font.size <= STORY_SIZE_MIN) {
        return;
      }

      font.size = Math.max(STORY_SIZE_MIN, font.size - 1);

      save();
      applyStoryFont();
      render();
    },

    'set-line-height': function (element) {
      var value = parseFloat(element.getAttribute('data-line-height'));

      if (!isFinite(value)) {
        return;
      }

      state.settings.storyFont.lineHeight = Math.min(2.4, Math.max(1.4, value));

      save();
      applyStoryFont();
      render();
    },

    'name-preset': function (element) {
      var character = selectedCharacter();

      if (!character) {
        return;
      }

      var index = parseInt(element.getAttribute('data-index'), 10);
      var preset = currentPresets()[index];

      if (!preset) {
        return;
      }

      character.nameStyle = {
        mode: preset.mode,
        color: preset.color,
        color2: preset.color2,
        color3: preset.color3,
        angle: preset.angle,
      };

      save();
      render();
    },

    'tag-preset': function (element) {
      var index = parseInt(element.getAttribute('data-index'), 10);
      var preset = currentPresets()[index];

      if (!preset) {
        return;
      }

      state.newTagMode = preset.mode;
      state.newTagColor = preset.color;
      state.newTagColor2 = preset.color2;
      state.newTagColor3 = preset.color3 || '#ffffff';
      state.newTagTextColor = preset.textColor;

      render();
    },
  };

  function handleBind(element, rerender) {
    var bind = element.getAttribute('data-bind');

    if (!bind) {
      return;
    }

    var character = selectedCharacter();
    var value = element.value;

    if (bind.indexOf('flow.') === 0) {
      var flowKey = bind.slice(5);

      state.settings.sigilFlow[flowKey] = value;

      save();
      applySigilFlow();

      var chip = modalEl.querySelector('#cpx-flow-chip');

      if (chip) {
        chip.setAttribute('style', 'background:' + flowChipCss());
      }

      return;
    }

    if (bind.indexOf('draft.') === 0) {
      var draftKey = bind.slice(6);

      if (draftKey === 'text') {
        state.newTagText = value;
      } else if (draftKey === 'mode') {
        state.newTagMode = value;
      } else if (draftKey === 'color') {
        state.newTagColor = value;
      } else if (draftKey === 'color2') {
        state.newTagColor2 = value;
      } else if (draftKey === 'color3') {
        state.newTagColor3 = value;
      } else if (draftKey === 'textColor') {
        state.newTagTextColor = value;
      }

      if (rerender) {
        render();
      } else {
        updateEditPreviews();
      }

      return;
    }

    if (!character) {
      return;
    }

    if (bind.indexOf('story.') === 0) {
      var storyKey = bind.slice(6);
      var storyIndex = parseInt(element.getAttribute('data-index'), 10);

      if (character.stories[storyIndex]) {
        character.stories[storyIndex][storyKey] = value;
      }

      save();
      return;
    }

    if (bind.indexOf('cg.') === 0) {
      var cgKey = bind.slice(3);
      var cgIndex = parseInt(element.getAttribute('data-index'), 10);

      if (character.cgs[cgIndex]) {
        character.cgs[cgIndex][cgKey] = value;
      }

      save();

      if (cgKey === 'image') {
        var editor = element.closest('.cpx-story-edit');
        var preview = editor ? editor.querySelector('.cpx-cg-preview') : null;

        if (preview) {
          preview.innerHTML = '';

          if (value.trim()) {
            var image = HOST_DOC.createElement('img');

            image.src = value.trim();
            image.alt = character.cgs[cgIndex].title || 'CG ' + (cgIndex + 1);
            image.loading = 'lazy';

            preview.appendChild(image);
            preview.hidden = false;
          } else {
            preview.hidden = true;
          }
        }
      }

      return;
    }

    if (bind.indexOf('nameStyle.') === 0) {
      var nameStyleKey = bind.slice(10);

      character.nameStyle[nameStyleKey] = value;

      save();

      if (rerender) {
        render();
      } else {
        updateEditPreviews();
      }

      return;
    }

    character[bind] = value;

    save();
    updateEditPreviews();
  }

  /* ------------------------------------------------------------------ */
  /* 灵鉴印浮窗（常驻入口）                                              */
  /* ------------------------------------------------------------------ */

  var sigilEl = null;
  var sigilBtnEl = null;
  var sigilOpen = false;
  var sigilUsed = false;
  var sigilCloseTimer = null;
  var removeSigilListeners = null;
  var classicEl = null;
  var scriptButtonBound = false;

  function hostInputBarHeight() {
    var selectors = ['#form_sheld', '#send_form', '#chat_form', '.chat-input-area'];

    for (var index = 0; index < selectors.length; index++) {
      try {
        var element = HOST_DOC.querySelector(selectors[index]);

        if (!element) {
          continue;
        }

        var rect = element.getBoundingClientRect();

        if (rect && rect.height > 20 && rect.height < 320) {
          return rect.height;
        }
      } catch (error) {
        /* 宿主结构不同时忽略 */
      }
    }

    return 0;
  }

  function applySigilFlow() {
    var target = HOST_DOC.documentElement || HOST_DOC.body;

    if (!target || !target.style) {
      return;
    }

    var flow = resolvedFlow();
    var speed = flowSpeedMeta(flow.speed);
    var glow = flowGlowMeta(flow.glow);

    var lightness =
      luminanceOf(flow.color) * 0.4 +
      luminanceOf(flow.color2) * 0.34 +
      luminanceOf(flow.color3) * 0.26;

    var light = lightness < 0.58;
    var ink = light ? '#f7fbff' : '#161c26';

    target.style.setProperty('--cpx-flow-1', flow.color);
    target.style.setProperty('--cpx-flow-2', flow.color2);
    target.style.setProperty('--cpx-flow-3', flow.color3);
    target.style.setProperty('--cpx-flow-ring', flowRingCss(flow));
    target.style.setProperty('--cpx-flow-aura', flowAuraCss(flow, glow.value || 0.001));
    target.style.setProperty('--cpx-flow-aura-opacity', glow.value > 0 ? '1' : '0');
    target.style.setProperty('--cpx-flow-duration', (speed.duration || 7) + 's');

    target.style.setProperty(
      '--cpx-flow-play',
      speed.duration > 0 && !prefersReducedMotion() ? 'running' : 'paused'
    );

    target.style.setProperty('--cpx-flow-wash', flowWashCss(flow));
    target.style.setProperty('--cpx-flow-line', rgbaFrom(flow.color, 0.72));
    target.style.setProperty('--cpx-flow-shadow', rgbaFrom(flow.color, 0.3));
    target.style.setProperty('--cpx-sigil-ink', ink);

    target.style.setProperty(
      '--cpx-sigil-sub',
      light ? 'rgba(247, 251, 255, 0.7)' : 'rgba(22, 28, 38, 0.68)'
    );

    target.style.setProperty(
      '--cpx-sigil-chip',
      light ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.52)'
    );

    target.style.setProperty(
      '--cpx-sigil-chip-line',
      light ? 'rgba(255, 255, 255, 0.26)' : 'rgba(22, 28, 38, 0.16)'
    );

    target.style.setProperty(
      '--cpx-sigil-chip-hover',
      light ? 'rgba(255, 255, 255, 0.26)' : 'rgba(255, 255, 255, 0.74)'
    );

    if (!sigilEl) {
      return;
    }

    var stops = sigilEl.querySelectorAll('.cpx-sigil-stop');
    var colors = [flow.color, flow.color2, flow.color3];

    for (var stopIndex = 0; stopIndex < stops.length; stopIndex++) {
      stops[stopIndex].setAttribute('stop-color', colors[stopIndex] || flow.color);
    }
  }

  function applySigilTheme() {
    applySigilFlow();
  }

  function sigilDiameter(mobile) {
    return mobile ? 52 : 56;
  }

  function sigilLayoutInfo() {
    var rect = visibleRect();
    var zoom = measureZoom();
    var insets = safeAreaInsets();
    var tier = deviceTier(rect.width);
    var mobile = isMobileWidth(rect.width);
    var touch = mobile || tier === 'tablet' || coarsePointer();
    var diameter = sigilDiameter(mobile);
    var margin = mobile ? 14 : 22;

    var bounds = {
      left: rect.left + insets.left * zoom + margin,
      top: rect.top + insets.top * zoom + margin,
      right: rect.left + rect.width - insets.right * zoom - margin,
      bottom: rect.top + rect.height - insets.bottom * zoom - margin,
    };

    if (bounds.right - bounds.left < diameter) {
      bounds.left = rect.left;
      bounds.right = rect.left + rect.width;
    }

    if (bounds.bottom - bounds.top < diameter) {
      bounds.top = rect.top;
      bounds.bottom = rect.top + rect.height;
    }

    return {
      rect: rect,
      zoom: zoom,
      tier: tier,
      mobile: mobile,
      touch: touch,
      diameter: diameter,
      bounds: bounds,
    };
  }

  /* 默认落点：可见区域的右下角，触屏设备再往上让开宿主输入区 */
  function defaultSigilCenter(info) {
    var half = info.diameter / 2;
    var gap = 0;

    if (info.touch) {
      var barHeight = hostInputBarHeight();

      if (barHeight > 0) {
        gap = barHeight + 8;
      }
    }

    return {
      x: info.bounds.right - half,
      y: info.bounds.bottom - gap - half,
    };
  }

  function storedSigilCenter(info) {
    var pos = state.settings.sigilPos;

    if (!pos) {
      return null;
    }

    return {
      x: info.rect.left + pos.x * info.rect.width,
      y: info.rect.top + pos.y * info.rect.height,
    };
  }

  /* 面板朝哪边展开由实际余量决定：横向放不下就改成竖向堆叠 */
  function sigilPanelSides(info, centerX, centerY) {
    var half = info.diameter / 2;
    var panelWidth = Math.min(224, info.rect.width - 28) + 14;
    var panelHeight = sigilPanelHeight || 210;

    var roomLeft = centerX - half - info.bounds.left;
    var roomRight = info.bounds.right - (centerX + half);

    var stack = info.touch || (roomLeft < panelWidth && roomRight < panelWidth);

    return {
      stack: stack,

      sideLeft: stack
        ? centerX < info.rect.left + info.rect.width / 2
        : roomLeft < panelWidth && roomRight >= panelWidth,

      sideTop: stack
        ? centerY - half - info.bounds.top < panelHeight + 14
        : centerY + half - info.bounds.top < panelHeight,
    };
  }

  function placeSigil(center, info) {
    var half = info.diameter / 2;

    var minX = info.bounds.left + half;
    var maxX = Math.max(minX, info.bounds.right - half);
    var minY = info.bounds.top + half;
    var maxY = Math.max(minY, info.bounds.bottom - half);

    var centerX = Math.min(Math.max(center.x, minX), maxX);
    var centerY = Math.min(Math.max(center.y, minY), maxY);

    sigilPlacement = {
      left: (centerX - half) / info.zoom,
      top: (centerY - half) / info.zoom,
    };

    sigilEl.style.setProperty('--cpx-sigil-x', 'auto');
    sigilEl.style.setProperty('--cpx-sigil-y', 'auto');
    sigilEl.style.setProperty('--cpx-sigil-origin', '0% 0%');
    sigilEl.style.setProperty('--cpx-sigil-left', Math.round(sigilPlacement.left) + 'px');
    sigilEl.style.setProperty('--cpx-sigil-top', Math.round(sigilPlacement.top) + 'px');

    var sides = sigilPanelSides(info, centerX, centerY);

    sigilEl.classList.toggle('is-stack', sides.stack);
    sigilEl.classList.toggle('side-left', sides.sideLeft);
    sigilEl.classList.toggle('side-top', sides.sideTop);
  }

  /*
   * 位置以「可见区域比例」存储：换设备、转屏、宿主缩放或软键盘弹出后都会重新
   * 夹进可见范围，手机、平板与电脑共用同一份设置也不会跑到屏幕外。
   */
  function updateSigilLayout() {
    if (!sigilEl) {
      return;
    }

    var info = sigilLayoutInfo();

    sigilEl.classList.toggle('is-mobile', info.mobile);
    sigilEl.classList.toggle('is-touch', info.touch);
    sigilEl.classList.toggle('is-tablet', info.tier === 'tablet');

    sigilEl.style.setProperty('--cpx-sigil-size', info.diameter + 'px');

    sigilEl.style.setProperty(
      '--cpx-sigil-scale',
      String(Math.round((1 / info.zoom) * 1000) / 1000)
    );

    sigilEl.style.setProperty('--cpx-sigil-vw', Math.round(info.rect.width) + 'px');
    sigilEl.style.setProperty('--cpx-sigil-vh', Math.round(info.rect.height) + 'px');

    placeSigil(storedSigilCenter(info) || defaultSigilCenter(info), info);

    scheduleSigilCorrection();

    if (sigilOpen) {
      scheduleSigilPanelNudge();
    }
  }

  /* 实测校正：宿主缩放或坐标系差异让落点偏了，就按真实位置补回可见范围 */
  function correctSigilPlacement() {
    if (!sigilEl || !sigilBtnEl || !sigilPlacement) {
      return false;
    }

    if (sigilEl.classList.contains('is-dragging')) {
      return false;
    }

    var rect = sigilBtnEl.getBoundingClientRect();

    if (!rect.width || !rect.height) {
      return false;
    }

    var info = sigilLayoutInfo();
    var dx = 0;
    var dy = 0;

    if (rect.left < info.bounds.left) {
      dx = info.bounds.left - rect.left;
    } else if (rect.right > info.bounds.right) {
      dx = Math.max(info.bounds.left - rect.left, info.bounds.right - rect.right);
    }

    if (rect.top < info.bounds.top) {
      dy = info.bounds.top - rect.top;
    } else if (rect.bottom > info.bounds.bottom) {
      dy = Math.max(info.bounds.top - rect.top, info.bounds.bottom - rect.bottom);
    }

    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
      return false;
    }

    sigilPlacement = {
      left: sigilPlacement.left + dx / info.zoom,
      top: sigilPlacement.top + dy / info.zoom,
    };

    sigilEl.style.setProperty('--cpx-sigil-left', Math.round(sigilPlacement.left) + 'px');
    sigilEl.style.setProperty('--cpx-sigil-top', Math.round(sigilPlacement.top) + 'px');

    return true;
  }

  function scheduleSigilCorrection() {
    if (!sigilEl || sigilCorrectionFrame) {
      return;
    }

    sigilCorrectionPasses = 0;

    var runPass = function () {
      sigilCorrectionFrame = 0;

      if (!sigilEl) {
        return;
      }

      sigilCorrectionPasses++;

      if (correctSigilPlacement() && sigilCorrectionPasses < 4) {
        sigilCorrectionFrame = HOST_WIN.requestAnimationFrame(runPass);
      }
    };

    sigilCorrectionFrame = HOST_WIN.requestAnimationFrame(runPass);
  }

  /* 面板也实测一次：贴边、转屏或平板分屏时把它整体推回可见范围 */
  function nudgeSigilPanel() {
    if (!sigilEl) {
      return;
    }

    var panel = sigilEl.querySelector('.cpx-sigil-panel');

    if (!panel) {
      return;
    }

    sigilEl.style.setProperty('--cpx-sigil-panel-dx', '0px');
    sigilEl.style.setProperty('--cpx-sigil-panel-dy', '0px');

    if (!sigilOpen) {
      return;
    }

    var rect = panel.getBoundingClientRect();

    if (!rect.width || !rect.height) {
      return;
    }

    var info = sigilLayoutInfo();
    var pad = 8;

    var minX = info.rect.left + pad;
    var maxX = info.rect.left + info.rect.width - pad;
    var minY = info.rect.top + pad;
    var maxY = info.rect.top + info.rect.height - pad;

    var dx = 0;
    var dy = 0;

    if (rect.width >= maxX - minX || rect.left < minX) {
      dx = minX - rect.left;
    } else if (rect.right > maxX) {
      dx = maxX - rect.right;
    }

    if (rect.height >= maxY - minY || rect.top < minY) {
      dy = minY - rect.top;
    } else if (rect.bottom > maxY) {
      dy = maxY - rect.bottom;
    }

    sigilPanelHeight = rect.height;

    sigilEl.style.setProperty('--cpx-sigil-panel-dx', Math.round(dx) + 'px');
    sigilEl.style.setProperty('--cpx-sigil-panel-dy', Math.round(dy) + 'px');
  }

  function scheduleSigilPanelNudge() {
    if (!sigilEl) {
      return;
    }

    if (sigilPanelFrame) {
      HOST_WIN.cancelAnimationFrame(sigilPanelFrame);
    }

    sigilPanelFrame = HOST_WIN.requestAnimationFrame(function () {
      sigilPanelFrame = 0;
      nudgeSigilPanel();
    });

    clearTimeout(sigilPanelTimer);

    sigilPanelTimer = setTimeout(function () {
      sigilPanelTimer = null;
      nudgeSigilPanel();
    }, 240);
  }

  function resetSigilPanelNudge() {
    if (sigilPanelFrame) {
      HOST_WIN.cancelAnimationFrame(sigilPanelFrame);
      sigilPanelFrame = 0;
    }

    clearTimeout(sigilPanelTimer);

    sigilPanelTimer = setTimeout(function () {
      sigilPanelTimer = null;

      if (sigilEl && !sigilOpen) {
        sigilEl.style.setProperty('--cpx-sigil-panel-dx', '0px');
        sigilEl.style.setProperty('--cpx-sigil-panel-dy', '0px');
      }
    }, 240);
  }

  /* 宿主的工具条与输入区常常晚一步才稳定，落地后再补几次布局 */
  function scheduleSigilSettle() {
    clearSigilSettle();

    [90, 300, 900].forEach(function (delay) {
      sigilSettleTimers.push(
        setTimeout(function () {
          updateSigilLayout();
        }, delay)
      );
    });
  }

  function clearSigilSettle() {
    sigilSettleTimers.forEach(function (timer) {
      clearTimeout(timer);
    });

    sigilSettleTimers = [];

    if (sigilCorrectionFrame) {
      HOST_WIN.cancelAnimationFrame(sigilCorrectionFrame);
      sigilCorrectionFrame = 0;
    }

    if (sigilPanelFrame) {
      HOST_WIN.cancelAnimationFrame(sigilPanelFrame);
      sigilPanelFrame = 0;
    }

    clearTimeout(sigilPanelTimer);
    sigilPanelTimer = null;
  }

  function setSigilOpen(open) {
    if (!sigilEl) {
      return;
    }

    sigilOpen = !!open;

    sigilEl.classList.toggle('is-open', sigilOpen);

    if (sigilBtnEl) {
      sigilBtnEl.setAttribute('aria-expanded', sigilOpen ? 'true' : 'false');
    }

    if (sigilOpen) {
      updateSigilLayout();
      scheduleSigilPanelNudge();
    } else {
      resetSigilPanelNudge();
    }
  }

  function markSigilUsed() {
    sigilUsed = true;

    if (sigilEl) {
      sigilEl.classList.add('is-used');
    }
  }

  function syncSigilVisibility() {
    if (!sigilEl) {
      return;
    }

    applySigilFlow();
    updateSigilLayout();

    sigilEl.classList.toggle('is-hidden', state.visible);

    if (state.visible && sigilOpen) {
      setSigilOpen(false);
    }
  }

  function mountSigil() {
    if (sigilEl) {
      syncSigilVisibility();
      return;
    }

    var stale = HOST_DOC.getElementById(SIGIL_ID);

    if (stale) {
      stale.remove();
    }

    sigilEl = HOST_DOC.createElement('div');
    sigilEl.id = SIGIL_ID;
    sigilEl.className = 'cpx-sigil-root';

    sigilEl.innerHTML =
      '<div class="cpx-sigil-panel" role="group" aria-label="角色图鉴入口">' +
      '<p class="cpx-sigil-title">角色图鉴</p>' +
      '<button type="button" class="cpx-sigil-mode viewer" data-mode="viewer">' +
      ICON_VIEWER +
      '<div class="cpx-sigil-copy"><b>浏览图鉴</b><span>查阅角色与 CG</span></div>' +
      '</button>' +
      '<button type="button" class="cpx-sigil-mode admin" data-mode="admin">' +
      ICON_ADMIN +
      '<div class="cpx-sigil-copy"><b>管理图鉴</b><span>新增、编辑与整理档案</span></div>' +
      '</button>' +
      '<p class="cpx-sigil-hint">按住灵鉴印可拖动摆放，位置会被记住，' +
      '手机、平板与电脑都会自动夹回屏幕内。</p>' +
      '</div>' +
      '<button type="button" class="cpx-sigil-btn" aria-label="打开角色图鉴，可拖动" ' +
      'aria-haspopup="true" aria-expanded="false">' +
      ICON_SIGIL +
      '</button>';

    var mountRoot = HOST_DOC.documentElement || HOST_DOC.body;
    mountRoot.appendChild(sigilEl);

    sigilBtnEl = sigilEl.querySelector('.cpx-sigil-btn');

    if (sigilUsed) {
      sigilEl.classList.add('is-used');
    }

    function isMobileSigil() {
      if (!sigilEl) {
        return false;
      }

      return (
        sigilEl.classList.contains('is-mobile') || sigilEl.classList.contains('is-touch')
      );
    }

    function cancelDelayedClose() {
      if (sigilCloseTimer) {
        clearTimeout(sigilCloseTimer);
        sigilCloseTimer = null;
      }
    }

    function delayedClose() {
      cancelDelayedClose();

      sigilCloseTimer = setTimeout(function () {
        sigilCloseTimer = null;
        setSigilOpen(false);
      }, 260);
    }

    var dragState = null;
    var dragFrame = 0;
    var suppressClick = false;

    var moveSigilTo = function (clientX, clientY) {
      if (!dragState) {
        return;
      }

      var rect = visibleRect();

      state.settings.sigilPos = {
        x: Math.min(
          1,
          Math.max(0, (clientX - dragState.grabX - rect.left) / Math.max(1, rect.width))
        ),

        y: Math.min(
          1,
          Math.max(0, (clientY - dragState.grabY - rect.top) / Math.max(1, rect.height))
        ),
      };

      updateSigilLayout();
    };

    var beginDrag = function (id, clientX, clientY) {
      if (!sigilBtnEl) {
        return;
      }

      var rect = sigilBtnEl.getBoundingClientRect();

      suppressClick = false;

      dragState = {
        id: id,
        startX: clientX,
        startY: clientY,
        grabX: clientX - (rect.left + rect.width / 2),
        grabY: clientY - (rect.top + rect.height / 2),
        moved: false,
      };
    };

    /* 超过 6px 才算拖动，轻点仍然是展开面板 */
    var continueDrag = function (id, clientX, clientY, preventDefault) {
      if (!dragState || dragState.id !== id) {
        return;
      }

      if (!dragState.moved) {
        if (Math.abs(clientX - dragState.startX) + Math.abs(clientY - dragState.startY) < 6) {
          return;
        }

        dragState.moved = true;

        cancelDelayedClose();
        setSigilOpen(false);
        sigilEl.classList.add('is-dragging');
      }

      if (typeof preventDefault === 'function') {
        preventDefault();
      }

      if (dragFrame) {
        HOST_WIN.cancelAnimationFrame(dragFrame);
      }

      dragFrame = HOST_WIN.requestAnimationFrame(function () {
        dragFrame = 0;
        moveSigilTo(clientX, clientY);
      });
    };

    var endDrag = function (id) {
      if (!dragState || dragState.id !== id) {
        return;
      }

      var moved = dragState.moved;

      dragState = null;

      if (!moved) {
        return;
      }

      if (dragFrame) {
        HOST_WIN.cancelAnimationFrame(dragFrame);
        dragFrame = 0;
      }

      sigilEl.classList.remove('is-dragging');
      suppressClick = true;

      updateSigilLayout();
      save();
    };

    var onPointerDown = function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
      }

      beginDrag(event.pointerId, event.clientX, event.clientY);

      try {
        if (sigilBtnEl.setPointerCapture) {
          sigilBtnEl.setPointerCapture(event.pointerId);
        }
      } catch (error) {
        /* 个别 WebView 不支持指针捕获，退回窗口级监听 */
      }
    };

    var onPointerMove = function (event) {
      continueDrag(event.pointerId, event.clientX, event.clientY, function () {
        if (event.cancelable) {
          event.preventDefault();
        }
      });
    };

    var onPointerUp = function (event) {
      endDrag(event.pointerId);
    };

    var onTouchStart = function (event) {
      var touch = event.changedTouches && event.changedTouches[0];

      if (!touch) {
        return;
      }

      beginDrag(touch.identifier, touch.clientX, touch.clientY);
    };

    var onTouchMove = function (event) {
      var touch = event.changedTouches && event.changedTouches[0];

      if (!touch) {
        return;
      }

      continueDrag(touch.identifier, touch.clientX, touch.clientY, function () {
        if (event.cancelable) {
          event.preventDefault();
        }
      });
    };

    var onTouchEnd = function (event) {
      var touch = event.changedTouches && event.changedTouches[0];

      if (!touch) {
        return;
      }

      endDrag(touch.identifier);
    };

    var onMouseDown = function (event) {
      if (event.button !== 0) {
        return;
      }

      beginDrag('mouse', event.clientX, event.clientY);
    };

    var onMouseMove = function (event) {
      continueDrag('mouse', event.clientX, event.clientY, function () {
        event.preventDefault();
      });
    };

    var onMouseUp = function () {
      endDrag('mouse');
    };

    var onPointerEnter = function () {
      if (isMobileSigil() || state.visible || dragState) {
        return;
      }

      cancelDelayedClose();
      setSigilOpen(true);
    };

    var onPointerLeave = function () {
      if (isMobileSigil()) {
        return;
      }

      delayedClose();
    };

    var onFocusIn = function () {
      if (state.visible) {
        return;
      }

      cancelDelayedClose();
      setSigilOpen(true);
    };

    var onFocusOut = function (event) {
      var next = event.relatedTarget;

      if (next && sigilEl && sigilEl.contains(next)) {
        return;
      }

      setSigilOpen(false);
    };

    var onButtonClick = function (event) {
      event.preventDefault();
      event.stopPropagation();

      if (suppressClick) {
        suppressClick = false;
        return;
      }

      cancelDelayedClose();
      setSigilOpen(!sigilOpen);
    };

    var onModeClick = function (event) {
      var target = event.currentTarget;
      var mode = target.getAttribute('data-mode') === 'admin' ? 'admin' : 'viewer';

      event.preventDefault();
      event.stopPropagation();

      markSigilUsed();
      setSigilOpen(false);
      openPokedex(mode);
    };

    var onHostClick = function (event) {
      if (!sigilOpen || !sigilEl) {
        return;
      }

      var target = event.target;

      if (target && sigilEl.contains(target)) {
        return;
      }

      setSigilOpen(false);
    };

    var onHostKeydown = function (event) {
      if (event.key === 'Escape' && sigilOpen) {
        setSigilOpen(false);
      }
    };

    var frameId = 0;

    var scheduleLayout = function () {
      if (frameId) {
        HOST_WIN.cancelAnimationFrame(frameId);
      }

      frameId = HOST_WIN.requestAnimationFrame(function () {
        frameId = 0;
        updateSigilLayout();
      });
    };

    var usePointer = !!HOST_WIN.PointerEvent;

    sigilEl.addEventListener('mouseenter', onPointerEnter);
    sigilEl.addEventListener('mouseleave', onPointerLeave);
    sigilEl.addEventListener('focusin', onFocusIn);
    sigilEl.addEventListener('focusout', onFocusOut);

    if (sigilBtnEl) {
      sigilBtnEl.addEventListener('click', onButtonClick);

      if (usePointer) {
        sigilBtnEl.addEventListener('pointerdown', onPointerDown);
        HOST_WIN.addEventListener('pointermove', onPointerMove, { passive: false });
        HOST_WIN.addEventListener('pointerup', onPointerUp);
        HOST_WIN.addEventListener('pointercancel', onPointerUp);
      } else {
        sigilBtnEl.addEventListener('touchstart', onTouchStart, { passive: true });
        HOST_WIN.addEventListener('touchmove', onTouchMove, { passive: false });
        HOST_WIN.addEventListener('touchend', onTouchEnd);
        HOST_WIN.addEventListener('touchcancel', onTouchEnd);

        sigilBtnEl.addEventListener('mousedown', onMouseDown);
        HOST_WIN.addEventListener('mousemove', onMouseMove);
        HOST_WIN.addEventListener('mouseup', onMouseUp);
      }
    }

    var modeButtons = sigilEl.querySelectorAll('.cpx-sigil-mode');

    for (var index = 0; index < modeButtons.length; index++) {
      modeButtons[index].addEventListener('click', onModeClick);
    }

    HOST_DOC.addEventListener('click', onHostClick);
    HOST_DOC.addEventListener('keydown', onHostKeydown);
    HOST_WIN.addEventListener('resize', scheduleLayout);
    HOST_WIN.addEventListener('orientationchange', scheduleLayout);

    if (HOST_WIN.visualViewport) {
      HOST_WIN.visualViewport.addEventListener('resize', scheduleLayout);
      HOST_WIN.visualViewport.addEventListener('scroll', scheduleLayout);
    }

    removeSigilListeners = function () {
      cancelDelayedClose();

      if (frameId) {
        HOST_WIN.cancelAnimationFrame(frameId);
        frameId = 0;
      }

      if (dragFrame) {
        HOST_WIN.cancelAnimationFrame(dragFrame);
        dragFrame = 0;
      }

      if (usePointer) {
        HOST_WIN.removeEventListener('pointermove', onPointerMove);
        HOST_WIN.removeEventListener('pointerup', onPointerUp);
        HOST_WIN.removeEventListener('pointercancel', onPointerUp);
      } else {
        HOST_WIN.removeEventListener('touchmove', onTouchMove);
        HOST_WIN.removeEventListener('touchend', onTouchEnd);
        HOST_WIN.removeEventListener('touchcancel', onTouchEnd);
        HOST_WIN.removeEventListener('mousemove', onMouseMove);
        HOST_WIN.removeEventListener('mouseup', onMouseUp);
      }

      HOST_DOC.removeEventListener('click', onHostClick);
      HOST_DOC.removeEventListener('keydown', onHostKeydown);
      HOST_WIN.removeEventListener('resize', scheduleLayout);
      HOST_WIN.removeEventListener('orientationchange', scheduleLayout);

      if (HOST_WIN.visualViewport) {
        HOST_WIN.visualViewport.removeEventListener('resize', scheduleLayout);
        HOST_WIN.visualViewport.removeEventListener('scroll', scheduleLayout);
      }

      removeSigilListeners = null;
    };

    applySigilFlow();
    updateSigilLayout();
    syncSigilVisibility();
    scheduleSigilSettle();
  }

  function unmountSigil() {
    if (typeof removeSigilListeners === 'function') {
      removeSigilListeners();
    }

    clearSigilSettle();

    if (sigilEl) {
      sigilEl.remove();
    }

    sigilEl = null;
    sigilBtnEl = null;
    sigilOpen = false;
    sigilPlacement = null;
    sigilPanelHeight = 0;
  }

  /* ------------------------------------------------------------------ */
  /* 普通网页的兼容按钮入口                                              */
  /* ------------------------------------------------------------------ */

  function mountClassicLauncher() {
    if (IS_TAVERN || classicEl) {
      return;
    }

    var stale = document.querySelector('.cpx-launcher');

    if (stale) {
      stale.remove();
    }

    classicEl = document.createElement('button');

    classicEl.type = 'button';
    classicEl.className = 'cpx-launcher';
    classicEl.setAttribute('aria-label', '打开角色图鉴');

    classicEl.innerHTML = ICON_VIEWER + '<span>' + esc(BUTTON_NAME) + '</span>';

    classicEl.addEventListener('click', function () {
      openPokedex('viewer');
    });

    document.body.appendChild(classicEl);
  }

  function unmountClassicLauncher() {
    if (classicEl) {
      classicEl.remove();
      classicEl = null;
    }
  }

  /* ------------------------------------------------------------------ */
  /* 酒馆输入区脚本按钮                                                  */
  /* ------------------------------------------------------------------ */

  function bindScriptButton() {
    if (!IS_TAVERN || scriptButtonBound) {
      return;
    }

    try {
      if (
        typeof globalThis.eventOn === 'function' &&
        typeof globalThis.getButtonEvent === 'function'
      ) {
        globalThis.eventOn(globalThis.getButtonEvent(BUTTON_NAME), function () {
          openPokedex('viewer');
        });

        scriptButtonBound = true;
      }
    } catch (error) {
      console.warn('[角色图鉴] 注册按钮事件失败', error);
    }
  }

  function setScriptButtonVisible(visible) {
    if (!IS_TAVERN) {
      return;
    }

    try {
      if (typeof globalThis.replaceScriptButtons === 'function') {
        globalThis.replaceScriptButtons([{ name: BUTTON_NAME, visible: !!visible }]);
      } else if (visible && typeof globalThis.appendInexistentScriptButtons === 'function') {
        globalThis.appendInexistentScriptButtons([{ name: BUTTON_NAME, visible: true }]);
      }
    } catch (error) {
      console.warn('[角色图鉴] 更新脚本按钮失败', error);
    }

    bindScriptButton();
  }

  /* 入口方式二选一：悬浮灵鉴印 或 输入区（页面）按钮 */
  function applyEntryMode() {
    if (state.settings.entryMode === 'button') {
      unmountSigil();
      setScriptButtonVisible(true);
      mountClassicLauncher();
      return;
    }

    unmountClassicLauncher();
    setScriptButtonVisible(false);
    mountSigil();
  }

  /* ------------------------------------------------------------------ */
  /* 挂载                                                                */
  /* ------------------------------------------------------------------ */

  function injectStyle() {
    var existing = HOST_DOC.getElementById(STYLE_ID);

    if (existing) {
      existing.textContent = CSS;
      return;
    }

    var style = HOST_DOC.createElement('style');

    style.id = STYLE_ID;
    style.textContent = CSS;

    HOST_DOC.head.appendChild(style);
  }

  function mount() {
    injectStyle();

    var stale = HOST_DOC.getElementById(ROOT_ID);

    if (stale) {
      stale.remove();
    }

    var staleProbe = HOST_DOC.getElementById(ROOT_ID + '-probe');

    if (staleProbe) {
      staleProbe.remove();
    }

    var staleInsetProbe = HOST_DOC.getElementById(ROOT_ID + '-inset-probe');

    if (staleInsetProbe) {
      staleInsetProbe.remove();
    }

    var staleSigil = HOST_DOC.getElementById(SIGIL_ID);

    if (staleSigil) {
      staleSigil.remove();
    }

    var staleClassic = document.querySelector('.cpx-launcher');

    if (staleClassic) {
      staleClassic.remove();
    }

    modalEl = HOST_DOC.createElement('div');

    modalEl.id = ROOT_ID;
    modalEl.className = 'cpx-modal';
    modalEl.style.display = 'none';

    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');

    probeEl = HOST_DOC.createElement('div');

    probeEl.id = ROOT_ID + '-probe';
    probeEl.setAttribute('aria-hidden', 'true');

    probeEl.style.cssText =
      'position:fixed;top:0;left:0;width:100px;height:100px;margin:0;padding:0;' +
      'border:0;visibility:hidden;pointer-events:none;z-index:-1;';

    /* 安全区探针：内边距写成 env()，JS 再把实测值读回来参与夹取 */
    insetProbeEl = HOST_DOC.createElement('div');

    insetProbeEl.id = ROOT_ID + '-inset-probe';
    insetProbeEl.setAttribute('aria-hidden', 'true');

    insetProbeEl.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;margin:0;border:0;' +
      'padding-top:env(safe-area-inset-top, 0px);' +
      'padding-right:env(safe-area-inset-right, 0px);' +
      'padding-bottom:env(safe-area-inset-bottom, 0px);' +
      'padding-left:env(safe-area-inset-left, 0px);' +
      'visibility:hidden;pointer-events:none;z-index:-1;';

    /*
     * 挂载到 documentElement 而不是 body：
     * SillyTavern 手机端的「UI 缩放」会给 body 加 zoom 或 transform，
     * 会把 body 下的 fixed 弹窗一并放大并破坏定位，导致超出屏幕。
     */
    var mountRoot = HOST_DOC.documentElement || HOST_DOC.body;

    mountRoot.appendChild(probeEl);
    mountRoot.appendChild(insetProbeEl);
    mountRoot.appendChild(modalEl);

    modalEl.addEventListener('click', function (event) {
      var lightbox = event.target.closest ? event.target.closest('.cpx-cg-lightbox') : null;

      if (lightbox && event.target === lightbox) {
        actions['close-cg']();
        return;
      }

      if (event.target === modalEl) {
        actions.close();
        return;
      }

      var target = event.target;
      var element = target && target.closest ? target.closest('[data-action]') : null;

      if (!element || !modalEl.contains(element)) {
        return;
      }

      var action = element.getAttribute('data-action');

      if (action === 'remove-tag') {
        event.stopPropagation();
      }

      if (actions[action]) {
        actions[action](element);
      }
    });

    modalEl.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        event.preventDefault();

        if (state.lightboxIndex >= 0) {
          actions['close-cg']();
        } else if (state.panelOpen) {
          state.panelOpen = false;
          render();
        } else {
          actions.close();
        }

        return;
      }

      if (state.lightboxIndex >= 0 && event.key === 'ArrowLeft') {
        event.preventDefault();
        actions['prev-cg']();
        return;
      }

      if (state.lightboxIndex >= 0 && event.key === 'ArrowRight') {
        event.preventDefault();
        actions['next-cg']();
        return;
      }

      var target = event.target;

      if (event.key !== 'Enter') {
        return;
      }

      if (target.getAttribute && target.getAttribute('data-action') === 'select-character') {
        event.preventDefault();
        actions['select-character'](target);
        return;
      }

      if (target.getAttribute && target.getAttribute('data-bind') === 'draft.text') {
        if (event.isComposing || event.keyCode === 229) {
          return;
        }

        event.preventDefault();
        actions['add-tag']();
      }
    });

    modalEl.addEventListener('input', function (event) {
      var element = event.target;

      if (!element.getAttribute || !element.getAttribute('data-bind')) {
        return;
      }

      if (element.tagName === 'SELECT') {
        return;
      }

      handleBind(element, false);
    });

    modalEl.addEventListener('change', function (event) {
      var element = event.target;

      if (!element.getAttribute || !element.getAttribute('data-bind')) {
        return;
      }

      if (element.tagName === 'SELECT') {
        handleBind(element, true);
      }
    });

    var opener = function (nextMode) {
      openPokedex(nextMode);
    };

    var handleOpenEvent = function (event) {
      opener(event.detail && event.detail.mode === 'admin' ? 'admin' : 'viewer');
    };

    globalThis.openCharacterPokedex = opener;
    window.openCharacterPokedex = opener;

    try {
      if (window.parent && window.parent !== window) {
        window.parent.openCharacterPokedex = opener;
      }
    } catch (error) {
      /* 跨域时忽略 */
    }

    window.addEventListener('character-pokedex:open', handleOpenEvent);

    try {
      if (window.parent && window.parent !== window) {
        window.parent.addEventListener('character-pokedex:open', handleOpenEvent);
      }
    } catch (error) {
      /* 跨域时忽略 */
    }

    applySigilFlow();

    applyEntryMode();

    window.addEventListener(
      'pagehide',
      function () {
        clearViewportBinding();
        unmountSigil();
        unmountClassicLauncher();

        if (modalEl) {
          modalEl.remove();
          modalEl = null;
        }

        if (probeEl) {
          probeEl.remove();
          probeEl = null;
        }

        if (insetProbeEl) {
          insetProbeEl.remove();
          insetProbeEl = null;
        }

        try {
          delete globalThis.openCharacterPokedex;
          delete window.openCharacterPokedex;
        } catch (error) {
          /* 忽略 */
        }

        window.removeEventListener('character-pokedex:open', handleOpenEvent);

        try {
          if (window.parent && window.parent !== window) {
            delete window.parent.openCharacterPokedex;

            window.parent.removeEventListener('character-pokedex:open', handleOpenEvent);
          }
        } catch (error) {
          /* 跨域时忽略 */
        }
      },
      { once: true }
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
})();

