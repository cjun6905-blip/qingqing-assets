(function () {
'use strict';

/* ── 宿主页面 ──────────────────────────────────────────────────
   酒馆助手用 <iframe v-show="false"> 执行脚本, 这个 iframe 是
   display:none 的:
     · 挂进它 document 里的元素永远不可见;
     · requestAnimationFrame 永远不会回调 (无渲染时机);
     · innerWidth / visualViewport 恒为 0;
     · 用户的点击、resize 都发生在酒馆页面而非这里.
   所以播放器的 DOM、音频元素、动画与交互一律挂到酒馆页面
   (window.parent) 上, 只有变量存取和酒馆事件仍走脚本自身作用域.
   ────────────────────────────────────────────────────────── */

const HOST_WIN = (function () {
  let win = window;
  try {
    for (let hop = 0; hop < 4; hop++) {
      const up = win.parent;
      if (!up || up === win || !up.document || !up.document.body) break;
      win = up;
    }
  } catch (e) {
    /* 跨域时停在最后一个能访问到的窗口 */
  }
  return win;
})();

const HOST_DOC = HOST_WIN.document;

function raf(fn) {
  return HOST_WIN.requestAnimationFrame(fn);
}

function cancelRaf(id) {
  if (id) HOST_WIN.cancelAnimationFrame(id);
}

/* ── 常量与工具 ────────────────────────────────────────────── */

const BGM_VERSION = '2.1.0';
const KW_TYPES = ['emotion', 'scene', 'event'];
const KW_LABEL = { emotion: '情绪', scene: '场景', event: '事件' };
const KW_GLYPH = { emotion: '♡', scene: '◈', event: '⚡' };
const BANDS = 28;
const FAB_SIZE = 58;
const PANEL_MAX_W = 460;
const HOST_ATTR = 'data-bgm-player';
const AUDIO_ATTR = 'data-bgm-player-audio';
/* 浏览器无法解码的加密/专有格式, 放进匹配池只会让整轮静音 */
const UNPLAYABLE_RE = /\.(ncm|qmc\w*|kgm|kwm|ape|wma|m4p)(\?|#|$)/i;

const THEMES = [
  {
    id: 'aurora',
    name: '极光',
    vars: {
      '--a1': '#b072ff',
      '--a2': '#4d8dff',
      '--a3': '#ff6fd8',
      '--on-accent': '#ffffff',
      '--surface': 'rgba(17,14,36,.9)',
      '--surface-2': 'rgba(255,255,255,.045)',
      '--surface-3': 'rgba(255,255,255,.08)',
      '--line': 'rgba(255,255,255,.09)',
      '--line-strong': 'rgba(176,114,255,.42)',
      '--text': '#ece9fb',
      '--muted': '#9c99c2',
      '--field': 'rgba(8,6,20,.78)',
    },
  },
  {
    id: 'ink',
    name: '水墨',
    vars: {
      '--a1': '#f2f0ea',
      '--a2': '#b3afa6',
      '--a3': '#7e7b74',
      '--on-accent': '#0d0d0f',
      '--surface': 'rgba(12,12,13,.94)',
      '--surface-2': 'rgba(255,255,255,.038)',
      '--surface-3': 'rgba(255,255,255,.075)',
      '--line': 'rgba(255,255,255,.1)',
      '--line-strong': 'rgba(242,240,234,.34)',
      '--text': '#f1efe9',
      '--muted': '#98948c',
      '--field': 'rgba(5,5,6,.84)',
    },
  },
  {
    id: 'ember',
    name: '余烬',
    vars: {
      '--a1': '#fb923c',
      '--a2': '#ef4444',
      '--a3': '#fbbf24',
      '--on-accent': '#1d0e08',
      '--surface': 'rgba(28,13,10,.92)',
      '--surface-2': 'rgba(255,255,255,.045)',
      '--surface-3': 'rgba(255,255,255,.08)',
      '--line': 'rgba(255,255,255,.09)',
      '--line-strong': 'rgba(251,146,60,.42)',
      '--text': '#fdece0',
      '--muted': '#c39c86',
      '--field': 'rgba(18,8,6,.8)',
    },
  },
  {
    id: 'daylight',
    name: '昼光',
    vars: {
      '--a1': '#7c3aed',
      '--a2': '#0284c7',
      '--a3': '#db2777',
      '--on-accent': '#ffffff',
      '--surface': 'rgba(255,255,255,.94)',
      '--surface-2': 'rgba(15,23,42,.035)',
      '--surface-3': 'rgba(15,23,42,.07)',
      '--line': 'rgba(15,23,42,.1)',
      '--line-strong': 'rgba(124,58,237,.35)',
      '--text': '#171528',
      '--muted': '#5f5c78',
      '--field': 'rgba(255,255,255,.92)',
    },
  },
];

const TAG_PRESETS = {
  wuxia: {
    name: '武侠',
    keywords: {
      emotion: ['豪迈', '悲壮', '侠义', '孤寂', '柔情', '肃杀', '洒脱', '怅然', '热血', '淡泊'],
      scene: ['江湖', '客栈', '竹林', '山门', '比武台', '古道', '门派', '皇城', '荒寺', '水榭'],
      event: ['决斗', '追杀', '修炼', '拜师', '复仇', '奇遇', '破阵', '饮酒', '疗伤', '诀别'],
    },
  },
  fantasy: {
    name: '西幻',
    keywords: {
      emotion: ['史诗', '神圣', '阴森', '庄严', '哀悼', '希望', '恐惧', '狂热', '宁静', '辉煌'],
      scene: ['王城', '酒馆', '森林', '地牢', '神殿', '法师塔', '战场', '遗迹', '龙巢', '港口'],
      event: ['冒险', '施法', '屠龙', '潜入', '加冕', '祭祀', '逃亡', '审判', '远征', '召唤'],
    },
  },
  modern: {
    name: '现代',
    keywords: {
      emotion: ['轻松', '压抑', '暧昧', '焦虑', '温暖', '孤独', '兴奋', '迷惘', '治愈', '冷淡'],
      scene: ['公寓', '街道', '咖啡馆', '校园', '办公室', '医院', '商场', '车站', '雨夜', '天台'],
      event: ['约会', '争吵', '调查', '通勤', '聚会', '告白', '分别', '谈判', '追逐', '休息'],
    },
  },
  suspense: {
    name: '悬疑',
    keywords: {
      emotion: ['紧张', '诡异', '压迫', '惊惧', '迷惑', '阴冷', '不安', '绝望', '冷静', '荒诞'],
      scene: ['密室', '案发现场', '地下室', '雨巷', '废楼', '警局', '档案室', '旅馆', '荒村', '实验室'],
      event: ['推理', '搜证', '追踪', '审讯', '逃脱', '反转', '潜伏', '揭露', '失踪', '对峙'],
    },
  },
  daily: {
    name: '日常',
    keywords: {
      emotion: ['悠闲', '温馨', '欢快', '困倦', '满足', '害羞', '吐槽', '平静', '期待', '安心'],
      scene: ['厨房', '客厅', '校园', '公园', '便利店', '餐厅', '卧室', '阳台', '书店', '车厢'],
      event: ['做饭', '闲聊', '购物', '散步', '学习', '打扫', '午睡', '庆祝', '看电影', '游戏'],
    },
  },
};

const DEFAULT_CUSTOM_KEYWORDS = {
  emotion: ['欢快', '悲凉', '紧张', '温馨', '忧伤', '激昂', '恐惧', '神秘', '平静', '浪漫', '愤怒', '哀伤', '诙谐', '庄严', '孤独', '希望', '绝望', '感动', '兴奋', '迷茫'],
  scene: ['家中', '皇宫', '战场', '野外', '集市', '酒馆', '森林', '海边', '山顶', '地牢', '街道', '学院', '神殿', '废墟', '村庄', '城墙', '河畔', '洞窟', '花园', '密室'],
  event: ['战斗', '逛街', '逃亡', '宴会', '告白', '离别', '重逢', '旅行', '修炼', '探索', '对话', '追逐', '祭典', '审判', '潜入', '治疗', '死亡', '觉醒', '密谈', '决斗'],
};

function clamp(n, lo, hi) {
  return Math.min(Math.max(n, lo), hi);
}

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return m + ':' + s;
}

function parseTimecode(input) {
  const raw = String(input == null ? '' : input).trim().replace(/：/g, ':');
  if (!raw) return 0;
  if (raw.indexOf(':') >= 0) {
    const parts = raw.split(':').map(Number);
    if (parts.some((n) => Number.isNaN(n))) return 0;
    return parts.reduce((acc, n) => acc * 60 + n, 0);
  }
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function hashInt(text) {
  let h = 0;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
  return h;
}

function uid() {
  return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function debounce(fn, ms) {
  let timer = 0;
  return function () {
    const args = arguments;
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(null, args), ms);
  };
}

function warn() {
  const args = ['[BGM]'].concat(Array.prototype.slice.call(arguments));
  console.warn.apply(console, args);
}

function segmentLabel(track) {
  if (!track.startAt && !track.endAt) return '全曲';
  return fmtTime(track.startAt) + ' – ' + (track.endAt ? fmtTime(track.endAt) : '结束');
}

function trackKeywords(track) {
  return KW_TYPES.reduce((acc, type) => acc.concat(track[type]), []);
}

function isPlayable(track) {
  return !UNPLAYABLE_RE.test(track.url);
}

/* ── 状态与持久化 ──────────────────────────────────────────── */

const SCRIPT_ID = (function () {
  try {
    return getScriptId();
  } catch (e) {
    return 'bgm-player';
  }
})();

const VAR_SCOPE = { type: 'script', script_id: SCRIPT_ID };

function notify(kind, text) {
  try {
    if (typeof toastr === 'object' && toastr && typeof toastr[kind] === 'function') {
      toastr[kind](text);
      return;
    }
  } catch (e) {
    /* toastr 不可用时退回面板内提示 */
  }
  state.notice = { kind: kind, text: text, at: Date.now() };
  if (ui.built) syncNotice();
}

function readStoredSettings() {
  try {
    return getVariables(VAR_SCOPE) || {};
  } catch (e) {
    warn('读取脚本变量失败，使用默认设置', e);
    return {};
  }
}

function writeStoredSettings(settings) {
  try {
    insertOrAssignVariables(JSON.parse(JSON.stringify(settings)), VAR_SCOPE);
  } catch (e) {
    warn('写入脚本变量失败', e);
  }
}

function defaultSettings() {
  return {
    version: 2,
    volume: 0.55,
    muted: false,
    theme: 'aurora',
    visualizer: true,
    loopMode: 'list',
    crossfade: 900,
    weights: { emotion: 10, scene: 1, event: 100 },
    switchCooldown: 8000,
    keepCurrentOnHit: true,
    lookback: 3,
    tagMode: 'custom',
    customKeywords: JSON.parse(JSON.stringify(DEFAULT_CUSTOM_KEYWORDS)),
    library: [],
    fabLeft: -1,
    fabTop: -1,
  };
}

function normalizeTrack(raw, index) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const list = (v) => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);
  const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback);
  return {
    id: typeof src.id === 'string' && src.id ? src.id : 'seed-' + index,
    name: String(src.name == null ? '' : src.name).trim(),
    url: String(src.url == null ? '' : src.url).trim(),
    startAt: num(src.startAt, 0),
    endAt: num(src.endAt, 0),
    gain: typeof src.gain === 'number' && src.gain > 0 ? clamp(src.gain, 0.1, 2) : 1,
    fallback: src.fallback === true,
    emotion: list(src.emotion),
    scene: list(src.scene),
    event: list(src.event),
  };
}

/** v1（无 version 字段）与 v2 共用一个入口，缺字段一律回落到默认值。 */
function migrateSettings(raw) {
  const s = defaultSettings();
  if (!raw || typeof raw !== 'object') return s;

  if (typeof raw.volume === 'number' && Number.isFinite(raw.volume)) s.volume = clamp(raw.volume, 0, 1);
  if (typeof raw.muted === 'boolean') s.muted = raw.muted;
  if (typeof raw.theme === 'string' && THEMES.some((t) => t.id === raw.theme)) s.theme = raw.theme;
  if (typeof raw.visualizer === 'boolean') s.visualizer = raw.visualizer;
  else if (typeof raw.visualizerEnabled === 'boolean') s.visualizer = raw.visualizerEnabled;
  if (['single', 'list', 'shuffle'].indexOf(raw.loopMode) >= 0) s.loopMode = raw.loopMode;
  if (typeof raw.crossfade === 'number' && Number.isFinite(raw.crossfade)) s.crossfade = clamp(raw.crossfade, 0, 5000);
  if (typeof raw.switchCooldown === 'number' && Number.isFinite(raw.switchCooldown)) {
    s.switchCooldown = clamp(raw.switchCooldown, 0, 60000);
  }
  if (typeof raw.keepCurrentOnHit === 'boolean') s.keepCurrentOnHit = raw.keepCurrentOnHit;
  if (typeof raw.lookback === 'number' && Number.isFinite(raw.lookback)) s.lookback = clamp(Math.round(raw.lookback), 1, 10);
  if (typeof raw.tagMode === 'string' && (raw.tagMode === 'custom' || TAG_PRESETS[raw.tagMode])) s.tagMode = raw.tagMode;
  if (typeof raw.fabLeft === 'number') s.fabLeft = raw.fabLeft;
  if (typeof raw.fabTop === 'number') s.fabTop = raw.fabTop;

  if (raw.weights && typeof raw.weights === 'object') {
    KW_TYPES.forEach((type) => {
      const v = raw.weights[type];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) s.weights[type] = clamp(Math.round(v), 0, 999);
    });
  }

  if (raw.customKeywords && typeof raw.customKeywords === 'object') {
    const custom = { emotion: [], scene: [], event: [] };
    let any = false;
    KW_TYPES.forEach((type) => {
      const arr = raw.customKeywords[type];
      if (Array.isArray(arr)) {
        custom[type] = arr.map(String).map((v) => v.trim()).filter(Boolean);
        if (custom[type].length) any = true;
      }
    });
    if (any) s.customKeywords = custom;
  }

  if (Array.isArray(raw.library)) {
    const seen = {};
    s.library = raw.library
      .map(normalizeTrack)
      .filter((t) => t.name && /^https?:\/\//i.test(t.url))
      .map((t) => {
        while (seen[t.id]) t.id = t.id + '-' + Math.random().toString(36).slice(2, 5);
        seen[t.id] = true;
        return t;
      });
    const dropped = raw.library.length - s.library.length;
    if (dropped > 0) warn('已跳过 ' + dropped + ' 条无效曲目（缺名称或链接）');
  }

  const fallbacks = s.library.filter((t) => t.fallback);
  if (fallbacks.length > 1) fallbacks.slice(1).forEach((t) => (t.fallback = false));

  return s;
}

