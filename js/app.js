import * as V from './views.js';
import * as S from './store.js';

import * as E from './english.js';
import * as CN from './cndict.js';
import * as LN from './learn.js';
import * as PM from './poem.js';
import * as SR from './search.js';
import * as WR from './write.js';
import * as PL from './plan.js';
import * as CV from './chapview.js';
import { stopAllSound, toast, warmVoices, setAudioBase } from './ui.js';
import * as HP from './help.js';
import * as B from './badges.js';
import * as PY from './pinyin.js';
import * as P from './parent.js';
import { initStat } from './stat.js';
import { initCards } from './cards.js';

const getJSON = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });

function showUpdate() {
  if (document.getElementById('updm')) return;
  const m = document.createElement('div'); m.id = 'updm';
  m.innerHTML = '<div class="updbox"><div class="updt">✨ 有新版本啦</div><div class="updp">怎么更新：点下面绿色的「立即更新」，页面会自动刷新，几秒钟就好。你的星星和记录都会保留。</div>' +
    '<button class="btn primary" id="updgo">立即更新</button><button class="btn ghost" id="updlater">稍后</button><div class="updp small">点「稍后」也行：之后点屏幕下方的「✨ 有新内容，点这里刷新」就能更新。</div></div>';
  document.body.append(m);
  m.querySelector('#updgo').onclick = () => location.reload();
  m.querySelector('#updlater').onclick = () => {
    m.remove();
    if (!document.getElementById('upd')) {
      const b = document.createElement('button'); b.id = 'upd'; b.textContent = '✨ 有新内容，点这里刷新';
      b.onclick = () => location.reload(); document.body.append(b);
    }
  };
}

