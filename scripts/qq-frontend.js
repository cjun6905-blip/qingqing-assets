/**
 * 卿卿 · 全屏前端（酒馆助手脚本）
 *
 * 在酒馆页面上铺一层全屏界面接管显示与输入，提示词拼装、世界书、EJS、MVU、存档仍交给酒馆原生流程：
 * - 发送 / 重写 / 续写 / 停止都走酒馆自己的按钮与命令，界面完全由酒馆事件驱动（流式逐字显示）
 * - 开场介绍、自选开场、总览（修炼 / 风月录 / 疆域图）、选项、锻造、战斗等界面在运行时读取本卡的正则，改正则即生效
 * - 正文与用户发言会再经过酒馆自己的正则引擎（预设 / 全局正则中的「仅格式显示」），与原生界面一致
 * - 变量面板读写最新楼层的 MVU 数据；世界书面板可浏览、搜索、启停、编辑、新建、删除条目
 * - 手机与电脑自适应；顶栏「器」菜单可随时回到酒馆原生界面
 * - 1.2：飘逸武侠皮肤（宣纸、远山、流云、毛笔标题、朱印按钮），内嵌界面共用配色与字体
 */
(() => {
  'use strict';

  const CSS_TOKENS = `:host{
  /* 宣纸 */
  --qq-silk-0:#fbf8f0; --qq-silk-1:#f2ede1; --qq-silk-2:#e9e3d3; --qq-silk-3:#dcd4c1; --qq-silk-4:#c9bfa8;
  /* 墨 */
  --qq-ink-1:#1f2423; --qq-ink-2:#4a504c; --qq-ink-3:#838880; --qq-ink-4:#b0b1a7;
  /* 石青 · 朱砂 · 泥金 */
  --qq-dai:#2f5f63; --qq-dai-lt:#86aaa6; --qq-dai-wash:rgba(var(--qq-c-dai),.08);
  --qq-zhu:#a9342a; --qq-zhu-dk:#80261f; --qq-zhu-wash:rgba(var(--qq-c-zhu),.08);
  --qq-jin:#9a7c46; --qq-jin-dk:#73592c; --qq-jin-lt:#c9b07e;
  --qq-dian:#41678a; --qq-ou:#7f6a8f; --qq-zhuqing:#4f8467; --qq-tao:#bd7681;
  --qq-line:rgba(var(--qq-c-ink),.12); --qq-line-2:rgba(var(--qq-c-ink),.22); --qq-line-3:rgba(var(--qq-c-ink),.4);
  --qq-on:#fbf6ea;
  --qq-c-silk0:251,248,240; --qq-c-silk1:242,237,225; --qq-c-silk2:233,227,211;
  --qq-c-ink:38,46,44; --qq-c-ink2:31,36,35; --qq-c-dai:47,95,99; --qq-c-zhu:169,52,42; --qq-c-jin:154,124,70;
  --qq-c-mist:126,150,148; --qq-c-gild:154,124,70; --qq-c-hi:255,255,255; --qq-c-shade:34,40,38;
  --qq-c-dian:65,103,138; --qq-c-ou:127,106,143;
  --qq-hill-1:rgba(64,92,94,.08); --qq-hill-2:rgba(46,66,68,.11); --qq-hill-3:rgba(30,40,40,.14); --qq-bird:rgba(31,36,35,.5);
  --qq-moon:rgba(198,92,70,.12); --qq-mist:rgba(251,248,240,.85);
  --qq-brush:"Ma Shan Zheng","LXGW WenKai Screen","LXGW WenKai","STXingkai","Kaiti SC","STKaiti","KaiTi",serif;
  --qq-kai:"LXGW WenKai Screen","LXGW WenKai","LXGW WenKai Lite","Kaiti SC","STKaiti","KaiTi","BiauKai","楷体",serif;
  --qq-song:"Noto Serif SC","Source Han Serif SC","Songti SC","STSong","SimSun","宋体",serif;
  --qq-numf:"Iowan Old Style","Palatino Linotype","Book Antiqua",Palatino,Georgia,serif;
  --qq-shadow:0 1px 0 rgba(var(--qq-c-hi),.65) inset,0 14px 30px -24px rgba(var(--qq-c-shade),.6);
  --qq-ease:cubic-bezier(.2,.8,.2,1);
}
:host(.qq-night){
  /* 月下江湖 */
  --qq-silk-0:#1b2127; --qq-silk-1:#13181d; --qq-silk-2:#20272e; --qq-silk-3:#2b343c; --qq-silk-4:#37424b;
  --qq-ink-1:#e7e3d6; --qq-ink-2:#bfbbaf; --qq-ink-3:#8f8e85; --qq-ink-4:#64665f;
  --qq-dai:#8ec4bc; --qq-dai-lt:#5f948d; --qq-dai-wash:rgba(142,196,188,.1);
  --qq-zhu:#d9695b; --qq-zhu-dk:#ee9282; --qq-zhu-wash:rgba(217,105,91,.13);
  --qq-jin:#d0b27a; --qq-jin-dk:#e5ca95; --qq-jin-lt:#9b8457;
  --qq-dian:#8aaad0; --qq-ou:#b39cc2; --qq-zhuqing:#8cc09c; --qq-tao:#dc9ea7;
  --qq-line:rgba(205,200,180,.1); --qq-line-2:rgba(205,200,180,.19); --qq-line-3:rgba(205,200,180,.34);
  --qq-shadow:0 1px 0 rgba(255,255,255,.03) inset,0 16px 34px -22px rgba(0,0,0,.85);
  --qq-on:#13181d;
  --qq-c-silk0:27,33,39; --qq-c-silk1:19,24,29; --qq-c-silk2:32,39,46;
  --qq-c-ink:205,200,180; --qq-c-ink2:231,227,214; --qq-c-dai:142,196,188; --qq-c-zhu:217,105,91; --qq-c-jin:208,178,122;
  --qq-c-mist:90,128,140; --qq-c-gild:120,112,160; --qq-c-hi:84,98,112; --qq-c-shade:0,0,0;
  --qq-c-dian:138,170,208; --qq-c-ou:179,156,194;
  --qq-hill-1:rgba(120,160,175,.09); --qq-hill-2:rgba(6,10,14,.5); --qq-hill-3:rgba(0,0,0,.42); --qq-bird:rgba(0,0,0,0);
  --qq-moon:rgba(236,228,200,.2); --qq-mist:rgba(19,24,29,.85);
}
`;
  const CSS_APP = ":host{all:initial;position:fixed;inset:0;z-index:9000;display:block;color-scheme:light;\n  height:var(--qq-vvh,100dvh);contain:layout style;-webkit-text-size-adjust:none;text-size-adjust:none}\n:host(.qq-off){display:none}\n*,*::before,*::after{box-sizing:border-box}\nbutton,input,textarea,select{font:inherit;color:inherit;letter-spacing:inherit}\nbutton{cursor:pointer;background:none;border:0;padding:0;margin:0}\ninput,textarea,select{margin:0}\n:focus-visible{outline:2px solid var(--qq-dai);outline-offset:2px;border-radius:4px}\n.num{font-family:var(--qq-numf);font-variant-numeric:tabular-nums}\n.muted{color:var(--qq-ink-3)}\n[hidden]{display:none!important}\n\n/* ---------- 外框 ---------- */\n.app{position:absolute;inset:0;display:grid;grid-template-rows:auto 1fr auto;overflow:hidden;\n  color:var(--qq-ink-1);font-family:var(--qq-song);font-size:var(--fs,17px);line-height:1.6;-webkit-font-smoothing:antialiased;\n  background:\n    radial-gradient(1200px 600px at 12% -10%,rgba(var(--qq-c-dai,62,102,98),.10),transparent 60%),\n    radial-gradient(900px 500px at 100% 0,rgba(var(--qq-c-jin,154,121,66),.10),transparent 55%),var(--qq-silk-1);\n  opacity:0;transition:opacity .5s var(--qq-ease)}\n.app.ready{opacity:1}\n.theming .app,.theming .app *{transition:background-color .6s ease,color .6s ease,border-color .6s ease!important}\n\n.top{display:flex;align-items:center;gap:14px;padding:10px 20px;padding-top:max(10px,env(safe-area-inset-top));border-bottom:1px solid var(--qq-line-2);background:linear-gradient(var(--qq-silk-0),var(--qq-silk-1));position:relative;z-index:6}\n.brand{display:flex;align-items:center;gap:10px;min-width:0}\n.seal{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:6px;background:var(--qq-zhu);color:#fbf4e6;font-family:var(--qq-kai);font-weight:700;font-size:20px;transform:rotate(-4deg);box-shadow:0 2px 0 var(--qq-zhu-dk),0 6px 14px -8px var(--qq-zhu);flex:none}\n.brand b{font-family:var(--qq-kai);font-size:18px;letter-spacing:.12em;white-space:nowrap}\n.brand small{color:var(--qq-ink-3);font-size:13px;letter-spacing:.08em;white-space:nowrap}\n.mode{white-space:nowrap;font-size:12px;padding:1px 9px;border-radius:999px;border:1px solid var(--qq-line-2);color:var(--qq-ink-3);letter-spacing:.14em;transition:color .3s,border-color .3s}\n.mode.busy{color:var(--qq-zhu);border-color:var(--qq-zhu)}\n.chips{display:flex;gap:8px;flex:1;min-width:0;overflow:hidden}\n.chip{display:inline-flex;align-items:center;gap:6px;padding:3px 12px;border:1px solid var(--qq-line-2);border-radius:999px;background:rgba(var(--qq-c-silk0,252,250,244),.6);font-size:13px;white-space:nowrap;color:var(--qq-ink-2);min-width:0}\n.chip>span{overflow:hidden;text-overflow:ellipsis}\n.chip i{font-style:normal;font-family:var(--qq-kai);color:var(--qq-zhu);font-weight:700}\n.gauge{display:inline-block;width:54px;height:6px;border-radius:3px;background:var(--qq-silk-3);overflow:hidden;flex:none}\n.gauge u{display:block;height:100%;width:0;background:var(--qq-dai);transition:width .6s var(--qq-ease),background .4s;text-decoration:none}\n.tools{display:flex;gap:4px;margin-left:auto;align-items:center;position:relative}\n.ib{height:36px;min-width:40px;padding:0 10px;border-radius:8px;font-family:var(--qq-kai);font-size:15px;color:var(--qq-ink-2);border:1px solid transparent;transition:background .2s,border-color .2s,color .2s;white-space:nowrap}\n.ib:hover,.ib[aria-expanded=true]{background:var(--qq-dai-wash);border-color:var(--qq-line-2);color:var(--qq-dai)}\n.ib:active{transform:translateY(1px)}\n.ib.exit{color:var(--qq-zhu);border-color:var(--qq-line-2);margin-left:4px}\n.ib.exit:hover{background:var(--qq-zhu-wash);border-color:var(--qq-zhu);color:var(--qq-zhu)}\n\n/* ---------- 下拉菜单 ---------- */\n.menu{position:absolute;top:calc(100% + 8px);right:0;min-width:220px;max-width:min(320px,90vw);max-height:min(70vh,520px);overflow:auto;padding:6px;border-radius:12px;border:1px solid var(--qq-line-2);background:var(--qq-silk-0);box-shadow:0 18px 40px -18px rgba(0,0,0,.45);z-index:40;\n  opacity:0;transform:translateY(-6px) scale(.98);transform-origin:top right;pointer-events:none;transition:opacity .18s,transform .22s var(--qq-ease)}\n.menu.on{opacity:1;transform:none;pointer-events:auto}\n.menu h6{margin:8px 10px 4px;font-size:11px;font-weight:400;letter-spacing:.2em;color:var(--qq-ink-3)}\n.menu button{display:flex;width:100%;align-items:center;gap:8px;padding:9px 12px;border-radius:8px;font-size:14px;text-align:left;color:var(--qq-ink-1)}\n.menu button:hover{background:var(--qq-dai-wash);color:var(--qq-dai)}\n.menu button small{margin-left:auto;color:var(--qq-ink-3);font-size:12px}\n.menu hr{border:0;border-top:1px solid var(--qq-line);margin:6px 4px}\n\n/* ---------- 主区 ---------- */\n.main{position:relative;display:grid;grid-template-columns:minmax(0,1fr) var(--dockw,minmax(400px,34vw));min-height:0;transition:grid-template-columns .45s var(--qq-ease)}\n.app.nodock .main{grid-template-columns:minmax(0,1fr) 0px}\n.story{display:grid;grid-template-rows:auto 1fr auto;min-height:0;position:relative}\n.mchips{display:none}\n.scroll{overflow-y:auto;overscroll-behavior:contain;padding:28px 24px 12px;scroll-behavior:auto;-webkit-overflow-scrolling:touch}\n.sheet{max-width:780px;margin:0 auto;display:flex;flex-direction:column;gap:6px;min-height:100%}\n.empty{margin:auto;text-align:center;color:var(--qq-ink-3);font-family:var(--qq-kai);letter-spacing:.2em;padding:60px 0}\n.more{align-self:center;margin:0 0 14px}\n\n.fr{display:block;width:100%;border:0;background:transparent;min-height:60px;color-scheme:normal;opacity:0;transition:opacity .45s var(--qq-ease)}\n.fr.in{opacity:1}\n.frwrap{position:relative;border-radius:12px}\n.frwrap.loading{min-height:120px}\n.frwrap.loading::before{content:\"展卷中…\";position:absolute;inset:0;display:grid;place-items:center;color:var(--qq-ink-3);font-family:var(--qq-kai);letter-spacing:.3em;animation:qqpulse 1.4s ease-in-out infinite;pointer-events:none;z-index:1}\n@keyframes qqpulse{50%{opacity:.35}}\n\n/* ---------- 回合 ---------- */\n.turn{position:relative;padding:6px 0 14px}\n.turn.enter,.userturn.enter,.prolog.enter{animation:qqin .6s var(--qq-ease) both}\n@keyframes qqin{from{opacity:0;transform:translateY(10px)}}\n.turn.hid,.userturn.hid{opacity:.5}\n.turn-h{display:flex;align-items:center;gap:12px;margin:10px 0 14px;color:var(--qq-ink-3);font-size:13px;letter-spacing:.1em}\n.turn-h .no{font-family:var(--qq-kai);font-size:17px;color:var(--qq-zhu);letter-spacing:.2em;white-space:nowrap}\n.turn-h .rule{flex:1;height:1px;background:linear-gradient(90deg,var(--qq-line-3),transparent);min-width:20px}\n.turn-h .rule::after{content:\"\";display:inline-block;width:6px;height:6px;margin-top:-3px;background:var(--qq-zhu);transform:rotate(45deg);opacity:.8;vertical-align:top}\n.turn-h time{white-space:nowrap}\n.acts{display:inline-flex;align-items:center;gap:2px;white-space:nowrap}\n.acts button,.uacts button{height:28px;min-width:28px;padding:0 8px;border-radius:7px;font-size:13px;color:var(--qq-ink-3);font-family:var(--qq-kai);transition:background .2s,color .2s}\n.acts button:hover,.uacts button:hover{background:var(--qq-dai-wash);color:var(--qq-dai)}\n.acts button:disabled{opacity:.35;cursor:default;background:none}\n.acts .sw-n{font-size:12px;color:var(--qq-ink-3);padding:0 2px}\n.acts .more-act{display:none}\n@media (hover:hover){.turn .acts .opt,.userturn .uacts{opacity:0;transition:opacity .2s}.turn:hover .acts .opt,.userturn:hover .uacts,.turn:focus-within .acts .opt,.userturn:focus-within .uacts{opacity:1}}\n.body{font-family:var(--qq-kai);line-height:2.05;color:var(--qq-ink-1);letter-spacing:.02em;word-break:break-word}\n.nar{margin:0 0 .35em;text-indent:2em;text-wrap:pretty}\n.nar .q{color:var(--qq-dai);font-weight:500}\n.nar.first::first-letter{color:var(--qq-zhu)}\n.nar.sys{text-indent:0;color:var(--qq-ink-3);font-size:.9em;text-align:center}\n.body h1,.body h2,.body h3,.body h4{font-family:var(--qq-kai);color:var(--qq-zhu);letter-spacing:.12em;margin:.8em 0 .4em;font-size:1.05em;text-indent:0}\n.body hr{border:0;border-top:1px dashed var(--qq-line-3);margin:1em 2em}\n.body blockquote{margin:.4em 0 .6em 2em;padding:.2em 1em;border-left:3px solid var(--qq-line-3);color:var(--qq-ink-2)}\n.body pre{white-space:pre-wrap;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.82em;line-height:1.6;background:var(--qq-silk-2);padding:10px 14px;border-radius:10px;border:1px solid var(--qq-line);overflow:auto;margin:.5em 0}\n.cg{display:inline-flex;align-items:center;gap:7px;margin:2px 0 10px 2em;padding:2px 12px 2px 3px;border-radius:999px;border:1px solid var(--qq-line-2);background:var(--qq-dai-wash);font-family:var(--qq-song);font-size:13px;color:var(--qq-ink-2)}\n.cg em{font-style:normal;color:var(--qq-zhu);font-weight:600}\n.cgimg{margin:8px auto 16px;max-width:min(var(--cgw,560px),100%);position:relative;border-radius:14px;overflow:hidden;box-shadow:0 16px 36px -22px rgba(0,0,0,.55);border:1px solid var(--qq-line-2);background:var(--qq-silk-2);cursor:zoom-in}\n.cgimg img{display:block;width:100%;height:auto;opacity:0;transform:scale(1.015);transition:opacity .7s ease,transform 1.2s var(--qq-ease)}\n.cgimg img.ok{opacity:1;transform:none}\n.cgimg figcaption{position:absolute;left:10px;bottom:8px;padding:2px 10px;border-radius:999px;font-size:12px;background:rgba(20,20,24,.55);color:#f4efe4;letter-spacing:.06em;backdrop-filter:blur(4px)}\n.av{display:inline-grid;place-items:center;border-radius:50%;background:var(--qq-silk-3) center top/cover no-repeat;border:1.5px solid var(--qq-line-3);color:var(--qq-ink-2);font-family:var(--qq-kai);font-size:11px;flex:none;width:22px;height:22px}\n.pwait{display:flex;align-items:center;gap:6px;color:var(--qq-ink-3);padding:6px 0 6px 2em}\n.pwait u{width:6px;height:6px;border-radius:50%;background:var(--qq-dai);text-decoration:none;animation:qqdot 1s ease-in-out infinite}\n.pwait u:nth-child(2){animation-delay:.15s}.pwait u:nth-child(3){animation-delay:.3s}\n.pwait span{margin-left:6px;font-size:13px;font-family:var(--qq-kai);letter-spacing:.2em}\n@keyframes qqdot{0%,80%,100%{transform:scale(.5);opacity:.4}40%{transform:scale(1);opacity:1}}\n.cur{display:inline-block;width:2px;height:1.1em;margin-left:2px;vertical-align:text-bottom;background:var(--qq-zhu);animation:qqblink 1s steps(1) infinite}\n@keyframes qqblink{50%{opacity:0}}\n.meta{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 4px 2em}\n.pill{display:inline-flex;align-items:center;gap:6px;padding:3px 12px;border-radius:999px;border:1px solid var(--qq-line-2);font-size:13px;color:var(--qq-ink-2);background:rgba(var(--qq-c-silk0,252,250,244),.5)}\nbutton.pill:hover{border-color:var(--qq-dai);color:var(--qq-dai)}\n.pill b{color:var(--qq-zhu)}\n.changes{margin:8px 0 0 2em;font-size:13px;color:var(--qq-ink-2)}\n.changes summary{cursor:pointer;color:var(--qq-ink-3);letter-spacing:.06em;list-style:none}\n.changes summary::-webkit-details-marker{display:none}\n.changes summary::before{content:\"▸ \";transition:transform .2s}\n.changes[open] summary::before{content:\"▾ \"}\n.changes ul{list-style:none;margin:8px 0 0;padding:10px 14px;border:1px solid var(--qq-line);border-radius:10px;background:rgba(var(--qq-c-silk0,252,250,244),.5);display:grid;gap:4px;animation:qqin .35s var(--qq-ease)}\n.changes li{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}\n.changes .k{color:var(--qq-ink-3);min-width:9em}\n.changes s{color:var(--qq-ink-4)}\n.changes .up{color:var(--qq-zhuqing)}\n.changes .dn{color:var(--qq-zhu)}\n.extra{margin:10px 0}\n.userturn{display:flex;justify-content:flex-end;align-items:flex-start;gap:10px;padding:2px 0 10px;position:relative}\n.userturn .seal{width:28px;height:28px;font-size:15px;margin-top:4px;order:3}\n.userturn .uacts{order:1;align-self:center;display:inline-flex;gap:2px}\n.bubble{order:2;max-width:82%;padding:10px 16px;border-radius:14px 4px 14px 14px;background:var(--qq-dai-wash);border:1px solid var(--qq-line-2);font-family:var(--qq-kai);line-height:1.8;white-space:pre-wrap;word-break:break-word}\n.editbox{display:grid;gap:8px;margin:6px 0 10px}\n.editbox textarea{width:100%;min-height:160px;resize:vertical;padding:12px 14px;border-radius:12px;border:1px solid var(--qq-dai);background:var(--qq-silk-0);font-family:var(--qq-kai);font-size:15px;line-height:1.75;box-shadow:0 0 0 3px var(--qq-dai-wash)}\n.editbox .row{justify-content:flex-end}\n\n/* 序章卡片 */\n.prolog{display:flex;align-items:center;gap:14px;margin:4px 0 18px;padding:14px 18px;border:1px solid var(--qq-line-2);border-radius:14px;background:rgba(var(--qq-c-silk0,252,250,244),.6);box-shadow:var(--qq-shadow)}\n.prolog .seal{width:30px;height:30px;font-size:16px}\n.prolog div{flex:1;min-width:0}\n.prolog b{font-family:var(--qq-kai);letter-spacing:.16em;font-weight:600}\n.prolog p{margin:2px 0 0;font-size:13px;color:var(--qq-ink-3)}\n\n.optwrap{margin:6px 0 4px;transition:opacity .35s var(--qq-ease),transform .35s var(--qq-ease)}\n.optwrap.out{opacity:0;transform:translateY(6px)}\n.optwrap iframe{margin:0 auto}\n\n/* ---------- 输入区 ---------- */\n.composer{padding:10px 24px 14px;border-top:1px solid var(--qq-line-2);background:linear-gradient(var(--qq-silk-1),var(--qq-silk-0))}\n.cwrap{max-width:780px;margin:0 auto}\n.row{display:flex;gap:10px;align-items:flex-end}\n.ta{flex:1;min-width:0;min-height:46px;max-height:180px;resize:none;padding:11px 16px;border-radius:12px;border:1px solid var(--qq-line-2);background:var(--qq-silk-0);font-family:var(--qq-kai);font-size:max(16px,1em);line-height:1.6;transition:border-color .2s,box-shadow .2s}\n.ta:focus{outline:none;border-color:var(--qq-dai);box-shadow:0 0 0 3px var(--qq-dai-wash)}\n.btn{height:46px;padding:0 18px;border-radius:12px;font-family:var(--qq-kai);letter-spacing:.2em;border:1px solid var(--qq-line-2);color:var(--qq-ink-2);background:var(--qq-silk-0);transition:transform .15s,background .2s,border-color .2s,color .2s;white-space:nowrap}\n.btn:hover{border-color:var(--qq-dai);color:var(--qq-dai)}\n.btn:active{transform:translateY(1px)}\n.btn.pri{background:var(--qq-zhu);border-color:var(--qq-zhu-dk);color:#fbf4e6;box-shadow:0 8px 18px -12px var(--qq-zhu);min-width:84px}\n.btn.pri:hover{background:var(--qq-zhu-dk);color:#fff}\n.btn.pri.stop{background:var(--qq-ink-2);border-color:var(--qq-ink-1)}\n.btn:disabled{opacity:.5;cursor:not-allowed}\n.btn.sm2{height:36px;padding:0 14px;font-size:14px;letter-spacing:.1em}\n.hint{display:flex;justify-content:space-between;gap:10px;margin-top:6px;font-size:12px;color:var(--qq-ink-3)}\n\n/* ---------- 侧栏 ---------- */\n.dock{display:grid;grid-template-rows:auto 1fr;min-height:0;min-width:0;border-left:1px solid var(--qq-line-2);background:linear-gradient(var(--qq-silk-0),var(--qq-silk-1));overflow:hidden}\n.tabs{display:flex;gap:0;padding:0 8px;border-bottom:1px solid var(--qq-line-2);overflow-x:auto;scrollbar-width:none}\n.tabs::-webkit-scrollbar{display:none}\n.tab{padding:12px 12px;font-family:var(--qq-kai);font-size:15px;letter-spacing:.14em;color:var(--qq-ink-3);position:relative;transition:color .2s;white-space:nowrap}\n.tab:hover{color:var(--qq-ink-1)}\n.tab[aria-selected=true]{color:var(--qq-zhu)}\n.tab::after{content:\"\";position:absolute;left:12px;right:12px;bottom:-1px;height:2px;background:var(--qq-zhu);border-radius:2px;transform:scaleX(0);transition:transform .3s var(--qq-ease)}\n.tab[aria-selected=true]::after{transform:scaleX(1)}\n.panels{min-height:0;position:relative}\n.panel{position:absolute;inset:0;overflow-y:auto;overscroll-behavior:contain;padding:8px 6px 20px;visibility:hidden;opacity:0;transform:translateY(8px);transition:opacity .3s var(--qq-ease),transform .35s var(--qq-ease),visibility 0s linear .35s;-webkit-overflow-scrolling:touch}\n.panel.on{visibility:inherit;opacity:1;transform:none;transition:opacity .3s var(--qq-ease),transform .35s var(--qq-ease),visibility 0s}\n.panel.ovpanel{padding:0;overflow:hidden}\n.ovhost{position:absolute;inset:0}\n.ovhost .fr{position:absolute;inset:0;width:100%;height:100%!important;min-height:0!important}\n.ovnote{margin:30px 16px;text-align:center;color:var(--qq-ink-3);font-family:var(--qq-kai);letter-spacing:.15em;line-height:2}\n\n/* 变量面板 */\n.vcard{margin:10px 8px;padding:14px;border:1px solid var(--qq-line-2);border-radius:12px;background:rgba(var(--qq-c-silk0,252,250,244),.55);box-shadow:var(--qq-shadow)}\n.vh{display:flex;align-items:baseline;gap:8px;font-family:var(--qq-kai);font-size:16px;letter-spacing:.1em;margin-bottom:8px}\n.vh small{margin-left:auto;color:var(--qq-ink-3);font-family:var(--qq-song);font-size:12px;letter-spacing:0}\n.vtool{display:flex;gap:6px;margin:10px 8px 0;flex-wrap:wrap}\n.vtool input,.vtool select{flex:1;min-width:0;padding:7px 12px;border-radius:8px;border:1px solid var(--qq-line-2);background:var(--qq-silk-0);font-size:14px}\n.sm{padding:6px 12px;border-radius:8px;border:1px solid var(--qq-line-2);font-size:13px;background:var(--qq-silk-0);white-space:nowrap;transition:border-color .2s,color .2s}\n.sm:hover{border-color:var(--qq-dai);color:var(--qq-dai)}\n.sm:disabled{opacity:.45}\n.sm.warn{color:var(--qq-zhu)}\n.sm.warn:hover{border-color:var(--qq-zhu)}\n.sm.pri{background:var(--qq-dai);border-color:var(--qq-dai);color:var(--qq-silk-0)}\n.tree details{margin-left:10px;border-left:1px solid var(--qq-line)}\n.tree summary{cursor:pointer;padding:3px 8px;font-size:14px;list-style:none;color:var(--qq-ink-1)}\n.tree summary::-webkit-details-marker{display:none}\n.tree summary::before{content:\"▸\";display:inline-block;width:1em;color:var(--qq-ink-3);transition:transform .15s}\n.tree details[open]>summary::before{transform:rotate(90deg)}\n.tree summary em{font-style:normal;font-size:11px;color:var(--qq-ink-4);margin-left:6px}\n.leaf{display:grid;grid-template-columns:minmax(5em,38%) 1fr;gap:8px;align-items:center;padding:2px 8px 2px 18px;font-size:13px;border-radius:6px}\n.leaf label{color:var(--qq-ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.leaf input[type=text],.leaf input[type=number]{width:100%;padding:3px 8px;border-radius:6px;border:1px solid transparent;background:transparent;font-size:13px}\n.leaf input:hover{border-color:var(--qq-line-2)}\n.leaf input:focus{outline:none;border-color:var(--qq-dai);background:var(--qq-silk-0)}\n.leaf.flash{animation:qqflash 1.6s ease-out}\n@keyframes qqflash{from{background:rgba(var(--qq-c-zhu,178,58,46),.18)}}\n.sw{width:34px;height:20px;border-radius:10px;background:var(--qq-silk-3);position:relative;transition:background .2s;flex:none}\n.sw::after{content:\"\";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--qq-silk-0);transition:transform .2s var(--qq-ease);box-shadow:0 1px 2px rgba(0,0,0,.2)}\n.sw[aria-checked=true]{background:var(--qq-dai)}\n.sw[aria-checked=true]::after{transform:translateX(14px)}\n.log{display:grid;gap:4px;font-size:13px}\n.log>div{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}\n.src{font-size:11px;padding:0 7px;border-radius:4px;background:var(--qq-dai-wash);color:var(--qq-dai)}\n.src.manual{background:rgba(var(--qq-c-jin,154,121,66),.16);color:var(--qq-jin-dk)}\n\n/* 世界书 */\n.wb{position:absolute;inset:0;display:grid;grid-template-rows:auto auto auto 1fr;min-height:0}\n.wb-list{overflow-y:auto;overscroll-behavior:contain;padding:4px 8px 24px;-webkit-overflow-scrolling:touch}\n.wb-seg{display:flex;gap:4px;margin:8px 8px 0;flex-wrap:wrap}\n.wb-seg button{padding:4px 11px;border-radius:999px;border:1px solid var(--qq-line-2);font-size:12px;color:var(--qq-ink-2);transition:all .2s}\n.wb-seg button[aria-pressed=true]{background:var(--qq-dai);border-color:var(--qq-dai);color:var(--qq-silk-0)}\n.wb-stat{margin:8px 12px 2px;font-size:12px;color:var(--qq-ink-3)}\n.wbe{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;padding:9px 10px;margin:4px 0;border-radius:10px;border:1px solid var(--qq-line);background:rgba(var(--qq-c-silk0,252,250,244),.55);transition:border-color .2s,background .2s,opacity .2s}\n.wbe:hover{border-color:var(--qq-line-3)}\n.wbe.off{opacity:.62}\n.wbe .t{min-width:0;cursor:pointer}\n.wbe .t b{display:block;font-weight:500;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.wbe .t small{display:flex;gap:6px;flex-wrap:wrap;font-size:11px;color:var(--qq-ink-3);margin-top:2px}\n.wbe .open{font-size:13px;color:var(--qq-ink-3);padding:6px 8px;border-radius:8px}\n.wbe .open:hover{color:var(--qq-dai);background:var(--qq-dai-wash)}\n.tg{display:inline-block;padding:0 6px;border-radius:4px;font-size:11px;line-height:17px;background:var(--qq-silk-3);color:var(--qq-ink-2)}\n.tg.c{background:rgba(var(--qq-c-dian,74,104,134),.16);color:var(--qq-dian)}\n.tg.s{background:rgba(91,138,106,.16);color:var(--qq-zhuqing)}\n.tg.hit{background:var(--qq-zhu);color:#fbf4e6}\n.tg.ejs{background:rgba(var(--qq-c-ou,134,105,140),.18);color:var(--qq-ou)}\n.tg.save{background:rgba(var(--qq-c-jin,154,121,66),.18);color:var(--qq-jin-dk)}\n.wb-ed{position:absolute;inset:0;z-index:3;display:grid;grid-template-rows:auto 1fr auto;background:var(--qq-silk-0);transform:translateX(102%);transition:transform .38s var(--qq-ease);box-shadow:-12px 0 30px -24px rgba(0,0,0,.5)}\n.wb-ed.on{transform:none}\n.wb-ed header{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--qq-line-2);font-family:var(--qq-kai);letter-spacing:.1em}\n.wb-ed header b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}\n.wb-form{overflow-y:auto;padding:12px 14px 20px;display:grid;gap:12px;align-content:start}\n.wb-form label{display:grid;gap:4px;font-size:12px;color:var(--qq-ink-3);letter-spacing:.06em}\n.wb-form input,.wb-form select,.wb-form textarea{width:100%;padding:8px 10px;border-radius:8px;border:1px solid var(--qq-line-2);background:var(--qq-silk-1);font-size:14px;color:var(--qq-ink-1)}\n.wb-form input:focus,.wb-form select:focus,.wb-form textarea:focus{outline:none;border-color:var(--qq-dai);box-shadow:0 0 0 3px var(--qq-dai-wash)}\n.wb-form textarea{min-height:min(42vh,calc(var(--qq-vvh,100dvh)*.32));resize:vertical;font-family:ui-monospace,Menlo,Consolas,\"Noto Sans Mono CJK SC\",monospace;font-size:13px;line-height:1.65;tab-size:2}\n.wb-form .g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n.wb-form .g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}\n.wb-form .inline{display:flex;align-items:center;gap:10px;font-size:14px;color:var(--qq-ink-1)}\n.wb-ed footer{display:flex;gap:8px;padding:10px 12px;padding-bottom:max(10px,env(safe-area-inset-bottom));border-top:1px solid var(--qq-line-2)}\n.wb-ed footer .sp{flex:1}\n.wb-warn{padding:8px 10px;border-radius:8px;background:rgba(var(--qq-c-jin,154,121,66),.12);color:var(--qq-jin-dk);font-size:12px;line-height:1.7}\n\n/* ---------- 开场卷轴（序章覆盖层） ---------- */\n.cover{position:absolute;inset:0;z-index:30;display:grid;grid-template-rows:auto 1fr;background:\n    radial-gradient(1000px 600px at 50% -20%,rgba(var(--qq-c-jin,154,121,66),.14),transparent 60%),var(--qq-silk-1);\n  opacity:0;visibility:hidden;transform:scale(1.015);filter:blur(4px);\n  transition:opacity .7s var(--qq-ease),transform .8s var(--qq-ease),filter .7s var(--qq-ease),visibility 0s linear .8s}\n.cover.on{opacity:1;visibility:visible;transform:none;filter:none;transition:opacity .6s var(--qq-ease),transform .7s var(--qq-ease),filter .6s var(--qq-ease),visibility 0s}\n.cover-bar{display:flex;align-items:center;gap:10px;padding:8px 14px;padding-top:max(8px,env(safe-area-inset-top));border-bottom:1px solid var(--qq-line);background:rgba(var(--qq-c-silk0,252,250,244),.7);backdrop-filter:blur(6px)}\n.cover-bar .ttl{font-family:var(--qq-kai);letter-spacing:.2em;color:var(--qq-ink-2);font-size:15px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.cover-stage{position:relative;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}\n.cover-stage .fr{position:relative;min-height:calc(100% - 4px)}\n.cover-stage .fr.gone{position:absolute;left:0;right:0;top:0;opacity:0;pointer-events:none}\n.cover-inner{max-width:1100px;margin:0 auto;min-height:100%}\n\n/* ---------- 浮层 ---------- */\n.toast{position:absolute;left:50%;bottom:110px;transform:translate(-50%,10px);padding:8px 18px;border-radius:999px;background:var(--qq-ink-1);color:var(--qq-silk-0);font-size:14px;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s var(--qq-ease);z-index:60;max-width:86vw;text-align:center}\n.toast.on{opacity:1;transform:translate(-50%,0)}\n.lightbox{position:absolute;inset:0;z-index:70;display:grid;place-items:center;background:rgba(10,10,12,.82);opacity:0;pointer-events:none;transition:opacity .3s;cursor:zoom-out;padding:20px}\n.lightbox.on{opacity:1;pointer-events:auto}\n.lightbox img{max-width:100%;max-height:100%;border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,.6);transform:scale(.96);transition:transform .35s var(--qq-ease)}\n.lightbox.on img{transform:none}\n.dialog{position:absolute;inset:0;z-index:65;display:grid;place-items:center;background:rgba(20,16,10,.35);opacity:0;pointer-events:none;transition:opacity .25s;padding:20px}\n.dialog.on{opacity:1;pointer-events:auto}\n.dialog .box{width:min(420px,100%);padding:20px 22px 16px;border-radius:16px;background:var(--qq-silk-0);border:1px solid var(--qq-line-2);box-shadow:0 30px 60px -30px rgba(0,0,0,.6);transform:translateY(10px) scale(.98);transition:transform .3s var(--qq-ease)}\n.dialog.on .box{transform:none}\n.dialog .box p{margin:0 0 16px;line-height:1.8;font-size:15px;white-space:pre-wrap}\n.dialog .box .row{justify-content:flex-end}\n\n.mnav{display:none}\n\n@media (max-width:1100px){.main{grid-template-columns:minmax(0,1fr) var(--dockw,380px)}.chips .loc{display:none}}\n@media (max-width:860px){\n  .app{font-size:min(var(--fs,17px),17px)}\n  .top{padding:8px 10px;padding-top:max(8px,env(safe-area-inset-top));gap:6px}.chips{display:none}.brand small,.mode{display:none}.ib{min-width:38px;padding:0 6px;font-size:14px}.brand b{font-size:16px}.tools{gap:0}\n  .main,.app.nodock .main{grid-template-columns:1fr}\n  .dock{position:absolute;inset:0;z-index:8;border:0;grid-template-rows:1fr;visibility:hidden;pointer-events:none;opacity:0;transform:translateY(16px);transition:opacity .3s var(--qq-ease),transform .35s var(--qq-ease),visibility 0s linear .35s}\n  .dock.on{visibility:visible;pointer-events:auto;opacity:1;transform:none;transition:opacity .3s var(--qq-ease),transform .35s var(--qq-ease),visibility 0s}\n  .mchips{display:flex;padding:8px 12px 0;overflow:hidden}\n  .mchips .chip{max-width:100%}\n  .scroll{padding:12px 14px 8px}.composer{padding:8px 10px 10px}.hint{display:none}\n  .row{gap:6px}.btn{padding:0 12px;letter-spacing:.1em}.btn.pri{min-width:64px}\n  .mnav{display:grid;grid-template-columns:repeat(6,1fr);border-top:1px solid var(--qq-line-2);background:var(--qq-silk-0);padding-bottom:env(safe-area-inset-bottom)}\n  .mnav button{padding:7px 0 5px;font-size:11px;color:var(--qq-ink-3);display:grid;justify-items:center;gap:0;min-height:48px;transition:color .2s}\n  .mnav .g{font-family:var(--qq-kai);font-size:19px;color:var(--qq-ink-2);transition:color .2s,transform .25s var(--qq-ease)}\n  .mnav button[aria-selected=true],.mnav button[aria-selected=true] .g{color:var(--qq-zhu)}\n  .mnav button[aria-selected=true] .g{transform:translateY(-1px) scale(1.08)}\n  .bubble{max-width:88%}\n  .btn.lab{display:none}\n  .tabs{display:none}\n  .nar{text-indent:1.6em}\n  .turn-h{flex-wrap:wrap;row-gap:2px;gap:8px;margin:8px 0 10px}\n  .turn-h .rule{flex:1 1 24px}\n  .turn-h time{font-size:12px}\n  .acts{margin-left:auto}\n  .meta,.changes,.pwait{margin-left:0;padding-left:0}\n  .cg{margin-left:0}\n  .acts .opt{display:none}\n  .acts .more-act{display:inline-block}\n  .userturn .uacts{display:none}\n  .userturn.showacts .uacts{display:inline-flex}\n  .turn.showacts .acts .opt{display:inline-block}\n  .toast{bottom:130px}\n  .wb-form .g3{grid-template-columns:1fr 1fr}\n}\n@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}\n.userturn .editbox{flex:1;order:2}\n.wb-list.loading{opacity:.5;pointer-events:none;transition:opacity .2s}\n.hblk{margin:.4em 0;text-indent:0;line-height:1.8;overflow-x:auto}\n.hblk summary{cursor:pointer}\n.hblk img{max-width:100%}\n.rsn{margin:2px 0 14px;border:1px solid var(--qq-line-2);border-radius:10px;background:rgba(var(--qq-c-silk0,252,250,244),.5);font-size:.86em;text-indent:0}\n.rsn summary{cursor:pointer;padding:6px 14px;color:var(--qq-ink-3);font-family:var(--qq-kai);letter-spacing:.12em;list-style:none}\n.rsn summary::-webkit-details-marker{display:none}\n.rsn summary::before{content:\"▸ \"}\n.rsn[open] summary::before{content:\"▾ \"}\n.rsn-b{padding:2px 16px 10px;color:var(--qq-ink-2);line-height:1.8;max-height:50vh;overflow:auto;overscroll-behavior:contain}\n.rsn-b p{margin:0 0 .45em}\n";
  const CSS_HX_FALLBACK = "span.hx{display:inline-block !important;position:relative;cursor:pointer;vertical-align:baseline;margin:0 3px;z-index:1;user-select:none;-webkit-tap-highlight-color:transparent}\nspan.hx *:focus{outline:none !important}\nspan.hx .hx-f{display:inline;padding:3px 10px 4px 8px;border-radius:8px;line-height:inherit;font-size:inherit;white-space:pre-wrap;border-bottom:2px solid currentColor;position:relative;cursor:pointer;animation:hxBounce 0.5s cubic-bezier(0.34,1.56,0.64,1)}\nspan.hx .hx-b{display:none;padding:3px 10px 4px 8px;border-radius:8px;line-height:inherit;font-size:inherit;white-space:pre-wrap;border-bottom:2px dashed currentColor;font-style:italic;position:relative;cursor:pointer}\nspan.hx .hx-side{display:none;vertical-align:middle;margin-left:6px;position:relative}\nspan.hx .hx-av{display:inline-block;width:36px;height:36px;border-radius:50%;background-size:cover;background-position:center top;vertical-align:middle;cursor:pointer;transition:all 0.35s ease;box-shadow:0 2px 10px rgba(0,0,0,0.3);background-image:url(https://i.postimg.cc/jjXtJ3R0/15-best-quality-high-quality-ultra-detailed-absurdres-very-aesthetic-detailed-s-3051453078.png);border:2px solid rgba(180,180,180,0.5)}\nspan.hx .hx-av:hover{transform:scale(1.3)}\nspan.hx .hx-bb{display:none;position:relative;vertical-align:middle;margin-left:10px;background:rgba(20,20,28,0.93);color:#f2f2f2;font-size:0.82em;font-style:normal;padding:8px 13px;border-radius:13px;max-width:min(240px,70vw);min-width:40px;white-space:normal;line-height:1.65;box-shadow:0 5px 22px rgba(0,0,0,0.5);z-index:300;text-align:left;word-break:break-word}\nspan.hx .hx-bb::after{content:\"\";position:absolute;right:100%;top:50%;transform:translateY(-50%);border-width:7px;border-style:solid;border-color:transparent rgba(20,20,28,0.93) transparent transparent}\nspan.hx .hx-tg{font-size:0.55em;position:relative;top:-0.7em;margin-left:2px;opacity:0.45;transition:opacity 0.3s ease;display:inline;pointer-events:none}\nspan.hx:hover .hx-tg{opacity:1}\nspan.hx:focus-within .hx-f{position:absolute !important;width:1px !important;height:1px !important;padding:0 !important;margin:-1px !important;overflow:hidden !important;clip:rect(0,0,0,0) !important;clip-path:inset(50%) !important;border:0 !important;opacity:0 !important;pointer-events:none !important;animation:none !important}\nspan.hx:focus-within .hx-b{display:inline !important;animation:hxFlipIn 0.5s cubic-bezier(0.34,1.56,0.64,1),hxGlow 3s ease-in-out 0.55s infinite}\nspan.hx:focus-within .hx-side{display:inline-block !important}\nspan.hx .hx-av:focus+.hx-bb{display:inline-block !important;animation:hxBubIn 0.45s cubic-bezier(0.34,1.56,0.64,1)}\n@keyframes hxBounce{0%{transform:scale(0.82) rotate(-5deg);opacity:0.5}30%{transform:scale(1.08) rotate(3deg);opacity:1}55%{transform:scale(0.95) rotate(-1.5deg)}75%{transform:scale(1.02) rotate(0.5deg)}100%{transform:scale(1) rotate(0deg);opacity:1}}\n@keyframes hxFlipIn{0%{transform:perspective(600px) rotateY(-90deg) scale(0.8);opacity:0;filter:blur(3px)}55%{transform:perspective(600px) rotateY(8deg) scale(1.02);opacity:1;filter:blur(0px)}75%{transform:perspective(600px) rotateY(-3deg) scale(0.99)}100%{transform:perspective(600px) rotateY(0deg) scale(1);opacity:1;filter:blur(0px)}}\n@keyframes hxGlow{0%,100%{box-shadow:0 0 5px rgba(255,255,255,0.08)}50%{box-shadow:0 0 16px rgba(255,255,255,0.22)}}\n@keyframes hxShimmer{0%{left:-100%;opacity:0}50%{opacity:0.3}100%{left:200%;opacity:0}}\nspan.hx:not(:focus-within) .hx-f::after{content:\"\";position:absolute;top:0;left:-100%;width:50%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.2),transparent);animation:hxShimmer 4s ease-in-out infinite;pointer-events:none;border-radius:inherit}\n@keyframes hxHeart{0%,100%{transform:scale(1)}14%{transform:scale(1.07)}28%{transform:scale(0.96)}42%{transform:scale(1.05)}56%{transform:scale(1)}}\nspan.hx:not(:focus-within):hover .hx-f{animation:hxHeart 1s ease-in-out infinite}\nspan.hx:active{transform:scale(0.92);transition:transform 0.1s ease}\n@keyframes hxAvaPop{0%{transform:scale(0) rotate(-30deg);opacity:0}60%{transform:scale(1.18) rotate(6deg);opacity:1}80%{transform:scale(0.9) rotate(-3deg)}100%{transform:scale(1) rotate(0deg);opacity:1}}\n@keyframes hxAvaRing{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,0.15)}50%{box-shadow:0 0 0 5px rgba(255,255,255,0.08)}}\nspan.hx:focus-within .hx-av{animation:hxAvaPop 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.08s both,hxAvaRing 2.5s ease-in-out 0.6s infinite}\n@keyframes hxBubIn{0%{opacity:0;transform:translateX(-8px) scale(0.7)}60%{opacity:1;transform:translateX(2px) scale(1.04)}100%{opacity:1;transform:translateX(0px) scale(1)}}\n@keyframes hxTagP{0%,100%{transform:scale(1)}50%{transform:scale(1.45)}}\nspan.hx:hover .hx-tg{animation:hxTagP 0.7s ease-in-out infinite}\nspan.hx:not(:focus-within) .hx-f::before{content:\"💬 偷看心声\";position:absolute;bottom:calc(100% + 9px);left:50%;transform:translateX(-50%) translateY(4px) scale(0.85);background:rgba(20,20,28,0.9);color:#f0f0f0;font-size:10px;font-style:normal;padding:4px 11px;border-radius:7px;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity 0.25s ease,transform 0.25s ease;z-index:200;box-shadow:0 2px 10px rgba(0,0,0,0.35)}\nspan.hx:not(:focus-within):hover .hx-f::before{opacity:1;transform:translateX(-50%) translateY(0px) scale(1)}\n/* ===== 情绪类型 - 标签颜色 ===== */\nspan.hx[data-type=\"幻想\"] .hx-tg{color:#c77dff}\nspan.hx[data-type=\"害羞\"] .hx-tg{color:#ff8fab}\nspan.hx[data-type=\"生气\"] .hx-tg{color:#ef233c}\nspan.hx[data-type=\"嫉妒\"] .hx-tg{color:#40916c}\nspan.hx[data-type=\"傲娇\"] .hx-tg{color:#ffb703}\nspan.hx[data-type=\"心虚\"] .hx-tg{color:#90a4ae}\nspan.hx[data-type=\"紧张\"] .hx-tg{color:#ffd60a}\nspan.hx[data-type=\"不屑\"] .hx-tg{color:#9e9e9e}\n/* ===== 情绪类型 - 标签emoji ===== */\nspan.hx[data-type=\"幻想\"] .hx-tg::after{content:\"💭\"}\nspan.hx[data-type=\"害羞\"] .hx-tg::after{content:\"💗\"}\nspan.hx[data-type=\"生气\"] .hx-tg::after{content:\"💢\"}\nspan.hx[data-type=\"嫉妒\"] .hx-tg::after{content:\"🌿\"}\nspan.hx[data-type=\"傲娇\"] .hx-tg::after{content:\"✨\"}\nspan.hx[data-type=\"心虚\"] .hx-tg::after{content:\"💧\"}\nspan.hx[data-type=\"紧张\"] .hx-tg::after{content:\"⚡\"}\nspan.hx[data-type=\"不屑\"] .hx-tg::after{content:\"😤\"}\nspan.hx:focus-within .hx-tg::after{content:\"👁\" !important}\n/* ===== 情绪类型 - 表面文字样式 ===== */\nspan.hx[data-type=\"幻想\"] .hx-f{border-bottom-color:#c77dff;background:linear-gradient(to right,rgba(199,125,255,0.04),rgba(199,125,255,0.14))}\nspan.hx[data-type=\"害羞\"] .hx-f{border-bottom-color:#ff8fab;background:linear-gradient(to right,rgba(255,143,171,0.04),rgba(255,143,171,0.14))}\nspan.hx[data-type=\"生气\"] .hx-f{border-bottom-color:#ef233c;background:linear-gradient(to right,rgba(239,35,60,0.04),rgba(239,35,60,0.14))}\nspan.hx[data-type=\"嫉妒\"] .hx-f{border-bottom-color:#40916c;background:linear-gradient(to right,rgba(64,145,108,0.04),rgba(64,145,108,0.14))}\nspan.hx[data-type=\"傲娇\"] .hx-f{border-bottom-color:#ffb703;background:linear-gradient(to right,rgba(255,183,3,0.04),rgba(255,183,3,0.14))}\nspan.hx[data-type=\"心虚\"] .hx-f{border-bottom-color:#90a4ae;background:linear-gradient(to right,rgba(144,164,174,0.04),rgba(144,164,174,0.14))}\nspan.hx[data-type=\"紧张\"] .hx-f{border-bottom-color:#ffd60a;background:linear-gradient(to right,rgba(255,214,10,0.04),rgba(255,214,10,0.14))}\nspan.hx[data-type=\"不屑\"] .hx-f{border-bottom-color:#9e9e9e;background:linear-gradient(to right,rgba(158,158,158,0.04),rgba(158,158,158,0.14))}\n/* ===== 情绪类型 - 内心文字样式 ===== */\nspan.hx[data-type=\"幻想\"] .hx-b{background:linear-gradient(135deg,rgba(199,125,255,0.22),rgba(240,200,255,0.35));border-bottom-color:#9d4edd;color:#7b2cbf}\nspan.hx[data-type=\"害羞\"] .hx-b{background:linear-gradient(135deg,rgba(255,143,171,0.22),rgba(255,200,215,0.4));border-bottom-color:#ff6b8a;color:#d63384}\nspan.hx[data-type=\"生气\"] .hx-b{background:linear-gradient(135deg,rgba(239,35,60,0.22),rgba(255,150,150,0.3));border-bottom-color:#d90429;color:#c1121f}\nspan.hx[data-type=\"嫉妒\"] .hx-b{background:linear-gradient(135deg,rgba(64,145,108,0.22),rgba(180,230,200,0.3));border-bottom-color:#2d6a4f;color:#1b4332}\nspan.hx[data-type=\"傲娇\"] .hx-b{background:linear-gradient(135deg,rgba(255,183,3,0.22),rgba(255,220,130,0.35));border-bottom-color:#fb8500;color:#e85d04}\nspan.hx[data-type=\"心虚\"] .hx-b{background:linear-gradient(135deg,rgba(144,164,174,0.22),rgba(200,215,225,0.35));border-bottom-color:#607d8b;color:#37474f}\nspan.hx[data-type=\"紧张\"] .hx-b{background:linear-gradient(135deg,rgba(255,214,10,0.22),rgba(255,235,150,0.35));border-bottom-color:#ffc300;color:#b8860b}\nspan.hx[data-type=\"不屑\"] .hx-b{background:linear-gradient(135deg,rgba(158,158,158,0.22),rgba(210,210,210,0.3));border-bottom-color:#757575;color:#424242}\n/* ===== 情绪类型 - hover动画 ===== */\n@keyframes hxHvF{0%,100%{box-shadow:0 0 4px rgba(199,125,255,0.25)}50%{box-shadow:0 3px 16px rgba(199,125,255,0.55)}}\nspan.hx[data-type=\"幻想\"]:not(:focus-within):hover .hx-f{animation:hxHvF 1.6s ease-in-out infinite}\n@keyframes hxHvS{0%,100%{transform:rotate(0deg)}25%{transform:rotate(1.5deg)}75%{transform:rotate(-1.5deg)}}\nspan.hx[data-type=\"害羞\"]:not(:focus-within):hover .hx-f{animation:hxHvS 0.35s ease-in-out infinite}\n@keyframes hxHvA{0%,100%{transform:translateX(0px)}15%{transform:translateX(-3px)}35%{transform:translateX(3px)}55%{transform:translateX(-2px)}75%{transform:translateX(2px)}}\nspan.hx[data-type=\"生气\"]:not(:focus-within):hover .hx-f{animation:hxHvA 0.4s ease-in-out infinite}\nspan.hx[data-type=\"嫉妒\"]:not(:focus-within):hover .hx-f{box-shadow:0 2px 14px rgba(45,106,79,0.55);transition:box-shadow 0.35s ease}\n@keyframes hxHvT{0%,100%{transform:rotate(0deg);filter:brightness(1)}50%{transform:rotate(-3deg);filter:brightness(1.22)}}\nspan.hx[data-type=\"傲娇\"]:not(:focus-within):hover .hx-f{animation:hxHvT 0.7s ease-in-out infinite}\n@keyframes hxHvG{0%,100%{opacity:1}50%{opacity:0.45}}\nspan.hx[data-type=\"心虚\"]:not(:focus-within):hover .hx-f{animation:hxHvG 0.85s ease-in-out infinite}\n@keyframes hxHvN{0%,100%{transform:translate(0px,0px)}20%{transform:translate(-0.5px,-1px)}40%{transform:translate(0.5px,0.5px)}60%{transform:translate(1px,-0.5px)}80%{transform:translate(-0.5px,1px)}}\nspan.hx[data-type=\"紧张\"]:not(:focus-within):hover .hx-f{animation:hxHvN 0.15s linear infinite}\nspan.hx[data-type=\"不屑\"]:not(:focus-within):hover .hx-f{filter:saturate(0.55) brightness(0.9);transition:filter 0.3s ease}\n/* ===== 情绪类型 - 头像边框颜色 ===== */\nspan.hx[data-type=\"幻想\"] .hx-av{border-color:rgba(199,125,255,0.6)}\nspan.hx[data-type=\"害羞\"] .hx-av{border-color:rgba(255,143,171,0.6)}\nspan.hx[data-type=\"生气\"] .hx-av{border-color:rgba(239,35,60,0.6)}\nspan.hx[data-type=\"嫉妒\"] .hx-av{border-color:rgba(64,145,108,0.6)}\nspan.hx[data-type=\"傲娇\"] .hx-av{border-color:rgba(255,183,3,0.6)}\nspan.hx[data-type=\"心虚\"] .hx-av{border-color:rgba(144,164,174,0.6)}\nspan.hx[data-type=\"紧张\"] .hx-av{border-color:rgba(255,214,10,0.6)}\nspan.hx[data-type=\"不屑\"] .hx-av{border-color:rgba(158,158,158,0.6)}\n/* ===== 情绪类型 - 头像hover光晕 ===== */\nspan.hx[data-type=\"幻想\"] .hx-av:hover{box-shadow:0 0 16px rgba(199,125,255,0.6)}\nspan.hx[data-type=\"害羞\"] .hx-av:hover{box-shadow:0 0 16px rgba(255,143,171,0.6)}\nspan.hx[data-type=\"生气\"] .hx-av:hover{box-shadow:0 0 16px rgba(239,35,60,0.6)}\nspan.hx[data-type=\"嫉妒\"] .hx-av:hover{box-shadow:0 0 16px rgba(64,145,108,0.6)}\nspan.hx[data-type=\"傲娇\"] .hx-av:hover{box-shadow:0 0 16px rgba(255,183,3,0.6)}\nspan.hx[data-type=\"心虚\"] .hx-av:hover{box-shadow:0 0 16px rgba(144,164,174,0.6)}\nspan.hx[data-type=\"紧张\"] .hx-av:hover{box-shadow:0 0 16px rgba(255,214,10,0.6)}\nspan.hx[data-type=\"不屑\"] .hx-av:hover{box-shadow:0 0 16px rgba(158,158,158,0.6)}\n/* ===== 情绪类型 - 气泡边框 ===== */\nspan.hx[data-type=\"幻想\"] .hx-bb{border-left:3px solid #c77dff}\nspan.hx[data-type=\"害羞\"] .hx-bb{border-left:3px solid #ff8fab}\nspan.hx[data-type=\"生气\"] .hx-bb{border-left:3px solid #ef233c}\nspan.hx[data-type=\"嫉妒\"] .hx-bb{border-left:3px solid #40916c}\nspan.hx[data-type=\"傲娇\"] .hx-bb{border-left:3px solid #ffb703}\nspan.hx[data-type=\"心虚\"] .hx-bb{border-left:3px solid #90a4ae}\nspan.hx[data-type=\"紧张\"] .hx-bb{border-left:3px solid #ffd60a}\nspan.hx[data-type=\"不屑\"] .hx-bb{border-left:3px solid #9e9e9e}\n/* ===== 角色头像 - 陆希微 ===== */\nspan.hx[data-char=\"陆希微\"] .hx-av{background-image:url(https://i.postimg.cc/50dxVLWt/NAI-1779545125459.png)}\n/* ===== 角色头像 - 东方珏 ===== */\nspan.hx[data-char=\"东方珏\"] .hx-av{background-image:url(https://i.postimg.cc/65wNzBtC/NAI-1779533945301.png)}\n/* ===== 角色头像 - 江离 ===== */\nspan.hx[data-char=\"江离\"] .hx-av{background-image:url(https://i.postimg.cc/YCHfhyNG/NAI-1779541059833.png)}\n/* ===== 角色头像 - 赵泠汐 ===== */\nspan.hx[data-char=\"赵泠汐\"] .hx-av{background-image:url(https://i.postimg.cc/4dzShh7k/NAI-1779535267106.png)}\n/* ===== 角色头像 - 沈玉棠 ===== */\nspan.hx[data-char=\"沈玉棠\"] .hx-av{background-image:url(https://i.postimg.cc/0N7T74h5/NAI-1779546532702.png)}\n/* ===== 角色头像 - 长孙燕 ===== */\nspan.hx[data-char=\"长孙燕\"] .hx-av{background-image:url(https://i.postimg.cc/SKb5QrRP/NAI-1779547857681.png)}\n/* ===== 角色头像 - 赵徽柔 ===== */\nspan.hx[data-char=\"赵徽柔\"] .hx-av{background-image:url(https://i.postimg.cc/g2sSdW9h/NAI-1779548207688.png)}\n/* ===== 角色头像 - 桃儿 ===== */\nspan.hx[data-char=\"桃儿\"] .hx-av{background-image:url(https://i.postimg.cc/BbZbrH2B/NAI-1779548436254.png)}\n/* ===== 角色头像 - 赵令仪 ===== */\nspan.hx[data-char=\"赵令仪\"] .hx-av{background-image:url(https://i.postimg.cc/SKvpS80d/NAI-1779548731311.png)}\n/* ===== 角色头像 - 沈若萱 ===== */\nspan.hx[data-char=\"沈若萱\"] .hx-av{background-image:url(https://i.postimg.cc/652tyM6v/NAI-1779548594022.png)}\n/* ===== 角色头像 - 霍青棠 ===== */\nspan.hx[data-char=\"霍青棠\"] .hx-av{background-image:url(https://i.postimg.cc/SxPccm7p/NAI-1780842878114.png)}\n/* ===== 角色头像 - 耶律明珠 ===== */\nspan.hx[data-char=\"耶律明珠\"] .hx-av{background-image:url(https://i.postimg.cc/m2hj0pD2/NAI-1780841339015.png)}\n/* ===== 角色头像 - 塔丽雅 ===== */\nspan.hx[data-char=\"塔丽雅\"] .hx-av{background-image:url(https://i.postimg.cc/5y0YQvCL/NAI-1780840372134.png)}\n/* ===== 角色头像 - 白小狸 ===== */\nspan.hx[data-char=\"白小狸\"] .hx-av{background-image:url(https://i.postimg.cc/fLkHQWv6/22-25-57-1595092864.png)}\n/* ===== 角色头像 - 赵莺时 ===== */\nspan.hx[data-char=\"赵莺时\"] .hx-av{background-image:url(https://i.postimg.cc/BQTQPSYy/NAI-1782833468188.png)}\n/* ===== 角色头像 - 沈栖迟 ===== */\nspan.hx[data-char=\"沈栖迟\"] .hx-av{background-image:url(https://i.postimg.cc/QNSMR8Wh/4628fb34-1cb6-4972-8b57-9a5f0e4fce34.png)}\n/* ===== 角色头像 - 白羽 ===== */\nspan.hx[data-char=\"白羽\"] .hx-av{background-image:url(https://i.postimg.cc/Njh3N3Zr/NAI-1783864039884.png)}\n/* ===== 角色头像 - 辛九灵 ===== */\nspan.hx[data-char=\"辛九灵\"] .hx-av{background-image:url(https://i.postimg.cc/RCTxhHvh/NAI-1785765292742.png)}\n/* ===== 角色头像 - 云晚岫 ===== */\nspan.hx[data-char=\"云晚岫\"] .hx-av{background-image:url(https://i.postimg.cc/1z7BG2qm/NAI-1785867576934.png)}\n/* ===== 角色头像 - 白清辞 ===== */\nspan.hx[data-char=\"白清辞\"] .hx-av{background-image:url(https://i.postimg.cc/PxMcNVNb/NAI-1786001445594.png)}\n/* ===== 响应式 ===== */\n@media(max-width:768px){span.hx:not(:focus-within) .hx-f::before{display:none}span.hx .hx-av{width:30px;height:30px}span.hx .hx-bb{font-size:0.74em;max-width:min(160px,70vw);min-width:50px;padding:9px 12px}}\nspan.hx .hx-bb:empty{display:none !important}\n";
  /* v1.1 精修层：放在 CSS_APP 之后，覆盖同名规则 */
  const CSS_POLISH = `/* ==========================================================
   卿卿 · 飘逸武侠皮肤（覆盖 CSS_APP 中的同名规则）
   ========================================================== */

/* ---------- 手机端防横向拖动 ---------- */
:host{overflow:hidden;touch-action:manipulation}
.app{touch-action:manipulation}
.app,.cover,.story,.dock,.wb-ed{grid-template-columns:minmax(0,1fr)}
.scroll,.panel,.cover-stage,.wb-list,.wb-form,.rsn-b,.menu{overflow-x:hidden}
.sheet,#turns,.turn,.userturn,.body,.optwrap,.frwrap,.extra,.cover-inner,.hblk{min-width:0;max-width:100%}
.fr,.ovhost .fr{width:1px;min-width:100%;max-width:100%}
.body img,.body video{max-width:100%;height:auto}
.body table{max-width:100%}
/* 心声流光：原版把伪元素推到 200% 处，会把正文撑宽 */
span.hx:not(:focus-within) .hx-f::after{left:0!important;width:100%!important;background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.32) 50%,transparent 65%) no-repeat!important;background-size:250% 100%!important;animation:qqHxSweep 4.2s ease-in-out infinite!important}
@keyframes qqHxSweep{0%{background-position:130% 0;opacity:0}40%{opacity:1}100%{background-position:-30% 0;opacity:0}}
span.hx .hx-bb{max-width:min(240px,calc(100vw - 110px))}

/* ---------- 底子：宣纸 + 远山 + 流云 ---------- */
.app{
  font-family:var(--qq-kai);
  background:
    radial-gradient(900px 520px at 88% -8%,var(--qq-moon),transparent 62%),
    radial-gradient(1100px 600px at 0% 0%,rgba(var(--qq-c-dai),.07),transparent 60%),
    linear-gradient(180deg,var(--qq-silk-0),var(--qq-silk-1) 55%,var(--qq-silk-2));
}
.app::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;opacity:.55;mix-blend-mode:multiply;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .3 0 0 0 0 .22 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
:host(.qq-night) .app::before{mix-blend-mode:screen;opacity:.25}
.app>.main,.app>.mnav{position:relative;z-index:2}
.story>.scroll,.story>.composer,.story>.mchips{position:relative;z-index:2}
.scenery{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;contain:strict}
.scenery .moon{position:absolute;top:-30px;right:5%;width:clamp(110px,14vw,180px);opacity:.8;aspect-ratio:1;border-radius:50%;
  background:radial-gradient(circle at 42% 40%,rgba(var(--qq-c-zhu),.16),rgba(var(--qq-c-zhu),.08) 55%,transparent 71%);filter:blur(.4px)}
:host(.qq-night) .scenery .moon{background:radial-gradient(circle at 42% 40%,rgba(246,240,220,.3),rgba(236,228,200,.1) 52%,transparent 70%);box-shadow:0 0 120px 40px rgba(236,228,200,.04)}
.scenery svg.hills{position:absolute;left:0;right:0;bottom:0;width:100%;height:min(46%,420px)}
.scenery .hill1{fill:var(--qq-hill-1)}
.scenery .hill2{fill:var(--qq-hill-2)}
.scenery .hill3{fill:var(--qq-hill-3)}
.scenery .mist{position:absolute;left:-30%;width:160%;height:120px;border-radius:50%;filter:blur(28px);opacity:.75;
  background:radial-gradient(closest-side,var(--qq-mist),transparent);will-change:transform}
.scenery .mist.m1{bottom:18%;animation:qqDrift 70s linear infinite alternate}
.scenery .mist.m2{bottom:4%;height:160px;opacity:.9;animation:qqDrift 95s linear infinite alternate-reverse}
.scenery .mist.m3{top:22%;height:90px;opacity:.35;animation:qqDrift 120s linear infinite alternate}
@keyframes qqDrift{from{transform:translateX(-8%)}to{transform:translateX(8%)}}
.scenery svg.birds{position:absolute;top:22px;right:22%;width:96px;height:38px;fill:none;stroke:var(--qq-bird);stroke-width:1.6;stroke-linecap:round;opacity:.7;animation:qqBirds 26s ease-in-out infinite}
@keyframes qqBirds{0%,100%{transform:translate(0,0)}50%{transform:translate(-40px,-10px)}}
.scenery .petal{position:absolute;top:-20px;width:9px;height:6px;border-radius:70% 0 70% 0;background:rgba(var(--qq-c-zhu),.32);opacity:0;animation:qqPetal 18s linear infinite}
.scenery .petal:nth-child(1){left:12%;animation-delay:0s}
.scenery .petal:nth-child(2){left:34%;animation-delay:6s;animation-duration:22s}
.scenery .petal:nth-child(3){left:58%;animation-delay:11s}
.scenery .petal:nth-child(4){left:80%;animation-delay:3s;animation-duration:25s}
:host(.qq-night) .scenery .petal{background:rgba(236,228,200,.28);border-radius:50%;width:3px;height:3px}
@keyframes qqPetal{0%{opacity:0;transform:translate(0,0) rotate(0)}10%{opacity:1}90%{opacity:.8}100%{opacity:0;transform:translate(-90px,105vh) rotate(540deg)}}
.app.lite .scenery .mist,.app.lite .scenery .petal,.app.lite .scenery svg.birds{animation:none}
.app.lite .scenery .petal{display:none}

/* ---------- 笔触（遮罩出来的毛笔横线） ---------- */
.top::after,.turn-h .rule,.composer::before,.tab::after,.menu::before,.cover-bar::after{
  -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 14' preserveAspectRatio='none'%3E%3Cpath d='M0 8.2C60 6.4 140 5.6 240 6.1 380 6.8 470 4.6 600 5.4 730 6.2 840 5 1000 7.6L1000 8.4C860 9.6 720 9.2 600 8.9 470 8.5 380 10.4 240 9.6 140 9.1 60 9.8 0 8.2Z'/%3E%3C/svg%3E") center/100% 100% no-repeat;
          mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 14' preserveAspectRatio='none'%3E%3Cpath d='M0 8.2C60 6.4 140 5.6 240 6.1 380 6.8 470 4.6 600 5.4 730 6.2 840 5 1000 7.6L1000 8.4C860 9.6 720 9.2 600 8.9 470 8.5 380 10.4 240 9.6 140 9.1 60 9.8 0 8.2Z'/%3E%3C/svg%3E") center/100% 100% no-repeat}

/* ---------- 顶栏：匾额 ---------- */
.top{background:linear-gradient(rgba(var(--qq-c-silk0),.92),rgba(var(--qq-c-silk0),.62));border-bottom:0;-webkit-backdrop-filter:blur(8px) saturate(1.1);backdrop-filter:blur(8px) saturate(1.1);padding-bottom:12px}
.top::after{content:"";position:absolute;left:2%;right:2%;bottom:-3px;height:7px;pointer-events:none;background:var(--qq-ink-1);opacity:.42}
.seal{border-radius:5px;font-family:var(--qq-brush);font-weight:400;background:linear-gradient(145deg,#b8402f,var(--qq-zhu) 55%,#8b291f);
  box-shadow:inset 0 0 0 2px rgba(251,244,230,.85),inset 0 0 0 3.5px var(--qq-zhu),0 6px 14px -8px rgba(var(--qq-c-zhu),.9);color:#fbf4e6;transform:rotate(-5deg)}
:host(.qq-night) .seal{background:linear-gradient(145deg,#c4513f,#a9342a 55%,#87281f);color:#fbf4e6}
.brand{gap:12px}
.brand b{font-family:var(--qq-brush);font-weight:400;font-size:26px;letter-spacing:.08em;line-height:1;color:var(--qq-ink-1)}
.brand small{font-family:var(--qq-kai);letter-spacing:.36em;color:var(--qq-ink-3);font-size:12px;margin-left:2px}
.mode{border-radius:2px;letter-spacing:.24em;font-size:11px;padding:0 8px;border-color:var(--qq-line-2)}
.chip{border-radius:2px;background:rgba(var(--qq-c-silk0),.55);border-color:var(--qq-line-2);box-shadow:none;padding:3px 12px 3px 10px;font-family:var(--qq-kai);position:relative}
.chip::before{content:"";position:absolute;left:0;top:4px;bottom:4px;width:2px;background:var(--qq-zhu);opacity:.7}
.chip i{font-family:var(--qq-brush);font-weight:400;font-size:15px}
.gauge{height:4px;background:var(--qq-silk-3)}
.ib{font-family:var(--qq-kai);letter-spacing:.12em;border-radius:3px;position:relative}
.ib:hover,.ib[aria-expanded=true]{background:transparent;border-color:transparent;color:var(--qq-zhu);box-shadow:none}
.ib::after{content:"";position:absolute;left:22%;right:22%;bottom:5px;height:1.5px;background:currentColor;transform:scaleX(0);transition:transform .3s var(--qq-ease);border-radius:2px}
.ib:hover::after,.ib[aria-expanded=true]::after{transform:scaleX(1)}
.ib.exit{border:1px solid rgba(var(--qq-c-zhu),.4);border-radius:3px}
.ib.exit::after{display:none}
.ib.exit:hover{background:var(--qq-zhu);color:#fbf4e6;border-color:var(--qq-zhu)}

/* ---------- 菜单：信笺 ---------- */
.menu{border-radius:4px;border:1px solid var(--qq-line-2);background:var(--qq-silk-0);padding:12px 6px 6px;
  box-shadow:0 26px 50px -24px rgba(var(--qq-c-shade),.6),0 0 0 4px rgba(var(--qq-c-silk0),.6)}
.menu::before{content:"";position:absolute;left:10px;right:10px;top:4px;height:6px;background:var(--qq-zhu);opacity:.65}
.menu h6{font-family:var(--qq-kai);color:var(--qq-zhu);letter-spacing:.32em;font-size:11px}
.menu button{border-radius:3px;font-family:var(--qq-kai);letter-spacing:.06em;white-space:nowrap}
.menu button small{white-space:nowrap;padding-left:12px}
.menu button:hover{background:var(--qq-dai-wash);color:var(--qq-dai)}

/* ---------- 正文区 ---------- */
.scroll{-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 26px,#000 calc(100% - 18px),transparent);mask-image:linear-gradient(180deg,transparent 0,#000 26px,#000 calc(100% - 18px),transparent);padding-top:34px}
.sheet{max-width:760px}
.empty{font-family:var(--qq-brush);font-size:28px;letter-spacing:.3em;color:var(--qq-ink-3)}

/* 回目 */
.turn{padding:6px 0 22px}
.turn-h{margin:16px 0 18px;gap:14px;align-items:center}
.turn-h .no{font-family:var(--qq-brush);font-size:26px;line-height:1.1;letter-spacing:.14em;color:var(--qq-ink-1);padding:0;border:0;background:none;display:inline-flex;align-items:center;gap:10px}
.turn-h .no::before{content:"";flex:none;width:9px;height:9px;border-radius:50%;background:var(--qq-zhu);box-shadow:0 0 0 3px var(--qq-zhu-wash);opacity:.9;transform:none}
.turn-h .rule{height:9px;background:var(--qq-ink-1);opacity:.28;min-width:30px}
.turn-h .rule::after{display:none}
.turn-h time{font-family:var(--qq-kai);font-size:12.5px;letter-spacing:.14em;color:var(--qq-ink-3)}
.acts{flex-wrap:wrap;justify-content:flex-end;gap:4px;white-space:normal}
.acts:empty{display:none}
.acts button{height:30px;border-radius:3px;letter-spacing:.08em;font-family:var(--qq-kai)}
.acts .swc{display:inline-flex;align-items:center;height:30px;padding:0 2px;border:1px solid var(--qq-line-2);border-radius:3px;background:rgba(var(--qq-c-silk0),.65)}
.acts .swc button{height:26px;min-width:26px;padding:0 6px;font-size:16px;line-height:1;border-radius:2px}
.acts .swc .sw-n{min-width:2.8em;text-align:center}
.acts .act-pri{border:1px solid rgba(var(--qq-c-zhu),.38);color:var(--qq-zhu);background:var(--qq-zhu-wash)}
.acts .act-pri:hover{background:var(--qq-zhu);border-color:var(--qq-zhu);color:#fbf4e6}
.acts .act-pri:disabled,.acts .act-pri:disabled:hover{background:var(--qq-zhu-wash);color:var(--qq-zhu)}
.acts .act-sec,.acts .more-act{border:1px solid var(--qq-line-2);background:rgba(var(--qq-c-silk0),.65);color:var(--qq-ink-2)}
.turn.editing .acts .opt,.turn.editing .acts .more-act,.turn.editing .acts .swc,.turn.editing .acts .act-pri,.turn.editing .acts .act-sec{display:none!important}
.userturn.editing .uacts{display:none!important}

/* 正文排版 */
.body{font-family:var(--qq-kai);line-height:2.1;letter-spacing:.035em;color:var(--qq-ink-1)}
.nar{margin:0 0 .5em}
.nar .q{color:var(--qq-dai)}
.nar.first::first-letter{font-family:var(--qq-brush);font-size:1.75em;line-height:1;color:var(--qq-zhu);padding-right:.04em}
.body h1,.body h2,.body h3,.body h4{font-family:var(--qq-brush);font-weight:400;font-size:1.3em;letter-spacing:.16em;color:var(--qq-ink-1);text-align:center;margin:1em 0 .6em}
.body hr{border:0;height:14px;margin:1.2em auto;width:46%;background:var(--qq-ink-1);opacity:.22;
  -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 14' preserveAspectRatio='none'%3E%3Cpath d='M0 8.2C60 6.4 140 5.6 240 6.1 380 6.8 470 4.6 600 5.4 730 6.2 840 5 1000 7.6L1000 8.4C860 9.6 720 9.2 600 8.9 470 8.5 380 10.4 240 9.6 140 9.1 60 9.8 0 8.2Z'/%3E%3C/svg%3E") center/100% 100% no-repeat;
          mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 14' preserveAspectRatio='none'%3E%3Cpath d='M0 8.2C60 6.4 140 5.6 240 6.1 380 6.8 470 4.6 600 5.4 730 6.2 840 5 1000 7.6L1000 8.4C860 9.6 720 9.2 600 8.9 470 8.5 380 10.4 240 9.6 140 9.1 60 9.8 0 8.2Z'/%3E%3C/svg%3E") center/100% 100% no-repeat}
.body blockquote{border-left:2px solid var(--qq-zhu);background:linear-gradient(90deg,var(--qq-zhu-wash),transparent);padding:.3em 1em;border-radius:0}
.body pre{border-radius:3px}
.rsn{border-radius:3px;background:rgba(var(--qq-c-silk0),.45)}
.rsn summary{font-family:var(--qq-kai)}

/* CG：裱成挂轴 */
.cgimg{padding:7px 7px 8px;border-radius:3px;background:var(--qq-silk-0);border:1px solid var(--qq-line-2);
  box-shadow:0 0 0 1px rgba(var(--qq-c-silk0),.8) inset,0 22px 40px -26px rgba(var(--qq-c-shade),.75)}
.cgimg::before,.cgimg::after{content:"";position:absolute;left:-1px;right:-1px;height:4px;background:linear-gradient(90deg,var(--qq-jin-dk),var(--qq-jin-lt) 50%,var(--qq-jin-dk));opacity:.55;z-index:1}
.cgimg::before{top:-1px}.cgimg::after{bottom:-1px}
.cgimg img{border-radius:2px}
.cgimg img:not(.ok){min-height:min(320px,60vw)}
.cgimg:has(img:not(.ok)){background:linear-gradient(100deg,var(--qq-silk-1) 38%,var(--qq-silk-0) 50%,var(--qq-silk-1) 62%) 0 0/260% 100%;animation:qqShimmer 1.8s linear infinite}
@keyframes qqShimmer{from{background-position:130% 0}to{background-position:-30% 0}}
.cgimg figcaption{left:14px;bottom:16px;border-radius:2px;background:rgba(var(--qq-c-zhu),.86);color:#fbf4e6;font-family:var(--qq-kai);letter-spacing:.18em;padding:2px 10px 2px 12px}
.cg{border-radius:2px;background:rgba(var(--qq-c-silk0),.6);font-family:var(--qq-kai)}
.cg em{color:var(--qq-zhu)}

.pill{border-radius:2px;font-family:var(--qq-kai);background:rgba(var(--qq-c-silk0),.55)}
.changes summary{font-family:var(--qq-kai)}
.changes ul{border-radius:3px;background:rgba(var(--qq-c-silk0),.6)}
.pwait span{font-family:var(--qq-brush);font-size:16px;letter-spacing:.3em}
.pwait u{background:var(--qq-ink-2);border-radius:50%}
.cur{background:var(--qq-zhu);width:2px}

/* 用户发言：手书便笺 */
.userturn{padding:6px 0 14px}
.bubble{border-radius:2px 12px 12px 12px;background:linear-gradient(135deg,rgba(var(--qq-c-dai),.11),rgba(var(--qq-c-dai),.04));border:1px solid rgba(var(--qq-c-dai),.24);
  box-shadow:0 12px 24px -22px rgba(var(--qq-c-shade),.8);font-family:var(--qq-kai);line-height:1.9;position:relative;padding:10px 16px 10px 18px}
.bubble::before{content:"";position:absolute;left:7px;top:12px;bottom:12px;width:1.5px;background:rgba(var(--qq-c-dai),.5);border-radius:2px}
.userturn .seal{background:linear-gradient(145deg,#3d7377,var(--qq-dai) 55%,#244a4d);box-shadow:inset 0 0 0 2px rgba(251,244,230,.8),inset 0 0 0 3.5px var(--qq-dai);border-radius:50%;transform:rotate(0);font-size:14px}
:host(.qq-night) .userturn .seal{background:linear-gradient(145deg,#5f948d,#3f726d);color:#f4efe2}

/* 编辑原文 */
.editbox{gap:10px;margin:6px 0 12px;padding:12px 12px 10px;border:1px solid rgba(var(--qq-c-dai),.45);border-radius:4px;background:var(--qq-silk-0);
  box-shadow:0 0 0 4px var(--qq-dai-wash),0 18px 36px -28px rgba(var(--qq-c-shade),.8);animation:qqin .3s var(--qq-ease);
  background-image:repeating-linear-gradient(90deg,transparent 0 46px,rgba(var(--qq-c-zhu),.05) 46px 47px)}
.editbox .eb-h{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--qq-ink-3);letter-spacing:.06em}
.editbox .eb-h b{font-family:var(--qq-brush);font-weight:400;font-size:18px;color:var(--qq-dai);letter-spacing:.16em}
.editbox .eb-n{margin-left:auto}
.editbox textarea{min-height:120px;max-height:calc(var(--qq-vvh,100dvh)*.5);resize:none;padding:10px 12px;border:1px solid var(--qq-line-2);border-radius:3px;background:rgba(var(--qq-c-silk1),.8);box-shadow:none;
  overflow-y:auto;overscroll-behavior:contain;font-size:max(15px,.92em);color:var(--qq-ink-1);font-family:var(--qq-kai)}
.editbox textarea:focus{outline:none;border-color:var(--qq-dai);background:var(--qq-silk-0)}
.editbox .row{align-items:center;justify-content:flex-end}
.editbox .eb-tip{margin-right:auto;font-size:12px;color:var(--qq-ink-3)}
.userturn .editbox{flex:1;order:2;min-width:0}

/* 序章题签 */
.prolog{border-radius:3px;background:rgba(var(--qq-c-silk0),.7);border:1px solid var(--qq-line-2);position:relative;
  box-shadow:inset 0 0 0 4px rgba(var(--qq-c-silk0),.7),inset 0 0 0 5px var(--qq-line),var(--qq-shadow)}
.prolog b{font-family:var(--qq-brush);font-weight:400;font-size:19px;letter-spacing:.18em}

/* 选项与内嵌界面 */
.frwrap.loading::before{content:"展 卷 中";font-family:var(--qq-brush);font-size:18px;letter-spacing:.4em;color:var(--qq-ink-3)}

/* ---------- 输入区：砚台与印 ---------- */
.composer{position:relative;border-top:0;background:linear-gradient(rgba(var(--qq-c-silk1),0),rgba(var(--qq-c-silk1),.88) 40%);padding-top:14px}
.composer::before{content:"";position:absolute;left:6%;right:6%;top:2px;height:6px;background:var(--qq-ink-1);opacity:.18}
.composer .row{padding:6px 6px 6px 8px;border:1px solid var(--qq-line-2);border-radius:4px;background:rgba(var(--qq-c-silk0),.9);
  box-shadow:inset 0 0 0 3px rgba(var(--qq-c-silk0),.9),inset 0 0 0 4px var(--qq-line),0 18px 34px -26px rgba(var(--qq-c-shade),.8);transition:border-color .25s,box-shadow .25s;align-items:center}
.composer .row:focus-within{border-color:rgba(var(--qq-c-dai),.55);box-shadow:inset 0 0 0 3px rgba(var(--qq-c-silk0),.9),inset 0 0 0 4px rgba(var(--qq-c-dai),.25),0 0 0 4px var(--qq-dai-wash),0 18px 34px -26px rgba(var(--qq-c-shade),.8)}
.composer .ta,.composer .ta:focus{border-color:transparent;background:transparent;box-shadow:none}
.composer .ta{padding:9px 10px;min-height:42px;font-family:var(--qq-kai);letter-spacing:.04em}
.composer .ta::placeholder{color:var(--qq-ink-4);letter-spacing:.12em}
.composer .btn{height:42px;border-radius:3px;font-family:var(--qq-kai)}
.composer .btn.lab{border-color:transparent;background:transparent;color:var(--qq-ink-3);padding:0 10px;letter-spacing:.14em}
.composer .btn.lab:hover{background:var(--qq-dai-wash);color:var(--qq-dai)}
.btn.pri{position:relative;font-family:var(--qq-brush)!important;font-size:20px;letter-spacing:.18em;padding:0 14px 0 18px;border-radius:4px;border:0;
  background:linear-gradient(145deg,#bb4231,var(--qq-zhu) 55%,#86271e);color:#fbf4e6;
  box-shadow:inset 0 0 0 2px rgba(251,244,230,.75),inset 0 0 0 3.5px rgba(128,38,31,.9),0 10px 20px -12px rgba(var(--qq-c-zhu),.9);transform:rotate(-1.2deg);transition:transform .2s var(--qq-ease),filter .2s}
.btn.pri:hover{background:linear-gradient(145deg,#c34a38,#a9342a 55%,#7c241c);color:#fff;transform:rotate(0) scale(1.03)}
.btn.pri:active{transform:rotate(0) scale(.97)}
.btn.pri.stop{background:linear-gradient(145deg,#3c4442,#262c2b);box-shadow:inset 0 0 0 2px rgba(251,244,230,.5),inset 0 0 0 3.5px #1a1f1e,0 10px 20px -12px rgba(0,0,0,.8)}
.btn{border-radius:3px;font-family:var(--qq-kai)}
.hint{padding:0 8px;font-family:var(--qq-kai);letter-spacing:.06em}

/* ---------- 侧栏：卷轴 ---------- */
.dock{border-left:0;background:linear-gradient(90deg,rgba(var(--qq-c-silk2),.55),rgba(var(--qq-c-silk1),.82) 18px);
  box-shadow:-1px 0 0 var(--qq-line-2),-22px 0 40px -34px rgba(var(--qq-c-shade),.8)}
.dock::before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;z-index:2;pointer-events:none;
  background:linear-gradient(90deg,rgba(var(--qq-c-jin),.55),rgba(var(--qq-c-jin),.15));opacity:.8}
.tabs{border-bottom:1px solid var(--qq-line);padding:2px 12px 0;gap:2px}
.tab{font-family:var(--qq-kai);font-size:15.5px;letter-spacing:.22em;padding:13px 12px 12px}
.tab[aria-selected=true]{color:var(--qq-zhu)}
.tab::after{left:8px;right:8px;bottom:0;height:6px;background:var(--qq-zhu);border-radius:0;opacity:.85}
.vcard{border-radius:3px;background:rgba(var(--qq-c-silk0),.6);box-shadow:inset 0 0 0 3px rgba(var(--qq-c-silk0),.6),inset 0 0 0 4px var(--qq-line),var(--qq-shadow)}
.vh{font-family:var(--qq-brush);font-size:19px;letter-spacing:.14em}
.vh small{font-family:var(--qq-kai)}
.sm{border-radius:3px;font-family:var(--qq-kai);letter-spacing:.06em;background:rgba(var(--qq-c-silk0),.8)}
.sm.pri{background:var(--qq-dai);border-color:var(--qq-dai);color:var(--qq-on)}
.vtool input,.vtool select{border-radius:3px;background:rgba(var(--qq-c-silk0),.85)}
.wbe{border-radius:3px;background:rgba(var(--qq-c-silk0),.6)}
.wb-seg button{border-radius:2px;font-family:var(--qq-kai)}
.wb-ed{background:var(--qq-silk-0)}
.wb-ed header{font-family:var(--qq-kai)}
.wb-form input,.wb-form select,.wb-form textarea{border-radius:3px}
.tg{border-radius:2px}
.sw{border-radius:3px}
.sw::after{border-radius:2px}
.ovnote{font-family:var(--qq-kai)}

@media (min-width:861px){.dock{position:relative}}

/* ---------- 卷首覆盖层 ---------- */
.cover{background:radial-gradient(900px 520px at 85% -10%,var(--qq-moon),transparent 62%),linear-gradient(180deg,var(--qq-silk-0),var(--qq-silk-1))}
.cover-bar{position:relative;background:rgba(var(--qq-c-silk0),.72);border-bottom:0}
.cover-bar::after{content:"";position:absolute;left:2%;right:2%;bottom:-3px;height:6px;background:var(--qq-ink-1);opacity:.32;pointer-events:none}
.cover-bar .ttl{font-family:var(--qq-brush);font-size:19px;letter-spacing:.24em;color:var(--qq-ink-1)}

/* ---------- 浮层 ---------- */
.toast{border-radius:3px;background:rgba(var(--qq-c-ink2),.92);color:var(--qq-silk-0);font-family:var(--qq-kai);letter-spacing:.12em;padding:9px 22px;
  box-shadow:0 16px 34px -16px rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.08)}
:host(.qq-night) .toast{background:rgba(231,227,214,.94);color:#13181d}
.dialog{background:rgba(20,24,24,.34);-webkit-backdrop-filter:blur(1.5px);backdrop-filter:blur(1.5px)}
.dialog .box{border-radius:3px;padding:24px 24px 16px;position:relative;
  background:repeating-linear-gradient(90deg,transparent 0 38px,rgba(var(--qq-c-zhu),.06) 38px 39px),var(--qq-silk-0);
  box-shadow:inset 0 0 0 4px var(--qq-silk-0),inset 0 0 0 5px rgba(var(--qq-c-zhu),.3),0 30px 60px -30px rgba(0,0,0,.65)}
.dialog .box p{font-family:var(--qq-kai);letter-spacing:.05em;font-size:15.5px}
.lightbox{background:rgba(14,17,17,.9)}
.lightbox img{border-radius:2px;box-shadow:0 0 0 8px rgba(251,248,240,.92),0 30px 80px rgba(0,0,0,.7)}

/* ---------- 滚动条 ---------- */
.scroll,.panel,.cover-stage,.wb-list,.wb-form,.menu,.rsn-b{scrollbar-width:thin;scrollbar-color:var(--qq-line-2) transparent}
.scroll::-webkit-scrollbar,.panel::-webkit-scrollbar,.cover-stage::-webkit-scrollbar,.wb-list::-webkit-scrollbar,.wb-form::-webkit-scrollbar{width:7px;height:7px}
.scroll::-webkit-scrollbar-thumb,.panel::-webkit-scrollbar-thumb,.cover-stage::-webkit-scrollbar-thumb,.wb-list::-webkit-scrollbar-thumb,.wb-form::-webkit-scrollbar-thumb{background:var(--qq-line-2);border-radius:8px;border:2px solid transparent;background-clip:padding-box}

/* ---------- 手机 ---------- */
.mnav{background:rgba(var(--qq-c-silk0),.94);border-top:1px solid var(--qq-line);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
@media (max-width:860px){
  .top{padding:8px 10px 10px;padding-top:max(8px,env(safe-area-inset-top))}
  .brand b{font-size:22px}
  .seal{width:30px;height:30px;font-size:17px}
  .mchips{padding:6px 12px 0}
  .mchips .chip{font-size:12px;letter-spacing:.04em}
  .scroll{padding:22px 16px 8px}
  .turn-h{margin:12px 0 14px;gap:10px}
  .turn-h .no{font-size:23px}
  .acts{row-gap:6px}
  .acts button{height:32px;min-width:32px}
  .acts .swc{height:32px}
  .acts .swc button{height:28px;min-width:30px}
  .body{letter-spacing:.02em;line-height:2}
  .composer{padding:10px 10px 8px}
  .composer .row{padding:4px 4px 4px 6px;gap:4px}
  .composer .btn{height:40px}
  .btn.pri{font-size:19px;min-width:70px}
  .editbox{padding:10px 10px 8px;margin:4px 0 10px}
  .editbox textarea{font-size:16px}
  .editbox .eb-tip{display:none}
  .cover-bar{gap:6px;padding-left:10px;padding-right:10px}
  .cover-bar .ttl{font-size:16px;letter-spacing:.14em}
  .mnav button{font-family:var(--qq-kai);letter-spacing:.1em;min-height:54px;padding:6px 0 4px;gap:2px}
  .mnav .g{font-family:var(--qq-brush);font-size:21px;width:32px;height:30px;display:grid;place-items:center;border-radius:4px;line-height:1;transition:background .25s,color .25s,transform .3s var(--qq-ease)}
  .mnav button[aria-selected=true] .g{background:var(--qq-zhu);color:#fbf4e6;transform:rotate(-4deg);box-shadow:inset 0 0 0 1.5px rgba(251,244,230,.7),0 6px 12px -8px rgba(var(--qq-c-zhu),.9)}
  .mnav button[aria-selected=true]{color:var(--qq-zhu)}
  .dock{background:var(--qq-silk-1)}
  .dock::before{display:none}
  .scenery svg.hills{height:32%}
  .scenery .moon{top:-24px;right:4%;width:110px}
  .scenery svg.birds{right:30%;top:8px;width:70px}
  .scenery .mist.m3{display:none}
}
@media (prefers-reduced-motion:reduce){.scenery .mist,.scenery .petal,.scenery svg.birds{animation:none!important}.scenery .petal{display:none}}
/* 手机打字时（键盘已弹出）收起底部导航，高度让给正文与输入框 */
:host(.qq-typing) .mnav{display:none!important}
/* 正文里的心声等按酒馆主题色（SmartTheme）调和配色；前端有自己的昼夜底色，这里改成跟前端走 */
.app{--SmartThemeBodyColor:var(--qq-ink-1);--SmartThemeBlurTintColor:rgba(var(--qq-c-silk0,251,248,240),.7)}
`;
  const AV_FALLBACK = {"陆希微": "https://i.postimg.cc/50dxVLWt/NAI-1779545125459.png", "东方珏": "https://i.postimg.cc/65wNzBtC/NAI-1779533945301.png", "江离": "https://i.postimg.cc/YCHfhyNG/NAI-1779541059833.png", "赵泠汐": "https://i.postimg.cc/4dzShh7k/NAI-1779535267106.png", "沈玉棠": "https://i.postimg.cc/0N7T74h5/NAI-1779546532702.png", "长孙燕": "https://i.postimg.cc/SKb5QrRP/NAI-1779547857681.png", "赵徽柔": "https://i.postimg.cc/g2sSdW9h/NAI-1779548207688.png", "桃儿": "https://i.postimg.cc/BbZbrH2B/NAI-1779548436254.png", "赵令仪": "https://i.postimg.cc/SKvpS80d/NAI-1779548731311.png", "沈若萱": "https://i.postimg.cc/652tyM6v/NAI-1779548594022.png", "霍青棠": "https://i.postimg.cc/SxPccm7p/NAI-1780842878114.png", "耶律明珠": "https://i.postimg.cc/m2hj0pD2/NAI-1780841339015.png", "塔丽雅": "https://i.postimg.cc/5y0YQvCL/NAI-1780840372134.png", "赵莺时": "https://i.postimg.cc/BQTQPSYy/NAI-1782833468188.png", "沈栖迟": "https://i.postimg.cc/QNSMR8Wh/4628fb34-1cb6-4972-8b57-9a5f0e4fce34.png", "白羽": "https://i.postimg.cc/Njh3N3Zr/NAI-1783864039884.png", "辛九灵": "https://i.postimg.cc/RCTxhHvh/NAI-1785765292742.png", "云晚岫": "https://i.postimg.cc/1z7BG2qm/NAI-1785867576934.png", "白清辞": "https://i.postimg.cc/PxMcNVNb/NAI-1786001445594.png", "白小狸": "https://i.postimg.cc/fLkHQWv6/22-25-57-1595092864.png"};

  const VERSION = '1.2.3-qq.1';
  const W = window;
  const P = window.parent;
  const PD = P.document;
  const HOST_ID = 'qq-fe-host';
  const RESTORE_ID = 'qq-fe-restore';
  const PSTYLE_ID = 'qq-fe-pstyle';
  const LS_KEY = 'qq_fe_settings_v1';
  const THEME_KEY = 'qq_shell_theme';
  const BTN_NAME = '卿卿前端';
  const MOBILE_Q = '(max-width:860px)';

  try { if (P.__QQ_FE__ && typeof P.__QQ_FE__.destroy === 'function') P.__QQ_FE__.destroy(); } catch (e) { /* 旧实例已失效 */ }

  /* ================================================================ */
  /* 基础工具                                                          */
  /* ================================================================ */
  let dead = false;
  const cleanups = [];
  const later = (fn, ms) => P.setTimeout(() => { if (!dead) fn(); }, ms || 0);
  const frame = fn => P.requestAnimationFrame(() => { if (!dead) fn(); });
  const sleep = ms => new Promise(r => P.setTimeout(r, ms));
  const clone = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  const deep = o => { const _ = W._ || P._; return _ && _.cloneDeep ? _.cloneDeep(o) : clone(o); };
  const isMobile = () => P.matchMedia(MOBILE_Q).matches;
  /* 界面当前实际可用的高度（键盘弹出后会变小），未知时取窗口高度 */
  const visH = () => {
    const v = hostEl ? parseFloat(hostEl.style.getPropertyValue('--qq-vvh')) : 0;
    return v > 0 ? v : P.innerHeight;
  };
  const lodash = () => W._ || P._;

  function th(name) {
    if (typeof W[name] === 'function') return W[name];
    const hosts = [W.TavernHelper, P.TavernHelper];
    for (const h of hosts) if (h && typeof h[name] === 'function') return h[name].bind(h);
    return null;
  }
  function ctx() {
    try { return P.SillyTavern.getContext(); } catch (e) { return W.SillyTavern || {}; }
  }
  function chatArr() { const c = ctx(); return Array.isArray(c.chat) ? c.chat : []; }
  function chatId() { try { return ctx().getCurrentChatId?.() || ctx().chatId || ''; } catch (e) { return ''; } }
  function charData() {
    const c = ctx();
    const ch = c.characters && c.characterId !== undefined ? c.characters[c.characterId] : null;
    return ch ? (ch.data || ch) : null;
  }
  function roleOf(m) {
    if (!m) return '';
    if (m.is_user) return 'user';
    if (m.extra && m.extra.type === 'narrator') return 'system';
    return 'assistant';
  }
  function hash(s) {
    s = String(s);
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36) + ':' + s.length;
  }
  /* 实体在运行时拼出来，源码里不留 &…; 字面量（宿主若对内容再反转义一次也不会把字符串解坏） */
  const ENT = n => String.fromCharCode(38) + n + ';';
  const ESC_MAP = { '&': ENT('amp'), '<': ENT('lt'), '>': ENT('gt'), '"': ENT('quot'), "'": ENT('#39') };
  const QUOT = ENT('quot');
  const RE_QUOT = new RegExp(QUOT + '([^\\n]{1,300}?)' + QUOT, 'g');
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ESC_MAP[c]);
  }
  const DIG = '零一二三四五六七八九';
  function cn(n) {
    n = Math.floor(Number(n) || 0);
    if (n < 10) return DIG[n];
    if (n < 20) return '十' + (n % 10 ? DIG[n % 10] : '');
    if (n < 100) return DIG[Math.floor(n / 10)] + '十' + (n % 10 ? DIG[n % 10] : '');
    if (n < 1000) {
      const b = Math.floor(n / 100), r = n % 100;
      if (!r) return DIG[b] + '百';
      if (r < 10) return DIG[b] + '百零' + DIG[r];
      return DIG[b] + '百' + (r < 20 ? '一' : '') + cn(r);
    }
    return String(n);
  }
  const monthCn = m => ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'][m] || String(m);
  function dayCn(d) {
    d = Number(d) || 1;
    if (d <= 10) return '初' + (d === 10 ? '十' : DIG[d]);
    if (d < 20) return '十' + DIG[d - 10];
    if (d === 20) return '二十';
    if (d < 30) return '廿' + DIG[d - 20];
    return d === 30 ? '三十' : String(d);
  }
  function unescPipes(s) { return String(s).replace(/\\\|/g, '|'); }

  /* 在父页面文档里创建元素 */
  function h(tag, props) {
    const el = PD.createElement(tag);
    props = props || {};
    for (const k of Object.keys(props)) {
      const v = props[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (let i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, k) {
    if (k === undefined || k === null || k === false) return;
    if (Array.isArray(k)) { k.forEach(x => add(el, x)); return; }
    el.appendChild(typeof k === 'string' || typeof k === 'number' ? PD.createTextNode(String(k)) : k);
  }
  function htmlFrag(html) { const t = PD.createElement('template'); t.innerHTML = html; return t.content; }
  function listen(target, type, fn, opt) {
    target.addEventListener(type, fn, opt);
    cleanups.push(() => { try { target.removeEventListener(type, fn, opt); } catch (e) { /* 目标已销毁 */ } });
  }
  function onTavern(type, fn) {
    const eon = th('eventOn');
    if (!eon || !type) return;
    eon(type, fn);
    cleanups.push(() => { try { th('eventRemoveListener')?.(type, fn); } catch (e) { /* 脚本已卸载 */ } });
  }

  /* ================================================================ */
  /* 设置                                                              */
  /* ================================================================ */
  const settings = Object.assign({
    enabled: true, fs: 17, cg: true, enterSend: null, dock: true, limit: 40, webfont: true, scenery: true,
  }, (() => { try { return JSON.parse(P.localStorage.getItem(LS_KEY) || '{}'); } catch (e) { return {}; } })());
  if (settings.enterSend === null) settings.enterSend = !isMobile();
  function saveSettings() { try { P.localStorage.setItem(LS_KEY, JSON.stringify(settings)); } catch (e) { /* 隐私模式 */ } }

  /* ================================================================ */
  /* 正则与界面模板（运行时读取本卡正则）                               */
  /* ================================================================ */
  const RX = {};
  function toRegex(src) {
    const m = String(src).match(/^\/([\s\S]*)\/([dgimsuy]*)$/);
    try { return m ? new RegExp(m[1], m[2].replace('g', '')) : new RegExp(String(src).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); } catch (e) { return null; }
  }
  function loadRegexes() {
    for (const k of Object.keys(RX)) delete RX[k];
    let list = charData()?.extensions?.regex_scripts;
    if (!Array.isArray(list)) {
      try {
        list = (th('getTavernRegexes')?.({ scope: 'character' }) || []).map(r => ({
          scriptName: r.script_name, findRegex: r.find_regex, replaceString: r.replace_string, disabled: !r.enabled,
          promptOnly: r.destination ? !r.destination.display : false, maxDepth: r.max_depth,
        }));
      } catch (e) { list = []; }
    }
    const kinds = [
      ['intro', f => f.includes('【开场介绍】')],
      ['setup', f => f.includes('【自选开场】')],
      ['overview', f => f.includes('map_display')],
      ['options', f => f.includes('reply_options')],
      ['forge', f => f.includes('forge_result')],
      ['battle', f => f.includes('battle_init')],
      ['hx', f => f.includes('[HX') || f.includes('HX\\|')],
    ];
    for (const r of list) {
      if (!r || r.disabled || r.promptOnly) continue;
      const f = String(r.findRegex || '');
      for (const [k, test] of kinds) {
        if (!RX[k] && test(f)) {
          RX[k] = { name: r.scriptName, find: f, re: toRegex(f), rep: String(r.replaceString || ''), maxDepth: r.maxDepth == null ? null : Number(r.maxDepth) };
          break;
        }
      }
    }
  }
  function frameHtml(kind, text) {
    const r = RX[kind];
    if (!r) return null;
    const field=['overview','options','forge','battle'].includes(kind);
    if(field){
      const payload=esc(String(text||''));
      return r.rep.replace(/\$(\d+)|\{\{match\}\}/g,(s,n)=>n==='1'?payload:'');
    }
    return r.rep;
  }

  /* 预设 / 全局正则：正文交给酒馆自己的正则引擎再过一遍（「仅格式显示」类），顺序、深度、宏、预设授权都与原生一致 */
  const XR = { sig: '', depthy: false, warned: false };
  /* 只用于判断是否需要重绘：正则改了、换了预设，签名就会变 */
  function xrSig() {
    const c = ctx();
    let g = [], p = [];
    try { g = c.extensionSettings?.regex || []; } catch (e) { /* 无全局正则 */ }
    try { p = c.getPresetManager?.()?.readPresetExtensionField?.({ path: 'regex_scripts' }) || []; } catch (e) { /* 旧版酒馆没有预设正则 */ }
    const list = [].concat(g, p).filter(r => r && !r.disabled && r.markdownOnly);
    XR.depthy = list.some(r => Number(r.minDepth) > 0 || (r.maxDepth != null && Number(r.maxDepth) >= 0));
    XR.sig = list.length ? hash(JSON.stringify(list.map(r => [r.id, r.findRegex, r.replaceString, r.placement, r.minDepth, r.maxDepth, r.trimStrings, r.substituteRegex]))) : '';
    return XR.sig;
  }
  /* 前端自己画的标记（心声、CG 插图）先藏起来，免得本卡正则在这里再替换一次 */
  const RE_KEEP = /\[HX\|[^\]\r\n]*\]|[（(]\s*(?:\[[^\]\r\n]+\]\s*)+[)）]/g;
  function hostRegex(text, source, depth) {
    const s = String(text || '');
    if (!s) return s;
    const fmt = th('formatAsTavernRegexedString');
    if (!fmt) {
      if (!XR.warned) { XR.warned = true; console.warn('[卿卿前端] 酒馆助手缺少 formatAsTavernRegexedString，预设 / 全局正则不会作用于前端正文'); }
      return s;
    }
    const kept = [];
    const masked = s.replace(RE_KEEP, x => '\uE000' + (kept.push(x) - 1) + '\uE001');
    let out;
    try { out = fmt(masked, source, 'display', typeof depth === 'number' ? { depth } : {}); } catch (e) { console.warn('[卿卿前端] 正则处理失败', e); return s; }
    return String(out == null ? masked : out).replace(/\uE000(\d+)\uE001/g, (x, k) => (kept[+k] != null ? kept[+k] : x));
  }
  /* 与酒馆一致：隐藏楼层不跑显示正则，也不计入深度 */
  function rxOf(i) {
    const chat = chatArr();
    const m = chat[i];
    if (!m || m.is_system) return null;
    let depth = 0;
    for (let k = i + 1; k < chat.length; k++) if (!chat[k].is_system) depth++;
    const r = roleOf(m);
    return { source: r === 'user' ? 'user_input' : r === 'system' ? 'slash_command' : 'ai_output', depth };
  }

  /* 头像：取自「心声」正则里的样式，再补上内置表 */
  const AV = Object.assign({}, AV_FALLBACK);
  let HX_CSS = CSS_HX_FALLBACK;
  function loadHxStyle() {
    const rep = RX.hx ? RX.hx.rep : '';
    const m = rep.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
    if (m) HX_CSS = m[1] + '\nspan.hx .hx-bb:empty{display:none !important}';
    const re = /data-char="([^"]+)"\]\s*\.hx-av\s*\{\s*background-image:\s*url\(([^)]+)\)/g;
    let x;
    while ((x = re.exec(HX_CSS))) AV[x[1]] = x[2].replace(/^['"]|['"]$/g, '');
  }

  /*
   * CG：与本卡「cg脚本」规则一致——分类按 tagIds 取标签名，标签比较前去空白、转小写；
   * 严格 / 模糊匹配、全部 / 第一张 / 随机插入都照它的设置；同一楼的同一位置随机选中后在本次会话里保持不变
   */
  const CG = { classes: [], width: 560, on: false, mode: 'all', match: 'strict', picks: new Map(), sig: '', from: '' };
  const cgKey = v => String(v || '').replace(/\s+/g, '').toLowerCase();
  const cgKeys = list => Array.from(new Set(list.map(cgKey).filter(Boolean)));
  /* 展开脚本文件夹；停用的文件夹整个跳过（与酒馆助手一致） */
  function flatScripts(list, out) {
    for (const x of Array.isArray(list) ? list : []) {
      if (!x || typeof x !== 'object') continue;
      if (x.type === 'folder' || Array.isArray(x.scripts)) { if (x.enabled !== false) flatScripts(x.scripts, out); continue; }
      out.push(x);
    }
    return out;
  }
  /*
   * 「cg脚本」可能装在三处：角色卡脚本、预设脚本、全局脚本（单独导入的老版 cg 脚本通常在全局）。
   * 优先用酒馆助手的 getScriptTrees 读取，旧版酒馆助手直接读设置里的脚本列表
   */
  function scriptSources() {
    const c = ctx();
    const ext = charData()?.extensions || {};
    const es = c.extensionSettings || {};
    const thSet = es.tavern_helper || {};
    const old = es.TavernHelper || {};
    const gt = th('getScriptTrees');
    const read = (type, fallback) => {
      if (gt) { try { const r = gt({ type }); if (Array.isArray(r)) return r; } catch (e) { /* 该类型不可用 */ } }
      try { return fallback() || []; } catch (e) { return []; }
    };
    const globalOn = !(thSet.script && thSet.script.enabled && thSet.script.enabled.global === false);
    return [
      { from: '角色卡', list: flatScripts(read('character', () => (ext.tavern_helper && ext.tavern_helper.scripts) || ext.TavernHelper_scripts), []) },
      { from: '预设', list: flatScripts(read('preset', () => c.getPresetManager?.()?.readPresetExtensionField?.({ path: 'tavern_helper.scripts' })), []) },
      { from: '全局', list: globalOn ? flatScripts(read('global', () => (thSet.script && thSet.script.scripts) || (old.script && (old.script.scriptsRepository || old.script.scripts)) || old.scriptsRepository), []) : [] },
    ];
  }
  /* cg脚本的设置存在脚本变量（即脚本的 data）里，面板里改过的以变量为准；导入时没带 data 的老脚本只能从变量里读 */
  function cgData(s) {
    try { const v = th('getVariables')?.({ type: 'script', script_id: s.id }); if (v && Array.isArray(v.classes)) return v; } catch (e) { /* 旧版酒馆助手 */ }
    return s.data && Array.isArray(s.data.classes) ? s.data : null;
  }
  const isCgScript = s => !!s && ((s.data && Array.isArray(s.data.classes)) || /cg-helper-root|\[CG脚本\]/.test(String(s.content || '')));
  function loadCg() {
    CG.classes = []; CG.on = false; CG.from = '';
    const sources = scriptSources();
    let s = null, d = null;
    /* 同一处有多个时取最后一个（与旧逻辑一致）；角色卡 → 预设 → 全局 依次找第一个有分类数据的 */
    for (const src of sources) {
      const cands = src.list.filter(x => x.enabled !== false && isCgScript(x)).reverse();
      for (const x of cands) { const dd = cgData(x); if (dd) { s = x; d = dd; CG.from = src.from; break; } }
      if (s) break;
    }
    try {
      const all = [].concat(...sources.map(x => x.list));
      const pd = all.find(x => x && x.data && Array.isArray(x.data.characters));
      if (pd) for (const c of pd.data.characters) if (c && c.name && c.image && !AV[c.name]) AV[c.name] = c.image;
    } catch (e) { /* 图鉴数据缺失 */ }
    if (!s) { CG.sig = ''; return; }
    CG.on = d.enabled !== false && d.autoInsert !== false;
    CG.width = Number.isFinite(Number(d.imageWidth)) ? Math.min(1200, Math.max(160, Number(d.imageWidth))) : 560;
    CG.mode = d.insertMode === 'first' || d.insertMode === 'random' ? d.insertMode : 'all';
    CG.match = d.matchMode === 'fuzzy' ? 'fuzzy' : 'strict';
    const names = new Map((Array.isArray(d.tags) ? d.tags : []).map(t => [String(t && t.id), String(t && t.name || '').trim()]));
    for (const c of d.classes) {
      const links = c && Array.isArray(c.links) ? c.links.map(x => String(x).trim()).filter(Boolean) : [];
      if (!links.length || !Array.isArray(c.tagIds) || !c.tagIds.length) continue;
      const keys = cgKeys(c.tagIds.map(id => names.get(String(id))).filter(Boolean));
      if (keys.length) CG.classes.push({ id: String(c.id || c.name), keys, sk: keys.slice().sort().join('|'), links });
    }
    /* 分类或设置变了，含 CG 的楼层需要重绘 */
    CG.sig = hash(JSON.stringify([CG.on, CG.width, CG.mode, CG.match, CG.classes.map(c => [c.id, c.sk, c.links])]));
  }
  /* 生成结束、重新打开前端时重读一次：在 cg脚本面板里改过分类不用刷新页面 */
  function refreshCg() {
    const before = CG.sig;
    loadCg();
    if (CG.sig !== before) Story.renderSoon(30);
  }
  /* 模糊匹配的打分与排序照搬「cg脚本」：命中数多者优先，其次命中位置靠前、标签顺序吻合、覆盖率高 */
  function cgFuzzy(c, bk) {
    const bi = [], ci = [];
    bk.forEach((k, i) => { const j = c.keys.indexOf(k); if (j !== -1) { bi.push(i); ci.push(j); } });
    if (!bi.length) return null;
    return [bi.length, -bi[0], bi.reduce((s, i) => s + bk.length - i, 0), ci.reduce((s, j) => s + c.keys.length - j, 0), bi.length / Math.max(1, c.keys.length)];
  }
  function cgMatches(tags) {
    const bk = cgKeys(tags);
    if (!bk.length) return [];
    if (CG.match === 'strict') { const sk = bk.slice().sort().join('|'); return CG.classes.filter(c => c.sk === sk); }
    return CG.classes.map((c, i) => ({ c, i, s: cgFuzzy(c, bk) })).filter(x => x.s)
      .sort((a, b) => { for (let k = 0; k < 5; k++) if (a.s[k] !== b.s[k]) return b.s[k] - a.s[k]; return a.i - b.i; })
      .map(x => x.c);
  }
  function cgPick(key, n) {
    let i = CG.picks.get(key);
    if (!(i < n)) { i = Math.floor(Math.random() * n); CG.picks.set(key, i); }
    return i;
  }

  /* ================================================================ */
  /* 内嵌界面（iframe）宿主：注入酒馆助手接口                           */
  /* ================================================================ */
  /*
   * 与酒馆助手的楼层 iframe 完全同构（参照 JS-Slash-Runner src/panel/render/iframe.ts 与 src/iframe/*.js）：
   * - iframe id 形如 TH-message--<楼层>--<序号>，酒馆助手据此判定「楼层界面」并给出当前楼层号
   * - 接口由 TavernHelper 与 TavernHelper._bind（绑定到该 iframe 的 window）注入，getAllVariables 因而包含楼层变量
   * - 同样的基础样式、第三方库、--TH-viewport-height 与高度自适应；正文放进 <body>
   */
  const TH_THIRD_PARTY = `<link rel="stylesheet" href="https://testingcf.jsdelivr.net/npm/@fortawesome/fontawesome-free/css/all.min.css" />`;
  /* 与酒馆助手 adjust_iframe_height.js 相同：按 body.scrollHeight 撑开 iframe */
  const TH_ADJUST_HEIGHT = `<script>(function(){var s=false;function m(){s=false;try{var b=document.body;if(!b)return;var h=b.scrollHeight;if(!isFinite(h)||h<=0)return;frameElement.style.height=h+"px"}catch(e){}}
function p(){if(s)return;s=true;requestAnimationFrame(m)}function o(){if(!document.body)return;new ResizeObserver(p).observe(document.body)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){p();o()});else{p();o()}})();<\/script>`;
  let frameSerial = 0;

  /* 网络字体：霞鹜文楷（正文）与马善政毛笔楷书（标题）；走 jsDelivr，按字符分片加载 */
  const FONT_URLS = [
    'https://testingcf.jsdelivr.net/npm/lxgw-wenkai-screen-webfont/lxgwwenkaiscreen.css',
    'https://testingcf.jsdelivr.net/npm/@fontsource/ma-shan-zheng/index.css',
  ];
  const FONT_LINK_ID = 'qq-fe-font-';
  /* 内嵌界面显示之后再挂字体：外链样式表放在 <head> 里会挡住解析，CDN 卡住时整个界面出不来 */
  function addFrameFonts(f) {
    if (!settings.webfont) return;
    try {
      const d = f.contentDocument;
      if (!d || !d.head) return;
      FONT_URLS.forEach((u, i) => {
        if (d.getElementById(FONT_LINK_ID + i)) return;
        const l = d.createElement('link');
        l.id = FONT_LINK_ID + i;
        l.rel = 'stylesheet';
        l.href = u;
        d.head.appendChild(l);
      });
    } catch (e) { /* 跨域或已销毁 */ }
  }
  function loadFonts() {
    if (!settings.webfont) return;
    FONT_URLS.forEach((u, i) => {
      if (PD.getElementById(FONT_LINK_ID + i)) return;
      const l = PD.createElement('link');
      l.id = FONT_LINK_ID + i;
      l.rel = 'stylesheet';
      l.href = u;
      PD.head.appendChild(l);
    });
  }
  /* 内嵌界面共用前端配色：总览等界面直接读 --qq-* 变量；开场介绍、自选开场只换字体 */
  function frameSkin() {
    const t = CSS_TOKENS.replace(':host(.qq-night){', 'html.qq-night:root{').replace(':host{', 'html:root{');
    return t + '\nhtml:root{--kai:var(--qq-kai)}\nhtml body #prologue-root{--f-kai:var(--qq-kai);--f-brush:var(--qq-brush)}\nhtml body .jy-seal{display:block!important;text-align:center;white-space:normal!important;overflow:hidden}';
  }

  function resolveRef(ref) {
    if (typeof ref === 'number') return ref;
    const chat = chatArr();
    if (ref === 'lastAI') {
      for (let i = chat.length - 1; i >= 0; i--) if (!chat[i].is_system && roleOf(chat[i]) === 'assistant') return i;
      return 0;
    }
    return Math.max(0, chat.length - 1);
  }

  const API = {
    refreshOverview(){ Overview.stamp='';Overview.invalidate(250); },
    async stageItem(raw){
      const owner=chatId();Dock.open('cp');
      for(let i=0;i<70;i++){
        if(chatId()!==owner||dead)throw Error('聊天已变化');
        const w=Overview.frame?.contentWindow;
        if(w?.CultivationPanel?.store?.ready&&w.__qqImportDraft){w.__qqImportDraft(raw);return}
        await new Promise(r=>P.setTimeout(r,100));
      }
      throw Error('修炼面板未就绪，请复制后录入');
    },
    /* 等价于酒馆助手 predefine.js，另外接管少数需要与前端联动的接口 */
    install(win) {
      const TH = P.TavernHelper || W.TavernHelper;
      try { win._ = P._ || W._; } catch (e) { /* 只读 */ }
      for (const k of ['EjsTemplate', 'TavernHelper', 'YAML', 'showdown', 'toastr', 'z']) if (P[k] !== undefined) win[k] = P[k];
      if (TH) {
        for (const k of Object.keys(TH)) if (k !== '_bind') win[k] = TH[k];
        const bind = TH._bind || {};
        for (const k of Object.keys(bind)) if (typeof bind[k] === 'function') win[k.replace('_', '')] = bind[k].bind(win);
      }
      try {
        Object.defineProperty(win, 'SillyTavern', {
          configurable: true,
          get: () => {
            const ST = P.SillyTavern;
            const getContext = () => Object.assign({}, ST.getContext(), win._th_impl && win._th_impl.writeExtensionField ? { writeExtensionField: win._th_impl.writeExtensionField } : {});
            return Object.assign(getContext(), { getContext });
          },
        });
      } catch (e) { /* 已定义 */ }
      try { Object.defineProperty(win, 'Mvu', { configurable: true, get: () => P.Mvu || W.Mvu, set: () => { /* 与酒馆助手一致 */ } }); } catch (e) { /* 已定义 */ }
      win.addEventListener('pagehide', () => { try { win.eventClearAll && win.eventClearAll(); } catch (e) { /* 忽略 */ } });
      /* 前端联动 */
      const nativeSlash = win.triggerSlash;
      win.triggerSlash = cmd => API.slash(cmd, nativeSlash);
      const nativeSet = win.setChatMessages;
      win.setChatMessages = (list, opt) => API.setChat(list, opt, nativeSet);
      win.alert = msg => { if (!/已取消切换/.test(String(msg))) UI.toast(String(msg)); };
      try { win.document.documentElement.style.setProperty('--TH-viewport-height', P.innerHeight + 'px'); } catch (e) { /* 文档未就绪 */ }
      if (isNight()) { try { win.document.documentElement.classList.add('qq-night'); } catch (e) { /* 忽略 */ } }
    },
    slash(cmd, native) {
      const s = String(cmd == null ? '' : cmd);
      const m = s.match(/^\s*\/setinput\s+([\s\S]*)$/);
      if (m && !/\|\s*\//.test(m[1].replace(/\\\|/g, ''))) { Compose.set(unescPipes(m[1])); return Promise.resolve(''); }
      const f = native || th('triggerSlash');
      return f ? f(s) : Promise.reject(new Error('triggerSlash 不可用'));
    },
    async setChat(list, opt, native) {
      const f = native || th('setChatMessages');
      if (!f) throw new Error('setChatMessages 不可用');
      const touchesFirst = Array.isArray(list) && list.some(x => x && x.message_id === 0 && x.swipe_id !== undefined);
      if (touchesFirst && chatArr().length > 1) {
        const ok = await UI.confirm('当前聊天已有 ' + (chatArr().length - 1) + ' 楼剧情。\n切换开场白只会改变第 0 楼，后续剧情不会随之改变，建议新开聊天后再选。\n仍要切换吗？', '仍然切换');
        if (!ok) throw new Error('已取消切换');
      }
      if (touchesFirst) Cover.expectSwitch();
      const r = await f(list, opt);
      later(() => { Story.render(); if (touchesFirst && Cover.review) Cover.close(); }, 60);
      return r;
    },
  };

  /* 与酒馆助手 replaceVhInContent 相同：只把 min-height 里的 vh 换成酒馆窗口高度 */
  function replaceVh(content) {
    const conv = v => v.replace(/(\d+(?:\.\d+)?)vh\b/gi, (m, n) => {
      const x = parseFloat(n);
      if (!isFinite(x)) return m;
      return x === 100 ? 'var(--TH-viewport-height)' : 'calc(var(--TH-viewport-height) * ' + (x / 100) + ')';
    });
    if (!/min-height\s*:\s*[^;{}]*\d+(?:\.\d+)?vh/i.test(content) && !/\.style\.minHeight\s*=|setProperty\s*\(\s*["']min-height/i.test(content)) return content;
    content = content.replace(/(min-height\s*:\s*)([^;{}]*?\d+(?:\.\d+)?vh)(?=\s*[;}])/gi, (m, a, b) => a + conv(b));
    content = content.replace(/(style\s*=\s*(["']))([^"']*?)(\2)/gi, (m, a, q, c, z) => (/min-height\s*:\s*[^;]*vh/i.test(c) ? a + c.replace(/(min-height\s*:\s*)([^;]*?\d+(?:\.\d+)?vh)/gi, (x, p1, p2) => p1 + conv(p2)) + z : m));
    content = content.replace(/(\.style\.minHeight\s*=\s*(["']))([\s\S]*?)(\2)/gi, (m, a, q, v, z) => (/\b\d+(?:\.\d+)?vh\b/i.test(v) ? a + conv(v) + z : m));
    content = content.replace(/(setProperty\s*\(\s*(["'])min-height\2\s*,\s*(["']))([\s\S]*?)(\3\s*\))/gi, (m, a, q1, q2, v, z) => (/\b\d+(?:\.\d+)?vh\b/i.test(v) ? a + conv(v) + z : m));
    return content;
  }
  function buildDoc(html,kind) {
    const content = replaceVh(String(html).replace(/^\s*```[\w-]*[ \t]*\r?\n?/, '').replace(/\r?\n?```\s*$/, ''));
    let avatars = '';
    try {
      const ca = th('getCharAvatarPath') && th('getCharAvatarPath')();
      if (ca) avatars = `.char_avatar,.char-avatar{background-image:url('${ca}')}`;
    } catch (e) { /* 忽略 */ }
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
*,*::before,*::after{box-sizing:border-box;}
html,body{margin:0!important;padding:0;overflow:hidden!important;overflow-x:hidden!important;max-width:100%!important;}
 html{touch-action:manipulation;-webkit-text-size-adjust:100%;text-size-adjust:100%}
 body{position:relative;overflow-wrap:break-word;overscroll-behavior-x:none}
${avatars}
</style>
<style id="qq-skin">${frameSkin()}</style>
${kind==='battle'?TH_THIRD_PARTY:''}
<script>(function(){try{var A=parent.__QQ_FE__;A&&A.api&&A.api.install(window)}catch(e){console.warn("[卿卿前端]",e)}})();<\/script>
${TH_ADJUST_HEIGHT}
</head>
<body>
${content}
</body>
</html>
`;
  }
  /* 创建内嵌界面；淡入以掩盖白屏 */
  function mountFrame(host, kind, ref, html, opts) {
    opts = opts || {};
    const id = 'TH-message--' + resolveRef(ref) + '--' + (9000 + (++frameSerial));
    const f = h('iframe', { class: 'fr', id, title: opts.title || kind, loading: 'eager', 'data-kind': kind });
    if (opts.minHeight) f.style.minHeight = opts.minHeight + 'px';
    host.classList.add('loading');
    let shown = false;
    const ready = () => {
      if (shown || dead || !f.isConnected) return;
      shown = true;
      host.classList.remove('loading');
      try { pushTheme(f); } catch (e) { /* 跨域 */ }
      try { opts.onload && opts.onload(f); } catch (e) { console.warn('[卿卿前端] 界面初始化', e); }
      addFrameFonts(f);
      later(() => f.classList.add('in'), opts.revealDelay || 60);
    };
    const isRemotePending = () => { try { return !!(f.contentDocument && f.contentDocument.documentElement.hasAttribute('data-qq-remote')); } catch (e) { return false; } };
    f.addEventListener('qq:remote-ready', ready, { once: true });
    f.addEventListener('load', () => { if (!isRemotePending()) ready(); }, { once: true });
    /*
     * 不必等 load：load 要等图片、外链脚本全部下完，图床或 CDN 慢时界面会一直隐身。
     * 文档解析完（DOMContentLoaded）就显示；若解析被卡住的外链挡住超过 4 秒，也先把已有内容显示出来
     */
    const t0 = Date.now();
    const poll = () => {
      if (shown || dead || (Date.now() - t0 > 2000 && !f.isConnected)) return;
      let d = null;
      try { d = f.contentDocument; } catch (e) { return; }
      const real = !!(d && d.getElementById('qq-skin'));
      if (real && (!isRemotePending() || Date.now() - t0 > 12000) && (d.readyState !== 'loading' || Date.now() - t0 > 4000)) { ready(); return; }
      later(poll, 150);
    };
    later(poll, 150);
    if(kind==='regex'){
      f.setAttribute('sandbox','');f.style.height='min(58vh,460px)';
      f.srcdoc='<meta charset="utf-8"><meta name="referrer" content="no-referrer">'+String(html);
    }else f.srcdoc = buildDoc(html,kind);
    host.appendChild(f);
    return f;
  }

  /* ================================================================ */
  /* 主题                                                              */
  /* ================================================================ */
  let hostEl, root, app;
  function isNight() { return !!(hostEl && hostEl.classList.contains('qq-night')); }
  function pushTheme(f) {
    try {
      const el = f.contentDocument.documentElement;el.classList.toggle('qq-day',!isNight());
      if (el.classList.contains('qq-night') !== isNight()) el.classList.toggle('qq-night', isNight());
    } catch (e) { /* 跨域 */ }
  }
  function allFrames() { return root ? Array.from(root.querySelectorAll('iframe')) : []; }
  function applyTheme(night) {
    hostEl.classList.toggle('qq-night', night);
    hostEl.style.colorScheme = 'light';
    root.querySelectorAll('[data-act="theme"]').forEach(b => { b.textContent = night ? '昼' : '夜'; b.title = night ? '切换为白昼' : '切换为夜晚'; });
    allFrames().forEach(pushTheme);
  }
  function switchTheme(btn) {
    const night = !isNight();
    try { P.localStorage.setItem(THEME_KEY, night ? 'night' : 'day'); } catch (e) { /* 忽略 */ }
    const reduce = P.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && typeof PD.startViewTransition === 'function' && btn) {
      const r = btn.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, P.innerWidth - x), Math.max(y, P.innerHeight - y));
      try {
        const vt = PD.startViewTransition(() => applyTheme(night));
        vt.ready.then(() => {
          PD.documentElement.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
            { duration: Math.min(1200, 600 + end * 0.4), easing: 'cubic-bezier(.45,.05,.2,1)', pseudoElement: '::view-transition-new(root)' });
        }).catch(() => { /* 动画被打断 */ });
        return;
      } catch (e) { /* 回退 */ }
    }
    hostEl.classList.add('theming');
    applyTheme(night);
    later(() => hostEl.classList.remove('theming'), 800);
  }

  /* ================================================================ */
  /* 正文解析                                                          */
  /* ================================================================ */
  const BLOCK_TAGS = ['bbs_end', 'reply_options', 'map_display', 'bgm_trigger', 'UpdateVariable', 'Analysis', 'JSONPatch', 'forge_result', 'battle_init', 'status_current_variables', 'think', 'thinking', 'reasoning'];
  const RE_BLOCK_OPEN = new RegExp('<(' + BLOCK_TAGS.join('|') + ')\\b', 'i');
  const RE_HX = /\[HX\|([^\]\r\n]*)\]/g;
  const RE_CGIN = /[（(]\s*((?:\[[^\]\r\n]+\]\s*)+)[)）]/g;
  function tagsOf(s) { return (s.match(/\[([^\]\r\n]+)\]/g) || []).map(x => x.slice(1, -1).trim()).filter(Boolean); }

  /*
   * 开头的思维链（<think>、<thinking>、<think_nya~> 等）整块先取出：里面常顺口提到 <UpdateVariable>、<map_display> 之类的标签，
   * 参与下面的解析会把正文误删或截断；取出后原样交给酒馆正则（预设的折叠栏等）
   */
  const RE_COT_OPEN = /^\s*<([^<>\s\/]*(?:think|reason|thought|cot|思考|思维|推理)[^<>\s\/]*)>/i;
  function splitCot(t, streaming) {
    const m = t.match(RE_COT_OPEN);
    if (!m) return null;
    const close = '</' + m[1] + '>';
    const end = t.indexOf(close, m[0].length);
    /* 没写完的思维链：流式中先不显示；已结束的（模型漏了闭合标签）按原样解析 */
    if (end < 0) return streaming ? { cot: '', rest: '', open: true } : null;
    return { cot: t.slice(0, end + close.length), rest: t.slice(end + close.length), open: false };
  }

  /* 酒馆自己分离出的思考（extra.reasoning，Gemini、Claude 等模型自带的思考），照原生界面放进可折叠的「思考过程」 */
  const RS_OPEN = new Set();
  function rsNode(text, info, live, ms, rx) {
    const key = chatId() + ':' + info.id + ':' + (info.swipe || 0);
    const shown = rx ? hostRegex(text, 'reasoning', rx.depth) : text;
    const sec = ms > 0 ? ' · ' + Math.max(1, Math.round(ms / 1000)) + ' 秒' : '';
    const d = h('details', { class: 'rsn' }, h('summary', { text: live ? '思考中…' : '思考过程' + sec }));
    if (RS_OPEN.has(key)) d.open = true;
    d.addEventListener('toggle', () => { if (d.open) RS_OPEN.add(key); else RS_OPEN.delete(key); });
    const box = h('div', { class: 'rsn-b' });
    shown.replace(/\r/g, '').split('\n').forEach(l => { if (l.trim()) box.appendChild(h('p', { html: fmtInline(l.trim()) })); });
    d.appendChild(box);
    return d;
  }
  const reasoningOf = m => String((m && m.extra && m.extra.reasoning) || '');

  /* rx：{ source, depth } 时正文再过一遍酒馆显示正则（见 hostRegex） */
  function parseMsg(raw, streaming, rx) {
    let t = String(raw || '');
    const cot = splitCot(t, streaming);
    if (cot) t = cot.rest;
    const out = { time: '', options: null, mapRaw: null, events: [], bgm: null, forge: null, battle: null, body: '', thinking: !!(cot && cot.open) };
    let m;
    if ((m = t.match(/<bbs_end>([\s\S]*?)<\/bbs_end>/))) out.time = m[1].trim();
    const choices=[],maps=new Set();
    const clean=t.replace(/<!--[\s\S]*?-->/g,'').replace(/<(think|thinking|reasoning|UpdateVariable|Analysis|JSONPatch)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
    for(const v of clean.matchAll(/<reply_options>\s*\[Options\|([\s\S]*?)\]\s*<\/reply_options>/gi)){
      for(const option of v[1].split('|').map(x=>x.trim()).filter(Boolean))if(!choices.includes(option))choices.push(option);
    }
    if(choices.length)out.options=choices.join('|');
    for(const v of clean.matchAll(/<map_display>([\s\S]*?)<\/map_display>/gi)){
      for(const line of v[1].split('\n'))if(line.trim())maps.add(line.trim());
      out.mapRaw='';
    }
    if(out.mapRaw!==null){
      out.mapRaw=[...maps].join('\n');
      for(const line of maps){
        const e=line.match(/^\[E\|([^|]*)\|([^|]*)\|([^|]*)\|([^\]]*)\]/);
        if(e)out.events.push({type:e[1].trim(),regions:e[2].trim(),title:e[3].trim(),desc:e[4].trim()});
      }
    }
    const audio=clean.replace(/[｜∣]/g,'|').replace(/［/g,'[').replace(/］/g,']');
    for(const v of audio.matchAll(/<bgm_trigger>\s*\[\s*Tags\s*\|([^\]]*)\]\s*<\/bgm_trigger>/gi))
      out.bgm=v[1].split('|').map(x=>x.trim()).filter(Boolean);
    if((m=clean.match(/<forge_result>\s*([\s\S]*?)\s*<\/forge_result>/i)))out.forge=m[1];
    if(!out.forge&&!streaming&&RX.forge){
      const fence=/\x60{3}(?:yaml|json)\s*(\{[^\x60]{1,16000}\})\s*\x60{3}/gi;
      for(const hit of clean.matchAll(fence)){
        try{
          const obj=JSON.parse(hit[1]);
          if(!obj.名称||!obj.品质||!['功法','武功','装备','丹药'].includes(obj.类别))continue;
          if(!/^forge_/.test(obj.id||'')&&!/锻造完成|锻造成功|锻造成果/.test(clean.slice(Math.max(0,hit.index-140),hit.index)))continue;
          out.forge=hit[1];t=t.replace(hit[0],'');break;
        }catch{}
      }
    }
    if((m=clean.match(/<battle_init>([\s\S]*?)<\/battle_init>/i)))out.battle=m[1];

    for (const b of BLOCK_TAGS) t = t.replace(new RegExp('<' + b + '\\b[^>]*>[\\s\\S]*?<\\/' + b + '>', 'gi'), '');
    t = t.replace(/<StatusPlaceHolderImpl\s*\/?>/gi, '')
      .replace(/【(?:修炼界面|开场介绍|自选开场)】/g, '')
      .replace(/<\/?content>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '');
    const k = t.search(RE_BLOCK_OPEN);
    if(k>=0){
      if(!streaming&&!/^<(?:think|thinking|reasoning|Analysis)\b/i.test(t.slice(k)))out.incomplete=t.slice(k);
      t=t.slice(0,k);
    }
    if (streaming) {
      const lt = t.lastIndexOf('<');
      if (lt >= 0 && t.indexOf('>', lt) < 0 && t.length - lt < 40) t = t.slice(0, lt);
      t = t.replace(/\[HX\|[^\]]*$/, '');
    }
    if (rx) t = hostRegex(t, rx.source, rx.depth);
    if (rx && cot && cot.cot) {
      const shown = hostRegex(cot.cot, rx.source, rx.depth);
      /* 没有正则接手的思维链照旧隐藏 */
      if (shown !== cot.cot) t = shown + '\n' + t;
    }
    const c = ctx();
    out.body = t.replace(/\r/g, '').replace(/\{\{user\}\}/gi, c.name1 || '你').replace(/\{\{char\}\}/gi, c.name2 || '');
    return out;
  }
  const parsedCache=new WeakMap();
  function qqParts(m){
    const raw=String(m.extra?.display_text||m.mes||'');
    let item=parsedCache.get(m);
    if(!item||item.raw!==raw){
      item={raw,result:parseMsg(raw,false)};parsedCache.set(m,item);
    }
    return item.result;
  }
  const varOnlyCache = new WeakMap();
  function isVarOnly(m) {
    const s = String(m && m.mes || '');
    const c = varOnlyCache.get(m);
    if (c && c.s === s) return c.v;
    const part=/<UpdateVariable>/i.test(s)?qqParts(m):null;const v=!!(part&&!part.body.trim()&&!part.incomplete&&!part.forge&&!part.battle&&!part.options);
    if (m && typeof m === 'object') varOnlyCache.set(m, { s, v });
    return v;
  }

  const PURIFY = { FORBID_TAGS: ['style', 'script', 'iframe', 'form', 'input', 'textarea', 'button', 'link', 'meta', 'object', 'embed'] };
  const hasTag = s => /<\/?[a-z][^>]*>/i.test(s);
  function cleanHtml(s) { return P.DOMPurify.sanitize(s, PURIFY); }
  function fmtInline(s) {
    if (hasTag(s) && P.DOMPurify) return cleanHtml(s);
    let x = esc(s);
    x = x.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<i>$2</i>');
    x = x.replace(RE_QUOT, '<span class="q">' + QUOT + '$1' + QUOT + '</span>');
    x = x.replace(/([“「『][^”」』\n]*[”」』]?)/g, '<span class="q">$1</span>');
    return x;
  }
  function avatar(name, size) {
    const d = h('span', { class: 'av', title: name, role: 'img', 'aria-label': name });
    if (size) { d.style.width = size + 'px'; d.style.height = size + 'px'; }
    const u = AV[name];
    if (u) d.style.backgroundImage = 'url("' + u + '")'; else d.textContent = String(name).slice(-1);
    return d;
  }
  function hxNode(f) {
    const node=h('span', { class: 'hx', 'data-type': f[1], 'data-char': f[0] },
      h('span', { class: 'hx-f', tabindex: '0', text: f[2] }),
      h('span', { class: 'hx-b', text: f[3] }),
      h('span', { class: 'hx-side' }, h('span', { class: 'hx-av', tabindex: '0' }), h('span', { class: 'hx-bb', text: f[4] || '' })),
      h('span', { class: 'hx-tg' }));
    const face=node.querySelector('.hx-f');
    face.setAttribute('role','button');face.setAttribute('aria-label',f[2]+'，展开心声');
    node.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.target.blur()}
      if((e.key==='Enter'||e.key===' ')&&e.target===face){e.preventDefault();node.querySelector('.hx-av').focus()}
    });
    node.querySelector('.hx-b').onclick=()=>{root.activeElement?.blur()};
    return node;
  }
  function buildPara(t, first) {
    const p = h('p', { class: 'nar' + (first ? ' first' : '') });
    let last = 0, m, parts = 0, onlyHx = true;
    RE_HX.lastIndex = 0;
    while ((m = RE_HX.exec(t))) {
      if (m.index > last) { const seg = t.slice(last, m.index); if (seg.trim()) onlyHx = false; p.appendChild(htmlFrag(fmtInline(seg))); }
      const f = m[1].split('|');
      p.appendChild(hxNode([f[0] || '', f[1] || '', f[2] || '', f[3] || '', f.slice(4).join('|')]));
      parts++;
      last = m.index + m[0].length;
    }
    if (last < t.length) { const seg = t.slice(last); if (seg.trim()) onlyHx = false; p.appendChild(htmlFrag(fmtInline(seg))); }
    if (parts && onlyHx) p.style.textIndent = '0';
    return p;
  }
  /* used：本楼已插过的分类（与「cg脚本」相同，同一分类一楼只插一次） */
  function cgNodes(tags, info, k, used) {
    const who = tags[0] || '';
    let found = settings.cg && CG.on ? cgMatches(tags).filter(c => !used.has(c.id)) : [];
    const base = chatId() + ':' + info.id + ':' + (info.swipe || 0) + ':' + k;
    if (CG.mode === 'first') found = found.slice(0, 1);
    else if (CG.mode === 'random' && found.length) found = [found[cgPick(base, found.length)]];
    if (!found.length) return [cgPill(tags)];
    return found.map(c => {
      used.add(c.id);
      const pick = c.links[cgPick(base + ':' + c.id, c.links.length)];
      const img = h('img', { src: pick, alt: tags.join(' · '), loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
      if (img.complete && img.naturalWidth) img.classList.add('ok');
      else img.addEventListener('load', () => img.classList.add('ok'), { once: true });
      img.addEventListener('error', () => { fig.replaceWith(cgPill(tags)); }, { once: true });
      const fig = h('figure', { class: 'cgimg', style: { '--cgw': CG.width + 'px' }, onclick: () => UI.lightbox(pick) }, img, h('figcaption', { text: tags.join(' · ') }));
      return fig;
    });
    function cgPill(tg) { return h('div', { class: 'cg' }, avatar(who, 22), h('span', null, h('em', { text: who }), tg.length > 1 ? ' · ' + tg.slice(1).join(' · ') : '')); }
  }
  /* 正则常把一整块 HTML（折叠框、表格等）拆成多行，按块整体渲染，不能逐行拆成段落 */
  const RE_HBLOCK = /^<(div|details|section|article|aside|table|ul|ol|dl|figure|center|fieldset|nav|header|footer|main|blockquote|pre|h[1-6]|style)\b/i;
  /* 正则输出里的 <style> 只作用于本楼正文（与酒馆把消息样式限定在消息内的做法一致），不会影响前端其它部分 */
  let scSerial = 0;
  function scopeCss(css, scope) {
    let sheet;
    try { sheet = new P.CSSStyleSheet(); sheet.replaceSync(css); } catch (e) { return ''; }
    const sel = s => (s = s.trim(), /^(html|body|:root)\b/i.test(s) ? s.replace(/^(html|body|:root)\b/i, scope) : scope + ' ' + s);
    const walk = rules => Array.from(rules).map(r => {
      if (r.selectorText != null && r.style) return r.selectorText.split(',').map(sel).join(', ') + '{' + r.style.cssText + '}';
      if (r.media && r.cssRules) return '@media ' + r.media.mediaText + '{' + walk(r.cssRules) + '}';
      if (r.conditionText != null && r.cssRules) return '@supports ' + r.conditionText + '{' + walk(r.cssRules) + '}';
      return r.cssText;
    }).join('\n');
    return walk(sheet.cssRules);
  }
  function htmlBlock(bodyEl, src) {
    const css = [];
    src = src.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (x, c) => { css.push(c); return ''; });
    if (css.length) {
      if (!bodyEl.dataset.sc) bodyEl.dataset.sc = 's' + (++scSerial);
      const st = PD.createElement('style');
      st.textContent = scopeCss(css.join('\n'), '[data-sc="' + bodyEl.dataset.sc + '"]');
      bodyEl.appendChild(st);
    }
    if (src.trim()) bodyEl.appendChild(h('div', { class: 'hblk', html: cleanHtml(src) }));
  }
  const RE_BARE_TAG = /<\/?([A-Za-z][\w-]*)\s*>/g;
  const unknownCache = new Map();
  function unknownTag(n) {
    const k = n.toLowerCase();
    if (!unknownCache.has(k)) unknownCache.set(k, Object.prototype.toString.call(PD.createElement(k)) === '[object HTMLUnknownElement]');
    return unknownCache.get(k);
  }
  function tagBal(tag, s) {
    return (s.match(new RegExp('<' + tag + '\\b', 'gi')) || []).length - (s.match(new RegExp('<\\/' + tag + '\\s*>', 'gi')) || []).length;
  }
  function paintBody(bodyEl, parsed, info, streaming) {
    bodyEl.textContent = '';
    const lines = parsed.body.split('\n');
    let first = true, inCode = false, code = [], cgk = 0, blk = null, blkTag = '', bal = 0;
    const cgUsed = new Set();
    const flushCode = () => {
      const src = code.join('\n');
      code = [];
      /* 与酒馆助手相同：代码块里是完整页面就当作前端界面渲染 */
      if (['html>', '<head>', '<body'].some(x => src.includes(x))) {
        if (streaming) { bodyEl.appendChild(h('div', { class: 'meta' }, h('span', { class: 'pill', text: '界面生成中…' }))); return; }
        const wrap = h('div', { class: 'extra frwrap' });
        bodyEl.appendChild(wrap);
        mountFrame(wrap, 'regex', info.id, src, { minHeight: 60 });
      } else bodyEl.appendChild(h('pre', { text: src }));
    };
    const flushBlk = () => { htmlBlock(bodyEl, blk.join('\n')); blk = null; };
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (blk) {
        blk.push(rawLine);
        if ((bal += tagBal(blkTag, rawLine)) <= 0) flushBlk();
        continue;
      }
      if (/^```/.test(line)) {
        if (inCode) { flushCode(); inCode = false; } else inCode = true;
        continue;
      }
      if (inCode) { code.push(rawLine); continue; }
      if (!line) continue;
      const bm = P.DOMPurify && line.match(RE_HBLOCK);
      if (bm) {
        blkTag = bm[1];
        blk = [rawLine];
        if ((bal = tagBal(blkTag, rawLine)) <= 0) flushBlk();
        continue;
      }
      /* <game> 这类自定义包裹标签不是 HTML，去掉后正文照常排版（否则整行走 HTML 渲染，对白高亮失效） */
      const bare = line.replace(RE_BARE_TAG, (x, n) => (unknownTag(n) ? '' : x)).trim();
      if (!bare) continue;
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(bare)) { bodyEl.appendChild(h('hr')); continue; }
      const hm = bare.match(/^(#{1,4})\s+(.+)$/);
      if (hm) { bodyEl.appendChild(h('h' + Math.min(4, hm[1].length + 1), { html: fmtInline(hm[2]) })); continue; }
      let t = bare, quote = false;
      if (/^>\s?/.test(t)) { quote = true; t = t.replace(/^>\s?/, ''); }
      const cgs = [];
      t = t.replace(RE_CGIN, (_, g) => { cgs.push(tagsOf(g)); return ''; }).trim();
      if (t) {
        const p = buildPara(t, first);
        bodyEl.appendChild(quote ? h('blockquote', null, p) : p);
        first = false;
      }
      cgs.forEach(tags => { if (tags.length) cgNodes(tags, info, cgk++, cgUsed).forEach(n => bodyEl.appendChild(n)); });
    }
    if (inCode && code.length) flushCode();
    if (blk) flushBlk();
  }

  /* ================================================================ */
  /* 变量（MVU）                                                       */
  /* ================================================================ */
  const Vars = {
    data: {}, msgId: -1, version: 0, undo: [], log: [], expectUntil: 0,
    read(id) {
      try { const v = th('getVariables')({ type: 'message', message_id: id }); return v && v.stat_data && typeof v.stat_data === 'object' ? v : null; } catch (e) { return null; }
    },
    latestId() {
      const n = chatArr().length;
      for (let i = n - 1; i >= 0 && i >= n - 40; i--) if (Vars.read(i)) return i;
      return -1;
    },
    load() {
      const id = Vars.latestId();
      Vars.msgId = id;
      let sd = id >= 0 ? Vars.read(id)?.stat_data : null;
      if (!sd) { try { sd = th('getAllVariables')?.()?.stat_data; } catch (e) { sd = null; } }
      Vars.data = sd ? clone(sd) : {};
      Vars.version++;
      UI.renderTop();
      VarPanel.dirty();
      Story.updateChanges();
    },
    get(path) { const _ = lodash(); return _ ? _.get(Vars.data, path) : undefined; },
    async mvu() {
      if (W.Mvu || P.Mvu) return W.Mvu || P.Mvu;
      const wait = th('waitGlobalInitialized');
      if (wait) { try { await Promise.race([wait('Mvu'), sleep(2500)]); } catch (e) { /* 未安装 MVU */ } }
      return W.Mvu || P.Mvu || null;
    },
    async set(segs, value, src) {
      const _ = lodash();
      const id = Vars.msgId >= 0 ? Vars.msgId : resolveRef('last');
      const opt = { type: 'message', message_id: id };
      const old = _.get(Vars.data, segs);
      const mvu = await Vars.mvu();
      if (mvu && typeof mvu.getMvuData === 'function') {
        const d = mvu.getMvuData(opt) || {};
        if (!d.stat_data) d.stat_data = {};
        _.set(d.stat_data, segs, value);
        await mvu.replaceMvuData(d, opt);
      } else if (th('updateVariablesWith')) {
        await th('updateVariablesWith')(v => { v = v || {}; if (!v.stat_data) v.stat_data = {}; _.set(v.stat_data, segs, value); return v; }, opt);
      } else throw new Error('变量接口不可用');
      if (src !== 'undo') Vars.undo.push({ segs, old, val: value });
      Vars.log.push({ path: segs.join('/'), old, val: value, src: src || 'manual', t: Date.now() });
      if (Vars.log.length > 200) Vars.log.shift();
      Vars.load();
      Overview.invalidate(800);
    },
    async undoLast() {
      const r = Vars.undo.pop();
      if (!r) return;
      await Vars.set(r.segs, r.old, 'undo');
    },
    _dc: new Map(),
    diffFor(id) {
      const m = chatArr()[id];
      const key = id + ':' + (m && m.swipe_id || 0) + ':' + Vars.version;
      if (Vars._dc.has(key)) return Vars._dc.get(key);
      const r = Vars._diff(id);
      if (Vars._dc.size > 300) Vars._dc.clear();
      Vars._dc.set(key, r);
      return r;
    },
    _diff(id) {
      const cur = Vars.read(id);
      if (!cur) return null;
      let prev = null;
      for (let j = id - 1; j >= 0 && j >= id - 12; j--) { const v = Vars.read(j); if (v) { prev = v.stat_data; break; } }
      if (!prev) return null;
      const a = flat(prev, '', {}), b = flat(cur.stat_data, '', {});
      const out = [];
      for (const k of Object.keys(b)) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push({ path: k, old: a[k], val: b[k] });
      for (const k of Object.keys(a)) if (!(k in b) && !Object.keys(b).some(x => x.indexOf(k + '/') === 0)) out.push({ path: k, old: a[k], val: undefined });
      return out;
    },
  };
  function flat(o, pre, acc) {
    Object.keys(o || {}).forEach(k => {
      const v = o[k], q = pre + '/' + k;
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) flat(v, q, acc); else acc[q] = v;
    });
    return acc;
  }
  function label(path) {
    const a = String(path).split('/').filter(Boolean);
    if (a[0] === '女性角色' && a.length >= 3) return a[1] + ' · ' + a.slice(2).join('·');
    if (a[0] === '世界信息' && a[1] === '大事件') return '大事 · ' + (a[2] || '');
    return a.join(' · ');
  }
  function fmtVal(v) {
    if (v === true) return '是';
    if (v === false) return '否';
    if (v === undefined) return '∅';
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }
  function changesNode(rows) {
    if (!rows || !rows.length) return null;
    return h('details', { class: 'changes' }, h('summary', { text: '本回变量变动（' + rows.length + '）' }),
      h('ul', null, rows.map(r => {
        const num = typeof r.val === 'number' && typeof r.old === 'number';
        return h('li', null, h('span', { class: 'k', text: label(r.path) }), h('s', { text: fmtVal(r.old) }), '→',
          h('b', { class: num ? (r.val > r.old ? 'up' : 'dn') : '', text: fmtVal(r.val) }));
      })));
  }

  /* ================================================================ */
  /* 酒馆原生操作                                                      */
  /* ================================================================ */
  const Native = {
    click(sel) {
      const el = PD.querySelector(sel);
      if (!el) return false;
      if (P.jQuery) P.jQuery(el).trigger('click'); else el.click();
      return true;
    },
    textarea() { return PD.getElementById('send_textarea'); },
    send(text) {
      const ta = Native.textarea();
      if (ta && PD.getElementById('send_but')) {
        ta.value = text;
        ta.dispatchEvent(new P.Event('input', { bubbles: true }));
        return Native.click('#send_but');
      }
      const f = th('triggerSlash');
      if (!f) return false;
      f(text.trim() ? '/send ' + text.replace(/\|/g, '\\|') + ' | /trigger' : '/trigger');
      return true;
    },
    stop() {
      try { if (typeof ctx().stopGeneration === 'function' && ctx().stopGeneration()) return; } catch (e) { /* 回退 */ }
      if (!Native.click('#mes_stop')) th('stopAllGeneration')?.();
    },
    continue() {
      if (Story.busy) return;
      if (!Native.click('#option_continue')) th('triggerSlash')?.('/continue');
    },
    /* 不经过酒馆输入框直接让 AI 回复（最后一楼是用户发言时），不会清掉输入框里的草稿 */
    trigger() {
      const f = th('triggerSlash');
      if (f) { Promise.resolve(f('/trigger')).catch(e => UI.toast('生成失败：' + (e.message || e))); return; }
      Native.send('');
    },
    /* 酒馆新版（上下文里有 swipe.to）直接调接口；旧版点原生的左右箭头 */
    swipeApi() { const s = ctx().swipe; return s && typeof s.to === 'function' ? s : null; },
    clickSwipe(dir) {
      const n = chatArr().length;
      const sel = dir > 0 ? '.swipe_right' : '.swipe_left';
      return Native.click('#chat .mes[mesid="' + (n - 1) + '"] ' + sel) || Native.click('#chat .last_mes ' + sel);
    },
    swipe(dir) {
      if (Story.busy) return false;
      const n = chatArr().length;
      if (!n) return false;
      Story.closeEditor(n - 1);
      const api = Native.swipeApi();
      if (api) {
        try {
          /* swipe() 会一直等到生成结束才返回，这里不等它 */
          Promise.resolve(api.to(null, dir > 0 ? 'right' : 'left')).catch(e => console.warn('[卿卿前端] 翻页失败', e));
          return true;
        } catch (e) { console.warn('[卿卿前端] 翻页接口不可用，改点原生按钮', e); }
      }
      if (Native.clickSwipe(dir)) return true;
      const m = chatArr()[n - 1];
      if (!m || !Array.isArray(m.swipes)) return false;
      const to = (m.swipe_id || 0) + dir;
      if (to < 0 || to >= m.swipes.length) return false;
      th('setChatMessages')?.([{ message_id: n - 1, swipe_id: to }], { refresh: 'affected' });
      return true;
    },
    /* 'swipe'：给最后一楼新增一版；'trigger'：最后一楼是用户发言，直接让 AI 回复；null：不可重写 */
    regenTarget() {
      const chat = chatArr(), n = chat.length, m = chat[n - 1];
      if (!m) return null;
      if (m.is_user) return 'trigger';
      if (n === 1 || m.is_system || isVarOnly(m)) return null;
      return 'swipe';
    },
    async regenerate() {
      if (Story.busy) return;
      const t = Native.regenTarget();
      if (!t) {
        const m = chatArr()[chatArr().length - 1];
        UI.toast(chatArr().length <= 1 ? '开场白不能重写，可在「序章」里重新选择开场' : m && m.is_system ? '最后一楼已隐藏，不能重写' : '这一楼是开局设定，不能重写');
        return;
      }
      if (t === 'trigger') { Native.trigger(); return; }
      const chat = chatArr(), id = chat.length - 1, m = chat[id];
      Story.closeEditor(id);
      const sw = Array.isArray(m.swipes) ? m.swipes.length : 1;
      const serial = Story.genSerial;
      let tried = false;
      const api = Native.swipeApi();
      if (api) {
        try {
          /* forceSwipeId = 版本数：从任意一版直接越过最后一版，酒馆会新增一版并生成 */
          Promise.resolve(api.to(null, 'right', { forceSwipeId: sw })).catch(e => console.warn('[卿卿前端] 重写失败', e));
          tried = true;
        } catch (e) { console.warn('[卿卿前端] 重写接口不可用，改点原生按钮', e); }
      }
      if (!tried) {
        if ((m.swipe_id || 0) < sw - 1 && th('setChatMessages')) {
          await th('setChatMessages')([{ message_id: id, swipe_id: sw - 1 }], { refresh: 'affected' });
          await sleep(150);
        }
        Native.clickSwipe(1);
      }
      /* 等生成开始；1.6 秒内没开始，说明酒馆拒绝了这次新增（关闭了滑动、原生界面正在编辑这层楼等） */
      const started = () => {
        if (dead || Story.genSerial !== serial || Story.busy) return true;
        const x = chatArr()[id];
        /* 酒馆接受滑动后会先把 swipe_id 指向新的一版，再开始生成 */
        return !!x && ((x.swipe_id || 0) >= sw || (Array.isArray(x.swipes) ? x.swipes.length : 1) > sw);
      };
      for (let k = 0; k < 25 && !started(); k++) await sleep(100);
      if (started()) return;
      const ok = await UI.confirm('没能以「新增一版」的方式重写。\n可能是酒馆关闭了滑动（swipe），或原生界面正在编辑这层楼。\n\n改用酒馆原生的「重新生成」吗？它会直接替换当前这一版。', '替换重写');
      if (ok && !Native.click('#option_regenerate')) UI.toast('未找到酒馆的「重新生成」入口');
    },
    async edit(id, text) {
      const f = th('setChatMessages');
      if (f) await f([{ message_id: id, message: text }], { refresh: 'affected' });
      else {
        const m = chatArr()[id];
        if (!m) return;
        m.mes = text;
        if (Array.isArray(m.swipes)) m.swipes[m.swipe_id || 0] = text;
        await ctx().saveChat?.();
      }
      /* 与酒馆原生编辑一致：发出「已编辑 / 已更新」事件，MVU 等扩展会据此重新处理这层楼 */
      try {
        const emit = th('eventEmit');
        const ev = W.tavern_events || {};
        if (emit) {
          await emit(ev.MESSAGE_EDITED || 'message_edited', id);
          await emit(ev.MESSAGE_UPDATED || 'message_updated', id);
        }
      } catch (e) { console.warn('[卿卿前端] 编辑事件通知失败', e); }
    },
    async remove(id) {
      const f = th('deleteChatMessages');
      if (f) { await f([id], { refresh: 'all' }); return; }
      await th('triggerSlash')?.('/cut ' + id);
    },
    stopVisible() {
      const el = PD.getElementById('mes_stop');
      if (!el) return false;
      return P.getComputedStyle(el).display !== 'none';
    },
  };

  /* ================================================================ */
  /* 正文区                                                            */
  /* ================================================================ */
  const Story = {
    rendered: new Map(), turnsEl: null, scrollEl: null, pendingEl: null, firstPaint: true, gen: null, busy: false, genSerial: 0, editing: new Map(),
    init() {
      Story.turnsEl = root.querySelector('#turns');
      Story.scrollEl = root.querySelector('#scroll');
    },
    reset() {
      Story.rendered.clear();
      Story.editing.clear();
      Story.turnsEl.textContent = '';
      Story.pendingEl = null;
      Story.firstPaint = true;
      settings.limit = Math.max(20, Math.min(settings.limit || 40, 60));
    },
    nearBottom() { const s = Story.scrollEl; return s.scrollHeight - s.scrollTop - s.clientHeight < 180; },
    toBottom(smooth) { const s = Story.scrollEl; s.scrollTo({ top: s.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }); },
    _t: 0,
    renderSoon(ms) { P.clearTimeout(Story._t); Story._t = later(() => Story.render(), ms == null ? 30 : ms); },
    render(opts) {
      if (dead || !root) return;
      opts = opts || {};
      const chat = chatArr();
      const n = chat.length;
      Cover.update(chat);
      const near = Story.nearBottom();
      const sheetEmpty = root.querySelector('#empty');
      sheetEmpty.hidden = n > 0;
      const busy = Story.busy;
      let lastAI = -1;
      for (let i = n - 1; i >= 0; i--) if (roleOf(chat[i]) === 'assistant') { lastAI = i; break; }
      const start = Math.max(0, n - (settings.limit || 40));
      const xs=xrSig(),visibleDepth=[];
      for(let j=n-1,v=0;j>=start;j--){visibleDepth[j]=v;if(!chat[j].is_system)v++}
      const want = [];
      let aiNo = 0;
      for (let i = 0; i < n; i++) {
        const m = chat[i];
        const role = roleOf(m);
        const raw = String(m.extra && typeof m.extra.display_text === 'string' && m.extra.display_text ? m.extra.display_text : (m.mes || ''));
        let kind = role === 'user' ? 'user' : 'ai';
        let no = 0;
        if (i === 0 && role !== 'user' && /【(?:开场介绍|自选开场)】/.test(raw)) kind = 'prolog';
        else if (role === 'assistant' && i > 0 && isVarOnly(m)) kind = 'varonly';
        else if (role === 'assistant' && i > 0) no = ++aiNo;
        if (i < start) continue;
        const isLast = i === n - 1;
        const streaming = busy && isLast && role === 'assistant';
        const rs = role === 'user' ? '' : reasoningOf(m);
        const sig = [kind, role, m.swipe_id || 0, Array.isArray(m.swipes) ? m.swipes.length : 0, streaming ? 'S' : hash(raw) + (rs ? '/' + hash(rs) : ''), m.is_system ? 1 : 0, no,
          i === lastAI ? 'L' + (busy ? 'b' : '') + (n === 1 ? '1' : '') : '', /<(?:forge_result|battle_init)>|\x60{3}(?:yaml|json)/i.test(raw) ? Math.min(visibleDepth[i], 3) : '', settings.cg ? (CG.sig || 1) : 0, kind === 'prolog' || i === 0 ? n : '', xs + (XR.depthy ? ':' + (n - 1 - i) : '')].join('|');
        want.push({ i, m, kind, role, no, sig, streaming, isLastAI: i === lastAI, raw, rs });
      }
      const keep = new Set();
      const els = [];
      for (const w of want) {
        const key = w.i;
        keep.add(key);
        let rec = Story.rendered.get(key);
        /* 正在编辑的楼层不重绘，免得事件触发的刷新把输入冲掉；楼层被删、换位或开始生成时才放弃编辑 */
        const ed = Story.editing.get(key);
        if (ed && rec) {
          if (!w.streaming && ed.date === w.m.send_date && ed.user === !!w.m.is_user && ed.name === w.m.name) { els.push(rec.el); continue; }
          Story.editing.delete(key);
        }
        if (rec && rec.sig === w.sig && rec.el._raw === w.raw && rec.el._rs === w.rs) { els.push(rec.el); continue; }
        if (rec && w.streaming && rec.el._qq && rec.el._qq.stream) {
          rec.el._qq.stream(w.raw, w.rs);
          rec.el._raw = w.raw;
          rec.el._rs = w.rs;
          rec.sig = w.sig;
          els.push(rec.el);
          continue;
        }
        const el = Story.build(w, n);
        el._raw = w.raw;
        el._rs = w.rs;
        if (!rec && !Story.firstPaint && !opts.noAnim) el.classList.add('enter');
        if (rec && rec.el.parentNode) rec.el.replaceWith(el);
        Story.rendered.set(key, { sig: w.sig, el });
        els.push(el);
      }
      for (const [k, rec] of Story.rendered) if (!keep.has(k)) { rec.el.remove(); Story.rendered.delete(k); Story.editing.delete(k); }
      /* 等待中的占位（已发送、尚未出字） */
      const lastRole = n ? roleOf(chat[n - 1]) : '';
      const needPending = busy && (lastRole !== 'assistant' || (!String(chat[n - 1].mes || '').replace(/^\s*\.\.\.\s*$/, '').trim() && !reasoningOf(chat[n - 1]))) && !(Story.gen && Story.gen.type === 'impersonate');
      if (needPending) {
        if (!Story.pendingEl) Story.pendingEl = h('div', { class: 'turn enter' }, h('div', { class: 'pwait' }, h('u'), h('u'), h('u'), h('span', { text: '落笔中' })));
        if (lastRole === 'assistant') {
          const rec = Story.rendered.get(n - 1);
          if (rec) rec.el.style.display = 'none';
        }
        els.push(Story.pendingEl);
      } else if (Story.pendingEl) {
        Story.pendingEl.remove();
        Story.pendingEl = null;
        for (const rec of Story.rendered.values()) if (rec.el.style.display === 'none') rec.el.style.display = '';
      }
      /* 更早楼层 */
      const moreBtn = root.querySelector('#more');
      moreBtn.hidden = start === 0;
      moreBtn.textContent = '展开更早的 ' + Math.min(start, 30) + ' 楼（共 ' + start + ' 楼未显示）';
      /* 按序排列 */
      const parent = Story.turnsEl;
      let cur = parent.firstChild;
      for (const el of els) {
        if (cur === el) { cur = cur.nextSibling; continue; }
        parent.insertBefore(el, cur);
      }
      while (cur) { const nx = cur.nextSibling; cur.remove(); cur = nx; }

      Options.update(chat, lastAI);
      if (Story.firstPaint) {
        Story.firstPaint = false;
        later(() => Story.toBottom(false), 30);
        later(() => Story.toBottom(false), 400);
      } else if (opts.force) Story.toBottom(true);
      else if (near) Story.toBottom(false);
      Story.updateChanges();
      UI.renderBusy();
    },
    build(w, n) {
      if (w.kind === 'user') return Story.userTurn(w);
      if (w.kind === 'prolog') return Story.prologCard(w, n);
      return Story.aiTurn(w, n);
    },
    userTurn(w) {
      const mes = String(w.m.mes || '');
      const rx = rxOf(w.i);
      const shown = rx ? hostRegex(mes, rx.source, rx.depth) : mes;
      const asHtml = shown !== mes && hasTag(shown) && P.DOMPurify;
      const el = h('div', { class: 'userturn' + (w.m.is_system ? ' hid' : ''), 'data-id': w.i },
        h('span', { class: 'uacts' },
          h('button', { type: 'button', title: '编辑', onclick: () => Story.editTurn(el, w.i) }, '改'),
          h('button', { type: 'button', title: '删除此楼', onclick: () => Story.removeTurn(w.i) }, '删')),
        h('div', { class: 'bubble', text: asHtml ? undefined : shown, html: asHtml ? cleanHtml(shown) : undefined, onclick: () => { if (isMobile()) el.classList.toggle('showacts'); } }),
        h('span', { class: 'seal', 'aria-hidden': 'true', text: '令' }));
      return el;
    },
    prologCard(w, n) {
      const setup = String(w.m.mes).includes('【自选开场】');
      const el = h('div', { class: 'prolog', 'data-id': 0 },
        h('span', { class: 'seal', 'aria-hidden': 'true', text: '序' }),
        h('div', null, h('b', { text: setup ? '序章 · 自选开场' : '序章 · 开场介绍' }),
          h('p', { text: setup ? (n > 1 ? '开局设定已落定，故事由此展开。' : '正在设定开局……') : '尚未选择开场。' })),
        h('button', { class: 'sm', type: 'button', onclick: () => Cover.openReview() }, n > 1 ? '翻阅卷首' : '展开卷首'));
      return el;
    },
    aiTurn(w, n) {
      const m = w.m, i = w.i;
      const raw = w.raw;
      const rx = rxOf(i);
      const parsed = parseMsg(raw, w.streaming, rx);
      const body = h('div', { class: 'body' });
      const el = h('article', { class: 'turn' + (m.is_system ? ' hid' : ''), 'data-id': i, 'aria-live': w.streaming ? 'polite' : null });
      const ttl = w.kind === 'varonly' ? '开局设定' : i === 0 ? '楔　子' : w.role === 'system' ? '旁　白' : '第' + cn(w.no) + '回';
      const acts = h('span', { class: 'acts' });
      const sw = Array.isArray(m.swipes) ? m.swipes.length : 1;
      if (w.isLastAI && i > 0 && i === n - 1 && w.kind !== 'varonly' && !m.is_system) {
        const sid = Math.min(m.swipe_id || 0, sw - 1);
        /* 只有一版时不显示翻页，避免和「重写」重复 */
        if (sw > 1) {
          acts.append(h('span', { class: 'swc' },
            h('button', { type: 'button', title: '上一版', 'aria-label': '上一版', disabled: sid <= 0 || Story.busy, onclick: () => Native.swipe(-1) }, '‹'),
            h('span', { class: 'sw-n num', title: '第 ' + (sid + 1) + ' 版，共 ' + sw + ' 版', text: (sid + 1) + '/' + sw }),
            h('button', { type: 'button', title: sid >= sw - 1 ? '再写一版' : '下一版', 'aria-label': sid >= sw - 1 ? '再写一版' : '下一版', disabled: Story.busy, onclick: () => Native.swipe(1) }, '›')));
        }
        acts.append(
          h('button', { class: 'act-pri', type: 'button', title: '重写一版（旧版保留，可左右翻看）', disabled: Story.busy, onclick: () => Native.regenerate() }, '重写'),
          h('button', { class: 'act-sec', type: 'button', title: '让 AI 接着这一回往下写', disabled: Story.busy, onclick: () => Native.continue() }, '续写'));
      }
      if (i === 0 && n === 1 && RX.intro) acts.append(h('button', { type: 'button', title: '回到开场选择', onclick: () => Cover.rechoose() }, '重选开场'));
      if (!w.streaming && (i > 0 || n > 1)) {
        acts.append(
          h('button', { class: 'opt', type: 'button', title: '编辑原文', onclick: () => Story.editTurn(el, i) }, '改'),
          h('button', { class: 'opt', type: 'button', title: '复制正文', onclick: () => Story.copyTurn(i) }, '抄'),
          h('button', { class: 'opt', type: 'button', title: '删除此楼', onclick: () => Story.removeTurn(i) }, '删'),
          h('button', { class: 'more-act', type: 'button', title: '更多', onclick: () => el.classList.toggle('showacts') }, '⋯'));
      }
      const time = h('time', { text: parsed.time });
      el.append(h('div', { class: 'turn-h' }, h('span', { class: 'no', text: ttl }), h('span', { class: 'rule' }), time, acts), body);
      const info = { id: i, swipe: m.swipe_id || 0 };
      function paint(p, streaming, rs) {
        paintBody(body, p, info, streaming);
        const live = streaming && !!rs && !p.body.trim();
        if (rs) body.prepend(rsNode(rs, info, live, Number(m.extra && m.extra.reasoning_duration) || 0, rx));
        if(p.incomplete)body.appendChild(h('details',{class:'qq-incomplete'},h('summary',{text:'标记未完整 · 展开原文'}),h('pre',{text:p.incomplete})));
        if (w.kind === 'varonly') body.appendChild(h('p', { class: 'nar sys', text: '开局设定已写入变量' }));
        if (streaming) {
          const ps = body.querySelectorAll('.nar');
          const lp = ps[ps.length - 1];
          if (lp) lp.appendChild(h('span', { class: 'cur' }));
          else body.appendChild(h('div', { class: 'pwait' }, h('u'), h('u'), h('u'), h('span', { text: p.thinking || live ? '思考中' : '落笔中' })));
        }
        time.textContent = p.time || '';
      }
      paint(parsed, w.streaming, w.rs);
      el._qq = {
        stream(rawNow, rsNow) { paint(parseMsg(rawNow, true, rx), true, rsNow); },
      };
      if (!w.streaming) {
        const meta = h('div', { class: 'meta' });
        if (parsed.bgm && parsed.bgm.length) meta.appendChild(h('span', { class: 'pill', title: '背景音乐由 BGM 播放器负责' }, '♪ ', parsed.bgm.join(' · ')));
        if (parsed.events.length) meta.appendChild(h('button', { class: 'pill', type: 'button', title: '到疆域图看详情', onclick: () => Dock.open('dq') }, '疆域 ', h('b', { class: 'num', text: String(parsed.events.length) }), ' 事'));
        if (meta.childNodes.length) el.appendChild(meta);
        el.appendChild(h('div', { class: 'chslot', 'data-id': i }));
        const depth=rx?.depth??Infinity;
        for (const k of ['forge', 'battle']) {
          if (!parsed[k]) continue;
          const r = RX[k];
          if (r && (r.maxDepth == null || depth <= r.maxDepth)) {
            const wrap = h('div', { class: 'extra frwrap' });
            el.appendChild(wrap);
            mountFrame(wrap,k,i,frameHtml(k,parsed[k]),{minHeight:80});
          } else {
            el.appendChild(h('div', { class: 'meta' }, h('span', { class: 'pill' }, k === 'forge' ? '锻造结果 · 已收卷' : '战斗 · 已收卷')));
          }
        }
      }
      return el;
    },
    _chk: '',
    updateChanges() {
      if (!Story.turnsEl) return;
      const slots = Array.from(Story.turnsEl.querySelectorAll('.chslot')).slice(-15);
      for (const s of slots) {
        const id = Number(s.dataset.id);
        const rows = Vars.diffFor(id);
        const sig = rows ? hash(JSON.stringify(rows)) : '';
        if (s._sig === sig) continue;
        const wasOpen = !!s.querySelector('details[open]');
        s._sig = sig;
        s.textContent = '';
        const node = changesNode(rows);
        if (node) { if (wasOpen) node.open = true; s.appendChild(node); }
      }
    },
    /* 关掉某层楼的编辑框；force 时连同楼层一起重绘 */
    closeEditor(id, force) {
      const had = Story.editing.has(id);
      Story.editing.delete(id);
      const rec = Story.rendered.get(id);
      if (!rec) return;
      const box = rec.el.querySelector(':scope > .editbox');
      if (box) box.remove();
      rec.el.classList.remove('editing');
      Array.from(rec.el.children).forEach(c => { if (c.dataset.qqHid) { c.style.display = ''; delete c.dataset.qqHid; } });
      if (force || had) rec.sig = '';
    },
    editTurn(el, id) {
      const chat = chatArr();
      const m = chat[id];
      if (!m || el.querySelector(':scope > .editbox')) return;
      if (Story.busy && id >= chat.length - 1) { UI.toast('正在生成，请等写完或先停笔'); return; }
      el.classList.remove('showacts');
      const isUser = el.classList.contains('userturn');
      const orig = String(m.mes || '');
      Story.editing.set(id, { date: m.send_date, user: !!m.is_user, name: m.name });
      const ta = h('textarea', { 'aria-label': '编辑原文', spellcheck: 'false' });
      ta.value = orig;
      const cnt = h('span', { class: 'eb-n num' });
      let saving = false;
      const fit = () => {
        ta.style.height = 'auto';
        /* 键盘弹出后正文区变矮：编辑框连同标题与「保存」都要放得进正文区 */
        const area = Story.scrollEl && Story.scrollEl.clientHeight ? Story.scrollEl.clientHeight - 120 : visH() * 0.5;
        const cap = Math.max(96, Math.min(visH() * 0.5, area));
        ta.style.height = Math.min(cap, Math.max(isUser ? 96 : 180, ta.scrollHeight + 2)) + 'px';
      };
      ta.addEventListener('qq-refit', fit);
      const upd = () => { cnt.textContent = ta.value.length + ' 字' + (ta.value !== orig ? ' · 已改动' : ''); };
      const close = () => { Story.closeEditor(id); Story.renderSoon(0); };
      const saveBtn = h('button', { class: 'btn pri sm2', type: 'button' }, '保存');
      const save = async () => {
        if (saving) return;
        const text = ta.value;
        if (text === orig) { close(); UI.toast('内容未改动'); return; }
        saving = true;
        saveBtn.disabled = true;
        saveBtn.textContent = '保存中…';
        try {
          await Native.edit(id, text);
          Story.closeEditor(id, true);
          UI.toast('已保存');
          Story.render({ noAnim: true });
        } catch (e) {
          saving = false;
          saveBtn.disabled = false;
          saveBtn.textContent = '保存';
          UI.toast('保存失败：' + (e.message || e));
        }
      };
      saveBtn.addEventListener('click', save);
      ta.addEventListener('input', () => { fit(); upd(); });
      ta.addEventListener('keydown', e => {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (ta.value === orig) close(); else UI.confirm('放弃这次修改？', '放弃').then(ok => { if (ok) close(); }); }
        else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); }
      });
      const box = h('div', { class: 'editbox' },
        h('div', { class: 'eb-h' }, h('b', { text: isUser ? '修改发言' : '编辑原文' }), h('span', { class: 'num', text: '第 ' + id + ' 楼' }), cnt),
        ta,
        h('div', { class: 'row' },
          h('span', { class: 'eb-tip', text: 'Ctrl + Enter 保存 · Esc 取消' }),
          h('button', { class: 'btn sm2', type: 'button', onclick: () => { if (ta.value === orig) close(); else UI.confirm('放弃这次修改？', '放弃').then(ok => { if (ok) close(); }); } }, '取消'),
          saveBtn));
      Array.from(el.children).forEach(c => {
        if (!isUser && c.classList.contains('turn-h')) return;
        if (c.style.display !== 'none') { c.dataset.qqHid = '1'; c.style.display = 'none'; }
      });
      el.classList.add('editing');
      el.appendChild(box);
      upd();
      fit();
      try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); }
      ta.setSelectionRange(0, 0);
      later(() => { try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* 旧浏览器 */ } }, 40);
    },
    async removeTurn(id) {
      if (Story.busy) { UI.toast('正在生成，请等写完或先停笔'); return; }
      if (!await UI.confirm('删除第 ' + id + ' 楼？此操作与酒馆原生删除相同，无法撤销。', '删除')) return;
      try { await Native.remove(id); Story.renderSoon(60); } catch (e) { UI.toast('删除失败：' + (e.message || e)); }
    },
    copyTurn(id) {
      const m = chatArr()[id];
      if (!m) return;
      const text = parseMsg(m.mes, false).body.replace(/\[HX\|([^|\]]*)\|[^|\]]*\|([^|\]]*)\|[^\]]*\]/g, '“$2”').trim();
      const nav = P.navigator;
      if (nav.clipboard && nav.clipboard.writeText) nav.clipboard.writeText(text).then(() => UI.toast('已复制'), () => UI.toast('复制失败'));
      else UI.toast('此环境不支持复制');
    },
    streamTick: false,
    onStream() {
      if (Story.streamTick) return;
      Story.streamTick = true;
      later(() => frame(() => {
        Story.streamTick = false;
        const chat = chatArr();
        const n = chat.length;
        const m = chat[n - 1];
        if (!Story.busy) Story.setBusy(true);
        const rec = Story.rendered.get(n - 1);
        if (m && roleOf(m) === 'assistant' && rec && rec.el._qq && rec.el._qq.stream && rec.sig.indexOf('|S|') > 0) {
          const near = Story.nearBottom();
          rec.el._qq.stream(String(m.mes || ''), reasoningOf(m));
          rec.el._raw = String(m.mes || '');
          rec.el._rs = reasoningOf(m);
          if (Story.pendingEl) Story.render();
          if (near) Story.toBottom(false);
        } else Story.render();
      }), 50);
    },
    setBusy(b) {
      if (Story.busy === b) return;
      Story.busy = b;
      UI.renderBusy();
      Story.renderSoon(0);
    },
    syncBusy() {
      const b = !!Story.gen || Native.stopVisible();
      Story.setBusy(b);
    },
  };

  /* ================================================================ */
  /* 快速回复选项                                                      */
  /* ================================================================ */
  /* 选项面板未自选主题时，配色随前端昼夜 */
  const OPT_CSS = `html body .qr-panel[data-theme="modern"]{--bg-card:rgba(var(--qq-c-silk0),.9);--bg-block:rgba(var(--qq-c-silk0),.55);--border:var(--qq-line);--border-s:var(--qq-line-2);
--text:var(--qq-ink-1);--text-sub:var(--qq-ink-2);--text-dim:var(--qq-ink-3);--accent:var(--qq-zhu);--accent-soft:var(--qq-zhu-wash);--glow:rgba(var(--qq-c-zhu),.28);
--shadow:0 18px 34px -26px rgba(var(--qq-c-shade),.8);--font:var(--qq-kai);
border-radius:4px!important;box-shadow:inset 0 0 0 3px rgba(var(--qq-c-silk0),.7),inset 0 0 0 4px var(--qq-line),var(--shadow)!important;max-width:620px!important}
html.qq-night body .qr-panel[data-theme="modern"]{--particle-r:217;--particle-g:105;--particle-b:91}
html:not(.qq-night) body .qr-panel[data-theme="modern"]{--particle-r:169;--particle-g:52;--particle-b:42}
html body .qr-panel[data-theme="modern"] .qr-title{font-family:var(--qq-brush)!important;font-weight:400!important;font-size:1.15rem!important;letter-spacing:.2em!important}
html body .qr-panel[data-theme="modern"] .qr-option-item{border-radius:3px!important;font-family:var(--qq-kai)!important;letter-spacing:.04em;text-align:left!important;padding:10px 14px 10px 37px!important}
html body .qr-panel[data-theme="modern"] .qr-option-item::before{content:"";position:absolute;left:11px;top:50%;width:6px;height:6px;margin-top:-3px;transform:rotate(45deg);background:var(--qq-zhu);opacity:.55;transition:opacity .2s,transform .3s}
html body .qr-panel[data-theme="modern"] .qr-option-item:hover{box-shadow:0 10px 20px -16px rgba(var(--qq-c-zhu),.8)!important;transform:translateX(2px)!important}
html body .qr-panel[data-theme="modern"] .qr-option-item:hover::before{opacity:1;transform:rotate(225deg)}
html body .qr-panel[data-theme="modern"] .qr-badge{border-radius:2px!important}
html,body{background:transparent!important}`;
  function optBlendWanted() {
    try { const v = P.localStorage.getItem('qr-panel-theme'); return !v || v === 'modern'; } catch (e) { return true; }
  }
  function blendOptions(fr, wanted) {
    try {
      if (!wanted) return;
      const st = fr.contentDocument.createElement('style');
      st.textContent = OPT_CSS;
      fr.contentDocument.head.appendChild(st);
    } catch (e) { /* 跨域 */ }
  }

  const Options = {
    sig: '', host: null,
    update(chat, lastAI) {
      const host = Options.host || (Options.host = root.querySelector('#fw-opt'));
      const n = chat.length;
      const m = chat[n - 1];
      let sig = '';
      let html = null;
      if (!Story.busy && m && !m.is_system && roleOf(m) === 'assistant' && lastAI === n - 1 && RX.options && !Cover.mode) {
        const raw = String(m.mes || '');
        const options=qqParts(m).options;
        if(options){sig=chatId()+':'+(n-1)+':'+(m.swipe_id||0)+':'+hash(options);if(sig!==Options.sig)html=frameHtml('options',options)}
      }
      if (sig === Options.sig) return;
      Options.sig = sig;
      const old = Array.from(host.children);
      if (old.length) {
        host.classList.add('out');
        later(() => { old.forEach(x => x.remove()); if (!html) host.classList.remove('out'); }, 300);
      }
      if (html) {
        later(() => {
          if (Options.sig !== sig) return;
          host.classList.remove('out');
          const wanted = optBlendWanted();
          mountFrame(host, 'opt', 'lastAI', html, { minHeight: 60, onload: fr => { blendOptions(fr, wanted); if (Story.nearBottom()) later(() => Story.toBottom(true), 200); } });
        }, old.length ? 320 : 0);
      }
    },
  };

  /* ================================================================ */
  /* 侧栏总览（修炼 / 风月录 / 疆域图共用一个界面）                      */
  /* ================================================================ */
  const OV_KEYS = ['cp', 'wx', 'dq'];
  /* 侧栏里界面铺满面板、自身滚动；未激活的篇目收起，免得撑出空白 */
  const FOCUS_CSS = '.qq-head,.qq-tabs{display:none!important}.qq-stage{padding-top:4px!important}html,body{background:transparent!important}'
    + 'html{overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain}.qq-pane:not(.is-on){max-height:0!important;overflow:hidden!important}';
  const Overview = {
    host: null, frame: null, stale: true, key: 'cp', _t: 0, building: false,
    visible() { return Dock.visible() && OV_KEYS.includes(Dock.tab); },
    invalidate(ms) {
      Overview.stale = true;
      P.clearTimeout(Overview._t);
      Overview._t = later(() => { if (Overview.visible()) Overview.build(); }, ms == null ? 600 : ms);
    },
    show(key) {
      const changed = Overview.key !== key;
      Overview.key = key;
      if (!Overview.frame || Overview.stale) { Overview.build(); return; }
      Overview.activate(Overview.frame);
      if (changed) { try { Overview.frame.contentWindow.scrollTo(0, 0); } catch (e) { /* 尚未就绪 */ } }
    },
    activate(f) {
      try {
        const w = f.contentWindow, d = f.contentDocument;
        const sh = d.getElementById('qqShell');
        if (sh) sh.open = true;
        if (w.__QQ_SHELL__) w.__QQ_SHELL__.activate(Overview.key, false);
      } catch (e) { /* 尚未就绪 */ }
    },
    mapSource() {
      const chat = chatArr();
      for (let i = chat.length - 1; i >= 0 && i >= chat.length - 8; i--) {
        if(roleOf(chat[i])!=='assistant'||chat[i].is_system)continue;
        const src=qqParts(chat[i]).mapRaw;
        if(src!==null)return src;
      }
      return '';
    },
    build() {
      const host = Overview.host || (Overview.host = root.querySelector('#ovhost'));
      if (!RX.overview) {
        host.innerHTML = '';
        host.appendChild(h('div', { class: 'ovnote', html: '未找到启用的「卿卿·总览」正则，<br>修炼、风月录与疆域图暂不可用。' }));
        Overview.stale = false;
        return;
      }
      if (!chatArr().length) return;
      const old=Overview.frame;
      let state=null;
      try{
        const store=old?.contentWindow?.CultivationPanel?.store;
        state=store?.instances?.values().next().value?.state;
        if(store?.unsaved||store?.saving||state?.importText?.trim()||state?.confirmStack?.length){
          Overview.activate(old);Overview.stale=true;
          if(store?.unsaved&&!store.saving)store.flush?.();
          return;
        }
      }catch{}
      const snapshot=state?{tab:state.tab,char:state.char,forgeTab:state.forgeTab,bagSearch:state.bagSearch,bagTab:state.bagTab}:null;
      Overview.stale=false;
      const map=Overview.mapSource(),mid=resolveRef('lastAI');
      const stamp=hash(JSON.stringify([chatId(),mid,chatArr()[mid]?.swipe_id,map,Vars.data]));
      if(old?.isConnected&&Overview.stamp===stamp&&old.contentWindow?.CultivationPanel?.store?.ready){
        Overview.activate(old);return;
      }
      Overview.stamp=stamp;
      const html=frameHtml('overview',map);
      let keepTop = 0;
      try { keepTop = old ? old.contentWindow.scrollY : 0; } catch (e) { keepTop = 0; }
      const f = mountFrame(host, 'ov', 'lastAI', html, {
        revealDelay: 220,
        onload(fr) {
          try { const st = fr.contentDocument.createElement('style'); st.id = 'qq-focus-css'; st.textContent = FOCUS_CSS; fr.contentDocument.head.appendChild(st); } catch (e) { /* 忽略 */ }
          if(snapshot)try{
            const cp=fr.contentWindow.CultivationPanel,st=cp?.store?.instances?.values().next().value?.state;
            if(st){Object.assign(st,snapshot);if(cp.store.ready)cp.render()}
          }catch{}
          Overview.activate(fr);
          later(() => Overview.activate(fr), 300);
          later(() => {
            Overview.activate(fr);
            try { fr.contentWindow.scrollTo(0, keepTop); } catch (e) { /* 忽略 */ }
            if (old) { old.classList.remove('in'); later(() => old.remove(), 460); }
          }, 260);
        },
      });
      if (old) host.classList.remove('loading');
      Overview.frame = f;
    },
  };

  /* ================================================================ */
  /* 侧栏                                                              */
  /* ================================================================ */
  const Dock = {
    tab: 'cp', mobileOpen: false,
    visible() {
      if (isMobile()) return Dock.mobileOpen;
      return settings.dock;
    },
    show(t) {
      Dock.tab = t;
      root.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
      root.querySelectorAll('.mnav button').forEach(b => b.setAttribute('aria-selected', String(isMobile() ? (Dock.mobileOpen ? b.dataset.tab === t : b.dataset.tab === 'story') : b.dataset.tab === t)));
      const pane = OV_KEYS.includes(t) ? 'ov' : t;
      root.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.id === 'panel-' + pane));
      if (OV_KEYS.includes(t)) { if (Dock.visible()) Overview.show(t); }
      else if (t === 'vars') VarPanel.render();
      else if (t === 'wb') WB.ensure();
    },
    open(t) {
      if (isMobile()) Dock.mobile(t);
      else { if (!settings.dock) Dock.toggleDesktop(true); Dock.show(t); }
    },
    mobile(t) {
      const dock = root.querySelector('#dock');
      if (t === 'story') {
        Dock.mobileOpen = false;
        dock.classList.remove('on');
        root.querySelectorAll('.mnav button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === 'story')));
        return;
      }
      Dock.mobileOpen = true;
      dock.classList.add('on');
      Dock.show(t);
    },
    toggleDesktop(on) {
      settings.dock = on === undefined ? !settings.dock : on;
      saveSettings();
      app.classList.toggle('nodock', !settings.dock);
      if (settings.dock) later(() => Dock.show(Dock.tab), 60);
    },
  };

  /* ================================================================ */
  /* 变量面板                                                          */
  /* ================================================================ */
  const VarPanel = {
    filter: '', open: {}, isDirty: true, el: null,
    dirty() { VarPanel.isDirty = true; if (Dock.visible() && Dock.tab === 'vars') VarPanel.render(); },
    render() {
      const vroot = VarPanel.el || (VarPanel.el = root.querySelector('#panel-vars'));
      if (vroot.contains(root.activeElement) && root.activeElement.tagName === 'INPUT' && root.activeElement.type !== 'search') {
        root.activeElement.addEventListener('blur', () => later(VarPanel.render, 50), { once: true });
        return;
      }
      VarPanel.isDirty = false;
      const st = Vars.data || {};
      const filter = VarPanel.filter;
      const tree = h('div', { class: 'tree' });
      Object.keys(st).forEach(k => {
        const v = st[k];
        if (filter && k.indexOf(filter) < 0 && JSON.stringify(v).indexOf(filter) < 0) return;
        if (v && typeof v === 'object' && !Array.isArray(v)) tree.appendChild(VarPanel.node([k], k, v, 0));
        else tree.appendChild(VarPanel.leaf([k], k, v));
      });
      const scr = vroot.scrollTop;
      const hadFocus = root.activeElement && root.activeElement.type === 'search';
      vroot.textContent = '';
      const search = h('input', { type: 'search', 'aria-label': '搜索变量', placeholder: '搜索路径或值', value: filter });
      search.addEventListener('input', e => { VarPanel.filter = e.target.value.trim(); P.clearTimeout(VarPanel._st); VarPanel._st = later(VarPanel.render, 160); });
      vroot.appendChild(h('div', { class: 'vtool' }, search,
        h('button', { class: 'sm', type: 'button', disabled: Vars.undo.length ? null : true, onclick: () => Vars.undoLast().catch(e => UI.toast('撤销失败：' + e.message)) }, '撤销'),
        h('button', { class: 'sm', type: 'button', onclick: () => { Vars.load(); UI.toast('已重新读取'); } }, '刷新'),
        h('button', { class: 'sm', type: 'button', onclick: () => UI.copy(JSON.stringify({ stat_data: Vars.data }, null, 2)) }, '复制')));
      const where = Vars.msgId >= 0 ? '第 ' + Vars.msgId + ' 楼' : '未找到';
      vroot.appendChild(h('div', { class: 'vcard' }, h('div', { class: 'vh' }, '变量树', h('small', { class: 'num', text: Object.keys(flat(st, '', {})).length + ' 项 · 取自' + where })),
        Object.keys(st).length ? tree : h('div', { class: 'muted', text: 'MVU 变量尚未初始化。开场或第一回合结束后会自动出现。' })));
      const lg = Vars.log.slice(-14).reverse();
      vroot.appendChild(h('div', { class: 'vcard' }, h('div', { class: 'vh' }, '手动改动', h('small', { text: '最近 ' + lg.length + ' 条' })),
        h('div', { class: 'log' }, lg.length ? lg.map(r => h('div', null, h('span', { class: 'src manual', text: r.src === 'undo' ? '撤销' : '手改' }), h('span', { class: 'muted', text: label(r.path) }), h('s', { class: 'muted', text: fmtVal(r.old) }), '→', h('b', { text: fmtVal(r.val) })))
          : h('span', { class: 'muted', text: '在上方直接修改数值即可写回 MVU；叙事带来的变动见正文每回末尾。' }))));
      vroot.scrollTop = scr;
      if (hadFocus) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }
    },
    leaf(segs, k, v) {
      const id = 'v' + segs.join('_').replace(/[^\w一-龥]/g, '_');
      const row = h('div', { class: 'leaf', 'data-path': segs.join('/') });
      row.appendChild(h('label', { for: id, text: k, title: segs.join('/') }));
      const save = val => Vars.set(segs, val, 'manual').then(() => { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }).catch(e => UI.toast('写入失败：' + (e.message || e)));
      if (typeof v === 'boolean') {
        row.appendChild(h('span', null, h('button', { class: 'sw', type: 'button', role: 'switch', 'aria-checked': String(v), 'aria-label': k, id, onclick: () => save(!v) })));
      } else if (typeof v === 'number') {
        row.appendChild(h('input', { type: 'number', id, value: String(v), onchange: e => { const nv = Number(e.target.value); if (!isNaN(nv)) save(nv); } }));
      } else if (Array.isArray(v) || (v && typeof v === 'object')) {
        row.appendChild(h('input', { type: 'text', id, value: JSON.stringify(v), onchange: e => { try { save(JSON.parse(e.target.value)); } catch (x) { UI.toast('不是有效的 JSON'); } } }));
      } else {
        row.appendChild(h('input', { type: 'text', id, value: v == null ? '' : String(v), onchange: e => save(e.target.value) }));
      }
      return row;
    },
    node(segs, k, o, depth) {
      const keys = Object.keys(o);
      const path = segs.join('/');
      const d = h('details', { 'data-path': path }, h('summary', null, k, h('em', { text: keys.length + ' 项' })));
      if (VarPanel.open[path] || (depth < 1 && VarPanel.open[path] !== false) || VarPanel.filter) d.open = true;
      d.addEventListener('toggle', () => { VarPanel.open[path] = d.open; });
      keys.forEach(kk => {
        const v = o[kk];
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          if (Object.keys(v).length) d.appendChild(VarPanel.node(segs.concat(kk), kk, v, depth + 1));
          else d.appendChild(h('div', { class: 'leaf' }, h('label', { text: kk }), h('span', { class: 'muted', text: '（空）' })));
        } else d.appendChild(VarPanel.leaf(segs.concat(kk), kk, v));
      });
      return d;
    },
  };

  /* ================================================================ */
  /* 世界书面板                                                        */
  /* ================================================================ */
  const POS_LABEL = {
    before_character_definition: '角色定义前', after_character_definition: '角色定义后', before_example_messages: '示例消息前',
    after_example_messages: '示例消息后', before_author_note: '作者注释前', after_author_note: '作者注释后', at_depth: '@深度',
  };
  const STRAT_LABEL = { constant: '常驻', selective: '关键词', vectorized: '向量' };
  const LOGIC_LABEL = { and_any: '含任一', and_all: '含全部', not_all: '不全含', not_any: '全不含' };
  const OLD_LOGIC = ['and_any', 'not_all', 'not_any', 'and_all'];
  const WB = {
    book: '', entries: [], q: '', seg: 'all', sort: 'uid', hits: new Set(), loaded: false, busy: false, selfAt: 0, editing: null, dirtyForm: false,
    isNew() { return typeof th('getWorldbook') === 'function'; },
    names() {
      try { return (th('getWorldbookNames') || th('getLorebooks'))?.() || []; } catch (e) { return []; }
    },
    charBooks() {
      try { const r = th('getCharWorldbookNames')?.('current'); if (r) return [r.primary].concat(r.additional || []).filter(Boolean); } catch (e) { /* 旧版 */ }
      try { const r = th('getCharLorebooks')?.({ type: 'all' }); if (r) return [r.primary].concat(r.additional || []).filter(Boolean); } catch (e) { /* 旧版 */ }
      const w = charData()?.extensions?.world;
      return w ? [w] : [];
    },
    chatBook() { try { return th('getChatWorldbookName')?.('current') || th('getChatLorebook')?.() || ''; } catch (e) { return ''; } },
    norm(e) {
      if (e.strategy) return e;
      const pos = String(e.position || 'before_character_definition');
      const atd = pos.indexOf('at_depth') === 0;
      return {
        uid: e.uid, name: e.comment || '', enabled: !!e.enabled, __old: true,
        strategy: { type: e.type || 'selective', keys: e.keys || [], keys_secondary: { logic: OLD_LOGIC[Number(e.logic) || 0] || e.logic || 'and_any', keys: e.filters || e.keysecondary || [] } },
        position: { type: atd ? 'at_depth' : pos, role: atd ? (pos.replace(/^at_depth_as_/, '') || 'system') : 'system', depth: e.depth == null ? 4 : e.depth, order: e.order == null ? 100 : e.order },
        probability: e.probability == null ? 100 : e.probability, content: e.content || '',
      };
    },
    denorm(e) {
      return {
        uid: e.uid, comment: e.name, enabled: e.enabled, type: e.strategy.type, keys: e.strategy.keys,
        position: e.position.type === 'at_depth' ? 'at_depth_as_' + (e.position.role || 'system') : e.position.type,
        depth: e.position.depth, order: e.position.order, probability: e.probability, content: e.content,
      };
    },
    async ensure() {
      if (!WB.loaded) { WB.loaded = true; WB.pickDefault(); await WB.load(); } else WB.renderList();
    },
    pickDefault() {
      const cb = WB.charBooks();
      const all = WB.names();
      if (!WB.book || !all.includes(WB.book)) WB.book = cb[0] || WB.chatBook() || all[0] || '';
      WB.renderBar();
    },
    async load() {
      const list = root.querySelector('#wb-list');
      if (!WB.book) { list.textContent = ''; list.appendChild(h('div', { class: 'ovnote', text: '当前角色没有绑定世界书。' })); return; }
      WB.busy = true;
      list.classList.add('loading');
      try {
        const raw = WB.isNew() ? await th('getWorldbook')(WB.book) : await th('getLorebookEntries')(WB.book);
        WB.entries = (raw || []).map(WB.norm);
      } catch (e) {
        WB.entries = [];
        UI.toast('读取世界书失败：' + (e.message || e));
      }
      WB.busy = false;
      list.classList.remove('loading');
      WB.renderList();
    },
    async write(mut) {
      WB.selfAt = Date.now();
      if (WB.isNew()) {
        const upd = th('updateWorldbookWith');
        if (upd) await upd(WB.book, list => mut(list), { render: 'debounced' });
        else { const list = await th('getWorldbook')(WB.book); await th('replaceWorldbook')(WB.book, mut(list), { render: 'debounced' }); }
      } else {
        const list = (await th('getLorebookEntries')(WB.book)).map(WB.norm);
        const next = mut(list);
        await th('setLorebookEntries')(WB.book, next.filter(e => e.__touched).map(WB.denorm));
      }
      WB.selfAt = Date.now();
      await WB.load();
    },
    async patch(uid, fn) {
      await WB.write(list => list.map(e => { if (e.uid !== uid) return e; const x = fn(deep(e)); x.__touched = true; if (WB.isNew()) delete x.__touched; return x; }));
    },
    async create() {
      const base = { name: '新条目', enabled: false, content: '', strategy: { type: 'selective', keys: [] }, position: { type: 'before_character_definition', order: 100 } };
      try {
        WB.selfAt = Date.now();
        const before = new Set(WB.entries.map(e => e.uid));
        if (WB.isNew() && th('createWorldbookEntries')) await th('createWorldbookEntries')(WB.book, [base]);
        else if (th('createLorebookEntries')) await th('createLorebookEntries')(WB.book, [{ comment: base.name, enabled: false, content: '', type: 'selective', keys: [] }]);
        else throw new Error('当前酒馆助手不支持新建条目');
        await WB.load();
        const made = WB.entries.find(e => !before.has(e.uid));
        if (made) WB.openEditor(made.uid);
      } catch (e) { UI.toast('新建失败：' + (e.message || e)); }
    },
    async remove(uid) {
      const e = WB.entries.find(x => x.uid === uid);
      if (!await UI.confirm('删除世界书条目「' + (e && e.name || uid) + '」？\n（UID ' + uid + '，删除后无法撤销）', '删除')) return false;
      try {
        WB.selfAt = Date.now();
        if (WB.isNew() && th('deleteWorldbookEntries')) await th('deleteWorldbookEntries')(WB.book, x => x.uid === uid);
        else if (WB.isNew()) await WB.write(list => list.filter(x => x.uid !== uid));
        else await th('deleteLorebookEntries')(WB.book, [uid]);
        await WB.load();
        UI.toast('已删除');
        return true;
      } catch (err) { UI.toast('删除失败：' + (err.message || err)); return false; }
    },
    renderBar() {
      const sel = root.querySelector('#wb-book');
      const names = WB.names();
      const cb = new Set(WB.charBooks());
      const chatB = WB.chatBook();
      sel.textContent = '';
      const groups = [['角色世界书', names.filter(n => cb.has(n))], ['聊天世界书', chatB ? [chatB] : []], ['其他世界书', names.filter(n => !cb.has(n) && n !== chatB)]];
      for (const [lbl, arr] of groups) {
        if (!arr.length) continue;
        const g = h('optgroup', { label: lbl });
        arr.forEach(n => g.appendChild(h('option', { value: n, text: n, selected: n === WB.book ? true : null })));
        sel.appendChild(g);
      }
      sel.value = WB.book;
    },
    keyText(k) { return k instanceof RegExp || Object.prototype.toString.call(k) === '[object RegExp]' ? String(k) : String(k); },
    renderList() {
      const list = root.querySelector('#wb-list');
      if (!list) return;
      const q = WB.q.toLowerCase();
      let arr = WB.entries.slice();
      const seg = WB.seg;
      arr = arr.filter(e => {
        if (seg === 'on' && !e.enabled) return false;
        if (seg === 'off' && e.enabled) return false;
        if (seg === 'const' && e.strategy.type !== 'constant') return false;
        if (seg === 'hit' && !WB.hits.has(WB.book + '\u0000' + e.uid)) return false;
        if (!q) return true;
        return String(e.name).toLowerCase().includes(q) || String(e.uid) === q || String(e.content).toLowerCase().includes(q) || (e.strategy.keys || []).some(k => WB.keyText(k).toLowerCase().includes(q));
      });
      const s = WB.sort;
      arr.sort((a, b) => s === 'name' ? String(a.name).localeCompare(String(b.name), 'zh') : s === 'order' ? (a.position.order - b.position.order) || (a.uid - b.uid) : a.uid - b.uid);
      const on = WB.entries.filter(e => e.enabled).length;
      const hit = WB.entries.filter(e => WB.hits.has(WB.book + '\u0000' + e.uid)).length;
      root.querySelector('#wb-stat').textContent = '共 ' + WB.entries.length + ' 条 · 启用 ' + on + (hit ? ' · 本回触发 ' + hit : '') + (q || seg !== 'all' ? ' · 显示 ' + arr.length : '');
      const scr = list.scrollTop;
      list.textContent = '';
      const frag = PD.createDocumentFragment();
      for (const e of arr) frag.appendChild(WB.row(e));
      if (!arr.length) frag.appendChild(h('div', { class: 'ovnote', text: WB.entries.length ? '没有符合条件的条目' : '世界书为空' }));
      list.appendChild(frag);
      list.scrollTop = scr;
    },
    row(e) {
      const tags = [];
      tags.push(h('span', { class: 'tg ' + (e.strategy.type === 'constant' ? 'c' : 's'), text: STRAT_LABEL[e.strategy.type] || e.strategy.type }));
      if (WB.hits.has(WB.book + '\u0000' + e.uid)) tags.push(h('span', { class: 'tg hit', text: '本回触发' }));
      if (/<%[\s\S]*?%>/.test(e.content)) tags.push(h('span', { class: 'tg ejs', text: 'EJS' }));
      if (/^\s*[{[]/.test(e.content) && e.content.length > 200) tags.push(h('span', { class: 'tg save', text: '数据' }));
      const pos = e.position.type === 'at_depth' ? '@' + e.position.depth : (POS_LABEL[e.position.type] || e.position.type);
      const keys = (e.strategy.keys || []).map(WB.keyText);
      const meta = h('small', null, 'UID ' + e.uid, ' · ', pos, ' · 序 ' + e.position.order, ' · ' + String(e.content || '').length + ' 字', keys.length ? ' · ' + keys.slice(0, 3).join('、') + (keys.length > 3 ? '…' : '') : '');
      const sw = h('button', { class: 'sw', type: 'button', role: 'switch', 'aria-checked': String(!!e.enabled), 'aria-label': '启用', title: e.enabled ? '点击停用' : '点击启用' });
      sw.addEventListener('click', async () => {
        const next = !e.enabled;
        sw.setAttribute('aria-checked', String(next));
        try { await WB.patch(e.uid, x => { x.enabled = next; return x; }); } catch (err) { sw.setAttribute('aria-checked', String(!next)); UI.toast('写入失败：' + (err.message || err)); }
      });
      return h('div', { class: 'wbe' + (e.enabled ? '' : ' off'), 'data-uid': e.uid },
        sw,
        h('div', { class: 't', onclick: () => WB.openEditor(e.uid) }, h('b', { text: e.name || '（未命名）' }), h('small', null, tags, meta)),
        h('button', { class: 'open', type: 'button', title: '编辑', onclick: () => WB.openEditor(e.uid) }, '编辑'));
    },
    openEditor(uid) {
      const e = WB.entries.find(x => x.uid === uid);
      if (!e) return;
      WB.editing = deep(e);
      const ed = root.querySelector('#wb-ed');
      const f = ed.querySelector('.wb-form');
      f.textContent = '';
      ed.querySelector('header b').textContent = (e.name || '（未命名）') + ' · UID ' + e.uid;
      const x = WB.editing;
      const keysToText = arr => (arr || []).map(WB.keyText).join(', ');
      const inName = h('input', { type: 'text', value: x.name || '' });
      const inOn = h('button', { class: 'sw', type: 'button', role: 'switch', 'aria-checked': String(!!x.enabled), onclick: () => inOn.setAttribute('aria-checked', String(inOn.getAttribute('aria-checked') !== 'true')) });
      const inType = h('select', null, Object.keys(STRAT_LABEL).map(k => h('option', { value: k, text: STRAT_LABEL[k] + '（' + k + '）', selected: x.strategy.type === k ? true : null })));
      const inKeys = h('input', { type: 'text', value: keysToText(x.strategy.keys), placeholder: '逗号分隔；/正则/ 也可' });
      const sec = x.strategy.keys_secondary || { logic: 'and_any', keys: [] };
      const inLogic = h('select', null, Object.keys(LOGIC_LABEL).map(k => h('option', { value: k, text: LOGIC_LABEL[k], selected: sec.logic === k ? true : null })));
      const inSec = h('input', { type: 'text', value: keysToText(sec.keys), placeholder: '次要关键词，逗号分隔' });
      const inPos = h('select', null, Object.keys(POS_LABEL).concat(POS_LABEL[x.position.type] ? [] : [x.position.type]).map(k => h('option', { value: k, text: POS_LABEL[k] || k, selected: x.position.type === k ? true : null })));
      const inRole = h('select', null, ['system', 'user', 'assistant'].map(k => h('option', { value: k, text: { system: '系统', user: '用户', assistant: 'AI' }[k], selected: (x.position.role || 'system') === k ? true : null })));
      const inDepth = h('input', { type: 'number', min: '0', value: String(x.position.depth == null ? 4 : x.position.depth) });
      const inOrder = h('input', { type: 'number', value: String(x.position.order == null ? 100 : x.position.order) });
      const inProb = h('input', { type: 'number', min: '0', max: '100', value: String(x.probability == null ? 100 : x.probability) });
      const inContent = h('textarea', { spellcheck: 'false' });
      inContent.value = x.content || '';
      const cnt = h('span', { class: 'muted', text: '' });
      const upd = () => { cnt.textContent = inContent.value.length + ' 字'; };
      upd();
      const keyRow = h('div', { class: 'g2' }, h('label', null, '主要关键词', inKeys), h('div', { class: 'g2' }, h('label', null, '次要逻辑', inLogic), h('label', null, '次要关键词', inSec)));
      const depthRow = h('div', { class: 'g2' }, h('label', null, '深度', inDepth), h('label', null, '角色', inRole));
      const sync = () => { keyRow.hidden = inType.value === 'constant'; depthRow.hidden = inPos.value !== 'at_depth'; };
      inType.addEventListener('change', sync); inPos.addEventListener('change', sync); sync();
      add(f, [
        /^\s*[{[]/.test(x.content) && x.content.length > 200 ? h('div', { class: 'wb-warn', text: '此条目内容为 JSON 数据（如修炼存档），手动修改前请确认格式正确，否则相关界面会转为只读。' }) : null,
        /<%[\s\S]*?%>/.test(x.content) ? h('div', { class: 'wb-warn', text: '此条目包含 EJS 模板（<% %>），属于剧情控制逻辑，修改时请保持语法完整。' }) : null,
        h('label', null, '条目名称', inName),
        h('div', { class: 'inline' }, inOn, '启用此条目'),
        h('div', { class: 'g2' }, h('label', null, '触发策略', inType), h('label', null, '触发概率 %', inProb)),
        keyRow,
        h('div', { class: 'g2' }, h('label', null, '插入位置', inPos), h('label', null, '插入顺序', inOrder)),
        depthRow,
        h('label', null, h('span', null, '内容 ', cnt), inContent)]);
      const collect = () => {
        const parseKeys = s => String(s).split(/[,，\n]/).map(t => t.trim()).filter(Boolean).map(t => { const m = t.match(/^\/(.+)\/([gimsuy]*)$/); if (m) { try { return new P.RegExp(m[1], m[2]); } catch (err) { return t; } } return t; });
        const y = deep(WB.entries.find(z => z.uid === uid) || x);
        y.name = inName.value;
        y.enabled = inOn.getAttribute('aria-checked') === 'true';
        y.strategy = Object.assign({}, y.strategy, { type: inType.value, keys: parseKeys(inKeys.value), keys_secondary: { logic: inLogic.value, keys: parseKeys(inSec.value) } });
        y.position = Object.assign({}, y.position, { type: inPos.value, order: Number(inOrder.value) || 0 });
        if (inPos.value === 'at_depth') { y.position.depth = Number(inDepth.value) || 0; y.position.role = inRole.value; }
        y.probability = Math.max(0, Math.min(100, Number(inProb.value)));
        y.content = inContent.value;
        return y;
      };
      WB.dirtyForm = false;
      f.oninput = () => { WB.dirtyForm = true; upd(); };
      f.onchange = () => { WB.dirtyForm = true; };
      ed._collect = collect;
      ed._uid = uid;
      ed.classList.add('on');
      later(() => f.scrollTop = 0, 0);
    },
    async closeEditor(force) {
      const ed = root.querySelector('#wb-ed');
      if (!force && WB.dirtyForm && !await UI.confirm('放弃未保存的修改？', '放弃')) return;
      ed.classList.remove('on');
      WB.editing = null;
      WB.dirtyForm = false;
    },
    async saveEditor() {
      const ed = root.querySelector('#wb-ed');
      if (!ed._collect) return;
      const y = ed._collect();
      try {
        await WB.patch(ed._uid, () => y);
        WB.dirtyForm = false;
        UI.toast('已保存到「' + WB.book + '」');
        WB.closeEditor(true);
      } catch (e) { UI.toast('保存失败：' + (e.message || e)); }
    },
    onExternalUpdate(name) {
      if (!WB.loaded || name !== WB.book || Date.now() - WB.selfAt < 1500) return;
      P.clearTimeout(WB._t);
      WB._t = later(() => { if (!root.querySelector('#wb-ed').classList.contains('on')) WB.load(); }, 500);
    },
    onActivated(list) {
      WB.hits = new Set((Array.isArray(list) ? list : []).map(e => (e.world || '') + '\u0000' + e.uid));
      if (WB.loaded && Dock.tab === 'wb') WB.renderList();
    },
  };

  /* ================================================================ */
  /* 开场卷轴（覆盖层）                                                */
  /* ================================================================ */
  const Cover = {
    mode: null, review: false, el: null, stage: null, frames: {}, holdUntilGen: false, switching: 0,
    init() {
      Cover.el = root.querySelector('#cover');
      Cover.stage = root.querySelector('#cover-stage');
    },
    want(chat) {
      const n = chat.length;
      const t0 = n ? String(chat[0].mes || '') : '';
      if (Cover.review && RX.intro) return 'intro';
      if (n === 1 && t0.includes('【开场介绍】') && RX.intro) return 'intro';
      if (n === 1 && t0.includes('【自选开场】') && RX.setup) return 'setup';
      if (n > 1 && Cover.mode === 'setup' && Cover.holdUntilGen) return 'setup';
      return null;
    },
    update(chat) {
      const want = Cover.want(chat);
      if (want === 'setup' && chat.length === 1) Cover.holdUntilGen = true;
      root.querySelector('#cover-back').hidden = want !== 'setup';
      root.querySelector('#cover-close').hidden = !Cover.review;
      root.querySelector('#cover-title').textContent = want === 'intro' ? (Cover.review ? '卷首 · 开场介绍（翻阅）' : '卷首 · 择一开场') : '序章 · 自选开场';
      if (want === Cover.mode) return;
      const prev = Cover.mode;
      Cover.mode = want;
      if (!want) {
        Cover.el.classList.remove('on');
        Cover.holdUntilGen = false;
        /* 自选开场的发送流程在界面里完成，延迟销毁以免打断 */
        const old = Object.values(Cover.frames);
        Cover.frames = {};
        later(() => old.forEach(f => { f.classList.add('gone'); f.classList.remove('in'); }), 800);
        later(() => old.forEach(f => f.remove()), prev === 'setup' ? 30000 : 900);
        Story.firstPaint = false;
        Story.turnsEl.querySelectorAll('.turn,.userturn,.prolog').forEach((el, i, all) => { if (i >= all.length - 3) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); } });
        later(() => Story.toBottom(false), 40);
        return;
      }
      Cover.el.classList.add('on');
      const html = frameHtml(want, String(chat[0] && chat[0].mes || ''));
      const inner = root.querySelector('#cover-inner');
      const olds = Object.keys(Cover.frames).map(k => Cover.frames[k]);
      Cover.frames = {};
      const f = mountFrame(inner, want, 0, html, {
        minHeight: 200, revealDelay: 120, title: want === 'intro' ? '开场介绍' : '自选开场',
        onload: () => {
          olds.forEach(o => { o.classList.add('gone'); o.classList.remove('in'); later(() => o.remove(), prev === 'setup' ? 30000 : 700); });
          Cover.stage.scrollTo({ top: 0, behavior: 'auto' });
        },
      });
      Cover.frames[want] = f;
    },
    expectSwitch() { Cover.switching = Date.now(); },
    onGenStart() {
      if (Cover.mode === 'setup' && Cover.holdUntilGen) { Cover.holdUntilGen = false; Story.render(); }
    },
    openReview() {
      if (chatArr().length <= 1 && !String(chatArr()[0] && chatArr()[0].mes || '').match(/【(?:开场介绍|自选开场)】/)) { Cover.rechoose(); return; }
      Cover.review = true;
      Story.render();
    },
    close() { Cover.review = false; Story.render(); },
    async rechoose() {
      const f = th('setChatMessages');
      if (!f) { UI.toast('setChatMessages 不可用'); return; }
      if (chatArr().length > 1) { Cover.openReview(); return; }
      await f([{ message_id: 0, swipe_id: 0 }], { refresh: 'affected' });
      later(() => Story.render(), 80);
    },
  };

  /* ================================================================ */
  /* 输入区                                                            */
  /* ================================================================ */
  const Compose = {
    ta: null,
    init() {
      const ta = Compose.ta = root.querySelector('#ta');
      ta.addEventListener('input', () => { Compose.fit(); Compose.mirror(); });
      ta.addEventListener('keydown', e => {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key !== 'Enter') return;
        const mod = e.ctrlKey || e.metaKey;
        if (mod || (settings.enterSend && !e.shiftKey && !isMobile())) { e.preventDefault(); Compose.send(); }
      });
      root.querySelector('#send').addEventListener('click', () => { if (Story.busy) Native.stop(); else Compose.send(); });
      root.querySelector('#regen').addEventListener('click', () => { if (!Story.busy) Native.regenerate(); });
      root.querySelector('#cont').addEventListener('click', () => { if (!Story.busy) Native.continue(); });
      const nt = Native.textarea();
      if (nt && nt.value) { ta.value = nt.value; Compose.fit(); }
      Compose.hint();
    },
    hint() { root.querySelector('#hint-key').textContent = settings.enterSend ? 'Enter 发送 · Shift+Enter 换行' : 'Ctrl + Enter 发送'; },
    mirror() { const nt = Native.textarea(); if (nt && nt.value !== Compose.ta.value) nt.value = Compose.ta.value; },
    fit() { const ta = Compose.ta; ta.style.height = 'auto'; ta.style.height = Math.min(180, ta.scrollHeight + 2) + 'px'; },
    set(v) { Compose.ta.value = v; Compose.fit(); Compose.mirror(); if (!isMobile()) Compose.ta.focus(); if (isMobile() && Dock.mobileOpen) Dock.mobile('story'); },
    send() {
      if (Story.busy) return;
      const v = Compose.ta.value;
      if (!v.trim() && !chatArr().length) return;
      if (!Native.send(v)) { UI.toast('发送失败：未找到酒馆输入框'); return; }
      Compose.ta.value = '';
      Compose.fit();
      Options.sig = '#';
      const host = root.querySelector('#fw-opt');
      host.classList.add('out');
      later(() => { host.textContent = ''; host.classList.remove('out'); }, 300);
      later(() => Story.render({ force: true }), 50);
    },
    fromNative() { const nt = Native.textarea(); if (nt) { Compose.ta.value = nt.value; Compose.fit(); } },
  };

  /* ================================================================ */
  /* 界面骨架 & 通用浮层                                               */
  /* ================================================================ */
  const UI = {
    toast(msg) {
      const t = root && root.querySelector('#toast');
      if (!t) return;
      t.textContent = msg;
      t.classList.add('on');
      P.clearTimeout(UI._tt);
      UI._tt = later(() => t.classList.remove('on'), 2000);
    },
    copy(s) {
      const nav = P.navigator;
      if (nav.clipboard && nav.clipboard.writeText) nav.clipboard.writeText(s).then(() => UI.toast('已复制'), () => UI.toast('复制失败'));
      else UI.toast('此环境不支持复制');
    },
    confirm(text, okText) {
      return new Promise(resolve => {
        const dlg = root.querySelector('#dialog');
        dlg.querySelector('p').textContent = text;
        const ok = dlg.querySelector('[data-ok]'), no = dlg.querySelector('[data-no]');
        ok.textContent = okText || '确定';
        const done = v => { dlg.classList.remove('on'); ok.onclick = no.onclick = dlg.onclick = null; resolve(v); };
        ok.onclick = () => done(true);
        no.onclick = () => done(false);
        dlg.onclick = e => { if (e.target === dlg) done(false); };
        dlg.classList.add('on');
        later(() => ok.focus(), 50);
      });
    },
    lightbox(src) {
      const lb = root.querySelector('#lightbox');
      lb.querySelector('img').src = src;
      lb.classList.add('on');
    },
    renderTop() {
      if (!root) return;
      const g = p => Vars.get(p);
      const era = g('世界信息.年号年份') || '', mo = g('世界信息.历法.月'), dy = g('世界信息.历法.日');
      const date = era + (mo ? ' ' + monthCn(mo) + '月' + dayCn(dy) : '');
      const loc = [g('主角.所在区域.行省'), g('主角.所在区域.郡县'), g('主角.所在区域.详细地区')].filter(Boolean).join(' · ');
      const un = Number(g('世界信息.动乱度')) || 0;
      root.querySelector('#c-date').textContent = date || '—';
      root.querySelector('#m-date').textContent = (date || '—') + (loc ? '  ·  ' + loc : '');
      root.querySelector('#c-loc').textContent = loc || '—';
      root.querySelector('#c-unt').textContent = '动乱 ' + un;
      const u = root.querySelector('#c-un .gauge u');
      u.style.width = Math.min(100, un) + '%';
      u.style.background = un >= 70 ? 'var(--qq-zhu)' : un >= 40 ? 'var(--qq-jin)' : 'var(--qq-dai)';
    },
    renderBusy() {
      if (!root) return;
      const b = Story.busy;
      const send = root.querySelector('#send');
      send.classList.toggle('stop', b);
      send.querySelector('span').textContent = b ? '停笔' : '落笔';
      send.title = b ? '停止生成' : '发送';
      const rt = Native.regenTarget();
      const regen = root.querySelector('#regen');
      regen.disabled = b || !rt;
      regen.textContent = rt === 'trigger' ? '回复' : '重写';
      regen.title = rt === 'trigger' ? '最后一楼是你的发言：让 AI 直接回复' : rt ? '重写最后一回（旧版保留，可左右翻看）' : '当前没有可重写的回合';
      root.querySelector('#cont').disabled = b;
      const mode = root.querySelector('#mode');
      mode.textContent = b ? '落笔中…' : '酒馆';
      mode.classList.toggle('busy', b);
    },
    menu() {
      const box = root.querySelector('#menu');
      const btn = root.querySelector('#b-menu');
      if (box.classList.contains('on')) { UI.closeMenu(); return; }
      box.textContent = '';
      const item = (txt, fn, small) => h('button', { type: 'button', onclick: () => { UI.closeMenu(); fn(); } }, txt, small ? h('small', { text: small }) : null);
      box.append(h('h6', { text: '常用' }));
      if (typeof P.openCharacterPokedex === 'function') box.append(item('角色图鉴', () => P.openCharacterPokedex('viewer')));
      const bgm = PD.querySelector('[data-bgm-player]');
      if (bgm) box.append(item('BGM 播放器', () => { const f = bgm.shadowRoot && bgm.shadowRoot.querySelector('.fab'); if (f) f.click(); else UI.toast('未找到播放器按钮'); }));
      box.append(item('序章 · 开场介绍', () => Cover.openReview()));
      const nativeBtns = Array.from(PD.querySelectorAll('#qr--bar .qr--button, #qr--bar [id^="script_container_"] .menu_button')).filter((b, i, a) => a.indexOf(b) === i && (b.textContent || '').trim() && !(b.textContent || '').includes(BTN_NAME));
      if (nativeBtns.length) {
        box.append(h('hr'), h('h6', { text: '脚本与快速回复' }));
        nativeBtns.forEach(b => box.append(item((b.textContent || '').trim(), () => { if (P.jQuery) P.jQuery(b).trigger('click'); else b.click(); })));
      }
      box.append(h('hr'), h('h6', { text: '显示' }));
      box.append(item('正文字号', () => UI.cycleFont(), (settings.fs || 17) + 'px'));
      loadCg();
      const cgState = !settings.cg ? '关' : !CG.from ? '开 · 无 cg脚本' : !CG.on ? '开 · cg脚本已停用' : '开 · ' + CG.from + ' ' + CG.classes.length;
      box.append(item('插图（CG）', () => { settings.cg = !settings.cg; saveSettings(); Story.render(); UI.toast(settings.cg ? '已显示插图' : '已隐藏插图'); }, cgState));
      box.append(item('网络字体', () => { settings.webfont = !settings.webfont; saveSettings(); UI.toast(settings.webfont ? '已启用网络字体，重新载入前端后生效' : '已改用系统字体，重新载入前端后生效'); }, settings.webfont ? '文楷 · 毛笔' : '系统'));
      box.append(item('流云飞花', () => { settings.scenery = !settings.scenery; saveSettings(); app.classList.toggle('lite', !settings.scenery); }, settings.scenery ? '动' : '静'));
      box.append(item('回车直接发送', () => { settings.enterSend = !settings.enterSend; saveSettings(); Compose.hint(); }, settings.enterSend ? '开' : '关'));
      if (!isMobile()) box.append(item('侧栏', () => Dock.toggleDesktop(), settings.dock ? '显示' : '隐藏'));
      if (P.matchMedia('(pointer: coarse)').matches) box.append(item('输入防遮挡', () => {
        settings.kbGuard = settings.kbGuard === false;
        saveSettings();
        if (UI.kbReset) UI.kbReset();
        UI.toast(settings.kbGuard ? '已开启：键盘挡住输入框时自动把界面上移' : '已关闭输入防遮挡');
      }, settings.kbGuard === false ? '关' : '自动'));
      const fsOk = !!(PD.fullscreenEnabled && PD.documentElement.requestFullscreen);
      if (fsOk) box.append(item(PD.fullscreenElement ? '退出全屏' : '全屏显示', () => UI.toggleFullscreen(), '浏览器'));
      box.append(h('hr'));
      box.append(item('重新载入前端', () => FE.reload()));
      box.append(item('返回酒馆原生界面', () => FE.setEnabled(false), '随时可回'));
      box.append(h('h6', { text: '卿卿前端 v' + VERSION }));
      box.classList.add('on');
      btn.setAttribute('aria-expanded', 'true');
    },
    toggleFullscreen() {
      try {
        if (PD.fullscreenElement) PD.exitFullscreen();
        else PD.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(e => UI.toast('无法进入全屏：' + (e.message || e)));
      } catch (e) { UI.toast('此浏览器不支持全屏'); }
    },
    closeMenu() { root.querySelector('#menu').classList.remove('on'); root.querySelector('#b-menu').setAttribute('aria-expanded', 'false'); },
    cycleFont() {
      const sizes = [15, 16, 17, 18, 19, 21];
      const i = sizes.indexOf(settings.fs);
      settings.fs = sizes[(i + 1) % sizes.length];
      saveSettings();
      app.style.setProperty('--fs', settings.fs + 'px');
      UI.toast('正文字号 ' + settings.fs + 'px');
    },
  };

  const TEMPLATE = `
<div class="app" id="app">
  <header class="top">
    <div class="brand">
      <span class="seal" aria-hidden="true">卿</span>
      <div><b id="b-name">卿卿</b> <small>靖安风云</small></div>
      <span class="mode" id="mode">酒馆</span>
    </div>
    <div class="chips">
      <span class="chip"><i>时</i><span id="c-date">—</span></span>
      <span class="chip loc"><i>地</i><span id="c-loc">—</span></span>
      <span class="chip" id="c-un"><span class="gauge"><u></u></span><span id="c-unt" class="num">动乱 —</span></span>
    </div>
    <div class="tools">
      <button class="ib" id="b-prol" type="button" title="序章：开场介绍">序章</button>
      <button class="ib" data-act="theme" type="button" title="昼夜切换">夜</button>
      <button class="ib" id="b-menu" type="button" aria-haspopup="true" aria-expanded="false" title="工具与设置">器</button>
      <button class="ib exit" id="b-exit" type="button" title="退出前端，回到酒馆原生界面">退出</button>
      <div class="menu" id="menu" role="menu"></div>
    </div>
  </header>
  <div class="main">
    <section class="story" aria-label="正文">
      <div class="scenery" aria-hidden="true">
        <div class="moon"></div>
        <svg class="birds" viewBox="0 0 120 46"><path d="M4 22q7-8 13 0q6-8 13 0"/><path d="M46 10q5-6 10 0q5-6 10 0"/><path d="M80 30q4-5 8 0q4-5 8 0"/></svg>
        <div class="mist m3"></div>
        <svg class="hills" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice">
          <path class="hill1" d="M0 286C70 262 120 214 190 204C250 196 282 236 330 230C392 222 418 128 500 112C566 100 604 182 664 196C724 210 748 168 810 164C880 160 900 228 960 226C1030 224 1068 96 1160 84C1240 74 1272 176 1340 192C1410 208 1450 168 1510 172C1556 176 1580 200 1600 206V420H0Z"/>
          <path class="hill2" d="M0 338C90 316 140 270 222 266C300 262 334 304 400 300C478 296 512 232 590 228C668 224 700 290 774 300C858 312 890 254 968 250C1052 246 1090 310 1170 314C1250 318 1290 262 1370 258C1450 254 1520 300 1600 296V420H0Z"/>
          <path class="hill3" d="M0 392C120 372 210 344 330 352C450 360 520 338 640 346C770 354 840 330 970 340C1100 350 1180 376 1310 368C1430 360 1510 374 1600 370V420H0Z"/>
        </svg>
        <div class="mist m1"></div>
        <div class="mist m2"></div>
        <span class="petal"></span><span class="petal"></span><span class="petal"></span><span class="petal"></span>
      </div>
      <div class="mchips"><span class="chip"><span id="m-date">—</span></span></div>
      <div class="scroll" id="scroll"><div class="sheet" id="sheet">
        <button class="sm more" id="more" type="button" hidden></button>
        <div class="empty" id="empty" hidden>尚未开启聊天</div>
        <div id="turns"></div>
        <div class="optwrap frwrap" id="fw-opt"></div>
      </div></div>
      <div class="composer">
        <div class="cwrap">
          <div class="row">
            <textarea class="ta" id="ta" rows="1" placeholder="写下你的举动或台词……" aria-label="输入行动"></textarea>
            <button class="btn lab" id="cont" type="button" title="让 AI 接着写">续写</button>
            <button class="btn lab" id="regen" type="button" title="重写最后一回（保留旧版）">重写</button>
            <button class="btn pri" id="send" type="button"><span>落笔</span></button>
          </div>
          <div class="hint"><span>快速回复在正文末尾；最后一回标题右侧可翻看、重写、续写，每回都能编辑原文</span><span id="hint-key"></span></div>
        </div>
      </div>
    </section>
    <aside class="dock" id="dock" aria-label="状态面板">
      <div class="tabs" role="tablist">
        <button class="tab" role="tab" data-tab="cp" aria-selected="true">修炼</button>
        <button class="tab" role="tab" data-tab="wx" aria-selected="false">风月录</button>
        <button class="tab" role="tab" data-tab="dq" aria-selected="false">疆域图</button>
        <button class="tab" role="tab" data-tab="vars" aria-selected="false">变量</button>
        <button class="tab" role="tab" data-tab="wb" aria-selected="false">世界书</button>
      </div>
      <div class="panels">
        <div class="panel ovpanel on" id="panel-ov" role="tabpanel"><div class="ovhost frwrap" id="ovhost"></div></div>
        <div class="panel" id="panel-vars" role="tabpanel"></div>
        <div class="panel" id="panel-wb" role="tabpanel" style="padding:0;overflow:hidden">
          <div class="wb">
            <div class="vtool"><select id="wb-book" aria-label="选择世界书"></select>
              <button class="sm" type="button" id="wb-reload" title="重新读取">刷新</button>
              <button class="sm" type="button" id="wb-new" title="新建条目">新建</button></div>
            <div class="vtool"><input type="search" id="wb-q" placeholder="搜索名称、关键词、内容或 UID" aria-label="搜索世界书">
              <select id="wb-sort" aria-label="排序" style="flex:0 0 auto;width:auto"><option value="uid">按 UID</option><option value="order">按顺序</option><option value="name">按名称</option></select></div>
            <div><div class="wb-seg" id="wb-seg">
              <button type="button" data-seg="all" aria-pressed="true">全部</button><button type="button" data-seg="on" aria-pressed="false">已启用</button>
              <button type="button" data-seg="off" aria-pressed="false">已停用</button><button type="button" data-seg="const" aria-pressed="false">常驻</button>
              <button type="button" data-seg="hit" aria-pressed="false">本回触发</button></div>
              <div class="wb-stat" id="wb-stat"></div></div>
            <div class="wb-list" id="wb-list"></div>
          </div>
          <div class="wb-ed" id="wb-ed">
            <header><button class="sm" type="button" data-wb="back">返回</button><b></b></header>
            <div class="wb-form"></div>
            <footer><button class="sm warn" type="button" data-wb="del">删除</button><span class="sp"></span>
              <button class="sm" type="button" data-wb="back">取消</button><button class="sm pri" type="button" data-wb="save">保存</button></footer>
          </div>
        </div>
      </div>
    </aside>
  </div>
  <nav class="mnav" aria-label="底部导航">
    <button data-tab="story" aria-selected="true"><span class="g">卷</span>正文</button>
    <button data-tab="cp" aria-selected="false"><span class="g">修</span>修炼</button>
    <button data-tab="wx" aria-selected="false"><span class="g">风</span>风月</button>
    <button data-tab="dq" aria-selected="false"><span class="g">疆</span>疆域</button>
    <button data-tab="vars" aria-selected="false"><span class="g">数</span>变量</button>
    <button data-tab="wb" aria-selected="false"><span class="g">书</span>世界书</button>
  </nav>
  <div class="cover" id="cover" aria-label="开场">
    <div class="cover-bar">
      <span class="seal" aria-hidden="true" style="width:28px;height:28px;font-size:15px">卿</span>
      <span class="ttl" id="cover-title">卷首</span>
      <button class="ib" id="cover-back" type="button" hidden title="回到开场选择">重选开场</button>
      <button class="ib" id="cover-close" type="button" hidden>回到正文</button>
      <button class="ib" data-act="theme" type="button">夜</button>
      <button class="ib exit" id="cover-native" type="button" title="退出前端，回到酒馆原生界面">退出</button>
    </div>
    <div class="cover-stage" id="cover-stage"><div class="cover-inner frwrap" id="cover-inner"></div></div>
  </div>
  <div class="dialog" id="dialog" role="dialog" aria-modal="true"><div class="box"><p></p><div class="row"><button class="btn sm2" type="button" data-no>取消</button><button class="btn pri sm2" type="button" data-ok>确定</button></div></div></div>
  <div class="lightbox" id="lightbox"><img alt="插图"></div>
  <div class="toast" id="toast" role="status"></div>
</div>`;

  /* ================================================================ */
  /* 总装                                                              */
  /* ================================================================ */
  const PARENT_CSS = `
html.qq-fe-on #chat iframe{display:none!important}
html.qq-fe-on,html.qq-fe-on body{overflow:hidden!important;overscroll-behavior:none}
#${RESTORE_ID}{position:fixed;right:14px;bottom:calc(120px + env(safe-area-inset-bottom));z-index:9001;width:44px;height:44px;border-radius:12px;border:0;
  background:#b23a2e;color:#fbf4e6;font:700 20px/44px "LXGW WenKai","Kaiti SC","STKaiti","KaiTi",serif;text-align:center;cursor:pointer;
  box-shadow:0 2px 0 #8e2b22,0 10px 24px -10px rgba(178,58,46,.9);transform:rotate(-4deg);display:none;padding:0}
html.qq-fe-chat:not(.qq-fe-on) #${RESTORE_ID}{display:block}`;

  const FE = {
    api: API, version: VERSION,
    mount() {
      PD.getElementById(HOST_ID)?.remove();
      PD.getElementById(PSTYLE_ID)?.remove();
      PD.getElementById(RESTORE_ID)?.remove();
      const ps = PD.createElement('style');
      ps.id = PSTYLE_ID;
      ps.textContent = PARENT_CSS;
      PD.head.appendChild(ps);
      loadFonts();
      const rb = PD.createElement('button');
      rb.id = RESTORE_ID;
      rb.type = 'button';
      rb.title = '打开卿卿前端';
      rb.textContent = '卿';
      rb.addEventListener('click', () => FE.setEnabled(true));
      PD.body.appendChild(rb);

      hostEl = PD.createElement('div');
      hostEl.id = HOST_ID;
      PD.body.appendChild(hostEl);
      root = hostEl.attachShadow({ mode: 'open' });
      const st = PD.createElement('style');
      st.textContent = CSS_TOKENS + '\n' + HX_CSS + '\n' + CSS_APP + '\n' + CSS_POLISH + "@media(min-width:1180px){.tabs .tab[data-tab=\"dq\"]{padding-left:23px;padding-right:7px;letter-spacing:.09em;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2044%2044%22%20fill%3D%22none%22%20stroke%3D%22%23af8c50%22%20stroke-width%3D%221.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%209l12-4%2014%205%2012-4v29l-12%204-14-5-12%204Zm12-4v29m14-24v29M7%2025l5-7%209%207%205-10%204%206%206-8%22%2F%3E%3C%2Fsvg%3E\") 2px center/18px 18px no-repeat}}" + "@media(min-width:1180px){.tabs .tab[data-tab=\"wx\"]{padding-left:23px;padding-right:7px;letter-spacing:.09em;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2044%2044%22%20fill%3D%22none%22%20stroke%3D%22%23af8c50%22%20stroke-width%3D%221.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M22%2038L3%2013Q22-4%2041%2013ZM22%2038L11%208m11%2030L19%205m3%2033%203-33m-3%2033L33%208M8%2019Q22%208%2036%2019%22%2F%3E%3C%2Fsvg%3E\") 2px center/18px 18px no-repeat}}" + "@media(min-width:1180px){.tabs .tab[data-tab=\"cp\"]{padding-left:23px;padding-right:7px;letter-spacing:.09em;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2044%2044%22%20fill%3D%22none%22%20stroke%3D%22%23af8c50%22%20stroke-width%3D%221.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M5%2039l7-7m-4-4%208%208M12%2032l23-25%205-2-2%205-23%2025M9%2035q-9-5-5-13m6%2013q0%207%2011%205%22%2F%3E%3C%2Fsvg%3E\") 2px center/18px 18px no-repeat}}" + ".qq-tab[data-qq-tab=\"cp\"] .qq-gl,.tab[data-tab=\"cp\"] .g{background-image:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2044%2044%22%20fill%3D%22none%22%20stroke%3D%22%23af8c50%22%20stroke-width%3D%221.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M5%2039l7-7m-4-4%208%208M12%2032l23-25%205-2-2%205-23%2025M9%2035q-9-5-5-13m6%2013q0%207%2011%205%22%2F%3E%3C%2Fsvg%3E\")!important;background-size:73% 73%!important;background-position:center!important;background-repeat:no-repeat!important;color:transparent!important}\n.qq-tab[data-qq-tab=\"wx\"] .qq-gl,.tab[data-tab=\"wx\"] .g{background-image:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2044%2044%22%20fill%3D%22none%22%20stroke%3D%22%23af8c50%22%20stroke-width%3D%221.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M22%2038L3%2013Q22-4%2041%2013ZM22%2038L11%208m11%2030L19%205m3%2033%203-33m-3%2033L33%208M8%2019Q22%208%2036%2019%22%2F%3E%3C%2Fsvg%3E\")!important;background-size:73% 73%!important;background-position:center!important;background-repeat:no-repeat!important;color:transparent!important}\n.qq-tab[data-qq-tab=\"dq\"] .qq-gl,.tab[data-tab=\"dq\"] .g{background-image:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2044%2044%22%20fill%3D%22none%22%20stroke%3D%22%23af8c50%22%20stroke-width%3D%221.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%209l12-4%2014%205%2012-4v29l-12%204-14-5-12%204Zm12-4v29m14-24v29M7%2025l5-7%209%207%205-10%204%206%206-8%22%2F%3E%3C%2Fsvg%3E\")!important;background-size:73% 73%!important;background-position:center!important;background-repeat:no-repeat!important;color:transparent!important}\n\n.qq-incomplete{font-size:15px;background:var(--qq-silk-0);border-left:2px solid var(--qq-jin);padding:6px 14px}\n.qq-incomplete summary{cursor:pointer;color:var(--qq-zhu)}\n.qq-incomplete pre{overflow-wrap:anywhere;white-space:pre-wrap;max-height:20em;overflow:auto}\n.turn-h .no{letter-spacing:.11em}\n.turn-h .rule{mask:none;-webkit-mask:none;opacity:.72;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20140%2050%22%20fill%3D%22none%22%20stroke%3D%22%23a58449%22%20stroke-width%3D%221.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M4%2042h104q17%200%2013-12q-3-7-13-5Q110%209%2091%2010T73%2025Q55%2017%2046%2034H15m41%200h50q8%200%206-4m-45%204q4-6%2015-3Q82%2016%2093%2017t7%209m20%207h17M30%2026h12m-9-6h19%22%2F%3E%3C%2Fsvg%3E\") center center/44px auto no-repeat,linear-gradient(90deg,var(--qq-line-2),transparent 45%,transparent 55%,var(--qq-line-2)) center/100% 1px no-repeat;height:20px}\n.scenery::before,.scenery::after{content:\"\";position:absolute;pointer-events:none;width:clamp(95px,15vw,234px);aspect-ratio:2.8;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20140%2050%22%20fill%3D%22none%22%20stroke%3D%22%23718b81%22%20stroke-width%3D%221.4%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M0%2047Q37%2028%2058%2030T105%2011M28%2035Q22%2019%2041%205M64%2030Q88%2036%20132%2015M40%2033Q72%2020%2075%208M107%2011q14%204%2019-6-13-1-19%206M61%2021Q44%2017%2048%209q11%201%2013%2012M82%2031q19%2012%2028%203-16-4-28-3M27%2020Q9%2015%2010%205q14%202%2017%2015M98%2026q6-12%2014-10-3%2010-14%2010%22%2F%3E%3C%2Fsvg%3E\") no-repeat center/contain;opacity:.24}\n.scenery::before{top:0;right:0;transform:rotate(180deg)}\n.scenery::after{bottom:2%;left:0}\n@media(max-width:600px){.scenery::before,.scenery::after{opacity:.13}}\n.seal{outline:1px solid #efce9a;outline-offset:-4px}\n@media(pointer:coarse){.mnav button{min-height:46px}.acts button{min-height:36px}}\n";
      root.appendChild(st);
      root.appendChild(htmlFrag(TEMPLATE));
      app = root.querySelector('#app');
      app.style.setProperty('--fs', (settings.fs || 17) + 'px');
      app.classList.toggle('nodock', !settings.dock);
      app.classList.toggle('lite', !settings.scenery);
      let night = false;
      try { const v = P.localStorage.getItem(THEME_KEY); night = v === 'night' || (!v && P.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { /* 忽略 */ }
      applyTheme(night);
    },
    bindUI() {
      Story.init(); Cover.init(); Compose.init();
      root.querySelectorAll('[data-act="theme"]').forEach(b => b.addEventListener('click', () => switchTheme(b)));
      root.querySelector('#b-menu').addEventListener('click', e => { e.stopPropagation(); UI.menu(); });
      root.addEventListener('click', e => { const m = root.querySelector('#menu'); if (m.classList.contains('on') && !m.contains(e.target)) UI.closeMenu(); });
      root.querySelector('#b-prol').addEventListener('click', () => { if (isMobile()) Dock.mobile('story'); Cover.openReview(); });
      root.querySelector('#cover-back').addEventListener('click', () => Cover.rechoose());
      root.querySelector('#cover-close').addEventListener('click', () => Cover.close());
      root.querySelector('#cover-native').addEventListener('click', () => FE.setEnabled(false));
      root.querySelector('#b-exit').addEventListener('click', () => FE.setEnabled(false));
      listen(PD, 'fullscreenchange', () => { if (root.querySelector('#menu.on')) UI.closeMenu(); });
      root.querySelector('#more').addEventListener('click', () => {
        const s = Story.scrollEl, before = s.scrollHeight - s.scrollTop;
        settings.limit = (settings.limit || 40) + 30;
        Story.render({ noAnim: true });
        s.scrollTop = s.scrollHeight - before;
      });
      root.querySelector('#lightbox').addEventListener('click', e => e.currentTarget.classList.remove('on'));
      root.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => Dock.show(b.dataset.tab)));
      root.querySelectorAll('.mnav button').forEach(b => b.addEventListener('click', () => Dock.mobile(b.dataset.tab)));
      /* 世界书 */
      root.querySelector('#wb-book').addEventListener('change', e => { WB.book = e.target.value; WB.load(); });
      root.querySelector('#wb-reload').addEventListener('click', () => { WB.renderBar(); WB.load(); });
      root.querySelector('#wb-new').addEventListener('click', () => WB.create());
      root.querySelector('#wb-q').addEventListener('input', e => { WB.q = e.target.value.trim(); P.clearTimeout(WB._qt); WB._qt = later(WB.renderList, 150); });
      root.querySelector('#wb-sort').addEventListener('change', e => { WB.sort = e.target.value; WB.renderList(); });
      root.querySelectorAll('#wb-seg button').forEach(b => b.addEventListener('click', () => {
        WB.seg = b.dataset.seg;
        root.querySelectorAll('#wb-seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        WB.renderList();
      }));
      root.querySelectorAll('[data-wb="back"]').forEach(b => b.addEventListener('click', () => WB.closeEditor()));
      root.querySelector('[data-wb="save"]').addEventListener('click', () => WB.saveEditor());
      root.querySelector('[data-wb="del"]').addEventListener('click', async () => { const ed = root.querySelector('#wb-ed'); if (await WB.remove(ed._uid)) WB.closeEditor(true); });
      /* Esc 关闭浮层 */
      listen(PD, 'keydown', e => {
        if (e.key !== 'Escape' || hostEl.classList.contains('qq-off')) return;
        if (root.querySelector('#lightbox.on')) root.querySelector('#lightbox').classList.remove('on');
        else if (root.querySelector('#menu.on')) UI.closeMenu();
        else if (root.querySelector('#wb-ed.on')) WB.closeEditor();
        else if (Cover.review) Cover.close();
      });
      /* 手机键盘：跟随可视视口。
         部分浏览器（开了全屏 / 沉浸模式的 Via、X 浏览器、夸克，老内核，App 壳）弹出键盘时
         既不缩小窗口也不缩小可视视口，界面收不到任何信号，输入框会留在键盘底下。
         这时按估算的键盘高度把整层界面缩到屏幕上半部（KB.guess），失焦后复原。 */
      const vv = P.visualViewport;
      const KB = { guess: false, fullW: P.innerWidth, fullH: P.innerHeight, timers: [], poll: 0 };
      const NO_KB_INPUT = /^(checkbox|radio|range|button|submit|reset|color|file|image|hidden)$/i;
      const editable = el => !!el && !el.disabled && !el.readOnly &&
        (el.isContentEditable || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !NO_KB_INPUT.test(el.type || '')));
      const focusedEditable = () => {
        let a = root.activeElement;
        if (a && a.tagName === 'IFRAME') { try { a = a.contentDocument.activeElement; } catch (e) { return false; } }
        return editable(a);
      };
      const guardOn = () => settings.kbGuard !== false && P.matchMedia('(pointer: coarse)').matches && !hostEl.classList.contains('qq-off');
      const curH = () => (vv && vv.height > 0 ? vv.height : P.innerHeight);
      /* 键盘是否已被浏览器报告：窗口或可视视口比无焦点时矮了一截 */
      const reported = () => Math.min(curH(), P.innerHeight) < KB.fullH - 120;
      const estimate = () => Math.round(KB.fullH * (P.innerWidth > KB.fullH ? 0.4 : 0.52));
      const fit = () => {
        if (P.innerWidth !== KB.fullW) { KB.fullW = P.innerWidth; KB.fullH = P.innerHeight; }
        const focus = focusedEditable();
        if (!focus) KB.fullH = Math.max(P.innerHeight, curH());
        if (KB.guess && (!focus || reported())) setGuess(false, true);
        const scaled = !!(vv && vv.scale && Math.abs(vv.scale - 1) > 0.01);
        let top = 0, hgt = 0;
        if (KB.guess) hgt = estimate();
        else if (!vv) hgt = 0;
        /* 双指放大时宽度不跟随（否则界面被压扁、错位）；正在输入时把底边对齐到可见区域底部 */
        else if (scaled) hgt = focus ? Math.min(P.innerHeight, (vv.offsetTop || 0) + vv.height) : P.innerHeight;
        else { top = vv.offsetTop || 0; hgt = vv.height; }
        if (hgt > 0) hostEl.style.setProperty('--qq-vvh', Math.max(200, Math.round(hgt)) + 'px');
        else hostEl.style.removeProperty('--qq-vvh');
        hostEl.style.top = top + 'px';
        /* 手机上打字时收起底部导航，把高度让给正文与输入框 */
        const typing = focus && isMobile() && (KB.guess || reported() || scaled);
        if (hostEl.classList.contains('qq-typing') !== typing) hostEl.classList.toggle('qq-typing', typing);
        root.querySelectorAll('.editbox textarea').forEach(t => { try { t.dispatchEvent(new P.Event('qq-refit')); } catch (e) { /* 忽略 */ } });
        allFrames().forEach(f => { try { f.contentDocument.documentElement.style.setProperty('--TH-viewport-height', P.innerHeight + 'px'); } catch (e) { /* 忽略 */ } });
      };
      const reveal = () => {
        let a = root.activeElement;
        if (!a || a === Compose.ta) return;
        if (a.closest && a.closest('.editbox')) a = a.closest('.editbox');
        /* 手动滚动最近的可滚动容器：Shadow DOM 里的 scrollIntoView 在部分浏览器不滚内层容器 */
        let sc = a.parentElement;
        while (sc && sc !== app) {
          const oy = P.getComputedStyle(sc).overflowY;
          if ((oy === 'auto' || oy === 'scroll') && sc.scrollHeight > sc.clientHeight) break;
          sc = sc.parentElement;
        }
        if (!sc || sc === app) return;
        const r = a.getBoundingClientRect(), s = sc.getBoundingClientRect();
        let d = 0;
        if (r.bottom > s.bottom - 6) d = Math.min(r.bottom - s.bottom + 10, r.top - s.top - 6);
        else if (r.top < s.top) d = r.top - s.top - 6;
        /* 直接跳到位：平滑滚动会被随后的布局变化打断 */
        if (d) sc.scrollTo({ top: sc.scrollTop + d, behavior: 'instant' });
      };
      /* 打开编辑器时的平滑滚动、图片加载都会挪动位置，稍后再校一次 */
      const revealSoon = () => { later(reveal, 60); later(reveal, 450); };
      function setGuess(on, quiet) {
        if (KB.guess === on) return;
        KB.guess = on;
        hostEl.classList.toggle('qq-kb-guess', on);
        P.clearInterval(KB.poll);
        KB.poll = 0;
        /* 安卓返回键收起键盘、iframe 内失焦都不一定有事件，估算期间轮询焦点 */
        if (on) KB.poll = P.setInterval(() => { if (dead || (!KB.down && !focusedEditable())) setGuess(false); }, 700);
        if (!quiet) fit();
        if (on) revealSoon();
      }
      cleanups.push(() => P.clearInterval(KB.poll));
      const check = () => {
        if (!focusedEditable() || !guardOn()) return;
        if (reported()) { if (KB.guess) setGuess(false); else fit(); revealSoon(); }
        else setGuess(true);
      };
      const onFocus = () => {
        if (!guardOn() || !focusedEditable()) return;
        KB.timers.forEach(t => P.clearTimeout(t));
        KB.timers = [later(check, 450), later(check, 1000)];
      };
      /* 按下按钮（如「落笔」）会先夺走焦点；若此时立刻复原高度，按钮会从手指下移走、点击落空。
         所以手指按着时先不复原，抬起后再处理。 */
      KB.down = false; KB.pending = null;
      const restore = () => { if (!focusedEditable()) { if (KB.guess) setGuess(false); else fit(); } };
      const onBlur = () => { if (KB.down) KB.pending = restore; else later(restore, 80); };
      listen(root, 'pointerdown', () => { KB.down = true; }, true);
      const onUp = () => { KB.down = false; if (KB.pending) { const f = KB.pending; KB.pending = null; later(f, 150); } };
      listen(P, 'pointerup', onUp, true);
      listen(P, 'pointercancel', onUp, true);
      listen(root, 'focusin', onFocus);
      listen(root, 'focusout', onBlur);
      /* 焦点进入内嵌 iframe（自选开场等）时外层只收到 window blur */
      listen(P, 'blur', () => later(onFocus, 0));
      listen(P, 'focus', onBlur);
      UI.kbReset = () => { setGuess(false); fit(); };
      if (vv) { listen(vv, 'resize', fit); listen(vv, 'scroll', fit); }
      listen(P, 'resize', fit);
      fit();
      let wasMobile = isMobile();
      listen(P, 'resize', () => {
        const m = isMobile();
        if (m !== wasMobile) {
          wasMobile = m;
          Dock.mobileOpen = false;
          root.querySelector('#dock').classList.remove('on');
          Dock.show(Dock.tab);
          if (!m && Overview.visible()) Overview.show(Dock.tab);
        }
      });
      /* 原生按钮栏变化时无需处理：菜单打开时实时读取 */
    },
    bindTavern() {
      const ev = W.tavern_events || {};
      const E = (k, d) => ev[k] || d;
      onTavern(E('GENERATION_STARTED', 'generation_started'), (type, opts, dry) => {
        if (dry || type === 'quiet') return;
        Story.gen = { type: type || 'normal', at: Date.now() };
        Story.genSerial++;
        Cover.onGenStart();
        Story.setBusy(true);
        Story.renderSoon(0);
      });
      const end = () => {
        const g = Story.gen;
        Story.gen = null;
        later(() => { Story.syncBusy(); Story.render(); }, 80);
        later(() => Story.syncBusy(), 900);
        if (g && g.type === 'impersonate') later(() => Compose.fromNative(), 100);
        Vars.expectUntil = Date.now() + 20000;
        later(() => Vars.load(), 400);
        later(() => refreshCg(), 600);
        Overview.invalidate(2500);
      };
      onTavern(E('GENERATION_ENDED', 'generation_ended'), end);
      onTavern(E('GENERATION_STOPPED', 'generation_stopped'), end);
      onTavern(E('STREAM_TOKEN_RECEIVED', 'stream_token_received'), () => { if (!Story.gen && Native.stopVisible()) Story.gen = { type: 'normal', at: Date.now() }; if (Story.gen) Story.onStream(); });
      const structural = (ovDelay) => () => {
        Story.renderSoon(30);
        later(() => Vars.load(), 250);
        if (ovDelay != null) { Vars.expectUntil = Date.now() + 15000; Overview.invalidate(ovDelay); }
      };
      onTavern(E('MESSAGE_SENT', 'message_sent'), structural(null));
      onTavern(E('MESSAGE_RECEIVED', 'message_received'), structural(2500));
      onTavern(E('MESSAGE_SWIPED', 'message_swiped'), structural(1500));
      onTavern(E('MESSAGE_DELETED', 'message_deleted'), structural(800));
      onTavern(E('MESSAGE_EDITED', 'message_edited'), structural(1500));
      onTavern(E('MESSAGE_UPDATED', 'message_updated'), structural(1500));
      onTavern(E('MORE_MESSAGES_LOADED', 'more_messages_loaded'), structural(null));
      onTavern(E('CHARACTER_MESSAGE_RENDERED', 'character_message_rendered'), () => Story.renderSoon(60));
      onTavern(E('USER_MESSAGE_RENDERED', 'user_message_rendered'), () => Story.renderSoon(60));
      onTavern(E('CHAT_CHANGED', 'chat_id_changed'), () => later(() => FE.onChat(), 120));
      /* 换预设后预设正则随之变化 */
      onTavern(E('OAI_PRESET_CHANGED_AFTER', 'oai_preset_changed_after'), () => Story.renderSoon(60));
      onTavern(E('PRESET_CHANGED', 'preset_changed'), () => Story.renderSoon(60));
      onTavern(E('WORLDINFO_UPDATED', 'worldinfo_updated'), name => { WB.onExternalUpdate(name);Overview.stamp=''; });
      onTavern(E('WORLD_INFO_ACTIVATED', 'world_info_activated'), list => WB.onActivated(list));
      /* MVU 变量更新完成 */
      Vars.mvu().then(mvu => {
        if (dead || !mvu || !mvu.events) return;
        const t = mvu.events.VARIABLE_UPDATE_ENDED || 'mag_variable_update_ended';
        onTavern(t, () => {
          later(() => Vars.load(), 60);
          if (Date.now() < Vars.expectUntil) { Vars.expectUntil = 0; Overview.invalidate(500); }
        });
        Vars.load();
      });
      /* 停止按钮的显隐即生成状态的兜底 */
      const stopEl = PD.getElementById('mes_stop');
      if (stopEl) {
        const mo = new P.MutationObserver(() => later(() => Story.syncBusy(), 30));
        mo.observe(stopEl, { attributes: true, attributeFilter: ['style', 'class'] });
        cleanups.push(() => mo.disconnect());
      }
      /* 酒馆助手脚本按钮：在原生界面里也能一键回到前端 */
      try {
        th('appendInexistentScriptButtons')?.([{ name: BTN_NAME, visible: true }]);
        const be = th('getButtonEvent');
        if (be) onTavern(be(BTN_NAME), () => FE.setEnabled(!settings.enabled));
      } catch (e) { /* 旧版无脚本按钮 */ }
    },
    onChat() {
      if (dead) return;
      CG.picks.clear();
      loadRegexes(); loadHxStyle(); loadCg();
      root.querySelector('#b-name').textContent = ctx().name2 || '卿卿';
      Story.reset();
      Cover.review = false;
      Options.sig = '';
      root.querySelector('#fw-opt').textContent = '';
      Story.gen = null;
      Story.syncBusy();
      Vars.undo = []; Vars.log = [];
      Vars.load();
      P.clearTimeout(Overview._t);
      if(Overview.host)Overview.host.textContent='';
      Overview.frame && Overview.frame.remove();
      Overview.frame = null;
      Overview.stale = true;
      WB.loaded = false; WB.hits = new Set();
      root.querySelector('#wb-ed').classList.remove('on');
      Story.render();
      Dock.show(Dock.tab);
      FE.applyEnabled();
    },
    applyEnabled() {
      const on = settings.enabled && !!chatId();
      hostEl.classList.toggle('qq-off', !on);
      PD.documentElement.classList.toggle('qq-fe-on', on);
      PD.documentElement.classList.toggle('qq-fe-chat', !!chatId());
      if (on) later(() => app.classList.add('ready'), 30);
      else app.classList.remove('ready');
    },
    setEnabled(on) {
      if (!on && PD.fullscreenElement) { try { PD.exitFullscreen(); } catch (e) { /* 忽略 */ } }
      settings.enabled = on;
      saveSettings();
      if (on) { loadCg(); Story.render(); later(() => Dock.show(Dock.tab), 60); }
      FE.applyEnabled();
      if (!on) { const nt = Native.textarea(); if (nt) nt.value = Compose.ta.value; }
    },
    reload() { FE.destroy(); P.setTimeout(() => { dead = false; boot(); }, 50); },
    destroy() {
      dead = true;
      cleanups.splice(0).forEach(f => { try { f(); } catch (e) { /* 忽略 */ } });
      try { hostEl && hostEl.remove(); } catch (e) { /* 忽略 */ }
      PD.getElementById(PSTYLE_ID)?.remove();
      PD.getElementById(RESTORE_ID)?.remove();
      PD.documentElement.classList.remove('qq-fe-on', 'qq-fe-chat');
      if (P.__QQ_FE__ === FE) delete P.__QQ_FE__;
    },
  };

  function resetState() {
    Story.rendered.clear(); Story.editing.clear(); Story.pendingEl = null; Story.firstPaint = true; Story.gen = null; Story.busy = false;
    Overview.host = null; Overview.frame = null; Overview.stale = true;
    Options.host = null; Options.sig = '';
    VarPanel.el = null;
    Cover.frames = {}; Cover.mode = null; Cover.review = false; Cover.holdUntilGen = false;
    WB.loaded = false; WB.editing = null;
  }

  function boot() {
    resetState();
    loadRegexes(); loadHxStyle(); loadCg();
    P.__QQ_FE__ = FE;
    FE.mount();
    FE.bindUI();
    FE.bindTavern();
    root.querySelector('#b-name').textContent = ctx().name2 || '卿卿';
    Vars.load();
    Story.syncBusy();
    Story.render();
    if (isMobile()) root.querySelectorAll('.mnav button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.tab === 'story')));
    Dock.show(Dock.tab);
    FE.applyEnabled();
    console.info('[卿卿前端] v' + VERSION + ' 已载入');
  }

  W.addEventListener('pagehide', () => FE.destroy(), { once: true });
  boot();
})();