const state = {
  settings: defaultSettings(),
  tags: { emotion: [], scene: [], event: [] },
  parse: { source: null, offset: -1 },
  decision: null,
  listenMode: false,
  tab: 'auto',
  panelOpen: false,
  current: null,
  playing: false,
  loading: false,
  time: 0,
  duration: 0,
  gated: false,
  error: null,
  analyserLive: false,
  levels: new Array(BANDS).fill(0),
  editing: null,
  query: '',
  notice: null,
  mobile: false,
};

/** 播放失败（链接失效、格式不支持）的曲目, 不再参与自动匹配。 */
const failedPlayback = {};

const persist = debounce(function () {
  writeStoredSettings(state.settings);
}, 800);

function patchSettings(partial) {
  Object.assign(state.settings, partial);
  persist();
}

function activeKeywords() {
  if (state.settings.tagMode === 'custom') return state.settings.customKeywords;
  const preset = TAG_PRESETS[state.settings.tagMode];
  return preset ? preset.keywords : TAG_PRESETS.wuxia.keywords;
}

function themeVars(id) {
  const theme = THEMES.filter((t) => t.id === id)[0] || THEMES[0];
  return theme.vars;
}

function findTrack(id) {
  const list = state.settings.library;
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}

/* ── 音频引擎 ──────────────────────────────────────────────────
   双 deck 交叉淡入淡出。<audio> 元素与 AudioContext 都建在酒馆
   页面上：脚本自己的 iframe 不渲染, 那里的 rAF 不会回调, 音量渐变
   会永远停在 0。渐变改用定时器 + 时间戳驱动, 后台标签页也能走完。
   每个元素只决定一次是否接入 WebAudio —— 跨域且没有 CORS 头的
   音源接入后会被判定为 tainted 并输出静音, 这类链接留在普通元素
   播放, 只失去频谱。
   ────────────────────────────────────────────────────────── */