// ---------- 学习休息提醒：学满 N 分钟弹休息页，倒计时结束才能继续 ----------
// 计时按“真实经过的时间”算：孩子看题、听听力的时候手是不动屏幕的，
// 以前要求每秒都有操作才累加，结果学满 15 分钟也弹不出来（孩子反馈过）。
// 所以只要页面是亮的、人在用，就一直计；切后台 / 息屏由 visibilityState 停表。
// 唯一例外：页面亮着却一小时完全没碰过，多半是手机放一边了，这时才重新计时。
const BRK = { active: 0, last: Date.now(), shown: false, snoozed: false, limit: 15 * 60, sec: 0 };
const IDLE_AWAY = 60 * 60 * 1000;   // 60 分钟完全无操作：当作已经离开，重新计时（要比“学满多久休息”和听力时长都长，否则长时间听音频时计时会被清零，休息提醒弹不出来）
['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(ev => window.addEventListener(ev, () => { BRK.last = Date.now(); }, { passive: true, capture: true }));
function showBreak(restMin, learnMin) {
  if (document.getElementById('brkm')) return;
  BRK.shown = true; try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  const m = document.createElement('div'); m.id = 'brkm';
  m.innerHTML = '<div class="updbox"><div class="updt">🌿 休息一下吧</div><div class="updp">已经学了 ' + learnMin + ' 分钟啦！现在请：站起来走一走，看看窗外远处，喝几口水。<br>倒计时结束前不能继续，先歇一会儿。</div><div class="brkt" id="brkt"></div>' +
    '<button class="btn primary" id="brkgo" disabled>休息好了，继续</button><button class="btn ghost" id="brkmore">还差一点没做完，再给我 2 分钟</button></div>';
  document.body.append(m);
  // 倒计时按真实时间算：孩子锁屏、切走去休息的时间也算数（以前切走就停表，回来还得再等）
  const endAt = Date.now() + restMin * 60 * 1000; let left = restMin * 60;
  const t = m.querySelector('#brkt'), go = m.querySelector('#brkgo'), more = m.querySelector('#brkmore');
  const draw = () => {
    left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    const mmss = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    t.textContent = left > 0 ? mmss : '休息好啦 👍';
    go.disabled = left > 0; go.textContent = left > 0 ? `再休息 ${mmss} 才能继续` : '休息好了，继续';
  };
  const iv = setInterval(() => { draw(); if (left <= 0) clearInterval(iv); }, 1000); draw();
  const close = () => { clearInterval(iv); document.removeEventListener('visibilitychange', onVis); m.remove(); BRK.shown = false; BRK.last = Date.now(); };
  // 休息时间已经过完才回到页面：直接放行，不用再点
  const onVis = () => { if (document.visibilityState === 'visible') { draw(); if (left <= 0) { close(); BRK.active = 0; BRK.snoozed = false; } } };
  document.addEventListener('visibilitychange', onVis);
  go.onclick = () => { if (left > 0) return; close(); BRK.active = 0; BRK.snoozed = false; };
  if (BRK.snoozed) more.remove(); else more.onclick = () => { close(); BRK.snoozed = true; BRK.active = Math.max(0, BRK.limit - 120); };
}
setInterval(() => {
  const r = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (BRK.shown || document.visibilityState !== 'visible' || !V.user() || ['login', 'parent', 'zone', 'hear', 'install'].includes(r)) return;
  const idle = Date.now() - BRK.last;
  if (idle > IDLE_AWAY) { BRK.active = 0; BRK.sec = 0; return; }   // 手机放一边太久，重新计时
  const cfg = (V.X && V.X.cfg) || {}; BRK.limit = (cfg.breakMinutes || 15) * 60;
  BRK.active++;
  // 顺手记一下今天学了多少分钟，家长在「我的记录」里能看到
  if (++BRK.sec >= 60) { BRK.sec = 0; try { S.addStudyMinute(); } catch (e) { /* ignore */ } }
  // 正在播听力 / 朗读时先不打断（最多再等 5 分钟），等这一段播完再弹休息，免得孩子被打断后要重听
  let talking = false; try { talking = !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) { /* ignore */ }
  if (BRK.active >= BRK.limit && !(talking && BRK.active < BRK.limit + 300)) showBreak(cfg.breakRestMinutes || 3, Math.round(BRK.limit / 60));
}, 1000);

async function render() {
  try {
    stopAllSound();
    const hash = location.hash.replace(/^#\/?/, '');
    const [r, a, b, c] = hash.split('/');
    // 公告确认：每次打开 App 都要先确认看到公告。
    // 扫码听力、没声音怎么办、检查声音、装桌面这几页是「来找解决办法」的，不拦；
    // 试卷页 / 首页仍要看一次使用须知（告知作用）。
    const NOTICE_FREE = ['hear', 'help', 'voice', 'install'];
    if (!NOTICE_FREE.includes(r) && !V.noticeOk()) { V.noticeGate(render); return; }
    const u = V.user();
    if (!u && r !== 'login' && r !== 'parent' && r !== 'zone' && r !== 'hear' && r !== 'install' && r !== 'voice' && r !== 'help' && r !== 'papers') { location.replace('#/login'); return; }
    V.setTheme(u);
    // 成就徽章：每次页面切换顺手查一遍，有新解锁就弹提示（拿到永久点亮，重复调用安全）
    if (u && !['login', 'parent', 'zone', 'voice', 'help', 'hear', 'install'].includes(r)) B.checkAndGrant(u.id).forEach(x => toast(`🏅 解锁成就：${x.icon} ${x.name}`, 4000));
    switch (r) {
      case 'login': return V.login();
      case 'parent': return V.parentHome();
      case 'zone': return P.zoneGate();
      case 'voice': return V.voicePage();
      case 'help': return HP.helpPage();
      case 'badges': return B.badgesView(u ? u.id : null);
      case 'install': return V.install();
      case 'hear': return await V.hear(a);
      case 's': return V.subject(a, b);
      case 'tips': return LN.tipsView(a + (b ? '/' + b : ''));
      case 'poem': return PM.poemView(a);
      case 'search': return SR.searchPage();
      case 'write': return WR.writePage();
      case 'plan': return PL.planPage();
      case 'dict': return PM.dictView(a);
      case 'unit': return V.unitPage(a, b);
      case 'utest': return a === 'eng' ? await E.unitTestEng(b) : a === 'mix' ? await V.mixedTest(b) : await V.unitTest(a, b, c);
      case 'papers': return V.papersPage();
      case 'set': return await V.setView(a);
      case 'speak': return await V.speak(a);
      case 'rand': if (/^cnw\d$/.test(a)) return await CN.cnSetup(); if (CV.isChap(a)) return CV.chapSetup(a); return E.isEng(a) ? await E.engSetup(a) : V.randSetup(a);
      case 'words': return /^cnw\d$/.test(a) ? await CN.cnWords(b) : await E.engWords(a);
      case 'learn': return a ? await LN.learnUnit(a) : await LN.learnHome();
      case 'cards': return V.cardsPage(a);
      case 'card': return await V.cardPage(a);
      case 'errors': return V.errors();
      case 'dailymix': return await V.dailyMix();
      case 'me': return V.records();
      case 'check': return await V.checkPage();
      case 'weekrev': return await V.weekReview(a === 'a');
      case 'tell': return await V.tellPage();
      case 'packs': return V.packsPage();
      case 'pack': return await V.packView(a, b === 'a');
      case 'print': return await V.printView(a, b === 'a');
      default: return V.home();
    }
  } catch (e) {
    console.error(e);
    V.showError(String(e.message || e));
  }
}

// 自检：每 12 小时在后台把需要的文件逐个问一遍，缺了就记下来，首页会亮红条
async function selfCheck() {
  try {
    const last = JSON.parse(localStorage.getItem('kp_hc') || 'null');
    if (last && Date.now() - last.t < 12 * 3600 * 1000 && (!last.bad || !last.bad.length)) return;
    await new Promise(r => setTimeout(r, 4000));
    const t = await (await fetch('sw.js', { cache: 'no-store' })).text(); const m = t.match(/const SHELL = \[([\s\S]*?)\];/);
    const files = (m ? [...m[1].matchAll(/'([^']+\.(?:js|json|css|png|webmanifest|html))'/g)].map(x => x[1]) : []);
    (V.X.lib.subjects || []).forEach(sb => sb.sets.forEach(x => files.push('data/' + x.file)));
    const bad = [];
    for (let i = 0; i < files.length; i += 8) await Promise.all(files.slice(i, i + 8).map(async f => { try { const r = await fetch(f, { method: 'HEAD', cache: 'no-store' }); if (!r.ok) bad.push(f); } catch (e) { /* 没网络不算缺文件 */ } }));
    localStorage.setItem('kp_hc', JSON.stringify({ t: Date.now(), bad }));
    if (bad.length && /^#\/?$/.test(location.hash)) render();
  } catch (e) { /* 自检本身不能影响使用 */ }
}

async function boot() {
  initStat();
  // 先把语音列表预热：iOS 第一次取常是空的，等真要朗读时才取就会挑错声音（语文“咬舌”）
  warmVoices();
  // 悄悄记下脚本报错，出问题时在「遇到问题 → 一键自检」里能看到
  HP.installErrorLog();
  try {
    const [cfg, lib, vocab] = await Promise.all([getJSON('data/config.json'), getJSON('data/library.json'), getJSON('data/vocab.json')]);
    setAudioBase(cfg.audioBase); V.X.cfg = cfg; V.X.lib = lib; V.X.vocab = vocab;
    // 有真人 MP3 的话，audio/index.json 里有清单；没有这个文件（目前就是这样）就当空，一律走手机朗读
    try { const ai = await getJSON('audio/index.json'); V.X.audio = new Set((ai && ai.files) || []); } catch (e) { /* 没有音频清单，用朗读 */ }
    initCards();   // 知识卡清单（没有也不影响）
    V.X.ipa = await getJSON('data/ipa.json').catch(() => ({}));
    V.X.poems = await getJSON('data/poems.json').catch(() => ({}));
    V.X.tips = await getJSON('data/tips.json').catch(() => ({}));
    PM.registerPoemHook();
    B.setUserLookup(V.user);
  } catch (e) {
    V.showError('第一次打开需要连上网络。连上网络后点「重新加载」。'); return;
  }
  window.addEventListener('hashchange', render);
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); render(); }
  });
  render();
  PY.init(V.user);   // 一、二年级：汉字上面加拼音
  selfCheck();
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      // 一直不关页面的用户：回到页面、或每 20 分钟，主动检查一次新版本
      let last = Date.now();
      const check = () => { last = Date.now(); reg.update().catch(() => {}); fetch('data/library.json', { cache: 'no-cache' }).catch(() => {}); };
      document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 60000) check(); });
      setInterval(() => { if (!document.hidden) check(); }, 20 * 60 * 1000);
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) showUpdate(); });
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'updated') showUpdate(); });
  }
}
boot();
// 存储写入失败（空间满/隐私模式）：提示一次，别让孩子的练习悄悄白做
window.addEventListener('kpsavefail', () => {
  if (window.__kpSaveWarned) return; window.__kpSaveWarned = true;
  toast('⚠️ 记录保存失败了！可能是手机存储空间不足或浏览器处于无痕模式，请联系家长处理', 8000);
});