function createAudioEngine(patch, onEnded) {
  let ctx = null;
  let decks = [];
  let active = null;
  const noCors = {};
  let fadeTimer = 0;
  let fadeAt = 0;
  let master = 0.55;
  let muted = false;
  let fadeMs = 900;
  let silentFrames = 0;
  let envelope = 0;
  let peak = 0;
  let gestureBound = false;
  let gestureSeen = false;

  function ensureCtx() {
    if (ctx) return ctx;
    const Ctor = HOST_WIN.AudioContext || HOST_WIN.webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function applyGain(deck) {
    const value = muted ? 0 : master * deck.track.gain * deck.level;
    if (deck.chain) {
      deck.chain.gain.gain.value = value;
      deck.el.volume = 1;
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    } else {
      deck.el.volume = clamp(value, 0, 1);
    }
  }

  /** 只在确认有过用户手势后接线：挂到 suspended 的 context 上会完全没声音。 */
  function wire(deck) {
    if (deck.chain || noCors[deck.track.url] || !gestureSeen) return;
    const audioCtx = ensureCtx();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    try {
      const source = audioCtx.createMediaElementSource(deck.el);
      const gain = audioCtx.createGain();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      source.connect(gain);
      gain.connect(analyser);
      analyser.connect(audioCtx.destination);
      deck.chain = { source: source, gain: gain, analyser: analyser, data: new Uint8Array(analyser.frequencyBinCount) };
      applyGain(deck);
    } catch (e) {
      noCors[deck.track.url] = true;
    }
  }

  function dispose(deck) {
    try {
      deck.el.pause();
      deck.el.removeAttribute('src');
      deck.el.load();
    } catch (e) {
      /* 元素已失效时忽略 */
    }
    if (deck.chain) {
      try {
        deck.chain.source.disconnect();
        deck.chain.gain.disconnect();
        deck.chain.analyser.disconnect();
      } catch (e) {
        /* 忽略 */
      }
      deck.chain = null;
    }
    if (deck.el.parentNode) deck.el.parentNode.removeChild(deck.el);
    decks = decks.filter((d) => d !== deck);
    if (active === deck) active = null;
  }

  function create(track, withCors) {
    const media = HOST_DOC.createElement('audio');
    media.setAttribute(AUDIO_ATTR, SCRIPT_ID);
    media.preload = 'auto';
    media.loop = false;
    media.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:0;height:0;opacity:0;pointer-events:none';
    if (withCors) media.crossOrigin = 'anonymous';
    HOST_DOC.body.appendChild(media);

    const deck = { el: media, track: track, chain: null, level: 0, target: 1, dying: false, retried: !withCors };

    media.addEventListener('loadedmetadata', function () {
      if (track.startAt > 0 && media.currentTime < track.startAt) {
        try {
          media.currentTime = track.startAt;
        } catch (e) {
          /* 部分源不支持 seek */
        }
      }
      if (active === deck) patch({ duration: media.duration || 0, loading: false });
    });

    media.addEventListener('canplay', function () {
      if (withCors) wire(deck);
    });

    media.addEventListener('timeupdate', function () {
      if (track.endAt > 0 && media.currentTime >= track.endAt) {
        media.currentTime = track.startAt;
        return;
      }
      if (active === deck) patch({ time: media.currentTime, duration: media.duration || 0 });
    });

    media.addEventListener('ended', function () {
      if (active !== deck) return;
      if (typeof onEnded === 'function') onEnded(track);
    });

    media.addEventListener('error', function () {
      if (withCors && !deck.retried) {
        noCors[track.url] = true;
        dispose(deck);
        api.play(track, { restart: true, silentRetry: true });
        return;
      }
      if (active === deck) {
        patch({
          playing: false,
          loading: false,
          failedTrackId: track.id,
          error: '《' + track.name + '》无法播放 — 链接失效或浏览器不支持该格式',
        });
      }
      dispose(deck);
    });

    decks.push(deck);
    return deck;
  }

  function waitForGesture() {
    if (gestureBound) return;
    gestureBound = true;
    const retry = function () {
      gestureBound = false;
      HOST_DOC.removeEventListener('pointerdown', retry, true);
      HOST_DOC.removeEventListener('keydown', retry, true);
      api.resume();
    };
    HOST_DOC.addEventListener('pointerdown', retry, { once: true, capture: true });
    HOST_DOC.addEventListener('keydown', retry, { once: true, capture: true });
  }

  function pump() {
    if (fadeTimer) return;
    fadeAt = Date.now();
    fadeTimer = setInterval(function () {
      const now = Date.now();
      const dt = Math.max(1, now - fadeAt);
      fadeAt = now;
      let busy = false;
      decks.slice().forEach(function (deck) {
        const stepSize = fadeMs > 0 ? dt / fadeMs : 1;
        if (deck.level !== deck.target) {
          deck.level =
            deck.target > deck.level
              ? Math.min(deck.target, deck.level + stepSize)
              : Math.max(deck.target, deck.level - stepSize);
          applyGain(deck);
          busy = true;
        }
        if (deck.dying && deck.level <= 0) dispose(deck);
      });
      if (!busy) {
        clearInterval(fadeTimer);
        fadeTimer = 0;
      }
    }, 40);
  }

  function fromSpectrum(data) {
    const usable = Math.floor(data.length * 0.72);
    const out = [];
    for (let i = 0; i < BANDS; i++) {
      const lo = Math.floor(Math.pow(i / BANDS, 1.7) * usable);
      const hi = Math.max(lo + 1, Math.floor(Math.pow((i + 1) / BANDS, 1.7) * usable));
      let sum = 0;
      for (let j = lo; j < hi; j++) sum += data[j];
      const avg = sum / (hi - lo) / 255;
      out.push(Math.min(1, Math.pow(avg, 0.78) * 1.25));
    }
    return out;
  }

  function simulate(t) {
    const pulse = (Math.sin(t * 3.1) + 1) / 2;
    const swell = Math.pow((Math.sin(t * 0.37 + 1.2) + 1) / 2, 2.2);
    const energy = Math.min(1, 0.35 * pulse + 0.55 * swell + 0.15);
    envelope = envelope * 0.9 + energy * 0.1;
    peak = Math.max(peak * 0.85, energy - envelope);
    const drive = Math.min(1, envelope * 1.5 + peak);
    const out = [];
    for (let i = 0; i < BANDS; i++) {
      const tilt = 1 - Math.pow(i / BANDS, 1.35) * 0.72;
      const wobble = (Math.sin(t * (2.2 + i * 0.21) + i * 0.83) + 1) / 2;
      const shimmer = (Math.sin(t * 7.6 + i * 1.44) + 1) / 2;
      out.push(Math.min(1, drive * tilt * (0.35 + 0.65 * (0.7 * wobble + 0.3 * shimmer))));
    }
    return out;
  }

  const api = {
    setMaster: function (volume, isMuted) {
      master = volume;
      muted = isMuted;
      decks.forEach(applyGain);
    },

    setCrossfade: function (ms) {
      fadeMs = Math.max(0, ms);
    },

    noteGesture: function () {
      gestureSeen = true;
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (active && !noCors[active.track.url]) wire(active);
    },

    play: function (track, opts) {
      const options = opts || {};
      if (active && active.track.id === track.id && !options.restart) {
        api.resume();
        return;
      }

      decks.forEach(function (deck) {
        deck.dying = true;
        deck.target = 0;
      });

      const deck = create(track, !noCors[track.url]);
      active = deck;
      deck.level = fadeMs > 0 ? 0 : 1;
      deck.target = 1;
      applyGain(deck);
      deck.el.src = track.url;

      const next = { trackId: track.id, loading: true, time: 0, duration: 0 };
      if (!options.silentRetry) next.error = null;
      patch(next);

      const started = deck.el.play();
      if (started && typeof started.then === 'function') {
        started.then(
          function () {
            patch({ playing: true, gated: false, loading: false });
            pump();
          },
          function () {
            patch({ playing: false, gated: true, loading: false });
            waitForGesture();
          },
        );
      } else {
        patch({ playing: true, gated: false, loading: false });
        pump();
      }
    },

    resume: function () {
      if (!active) return;
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      const started = active.el.play();
      if (started && typeof started.then === 'function') {
        started.then(
          function () {
            patch({ playing: true, gated: false });
            pump();
          },
          function () {
            patch({ playing: false, gated: true });
            waitForGesture();
          },
        );
      } else {
        patch({ playing: true, gated: false });
        pump();
      }
    },

    pause: function () {
      if (active) active.el.pause();
      patch({ playing: false });
    },

    toggle: function () {
      if (!active) return;
      if (active.el.paused) api.resume();
      else api.pause();
    },

    seek: function (time) {
      if (!active) return;
      try {
        active.el.currentTime = Math.max(0, time);
      } catch (e) {
        return;
      }
      patch({ time: active.el.currentTime });
    },

    restartSegment: function () {
      if (!active) return;
      try {
        active.el.currentTime = active.track.startAt;
      } catch (e) {
        /* 忽略 */
      }
      api.resume();
    },

    stop: function () {
      decks.slice().forEach(dispose);
      patch({ playing: false, trackId: null, time: 0, duration: 0 });
    },

    levels: function () {
      if (!active || active.el.paused) {
        envelope *= 0.8;
        peak *= 0.8;
        return new Array(BANDS).fill(0);
      }
      const chain = active.chain;
      if (chain) {
        chain.analyser.getByteFrequencyData(chain.data);
        let sum = 0;
        for (let i = 0; i < chain.data.length; i++) sum += chain.data[i];
        if (sum === 0) {
          silentFrames++;
          if (silentFrames > 45 && state.analyserLive) patch({ analyserLive: false });
        } else {
          silentFrames = 0;
          if (!state.analyserLive) patch({ analyserLive: true });
          return fromSpectrum(chain.data);
        }
      }
      return simulate(active.el.currentTime || 0);
    },

    destroy: function () {
      clearInterval(fadeTimer);
      fadeTimer = 0;
      api.stop();
      if (ctx) {
        try {
          ctx.close();
        } catch (e) {
          /* 忽略 */
        }
        ctx = null;
      }
    },
  };

  return api;
}

/* ── 标签解析与匹配 ────────────────────────────────────────── */

const TRIGGER_RE = /<bgm_trigger>\s*\[\s*Tags\s*\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\s*<\/bgm_trigger>/gi;
const BARE_RE = /\[\s*Tags\s*\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]/gi;

function normalizeTagText(text) {
  return String(text == null ? '' : text)
    .replace(/[｜∣]/g, '|')
    .replace(/［/g, '[')
    .replace(/］/g, ']')
    .replace(/[，、]/g, ',');
}

function splitKeywords(raw) {
  return String(raw == null ? '' : raw)
    .split(/[,;/]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function lastTagMatch(text, re) {
  re.lastIndex = 0;
  let found = null;
  let m;
  while ((m = re.exec(text))) found = m;
  if (!found) return null;
  return {
    emotion: splitKeywords(found[1]),
    scene: splitKeywords(found[2]),
    event: splitKeywords(found[3]),
  };
}

/** 兜底：楼层数据取不到时, 直接读酒馆页面上最后一楼渲染出来的文本。 */
function readTagsFromDom() {
  try {
    const nodes = HOST_DOC.querySelectorAll('#chat .mes .mes_text');
    if (!nodes.length) return null;
    const normalized = normalizeTagText(nodes[nodes.length - 1].textContent || '');
    return lastTagMatch(normalized, TRIGGER_RE) || lastTagMatch(normalized, BARE_RE);
  } catch (e) {
    return null;
  }
}

/** 最新楼层没有标签块时向前回溯，避免 AI 漏输出就整轮静音。 */
function readTagsFromChat() {
  const lookback = state.settings.lookback;
  for (let offset = 0; offset < lookback; offset++) {
    let text = '';
    try {
      const messages = getChatMessages(-1 - offset);
      if (!messages || !messages.length) break;
      text = messages[0].message || '';
    } catch (e) {
      break;
    }
    const normalized = normalizeTagText(text);
    const fromTrigger = lastTagMatch(normalized, TRIGGER_RE);
    if (fromTrigger) return { tags: fromTrigger, source: 'trigger', offset: offset };
    const bare = lastTagMatch(normalized, BARE_RE);
    if (bare) return { tags: bare, source: 'bare', offset: offset };
  }
  const fromDom = readTagsFromDom();
  if (fromDom) return { tags: fromDom, source: 'dom', offset: 0 };
  return { tags: { emotion: [], scene: [], event: [] }, source: null, offset: -1 };
}

function matchable(track) {
  return isPlayable(track) && !failedPlayback[track.id];
}

function scoreLibrary(library, tags, weights) {
  return library
    .filter(matchable)
    .map(function (track) {
      const hits = [];
      let score = 0;
      KW_TYPES.forEach(function (type) {
        track[type].forEach(function (kw) {
          if (tags[type].indexOf(kw) >= 0) {
            hits.push({ type: type, kw: kw });
            score += weights[type];
          }
        });
      });
      return { track: track, score: score, hits: hits };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score || b.hits.length - a.hits.length);
}

function decideTrack(tags, options) {
  const opts = options || {};
  const settings = state.settings;
  const candidates = scoreLibrary(settings.library, tags, settings.weights);
  const empty = KW_TYPES.every((t) => tags[t].length === 0);
  const current = state.current;
  const cooldownRemaining = opts.force ? 0 : Math.max(0, settings.switchCooldown - (Date.now() - lastSwitchAt));

  if (!candidates.length) {
    const fallback = settings.library.filter((t) => t.fallback && matchable(t))[0] || null;
    if (fallback) {
      if (current && current.id === fallback.id) {
        return { track: current, reason: '无命中，继续播放兜底曲目', candidates: candidates, keptCurrent: true };
      }
      return {
        track: fallback,
        reason: empty ? '本轮无关键词，播放兜底曲目' : '无曲目命中，播放兜底曲目',
        candidates: candidates,
        keptCurrent: false,
      };
    }
    return {
      track: null,
      reason: empty ? '本轮无关键词，且未设置兜底曲目' : '没有曲目命中当前标签',
      candidates: candidates,
      keptCurrent: false,
    };
  }

  const top = candidates[0].score;
  const tied = candidates.filter((c) => c.score === top);
  const currentIsTop = current ? tied.some((c) => c.track.id === current.id) : false;

  if (currentIsTop && settings.keepCurrentOnHit) {
    return {
      track: current,
      reason: '当前曲目仍是最高分（' + top + '），保持不切歌',
      candidates: candidates,
      keptCurrent: true,
    };
  }

  if (current && cooldownRemaining > 0) {
    return {
      track: current,
      reason: '切歌冷却中，' + Math.ceil(cooldownRemaining / 1000) + ' 秒后才允许换曲',
      candidates: candidates,
      keptCurrent: true,
    };
  }

  const chosen = tied.length === 1 ? tied[0] : tied[Math.floor(Math.random() * tied.length)];
  const reason =
    tied.length === 1
      ? '最高分 ' + top + '：' + chosen.hits.map((h) => h.kw).join(' + ')
      : tied.length + ' 首同为 ' + top + ' 分，随机选中';
  return { track: chosen.track, reason: reason, candidates: candidates, keptCurrent: false };
}

/* ── 样式（注入 Shadow DOM，与酒馆样式互不污染） ───────────── */

const BGM_CSS = `
:host{
  position:fixed; left:0; top:0; width:0; height:0; z-index:100000; pointer-events:none;
  font-size:14px; line-height:1.45; -webkit-text-size-adjust:100%;
  --font-body:system-ui,-apple-system,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  --font-mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
}
*{box-sizing:border-box;margin:0;padding:0;font-family:var(--font-body)}
button{font:inherit;color:inherit;background:none;border:none;cursor:pointer}
input,textarea,select{font:inherit}

@keyframes spin{to{transform:rotate(360deg)}}
@keyframes drift{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
@keyframes rise{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition-duration:.01ms!important}}

/* 悬浮球 */
.fab{
  position:fixed; width:58px; height:58px; padding:3px; border-radius:50%;
  display:grid; place-items:center; pointer-events:auto; cursor:grab;
  touch-action:none; -webkit-user-select:none; user-select:none; -webkit-touch-callout:none;
  transition:opacity .3s,transform .2s;
  background:conic-gradient(from -90deg,var(--a1) calc(var(--p,0) * 1turn),color-mix(in srgb,var(--line) 60%,transparent) 0);
  box-shadow:0 8px 22px rgba(0,0,0,.4);
}
.fab--playing{box-shadow:0 10px 30px rgba(0,0,0,.45),0 0 26px color-mix(in srgb,var(--a1) 34%,transparent)}
.fab--muted{background:conic-gradient(from -90deg,#ef4444 calc(var(--p,0) * 1turn),color-mix(in srgb,var(--line) 60%,transparent) 0)}
.fab--idle{opacity:.42}
.fab--drag{cursor:grabbing;transition:none}
.fab:hover{opacity:1;transform:translateY(-1px)}
.fab:focus-visible{outline:2px solid var(--a1);outline-offset:4px}
.fab__inner{
  width:100%; height:100%; border-radius:50%; display:grid; place-items:center;
  border:1px solid var(--line); pointer-events:none;
  background:radial-gradient(circle at 34% 28%,color-mix(in srgb,var(--a1) 22%,var(--surface)),var(--surface) 72%);
}
.fab__disc--spin{animation:spin 6s linear infinite}
.fab__badge{
  position:absolute; right:-1px; bottom:-1px; width:18px; height:18px; border-radius:50%;
  display:grid; place-items:center; font-size:10px; background:#ef4444; color:#fff;
  box-shadow:0 2px 6px rgba(0,0,0,.4); pointer-events:none;
}

/* 面板 */
.panel{
  position:fixed; z-index:99999; pointer-events:auto; padding:1px; border-radius:18px;
  display:flex; flex-direction:column; overflow:hidden; color:var(--text);
  background:linear-gradient(135deg,var(--a1),var(--a2),var(--a3),var(--a1)) 0 0 / 300% 300%;
  animation:drift 9s ease infinite; box-shadow:0 24px 60px rgba(0,0,0,.5);
}
.panel--enter{animation:drift 9s ease infinite,rise .22s cubic-bezier(.2,.9,.3,1)}
.panel--sheet{left:0!important;right:0!important;top:auto!important;bottom:0!important;width:auto!important;border-radius:20px 20px 0 0}
.panel__inner{
  flex:1; min-height:0; display:flex; flex-direction:column; overflow:hidden;
  border-radius:17px; background:var(--surface);
  backdrop-filter:blur(18px) saturate(150%); -webkit-backdrop-filter:blur(18px) saturate(150%);
}
.panel--sheet .panel__inner{border-radius:19px 19px 0 0}
.grab{display:grid;place-items:center;padding-top:8px}
.grab i{display:block;width:40px;height:4px;border-radius:999px;background:var(--surface-3)}

.hd{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--line)}
.hd__mark{font-size:13px;font-weight:700;letter-spacing:.2em;
  background-image:linear-gradient(90deg,var(--a1),var(--a3),var(--a2));
  -webkit-background-clip:text;background-clip:text;color:transparent}
.hd__badge{border-radius:999px;padding:2px 8px;font-size:10px;
  background:color-mix(in srgb,var(--a1) 16%,transparent);color:var(--a1)}
.hd__badge--manual{background:color-mix(in srgb,var(--a2) 16%,transparent);color:var(--a2)}
.hd__spacer{flex:1}
.swatches{display:flex;align-items:center;gap:4px}
.swatch{width:18px;height:18px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.4);transition:transform .2s}
.swatch:hover{transform:scale(1.12)}
.swatch--on{box-shadow:0 0 0 1.5px var(--surface),0 0 0 3px var(--text)}
.swatch:focus-visible{outline:2px solid var(--a1);outline-offset:2px}

/* Hero */
.hero{display:flex;align-items:center;gap:16px;padding:16px 16px 0}
.deck{position:relative;flex-shrink:0;width:108px;height:108px}
.deck__ring{position:absolute;inset:0}
.deck__disc{
  position:absolute;left:14px;top:14px;width:80px;height:80px;border-radius:50%;
  background:
    radial-gradient(circle at 50% 50%,rgba(255,255,255,.16) 0 37.5%,transparent 38.4%),
    repeating-radial-gradient(circle at 50% 50%,rgba(255,255,255,.055) 0 .5px,transparent .5px 3px),
    conic-gradient(from 196deg,rgba(255,255,255,.15),transparent 18%,transparent 52%,rgba(255,255,255,.09) 66%,transparent 78%),
    radial-gradient(circle at 38% 30%,#22222a,#0b0b11 74%);
  box-shadow:inset 0 0 20px rgba(0,0,0,.7),0 8px 20px rgba(0,0,0,.45);
}
.deck__disc--spin{animation:spin 9s linear infinite}
.deck__label{
  position:absolute;left:25px;top:25px;width:30px;height:30px;border-radius:50%;
  display:grid;place-items:center;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 0 0 1px rgba(0,0,0,.35);
}
.deck__mono{font-size:15px;font-weight:600;line-height:1;color:rgba(8,8,14,.62);-webkit-user-select:none;user-select:none}
.deck__hole{position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;
  border-radius:50%;background:var(--surface);box-shadow:inset 0 0 2px rgba(0,0,0,.9)}
.deck__note{position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);
  border-radius:999px;padding:1px 6px;font-size:9px;background:var(--surface-3);color:var(--muted);white-space:nowrap}

.info{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.title{font-size:16px;font-weight:600;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
.times{display:flex;align-items:center;gap:8px}
.time{font-family:var(--font-mono);font-size:10.5px;color:var(--muted)}
.ctrl{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.sep{width:1px;height:16px;margin:0 2px;background:var(--line)}

.play{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;
  background:linear-gradient(135deg,var(--a1),var(--a2));color:var(--on-accent);
  box-shadow:0 4px 16px color-mix(in srgb,var(--a1) 40%,transparent);transition:transform .2s}
.play:hover{transform:scale(1.06)}
.play:focus-visible{outline:2px solid var(--a1);outline-offset:2px}

.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;
  border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:11px;line-height:1;
  background:var(--surface-2);color:var(--muted);transition:background .2s,border-color .2s,color .2s,transform .15s}
.btn:hover{transform:translateY(-1px)}
.btn:focus-visible{outline:2px solid var(--a1);outline-offset:2px}
.btn--on{border-color:var(--line-strong);background:color-mix(in srgb,var(--a1) 16%,transparent);color:var(--text)}
.btn--danger{border-color:rgba(239,68,68,.32);background:color-mix(in srgb,#ef4444 12%,transparent);color:#fca5a5}
.btn--sq{padding:6px 8px}

.range{-webkit-appearance:none;appearance:none;height:5px;border-radius:999px;cursor:pointer;
  background:linear-gradient(90deg,var(--a1),var(--a2)) left/var(--pct,50%) 100% no-repeat,var(--surface-3)}
.range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:13px;height:13px;border-radius:50%;
  background:var(--text);border:2px solid var(--a1);box-shadow:0 0 8px color-mix(in srgb,var(--a1) 55%,transparent)}
.range::-moz-range-thumb{width:13px;height:13px;border-radius:50%;background:var(--text);border:2px solid var(--a1)}
.range:focus-visible{outline:2px solid var(--a1);outline-offset:3px}
.range--flex{flex:1;min-width:0}

.banner{display:flex;align-items:center;gap:8px;margin:12px 16px 0;padding:8px 12px;border-radius:10px;font-size:11.5px}
.banner--error{background:color-mix(in srgb,#ef4444 14%,transparent);color:#fca5a5}
.banner--warn{background:color-mix(in srgb,#f59e0b 15%,transparent);color:#fcd34d}
.banner span{flex:1;min-width:0}

.tabs{display:flex;gap:6px;padding:12px 16px 0}
.tab{flex:1;border:1px solid var(--line);border-radius:10px;padding:6px 4px;font-size:11.5px;
  background:var(--surface-2);color:var(--muted);transition:background .2s,color .2s,border-color .2s,transform .15s}
.tab:hover{transform:translateY(-1px)}
.tab--on{border-color:var(--line-strong);color:var(--text);
  background:linear-gradient(135deg,color-mix(in srgb,var(--a1) 20%,transparent),color-mix(in srgb,var(--a2) 14%,transparent))}

.body{flex:1;min-height:0;overflow-y:auto;padding:12px 16px 16px;display:flex;flex-direction:column;gap:16px}
.scroll::-webkit-scrollbar{width:5px;height:5px}
.scroll::-webkit-scrollbar-thumb{border-radius:3px;background:color-mix(in srgb,var(--a1) 42%,transparent)}
.scroll::-webkit-scrollbar-track{background:transparent}

.sec__hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.sec__title{font-size:10px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--muted)}
.sec__note{font-size:10px;color:var(--muted)}
.stack{display:flex;flex-direction:column;gap:6px}
.hint{font-size:12px;color:var(--muted);line-height:1.6}
.hint code{font-family:var(--font-mono);font-size:11px;padding:1px 4px;border-radius:4px;background:var(--surface-2)}
.empty{padding:20px 0;text-align:center;font-size:12px;font-style:italic;color:var(--muted)}
.reason{margin-bottom:8px;font-size:12px;color:var(--text);line-height:1.5}

.kwrow{display:flex;align-items:flex-start;gap:8px}
.kwrow__label{flex-shrink:0;width:52px;padding-top:3px;font-size:11px;font-weight:600;color:var(--muted)}
.kwrow__chips{display:flex;flex-wrap:wrap;gap:6px}

.chip{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--line);border-radius:999px;
  padding:3px 10px;font-size:11px;line-height:1.5;background:var(--surface-2);color:var(--muted);transition:all .15s}
button.chip:hover{transform:translateY(-1px)}
.chip--on{border-color:var(--tone);background:color-mix(in srgb,var(--tone) 18%,transparent);color:var(--tone);
  box-shadow:0 0 12px color-mix(in srgb,var(--tone) 22%,transparent)}
.chip__x{padding:0 0 1px;font-size:12px;line-height:1;opacity:.6}
.chip__x:hover{opacity:1;color:#f87171}
.capped{max-height:78px;overflow-y:auto;padding-right:4px}

.cand{position:relative;overflow:hidden;display:block;width:100%;text-align:left;
  border:1px solid var(--line);border-radius:10px;padding:6px 10px;background:var(--surface-2);transition:transform .2s,border-color .2s}
.cand:hover{transform:translateY(-1px)}
.cand--on{border-color:var(--line-strong)}
.cand__bar{position:absolute;inset:0 auto 0 0;
  background:linear-gradient(90deg,color-mix(in srgb,var(--a1) 22%,transparent),transparent)}
.cand__row{position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px}
.cand__name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--text)}
.cand__meta{flex-shrink:0;font-family:var(--font-mono);font-size:11px;color:var(--muted)}

.card{display:flex;flex-direction:column;gap:10px;border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--surface-2)}
.card--edit{border-color:var(--line-strong)}
.rule{display:flex;align-items:center;gap:12px}
.rule__label{flex-shrink:0;width:68px;font-size:11px;color:var(--muted)}
.rule__value{flex-shrink:0;width:56px;text-align:right;font-family:var(--font-mono);font-size:11px;color:var(--text)}
.wrap{display:flex;flex-wrap:wrap;gap:8px}

.list{display:flex;flex-direction:column;gap:4px;max-height:236px;overflow-y:auto;padding-right:4px}
.item{display:flex;align-items:center;gap:10px;width:100%;text-align:left;
  border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--surface-2);transition:transform .2s,border-color .2s}
.item:hover{transform:translateY(-1px);border-color:color-mix(in srgb,var(--a1) 38%,transparent)}
.item--on{border-color:var(--line-strong);background:color-mix(in srgb,var(--a1) 12%,transparent)}
.item__idx{flex-shrink:0;width:20px;display:grid;place-items:center;font-family:var(--font-mono);font-size:11px;color:var(--muted)}
.item__idx--on{color:var(--a1)}
.item__main{flex:1;min-width:0}
.item__name{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--text)}
.item__name b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:400}
.item__sub{margin-top:2px;font-size:10.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.item__meta{flex-shrink:0;font-family:var(--font-mono);font-size:10.5px;color:var(--muted)}
.item__gain{font-family:var(--font-mono);font-size:10px;color:var(--muted)}
.star{color:var(--a3);font-size:11px}
.dead{flex-shrink:0;border-radius:5px;padding:1px 5px;font-size:9.5px;
  background:color-mix(in srgb,#ef4444 16%,transparent);color:#fca5a5}

.field{min-width:0;border:1px solid var(--line);border-radius:10px;padding:8px 12px;font-size:12px;
  background:var(--field);color:var(--text);caret-color:var(--a1);outline:none;transition:border-color .2s}
.field:focus{border-color:var(--line-strong)}
.field::placeholder{color:var(--muted);opacity:.65}
.field--flex{flex:1}
.field--search{width:100%;padding-left:30px}
.search{position:relative;flex:1;display:flex}
.search__icon{position:absolute;left:9px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none}
.select{border:1px solid var(--line);border-radius:8px;padding:4px 8px;font-size:11px;
  background:var(--field);color:var(--text);outline:none;cursor:pointer}
.textarea{width:100%;height:112px;border:1px solid var(--line);border-radius:10px;padding:8px;
  font-family:var(--font-mono);font-size:11px;background:var(--field);color:var(--text);outline:none;resize:vertical}

.notice{padding:8px 16px;font-size:11.5px;border-top:1px solid var(--line);background:var(--surface-2);animation:rise .2s ease}
.notice--ok,.notice--success{color:var(--a1)}
.notice--warning{color:#fcd34d}
.notice--error{color:#fca5a5}
.notice--info{color:var(--muted)}
`;

/* ── DOM helpers / 图标 / 悬浮球 ────────────────────────────── */

const ui = { built: false, host: null, root: null, refs: {} };

function el(tag, opts, children) {
  const node = HOST_DOC.createElement(tag);
  const o = opts || {};
  if (o.cls) node.className = o.cls;
  if (o.text != null) node.textContent = o.text;
  if (o.style) Object.keys(o.style).forEach((k) => node.style.setProperty(k, o.style[k]));
  if (o.attrs) Object.keys(o.attrs).forEach((k) => node.setAttribute(k, o.attrs[k]));
  if (o.props) Object.assign(node, o.props);
  if (o.on) Object.keys(o.on).forEach((k) => node.addEventListener(k, o.on[k]));
  (children || []).forEach((child) => {
    if (child) node.appendChild(child);
  });
  return node;
}

function textNode(text) {
  return HOST_DOC.createTextNode(text);
}

const ICON_PATHS = {
  play: '<path fill="currentColor" d="M8 5.6c0-.8.9-1.3 1.6-.9l8 5.5c.6.4.6 1.3 0 1.7l-8 5.5c-.7.4-1.6 0-1.6-.9V5.6Z"/>',
  pause: '<rect fill="currentColor" x="7" y="5" width="3.6" height="14" rx="1.3"/><rect fill="currentColor" x="13.4" y="5" width="3.6" height="14" rx="1.3"/>',
  prev: '<path fill="currentColor" d="M8 6.2c0-.7.5-1.2 1.2-1.2s1.2.5 1.2 1.2v11.6c0 .7-.5 1.2-1.2 1.2S8 18.5 8 17.8V6.2Zm9.4-.9c.6-.4 1.4 0 1.4.8v11.8c0 .8-.8 1.2-1.4.8l-8.2-5.9a1 1 0 0 1 0-1.6l8.2-5.9Z"/>',
  next: '<path fill="currentColor" d="M16 6.2c0-.7-.5-1.2-1.2-1.2s-1.2.5-1.2 1.2v11.6c0 .7.5 1.2 1.2 1.2s1.2-.5 1.2-1.2V6.2ZM6.6 5.3c-.6-.4-1.4 0-1.4.8v11.8c0 .8.8 1.2 1.4.8l8.2-5.9a1 1 0 0 0 0-1.6L6.6 5.3Z"/>',
  vinyl: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
  volume: '<path fill="currentColor" stroke="none" d="M4 10v4h3l4 3.5V6.5L7 10H4Z"/><path d="M14.5 9.5a3.5 3.5 0 0 1 0 5"/><path d="M17 7a7 7 0 0 1 0 10"/>',
  mute: '<path fill="currentColor" stroke="none" d="M4 10v4h3l4 3.5V6.5L7 10H4Z"/><path d="M15 9.5l4.5 5M19.5 9.5l-4.5 5"/>',
  'repeat-one': '<path d="M4 9.5A3.5 3.5 0 0 1 7.5 6h9a3.5 3.5 0 0 1 3.5 3.5v5A3.5 3.5 0 0 1 16.5 18h-9A3.5 3.5 0 0 1 4 14.5"/><path d="M6.4 20.2 4 18l2.4-2.2"/><path d="M11.6 10.4 13 9.5v5"/>',
  'repeat-all': '<path d="M4 9.5A3.5 3.5 0 0 1 7.5 6h9a3.5 3.5 0 0 1 3.5 3.5v5A3.5 3.5 0 0 1 16.5 18h-9A3.5 3.5 0 0 1 4 14.5"/><path d="M6.4 20.2 4 18l2.4-2.2"/>',
  shuffle: '<path d="M4 6h3.2l9.3 12H20"/><path d="M17.6 15.6 20 18l-2.4 2.4"/><path d="M4 18h3.2l2.6-3.4"/><path d="M14.4 8.6 16.5 6H20"/><path d="M17.6 3.6 20 6l-2.4 2.4"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5 20 20"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M6.5 7l.8 12h9.4l.8-12"/>',
  pencil: '<path d="M4 20h4l10-10a2.4 2.4 0 0 0-3.4-3.4L4.6 16.6 4 20Z"/>',
  star: '<path d="m12 4.5 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 10.2l5.4-.8L12 4.5Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  wave: '<path d="M4 12h2.5l2-5 3 12 3-9 2 4H20"/>',
  spark: '<path d="M12 3.5l1.6 4.6 4.6 1.6-4.6 1.6L12 16l-1.6-4.7L5.8 9.7l4.6-1.6L12 3.5ZM18 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z"/>',
};

function svgMarkup(name, size) {
  return (
    '<svg width="' +
    (size || 14) +
    '" height="' +
    (size || 14) +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (ICON_PATHS[name] || '') +
    '</svg>'
  );
}

function icon(name, size, cls) {
  const span = el('span', { cls: cls || '' });
  span.style.setProperty('display', 'inline-flex');
  span.innerHTML = svgMarkup(name, size);
  return span;
}

function setIcon(span, name, size) {
  span.innerHTML = svgMarkup(name, size);
}

function iconButton(name, title, handler, size) {
  const button = el('button', {
    cls: 'btn btn--sq',
    attrs: { type: 'button', title: title, 'aria-label': title },
    on: { click: handler },
  });
  button.appendChild(icon(name, size || 13));
  return button;
}

function textButton(label, handler, cls) {
  return el('button', {
    cls: 'btn' + (cls ? ' ' + cls : ''),
    text: label,
    attrs: { type: 'button' },
    on: { click: handler },
  });
}

function rangeInput(opts) {
  const input = el('input', {
    cls: 'range' + (opts.flex ? ' range--flex' : ''),
    attrs: { type: 'range', min: opts.min, max: opts.max, step: opts.step || 1, 'aria-label': opts.label, autocomplete: 'off' },
    props: { value: opts.value },
    on: { input: (e) => opts.onInput(Number(e.target.value)) },
  });
  if (opts.width) input.style.setProperty('width', opts.width + 'px');
  setRange(input, opts.value, opts.min, opts.max);
  return input;
}

function setRange(input, value, min, max) {
  const lo = min == null ? Number(input.min) : min;
  const hi = max == null ? Number(input.max) : max;
  if (String(input.max) !== String(hi)) input.max = hi;
  const dragging = ui.root ? ui.root.activeElement === input : false;
  if (!dragging && String(input.value) !== String(value)) input.value = value;
  const pct = hi === lo ? 0 : ((value - lo) / (hi - lo)) * 100;
  input.style.setProperty('--pct', clamp(pct, 0, 100) + '%');
}

function chip(label, tone, on, handlers) {
  const opts = handlers || {};
  const tag = opts.onClick ? 'button' : 'span';
  const node = el(tag, {
    cls: 'chip' + (on ? ' chip--on' : ''),
    attrs: opts.onClick ? { type: 'button' } : {},
  });
  if (opts.title) node.setAttribute('title', opts.title);
  const toneVar = tone === 'emotion' ? 'var(--a3)' : tone === 'scene' ? 'var(--a2)' : tone === 'event' ? 'var(--a1)' : 'var(--muted)';
  node.style.setProperty('--tone', toneVar);
  node.appendChild(textNode(label));
  if (opts.onRemove) {
    node.appendChild(
      el('button', {
        cls: 'chip__x',
        text: '×',
        attrs: { type: 'button', 'aria-label': '删除 ' + label },
        on: {
          click: (e) => {
            e.stopPropagation();
            opts.onRemove();
          },
        },
      }),
    );
  }
  if (opts.onClick) node.addEventListener('click', opts.onClick);
  return node;
}

function section(title, right, bodyNode) {
  const head = el('div', { cls: 'sec__hd' }, [el('div', { cls: 'sec__title', text: title }), right]);
  return el('section', {}, [head, bodyNode]);
}

/* ── 悬浮球 ── */

function viewport() {
  const vv = HOST_WIN.visualViewport;
  if (vv && vv.width > 0 && vv.height > 0) return { w: vv.width, h: vv.height };
  return { w: HOST_WIN.innerWidth || 400, h: HOST_WIN.innerHeight || 700 };
}

function clampFab() {
  const size = viewport();
  const s = state.settings;
  if (s.fabLeft < 0 || s.fabTop < 0) {
    s.fabLeft = Math.max(10, size.w - FAB_SIZE - 20);
    s.fabTop = Math.max(10, size.h - FAB_SIZE - 96);
  }
  s.fabLeft = clamp(s.fabLeft, 10, Math.max(10, size.w - FAB_SIZE - 10));
  s.fabTop = clamp(s.fabTop, 10, Math.max(10, size.h - FAB_SIZE - 10));
  if (ui.built) placeFab();
}

function placeFab() {
  ui.refs.fab.style.setProperty('left', state.settings.fabLeft + 'px');
  ui.refs.fab.style.setProperty('top', state.settings.fabTop + 'px');
}

function buildFab() {
  const inner = el('span', { cls: 'fab__inner' });
  const disc = el('span', { cls: 'fab__disc' });
  disc.style.setProperty('display', 'inline-flex');
  disc.innerHTML =
    '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9.2" fill="none" stroke="var(--a1)" stroke-width="1.4" opacity=".85"/>' +
    '<circle cx="12" cy="12" r="6" fill="none" stroke="var(--a2)" stroke-width="1" opacity=".7"/>' +
    '<circle cx="12" cy="12" r="2.6" fill="none" stroke="var(--a3)" stroke-width="1" opacity=".8"/>' +
    '<circle cx="12" cy="12" r="1" fill="var(--text)"/>' +
    '<path d="M12 2.8a9.2 9.2 0 0 1 7.4 3.7" stroke="var(--text)" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '</svg>';
  inner.appendChild(disc);

  const badge = el('span', { cls: 'fab__badge', text: '✕', attrs: { 'aria-hidden': 'true' } });
  badge.style.setProperty('display', 'none');

  const fab = el('button', {
    cls: 'fab',
    attrs: { type: 'button', 'aria-label': 'BGM 播放器' },
  }, [inner, badge]);

  const drag = { x: 0, y: 0, left: 0, top: 0, moved: false, at: 0 };
  let longPress = 0;

  fab.addEventListener('pointerdown', function (e) {
    try {
      fab.setPointerCapture(e.pointerId);
    } catch (err) {
      /* 老浏览器忽略 */
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.left = state.settings.fabLeft;
    drag.top = state.settings.fabTop;
    drag.moved = false;
    fab.classList.add('fab--drag');
    fab.classList.remove('fab--idle');
    clearTimeout(longPress);
    longPress = setTimeout(function () {
      if (!drag.moved) {
        drag.moved = true;
        controller.toggleMute();
      }
    }, 480);
  });

  fab.addEventListener('pointermove', function (e) {
    if (!fab.classList.contains('fab--drag')) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
    drag.moved = true;
    clearTimeout(longPress);
    const size = viewport();
    state.settings.fabLeft = clamp(drag.left + dx, 10, size.w - FAB_SIZE - 10);
    state.settings.fabTop = clamp(drag.top + dy, 10, size.h - FAB_SIZE - 10);
    placeFab();
  });

  const finish = function () {
    clearTimeout(longPress);
    if (!fab.classList.contains('fab--drag')) return;
    fab.classList.remove('fab--drag');
    if (!drag.moved) return;
    const size = viewport();
    if (state.settings.fabLeft < 56) state.settings.fabLeft = 10;
    else if (state.settings.fabLeft > size.w - FAB_SIZE - 56) state.settings.fabLeft = size.w - FAB_SIZE - 10;
    placeFab();
    persist();
    drag.at = Date.now();
    if (state.panelOpen) positionPanel();
    scheduleIdle();
  };

  fab.addEventListener('pointerup', finish);
  fab.addEventListener('pointercancel', finish);
  fab.addEventListener('click', function () {
    if (drag.moved && Date.now() - drag.at < 400) return;
    controller.togglePanel();
  });

  ui.refs.fab = fab;
  ui.refs.fabDisc = disc;
  ui.refs.fabBadge = badge;
  return fab;
}

let idleTimer = 0;

function scheduleIdle() {
  clearTimeout(idleTimer);
  ui.refs.fab.classList.remove('fab--idle');
  if (state.panelOpen) return;
  idleTimer = setTimeout(function () {
    if (!state.panelOpen) ui.refs.fab.classList.add('fab--idle');
  }, 3200);
}

function syncFab() {
  const fab = ui.refs.fab;
  const progress = state.duration > 0 ? state.time / state.duration : 0;
  fab.style.setProperty('--p', String(clamp(progress, 0, 1)));
  fab.classList.toggle('fab--playing', state.playing);
  fab.classList.toggle('fab--muted', state.settings.muted);
  ui.refs.fabDisc.classList.toggle('fab__disc--spin', state.playing);
  ui.refs.fabBadge.style.setProperty('display', state.settings.muted ? 'grid' : 'none');
  fab.setAttribute(
    'aria-label',
    'BGM 播放器' + (state.settings.muted ? '（已静音）' : '') + (state.panelOpen ? ' — 收起面板' : ' — 展开面板'),
  );
}

/* ── 面板骨架与同步 ────────────────────────────────────────── */

const DECK_BOX = 108;
const DECK_C = DECK_BOX / 2;
const DECK_R = 40;
const RING_ANGLES = (function () {
  const out = [];
  for (let i = 0; i < BANDS; i++) out.push((i / BANDS) * Math.PI * 2 - Math.PI / 2);
  return out;
})();

function buildDeck() {
  const wrap = el('div', { cls: 'deck' });
  let lines = '';
  for (let i = 0; i < BANDS; i++) {
    const mix = Math.round((i / BANDS) * 100);
    lines +=
      '<line stroke="color-mix(in srgb, var(--a1) ' +
      (100 - mix) +
      '%, var(--a2))" stroke-width="1.8" stroke-linecap="round" opacity=".22"/>';
  }
  wrap.innerHTML =
    '<svg class="deck__ring" width="' +
    DECK_BOX +
    '" height="' +
    DECK_BOX +
    '" viewBox="0 0 ' +
    DECK_BOX +
    ' ' +
    DECK_BOX +
    '" aria-hidden="true">' +
    '<circle cx="' +
    DECK_C +
    '" cy="' +
    DECK_C +
    '" r="' +
    (DECK_R + 12) +
    '" fill="none" stroke="var(--line)" stroke-width="1" opacity=".5"/>' +
    lines +
    '</svg>';

  const mono = el('span', { cls: 'deck__mono', text: '乐' });
  const hole = el('span', { cls: 'deck__hole' });
  const label = el('span', { cls: 'deck__label' }, [mono, hole]);
  const disc = el('div', { cls: 'deck__disc' }, [label]);
  const note = el('span', { cls: 'deck__note', text: '模拟波形', attrs: { title: '音源未提供 CORS 头，频谱改用模拟波形' } });
  note.style.setProperty('display', 'none');

  wrap.appendChild(disc);
  wrap.appendChild(note);

  ui.refs.deck = wrap;
  ui.refs.deckDisc = disc;
  ui.refs.deckLabel = label;
  ui.refs.deckMono = mono;
  ui.refs.deckNote = note;
  ui.refs.ringLines = Array.prototype.slice.call(wrap.querySelectorAll('line'));
  return wrap;
}

function buildHeader() {
  const badge = el('span', { cls: 'hd__badge', text: '自动' });
  const swatchWrap = el('div', { cls: 'swatches', attrs: { role: 'group', 'aria-label': '主题' } });
  ui.refs.swatches = THEMES.map(function (theme) {
    const button = el('button', {
      cls: 'swatch',
      attrs: { type: 'button', title: theme.name, 'aria-label': '主题：' + theme.name },
      style: {
        background:
          'linear-gradient(135deg,' + theme.vars['--a1'] + ',' + theme.vars['--a2'] + ' 55%,' + theme.vars['--a3'] + ')',
      },
      on: { click: () => controller.setTheme(theme.id) },
    });
    swatchWrap.appendChild(button);
    return { id: theme.id, node: button };
  });

  ui.refs.modeBadge = badge;

  return el('header', { cls: 'hd' }, [
    el('span', { style: { color: 'var(--a1)', display: 'inline-flex' } }, [icon('vinyl', 17)]),
    el('span', { cls: 'hd__mark', text: 'BGM' }),
    badge,
    el('span', { cls: 'hd__spacer' }),
    swatchWrap,
    iconButton('close', '收起面板', () => controller.closePanel()),
  ]);
}

function buildHero() {
  const title = el('div', { cls: 'title', text: '等待匹配' });
  const chips = el('div', { cls: 'chips' });
  const timeNow = el('span', { cls: 'time', text: '0:00' });
  const timeEnd = el('span', { cls: 'time', text: '0:00' });
  const seek = rangeInput({
    label: '播放进度',
    min: 0,
    max: 1,
    value: 0,
    flex: true,
    onInput: (v) => engine.seek(v),
  });

  const playBtn = el('button', {
    cls: 'play',
    attrs: { type: 'button', 'aria-label': '播放' },
    on: { click: () => engine.toggle() },
  });
  const playIcon = icon('play', 16);
  playBtn.appendChild(playIcon);

  const loopBtn = iconButton('repeat-all', '播放模式', () => controller.cycleLoopMode());
  const muteBtn = iconButton('volume', '静音', () => controller.toggleMute());
  const volume = rangeInput({
    label: '音量',
    min: 0,
    max: 100,
    value: Math.round(state.settings.volume * 100),
    width: 84,
    onInput: (v) => controller.setVolume(v / 100),
  });

  ui.refs.title = title;
  ui.refs.heroChips = chips;
  ui.refs.timeNow = timeNow;
  ui.refs.timeEnd = timeEnd;
  ui.refs.seek = seek;
  ui.refs.playBtn = playBtn;
  ui.refs.playIcon = playIcon;
  ui.refs.loopBtn = loopBtn;
  ui.refs.muteBtn = muteBtn;
  ui.refs.volume = volume;

  return el('div', { cls: 'hero' }, [
    buildDeck(),
    el('div', { cls: 'info' }, [
      el('div', {}, [title, chips]),
      el('div', { cls: 'times' }, [timeNow, seek, timeEnd]),
      el('div', { cls: 'ctrl' }, [
        iconButton('prev', '上一首', () => controller.step(-1), 14),
        playBtn,
        iconButton('next', '下一首', () => controller.step(1), 14),
        el('span', { cls: 'sep' }),
        loopBtn,
        muteBtn,
        volume,
      ]),
    ]),
  ]);
}

function buildBanner() {
  const text = el('span', { text: '' });
  const action = textButton('立即播放', () => engine.resume());
  const banner = el('div', { cls: 'banner banner--warn' }, [icon('spark', 13), text, action]);
  banner.style.setProperty('display', 'none');
  ui.refs.banner = banner;
  ui.refs.bannerText = text;
  ui.refs.bannerAction = action;
  return banner;
}

function buildTabs() {
  const defs = [
    { id: 'auto', label: '自动触发' },
    { id: 'listen', label: '听歌' },
    { id: 'library', label: '曲库' },
  ];
  const nav = el('nav', { cls: 'tabs' });
  ui.refs.tabs = {};
  defs.forEach(function (def) {
    const button = el('button', {
      cls: 'tab',
      text: def.label,
      attrs: { type: 'button' },
      on: { click: () => controller.setTab(def.id) },
    });
    ui.refs.tabs[def.id] = button;
    nav.appendChild(button);
  });
  return nav;
}

function buildPanel() {
  const grab = el('div', { cls: 'grab' }, [el('i')]);
  ui.refs.grab = grab;

  const body = el('div', { cls: 'body scroll' });
  ui.refs.body = body;

  const notice = el('div', { cls: 'notice' });
  notice.style.setProperty('display', 'none');
  ui.refs.notice = notice;

  const inner = el('div', { cls: 'panel__inner' }, [
    grab,
    buildHeader(),
    buildHero(),
    buildBanner(),
    buildTabs(),
    body,
    notice,
  ]);

  const panel = el('div', {
    cls: 'panel',
    attrs: { role: 'dialog', 'aria-label': 'BGM 播放器' },
  }, [inner]);
  panel.style.setProperty('display', 'none');
  ui.refs.panel = panel;
  return panel;
}

function positionPanel() {
  const panel = ui.refs.panel;
  const size = viewport();
  const mobile = size.w < 640;
  state.mobile = mobile;
  panel.classList.toggle('panel--sheet', mobile);
  ui.refs.grab.style.setProperty('display', mobile ? 'grid' : 'none');
  setRange(ui.refs.volume, state.settings.muted ? 0 : Math.round(state.settings.volume * 100), 0, 100);

  if (mobile) {
    panel.style.setProperty('max-height', '84vh');
    panel.style.removeProperty('width');
    return;
  }

  const width = Math.min(size.w - 16, PANEL_MAX_W);
  const left = clamp(state.settings.fabLeft + FAB_SIZE - width, 8, Math.max(8, size.w - width - 8));
  const maxH = Math.min(560, size.h * 0.72);
  const top =
    state.settings.fabTop > size.h / 2
      ? Math.max(8, state.settings.fabTop - maxH - 12)
      : Math.min(size.h - 120, state.settings.fabTop + FAB_SIZE + 12);
  panel.style.setProperty('width', width + 'px');
  panel.style.setProperty('left', left + 'px');
  panel.style.setProperty('top', top + 'px');
  panel.style.setProperty('max-height', Math.round(maxH) + 'px');
}

function syncTheme() {
  const vars = themeVars(state.settings.theme);
  Object.keys(vars).forEach((key) => ui.host.style.setProperty(key, vars[key]));
  ui.refs.swatches.forEach((s) => s.node.classList.toggle('swatch--on', s.id === state.settings.theme));
}

function syncNotice() {
  const notice = state.notice;
  const node = ui.refs.notice;
  if (!notice) {
    node.style.setProperty('display', 'none');
    return;
  }
  node.className = 'notice notice--' + notice.kind;
  node.textContent = notice.text;
  node.style.setProperty('display', 'block');
  clearTimeout(ui.refs.noticeTimer);
  ui.refs.noticeTimer = setTimeout(function () {
    state.notice = null;
    node.style.setProperty('display', 'none');
  }, 3600);
}

function syncNowPlaying() {
  const track = state.current;
  const name = track ? track.name : state.loading ? '加载中…' : '等待匹配';
  if (ui.refs.title.textContent !== name) ui.refs.title.textContent = name;

  const mono = (track ? track.name : '乐').trim().slice(0, 1) || '乐';
  if (ui.refs.deckMono.textContent !== mono) ui.refs.deckMono.textContent = mono;
  const tint = 34 + (hashInt(track ? track.name : 'bgm') % 7) * 9;
  ui.refs.deckLabel.style.setProperty(
    'background',
    'linear-gradient(148deg, color-mix(in srgb, var(--a1) ' + tint + '%, var(--a2)), color-mix(in srgb, var(--a2) 62%, var(--a3)))',
  );
  ui.refs.deckDisc.classList.toggle('deck__disc--spin', state.playing);
  ui.refs.deckNote.style.setProperty(
    'display',
    state.playing && state.settings.visualizer && !state.analyserLive ? 'block' : 'none',
  );

  const hits = matchedHits();
  ui.refs.heroChips.textContent = '';
  if (hits.length) {
    hits.slice(0, 4).forEach((h) => ui.refs.heroChips.appendChild(chip(h.kw, h.type, true, {})));
  } else {
    ui.refs.heroChips.appendChild(
      el('span', { text: state.listenMode ? '手动播放中' : '尚无命中标签', style: { 'font-size': '11px', color: 'var(--muted)' } }),
    );
  }

  ui.refs.timeNow.textContent = fmtTime(state.time);
  ui.refs.timeEnd.textContent = fmtTime(state.duration);
  setRange(ui.refs.seek, Math.min(state.time, Math.max(1, state.duration)), 0, Math.max(1, state.duration));

  setIcon(ui.refs.playIcon, state.playing ? 'pause' : 'play', 16);
  ui.refs.playBtn.setAttribute('aria-label', state.playing ? '暂停' : '播放');

  const loop = state.settings.loopMode;
  const loopName = loop === 'single' ? '单曲循环' : loop === 'shuffle' ? '随机播放' : '顺序播放';
  setIcon(ui.refs.loopBtn.firstChild, loop === 'single' ? 'repeat-one' : loop === 'shuffle' ? 'shuffle' : 'repeat-all', 13);
  ui.refs.loopBtn.setAttribute('title', '播放模式：' + loopName);
  ui.refs.loopBtn.setAttribute('aria-label', '播放模式：' + loopName);

  setIcon(ui.refs.muteBtn.firstChild, state.settings.muted ? 'mute' : 'volume', 13);
  ui.refs.muteBtn.classList.toggle('btn--on', state.settings.muted);
  ui.refs.muteBtn.setAttribute('title', state.settings.muted ? '解除静音' : '静音');
  setRange(ui.refs.volume, state.settings.muted ? 0 : Math.round(state.settings.volume * 100), 0, 100);

  ui.refs.modeBadge.textContent = state.listenMode ? '手动' : '自动';
  ui.refs.modeBadge.classList.toggle('hd__badge--manual', state.listenMode);

  if (state.error) {
    ui.refs.banner.className = 'banner banner--error';
    ui.refs.bannerText.textContent = state.error;
    ui.refs.bannerAction.style.setProperty('display', 'none');
    ui.refs.banner.style.setProperty('display', 'flex');
  } else if (state.gated) {
    ui.refs.banner.className = 'banner banner--warn';
    ui.refs.bannerText.textContent = '浏览器拦截了自动播放 — 点击页面任意处或播放键即可开始';
    ui.refs.bannerAction.style.removeProperty('display');
    ui.refs.banner.style.setProperty('display', 'flex');
  } else {
    ui.refs.banner.style.setProperty('display', 'none');
  }
}

function syncRing() {
  const levels = state.settings.visualizer && state.playing ? state.levels : new Array(BANDS).fill(0);
  for (let i = 0; i < ui.refs.ringLines.length; i++) {
    const level = levels[i] || 0;
    const angle = RING_ANGLES[i];
    const r0 = DECK_R + 4;
    const r1 = r0 + 1.5 + level * 8.5;
    const line = ui.refs.ringLines[i];
    line.setAttribute('x1', (DECK_C + Math.cos(angle) * r0).toFixed(2));
    line.setAttribute('y1', (DECK_C + Math.sin(angle) * r0).toFixed(2));
    line.setAttribute('x2', (DECK_C + Math.cos(angle) * r1).toFixed(2));
    line.setAttribute('y2', (DECK_C + Math.sin(angle) * r1).toFixed(2));
    line.setAttribute('opacity', (0.22 + level * 0.62).toFixed(2));
  }
}

function syncTabs() {
  Object.keys(ui.refs.tabs).forEach((id) => ui.refs.tabs[id].classList.toggle('tab--on', state.tab === id));
}

function matchedHits() {
  if (!state.decision || !state.current) return [];
  const found = state.decision.candidates.filter((c) => c.track.id === state.current.id)[0];
  return found ? found.hits : [];
}

/* ── 三个标签页 ────────────────────────────────────────────── */

function buildPanes() {
  const auto = el('div', { cls: 'stack' });
  const listen = el('div', { cls: 'stack' });
  const library = el('div', { cls: 'stack' });
  auto.style.setProperty('gap', '16px');
  listen.style.setProperty('gap', '16px');
  library.style.setProperty('gap', '16px');

  ui.refs.panes = { auto: auto, listen: listen, library: library };
  ui.refs.body.appendChild(auto);
  ui.refs.body.appendChild(listen);
  ui.refs.body.appendChild(library);

  buildLibraryPane();
  refreshAuto();
  refreshListen();
  showPane();
}

function showPane() {
  Object.keys(ui.refs.panes).forEach(function (id) {
    ui.refs.panes[id].style.setProperty('display', state.tab === id ? 'flex' : 'none');
  });
}

/* ── 自动触发 ── */

function refreshAuto() {
  const pane = ui.refs.panes.auto;
  pane.textContent = '';

  const sourceText =
    state.parse.source === null
      ? '未检测到标签块'
      : state.parse.source === 'dom'
        ? '来自页面最新楼层'
        : state.parse.offset === 0
          ? '来自最新消息'
          : '回溯第 ' + (state.parse.offset + 1) + ' 条消息';

  const rows = el('div', { cls: 'stack' });
  const empty = KW_TYPES.every((t) => state.tags[t].length === 0);
  if (empty) {
    const hint = el('p', { cls: 'hint' });
    hint.innerHTML = '本轮无关键词 — 让 AI 输出 <code>[Tags|情绪|场景|事件]</code> 即可触发。';
    rows.appendChild(hint);
  } else {
    const hits = {};
    matchedHits().forEach((h) => (hits[h.type + ':' + h.kw] = true));
    KW_TYPES.forEach(function (type) {
      const chips = el('div', { cls: 'kwrow__chips' });
      if (state.tags[type].length) {
        state.tags[type].forEach(function (kw) {
          const on = !!hits[type + ':' + kw];
          chips.appendChild(chip(kw, type, on, { title: on ? '命中当前曲目' : '本轮出现，但当前曲目未标注' }));
        });
      } else {
        chips.appendChild(el('span', { text: '—', style: { 'font-size': '11px', opacity: '.4' } }));
      }
      rows.appendChild(
        el('div', { cls: 'kwrow' }, [
          el('span', { cls: 'kwrow__label', text: KW_GLYPH[type] + ' ' + KW_LABEL[type] }),
          chips,
        ]),
      );
    });
  }
  pane.appendChild(section('本轮关键词', el('span', { cls: 'sec__note', text: sourceText }), rows));

  const result = el('div', {});
  result.appendChild(
    el('p', {
      cls: 'reason',
      text: state.listenMode ? '听歌模式中，自动匹配已暂停' : state.decision ? state.decision.reason : '等待第一次触发',
    }),
  );
  const candidates = state.decision ? state.decision.candidates.slice(0, 4) : [];
  const best = candidates.length ? candidates[0].score : 1;
  const list = el('div', { cls: 'stack' });
  candidates.forEach(function (c) {
    const bar = el('span', { cls: 'cand__bar', style: { width: (c.score / best) * 100 + '%' } });
    const row = el('span', { cls: 'cand__row' }, [
      el('span', { cls: 'cand__name', text: c.track.name }),
      el('span', { cls: 'cand__meta', text: c.score + ' 分 · ' + c.hits.map((h) => h.kw).join('/') }),
    ]);
    const button = el('button', {
      cls: 'cand' + (state.current && state.current.id === c.track.id ? ' cand--on' : ''),
      attrs: { type: 'button' },
      on: { click: () => controller.playTrack(c.track) },
    }, [bar, row]);
    list.appendChild(button);
  });
  if (!candidates.length) {
    list.appendChild(el('p', { cls: 'hint', text: '没有曲目命中 — 可在曲库里给某首曲子勾选「兜底」，无命中时播放它。' }));
  }
  result.appendChild(list);
  pane.appendChild(section('匹配结果', textButton('重新匹配', () => controller.rematch()), result));

  const card = el('div', { cls: 'card' });
  KW_TYPES.forEach(function (type) {
    card.appendChild(
      ruleRow(KW_LABEL[type] + '权重', String(state.settings.weights[type]), {
        label: KW_LABEL[type] + '权重',
        min: 0,
        max: 100,
        value: state.settings.weights[type],
        onInput: function (v) {
          const weights = Object.assign({}, state.settings.weights);
          weights[type] = v;
          patchSettings({ weights: weights });
          refreshAuto();
        },
      }),
    );
  });
  card.appendChild(
    ruleRow('切歌冷却', Math.round(state.settings.switchCooldown / 1000) + ' 秒', {
      label: '切歌冷却',
      min: 0,
      max: 30000,
      step: 1000,
      value: state.settings.switchCooldown,
      onInput: function (v) {
        patchSettings({ switchCooldown: v });
        refreshAuto();
      },
    }),
  );
  card.appendChild(
    ruleRow('交叉淡入', state.settings.crossfade + ' ms', {
      label: '交叉淡入',
      min: 0,
      max: 3000,
      step: 100,
      value: state.settings.crossfade,
      onInput: function (v) {
        patchSettings({ crossfade: v });
        engine.setCrossfade(v);
        refreshAuto();
      },
    }),
  );
  card.appendChild(
    ruleRow('标签回溯', state.settings.lookback + ' 条', {
      label: '标签回溯楼层数',
      min: 1,
      max: 8,
      value: state.settings.lookback,
      onInput: function (v) {
        patchSettings({ lookback: v });
        refreshAuto();
      },
    }),
  );

  const toggles = el('div', { cls: 'wrap' }, [
    textButton('当前曲目仍命中则不换', function () {
      patchSettings({ keepCurrentOnHit: !state.settings.keepCurrentOnHit });
      refreshAuto();
    }, state.settings.keepCurrentOnHit ? 'btn--on' : ''),
    textButton('动态频谱', function () {
      patchSettings({ visualizer: !state.settings.visualizer });
      refreshAuto();
      syncNowPlaying();
      driveVisualizer();
      syncRing();
    }, state.settings.visualizer ? 'btn--on' : ''),
  ]);
  card.appendChild(toggles);
  pane.appendChild(section('触发规则', null, card));
}

function ruleRow(label, value, sliderOpts) {
  return el('div', { cls: 'rule' }, [
    el('span', { cls: 'rule__label', text: label }),
    rangeInput(Object.assign({ flex: true }, sliderOpts)),
    el('span', { cls: 'rule__value', text: value }),
  ]);
}

/* ── 听歌 ── */

function refreshListen() {
  const pane = ui.refs.panes.listen;
  pane.textContent = '';

  const modes = [
    { id: 'single', label: '单曲循环', icon: 'repeat-one' },
    { id: 'list', label: '顺序播放', icon: 'repeat-all' },
    { id: 'shuffle', label: '随机播放', icon: 'shuffle' },
  ];
  const wrap = el('div', { cls: 'wrap' });
  modes.forEach(function (mode) {
    const button = el('button', {
      cls: 'btn' + (state.settings.loopMode === mode.id ? ' btn--on' : ''),
      attrs: { type: 'button' },
      on: {
        click: function () {
          patchSettings({ loopMode: mode.id });
          refreshListen();
          syncNowPlaying();
        },
      },
    }, [icon(mode.icon, 13), el('span', { text: mode.label })]);
    wrap.appendChild(button);
  });
  pane.appendChild(section('播放模式', null, wrap));

  const list = el('div', { cls: 'list scroll' });
  state.settings.library.forEach(function (track, index) {
    const on = state.current && state.current.id === track.id;
    const idx = el('span', { cls: 'item__idx' + (on ? ' item__idx--on' : '') });
    if (on && state.playing) idx.appendChild(icon('wave', 14));
    else idx.appendChild(textNode(String(index + 1).padStart(2, '0')));
    list.appendChild(
      el('button', {
        cls: 'item' + (on ? ' item--on' : ''),
        attrs: { type: 'button' },
        on: { click: () => controller.playTrack(track) },
      }, [
        idx,
        el('span', { cls: 'item__main' }, [
          el('span', { cls: 'item__name' }, [el('b', { text: track.name })]),
          el('span', { cls: 'item__sub', text: trackKeywords(track).join(' · ') || '无标签' }),
        ]),
        el('span', { cls: 'item__meta', text: segmentLabel(track) }),
      ]),
    );
  });
  if (!state.settings.library.length) {
    list.appendChild(el('p', { cls: 'empty', text: '曲库为空，先到「曲库」页添加音乐' }));
  }
  pane.appendChild(
    section('播放列表', el('span', { cls: 'sec__note', text: state.settings.library.length + ' 首' }), list),
  );
}

/* ── 曲库 ── */

function buildLibraryPane() {
  const pane = ui.refs.panes.library;
  pane.textContent = '';

  const searchIcon = el('span', { cls: 'search__icon' }, [icon('search', 14)]);
  const searchInput = el('input', {
    cls: 'field field--search',
    attrs: { type: 'text', placeholder: '搜索曲名或标签', autocomplete: 'off' },
    props: { value: state.query },
    on: {
      input: function (e) {
        state.query = e.target.value;
        refreshLibraryList();
      },
    },
  });
  const addButton = el('button', {
    cls: 'btn',
    attrs: { type: 'button' },
    on: { click: () => controller.toggleEditor(null) },
  }, [icon('plus', 13), el('span', { text: '新增' })]);
  ui.refs.addButton = addButton;

  pane.appendChild(el('div', { cls: 'wrap' }, [el('span', { cls: 'search' }, [searchIcon, searchInput]), addButton]));

  ui.refs.editorSlot = el('div', {});
  pane.appendChild(ui.refs.editorSlot);

  ui.refs.libraryCount = el('span', { cls: 'sec__note', text: '' });
  ui.refs.libraryList = el('div', { cls: 'list scroll' });
  pane.appendChild(section('曲库', ui.refs.libraryCount, ui.refs.libraryList));

  ui.refs.tagSlot = el('div', {});
  ui.refs.tagSelect = el('select', {
    cls: 'select',
    attrs: { 'aria-label': '标签体系' },
    on: { change: (e) => controller.setTagMode(e.target.value) },
  });
  Object.keys(TAG_PRESETS).forEach(function (id) {
    ui.refs.tagSelect.appendChild(el('option', { text: TAG_PRESETS[id].name, props: { value: id } }));
  });
  ui.refs.tagSelect.appendChild(el('option', { text: '自定义', props: { value: 'custom' } }));
  pane.appendChild(section('标签体系', ui.refs.tagSelect, ui.refs.tagSlot));

  ui.refs.ioSlot = el('div', { cls: 'stack' });
  const ioButtons = el('div', { cls: 'wrap' }, [
    textButton('导出 JSON', () => controller.showIo('export')),
    textButton('导入 JSON', () => controller.showIo('import')),
  ]);
  pane.appendChild(section('备份与恢复', null, el('div', { cls: 'stack' }, [ioButtons, ui.refs.ioSlot])));

  refreshLibraryList();
  refreshEditor();
  refreshTagSystem();
}

function refreshLibraryList() {
  const list = ui.refs.libraryList;
  list.textContent = '';
  const q = state.query.trim().toLowerCase();
  const visible = state.settings.library.filter(function (track) {
    if (!q) return true;
    if (track.name.toLowerCase().indexOf(q) >= 0) return true;
    return trackKeywords(track).some((kw) => kw.toLowerCase().indexOf(q) >= 0);
  });

  ui.refs.libraryCount.textContent = visible.length + ' / ' + state.settings.library.length;

  visible.forEach(function (track) {
    const name = el('span', { cls: 'item__name' }, [el('b', { text: track.name })]);
    if (track.fallback) name.appendChild(el('span', { cls: 'star', text: '★', attrs: { title: '兜底曲目' } }));
    if (track.gain !== 1) name.appendChild(el('span', { cls: 'item__gain', text: '×' + track.gain.toFixed(2) }));
    if (!isPlayable(track)) {
      name.appendChild(
        el('span', { cls: 'dead', text: '格式不支持', attrs: { title: '浏览器无法解码这种加密格式，已排除在自动匹配之外' } }),
      );
    } else if (failedPlayback[track.id]) {
      name.appendChild(el('span', { cls: 'dead', text: '播放失败', attrs: { title: '本次会话内已跳过，重新编辑链接可恢复' } }));
    }

    const row = el('div', {
      cls: 'item' + (state.current && state.current.id === track.id ? ' item--on' : ''),
    }, [
      el('span', { cls: 'item__main' }, [
        name,
        el('span', {
          cls: 'item__sub',
          text: (trackKeywords(track).join(' · ') || '无标签') + ' · ' + segmentLabel(track),
        }),
      ]),
      iconButton('play', '试听', () => controller.playTrack(track), 12),
      iconButton('pencil', '编辑', () => controller.toggleEditor(track), 12),
      iconButton('trash', '删除', () => controller.deleteTrack(track.id), 12),
    ]);
    row.lastChild.classList.add('btn--danger');
    list.appendChild(row);
  });

  if (!visible.length) {
    list.appendChild(
      el('p', {
        cls: 'empty',
        text: state.settings.library.length ? '没有匹配的曲目' : '曲库为空，点右上角「新增」开始',
      }),
    );
  }
}

function refreshEditor() {
  const slot = ui.refs.editorSlot;
  slot.textContent = '';
  ui.refs.addButton.classList.toggle('btn--on', !!state.editing);
  const draft = state.editing;
  if (!draft) return;

  const card = el('div', { cls: 'card card--edit' });
  card.appendChild(
    el('div', { cls: 'sec__hd' }, [
      el('div', { cls: 'sec__title', text: draft.isNew ? '新增曲目' : '编辑《' + draft.track.name + '》' }),
    ]),
  );

  const field = function (value, placeholder, onInput, flex) {
    return el('input', {
      cls: 'field' + (flex ? ' field--flex' : ''),
      attrs: { type: 'text', placeholder: placeholder, autocomplete: 'off' },
      props: { value: value },
      on: { input: (e) => onInput(e.target.value) },
    });
  };

  card.appendChild(
    el('div', { cls: 'wrap' }, [
      field(draft.track.name, '曲目名称', (v) => (draft.track.name = v), true),
      field(draft.track.url, '音频直链（mp3 / m4a / ogg）', (v) => (draft.track.url = v), true),
    ]),
  );
  card.appendChild(
    el('div', { cls: 'wrap' }, [
      field(draft.startText, '起点 如 12 或 1:20', (v) => (draft.startText = v), true),
      field(draft.endText, '终点 留空为整曲', (v) => (draft.endText = v), true),
    ]),
  );

  const gainValue = el('span', { cls: 'item__gain', text: '×' + draft.track.gain.toFixed(2) });
  const fallbackButton = textButton(
    '★ 兜底曲目',
    function () {
      draft.track.fallback = !draft.track.fallback;
      refreshEditor();
    },
    draft.track.fallback ? 'btn--on' : '',
  );
  fallbackButton.setAttribute('title', '无命中时播放这首');
  card.appendChild(
    el('div', { cls: 'wrap' }, [
      el('span', { cls: 'rule__label', text: '单曲增益' }),
      rangeInput({
        label: '单曲增益',
        min: 0.2,
        max: 1.6,
        step: 0.05,
        value: draft.track.gain,
        width: 132,
        onInput: function (v) {
          draft.track.gain = v;
          gainValue.textContent = '×' + v.toFixed(2);
        },
      }),
      gainValue,
      fallbackButton,
    ]),
  );

  const keywords = activeKeywords();
  KW_TYPES.forEach(function (type) {
    const chips = el('div', { cls: 'kwrow__chips capped scroll' });
    (keywords[type] || []).forEach(function (kw) {
      const on = draft.track[type].indexOf(kw) >= 0;
      chips.appendChild(
        chip(kw, type, on, {
          onClick: function () {
            const arr = draft.track[type];
            const at = arr.indexOf(kw);
            if (at >= 0) arr.splice(at, 1);
            else arr.push(kw);
            refreshEditor();
          },
        }),
      );
    });
    if (!(keywords[type] || []).length) {
      chips.appendChild(el('span', { text: '当前标签体系没有可选标签', style: { 'font-size': '11px', opacity: '.5' } }));
    }
    card.appendChild(
      el('div', { cls: 'stack' }, [
        el('span', { cls: 'rule__label', text: KW_GLYPH[type] + ' ' + KW_LABEL[type], style: { width: 'auto' } }),
        chips,
      ]),
    );
  });

  card.appendChild(
    el('div', { cls: 'wrap', style: { 'justify-content': 'flex-end' } }, [
      textButton('取消', () => controller.toggleEditor(null)),
      textButton('保存', () => controller.saveDraft(), 'btn--on'),
    ]),
  );
  slot.appendChild(card);
}

function refreshTagSystem() {
  const slot = ui.refs.tagSlot;
  slot.textContent = '';
  ui.refs.tagSelect.value = state.settings.tagMode;

  if (state.settings.tagMode !== 'custom') {
    const keywords = activeKeywords();
    const box = el('div', { cls: 'stack capped scroll' });
    box.style.setProperty('max-height', '140px');
    KW_TYPES.forEach(function (type) {
      const chips = el('div', { cls: 'kwrow__chips' });
      (keywords[type] || []).forEach((kw) => chips.appendChild(chip(kw, type, false, {})));
      box.appendChild(chips);
    });
    slot.appendChild(box);
    return;
  }

  KW_TYPES.forEach(function (type) {
    const input = el('input', {
      cls: 'field field--flex',
      attrs: { type: 'text', placeholder: '添加' + KW_LABEL[type] + '标签，逗号分隔', autocomplete: 'off' },
    });
    const commit = function () {
      if (controller.addCustomKeywords(type, input.value)) input.value = '';
    };
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        commit();
      }
    });
    const chips = el('div', { cls: 'kwrow__chips capped scroll' });
    state.settings.customKeywords[type].forEach(function (kw) {
      chips.appendChild(chip(kw, type, false, { onRemove: () => controller.removeCustomKeyword(type, kw) }));
    });
    if (!state.settings.customKeywords[type].length) {
      chips.appendChild(el('span', { text: '暂无自定义' + KW_LABEL[type] + '标签', style: { 'font-size': '11px', opacity: '.45' } }));
    }
    slot.appendChild(
      el('div', { cls: 'stack' }, [
        el('div', { cls: 'wrap' }, [input, textButton('添加', commit)]),
        chips,
      ]),
    );
  });
}

function refreshIo(mode, text) {
  const slot = ui.refs.ioSlot;
  slot.textContent = '';
  if (!mode) return;

  const area = el('textarea', {
    cls: 'textarea scroll',
    attrs: { spellcheck: 'false', placeholder: mode === 'import' ? '粘贴导出的 JSON' : '' },
    props: { value: text || '' },
  });
  slot.appendChild(area);

  if (mode === 'import') {
    slot.appendChild(textButton('确认导入', () => controller.importJson(area.value), 'btn--on'));
    return;
  }

  slot.appendChild(
    el('div', { cls: 'wrap' }, [
      textButton('全选', function () {
        area.focus();
        area.select();
      }),
      textButton('复制到剪贴板', function () {
        const done = function () {
          notify('success', '已复制到剪贴板');
        };
        const fail = function () {
          area.focus();
          area.select();
          notify('warning', '浏览器拒绝了剪贴板访问，已全选，请手动复制');
        };
        try {
          const clip = HOST_WIN.navigator && HOST_WIN.navigator.clipboard;
          if (clip && clip.writeText) clip.writeText(area.value).then(done, fail);
          else fail();
        } catch (e) {
          fail();
        }
      }),
    ]),
  );
}

/* ── 控制器与启动 ──────────────────────────────────────────── */

let lastSwitchAt = 0;
let engine = null;
let visualRaf = 0;
let booted = false;
const cleanups = [];

function applyEnginePatch(next) {
  if ('trackId' in next) state.current = next.trackId ? findTrack(next.trackId) : null;
  if ('playing' in next) state.playing = next.playing;
  if ('loading' in next) state.loading = next.loading;
  if ('time' in next) state.time = next.time;
  if ('duration' in next) state.duration = next.duration;
  if ('gated' in next) state.gated = next.gated;
  if ('error' in next) state.error = next.error;
  if ('analyserLive' in next) state.analyserLive = next.analyserLive;

  let retryAuto = false;
  if (next.failedTrackId) {
    failedPlayback[next.failedTrackId] = true;
    retryAuto = !state.listenMode;
  }

  if (ui.built) {
    syncFab();
    if (state.panelOpen) {
      syncNowPlaying();
      if ('playing' in next || 'trackId' in next || next.failedTrackId) {
        refreshLibraryList();
        refreshListen();
      }
    }
    if ('playing' in next) driveVisualizer();
  }

  /* 放不出来就顺位换下一首；延后一拍执行, 避免在 error 回调里递归进 play */
  if (retryAuto) setTimeout(() => controller.detect({ force: true }), 0);
}

function driveVisualizer() {
  cancelRaf(visualRaf);
  visualRaf = 0;
  if (!state.playing || !state.settings.visualizer || !state.panelOpen) {
    state.levels = new Array(BANDS).fill(0);
    if (ui.built) syncRing();
    return;
  }
  let flip = false;
  const frame = function () {
    flip = !flip;
    if (flip) {
      state.levels = engine.levels();
      syncRing();
    }
    visualRaf = raf(frame);
  };
  visualRaf = raf(frame);
}

const controller = {
  togglePanel: function () {
    if (state.panelOpen) controller.closePanel();
    else controller.openPanel();
  },

  openPanel: function () {
    state.panelOpen = true;
    ui.refs.panel.style.setProperty('display', 'flex');
    ui.refs.panel.classList.add('panel--enter');
    positionPanel();
    syncTheme();
    syncNowPlaying();
    syncTabs();
    refreshAuto();
    refreshListen();
    refreshLibraryList();
    syncRing();
    driveVisualizer();
    scheduleIdle();
    syncFab();
  },

  closePanel: function () {
    state.panelOpen = false;
    ui.refs.panel.classList.remove('panel--enter');
    ui.refs.panel.style.setProperty('display', 'none');
    driveVisualizer();
    scheduleIdle();
    syncFab();
  },

  setTab: function (id) {
    state.tab = id;
    if (id === 'listen') controller.enterListen();
    if (id === 'auto') controller.exitListen();
    syncTabs();
    showPane();
    if (id === 'listen') refreshListen();
    if (id === 'auto') refreshAuto();
  },

  setTheme: function (id) {
    patchSettings({ theme: id });
    syncTheme();
  },

  setVolume: function (value) {
    patchSettings({ volume: clamp(value, 0, 1), muted: false });
    engine.setMaster(state.settings.volume, false);
    syncNowPlaying();
    syncFab();
  },

  toggleMute: function () {
    patchSettings({ muted: !state.settings.muted });
    engine.setMaster(state.settings.volume, state.settings.muted);
    syncFab();
    if (state.panelOpen) syncNowPlaying();
  },

  cycleLoopMode: function () {
    const order = { single: 'list', list: 'shuffle', shuffle: 'single' };
    patchSettings({ loopMode: order[state.settings.loopMode] || 'list' });
    syncNowPlaying();
    refreshListen();
  },

  playTrack: function (track) {
    state.listenMode = true;
    lastSwitchAt = Date.now();
    delete failedPlayback[track.id];
    engine.play(track, { restart: true });
    if (state.panelOpen) {
      syncNowPlaying();
      refreshAuto();
    }
  },

  step: function (dir) {
    const list = state.settings.library;
    if (!list.length) return;
    let from = -1;
    for (let i = 0; i < list.length; i++) if (state.current && list[i].id === state.current.id) from = i;
    let next;
    if (state.settings.loopMode === 'shuffle' && list.length > 1) {
      next = from;
      while (next === from) next = Math.floor(Math.random() * list.length);
    } else {
      next = (Math.max(0, from) + dir + list.length) % list.length;
    }
    controller.playTrack(list[next]);
  },

  enterListen: function () {
    state.listenMode = true;
    if (ui.built) syncNowPlaying();
  },

  exitListen: function () {
    if (!state.listenMode) return;
    state.listenMode = false;
    controller.rematch();
  },

  rematch: function () {
    controller.detect({ force: true });
  },

  /** 读取楼层标签 → 打分 → 必要时换曲。听歌模式下只更新标签展示。 */
  detect: function (options) {
    const opts = options || {};
    const parsed = readTagsFromChat();
    state.tags = parsed.tags;
    state.parse = { source: parsed.source, offset: parsed.offset };

    if (!state.listenMode) {
      const decision = decideTrack(state.tags, { force: opts.force });
      state.decision = decision;
      if (!decision.track) {
        engine.stop();
      } else if (!(decision.keptCurrent && state.current && state.current.id === decision.track.id)) {
        lastSwitchAt = Date.now();
        engine.play(decision.track, { restart: true });
      }
    }

    if (ui.built && state.panelOpen) {
      refreshAuto();
      syncNowPlaying();
    }
  },

  toggleEditor: function (track) {
    if (state.editing && (!track || state.editing.track.id === track.id)) {
      state.editing = null;
    } else if (track) {
      state.editing = {
        track: JSON.parse(JSON.stringify(track)),
        startText: track.startAt ? fmtTime(track.startAt) : '',
        endText: track.endAt ? fmtTime(track.endAt) : '',
        isNew: false,
      };
    } else {
      state.editing = {
        track: normalizeTrack({ id: uid(), name: '', url: '' }, 0),
        startText: '',
        endText: '',
        isNew: true,
      };
    }
    refreshEditor();
  },

  saveDraft: function () {
    const draft = state.editing;
    if (!draft) return;
    const name = draft.track.name.trim();
    const url = draft.track.url.trim();
    if (!name) return notify('warning', '请填写曲目名称');
    if (!/^https?:\/\//i.test(url)) return notify('warning', '请填写以 http(s) 开头的音频直链');
    if (UNPLAYABLE_RE.test(url)) return notify('warning', '浏览器无法解码这种加密格式，请换 mp3 / m4a / ogg 直链');
    const startAt = parseTimecode(draft.startText);
    const endAt = parseTimecode(draft.endText);
    if (endAt > 0 && endAt <= startAt) return notify('warning', '终点需要大于起点');

    const track = Object.assign({}, draft.track, { name: name, url: url, startAt: startAt, endAt: endAt });
    const library = state.settings.library.slice();
    let found = -1;
    for (let i = 0; i < library.length; i++) if (library[i].id === track.id) found = i;
    if (found >= 0) library[found] = track;
    else library.push(track);
    if (track.fallback) library.forEach((t) => (t.fallback = t.id === track.id));
    delete failedPlayback[track.id];

    patchSettings({ library: library });
    state.editing = null;
    refreshEditor();
    refreshLibraryList();
    refreshListen();
    refreshEditorDependents();
    notify('success', '已保存《' + name + '》');
  },

  deleteTrack: function (id) {
    const track = findTrack(id);
    if (!track) return;
    patchSettings({ library: state.settings.library.filter((t) => t.id !== id) });
    delete failedPlayback[id];
    if (state.current && state.current.id === id) engine.stop();
    if (state.editing && state.editing.track.id === id) {
      state.editing = null;
      refreshEditor();
    }
    refreshLibraryList();
    refreshListen();
    refreshEditorDependents();
    notify('info', '已删除《' + track.name + '》');
  },

  setTagMode: function (mode) {
    patchSettings({ tagMode: mode });
    refreshTagSystem();
    refreshEditor();
  },

  addCustomKeywords: function (type, input) {
    const words = String(input || '')
      .split(/[,，\n;；]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!words.length) {
      notify('warning', '请输入要添加的标签');
      return false;
    }
    const custom = JSON.parse(JSON.stringify(state.settings.customKeywords));
    words.forEach(function (word) {
      if (custom[type].indexOf(word) < 0) custom[type].push(word);
    });
    patchSettings({ customKeywords: custom });
    refreshTagSystem();
    refreshEditor();
    notify('success', '已添加 ' + words.length + ' 个标签');
    return true;
  },

  removeCustomKeyword: function (type, kw) {
    const custom = JSON.parse(JSON.stringify(state.settings.customKeywords));
    custom[type] = custom[type].filter((k) => k !== kw);
    patchSettings({ customKeywords: custom });
    refreshTagSystem();
    refreshEditor();
  },

  showIo: function (mode) {
    if (ui.refs.ioMode === mode) {
      ui.refs.ioMode = null;
      refreshIo(null);
      return;
    }
    ui.refs.ioMode = mode;
    if (mode === 'export') {
      const payload = {
        version: 2,
        exportedAt: new Date().toISOString(),
        tagMode: state.settings.tagMode,
        customKeywords: state.settings.customKeywords,
        weights: state.settings.weights,
        library: state.settings.library,
      };
      refreshIo('export', JSON.stringify(payload, null, 2));
    } else {
      refreshIo('import', '');
    }
  },

  importJson: function (text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      notify('error', '导入失败：不是合法的 JSON');
      return;
    }
    if (!parsed || !Array.isArray(parsed.library)) {
      notify('error', '导入失败：缺少 library 数组');
      return;
    }
    const merged = migrateSettings(
      Object.assign({}, state.settings, {
        library: parsed.library,
        customKeywords: parsed.customKeywords || state.settings.customKeywords,
        weights: parsed.weights || state.settings.weights,
        tagMode: parsed.tagMode || state.settings.tagMode,
      }),
    );
    state.settings = merged;
    Object.keys(failedPlayback).forEach((id) => delete failedPlayback[id]);
    persist();
    engine.setMaster(merged.volume, merged.muted);
    engine.setCrossfade(merged.crossfade);
    ui.refs.ioMode = null;
    refreshIo(null);
    refreshLibraryList();
    refreshListen();
    refreshTagSystem();
    refreshEditor();
    controller.detect({ force: true });
    notify('success', '已导入 ' + merged.library.length + ' 首曲目');
  },
};

/** 曲库变化后，命中说明与候选列表都可能过期。 */
function refreshEditorDependents() {
  if (!state.listenMode) controller.detect({ force: true });
  else if (state.panelOpen) refreshAuto();
}

/** 脚本被重新加载时, 上一次挂在酒馆页面上的 UI 和音频不会自己消失。 */
function sweepPreviousInstance() {
  try {
    if (typeof HOST_WIN.__bgmPlayerDestroy === 'function') HOST_WIN.__bgmPlayerDestroy();
  } catch (e) {
    warn('清理上一次加载的播放器失败', e);
  }
  const stale = HOST_DOC.querySelectorAll('[' + HOST_ATTR + '],[' + AUDIO_ATTR + ']');
  Array.prototype.forEach.call(stale, function (node) {
    if (node.tagName === 'AUDIO') {
      try {
        node.pause();
        node.removeAttribute('src');
        node.load();
      } catch (e) {
        /* 忽略 */
      }
    }
    if (node.parentNode) node.parentNode.removeChild(node);
  });
}

function mount() {
  const host = el('div', { attrs: { [HOST_ATTR]: SCRIPT_ID } });
  const root = host.attachShadow({ mode: 'open' });
  root.appendChild(el('style', { text: BGM_CSS }));
  ui.host = host;
  ui.root = root;

  root.appendChild(buildFab());
  root.appendChild(buildPanel());
  HOST_DOC.body.appendChild(host);
  ui.built = true;

  buildPanes();
  clampFab();
  placeFab();
  syncTheme();
  syncFab();
  syncRing();
}

function bindTavernEvents() {
  const detect = debounce(function () {
    controller.detect({});
  }, 180);

  const names = ['MESSAGE_RECEIVED', 'MESSAGE_UPDATED', 'MESSAGE_SWIPED', 'CHARACTER_MESSAGE_RENDERED'];
  names.forEach(function (name) {
    const type = typeof tavern_events === 'object' && tavern_events ? tavern_events[name] : name;
    if (!type) return;
    try {
      const handle = eventOn(type, detect);
      cleanups.push(function () {
        try {
          if (handle && typeof handle.stop === 'function') handle.stop();
          else if (typeof eventRemoveListener === 'function') eventRemoveListener(type, detect);
        } catch (e) {
          /* 忽略 */
        }
      });
    } catch (e) {
      warn('无法监听事件 ' + name, e);
    }
  });

  /* 切换聊天不再整页刷新，只重新解析并重新匹配。 */
  try {
    const chatType = typeof tavern_events === 'object' && tavern_events ? tavern_events.CHAT_CHANGED : 'CHAT_CHANGED';
    const onChatChanged = function () {
      state.listenMode = false;
      lastSwitchAt = 0;
      controller.detect({ force: true });
    };
    const handle = eventOn(chatType, onChatChanged);
    cleanups.push(function () {
      try {
        if (handle && typeof handle.stop === 'function') handle.stop();
        else if (typeof eventRemoveListener === 'function') eventRemoveListener(chatType, onChatChanged);
      } catch (e) {
        /* 忽略 */
      }
    });
  } catch (e) {
    warn('无法监听 CHAT_CHANGED', e);
  }
}

function bindHostEvents() {
  const onResize = debounce(function () {
    clampFab();
    if (state.panelOpen) positionPanel();
  }, 120);
  HOST_WIN.addEventListener('resize', onResize);
  cleanups.push(() => HOST_WIN.removeEventListener('resize', onResize));
  if (HOST_WIN.visualViewport) {
    HOST_WIN.visualViewport.addEventListener('resize', onResize);
    cleanups.push(() => HOST_WIN.visualViewport.removeEventListener('resize', onResize));
  }

  /* 自动播放策略要求先有用户手势, 手势只会落在酒馆页面上 */
  const onGesture = function () {
    engine.noteGesture();
  };
  HOST_DOC.addEventListener('pointerdown', onGesture, true);
  HOST_DOC.addEventListener('keydown', onGesture, true);
  cleanups.push(function () {
    HOST_DOC.removeEventListener('pointerdown', onGesture, true);
    HOST_DOC.removeEventListener('keydown', onGesture, true);
  });
}

function destroy() {
  cleanups.splice(0).forEach(function (fn) {
    try {
      fn();
    } catch (e) {
      /* 忽略 */
    }
  });
  clearTimeout(idleTimer);
  clearTimeout(ui.refs.noticeTimer);
  cancelRaf(visualRaf);
  visualRaf = 0;
  if (engine) engine.destroy();
  if (ui.host && ui.host.parentNode) ui.host.parentNode.removeChild(ui.host);
  ui.built = false;
  if (HOST_WIN.__bgmPlayerDestroy === destroy) {
    try {
      delete HOST_WIN.__bgmPlayerDestroy;
    } catch (e) {
      HOST_WIN.__bgmPlayerDestroy = null;
    }
  }
  console.info('[BGM] 已卸载并停止播放');
}

function boot() {
  if (booted) return;
  booted = true;

  sweepPreviousInstance();
  state.settings = migrateSettings(readStoredSettings());
  engine = createAudioEngine(applyEnginePatch, function () {
    if (!state.listenMode || state.settings.loopMode === 'single') {
      engine.restartSegment();
      return;
    }
    controller.step(1);
  });
  engine.setMaster(state.settings.volume, state.settings.muted);
  engine.setCrossfade(state.settings.crossfade);

  mount();
  persist();
  controller.detect({ force: true });
  bindTavernEvents();
  bindHostEvents();
  scheduleIdle();

  const onPageHide = function () {
    destroy();
  };
  window.addEventListener('pagehide', onPageHide);
  cleanups.push(() => window.removeEventListener('pagehide', onPageHide));

  HOST_WIN.__bgmPlayerDestroy = destroy;
  console.info(
    '[BGM 播放器] v' + BGM_VERSION + ' 已挂载到酒馆页面，曲库 ' + state.settings.library.length + ' 首',
  );
}

/* 酒馆助手文档: 脚本 iframe 的 DOMContentLoaded 早于酒馆页面就绪, 用 $(fn) 才对 */
if (typeof $ === 'function') $(function () { boot(); });
else if (HOST_DOC.readyState === 'loading') HOST_DOC.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();

})();
