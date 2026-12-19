// 所有页面：登录、首页、题库、答题、结果、错题本、随机练习、记录、打印
import { speakZh, speakQLines, h, esc, mathHtml, toast, keypad, praiseText, playSay, slug, playScript, stopScript, stopAllSound, playListen, cycleSpeed, speedText, speedMul, zhVoices, testVoice, getVoicePref, setVoicePref, pausePlay, resumePlay, isPlaying, isPaused } from './ui.js';
import * as B from './badges.js';
import * as S from './store.js';
import { gradeQuestion, answerText, userText, isAnswered } from './grade.js';
import { RANDOM, makeSession } from './mathgen.js';
import { recReady, startRec, micErrText } from './speech.js';
import { GRADES, engUnit, PAPER_HEARS } from './grades.js';
import { ev } from './stat.js';
import { qSayLines } from './zhtext.js';
import { cardBtn, cardPageBody, cardBlock, cardBlockData, hasCard, hasSubjectCards, setOfQ } from './cards.js';

// audio 是「将来做 MP3 音频」预留的空集合：目前站内没有任何 mp3 文件，playSay 一律走
// 手机自带朗读（见 ui.js）。别删这块和 sw.js 里的音频 Range 缓存，将来上音频可直接接着用。
export const X = { cfg: null, lib: null, vocab: {}, audio: new Set(), sets: {}, ipa: {} };
const app = () => document.getElementById('app');
// 两个门：adminOk = 开发者后台（config.json 里那个密码）；parentOk = 家长专区或后台都算过
const ses = (k, fb) => { try { return sessionStorage.getItem(k) === '1'; } catch (e) { return !!window[fb]; } };
export const adminOk = () => ses('kp_parent', '__kpParent');
export const parentOk = () => adminOk() || ses('kp_zone', '__kpZone');
export const nav = (hash) => { if (location.hash === hash) window.dispatchEvent(new Event('hashchange')); else location.hash = hash; };
export const user = () => X.cfg.users.find(u => u.id === S.getUser()) || null;
export function setTheme(u) { document.documentElement.dataset.theme = u ? u.theme : ''; document.documentElement.dataset.fs = u ? String(S.P(u.id).font || 0) : '0'; document.documentElement.dataset.py = (u && S.P(u.id).py === 0) ? 'off' : 'on'; }
export function mount(node) { app().replaceChildren(node); window.scrollTo(0, 0); keypad.close(); }
export const cap = () => X.cfg.dailyStarCap || 30;
export const goal = () => X.cfg.starGoal || 400;
// 进度条每满一轮（默认 400 颗）就重置：pos = 本轮已得的星星，laps = 已经完成的轮数
export const cycle = (total) => { const G = goal(); const laps = total > 0 ? Math.floor((total - 1) / G) : 0; return { pos: total - laps * G, laps }; };

function page(title, content, { back = '#/', right = null } = {}) {
  // back 也可以是一个函数（比如「从哪来的回哪去」用 history.back）
  const backNode = !back ? h('span', { class: 'back' })
    : typeof back === 'function'
      ? h('button', { type: 'button', class: 'back', style: 'background:none;border:0;padding:0;font:inherit;color:inherit', onclick: back }, '‹ 返回')
      : h('a', { class: 'back', href: back }, '‹ 返回');
  return h('div', { class: 'page' },
    h('header', { class: 'top' }, backNode, h('h1', {}, title), right || h('span', { class: 'back' })),
    h('main', {}, content));
}
// 自检页：把需要的文件逐个请求一遍，哪个没传上就列出来
export async function checkPage() {
  const out = h('div', { class: 'list' }), sum = h('p', { class: 'note' }, '正在检查…');
  mount(page('检查文件', [sum, out], { back: '#/me' }));
  let files = [];
  try {
    const t = await (await fetch('sw.js', { cache: 'no-store' })).text(); const m = t.match(/const SHELL = \[([\s\S]*?)\];/);
    files = (m ? [...m[1].matchAll(/'([^']+\.(?:js|json|css|png|webmanifest|html))'/g)].map(x => x[1]) : []);
    const lib = await (await fetch('data/library.json', { cache: 'no-store' })).json();
    lib.subjects.forEach(sb => sb.sets.forEach(x => files.push('data/' + x.file)));
  } catch (e) { sum.textContent = '读不到文件列表，请连上网络再试。'; return; }
  const bad = []; let n = 0;
  for (let i = 0; i < files.length; i += 12) {
    await Promise.all(files.slice(i, i + 12).map(async f => { try { const r = await fetch(f, { cache: 'no-store' }); if (!r.ok) bad.push(f); } catch (e) { bad.push(f); } n++; }));
    sum.textContent = `正在检查… ${Math.min(n, files.length)}/${files.length}`;
  }
  try { localStorage.setItem('kp_hc', JSON.stringify({ t: Date.now(), bad })); } catch (e) { /* 无痕模式 */ }
  if (!bad.length) { sum.textContent = `✅ ${files.length} 个文件都在，没有缺的。`; return; }
  sum.textContent = `有 ${bad.length} 个文件没找到。把下面的截图发给爸爸，请他重新上传：`;
  bad.forEach(f => out.append(h('div', { class: 'row' }, h('div', {}, h('b', {}, f)))));
}
export function showError(msg) {
  // 孩子不需要看英文技术报错：先说人话，技术信息折起来（家长要报修时可以展开复制）
  const tech = /[\u4e00-\u9fa5]/.test(String(msg)) && String(msg).length < 60;
  mount(h('div', { class: 'login' }, h('div', { class: 'logo' }, '📡'), h('h1', {}, '这个页面打不开'),
    h('p', { class: 'sub' }, tech ? msg : '可能是链接过期了，或者网络不太好。先回首页，再点一次试试。'),
    h('a', { class: 'btn primary wide', href: '#/' }, '回首页'),
    h('button', { class: 'btn ghost wide', style: 'margin-top:8px', onclick: () => location.reload() }, '重新加载'),
    tech ? null : h('details', { style: 'margin-top:14px;font-size:13px;color:var(--mute,#888)' }, h('summary', {}, '给家长看的详细信息'), h('p', { style: 'word-break:break-all' }, String(msg)))));
}

const subj = (id) => X.lib.subjects.find(s => s.id === id);
const setMeta = (id) => { for (const s of X.lib.subjects) { const m = s.sets.find(x => x.id === id); if (m) return { subject: s, meta: m }; } return null; };
export async function loadSet(id) {
  if (X.sets[id]) return X.sets[id];
  const f = setMeta(id); if (!f) throw new Error('没有找到这套题');
  const r = await fetch('data/' + f.meta.file);
  if (!r.ok) throw new Error('题目加载失败，请检查网络后重试');
  return (X.sets[id] = await r.json());
}

// ---------------- 登录 ----------------
const sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
function askPassword() {
  const P = X.cfg.parent;
  const inp = h('input', { class: 'big', type: 'password', inputmode: 'numeric', placeholder: '请输入密码', autocomplete: 'off', enterkeyhint: 'go' });
  const msg = h('p', { class: 'msg' });
  const go = async () => {
    try {
      if (await sha256(P.salt + inp.value.trim()) === P.hash) { try { sessionStorage.setItem('kp_parent', '1'); } catch (e) { window.__kpParent = true; } nav('#/parent'); }
      else { msg.textContent = '密码不对，再试一次'; inp.value = ''; }
    } catch (e) { msg.textContent = '这个浏览器暂时无法验证密码'; }
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  setTheme(null);
  mount(h('div', { class: 'login' }, h('div', { class: 'logo' }, '🔒'), h('h1', {}, P.name), h('p', { class: 'sub' }, '请输入密码'), inp,
    h('button', { class: 'btn primary wide', onclick: go }, '进入'), h('button', { class: 'btn ghost wide', style: 'margin-top:10px', onclick: () => nav('#/login') }, '返回'), msg));
  setTimeout(() => inp.focus(), 50);
}
// ---------------- 试卷下载：Word 文件放在 papers/ 里，家长点一下下载打印 ----------------
// 哪些年级有卷子、各有几份，见 js/grades.js。年级名直接用「七年级」——试卷页对外开放，
// 游客也能进，不能再把孩子的名字挂上去
const PAPERS = Object.entries(GRADES).filter(([, v]) => v.papers)
  .map(([g, v]) => ({ g, name: v.name, math: v.papers.math, eng: v.papers.eng })).reverse();
// 卷子份数按 grades.js 算出来，别写死：以后加年级 / 加单元，三处文案自动跟着变。
// 每个年级：数学 n 份单元卷 + 期中 + 期末，英语同理（所以一科是 n+2 份）。
const PAPER_COUNT = PAPERS.reduce((a, x) => a + x.math + 2 + x.eng + 2, 0);
const PAPER_SUMMARY = PAPERS.slice().reverse().map(x => `${x.name} ${x.math + x.eng + 4} 份`).join(' · ');
// 一份英语卷子里嵌了哪几段听力二维码：优先用卷子里真实印的值（见 js/grades.js 的 PAPER_HEARS），
// 表里没有的（比如新年级的卷子）才按规则推，推出来的必须跑 tools/check_data.py 验证
function hearsOf(key) {
  if (PAPER_HEARS[key]) return PAPER_HEARS[key];
  const m = /^(g\d)-eng-(\d+|mid|fin)$/.exec(key); if (!m) return [];
  const g = m[1], n = m[2];
  const c = (k) => g + 'l-' + k;
  if (n === 'mid') return [c('u1-1'), c('u3-1')];
  if (n === 'fin') return [c('u1-1'), c('u3-1'), c('u6-1')];
  const i = Number(n);
  const u = engUnit(g, i);
  return [c(u + '-3'), c(u + '-4')];
}
// 下载之后告诉家长：下到哪了、去哪儿找、用什么打开。手机上点了下载常常一点反应都没有，
// 不给个回话家长根本不知道成了没有，所以这里必须说清楚。
function dlTipBox() {
  const box = h('div', { class: 'dltip', style: 'display:none' });
  const say = (name) => {
    box.replaceChildren(
      h('b', {}, `⬇️ ${name} 已经开始下载`),
      h('p', {}, '下载好的文件去这里找：'),
      h('p', { class: 'find' }, '安卓手机：「文件管理」→「下载」（也叫 Download）文件夹；浏览器右上角的「⋮」里也有「下载」'),
      h('p', { class: 'find' }, '苹果手机：屏幕下方（或右上角）的下载图标 ↓，打开就是刚下的文件'),
      h('p', { class: 'find' }, '电脑上：浏览器右上角的下载列表，或「下载」文件夹'),
      h('p', { class: 'warn' }, '手机上要用 WPS 之类的办公软件才打得开；要打印的话，传到电脑上更省事。'),
      h('button', { type: 'button', class: 'btn ghost wide', style: 'margin-top:8px', onclick: () => { box.style.display = 'none'; } }, '知道了'));
    box.style.display = '';
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  return { box, say };
}
export function papersPage() {
  setTheme(null);
  const tip = dlTipBox();
  const dl = (f, t) => h('a', { class: 'chip', href: 'papers/' + f + '.docx', download: f + '.docx',
    onclick: () => { tip.say(f + '.docx'); toast(`正在下载 ${f}.docx…`); } }, t);
  const keys = (n) => Array.from({ length: n }, (_, i) => [String(i + 1), `第 ${i + 1} 单元`]).concat([['mid', '期中'], ['fin', '期末']]);
  // 英语：下载按钮后面跟一个小耳机，点它直接在手机上放这段听力
  const engItem = (g, k, label) => {
    const ids = hearsOf(`${g}-eng-${k}`);
    return h('span', { class: 'pgroup' }, dl(`${g}-eng-${k}`, label),
      ...ids.map((id, i) => h('a', { class: 'chip hear', href: '#/hear/' + id, title: '点开直接听，不用扫码' }, '🎧' + (ids.length > 1 ? (i + 1) : ''))));
  };
  const blocks = PAPERS.map(x => h('section', { style: 'margin:14px 0' },
    h('h2', { class: 'sh' }, x.name),
    h('div', { style: 'margin:8px 0' }, h('b', {}, '📐 数学'),
      h('div', { class: 'chips', style: 'margin-top:6px' }, keys(x.math).map(([k, t]) => dl(`${x.g}-math-${k}`, t)))),
    h('div', { style: 'margin:8px 0' }, h('b', {}, '🔤 英语'),
      h('div', { class: 'chips', style: 'margin-top:6px' }, keys(x.eng).map(([k, t]) => engItem(x.g, k, t))))));
  const backTo = ses('kp_zone', '__kpZone') ? '#/zone' : (S.getUser() ? '#/' : '#/login');
  mount(page('试卷下载', [
    h('div', { class: 'tipbox' },
      h('b', {}, `📄 ${PAPER_COUNT} 份卷子，免费下载打印`),
      h('p', {}, `${PAPER_SUMMARY}；数学 + 英语；每个单元一份，另外还有期中、期末。`),
      h('p', {}, '都带答案。英语卷带听力：卷子上有二维码，扫一下就能听，每段读两遍。'),
      h('p', { class: 'warn' }, '⚠️ 听力请用手机自带的「相机」扫，不要用微信里的「扫一扫」——微信里听不到声音。'),
      h('p', {}, '嫌扫码麻烦：下面每份英语卷后面都有 🎧，点一下手机上直接放给孩子听，不用扫。')),
    h('div', { class: 'trybox' },
      h('p', { class: 'lab' }, '第一次来？先下这两份看看合不合适'),
      h('div', { class: 'chips' }, dl('g4-math-1', '📐 四年级数学 第1单元'), dl('g7-math-1', '📐 七年级数学 第1单元'))),
    tip.box,
    h('p', { class: 'note' }, '点一下就下载 Word 文件（.docx），用电脑打开打印最省事；手机上要用 WPS 之类的打开。'),
    ...blocks,
    h('div', { class: 'tipbox' },
      h('b', {}, '🖨 其它年级想打印，怎么办？'),
      h('p', {}, '这里整理的是成套的 Word 卷子（目前只有四年级、七年级）。其它年级从一年级到九年级，题都在手机上，也能打印：'),
      h('p', {}, '打开任意一套题 → 点右上角的「🖨 打印」→ 出一张题目卷和一张答案卷，用电脑打印最省事。'),
      h('p', { class: 'note' }, '成套 Word 卷子只有数学、英语两科；语文没有单独做 Word 卷子。想让孩子在手机上做题，用「单元小测」更快。')),
    h('div', { class: 'tipbox' },
      h('b', {}, '💡 卷子打印着做，平时在手机上练'),
      h('p', {}, '手机上做完自动判卷，错的进错题本，过几天会提醒再练；答对 2 次（要隔一天）就毕业。'),
      h('a', { class: 'link instl', href: '#/install' }, '📲 怎么把它装到手机桌面？')),
  ], { back: backTo }));
}
// ---------------- 一个孩子的卡片：导出备份 / 导入备份 / 发金币 ----------------
// 家长专区（家长自己进来）和开发者后台（#/parent，只有我能进）共用同一份，别写两遍
export function kidCard(u, { vip = false, redraw = null } = {}) {
  const again = redraw || (() => {});
  const st = S.stats(u.id);
  const file = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: (ev) => {
    const f = ev.target.files && ev.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const name = f.name || '';
      if (!confirm(`用「${name}」里的记录覆盖 ${u.display} 在这台手机上的现有记录吗？\n覆盖后星星、错题以文件里的为准，现有记录会被替换。`)) return;
      if (S.importProfile(u.id, String(rd.result))) { toast('导入成功，正在刷新…'); setTimeout(() => location.reload(), 900); }
      else toast('导入失败：这个文件不是「书山小路」导出的记录文件');
    };
    rd.readAsText(f);
  } });
  // 上次导出提醒：没导出过 / 超过 30 天都会标红
  const bak = h('p', { class: 'note' });
  const setBak = () => {
    const d = S.backupDaysAgo(u.id);
    if (d < 0) { bak.className = 'note bakwarn'; bak.textContent = '⚠️ 还没有导出过备份，建议现在就导出一次'; return; }
    const m = Number(S.lastBackup(u.id).slice(5, 7)), dd = Number(S.lastBackup(u.id).slice(8, 10));
    if (d === 0) { bak.className = 'note'; bak.textContent = '上次导出：今天'; return; }
    if (d > 30) { bak.className = 'note bakwarn'; bak.textContent = `⚠️ 上次导出：${m} 月 ${dd} 日（已过 ${d} 天，建议再导出一次）`; return; }
    bak.className = 'note'; bak.textContent = `上次导出：${m} 月 ${dd} 日`;
  };
  setBak();
  // 导出之后必须说清楚：文件只是下到了这台手机上，换手机带不过去。
  // 很多家长点了「导出记录」就以为备份好了，等换手机才发现文件跟着旧手机一起没了。
  const bakTip = h('div', { class: 'dltip', style: 'display:none' });
  const showBakTip = (name) => {
    bakTip.replaceChildren(
      h('b', {}, `✅ 记录已导出：${name}`),
      h('p', {}, '文件现在在这台手机的「下载」文件夹里（苹果在「文件」App → 下载）。'),
      h('p', { class: 'warn' }, '⚠️ 这一步只是把文件下到了这台手机上，换手机的时候它带不过去。'),
      h('p', {}, '现在就顺手做一下：把文件发到自己的微信，或者传到电脑上存一份。这样换手机、清缓存都不怕。'),
      h('button', { type: 'button', class: 'btn ghost wide', style: 'margin-top:8px', onclick: () => { bakTip.style.display = 'none'; } }, '知道了'));
    bakTip.style.display = '';
    bakTip.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  // 金币：累计该发几个、已经发了几个、还差几个。按差额发，攒够新的一档就又能领一次。
  // 走 coinAccount 的累计口径，跨轮不会把上一轮没发完的金币弄丢。
  const ac = coinAccount(u.id, st.total);
  const { gotAll, paidAll, due } = ac, lastCoin = S.coinList(u.id).slice(-1)[0];
  const coinRow = h('div', { class: 'row static' }, h('div', {}, h('b', {}, '🪙 金币'),
    h('small', {}, (gotAll ? `累计该发 ${gotAll} 个 · 已发 ${paidAll} 个` + (due ? ` · 还差 ${due} 个` : ' · 都发完啦') : '还没攒到第一档') + (lastCoin ? `，上次 ${Number(lastCoin.d.slice(5, 7))} 月 ${Number(lastCoin.d.slice(8, 10))} 日` : ''))),
    due ? h('button', { type: 'button', class: 'btn small primary', onclick: () => {
      if (!confirm(`确认已经把 1 个金币给 ${u.display} 了吗？\n${due > 1 ? `还差 ${due} 个，发完这个可以接着点。` : '记下后，孩子首页会显示「家长已经发放啦」。'}`)) return;
      S.payCoins(u.id, ac.cy.laps, goal(), 1); toast('记好啦'); again();
    } }, '记一笔：发 1 个') : null);
  // 会员占位：只在我的后台显示，家长专区里没有（现在没有任何功能用它做拦截）
  const vipRow = vip ? h('div', { class: 'row static' }, h('div', {}, h('b', {}, '👑 会员'),
    h('small', {}, S.isVip(u.id) ? `已开通，到期：${S.P(u.id).vip.exp}` : '未开通（功能准备中）'))) : null;
  return h('div', { class: 'list' },
    file,
    h('div', { class: 'row static' }, h('div', {}, h('b', {}, u.display), h('small', {}, `${u.grade} · ⭐${st.total} 颗 · 错题 ${st.wrong} 道`)),
      h('span', { class: 'chip' }, S.getUser() === u.id ? '当前登录' : ' ')),
    h('div', { class: 'chips' },
      h('button', { type: 'button', class: 'btn small primary', onclick: () => {
        try {
          const name = `书山小路-${u.display}-记录-${S.today()}.json`;
          const blob = new Blob([S.exportProfile(u.id)], { type: 'application/json' });
          const a = h('a', { href: URL.createObjectURL(blob), download: name });
          document.body.append(a); a.click(); a.remove();
          S.markBackup(u.id); setBak();
          showBakTip(name);
          toast('已导出，记得发到自己的微信或电脑上');
        } catch (e) { toast('导出失败，请换浏览器再试'); }
      } }, '导出记录'),
      h('button', { type: 'button', class: 'btn small ghost', onclick: () => file.click() }, '导入记录')),
    bak, bakTip,
    coinRow,
    vipRow,
    h('p', { class: 'note' }, '换手机之前：在这台旧手机上点「导出记录」，把文件发到自己的微信或电脑上；到新手机装好之后，先登录孩子，再到这里点「导入记录」选那个文件，星星和错题就都回来了。'));
}
// ---------------- 开发者后台：只有我能进（密码写在 config.json 里），客户看不到 ----------------
// 客户家长要用的都在「家长专区」（#/zone），别往这里加
export function parentHome() {
  if (!adminOk()) { nav('#/login'); return; }
  setTheme(null);
  const rows = X.cfg.users.map(u => kidCard(u, { vip: true, redraw: parentHome }));
  // 朗读声音：这是设备级设置（三个孩子共用），显示一次就够；苹果老机型语文“咬舌”时来这换
  const vrow = h('a', { class: 'row', href: '#/voice' }, h('div', {}, h('b', {}, '🔊 朗读声音'),
    h('small', {}, voiceNow())), h('span', { class: 'chip' }, '试听 / 换'));
  mount(h('div', { class: 'login' }, h('div', { class: 'logo' }, '🔒'), h('h1', {}, X.cfg.parent.name),
    h('p', { class: 'sub' }, '这是开发者后台：看访问统计、处理家长的问题。家长自己要用的在「家长专区」。'),
    ...rows,
    h('div', { class: 'list', style: 'margin-top:12px' }, vrow,
      h('a', { class: 'row', href: '#/zone' }, h('div', {}, h('b', {}, '👨‍👩‍👧 家长专区'),
        h('small', {}, '家长自己设密码进来：发金币 / 备份 / 试卷')), h('span', { class: 'chip' }, '去看看')),
      h('a', { class: 'row', href: '#/papers' }, h('div', {}, h('b', {}, '📄 试卷下载'),
        h('small', {}, `数学、英语各单元 + 期中期末，共 ${PAPER_COUNT} 份 Word`)), h('span', { class: 'chip' }, '去下载')),
      h('a', { class: 'row', href: '#/help' }, h('div', {}, h('b', {}, '🩺 遇到问题'), h('small', {}, '没声音、打不开、更新不了怎么办；一键自检把状态查出来')), h('span', { class: 'chip' }, '看看'))),
    h('button', { class: 'btn ghost wide', style: 'margin-top:14px', onclick: () => { if (confirm('家长忘了自己设的密码时，用这个清掉：他会重新设一个。孩子的星星和错题不受影响。确定清掉吗？')) { S.pinClear(); toast('已清掉，家长下次进专区会重新设一个'); } } }, '清除本机家长密码（家长忘密码时用）'),
    h('button', { class: 'btn ghost wide', style: 'margin-top:10px', onclick: () => { noticeReset(); toast('好啦，下次打开会重新显示使用须知'); } }, '重新显示使用须知'),
    h('button', { class: 'btn ghost wide', style: 'margin-top:10px', onclick: () => { try { sessionStorage.removeItem('kp_parent'); } catch (e) { window.__kpParent = false; } nav('#/login'); } }, '退出')));
}
// ---------------- 朗读声音：家长页那一行显示“现在用的是哪个中文语音” ----------------
export function voiceNow() {
  const pref = getVoicePref(), list = zhVoices();
  if (!list.length) return '刚打开还没读到手机里的语音，点进去看';
  const hit = pref ? list.find(x => x.key === pref) : null, cur = hit || list[0];
  return `${hit ? '已选' : '自动选'}：${cur.name}（${cur.lang}）`;
}
// 语音不对（苹果老机型语文“咬舌”）时，家长在这里一个个试听、换掉。
// 不锁家长密码：这不涉及孩子的记录，从「遇到问题」页也能直接进来（别的家长找得到）
export function voicePage() {
  setTheme(null);
  const box = h('div', {});
  const draw = () => {
    if (!box.isConnected) return;
    const list = zhVoices(), pref = getVoicePref();
    const rows = list.map(x => {
      const on = pref ? pref === x.key : x === list[0];
      const bad = /^zh-(hk|tw)|^yue|^wuu/i.test(x.lang || '') || /粤|上海|台湾|台灣|cantonese/i.test(x.name);
      return h('div', { class: 'row static' },
        h('div', {}, h('b', {}, (on ? '✅ 当前：' : '') + x.name), h('small', {}, x.lang + (bad ? ' · 不是普通话，读中文会咬舌' : ''))),
        h('div', { class: 'chips' },
          h('button', { type: 'button', class: 'btn small ghost', onclick: () => testVoice(x.v) }, '🔊 试听'),
          on ? null : h('button', { type: 'button', class: 'btn small primary', onclick: () => { setVoicePref(x.key); toast('记住啦，以后就用这个声音'); draw(); } }, '用这个')));
    });
    box.replaceChildren(
      h('p', { class: 'note' }, '先点「试听」听一句，觉得哪个顺耳就点「用这个」。选好回到课文点播放，用的就是它。'),
      list.length ? h('div', { class: 'list' }, rows)
        : h('p', { class: 'note bakwarn' }, '这台手机还没读到中文语音。先到「设置 → 辅助功能 → 朗读内容 → 声音 → 中文」下载一个「普通话」，再回来看这一页。'),
      ...(pref ? [h('button', { class: 'btn ghost wide', style: 'margin-top:12px', onclick: () => { setVoicePref(''); toast('已恢复自动选择'); draw(); } }, '恢复自动选择')] : []));
  };
  const back = () => { if (history.length > 1) history.back(); else nav('#/help'); };
  mount(page('朗读声音', box, { back }));
  draw();
  try { const ss = window.speechSynthesis; if (ss && ss.addEventListener) ss.addEventListener('voiceschanged', () => { if (box.isConnected) draw(); }); } catch (e) { /* ignore */ }
}
// ---------------- 使用须知：一台设备只弹一次，点过就永久记住 ----------------
// 存在 localStorage 里，并带上须知版本号（config.json 的 notice.ver）。
// 以后想让所有手机重新看一遍，只要把 ver 改成 2 就行，不用改代码。
const NOTICE_KEY = 'kp_notice_v';
const noticeVer = () => String(((X.cfg || {}).notice || {}).ver || 1);
export function noticeOk() {
  try { return localStorage.getItem(NOTICE_KEY) === noticeVer(); } catch (e) { return !!window.__kpNotice; }
}
// 家长页的「重新显示」按钮用：清掉记录，下次打开会再弹一次
export function noticeReset() {
  try { localStorage.removeItem(NOTICE_KEY); } catch (e) { window.__kpNotice = false; }
}
export function noticeGate(done) {
  const N = (X.cfg || {}).notice || {}, items = N.items || [];
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    try { localStorage.setItem(NOTICE_KEY, noticeVer()); } catch (e) { window.__kpNotice = true; }
    done();
  };
  const goZone = h('button', { class: 'btn ghost', onclick: () => { close(); nav('#/zone'); } }, '👨‍👩‍👧 现在就去设家长密码');
  const box = h('div', { class: 'updbox' },
    h('div', { class: 'updt' }, '📢 ' + (N.title || '使用须知')),
    h('div', { class: 'updp' }, items.map((t, i) => h('p', { class: 'nw' }, h('b', {}, (i + 1) + '. '), t))),
    !S.pinHas() ? goZone : null,
    h('button', { class: 'btn primary', onclick: close }, '知道了，开始吧'),
    h('p', { class: 'updp small' }, '这条提示以后不会再弹了。想再看一遍，让家长到「家长专区」里看。'));
  mount(h('div', { id: 'ntcm' }, box));
}
export function login() {
  const inp = h('input', { class: 'big', placeholder: '输入你的年级或名字', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go' });
  const msg = h('p', { class: 'msg' });
  // 「七年级」「七」「7年级」「7」都能对上；名字也照旧能用
  const norm = (s) => String(s || '').replace(/\s+/g, '').replace(/年级$/, '').replace(/[0-9]/g, d => '零一二三四五六七八九'[+d] || d);
  const enter = () => {
    const v = inp.value.trim();
    const u = X.cfg.users.find(x => x.names.some(n => norm(n) === norm(v))) || X.cfg.users.find(x => norm(x.grade) === norm(v));
    if (!u && X.cfg.parent && v.toLowerCase() === X.cfg.parent.name.toLowerCase()) { askPassword(); return; }
    if (!u) { msg.textContent = '没有找到这个年级。现在有一年级到九年级，输入像「三年级」这样的就行～'; return; }
    S.setUser(u.id); setTheme(u); nav('#/');
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') enter(); });
  setTheme(null);
  mount(h('div', { class: 'login' }, h('div', { class: 'logo' }, '⭐'), h('h1', {}, X.cfg.appName),
    h('p', { class: 'sub' }, '输入你的年级（一年级到九年级都有，比如：七年级），开始今天的练习'), inp,
    h('button', { class: 'btn primary wide', onclick: enter }, '开始'), msg,
    h('a', { class: 'paper-cta', href: '#/papers' }, h('span', { class: 'ico' }, '📄'),
      h('span', {}, h('b', {}, `${PAPER_COUNT} 份试卷，免费下载打印`),
        h('small', {}, '目前只有四年级、七年级的卷子 · 数学 + 英语 · 带答案，英语卷含听力')),
      h('span', { class: 'go' }, '›')),
    /MicroMessenger/i.test(navigator.userAgent) ? h('p', { class: 'note', style: 'text-align:center;font-size:13px;margin:6px 0' }, '📌 你现在在微信里：可以直接做题。想装到桌面，请点右上角「…」→「在浏览器打开」。') : null,
    h('p', { class: 'note', style: 'text-align:center;font-size:13px;margin:6px 0' }, '学习记录只存在这台手机里，不用注册、不用联网也能做题。'),
    h('a', { class: 'link instl', href: '#/install' }, '📲 怎么把它装到手机桌面？'),
    h('a', { class: 'link instl', href: '#/help' }, '🩺 打不开 / 没声音 / 更新不了？看这里'),
    h('a', { class: 'link instl' + (S.pinHas() ? '' : ' hi'), href: '#/zone' }, S.pinHas() ? '👨‍👩‍👧 家长专区：发金币 / 备份 / 打印试卷' : '👨‍👩‍👧 家长专区：还没设密码，点这里先设一个')));
}

// ---------------- 装到桌面教程（不用登录） ----------------
const standalone = () => { try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) { return false; } };
export function install() {
  const u = user(), sec = (t, body) => h('section', { class: 'ins' }, h('h2', { class: 'sh' }, t), body);
  const ol = (...a) => h('ol', { class: 'steps' }, a.map(t => h('li', {}, t)));
  const row = (name, txt) => h('p', { class: 'note', style: 'margin:10px 0' }, h('b', {}, name), '　', txt);
  mount(page('装到手机桌面', [
    standalone() ? h('p', { class: 'note okbox' }, '✅ 你现在就是从桌面图标打开的，已经装好啦，不用再装。') : null,
    sec('装了有什么好处？', ol('点一下桌面图标就能开始，不用再找网址、不用登录页面翻来翻去。', '打开后是全屏的，像一个真正的 App，没有浏览器的网址栏，不容易分心。', '图标就是「书山小路」，和别的 App 放在一起，孩子自己能找到。', '打开更快；星星、错题和记录都留在这台手机里，不会丢。', '有新版本时会自动弹出「立即更新」，点一下就好。')),
    sec('第一步：用对浏览器', h('div', {}, h('p', {}, '不需要谷歌浏览器，也不需要下载任何东西。用手机自带的浏览器就行：'),
      h('p', { class: 'note' }, '苹果手机：用「Safari」（蓝色指南针图标）。'),
      h('p', { class: 'note' }, '安卓手机：推荐用手机自带的浏览器（华为/荣耀「浏览器」、小米「浏览器」、OPPO/vivo「浏览器」等）。夸克、UC、QQ 浏览器也行，但这些另装的浏览器常被手机系统默认关掉「创建桌面快捷方式」权限，点了「添加到桌面」会毫无反应。'),
      h('p', { class: 'note' }, '注意：不要在微信里直接装。在微信里点开链接后，点右上角「…」，选「在浏览器打开」（苹果选「在 Safari 中打开」），再往下做。'))),
    sec('苹果手机（iPhone）', ol('用 Safari 打开这个网址，进到登录页。', '点屏幕最下面中间的「分享」按钮（一个方框加向上的箭头）。', '往下滑，找到「添加到主屏幕」，点它。', '右上角点「添加」。桌面上就出现「书山小路」图标了。', '以后点这个图标打开，不要再用 Safari 打开网址。')),
    sec('安卓手机：按自己的牌子照着点', h('div', {},
      h('p', { class: 'note' }, '先做第 0 步：如果链接是从微信里点开的，点右上角「…」→「在浏览器打开」，后面都在这个浏览器里做。微信里装不了桌面图标。'),
      row('华为 / 荣耀（新系统）', '网页里点「∷」→「添加至桌面」→ 点 ✔。备用：我的 → 书签收藏 → 长按这个网站 → 添加至桌面。'),
      row('华为 / 荣耀（老系统）', '右下角「∷」→「添加至」→ 选「桌面」→ 确认。'),
      row('小米 / Redmi', '底部「☰ / 工具箱」→「添加到桌面」（有的叫「添加到主屏幕」）→ 确认。'),
      row('OPPO / 一加 / realme', '底部「☰」→「添加收藏」→ 再点「☰」→「书签收藏」→ 长按这个书签 →「添加到桌面」→ 确定。'),
      row('vivo / iQOO', '底部「☰」→「添加书签」→「编辑」→ 勾选「手机桌面」→「保存」。没有「编辑」就先进「收藏 / 历史」再点编辑。'),
      row('三星', '右上角「⋮」→「添加至主屏幕」。'),
      row('其它安卓 / 菜单里找不到', '找这几个相近词：「添加到桌面」「添加至桌面」「添加到主屏幕」「创建快捷方式」「发送到桌面」。实在没有，先「添加书签 / 收藏网址」，再长按那条书签，通常就有「添加到桌面」。'),
      h('p', { class: 'note' }, '弹出「是否允许创建桌面快捷方式」时点「允许」。不给权限图标不会出现，而且不会有任何报错提示。'),
      h('p', { class: 'note' }, '回桌面左右滑一下找「书山小路」，图标也可能在后面的桌面页或应用抽屉里，第一屏没有不等于失败。'))),
    sec('点了没出现图标？', h('div', {},
      h('p', { class: 'note' }, '最常见是权限被关了：到手机「设置 → 应用 / 权限管理」里，给「你用的那个浏览器」打开「创建桌面快捷方式」，再重新添加一次。'),
      row('华为 / 荣耀', '设置 → 应用和服务 → 权限管理 → 创建桌面快捷方式（也可走手机管家）。'),
      row('小米 / Redmi', '设置 → 应用设置 → 授权管理 → 应用权限管理 → 桌面快捷方式。'),
      row('OPPO', '设置 → 安全 → 应用权限 → 创建桌面快捷方式。'),
      row('vivo', '设置 → 更多设置 → 权限管理 → 桌面快捷方式。'),
      h('p', { class: 'note' }, '还不行：确认不是在微信里操作的；用谷歌 Chrome 的话，2026 年后菜单改叫「安装并创建快捷方式」或「安装应用」，没有旧的「添加到主屏幕」；添加过的图标先删掉再试；华为浏览器桌面快捷方式上限 10 个。'))),
    sec('电脑或平板', h('div', {}, h('p', { class: 'note' }, 'Windows 电脑：用自带的「Edge」浏览器打开，点右上角「…」→「应用」→「将此站点作为应用安装」。'),
      h('p', { class: 'note' }, '苹果电脑（Mac）：用 Safari 打开，点菜单栏「文件」→「添加到程序坞」。'),
      h('p', { class: 'note' }, 'iPad：和 iPhone 一样，用 Safari 的「分享」→「添加到主屏幕」。'))),
    sec('装好以后', ol('第一次装完，先用图标打开，登录输入名字，让它把内容加载好。', '之后没有网络也能做大部分题；英语听力要先联网放过一遍，下次没网也能听。', '如果换了新手机，或者图标不见了，重新照上面做一遍就行；换手机后星星会从零开始（记录只保存在每台手机里）。')),
    h('a', { class: 'btn primary wide', href: user() ? '#/' : '#/login' }, u ? '回首页' : '回登录页'),
  ], { back: u ? '#/' : '#/login' }));
}

// ---------------- 首页 ----------------
// 美文：这个孩子的语文科目里所有 kind=essay 的题集，每 3 天轮换一篇
export const essayList = (u) => (u.subjects || []).flatMap(id => { const s = subj(id); return s ? s.sets.filter(x => x.kind === 'essay') : []; });
export const essayNow = (u) => S.essayWindow(essayList(u));
// 每个任务点进去去哪儿：阅读/听力自动挑一套“做得最少”的，语文和英语的阅读隔天轮换
function taskTarget(u, t, ew) {
  const p = S.P(u.id), dn = Math.floor(Date.now() / 86400000);
  if (t.kind === 'rand') return '#/rand/' + (t.subs || [t.sub])[0];
  if (t.kind === 'learn') return '#/learn';
  if (t.kind === 'speak') { const id = (u.subjects || []).find(x => /speaking$/.test(x)); return id ? '#/s/' + id : '#/'; }
  if (t.kind === 'essay') return ew ? '#/set/' + ew.item.id : '#/';
  if (t.kind === 'cat') {
    const groups = (u.subjects || []).filter(id => !t.subj || new RegExp(t.subj).test(id)).map(id => subj(id)).filter(Boolean).map(sb => sb.sets.filter(x => x.kind === t.cat)).filter(a => a.length);
    if (!groups.length) return '#/';
    const g = groups[dn % groups.length];
    const best = g.map((m, i) => ({ m, i, n: (p.sets[m.id] || { n: 0 }).n })).sort((a, b) => a.n - b.n || a.i - b.i)[0].m;
    return '#/set/' + best.id;
  }
  return '#/';
}
export function nextTask(u) {
  const tasks = (u && u.tasks) || []; if (!tasks.length) return null;
  const ew = essayNow(u), shown = tasks.filter(t => t.kind !== 'essay' || ew).sort((a, b) => (b.kind === 'essay') - (a.kind === 'essay'));
  for (const t of shown) if (S.taskDone(u.id, t, { window: ew }) < t.goal) return { label: t.kind === 'essay' ? '听美文' : t.label, href: taskTarget(u, t, ew), left: shown.filter(x => S.taskDone(u.id, x, { window: ew }) < x.goal).length };
  return null;
}
import { dueCount, hasBook } from './learn.js';
import { writeCard } from './write.js';
import { planCard } from './plan.js';
// 今日复习卡片：把「该复习的单词」和「错后 3 天还没做对的错题」聚合在首页，
// 有到期内容才显示，不打扰没有欠账的日子
function reviewCard(u) {
  let words = 0; try { words = dueCount(u.id); } catch (e) { words = 0; }
  const p = S.P(u.id);
  const dt = new Date(); dt.setDate(dt.getDate() - 3);
  const lim = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  // 有 next 的按调度日期提醒（新记录）；老记录没有 next，退回「错后 3 天」的旧规则
  const stale = Object.values(p.wrong || {}).filter(e => e.next ? e.next <= S.today() : (e.d || '0000') <= lim).length;
  const rows = [];
  if (words) rows.push(h('a', { class: 'row', href: '#/learn/review' }, h('div', {}, h('b', {}, `🔁 单词复习 ${words} 个`), h('small', {}, '到了该再见一面的日子，记更牢')), h('span', { class: 'chip' }, '开始')));
  if (stale) rows.push(h('a', { class: 'row', href: '#/errors' }, h('div', {}, h('b', {}, `📕 错题复习 ${stale} 道`), h('small', {}, '答对 2 次（要隔一天）就毕业；会了也能自己移出去')), h('span', { class: 'chip' }, '开始')));
  try { const mc = mixCard(u); if (mc) rows.push(mc); } catch (e) { /* 混合复习出错不影响首页 */ }
  if (!rows.length) return null;
  return h('section', { class: 'tasks' }, h('h2', { class: 'sh' }, '今日复习'), h('div', { class: 'list' }, rows));
}
function taskCard(u) {
  const tasks = u.tasks || []; if (!tasks.length) return null;
  const ew = essayNow(u), shown = tasks.filter(t => t.kind !== 'essay' || ew).sort((a, b) => (b.kind === 'essay') - (a.kind === 'essay'));
  const done = shown.map(t => S.taskDone(u.id, t, { window: ew })), all = shown.every((t, i) => done[i] >= t.goal), nx = nextTask(u);
  return h('section', { class: 'tasks' }, h('h2', { class: 'sh' }, all ? '🎉 今天的任务都完成啦' : '今天做什么'),
    nx ? h('a', { class: 'btn primary wide gobtn', href: nx.href }, `▶ 开始：${nx.label}`) : h('p', { class: 'note' }, '真棒！还想多练的话，往下选一个就行。'),
    shown.map((t, i) => {
      const ok = done[i] >= t.goal, label = t.kind === 'essay' ? `听美文《${ew.item.title.replace(/^《|》$/g, '')}》（${+ew.end.slice(5, 7)}月${+ew.end.slice(8, 10)}日前听完）` : t.label;
      return h('a', { class: 'task' + (ok ? ' done' : ''), href: taskTarget(u, t, ew) }, h('span', { class: 'tk' }, ok ? '✅' : '⬜'), h('span', { class: 'tl' }, label), h('span', { class: 'tn' }, `${Math.min(done[i], t.goal)}/${t.goal}${t.minutes ? ' 分钟' : ''}`));
    }));
}
export const coinsGot = (rewards, pos) => rewards.filter(r => pos >= r.stars).reduce((a, r) => a + (r.coins || 0), 0);
// 金币账本（全站只用这一处算欠账）：按「累计总星数」算应得，按「累计发放流水」算已发。
// 以前只比本轮 pos / 本轮 lap：孩子攒满 400 颗、家长还差 2 个没发时，再得 1 颗星就跳到新轮，
// pos 归零、新轮已发为 0，欠的 2 个金币在孩子首页和家长专区都再也找不到。
// 每满一轮固定得 perLap 个（100/200/300/400 星四档合计 5 个），零头再按本轮 pos 算一档。
export function coinAccount(uid, total) {
  const rewards = (X.cfg.rewards || []).slice().sort((a, b) => a.stars - b.stars);
  const cy = cycle(total), perLap = rewards.reduce((a, r) => a + (r.coins || 0), 0);
  const curGot = coinsGot(rewards, cy.pos);
  const gotAll = cy.laps * perLap + curGot;
  const paidAll = S.coinsPaid(uid);
  return { rewards, cy, perLap, curGot, gotAll, paidAll, due: Math.max(0, gotAll - paidAll) };
}
// 自检结果横幅：app 每天自动检查一次文件，有缺的就在首页亮红条
// 中考倒计时：config 里给 u.exam = {label, date:'YYYY-MM-DD', est:true}，到期或没配就不显示。
// monthOnly=true 时只给「预计哪年哪月」——中考具体日期每年由教育局定，写死一个日子会误导家长。
function examCard(u) {
  const x = u && u.exam; if (!x || !x.date) return null;
  const t = new Date(S.today() + 'T00:00:00'), d = new Date(x.date + 'T00:00:00');
  const n = Math.round((d - t) / 86400000); if (!(n >= 0)) return null;
  if (x.monthOnly) {
    const ym = `${+x.date.slice(0, 4)} 年 ${+x.date.slice(5, 7)} 月`;
    return h('section', { class: 'tasks' }, h('div', { class: 'row' }, h('div', {}, h('b', {}, `⏳ ${x.label || '中考'}预计在 ${ym}`), h('small', {}, '具体日期以教育局正式通知为准'))));
  }
  const md = `${+x.date.slice(5, 7)}月${+x.date.slice(8, 10)}日`;
  return h('section', { class: 'tasks' }, h('div', { class: 'row' }, h('div', {}, h('b', {}, `⏳ 距${x.label || '中考'}还有 ${n} 天`), h('small', {}, x.est ? `按预计 ${md}，以教育局正式通知为准` : md))));
}
function healthBanner() {
  try { const r = JSON.parse(localStorage.getItem('kp_hc') || 'null'); if (!r || !r.bad || !r.bad.length) return null;
    return h('a', { class: 'hcbar', href: '#/check', style: 'display:block;margin:8px 0;padding:10px 12px;border-radius:12px;background:#c0392b;color:#fff;text-decoration:none;font-size:14px' }, `⚠️ 有 ${r.bad.length} 个文件没找到，部分内容可能打不开。点这里看看，并告诉爸爸。`);
  } catch (e) { return null; }
}
export function home() {
  const u = user(), st = S.stats(u.id), p = S.P(u.id);
  const ac = coinAccount(u.id, st.total), rewards = ac.rewards;
  const cy = ac.cy, next = rewards.find(r => r.stars > cy.pos), G = goal(), pct = Math.min(100, cy.pos / G * 100);
  const marks = h('div', { class: 'marks' }, rewards.map(r => h('span', { class: 'mk' + (cy.pos >= r.stars ? ' on' : ''), style: `left:${Math.min(100, r.stars / G * 100)}%` }, r.stars)));
  const jar = h('section', { class: 'jar' },
    h('div', { class: 'jar-top' }, h('div', { class: 'jar-n' }, cy.laps ? h('small', {}, `第 ${cy.laps + 1} 轮 `) : null, '⭐ ', h('b', {}, cy.pos), h('small', {}, ` / ${G}`)), h('div', { class: 'jar-s' }, `累计 ⭐${st.total} 颗 · 今天 +${st.today}/${cap()}` + (S.streak(u.id) ? ` · 🔥连续 ${S.streak(u.id)} 天` : ''))),
    h('div', { class: 'bar' }, h('i', { style: `width:${pct}%` })), marks,
    h('p', { class: 'jar-t' }, next ? `再得 ${next.stars - cy.pos} 颗星，就能得 ${next.label}（找家长领取）` : '这一轮满啦！再得一颗星就开始新一轮，累计的星星和金币都会一直留着～'),
    ac.gotAll ? h('p', { class: 'jar-t' }, `🪙 累计攒到 ${ac.gotAll} 个金币，家长已发 ${ac.paidAll} 个，${ac.due ? `还有 ${ac.due} 个找家长领取` : '都发完啦'}`) : null,
    cy.laps ? h('p', { class: 'jar-t' }, `🎉 已完成 ${cy.laps} 轮（每轮 ${ac.perLap} 个金币）。进度条每满 ${G} 颗就从头再来，累计 ⭐${st.total} 颗一颗都没少～`) : null,
    st.today >= cap() ? h('p', { class: 'jar-t' }, '今天的星星拿满啦，明天再来～') : null);
  const subjectCards = u.subjects.map(id => {
    const s = subj(id); if (!s || !s.sets.length) return null;
    const speak = s.sets[0].kind === 'speaking';
    const em = speak ? `已练 ${Object.keys(p.speak).filter(k => s.sets.some(x => k.startsWith(x.id + '-'))).length}/${s.sets.reduce((a, x) => a + (x.count || 5), 0)} 句` : `${s.sets.filter(x => p.sets[x.id]).length}/${s.sets.length} 已完成`;
    const card = h('a', { class: 'card', href: '#/s/' + id }, h('span', { class: 'ic' }, s.icon), h('b', {}, s.title), h('small', {}, s.desc), h('em', {}, em));
    // 分区靠科目 id 认：新增科目（如科学的 g4sci）必须能自己落对位置，
    // 否则会掉进兜底的英语区，卡片出现在「🔤 英语」标题下面。
    // 后面这几科（历史/道法/生物/地理）id 里自带科目关键字，靠它自己落位，
    // 别再往 eng 那个兜底里掉——掉了孩子会在英语区看到历史卡片。
    card._area = /math/.test(id) ? 'math' : /chinese|moxie/.test(id) ? 'cn' : /sci|science/.test(id) ? 'sci'
      : /phy/.test(id) ? 'phy' : /hist/.test(id) ? 'hist' : /poli/.test(id) ? 'poli' : /chem/.test(id) ? 'chem' : /bio/.test(id) ? 'bio' : /geo/.test(id) ? 'geo' : 'eng'; return card;
  }).filter(Boolean);
  const randCards = (u.random || []).map(k => {
    const R = RANDOM[k]; const card = h('a', { class: 'card alt', href: '#/rand/' + k }, h('span', { class: 'ic' }, R.icon), h('b', {}, R.title), h('small', {}, /^cnw/.test(k) ? '听词语，写在纸上' : (R.desc || '随机出题，不重样')), h('em', {}, `今天 ${S.starsToday(u.id)}/${cap()} 颗`));
    // chapp*（物理计算）虽然 chap 开头，但它是物理练习，卡片要落在物理区，别混进数学
    card._area = /^chapp/.test(k) ? 'phy' : /^(math|chap)/.test(k) ? 'math' : /^cn/.test(k) ? 'cn' : 'eng'; return card;
  });
  const hasEng = (u.random || []).some(k => /^vocab/.test(k)) && hasBook(u);
  const learnCard = hasEng ? Object.assign(h('a', { class: 'card', href: '#/learn' }, h('span', { class: 'ic' }, '🃏'), h('b', {}, '单词卡片'), h('small', {}, '先学一学，再去测'), h('em', {}, '看词·听音·记意思')), { _area: 'eng' }) : null;
  const ew0 = essayNow(u);
  const essayCard = ew0 ? Object.assign(h('a', { class: 'card', href: '#/set/' + ew0.item.id }, h('span', { class: 'ic' }, '🌸'), h('b', {}, '听美文'), h('small', {}, '《' + String(ew0.item.title || '').replace(/^《|》$/g, '') + '》'), h('em', {}, (+ew0.end.slice(5, 7)) + '月' + (+ew0.end.slice(8, 10)) + '日前听完')), { _area: 'cn' }) : null;
  const areas = [['math', '📐 数学'], ['cn', '📖 语文'], ['eng', '🔤 英语'], ['sci', '🔬 科学'],
    ['phy', '🔬 物理'], ['hist', '📜 历史'], ['poli', '⚖️ 道德与法治'], ['chem', '🧪 化学'], ['bio', '🧬 生物'], ['geo', '🌏 地理']].map(([a, t0]) => {
    const pub = (u.publishers || {})[a], t = pub ? `${t0}（${pub}）` : t0;
    const cs = [...(learnCard ? [learnCard] : []), ...(essayCard ? [essayCard] : []), ...subjectCards, ...randCards].filter(c => c._area === a); if (!cs.length) return null;
    return [h('h2', { class: 'sh' }, t), h('div', { class: 'grid' }, cs)];
  });
  const wrongN = st.wrong;
  mount(h('div', { class: 'page home' },
    h('header', { class: 'hello' }, h('div', {}, h('small', {}, '你好，'), h('h1', {}, u.display + ' 👋', u.grade ? h('span', { class: 'grade' }, u.grade) : null)), h('div', { class: 'hbtns' }, h('button', { class: 'link', onclick: () => { const f = ((p.font || 0) + 1) % 3; p.font = f; S.save(u.id); setTheme(u); toast(['字号：标准', '字号：大', '字号：特大'][f]); } }, 'Aa'), (u.grade === '一年级' || u.grade === '二年级') ? h('button', { class: 'link', onclick: (ev) => { const p = S.P(u.id); p.py = p.py === 0 ? 1 : 0; S.save(u.id); setTheme(u); ev.currentTarget.textContent = p.py === 0 ? '拼音 关' : '拼音 开'; toast(p.py === 0 ? '拼音：已关闭' : '拼音：已打开'); } }, S.P(u.id).py === 0 ? '拼音 关' : '拼音 开') : null, h('a', { class: 'link', href: '#/search' }, '🔍 搜索'), h('button', { class: 'link', onclick: () => { if (confirm('切换同学？')) { S.setUser(null); nav('#/login'); } } }, '切换'))),
    healthBanner(), examCard(u), jar, taskCard(u), reviewCard(u),
    u.soon && !u.subjects.length && !(u.random || []).length ? h('section', { class: 'soonbox' }, h('div', { class: 'logo' }, '🌱'), h('h2', {}, `${u.grade}的练习正在准备中`), h('p', { class: 'note' }, '课本内容马上就来，先把这个小窝准备好啦。')) : null,
    u.tasks && u.tasks.length ? h('p', { class: 'more' }, '想多练一点？从下面自己选：') : null,
    areas,
    h('h2', { class: 'sh' }, '我的'),
    h('div', { class: 'grid' },
      h('a', { class: 'card plain', href: '#/badges' }, h('span', { class: 'ic' }, '🏅'), h('b', {}, '成就徽章'), h('small', {}, '拿到就永远是你的'), h('em', {}, `${B.unlockedCount(u.id)}/${B.totalCount(u.id)}`)),
      tellCard(u), planCard(u), writeCard(u),
      h('a', { class: 'card plain', href: '#/errors' }, h('span', { class: 'ic' }, '📒'), h('b', {}, '错题本'), h('small', {}, wrongN ? '做错的题在这里再练' : '还没有错题'), wrongN ? h('em', { class: 'badge' }, wrongN + ' 道') : null),
      h('a', { class: 'card plain', href: '#/me' }, h('span', { class: 'ic' }, '📊'), h('b', {}, '我的记录'), h('small', {}, '星星、进度、发给家长'))),
    standalone() ? null : h('a', { class: 'link instl', href: '#/install' }, '📲 装到手机桌面，打开更方便')));
}

// ---------------- 语文：按单元学 ----------------
const unitDone = (p, ms) => ms.length && ms.every(m => p.sets[m.id]);
export function cnSubject(id) {
  const u = user(), s = subj(id), p = S.P(u.id);
  const unitName = (x) => (X.lib.unitNames && X.lib.unitNames[x]) || x;
  const order = Object.keys(X.lib.unitNames || {});
  const units = [...new Set(s.sets.filter(m => m.unit && m.unit !== 'E').map(m => m.unit))].filter(x => s.sets.some(m => m.unit === x && m.kind !== 'reading')).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const msOf = (x) => s.sets.filter(m => m.unit === x && m.kind !== 'essay');
  const cur = units.find(x => !unitDone(p, msOf(x))) || units[0];
  const row = (x) => { const ms = msOf(x), n = ms.filter(m => p.sets[m.id]).length;
    return h('a', { class: 'row' + (x === cur ? ' cur' : ''), href: `#/unit/${id}/${x}` }, h('div', {}, h('b', {}, unitName(x)), h('small', {}, n === ms.length ? '都做过啦 ✅' : `做了 ${n}/${ms.length} 套`)), h('span', { class: 'chip' + (n === ms.length ? ' ok' : '') }, n === ms.length ? '再看看' : (x === cur ? '继续' : '去学'))); };
  const doneUnits = units.filter(x => x !== cur && unitDone(p, msOf(x))), openUnits = units.filter(x => x !== cur && !doneUnits.includes(x));
  const essay = s.sets.filter(m => m.kind === 'essay').length;
  const nread = s.sets.filter(m => m.kind === 'reading').length;
  mount(page(s.title, [
    cur ? h('a', { class: 'btn primary wide gobtn', href: `#/unit/${id}/${cur}` }, `▶ 继续：${unitName(cur)}`) : null,
    h('p', { class: 'note' }, '每个单元三步：学一学 → 练一练 → 读一读。'),
    cur ? h('div', { class: 'list' }, row(cur)) : null,
    openUnits.length ? [h('h2', { class: 'sh' }, '后面的单元'), h('div', { class: 'list' }, openUnits.map(row))] : null,
    doneUnits.length ? h('details', { class: 'ctx' }, h('summary', {}, `已学完的单元（${doneUnits.length}）`), h('div', { class: 'list' }, doneUnits.map(row))) : null,
    h('h2', { class: 'sh' }, '随时可以'),
    h('div', { class: 'list' },
      nread ? h('a', { class: 'row', href: '#/s/' + id + '/reading' }, h('div', {}, h('b', {}, '📖 阅读理解'), h('small', {}, `${nread} 篇短文，读一读，答问题`)), h('span', { class: 'chip' }, '去读')) : null,
      essay ? h('a', { class: 'row', href: '#/s/' + id + '/essay' }, h('div', {}, h('b', {}, '🌸 听美文'), h('small', {}, `${essay} 篇，听一听，学好词好句`)), h('span', { class: 'chip' }, '去听')) : null),
  ]));
}
export function cnReadings(id) {
  const u = user(), s = subj(id), p = S.P(u.id);
  const unitName = (x) => (X.lib.unitNames && X.lib.unitNames[x]) || x;
  const order = Object.keys(X.lib.unitNames || {});
  const ms = s.sets.filter(m => m.kind === 'reading').sort((a, b) => order.indexOf(a.unit) - order.indexOf(b.unit));
  // R4x = 进阶阅读（更长、题型更全，按文体分组）；其余是原来的基础短文
  const adv = (m) => /^R[4-9]\d$/.test(m.unit);
  const row = (m, tag) => { const rec = p.sets[m.id]; return h('a', { class: 'row', href: '#/set/' + m.id }, h('div', {}, h('b', {}, m.title), h('small', {}, tag ? `${m.subtitle} · ${(unitName(m.unit) || '').split(' ')[0]}` : m.subtitle)), h('span', { class: 'chip' + (rec ? ' ok' : '') }, rec ? `上次 ${rec.last.ok}/${rec.last.total}` : '未做')); };
  const advs = ms.filter(adv), basic = ms.filter(m => !adv(m));
  const blocks = [h('p', { class: 'note' }, '先读短文，再回答问题。不认识的字，点题目下面的“听题”，手机读给你听。')];
  if (advs.length) {
    blocks.push(h('p', { class: 'note' }, '进阶阅读：文章更长，题目有词语理解、句子含义、概括、简答。读完原文再做，别急着看答案。'));
    [...new Set(advs.map(m => m.unit))].forEach(x => { const g = advs.filter(m => m.unit === x); blocks.push(h('h2', { class: 'sh' }, `${unitName(x)}（${g.length} 篇）`), h('div', { class: 'list' }, g.map(m => row(m, false)))); });
    blocks.push(h('h2', { class: 'sh' }, `基础短文（${basic.length} 篇，短一些）`));
  }
  blocks.push(h('div', { class: 'list' }, basic.map(m => row(m, true))));
  mount(page('阅读理解', blocks, { back: '#/s/' + id }));
}
export function cnEssays(id) {
  const u = user(), s = subj(id), p = S.P(u.id);
  mount(page('听美文', [h('p', { class: 'note' }, '一篇一篇听，听完学好词好句，再做小题。'), h('div', { class: 'list' }, s.sets.filter(m => m.kind === 'essay').map(m => { const rec = p.sets[m.id]; return h('a', { class: 'row', href: '#/set/' + m.id }, h('div', {}, h('b', {}, m.title), h('small', {}, m.subtitle)), h('span', { class: 'chip' + (rec ? ' ok' : '') }, rec ? '听过' : '没听过')); }))], { back: '#/s/' + id }));
}
export function unitPage(id, x) {
  const u = user(), s = subj(id), p = S.P(u.id), name = (X.lib.unitNames && X.lib.unitNames[x]) || x;
  const ms = s.sets.filter(m => m.unit === x && m.kind !== 'essay');
  const rowOf = (m) => { const rec = p.sets[m.id]; return h('a', { class: 'row', href: '#/set/' + m.id }, h('div', {}, h('b', {}, m.title), h('small', {}, m.subtitle)), h('span', { class: 'chip' + (rec ? ' ok' : '') }, rec ? `上次 ${rec.last.ok}/${rec.last.total}` : '未做')); };
  const practice = ms.filter(m => m.kind !== 'reading'), reads = ms.filter(m => m.kind === 'reading');
  const learn = [];
  if ((/^g4/.test(id) && /^Y[1-8]$/.test(x)) || (/^g[2356]/.test(id) && /^[WTFL][1-8]$/.test(x))) learn.push(h('a', { class: 'row', href: '#/words/' + (/^g[2356]/.test(id) ? 'cnw' + id[1] : 'cnw4') + '/' + (/^g[2356]/.test(id) ? 'W' + x[1] : x) }, h('div', {}, h('b', {}, '📖 本单元词语'), h('small', {}, '点一点，听手机读')), h('span', { class: 'chip' }, '去学')));
  learnHook(learn, id, x, ms, p);
  mount(page(name, [
    learn.length ? [h('h2', { class: 'sh' }, '① 学一学'), h('div', { class: 'list' }, learn)] : null,
    practice.length ? [h('h2', { class: 'sh' }, '② 练一练'), h('div', { class: 'list' }, practice.map(rowOf))] : null,
    reads.length ? [h('h2', { class: 'sh' }, '③ 读一读'), h('div', { class: 'list' }, reads.map(rowOf))] : null,
    ms.some(m => m.kind === 'cn') ? [h('h2', { class: 'sh' }, '④ 测一测'), h('div', { class: 'list' }, h('a', { class: 'row', href: '#/utest/cn/' + id + '/' + x }, h('div', {}, h('b', {}, '📝 单元小测'), h('small', {}, '从本单元的题里随机抽 10 题，做完看分数')), h('span', { class: 'chip' }, '去测')))] : null,
  ], { back: '#/s/' + id }));
}
// 单元小测：语文从本单元的题里随机抽 10 题（阅读理解跳过，因为要配原文）
export async function unitTest(kind, a, b) {
  const u = user();
  if (kind === 'cn') {
    const s2 = subj(a), x = b, name = (X.lib.unitNames && X.lib.unitNames[x]) || x;
    // 语文有自己的「单元」页（学/练/读/测四步）；科学、生物、历史这些按课排的科目
    // 没有那一页，测完直接回科目页，别跳到语文那套单元页上去。
    const backTo = /chinese$/.test(a) ? `#/unit/${a}/${x}` : `#/s/${a}`;
    mount(page('单元小测', h('p', { class: 'note' }, '出题中…'), { back: backTo }));
    const ms = s2.sets.filter(m => m.unit === x && m.kind === 'cn'); const pools = [];
    for (const m of ms) { try { const st = await loadSet(m.id); if (st.passage) continue; const qs = []; st.sections.forEach(sec => sec.questions.forEach(q => qs.push(q))); if (qs.length) pools.push(qs); } catch (e) { /* 单个题集失败不影响整体 */ } }
    const pool = pools.reduce((a, x2) => a + x2.length, 0);
    const sh = (arr) => { arr = arr.slice(); for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    const run = () => {
      const qs = JSON.parse(JSON.stringify(sh(pickSpread(pools.map(sh), 10))));
      qs.forEach(q => { if (q.type !== 'choice' || !q.options) return; const right = q.options['ABCDEFG'.indexOf(q.answer)], o = sh(q.options); q.options = o; q.answer = 'ABCDEFG'[o.indexOf(right)]; });
      mount(runQuiz({ uid: u.id, mk: 'cnknow', mode: 'exam', title: name + ' 单元小测', subtitle: `${qs.length} 题，做完看分数`, sections: [{ title: '', questions: qs }], recTitle: name + ' 单元小测',
        back: backTo, metaFor: () => ({ title: name + ' 单元小测', src: 'rand', sub: a, kind: 'rand' }), again: run }));
    };
    if (!pool) { toast('这个单元还没有小测题'); nav(backTo); return; }
    run(); return;
  }
}

// 跨单元的「综合测」（期中、期末那种范围）：从整科或勾选的若干单元里随机抽 20 题。
// 不用额外出题，题库本身就有题，抽出来就是一张卷。
// 抽法按题集轮转，不纯随机：纯随机会出现某几课一道没有、另几课抽四道的情况，
// 卷子就不像卷子了。轮转能保证每课至少分到一题。
const pickSpread = (poolsIn, n) => {
  const pools = poolsIn.map(p => p.slice());
  const out = [];
  while (out.length < n && pools.some(p => p.length)) {
    for (const p of pools) { if (out.length >= n) break; if (p.length) out.push(p.shift()); }
  }
  return out;
};
export async function mixedTest(id) {
  const u = user(), s = subj(id), p = S.P(u.id);
  const unitName = (x) => (X.lib.unitNames && X.lib.unitNames[x]) || x;
  const sel = new Set(S.getUnits(u.id, 'sub-' + id, []));
  const ms = s.sets.filter(m => m.kind === 'cn' && m.unit && (!sel.size || sel.has(m.unit)));
  const back = `#/s/${id}`;
  const name = sel.size ? `${[...sel].map(unitName).join('、')}（${sel.size} 个单元）` : s.title + '（全部）';
  mount(page('综合测', h('p', { class: 'note' }, '出题中…'), { back }));
  const pools = [];
  for (const m of ms) { try { const st = await loadSet(m.id); if (st.passage) continue; const qs = []; st.sections.forEach(sec => sec.questions.forEach(q => qs.push(q))); if (qs.length) pools.push(qs); } catch (e) { /* 单个题集失败不影响整体 */ } }
  const total = pools.reduce((a, x) => a + x.length, 0);
  if (!total) { toast('这里还没有能抽的题'); nav(back); return; }
  const N = Math.min(20, total);
  const sh = (arr) => { arr = arr.slice(); for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  const run = () => {
    const qs = JSON.parse(JSON.stringify(sh(pickSpread(pools.map(sh), N))));
    qs.forEach(q => { if (q.type !== 'choice' || !q.options) return; const right = q.options['ABCDEFG'.indexOf(q.answer)], o = sh(q.options); q.options = o; q.answer = 'ABCDEFG'[o.indexOf(right)]; });
    mount(runQuiz({ uid: u.id, mk: 'cnknow', mode: 'exam', title: s.title + ' 综合测', subtitle: `${qs.length} 题 · ${name}，做完看分数`, sections: [{ title: '', questions: qs }], recTitle: s.title + ' 综合测',
      back, metaFor: () => ({ title: s.title + ' 综合测', src: 'rand', sub: id, kind: 'rand' }), again: run }));
  };
  run();
}
// ---------------- 今日混合复习 ----------------
// 把孩子已经做过、但一周以上没碰的题集（再加上错题本里的薄弱题集）跨科目混在一起，每天抽 10 题。
// 目的：做对过的内容也隔一阵再见一面，不要一个单元做完就再也不出现。
// 挑题集只看本机记录（不用加载题目），所以首页可以同步判断要不要显示卡片。
const MIX_GAP = 7, MIX_TITLE = '今日混合复习';
function mixCandidates(u) {
  const p = S.P(u.id), seen = S.mixSeen(u.id), lastD = {};
  (p.log || []).forEach(x => { if (x.setId && x.d > (lastD[x.setId] || '')) lastD[x.setId] = x.d; });
  const cut = new Date(); cut.setDate(cut.getDate() - MIX_GAP);
  const cutS = `${cut.getFullYear()}-${String(cut.getMonth() + 1).padStart(2, '0')}-${String(cut.getDate()).padStart(2, '0')}`;
  const weak = new Set(Object.values(p.wrong || {}).map(e => e.meta && e.meta.setId).filter(Boolean));
  const bySub = [];
  (u.subjects || []).forEach(id => {
    const sb = subj(id); if (!sb) return;
    const list = sb.sets.filter(m => m.kind === 'cn' && lastD[m.id]).map(m => {
      const last = [lastD[m.id], seen[m.id]].filter(Boolean).sort().pop(), rec = p.sets[m.id], acc = rec && rec.last && rec.last.total ? rec.last.ok / rec.last.total : 1;
      return { id: m.id, title: m.title, sub: id, last, acc, weak: weak.has(m.id) };
    }).filter(x => x.last <= cutS || (x.weak && x.last < S.today())).sort((a, b) => (b.weak - a.weak) || (a.last < b.last ? -1 : a.last > b.last ? 1 : a.acc - b.acc));
    if (list.length) bySub.push(list);
  });
  // 跨科轮流取，保证混得开
  const out = []; while (out.length < 10 && bySub.some(l => l.length)) for (const l of bySub) { if (out.length >= 10) break; if (l.length) out.push(l.shift()); }
  return out;
}
export function mixCard(u) {
  const p = S.P(u.id);
  if ((p.log || []).some(x => x.d === S.today() && x.title === MIX_TITLE)) return null;
  const c = mixCandidates(u); if (c.length < 4) return null;
  return h('a', { class: 'row', href: '#/dailymix' }, h('div', {}, h('b', {}, '🔀 今日混合复习 10 题'), h('small', {}, `来自 ${c.length} 个已经一周以上没碰的单元，混着做，防遗忘`)), h('span', { class: 'chip' }, '开始'));
}
export async function dailyMix() {
  const u = user(), back = '#/';
  const c = mixCandidates(u);
  if (c.length < 4) { toast('今天没有需要回顾的内容，继续保持！'); nav(back); return; }
  mount(page('今日混合复习', h('p', { class: 'note' }, '出题中…'), { back }));
  const sh = (arr) => { arr = arr.slice(); for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  const pools = [];
  for (const m of c) {
    try {
      const st = await loadSet(m.id); if (st.passage) continue;
      const qs = []; st.sections.forEach(sec => sec.questions.forEach(q => { if (q.type !== 'self' && validQ(q)) qs.push({ ...q, _meta: { setId: m.id, title: m.title, src: 'bank', sub: m.sub, kind: 'cn' } }); }));
      if (qs.length) pools.push(sh(qs));
    } catch (e) { /* 单个题集失败不影响其余 */ }
  }
  if (pools.length < 3) { toast('题目加载失败，请检查网络后重试'); nav(back); return; }
  const per = pools.length >= 10 ? 1 : 2, picked = [];
  pools.forEach(pl => picked.push(...pl.slice(0, per)));
  const run = () => {
    const qs = JSON.parse(JSON.stringify(sh(picked).slice(0, 10)));
    qs.forEach(q => { if (q.type !== 'choice' || !q.options) return; const right = q.options['ABCDEFG'.indexOf(q.answer)], o = sh(q.options); q.options = o; q.answer = 'ABCDEFG'[o.indexOf(right)]; });
    S.markMixSeen(u.id, pools.length ? c.map(m => m.id) : []);
    mount(runQuiz({ uid: u.id, mk: 'cnknow', mode: 'exam', title: MIX_TITLE, subtitle: `${qs.length} 题 · 来自 ${c.length} 个一周以上没碰的单元，做完看分数`, sections: [{ title: '', questions: qs }], recTitle: MIX_TITLE,
      back, metaFor: q => q._meta || { title: MIX_TITLE, src: 'rand', sub: (c[0] || {}).sub, kind: 'rand' } }));
  };
  run();
}
let learnHook = () => {};
export const setLearnHook = (f) => { learnHook = f; };

// ---------------- 科目页 ----------------
export function subject(id, sub) {
  if (/chinese$/.test(id)) return sub === 'essay' ? cnEssays(id) : sub === 'reading' ? cnReadings(id) : cnSubject(id);

  const u = user(), s = subj(id), p = S.P(u.id);
  const unitsPresent = [...new Set(s.sets.filter(m => m.unit).map(m => m.unit))];
  const unitName = (x) => (X.lib.unitNames && X.lib.unitNames[x]) || x;
  const sel = new Set(S.getUnits(u.id, 'sub-' + id, []));
  const rowOf = (m) => {
    let chip;
    if (m.kind === 'speaking') { const n = Object.keys(p.speak).filter(k => k.startsWith(m.id + '-')).length; chip = h('span', { class: 'chip' + (n ? ' ok' : '') }, n ? `${n}/${m.count || 5} 天` : '开始'); }
    else { const rec = p.sets[m.id]; chip = rec ? h('span', { class: 'chip ok' }, `上次 ${rec.last.ok}/${rec.last.total}`) : h('span', { class: 'chip' }, '未做'); }
    return h('a', { class: 'row', href: (m.kind === 'speaking' ? '#/speak/' : '#/set/') + m.id }, h('div', {}, h('b', {}, m.title), h('small', {}, m.subtitle)), chip);
  };
  const listBox = h('div', {});
  const draw = () => {
    const show = (m) => !m.unit || !sel.size || sel.has(m.unit);
    const nodes = [];
    const plain = s.sets.filter(m => !m.unit && show(m));
    if (plain.length) nodes.push(h('div', { class: 'list' }, plain.map(rowOf)));
    unitsPresent.filter(x => !sel.size || sel.has(x)).forEach(x => {
      const ms = s.sets.filter(m => m.unit === x); nodes.push(h('h2', { class: 'sh' }, unitName(x)), h('div', { class: 'list' }, ms.map(rowOf)));
      // 有知识题的单元，给一个单元小测入口：从本单元的题里随机抽，每次不重样。
      if (ms.some(m => m.kind === 'cn')) nodes.push(h('div', { class: 'list' }, h('a', { class: 'row', href: `#/utest/cn/${id}/${x}` }, h('div', {}, h('b', {}, '📝 本单元小测'), h('small', {}, '从本单元的题里随机抽 10 题，做完看分数')), h('span', { class: 'chip' }, '去测'))));
    });
    listBox.replaceChildren(...nodes);
    updTestRow();
  };
  const chips = unitsPresent.length ? h('div', {}, h('div', { class: 'chips' }, h('span', { class: 'lab' }, '选单元（不选就是全部）')),
    h('div', { class: 'chips' }, unitsPresent.map(x => { const b = h('button', { type: 'button', class: 'chipb' + (sel.has(x) ? ' on' : ''), onclick: () => { sel.has(x) ? sel.delete(x) : sel.add(x); b.classList.toggle('on', sel.has(x)); S.setUnits(u.id, 'sub-' + id, [...sel]); draw(); } }, unitName(x)); return b; }))) : null;
  // 综合测（期中/期末那种范围）：勾了哪几个单元就从哪几个单元抽，不勾就是整科抽。
  let testRow = null, updTestRow = () => {};
  if (unitsPresent.length && s.sets.some(m => m.kind === 'cn' && m.unit)) {
    const small = h('small', {}, '');
    updTestRow = () => { small.textContent = sel.size ? `从你勾选的 ${sel.size} 个单元里抽 20 题` : '从全部单元里抽 20 题，像一张期末卷'; };
    updTestRow();
    testRow = h('div', { class: 'list' }, h('a', { class: 'row', href: '#/utest/mix/' + id }, h('div', {}, h('b', {}, '📝 综合测（期中 / 期末）'), small), h('span', { class: 'chip' }, '去测')));
  }
  const cardRow = hasSubjectCards(s.sets.map(m => m.id)) ? h('div', { class: 'list' }, h('a', { class: 'row', href: '#/cards/' + id }, h('div', {}, h('b', {}, '📖 知识卡（每课要点）'), h('small', {}, '一课一页：要点 · 容易错 · 一句话记住')), h('span', { class: 'chip' }, '去看'))) : null;
  mount(page(s.title, [cardRow, chips, testRow, listBox]));
  draw();
}

// ---------------- 知识卡：列表页 / 单课页 ----------------
export function cardsPage(id) {
  const s = subj(id); if (!s) { location.hash = '#/'; return; }
  const p = S.P(user().id);
  const ms = s.sets.filter(m => hasCard(m.id));
  mount(page(s.title + ' · 知识卡', [h('p', { class: 'note' }, '先看要点，再去做题；做错了题，解析里也能直接点开对应这一课的卡。'),
    h('div', { class: 'list' }, ms.map(m => h('a', { class: 'row', href: '#/card/' + m.id }, h('div', {}, h('b', {}, m.title), h('small', {}, m.subtitle)), h('span', { class: 'chip' + (p.sets[m.id] ? ' ok' : '') }, p.sets[m.id] ? '做过' : '看看'))))], { back: '#/s/' + id }));
}
export async function cardPage(setId) {
  const sm = setMeta(setId); if (!sm) { location.hash = '#/'; return; }
  const bodyNode = await cardPageBody(setId);
  mount(page(sm.meta.title, [bodyNode], { back: '#/cards/' + sm.subject.id }));
}

// ---------------- 原文 / 听力 ----------------
function passageNode(set) {
  const box = h('section', { class: 'passage' });
  if (set.dialogue) set.dialogue.forEach(l => box.append(h('p', { class: 'dlg' }, h('b', {}, l.s + ': '), l.t)));
  else (set.passage || []).forEach(t => box.append(h('p', {}, t)));
  if (set.vocab) box.append(vocabNode(set.vocab));
  return box;
}
function transcriptNode(set) {
  const box = h('div', { class: 'script' });
  set.transcript.forEach(l => box.append(set.transcript.length === 1 ? h('p', {}, l.t) : h('p', {}, h('b', {}, l.s + ': '), l.t)));
  return box;
}
function listenNode(set, withScript) {
  const box = h('section', { class: 'listen' }, h('h3', {}, '🎧 听力'));
  {
    const status = h('p', { class: 'hint' }, '先看题，再点播放。每次会读两遍，听的时候不要看原文。');
    let mode = 'idle';
    const spd = h('button', { type: 'button', class: 'btn ghost', onclick: () => { spd.textContent = '🐢 ' + cycleSpeed(); } }, '🐢 ' + speedText());
    const playBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => {
      if (mode === 'playing') { pausePlay(); mode = 'paused'; playBtn.textContent = '▶ 继续'; status.textContent = '已暂停，点「继续」接着听。'; }
      else if (mode === 'paused') { resumePlay(); mode = 'playing'; playBtn.textContent = '⏸ 暂停'; status.textContent = '正在播放…'; }
      else { mode = 'playing'; playBtn.textContent = '⏸ 暂停'; status.textContent = '正在播放…（读两遍），点「暂停」可以停下来。'; playListen(set.id, X.audio, set.transcript, set.speakers, { times: 2, onend: () => { mode = 'done'; playBtn.textContent = '🔁 再听一遍'; status.textContent = '读完啦。想再听就再点一次。'; } }); }
    } }, '▶ 播放（读两遍）');
    box.append(h('div', { class: 'acts' }, playBtn, spd), status);
  }
  if (withScript) box.append(h('details', { class: 'ctx', open: true }, h('summary', {}, '听力原文'), transcriptNode(set)));
  return box;
}

// ---------------- 试卷听力（扫二维码进入，不用登录，不显示原文） ----------------
export async function hear(id) {
  let set; try { set = await loadSet(id); } catch (e) { set = null; }
  if (!set || !set.transcript) { mount(h('div', { class: 'page' }, h('h1', {}, '没有找到这段听力'), h('p', { class: 'hint' }, '请确认二维码是最新的，或者联网后再试。'))); return; }
  const status = h('p', { class: 'hint' }, '先看试卷上的题，再点「播放」。每次读两遍，听的时候不要看原文。');
  let mode = 'idle';
  const spd = h('button', { type: 'button', class: 'btn ghost wide', onclick: () => { spd.textContent = '🐢 ' + cycleSpeed() + '（点一下换）'; } }, '🐢 ' + speedText() + '（点一下换）');
  const playBtn = h('button', { type: 'button', class: 'btn primary wide big', onclick: () => {
    if (mode === 'playing') { pausePlay(); mode = 'paused'; playBtn.textContent = '▶ 继续'; status.textContent = '已暂停，点「继续」接着听。'; }
    else if (mode === 'paused') { resumePlay(); mode = 'playing'; playBtn.textContent = '⏸ 暂停'; status.textContent = '正在播放…'; }
    else { mode = 'playing'; playBtn.textContent = '⏸ 暂停'; status.textContent = '正在播放…（读两遍），点「暂停」可以停下来。'; playListen(set.id, X.audio, set.transcript, set.speakers, { times: 2, onend: () => { mode = 'done'; playBtn.textContent = '🔁 再听一遍'; status.textContent = '读完啦。想再听就再点一次。'; } }); }
  } }, '▶ 播放（读两遍）');
  mount(h('div', { class: 'page hear' }, h('h1', {}, '🎧 听力：' + set.title), h('p', { class: 'hint' }, '只能听，不显示原文。'),
    playBtn, spd, status));
}

// ---------------- 题库套题 ----------------
export async function setView(id) {
  const set = await loadSet(id);
  if (set.kind === 'essay') return startEssay(set);
  startBank(set);
}
// ---------------- 美文听读：先听，再看好词好句，最后做小题 ----------------
function startEssay(set) {
  const u = user(), sm = setMeta(set.id), P = set.paras || [];
  const state = h('p', { class: 'note' }, '准备好了就点「开始听」。听的时候先不看原文，闭上眼睛想象画面。');
  const textBox = h('section', { class: 'passage essaytext', hidden: true }, P.map(t => h('p', {}, t)));
  let mode = 'idle';   // idle 未播 | playing 播放中 | paused 已暂停 | done 播完
  function startPlay(from) {
    mode = 'playing'; playBtn.textContent = '⏸ 暂停'; restartBtn.disabled = false;
    state.textContent = '正在朗读…，点「暂停」可以停下来，回来点「继续」接着听。'; textBtn.disabled = false;
    speakZh(P, X.audio, { gap: 900, ttsRate: 0.82, startAt: from, onend: () => {
      mode = 'done'; playBtn.textContent = '🔁 再听一遍'; restartBtn.disabled = true;
      state.textContent = '听完啦！可以看原文，再学一学好词好句，然后做小题。'; textBtn.disabled = false;
    } });
  }
  const playBtn = h('button', { class: 'btn primary wide', onclick: () => {
    if (mode === 'playing') { pausePlay(); mode = 'paused'; playBtn.textContent = '▶ 继续'; state.textContent = '已暂停。点「继续」从刚才停下的地方接着听。'; }
    else if (mode === 'paused') { resumePlay(); mode = 'playing'; playBtn.textContent = '⏸ 暂停'; state.textContent = '正在朗读…，点「暂停」可以停下来。'; }
    else startPlay(0);   // 未播 / 播完：从头开始
  } }, '▶ 开始听');
  const restartBtn = h('button', { type: 'button', class: 'btn ghost wide', style: 'margin-top:10px', disabled: true, onclick: () => { stopScript(); startPlay(0); } }, '↺ 从头开始');
  const textBtn = h('button', { class: 'btn ghost wide', style: 'margin-top:10px', onclick: () => { textBox.hidden = !textBox.hidden; textBtn.textContent = textBox.hidden ? '📖 看原文' : '收起原文'; } }, '📖 看原文');
  const words = h('section', {}, h('h2', { class: 'sh' }, '好词'), h('div', { class: 'chips' }, (set.words || []).map(w => h('span', { class: 'chip' }, w))),
    h('h2', { class: 'sh' }, '好句'), h('div', { class: 'list' }, (set.sents || []).map(x => h('div', { class: 'row static' }, h('div', {}, h('b', {}, x[0]), x[1] ? h('small', {}, x[1]) : null),
      h('button', { type: 'button', class: 'spk', onclick: () => speakZh([x[0]], X.audio, { ttsRate: 0.8 }) }, '🔊')))));
  const go = h('button', { class: 'btn primary wide', style: 'margin-top:14px', onclick: () => {
    stopScript();
    mount(runQuiz({ uid: u.id, mk: 'cnread', mode: 'exam', title: set.title, subtitle: '美文小题', ctxFn: (done) => h('details', { class: 'ctx', open: !done }, h('summary', {}, '📖 原文'), h('section', { class: 'passage' }, P.map(t => h('p', {}, t)))),
      sections: set.sections, recId: set.id, back: '#/set/' + set.id,
      metaFor: () => ({ setId: set.id, title: set.title, src: 'bank', sub: sm.subject.id, kind: 'essay' }), again: () => startEssay(set) }));
  } }, '做小题（算今天的美文任务）');
  mount(page(set.title, [h('p', { class: 'subtitle' }, set.subtitle || ''), state, playBtn, restartBtn, textBtn, textBox, words, go], { back: '#/s/' + sm.subject.id }));
}
// 确定性伪随机（xmur3 播种 + mulberry32）：打印卷必须每次生成同一份，
// 否则「题目卷」和「含答案卷」是两次渲染，打乱结果不同，答案就会对不上。
function seededRand(seed) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// 新题集（带单元）：每次做选择题时打乱选项顺序，重做时不会一模一样
function shuffled(set) {
  if (!set.unit) return set;
  return shuffleOpts(set, Math.random);
}
// 打乱选择题选项。rand 是 () => [0,1)：
//   刷题传 Math.random —— 每次不同，重做不会一模一样
//   打印传 seededRand(...) —— 固定种子，题目卷 / 答案卷 / 重复打印都是同一份
function shuffleOpts(set, rand) {
  const out = JSON.parse(JSON.stringify(set));
  out.sections.forEach(sec => sec.questions.forEach(q => {
    // 排序题：把显示顺序算好存进 q.show（items 的下标序列）。
    // 刷题用 Math.random（每次不一样），打印用固定种子（题目卷和答案卷必须是同一份）。
    if (q.type === 'order' && Array.isArray(q.items) && q.items.length && !q.keepOrder) {
      const idx = q.items.map((_, i) => i);
      for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      q.show = idx;
      return;
    }
    if (q.type !== 'choice' || !q.options || q.keepOrder) return;
    const right = q.options['ABCDEFG'.indexOf(q.answer)], opts = q.options.slice(), imgs = (q.optImgs || []).slice();
    // 选项图和选项文字必须一起打乱：optImgs 是按选项下标对位的，
    // 只动 options 会让图跑到别的选项下面，选中正确答案却看到错的图。
    const idx = opts.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    q.options = idx.map(i => opts[i]);
    if (imgs.length) q.optImgs = idx.map(i => imgs[i]);
    q.answer = 'ABCDEFG'[q.options.indexOf(right)];
  }));
  return out;
}
function startBank(set0) {
  const set = shuffled(set0), u = user(), sm = setMeta(set.id);
  const ctxBase = (done) => set.kind === 'listening' ? listenNode(set, done) : (set.kind === 'reading' || (set.kind === 'cn' && set.passage)) ? (done ? h('details', { class: 'ctx' }, h('summary', {}, '📖 原文'), passageNode(set)) : passageNode(set)) : set.tip ? h('div', { class: 'tip' }, '💡 ' + set.tip) : null;
  // 有知识卡的课，在题目上方放一个入口（弹窗打开，做到一半的题不会丢）
  const ctxFn = (done) => { const base = ctxBase(done), cb = cardBtn(set.id, done ? 'result' : 'quiz'); return cb ? h('div', {}, h('div', { class: 'chips', style: 'margin:6px 0' }, cb), base) : base; };
  mount(runQuiz({
    uid: u.id, mk: set.mk ? set.mk : set.kind === 'reading' ? 'reading#' + (String(set.id).split('-').pop()) : set.kind === 'listening' ? 'listening' : 'mathbank', title: set.title, subtitle: set.subtitle, ctxFn, sections: set.sections, recId: set.id,
    back: '#/s/' + sm.subject.id, printHref: '#/print/' + set.id,
    metaFor: () => ({ setId: set.id, title: set.title, src: 'bank', sub: sm.subject.id, kind: set.kind }),
    again: () => startBank(set0),
  }));
}

// ---------------- 重点词：音标 + 发音 ----------------
const ipaFor = (en) => {
  const m = X.ipa || {}, t = m[en] || m[en.toLowerCase()]; if (t) return t;
  const parts = en.split(/\s+/).map(w => m[w] || m[w.toLowerCase()]);
  return parts.length && parts.every(Boolean) ? parts.join(' ') : '';
};
function vocabNode(str) {
  const items = String(str).split(/\s*·\s*/).map(part => { const m = part.trim().match(/^(.*?)\s*([（(]?[\u4e00-\u9fff].*)$/); return m ? { en: m[1].trim(), zh: m[2].trim() } : { en: part.trim(), zh: '' }; }).filter(x => x.en);
  const allIpa = items.every(it => ipaFor(it.en));   // 有的词查不到音标：这一组就都不显示，免得一半有一半没有
  return h('div', { class: 'vocab vlist' }, h('b', {}, '重点词（点一下听发音）'),
    h('div', { class: 'vwrap' }, items.map(it => { const ip = allIpa ? ipaFor(it.en) : ''; return h('button', { type: 'button', class: 'vchip', onclick: () => playSay(slug(it.en), it.en, X.audio) },
      h('span', { class: 've' }, it.en), ip ? h('span', { class: 'ipa sm' }, '/' + ip + '/') : null, h('span', { class: 'vz' }, it.zh)); })));
}

// ---------------- 答题引擎 ----------------
const mathish = (q) => !q.plain && (q.type === 'math' || String(q.id).startsWith('r-'));
// 题目配图：SVG 以字符串形式内嵌在 JSON 里（不走外部图片文件，离线缓存和备份导入导出自动跟着走）。
// 内嵌前必须净化：数据来自外部，要挡住 on* 事件、外链引用和非 SVG 标签。
const SVG_TAGS = { svg: 1, g: 1, defs: 1, symbol: 1, use: 1, title: 1, desc: 1, style: 1, path: 1, circle: 1, ellipse: 1, rect: 1, line: 1, polyline: 1, polygon: 1, text: 1, tspan: 1, marker: 1, lineargradient: 1, radialgradient: 1, stop: 1, clippath: 1, mask: 1, pattern: 1 };
function safeSvg(src) {
  const raw = String(src == null ? '' : src);
  if (!raw.trim() || raw.length > 24000) return '';
  let doc;
  try { doc = new DOMParser().parseFromString(raw, 'image/svg+xml'); } catch (e) { return ''; }
  if (!doc || doc.getElementsByTagName('parsererror').length) return '';
  const root = doc.documentElement;
  if (!root || String(root.tagName).toLowerCase() !== 'svg') return '';
  const sweep = (el) => {
    for (const a of [...el.attributes]) {
      const n = a.name.toLowerCase();
      if (n.startsWith('on')) { el.removeAttribute(a.name); continue; }
      if ((n === 'href' || n === 'xlink:href') && !String(a.value).trim().startsWith('#')) el.removeAttribute(a.name);
    }
  };
  (function walk(el) {
    sweep(el);
    for (const c of [...el.children]) {
      if (!SVG_TAGS[String(c.tagName).toLowerCase()]) { c.remove(); continue; }
      walk(c);
    }
  })(root);
  if (!root.getAttribute('viewBox')) return '';
  root.removeAttribute('width'); root.removeAttribute('height');
  root.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  return root.outerHTML;
}
const stemHtml = (q) => (mathish(q) ? mathHtml(q.stem) : esc(q.stem));
const speakRow = (q) => h('div', { class: 'speakrow' },
  q.say ? h('button', { type: 'button', class: 'spk', onclick: () => playSay(q.sayKey, q.say, X.audio) }, '🔊 听发音') : null,
  q.ipaQ ? h('span', { class: 'ipa' }, '/' + q.ipaQ + '/') : null,
  q.bold ? h('span', { class: 'bmark' }, '★ 重点词，要会拼写') : null);

// 错题重做时，阅读 / 听力 / 古诗文题要把原文带上，不然孩子没有原文，根本没法答。
// auto=true：阅读题和古诗文题默认展开；古诗文类（kind 为 cn）要先看那一套题有没有原文，没有就不显示。
function ctxDetails(meta, auto) {
  const body = h('div', { class: 'ctxbody' }); let loaded = false;
  const load = async () => {
    if (loaded) return true; loaded = true;
    try {
      const set = await loadSet(meta.setId);
      if (set.kind === 'listening') body.append(listenNode(set, true));
      else if (set.passage || set.dialogue) body.append(passageNode(set));
      else return false;
      return true;
    } catch (err) { body.textContent = '原文加载失败'; return true; }
  };
  const label = meta.kind === 'listening' ? '🎧 听力和原文' : meta.kind === 'cn' ? '📖 看原文（诗文）' : '📖 看原文';
  const d = h('details', { class: 'ctx', ontoggle: (e) => { if (e.target.open) load(); } }, h('summary', {}, label), body);
  if (auto && meta.kind !== 'listening') {
    if (meta.kind === 'cn') d.hidden = true;
    d.open = true;
    load().then(ok => { if (!ok) d.remove(); else d.hidden = false; });
  }
  return d;
}

function renderQ(q, no, ans, update, restore) {
  const box = h('article', { class: 'q', id: 'q-' + q.id });
  // 「做完看答案」返回上一题时把旧答案回填显示；restore 为 false 时保持原样（答完看答案不动）
  const saved = ans[q.id];
  const has = restore && saved !== undefined && saved !== null && saved !== '' && (!Array.isArray(saved) || saved.length > 0);
  const setA = (v) => { ans[q.id] = v; update(); };
  const head = (html) => h('div', { class: 'stem' }, h('span', { class: 'no' }, no),
    h('div', { class: 'qt', html: html + (q.img ? '<div class="qimg">' + safeSvg(q.img) + '</div>' : '') }));
  if (q.type === 'choice') {
    box.append(head(stemHtml(q)));
    if (q.say || q.bold) box.append(speakRow(q));
    const btns = q.options.map((t, k) => h('button', { type: 'button', class: 'opt' + ((q.optImgs && q.optImgs[k]) ? ' hasimg' : ''), onclick: () => { btns.forEach((x, j) => x.classList.toggle('on', j === k)); setA('ABCD'[k]); } },
      h('b', {}, 'ABCD'[k]),
      (q.optImgs && q.optImgs[k])
        ? h('span', { class: 'ob' }, t ? h('em', {}, t) : null, h('span', { class: 'oi', html: safeSvg(q.optImgs[k]) }))
        : h('span', {}, t)));
    box.append(h('div', { class: 'opts' }, btns));
    if (has) { const k = 'ABCD'.indexOf(String(saved)); if (k >= 0 && btns[k]) btns[k].classList.add('on'); }
  } else if (q.type === 'tf') {
    box.append(head(esc(q.stem)));
    const mk = (v, label) => h('button', { type: 'button', class: 'opt tfb', onclick: (e) => { bs.forEach(x => x.classList.remove('on')); e.currentTarget.classList.add('on'); setA(v); } }, label);
    const bs = [mk('T', '对  T'), mk('F', '错  F')];
    box.append(h('div', { class: 'opts two' }, bs));
    if (has) { const k = saved === 'T' ? 0 : saved === 'F' ? 1 : -1; if (k >= 0) bs[k].classList.add('on'); }
  } else if (q.type === 'fill') {
    if (q.img) box.append(h('div', { class: 'qimg wide', html: safeSvg(q.img) }));
    if (q.hint) box.append(h('span', { class: 'pill' }, q.hint));
    if (q.say || q.bold) box.append(speakRow(q));
    const parts = q.stem.split(/_{2,}/), inputs = [];
    const line = h('div', { class: 'qt fillq' });
    const read = () => setA(inputs.map(e => e.value));
    parts.forEach((txt, i) => {
      line.append(txt);
      if (i < parts.length - 1) {
        let el;
        if (q.bank && q.bankMode === 'select') el = h('select', { class: 'blank sel', onchange: read }, h('option', { value: '' }, '选词'), q.bank.map(w => h('option', { value: w }, w)));
        else if (q.tiles && /^[A-Za-z ]+$/.test(q.tiles)) {
          // 字母格子：一个字母一格，用自己的字母键盘输入（不会弹出手机输入法，也不会被自动纠错）
          const inp = h('input', { class: 'mi abcin', readonly: true, inputmode: 'none', 'aria-label': '答案' });
          inp.dataset.kb = 'abc'; inp.dataset.len = String(q.tiles.length); inp.dataset.pat = q.tiles;
          const tiles = h('div', { class: 'tiles', role: 'button', tabindex: 0 });
          const draw = () => {
            const v = inp.value, foc = inp.classList.contains('focus'); let li = 0;
            tiles.replaceChildren(...[...q.tiles].map((c, k) => c === ' ' ? h('span', { class: 'tgap' }) : h('span', { class: 'tile' + (v[k] && v[k] !== ' ' ? ' f' : '') + (foc && k === v.length ? ' cur' : '') + (q.tiles[0] === c && k === 0 && !v ? ' first' : '') }, v[k] || '')));
          };
          const open = () => { if (!inp.disabled) keypad.open(inp, 'abc'); };
          tiles.addEventListener('click', open); tiles.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
          inp.addEventListener('input', () => { draw(); read(); }); inp.addEventListener('kbfocus', draw);
          if (has && Array.isArray(saved)) inp.value = String(saved[i] ?? '');
          draw(); inputs.push(inp); line.append(tiles, inp); return;
        }
        else { const len = Math.max(...q.answers[i].map(s => [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0))); el = h('input', { class: 'blank', type: 'text', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', style: `width:${Math.max(6, len + 3)}ch`, oninput: read }); }
        if (has && Array.isArray(saved)) el.value = String(saved[i] ?? '');
        inputs.push(el); line.append(el);
      }
    });
    box.append(h('div', { class: 'stem' }, h('span', { class: 'no' }, no), line));
  } else if (q.type === 'short') {
    box.append(head(esc(q.stem)));
    const inp = h('input', { class: 'blank wide', type: 'text', placeholder: '写下你的答案（英文）', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', oninput: (e) => setA(e.target.value) });
    if (has) inp.value = String(saved);
    box.append(inp);
  } else if (q.type === 'math') {
    box.append(head(mathHtml(q.stem) + (q.stem.length < 60 && !/[=＝？?]/.test(q.stem) ? ' = ？' : '')));
    if (q.kindName) box.append(h('span', { class: 'pill' }, q.kindName));
    const inp = h('input', { class: 'mi', readonly: true, inputmode: 'none', placeholder: '点这里输入答案', oninput: () => setA(inp.value) });
    inp.dataset.full = q.digits ? '0' : '1'; if (q.digits && /^[0-9]{1,9}$/.test(String(q.answer))) inp.dataset.len = String(String(q.answer).length);
    inp.addEventListener('click', () => keypad.open(inp, !q.digits));
    if (has) inp.value = String(saved);
    box.append(inp);
  } else if (q.type === 'order') {
    box.append(head(esc(q.stem)));
    box.append(h('span', { class: 'pill' }, `点卡片，排出正确的顺序（共 ${q.items.length} 项）`));
    // 显示顺序：优先用打乱时算好的 q.show（打印那条链路是固定种子）；没有就现打乱一次
    // items 本身永远是正确顺序，判分只认下标序列，跟显示顺序无关
    const pool = (Array.isArray(q.show) && q.show.length === q.items.length) ? q.show.slice() : q.items.map((_, i) => i);
    if (!Array.isArray(q.show)) for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    // slot = 刚撤回留下的空位。不记这个的话，撤回第 2 项再点它会被追加到末尾，
    // 想调一下中间的顺序就只能整题清空重排，孩子会觉得点得莫名其妙。
    let picked = (has && Array.isArray(saved)) ? saved.slice() : [], slot = -1;
    const pickedBox = h('div', { class: 'ordpick' }), poolBox = h('div', { class: 'ordpool' });
    const draw = () => {
      const rest = pool.filter(ix => !picked.includes(ix));
      pickedBox.replaceChildren(...picked.map((ix, k) => h('button', { type: 'button', class: 'ordit on', onclick: () => { slot = k; picked.splice(k, 1); setA(picked.slice()); draw(); } },
        h('b', {}, '①②③④⑤⑥⑦⑧⑨'[k] || String(k + 1)), h('span', {}, q.items[ix]))));
      if (!picked.length) pickedBox.append(h('span', { class: 'ordph' }, '点下面的卡片，一个一个排进来'));
      poolBox.replaceChildren(...rest.map(ix => h('button', { type: 'button', class: 'ordit', onclick: () => {
        const at = (slot >= 0 && slot <= picked.length) ? slot : picked.length;
        slot = -1; picked.splice(at, 0, ix); setA(picked.slice()); draw();
      } }, h('span', {}, q.items[ix]))));
      resetBtn.style.display = picked.length ? '' : 'none';
    };
    const resetBtn = h('button', { type: 'button', class: 'btn ghost small', onclick: () => { picked = []; slot = -1; setA([]); draw(); } }, '重排');
    draw();
    box.append(pickedBox, poolBox, resetBtn);
  } else if (q.type === 'self') {
    box.append(head(esc(q.stem)));
    box.append(h('span', { class: 'pill' }, '先自己说一遍，再点开对答案'));
    const body = h('div', {});
    if (Array.isArray(q.points) && q.points.length) body.append(h('ul', { class: 'pts' }, q.points.map(p => h('li', {}, p))));
    if (q.ref) body.append(h('p', {}, q.ref));
    box.append(h('details', { class: 'ansdet' }, h('summary', {}, '参考答案'), body));
    const mk = (v, label) => h('button', { type: 'button', class: 'opt selfb', onclick: (e) => { bs.forEach(x => x.classList.remove('on')); e.currentTarget.classList.add('on'); setA(v); } }, label);
    const bs = [mk('ok', '✅ 我说对了'), mk('no', '🤔 还要加油')];
    box.append(h('div', { class: 'opts two' }, bs));
    if (has) { const k = saved === 'ok' ? 0 : saved === 'no' ? 1 : -1; if (k >= 0) bs[k].classList.add('on'); }
    box.append(h('p', { class: 'note' }, '这题自己评，不算星星、也不进错题本'));
  }
  if (q._meta && (q._meta.kind === 'reading' || q._meta.kind === 'listening' || q._meta.kind === 'cn') && q._meta.setId) box.append(ctxDetails(q._meta, true));
  // 低年级（config 里 readAloud:true）：孩子识字少，每题加「听题」，手机把题目和选项读出来
  const me = user();
  if (me && me.readAloud && ['choice', 'tf', 'fill', 'math'].includes(q.type)) {
    const lines = qSayLines(q);
    // 听音选字题（q.sayzh，一年级 220 道）只留一个「听一听」：
    // 另一个「听题」读的是「点听一听，选出你听到的字」加四个选项，孩子点了听不到要选的字，会以为坏了。
    // 题干「听一听，说的是哪个字？」本身已经写清楚了，不用再读一遍。
    // 听题要读题干加选项，要十几秒：播放中可暂停，回来点「继续」从停下的地方接着读
    let qMode = 'idle';   // idle 未播 | playing 播放中 | paused 已暂停
    const b = q.sayzh ? null : h('button', { type: 'button', class: 'spk listenq', onclick: () => {
      if (qMode === 'playing') { pausePlay(); qMode = 'paused'; b.textContent = '▶ 继续'; return; }
      if (qMode === 'paused') { resumePlay(); qMode = 'playing'; b.textContent = '⏸ 暂停'; return; }
      qMode = 'playing'; b.textContent = '⏸ 暂停';
      speakQLines(lines, X.audio, { ttsRate: 0.8, gap: 500, onend: () => { qMode = 'idle'; b.textContent = '🔊 听题'; } });
    } }, '🔊 听题');
    const b2 = q.sayzh ? h('button', { type: 'button', class: 'spk listenq', onclick: () => { stopScript(); speakZh([q.sayzh], X.audio, { ttsRate: 0.7, gap: 400 }); } }, '🔊 听一听') : null;
    if (b || b2) { const first = box.querySelector('.stem'); const rowEl = h('div', { class: 'speakrow' }, b2, b); if (first) first.after(rowEl); else box.prepend(rowEl); }
  }
  return box;
}

// 静默检查：有问题的题直接跳过，不让整套练习崩掉
export function validQ(q) {
  try {
    if (!q || !q.id || !String(q.stem || '').trim()) return false;
    if (q.type === 'choice') return Array.isArray(q.options) && q.options.length >= 2 && new Set(q.options).size === q.options.length && /^[A-Z]$/.test(q.answer) && q.answer.charCodeAt(0) - 65 < q.options.length;
    if (q.type === 'tf') return q.answer === 'T' || q.answer === 'F';
    if (q.type === 'fill') return Array.isArray(q.answers) && q.answers.length > 0 && q.answers.every(a => Array.isArray(a) && a.length);
    if (q.type === 'short') return Array.isArray(q.accept) && q.accept.length > 0;
    if (q.type === 'math') return String(q.answer || '').trim() !== '';
    // 排序题至少 4 项，少于 4 项一次交换就蒙对了，没意义
    if (q.type === 'order') return Array.isArray(q.items) && q.items.length >= 4 && new Set(q.items).size === q.items.length && q.items.every(t => String(t || '').trim());
    if (q.type === 'self') return !!(String(q.ref || '').trim() || (Array.isArray(q.points) && q.points.length));
    return false;
  } catch (e) { return false; }
}
// 做题方式：整套交卷（exam）/ 边做边看（live）。默认值按内容类型和孩子在 config 里设置，孩子可以自己换
const modeOf = (uid, mk) => {
  if (!mk) return 'exam';
  const base = mk.split('#')[0], pref = (S.P(uid).modes || {})[base];
  if (pref) return pref;
  const u = (X.cfg.users || []).find(x => x.id === uid), m = (u && u.modes) || {};
  return m[mk] || m[base] || 'exam';
};
function runQuiz(o) {
  o.t0 = o.t0 || Date.now();
  o = { ...o, sections: o.sections.map(sec => ({ ...sec, questions: sec.questions.filter(validQ) })).filter(sec => sec.questions.length) };
  const live = (o.mode || modeOf(o.uid, o.mk)) === 'live';
  const ans = {}, qs = [], done = {}, guess = {};
  o.sections.forEach(sec => sec.questions.forEach(q0 => { const q = { ...q0 }; if (sec.bank) { q.bank = sec.bank; q.bankMode = sec.bankMode; } qs.push(q); }));
  const N = qs.length;
  if (!N) { mount(page(o.title, h('p', { class: 'note' }, '这套题暂时打不开，换一套试试～'), { back: o.back })); return; }
  // 「做完看答案」的草稿：刷新、切页、被休息弹窗打断后能接着做，不用从第 1 题重来。
  // 只存固定题集（recId）：随机练习每次题目都不同，存了反而会答到别的题上。
  // 「答完看答案」当场判分锁定，不存草稿，免得和 done 里的判分记录打架。
  const draftKey = (!live && o.recId) ? 'kp_draft_' + o.uid + '_' + o.recId : null;
  const qids = qs.map(q => q.id).join('|');
  const readDraft = () => {
    if (!draftKey) return null;
    try {
      const d = JSON.parse(sessionStorage.getItem(draftKey) || 'null');
      // 题目顺序变了、或者草稿超过一天，就当没有：不能把答案贴到别的题上
      if (!d || d.ids !== qids || !d.ans || typeof d.ans !== 'object' || !(Date.now() - (d.t || 0) < 24 * 3600 * 1000)) { sessionStorage.removeItem(draftKey); return null; }
      return d;
    } catch (e) { return null; }
  };
  const saveDraft = () => {
    if (!draftKey) return;
    try {
      // 只是打开看了一眼（一题没答、也没翻页）别留草稿，否则下次进来会误报「上次做到第 1 题」
      if (!Object.keys(ans).length && cur === 0) { sessionStorage.removeItem(draftKey); return; }
      sessionStorage.setItem(draftKey, JSON.stringify({ ids: qids, cur, ans, g: guess, t: Date.now() }));
    } catch (e) { /* 存储不可用就当没草稿 */ }
  };
  const clearDraft = () => { if (draftKey) { try { sessionStorage.removeItem(draftKey); } catch (e) { /* ignore */ } } };
  const draft = readDraft();
  if (draft) { Object.assign(ans, draft.ans); if (draft.g && typeof draft.g === 'object') Object.assign(guess, draft.g); }
  let cur = draft ? Math.min(N - 1, Math.max(0, Number(draft.cur) || 0)) : 0, curNode = null;
  const prog = h('div', { class: 'qprog' });
  const stage = h('div', { class: 'stage' });
  const nav = h('div', { class: 'qnav' });
  // 有草稿时先跟孩子说清楚：是接着做，不是重新开始；想重做也有按钮
  const resumeBar = draft ? h('p', { class: 'note', style: 'margin:8px 0;font-size:15px' },
    `📌 上次做到第 ${cur + 1} 题，已经帮你接着做啦。`,
    h('button', { type: 'button', class: 'btn ghost small', style: 'margin-left:8px', onclick: () => { clearDraft(); mount(runQuiz({ ...o, t0: Date.now() })); } }, '从头再做')) : null;
  // 判分并记录（每题只记一次：发星星、进错题本）
  function settle(q) {
    if (done[q.id]) return done[q.id];
    const g = gradeQuestion(q, ans[q.id]), meta = o.metaFor(q), { _meta, ...clean } = q;
    const r = { q, a: ans[q.id], g };
    if (String(q.id).startsWith('r-') && q.typeId) S.typeStat(o.uid, q.typeId, g.ok);
    if (q.type === 'self') {
      // 简答自评只记孩子自己那句话，不进星星账也不进错题本。
      // 星星和错题本是「客观做对/做错」的账，自评掺进去会把它搅浑；
      // 更要紧的是错题本会把这题反复推给孩子重做，可它本来就没有标准答案可练。
      r.self = true;
    } else if (g.ok && guess[q.id] && (q.type === 'choice' || q.type === 'tf')) {
      // 蒙对的：星星照给（说实话不吃亏），但题放进错题本，隔两天再考，不让它毕业
      r.guessed = true; r.star = S.award(o.uid, q, meta.src, meta.sub, cap()); S.addGuess(o.uid, clean, meta);
    } else if (g.ok) { r.gone = S.rightWrong(o.uid, q.id); r.star = S.award(o.uid, q, meta.src, meta.sub, cap()); } else S.addWrong(o.uid, clean, meta);
    done[q.id] = r; return r;
  }
  const modeBar = o.mk ? h('div', { class: 'chips modebar' }, h('span', { class: 'lab' }, '做题方式'),
    ...[['exam', '整套做完再看'], ['live', '每题答完就看']].map(([v, n]) => h('button', { type: 'button', class: 'chipb' + ((live ? 'live' : 'exam') === v ? ' on' : ''), onclick: () => {
      if (v === (live ? 'live' : 'exam')) return;
      if (Object.keys(ans).length) { toast('已经开始做了，下一套再换方式'); return; }
      const P = S.P(o.uid); P.modes = P.modes || {}; P.modes[o.mk.split('#')[0]] = v; S.save(o.uid); mount(runQuiz({ ...o, mode: v }));
    } }, n)), h('small', { class: 'mnote' }, live ? '每答完一题马上判分；答错的题当场亮出正确答案和解析' : '先把整套做完再交卷，一起看对错和答案')) : null;
  // 「做完看答案」中途想出去：先把做过的题判分记账（星星 / 错题本 / 毕业），
  // 不用非得把整套做完，也不会把没做的题算错。剩下的题在结果页点「接着做」。
  const saveBar = !live ? h('div', { class: 'chips', style: 'margin:2px 0 8px' },
    h('button', { type: 'button', class: 'btn ghost small', style: 'display:none', onclick: () => finish() }, '📌 先记下做过的题，先出去')) : null;
  // 逐题模式：一次只显示一题；不会的题可以空着先看下一题，之后还能返回再答。
  function goNext() {
    const q = qs[cur];
    // 「答完看答案」当场判分记账并锁定；「做完看答案」只存草稿，交卷时由 finish() 统一判分。
    // 空着跳过的题不判分、不进错题本；返回后仍可作答。
    if (live && !done[q.id] && isAnswered(q, ans[q.id])) {
      const r = settle(q);
      curNode.classList.add('locked', r.g.ok ? 'lok' : 'lbad');
      curNode.querySelectorAll('.opt, .ordit, .selfb, input, select').forEach(x => { x.disabled = true; });
      keypad.close();
      if (!r.self) toast(r.g.ok ? '✓ 答对啦' : '✗ 答错了，已进错题本', 1600);
      // 答错先停在这题：正确答案、你的答案和解析当场亮出来，看明白再点「下一题」。
      // 答对就不耽误节奏，直接进下一题。「答完看答案」不能只是一闪而过的提示。
      if (!r.g.ok) { curNode.append(reviewItem(r, cur + 1)); drawNav(); return; }
    }
    if (cur >= N - 1) { finish(); return; }
    cur++; draw();
  }
  function drawNav() {
    nav.replaceChildren();
    if (cur > 0) nav.append(h('button', { type: 'button', class: 'btn ghost', onclick: () => { cur--; draw(); } }, '← 上一题'));
    const last = cur >= N - 1, done0 = !!done[qs[cur].id];
    const answered = isAnswered(qs[cur], ans[qs[cur].id]);
    const label = done0 ? (last ? '看结果' : '下一题 →') : !answered ? (last ? '交卷看结果' : '下一题 →') : (last ? '交卷看结果' : '确定并下一题');
    nav.append(h('button', { type: 'button', class: 'btn primary' + ((answered || done0) ? '' : ' idle'), onclick: goNext }, label));
  }
  function update() {
    prog.textContent = `第 ${cur + 1} / ${N} 题`;
    const q = qs[cur], btn = nav.querySelector('.btn.primary');
    if (btn) {
      const answered = isAnswered(q, ans[q.id]), last = cur >= N - 1;
      btn.classList.toggle('idle', !answered && !done[q.id]);
      btn.textContent = done[q.id] ? (last ? '看结果' : '下一题 →') : !answered ? (last ? '交卷看结果' : '下一题 →') : (last ? '交卷看结果' : '确定并下一题');
    }
    if (saveBar) { const b = saveBar.querySelector('.btn'); if (b) b.style.display = Object.keys(ans).length ? '' : 'none'; }
    saveDraft();
  }
  function draw() {
    const q = qs[cur];
    stage.replaceChildren();
    curNode = renderQ(q, cur + 1, ans, update, !live);
    // 选择题 / 判断题：让孩子自己说一句「这题是不是蒙的」，蒙对的题也要再见一面
    if ((q.type === 'choice' || q.type === 'tf') && !(done[q.id] && done[q.id].self)) {
      const cb = h('input', { type: 'checkbox', checked: !!guess[q.id], disabled: !!done[q.id], onchange: () => { if (cb.checked) guess[q.id] = 1; else delete guess[q.id]; saveDraft(); } });
      curNode.append(h('label', { class: 'guessb' }, cb, h('span', {}, '🎲 这题我是蒙的（不扣星，蒙对的题过两天会再考你一次）')));
    }
    stage.append(curNode);
    if (done[q.id]) {
      curNode.classList.add('locked', done[q.id].g.ok ? 'lok' : 'lbad');
      curNode.querySelectorAll('.opt, .ordit, .selfb, input, select').forEach(x => { x.disabled = true; });
      // 返回上一题时，做错的题同样把正确答案和解析亮出来（和当场判分的显示一致）
      if (!done[q.id].g.ok) curNode.append(reviewItem(done[q.id], cur + 1));
    }
    drawNav();
    update();
  }
  function finish() {
    // 没做的题不算错、也不塞进错题本：只对做过的题判分，剩下的下次接着做。
    // 以前是「没做的算错」，会把一堆孩子根本没看到的题塞进错题本，越攒越多。
    const restQs = qs.filter(q => !done[q.id] && !isAnswered(q, ans[q.id]));
    const gradedQs = qs.filter(q => done[q.id] || isAnswered(q, ans[q.id]));
    if (!gradedQs.length) { toast('先答几题再交卷～'); return; }
    const results = gradedQs.map(q => { const r = settle(q); r.no = qs.indexOf(q) + 1; return r; });
    let newStars = 0, capped = 0, pts = 0, ptsAll = 0, okN = 0, selfN = 0, selfOk = 0, wrongN = 0;
    const guessN = results.filter(r => r.guessed).length;
    results.forEach(r => {
      // 自评题走单独一路账：不进对错统计、不进星星、不进错题本，只告诉孩子自己评得怎么样
      if (r.self) { selfN++; if (r.g.ok) selfOk++; return; }
      ptsAll += r.q.pts || 1;
      if (r.g.ok) { okN++; pts += r.q.pts || 1; if (r.star === 'new') newStars++; if (r.star === 'capped') capped++; } else wrongN++;
    });
    const total = results.length - selfN;
    const m0 = qs.length ? o.metaFor(qs[0]) : {};
    S.recordAttempt(o.uid, o.recId || null, { title: o.recTitle || o.title, ok: okN, total, pts, ptsAll, stars: newStars, src: m0.src, sub: m0.sub, kind: m0.kind, secs: Math.min(1500, Math.round((Date.now() - o.t0) / 1000)), rest: restQs.length });
    clearDraft();   // 已经交卷，别让下次进来还停在上次的答案；剩下的题由「接着做」重新组一套
    // 做完当场查一遍成就，有新解锁立刻报喜
    B.checkAndGrant(o.uid).forEach(x => toast(`🏅 解锁成就：${x.icon} ${x.name}`, 4000));
    keypad.close();
    mount(resultsNode(o, results, { newStars, capped, okN, pts, ptsAll, total, selfN, selfOk, wrongN, guessN, restQs, mode: live ? 'live' : 'exam' }));
  }
  draw();
  return page(o.title, [
    o.subtitle ? h('p', { class: 'subtitle' }, o.subtitle) : null, resumeBar, modeBar, saveBar,
    o.ctxFn ? o.ctxFn(false) : null,
    h('div', { class: 'qtop' }, prog),
    stage, nav], { back: o.back, right: o.printHref ? h('a', { class: 'back r', href: o.printHref }, '🖨 打印') : null });
}

function resultsNode(o, results, sum) {
  const total = sum.total != null ? sum.total : results.length, ratio = total ? sum.okN / total : 0;
  const had = sum.okN - sum.newStars - sum.capped;
  const head = h('section', { class: 'result' },
    h('div', { class: 'big' }, h('b', {}, sum.okN), h('small', {}, ` / ${total} 题答对`)),
    sum.ptsAll !== total ? h('p', { class: 'pts' }, `（有的题分值高，按分值算是 ${sum.pts} / ${sum.ptsAll} 分）`) : null,
    h('p', { class: 'praise' }, (sum.restQs && sum.restQs.length) ? `先做了 ${total} 题。` : praiseText(ratio)),
    h('div', { class: 'earn' + (sum.newStars ? ' on' : '') }, sum.newStars ? `⭐ × ${sum.newStars}` : '这次没有新星星'),
    sum.guessN ? h('p', { class: 'note' }, `🎲 你标了 ${sum.guessN} 题是蒙的，已经放进错题本，过两天再考一次；不蒙地答对就算真会了。`) : null,
    had > 0 ? h('p', { class: 'note' }, `有 ${had} 题以前已经得过星星，一题只得一颗哦。`) : null,
    sum.capped ? h('p', { class: 'note' }, `今天的星星已经拿满 ${cap()} 颗，明天再来～（做对的题明天再做还能得星）`) : null,
    sum.selfN ? h('p', { class: 'note' }, `另有 ${sum.selfN} 道自评题（自己评的：${sum.selfOk} 题说对了）——不算星星也不进错题本。`) : null,
    sum.wrongN ? h('p', { class: 'note' }, `做错的 ${sum.wrongN} 题已放进错题本：答对 2 次（要隔一天）就毕业；已经会了也可以在下面每题点「✓ 我会了，移出去」。` ) : null,
    sum.restQs && sum.restQs.length ? h('p', { class: 'note' }, `还有 ${sum.restQs.length} 题没做，这次不算错、也没放进错题本，点「接着做剩下的」可以继续。`) : null);
  const nextT = user() ? nextTask(user()) : null;
  const rest = sum.restQs || [];
  const acts = h('div', { class: 'acts' },
    rest.length ? h('button', { type: 'button', class: 'btn primary', onclick: () => mount(runQuiz({ ...o, t0: Date.now(), title: o.title + '（剩下的题）', subtitle: `还有 ${rest.length} 题`, sections: [{ title: '', questions: rest }], mode: sum.mode || 'exam' })) }, `接着做剩下的 ${rest.length} 题 →`) : null,
    nextT ? h('a', { class: 'btn' + (rest.length ? ' ghost' : ' primary'), href: nextT.href }, `下一项：${nextT.label} →`) : null,
    o.again ? h('button', { class: (nextT || rest.length) ? 'btn ghost' : 'btn primary', onclick: o.again }, '再做一遍') : null,
    h('a', { class: 'btn ghost', href: o.back || '#/' }, '返回'));
  let only = false;
  const list = h('div', { class: 'rvlist' }, results.map((r, i) => reviewItem(r, r.no || i + 1)));
  const toggle = h('button', { class: 'btn ghost small', onclick: () => { only = !only; list.classList.toggle('onlybad', only); toggle.textContent = only ? '看全部' : '只看错题'; } }, '只看错题');
  return page('结果', [head, acts, o.ctxFn ? o.ctxFn(true) : null, h('div', { class: 'rvhead' }, h('h2', {}, '答案与解析'), sum.wrongN ? toggle : null), list], { back: o.back });
}

// 把一道题抄成一段能发微信的文字：孩子不会时点一下，直接发给家长或老师
export const askText = (u, q) => {
  const stem = q.type === 'fill' ? q.stem.replace(/_{2,}/g, '____') : (q.stem || '').replace(/\s+$/, '');
  let s = `【${u.display}有道题不会，想请教一下】\n${stem}`;
  if (q.type === 'choice' && q.options) s += '\n选项：' + q.options.map((t, i) => 'ABCD'[i] + '. ' + t).join('　');
  try { s += '\n（书里给的答案是：' + answerText(q) + '，但还是没弄懂为什么）'; } catch (e) { /* 有的题型没答案文本 */ }
  return s;
};
// 复制好题目再打开微信；复制不成功就让孩子长按手动复制
export const reportText = (q) => {
  const stem = q.type === 'fill' ? (q.stem || '').replace(/_{2,}/g, '____') : (q.stem || '').replace(/\s+$/, '');
  let t = `【题目纠错】题号：${q.id}\n${stem}`;
  if (q.type === 'choice' && q.options) t += '\n选项：' + q.options.map((x, i) => 'ABCD'[i] + '. ' + x).join('　');
  try { t += '\n现在的答案：' + answerText(q); } catch (e) { /* 没有答案文本的题型 */ }
  if (q.why) t += '\n现在的解析：' + String(q.why).replace(/\n/g, ' ');
  return t + '\n我觉得有问题的地方：';
};
// 阅读题 / 古诗文题的原文：问家长时一起复制，不然家长看不懂孩子在问什么
const ctxText = (set) => {
  if (!set || set.kind === 'listening') return '';
  const P = set.passage || (set.dialogue || []).map(l => l.s + ': ' + l.t);
  return P && P.length ? '\n【原文】\n' + P.join('\n') : '';
};
async function askCtx(q) {
  try {
    const sid = setOfQ(q.id), sm = setMeta(sid);
    if (!sm || (sm.meta.kind !== 'reading' && sm.meta.kind !== 'cn')) return '';
    return ctxText(X.sets[sid] || await loadSet(sid));
  } catch (e) { return ''; }
}
export async function askForHelp(u, q, custom) {
  const text = custom || (askText(u, q) + await askCtx(q));
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { /* 下面兜底 */ }
  if (!ok) {
    try {
      const ta = h('textarea', { class: 'sum', readonly: true, rows: 5 }, text);
      ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.append(ta); ta.removeAttribute('readonly'); ta.select(); ok = document.execCommand('copy'); ta.remove();
    } catch (e) { ok = false; }
  }
  toast(ok ? (custom ? '题号和题目已复制，正在打开微信，粘贴发到群里，并写上哪里不对' : '题目已复制，正在打开微信，粘贴发给家长或老师') : '请长按题目手动复制，再去微信粘贴', 4000);
  if (ok) setTimeout(() => { location.href = 'weixin://'; }, 900);
}

function reasonRow(u, q) {
  const row = h('div', { class: 'chips askrow reasons' }, h('small', {}, '错在哪？'));
  const paint = () => row.querySelectorAll('.chipb').forEach(b => b.classList.toggle('on', b.dataset.r === S.getReason(u.id, q.id)));
  S.REASONS.forEach(r => row.append(h('button', { type: 'button', class: 'chipb', 'data-r': r, onclick: () => {
    const same = S.getReason(u.id, q.id) === r;
    S.setReason(u.id, q.id, same ? '' : r); if (!same) ev('错因', r);
    paint();
  } }, r)));
  paint(); return row;
}
// 本周错因小结：多是粗心就提醒检查，多是不会就提醒先看知识卡
export function reasonCard(u) {
  const st = S.reasonStats(u.id, 7); if (!st.n) return null;
  const top = Object.entries(st.by).sort((a, b) => b[1] - a[1])[0];
  const tip = { '粗心': '粗心占多：做完用 10 秒从头检查一遍，特别是符号和单位。', '没看清题': '没看清题占多：读题时用笔圈出关键词和“不”“没有”“错误的是”。', '不会': '不会占多：先看这一课的知识卡，再回头做错题。', '记混了': '记混占多：把容易混的两个概念放在一起对比着记。' }[top[0]];
  return h('section', { class: 'reasoncard' }, h('b', {}, '📈 最近 7 天，你标了 ' + st.n + ' 道错因'),
    h('p', {}, S.REASONS.filter(r => st.by[r]).map(r => `${r} ${st.by[r]}`).join(' · ')), h('p', { class: 'note' }, tip));
}
function reviewItem(r, no) {
  // self = 简答自评题。它没有客观对错，打绿勾会让孩子以为「自评说对了」等于「做对了」，
  // 所以单独一个中性标记，「正确答案」也改成「参考答案」。
  const q = r.q, ok = r.g.ok, u = user(), self = !!r.self;
  const short = q.type === 'fill' ? q.stem.replace(/_{2,}/g, '____') : q.stem;
  const body = h('div', { class: 'rvb' },
    // 解析放最前面：做错了第一眼就看到“为什么”
    q.why ? h('p', { class: 'why why-first' }, h('b', {}, '💡 为什么：'), ...String(q.why).split('\n').flatMap((t, i) => [i ? h('br') : null, t])) : null,
    ok ? null : h('p', { class: 'mine' }, h('b', {}, '你的答案：'), h('span', { html: q.type === 'math' ? mathHtml(userText(q, r.a)) : esc(userText(q, r.a)) })),
    h('p', { class: 'right' }, h('b', {}, self ? '参考答案：' : '正确答案：'), h('span', { html: q.type === 'math' ? mathHtml(answerText(q)) : esc(answerText(q)) })),
    q.rv ? h('p', { class: 'rvsay' }, h('button', { type: 'button', class: 'spk', onclick: () => playSay(q.rv.key, q.rv.say, X.audio) }, '🔊'), q.rv.ipa ? h('span', { class: 'ipa' }, '/' + q.rv.ipa + '/') : null, q.bold ? h('span', { class: 'bmark' }, '★ 重点词，要会拼写') : null) : null,
    r.g.note ? h('p', { class: 'note' }, r.g.note) : null,
    r.star === 'new' ? h('p', { class: 'got' }, '⭐ +1') : null,
    // 看完解析还不明白：标一下，家长在专区里能看到；或者直接把题发给家长/老师
    u ? h('div', { class: 'chips askrow' }, h('button', { type: 'button', class: 'btn small ghost', onclick: () => { ev('题目报错', q.id); askForHelp(u, q, reportText(q)); } }, '🚩 这题有问题')) : null,
    !ok && !self && u ? reasonRow(u, q) : null,
    !ok && !self && u ? h('div', { class: 'chips askrow' },
      cardBtn(setOfQ(q.id), 'wrong', '📖 看知识卡'),
      h('button', { type: 'button', class: 'btn small ghost', onclick: (e) => {
        const on = !S.isStuck(u.id, q.id);
        S.setStuck(u.id, q.id, on);
        e.currentTarget.textContent = on ? '🙋 已标记：还是不会' : '🙋 还是不会';
        toast(on ? '记下了，家长在「家长专区」里能看到这道题' : '好啦，取消标记');
      } }, S.isStuck(u.id, q.id) ? '🙋 已标记：还是不会' : '🙋 还是不会'),
      h('button', { type: 'button', class: 'btn small ghost', onclick: () => askForHelp(u, q) }, '📤 问家长 / 问老师'),
      h('button', { type: 'button', class: 'btn small ghost', onclick: (e) => {
        S.clearWrong(u.id, q.id);
        e.currentTarget.textContent = '✓ 已移出错题本';
        e.currentTarget.disabled = true;
        toast('好，这道题从错题本里移走啦');
      } }, '✓ 我会了，移出去')) : null);
  return h('details', { class: 'rv ' + (self ? 'self' : (ok ? 'ok' : 'bad')), open: !ok && !self },
    h('summary', {}, h('span', { class: 'mark' }, self ? '💬' : (ok ? '✓' : '✗')), h('span', { class: 'no' }, no), h('span', { class: 'rvs', html: mathish(q) ? mathHtml(short) : esc(short) })), body);
}

// ---------------- 随机练习 ----------------
export function randSetup(kind) {
  const u = user(), R = RANDOM[kind];
  let type = 'mix', level = 2, count = 10;
  const stats = S.P(u.id).rand.types;
  const weak = R.types.map(t => ({ t, s: stats[t.id] })).filter(x => x.s && x.s.n >= 3 && x.s.w / x.s.n >= 0.4).sort((a, b) => b.s.w / b.s.n - a.s.w / a.s.n).slice(0, 3);
  const chipRow = (label, items, get, set) => {
    const row = h('div', { class: 'chips' }, h('span', { class: 'lab' }, label));
    const btns = items.map(it => h('button', { type: 'button', class: 'chipb' + (get() === it.v ? ' on' : ''), onclick: () => { set(it.v); btns.forEach((b, i) => b.classList.toggle('on', items[i].v === it.v)); } }, it.n));
    row.append(...btns); return row;
  };
  const n = S.starsToday(u.id);
  mount(page(R.title, [
    h('section', { class: 'jar mini' }, h('div', { class: 'jar-top' }, h('div', { class: 'jar-n' }, '今天的星星'), h('div', { class: 'jar-s' }, `${n} / ${cap()}`)),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.min(100, n / cap() * 100)}%` }))),
    weak.length ? h('p', { class: 'note' }, '最近容易错：' + weak.map(x => x.t.name).join('、') + '。选「综合」会多出这些题。') : null,
    chipRow('题型', [{ v: 'mix', n: '综合（自动盯弱项）' }, ...R.types.map(t => ({ v: t.id, n: t.name }))], () => type, v => { type = v; }),
    R.levels ? chipRow('难度', R.levels.map((x, i) => ({ v: i + 1, n: x })), () => level, v => { level = v; }) : null,
    chipRow('题数', [{ v: 5, n: '5 题' }, { v: 10, n: '10 题' }], () => count, v => { count = v; }),
    h('button', { class: 'btn primary wide', onclick: () => startRandom(kind, () => type, () => level, () => count) }, '开始'),
    h('p', { class: 'note' }, '答对的题有星星，每天最多 ' + cap() + ' 颗；做错的题会进错题本。'),
  ]));
}
function startRandom(kind, gt, gl, gc) {
  const u = user(), R = RANDOM[kind];
  const run = () => {
    const qs = makeSession(kind, gt(), gl(), gc(), S.P(u.id).rand.types, X.vocab[R.vocab]);
    if (!qs.length) { toast('出题失败，请重试'); return; }
    mount(runQuiz({
      uid: u.id, mk: 'randmath', title: R.title, subtitle: R.levels ? R.levels[gl() - 1] : '', sections: [{ title: '', questions: qs }],
      recTitle: R.title + '（随机）', back: '#/rand/' + kind,
      metaFor: () => ({ title: R.title, src: 'rand', sub: R.subject, kind: 'rand' }), again: run,
    }));
  };
  run();
}

// ---------------- 错题本 ----------------
// 逐题管理区展不展开：移出一题后要重绘整页（否则「全部重做」还按旧快照把已移出的题抽回来），
// 记一下展开状态，省得孩子每移一题都要重新点开。
let wrongManageOpen = false;
// ---------------- 讲给家长听 ----------------
// 每天挑一课有知识卡的内容：优先挑最近做错的那一课，否则按日期轮流。孩子用自己的话讲 1 分钟，家长听，讲完点一下。
function tellPick(u) {
  const t = S.today(), p = S.P(u.id), sets = [];
  // 只从「有知识卡 且 孩子做过」的课里挑——没学过的课讲不出来。
  (u.subjects || []).forEach(id => { const s = subj(id); if (s) s.sets.forEach(m => { if (hasCard(m.id) && p.sets[m.id]) sets.push({ id: m.id, title: m.title, subject: s }); }); });
  if (!sets.length) return null;
  const done = (S.P(u.id).tell || {})[t]; if (done) { const f = sets.find(x => x.id === done); if (f) return f; }
  const wrongSets = new Set(Object.values(S.P(u.id).wrong).filter(e => e.q).map(e => setOfQ(e.q.id)));
  const pool = sets.filter(x => wrongSets.has(x.id)); const arr = pool.length ? pool : sets;
  const n = Math.floor(new Date(t).getTime() / 86400000);
  return arr[n % arr.length];
}
export const tellCard = (u) => { const k = tellPick(u); return k ? h('a', { class: 'card plain', href: '#/tell' }, h('span', { class: 'ic' }, '🗣️'), h('b', {}, '讲给家长听'), h('small', {}, S.toldToday(u.id) ? '今天讲过啦' : '今天讲：' + k.title), h('em', {}, `已讲 ${S.tellDays(u.id)} 天`)) : null; };
export async function tellPage() {
  const u = user(), k = tellPick(u); if (!k) { location.hash = '#/'; return; }
  const c = await cardBlockData(k.id);
  const told = S.toldToday(u.id);
  const m = c && (c.traps || []).map(t => /^「([^」]+)」是错的/.exec(t)).find(Boolean);
  const ask = m ? `家长可以问：“${m[1]}”，这句话对不对？为什么？` : '家长可以问：这一课最重要的是什么？举个例子？哪里最容易记错？';
  const btn = h('button', { type: 'button', class: 'btn primary wide', disabled: told, onclick: () => { S.markTell(u.id, k.id); ev('讲给家长听', k.id); toast('讲完啦，真棒！'); btn.disabled = true; btn.textContent = '✅ 今天讲过了'; } }, told ? '✅ 今天讲过了' : '✅ 我讲完了');
  mount(page('讲给家长听', [
    h('h2', { class: 'sh' }, k.subject.icon + ' ' + k.title),
    h('ol', { class: 'steps' }, h('li', {}, '先自己想：这一课学了什么？不看书，用自己的话说。'), h('li', {}, '讲给爸爸妈妈听，大约 1 分钟，讲到哪个例子就举哪个。'), h('li', {}, '卡住了，点下面看一眼知识卡，再接着讲。')),
    h('p', { class: 'note' }, ask),
    h('div', { class: 'chips', style: 'margin:10px 0' }, cardBtn(k.id, 'tell', '📖 看一眼知识卡')),
    btn,
    h('p', { class: 'note' }, '会讲，才算真的会。每天讲一课，比多做十道题更有用。')], { back: '#/' }));
}

export function errors() {
  const u = user(), list = Object.values(S.P(u.id).wrong);
  if (!list.length) { mount(page('错题本', h('div', { class: 'empty' }, h('div', { class: 'logo' }, '🎉'), h('h2', {}, '错题本是空的'), h('p', {}, '做错的题会自动进来；答对 2 次（要隔一天）就毕业。已经会了也能自己点「✓ 我会了，移出去」。')))); return; }
  const tnames = {}; Object.values(RANDOM).forEach(R => R.types.forEach(t => { tnames[t.id] = t.name; }));
  const keyOf = (e) => (e.q.typeId && tnames[e.q.typeId]) ? `${e.meta.title} · ${tnames[e.q.typeId]}` : e.meta.title;
  const groups = {};
  list.forEach(e => { (groups[keyOf(e)] = groups[keyOf(e)] || []).push(e); });
  const start = (es, label) => {
    // 抽题改成「最久没练过的优先」：以前按最早做错日期排，答对过但没毕业的题会一直霸占前 10，
    // 新错题反而轮不到。现在每次重做都会换一批，隔几天待巩固的题又会重新排上来给毕业机会。
    const pick = es.slice().sort((a, b) => {
      const la = a.last || a.d || '0000', lb = b.last || b.d || '0000';
      if (la !== lb) return la < lb ? -1 : 1;
      return (a.d < b.d ? -1 : a.d > b.d ? 1 : b.n - a.n);
    }).slice(0, 10);
    // 随机练习的错题：重做时换成「同题型的新题」，别让孩子背原题答案。
    // 这类题的 id 是 r-<题型>-<题干hash>，只有再随机抽到一模一样的题干才算同一题；
    // 孩子只点首页的随机练习时，错题本里这些题几乎等不到第二次答对，就一直留着。
    // 现在重做现出一道同类新题，但沿用原错题 id 记账：答对仍走 rightWrong 正常毕业，
    // 判分、星星、草稿（错题本重做本就不存草稿）都不用改。
    // 没有生成器的 kind（英语词汇、章节练习等）出不来新题，自动用回原题。
    let freshN = 0;
    const refreshRandom = (e) => {
      const q = e.q, meta = e.meta || {}, orig = { ...q, _meta: meta };
      if (!String(q.id || '').startsWith('r-') || !q.typeId) return orig;
      const R = RANDOM[meta.sub];
      if (!R || typeof R.gen !== 'function' || !R.types.some(t => t.id === q.typeId)) return orig;
      try {
        for (let i = 0; i < 3; i++) {
          const made = makeSession(meta.sub, q.typeId, q.level || 1, 1, S.P(u.id).rand.types, X.vocab[R.vocab])[0];
          if (made && made.stem && made.stem !== q.stem) { freshN++; return { ...made, id: q.id, typeId: q.typeId, _meta: meta }; }
        }
      } catch (err) { /* 出题失败就用原题，不影响正常重做 */ }
      return orig;
    };
    const qs = pick.map(refreshRandom);
    mount(runQuiz({ uid: u.id, mk: 'errors', title: label ? '错题专项：' + label : '错题重做', subtitle: `这次 ${qs.length} 题` + (freshN ? `（其中 ${freshN} 题换了同类新题，考考是不是真会了）` : ''), sections: [{ title: '', questions: qs }], recTitle: '错题本重做', back: '#/errors', metaFor: q => q._meta, again: () => errors() }));
  };
  const entries = Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  // 「还是不会」：看完解析也不懂的题，孩子自己标的，家长在专区里能看到同一份清单
  const stuckRows = () => S.stuckList(u.id).map(e => h('div', { class: 'row static' },
    h('div', {}, h('b', {}, ((e.guess && !e.n) ? '🎲 ' : '') + ((e.meta && e.meta.title) || '练习题')), h('small', {}, String(e.q.stem || '').replace(/_{2,}/g, '__').slice(0, 40))),
    h('div', { class: 'chips' },
      h('button', { type: 'button', class: 'btn small ghost', onclick: () => askForHelp(u, e.q) }, '📤 问家长'),
      h('button', { type: 'button', class: 'btn small ghost', onclick: (ev) => { S.setStuck(u.id, e.q.id, false); toast('好啦，弄懂了！'); const box = ev.currentTarget.closest('.list'); box.replaceChildren(...stuckRows()); } }, '✓ 弄懂了'))));
  const stuck = S.stuckList(u.id);
  // 逐题管理：孩子自己判断「这题我会了」，直接移出去，不用等两次答对
  const manage = h('div', { class: 'list' });
  const manageRows = () => {
    const cur = Object.values(S.P(u.id).wrong);
    if (!cur.length) { manage.replaceChildren(h('p', { class: 'note' }, '错题本清空啦 🎉')); return; }
    manage.replaceChildren(...cur.map(e => h('div', { class: 'row static' },
      h('div', {}, h('b', {}, (e.meta && e.meta.title) || '练习题'), h('small', {}, String(e.q.stem || '').replace(/_{2,}/g, '__').slice(0, 44))),
      h('button', { type: 'button', class: 'btn small ghost', onclick: () => { S.clearWrong(u.id, e.q.id); toast('已从错题本移走'); wrongManageOpen = true; errors(); } }, '✓ 我会了'))));
  };
  manageRows();
  mount(page('错题本', [
    h('p', { class: 'note' }, `一共 ${list.length} 道，分成 ${entries.length} 类。点下面一类，就只练这一类；每次最多 10 题，会优先挑最久没练的。答对 2 次（要隔一天）就毕业；标过「蒙的」的 🎲 题也在这里；已经会了也能自己移出去。`),
    reasonCard(u),
    h('button', { class: 'btn primary wide', onclick: () => start(list, '') }, '全部混着重做'),
    h('details', { class: 'mgmt', style: 'margin:10px 0', open: wrongManageOpen, ontoggle: (e) => { wrongManageOpen = e.target.open; } }, h('summary', {}, '🧹 我会了，自己移出去（点开逐题看）'), manage),
    stuck.length ? h('h2', { class: 'sh' }, `🙋 我说「还是不会」的题（${stuck.length}）`) : null,
    stuck.length ? h('div', { class: 'list' }, stuckRows()) : null,
    stuck.length ? h('p', { class: 'note' }, '这些题已经告诉家长了。弄懂之后点「✓ 弄懂了」，清单里就去掉。') : null,
    h('a', { class: 'btn ghost wide', style: 'margin-top:10px', href: '#/packs' }, '📚 复习包（错题 + 知识要点，可打印）'),
    h('a', { class: 'btn ghost wide', style: 'margin-top:10px', href: '#/weekrev' }, '🖨 本周错题复习卷（打印 / 存 PDF）'),
    h('div', { class: 'list' }, entries.map(([t, es]) => h('a', { class: 'row', href: 'javascript:void(0)', onclick: (ev) => { ev.preventDefault(); start(es, t); } }, h('div', {}, h('b', {}, t), h('small', {}, es.map(e => e.q.stem.replace(/_{2,}/g, '__').slice(0, 24)).slice(0, 2).join(' ； '))), h('span', { class: 'chip bad' }, es.length + ' 道')))),
  ]));
}

// ---------------- 记录 / 发给家长 ----------------
function summaryText(u) {
  const p = S.P(u.id), st = S.stats(u.id), t = S.today();
  const todays = p.log.filter(x => x.d === t);
  const rewards = (X.cfg.rewards || []).slice().sort((a, b) => a.stars - b.stars), cy = cycle(st.total), next = rewards.find(r => r.stars > cy.pos);
  const names = {}; Object.values(RANDOM).forEach(R => R.types.forEach(x => { names[x.id] = x.name; }));
  const weakT = Object.entries(p.rand.types).filter(([, s]) => s.n >= 3 && s.w / s.n >= 0.4).sort((a, b) => b[1].w / b[1].n - a[1].w / a[1].n).slice(0, 3).map(([id]) => names[id] || id);
  const weakW = Object.values(p.wrong).filter(x => x.q && x.q.rv && x.q.rv.say).sort((a, b) => b.n - a.n).map(x => x.q.rv.say).filter((w, i, a) => a.indexOf(w) === i).slice(0, 8);
  const ew = essayNow(u), tasks = (u.tasks || []).filter(x => x.kind !== 'essay' || ew), tdone = tasks.filter(x => S.taskDone(u.id, x, { window: ew }) >= x.goal).length;
  const lines = [`【${u.display}的练习小结】${t}`,
    `今天：做了 ${todays.length} 组，新得 ⭐${st.today} 颗` + (tasks.length ? `，任务 ${tdone}/${tasks.length}` : ''),
    S.streak(u.id) ? `🔥 连续练习 ${S.streak(u.id)} 天` : null,
    ...todays.slice(-6).map(x => `  · ${x.title}：${x.ok}/${x.total}`),
    `今天分项：${catLine(u, [t])}`,
    `累计：⭐${st.total} 颗（题库 ${st.bank} · 随机 ${st.rand}）`,
    `错题本：还有 ${st.wrong} 道没掌握`];
  if (weakT.length) lines.push(`最近容易错：${weakT.join('、')}`);
  if (weakW.length) lines.push(`还没掌握的单词：${weakW.join('、')}`);
  if (next) lines.push(`下一个奖励 ${next.label}：${next.stars} 颗，还差 ${next.stars - cy.pos} 颗`);
  const ac = coinAccount(u.id, st.total);
  if (ac.gotAll) lines.push(`累计该发金币：${ac.gotAll} 个（${ac.due ? `还有 ${ac.due} 个找家长领取` : '家长已发放'}，累计已发 ${ac.paidAll} 个）` + (cy.laps ? `；已完成 ${cy.laps} 轮` : ''));
  return lines.filter(Boolean).join('\n');
}
const CATN = [['reading', '阅读理解', '📖'], ['listening', '听力', '🎧'], ['speaking', '口语', '🗣'], ['essay', '美文', '🌸']];
const catLine = (u, days) => CATN.map(([k, n]) => { const c = days.reduce((a, d) => a + S.dayCats(u.id, d)[k], 0); return `${n}${c ? ' ' + c + (k === 'speaking' ? ' 次' : ' 套') : ' 0'}`; }).join('，');
// 家长周报：最近 7 天（含今天）
function weeklyText(u) {
  const p = S.P(u.id), st = S.stats(u.id), pad = (n) => String(n).padStart(2, '0');
  const ds = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); ds.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`); }
  const set = new Set(ds), logs = p.log.filter(x => set.has(x.d));
  const active = new Set([...logs.map(x => x.d), ...Object.keys(p.days).filter(d => set.has(d))]);
  const stars = Object.keys(p.days).filter(d => set.has(d)).reduce((a, d) => a + (p.days[d].n || 0), 0);
  const okN = logs.reduce((a, x) => a + (x.ok || 0), 0), totN = logs.reduce((a, x) => a + (x.total || 0), 0);
  const names = {}; Object.values(RANDOM).forEach(R => R.types.forEach(x => { names[x.id] = x.name; }));
  const weakT = Object.entries(p.rand.types).filter(([, s]) => s.n >= 3 && s.w / s.n >= 0.4).sort((a, b) => b[1].w / b[1].n - a[1].w / a[1].n).slice(0, 3).map(([id]) => names[id] || id);
  const units = {}; Object.values(p.wrong).filter(e => set.has(e.d) && e.meta).forEach(e => { units[e.meta.title] = (units[e.meta.title] || 0) + 1; });
  const weakU = Object.entries(units).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t, n]) => `${t}（${n} 道）`);
  const cy = cycle(st.total), rewards = (X.cfg.rewards || []).slice().sort((a, b) => a.stars - b.stars), next = rewards.find(r => r.stars > cy.pos);
  const lines = [`【${u.display}的本周小结】${ds[0].slice(5)} ～ ${ds[6].slice(5)}`,
    `练习了 ${active.size} / 7 天，共做 ${logs.length} 组` + (totN ? `，答对率 ${Math.round(okN / totN * 100)}%` : ''),
    `本周分项：${catLine(u, ds)}`,
    `这周新得 ⭐${stars} 颗；进度条 ${cy.pos} / ${goal()}` + (next ? `，离下一个奖励（${next.label}）还差 ${next.stars - cy.pos} 颗` : ''),
    weakU.length ? `本周错得多的内容：${weakU.join('、')}` : '本周没有新增错题，很棒！',
    weakT.length ? `容易错的题型：${weakT.join('、')}` : '',
    (() => { const rs = S.reasonStats(u.id, 7); return rs.n ? `孩子自己标的错因：${S.REASONS.filter(r => rs.by[r]).map(r => r + ' ' + rs.by[r]).join('、')}` : ''; })(),
    `错题本里还有 ${st.wrong} 道没掌握（可以在「错题本」里打印本周错题复习卷）`];
  const tips = [];
  if (active.size < 4) tips.push('这周练习天数偏少，每天只要完成“今天做什么”里的任务，坚持比一次做很多更重要');
  if (weakU.length) tips.push(`周末陪孩子把「${weakU[0].replace(/（.*$/, '')}」再过一遍`);
  if (totN && okN / totN < 0.6) tips.push('答对率偏低，建议先用“单词卡片/学一学”再做题，别急着多做');
  if (!tips.length) tips.push('这周状态不错，保持节奏，可以适当鼓励一下孩子');
  lines.push('建议：' + tips.join('；') + '。');
  // 只在「从没导出过」或「超过 30 天没导出」时提一句，别每周都说，说多了就没人看了
  const bd = S.backupDaysAgo(u.id);
  if (bd < 0 || bd > 30) lines.push('💾 这些记录只存在这台手机里。换手机、清缓存之前，记得先到「家长专区」导出记录存一份。');
  return lines.filter(Boolean).join('\n');
}
// 学习日历：某个月，哪天练习过
function calendarNode(u) {
  const p = S.P(u.id), pad = (n) => String(n).padStart(2, '0'), days = {};
  p.log.forEach(x => { days[x.d] = days[x.d] || 0; });
  Object.keys(p.days).forEach(d => { days[d] = (days[d] || 0) + (p.days[d].n || 0); });
  let ym = new Date(); ym.setDate(1);
  const box = h('section', { class: 'cal' }), legend = h('p', { class: 'note calnote' }, '📖 阅读理解　🎧 听力　🗣 口语　🌸 美文', h('br', {}, ''), '颜色越深 = 那天得的星星越多；金圈是今天。');
  const draw = () => {
    const y = ym.getFullYear(), m = ym.getMonth(), first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate(), t = S.today();
    const cells = []; for (let i = 0; i < first; i++) cells.push(h('i', { class: 'blank' }));
    let cnt = 0;
    for (let d = 1; d <= n; d++) {
      const key = `${y}-${pad(m + 1)}-${pad(d)}`, on = key in days; if (on) cnt++;
      const dc = S.dayCats(u.id, key), ic = CATN.filter(([k]) => dc[k]).map(([, , e]) => e).join('');
      // 三档深浅：1~9 颗 / 10~19 颗 / 20 颗以上
      const lv = !on ? '' : days[key] >= 20 ? ' l3' : days[key] >= 10 ? ' l2' : ' l1';
      cells.push(h('i', { class: 'd' + (on ? ' on' + lv : '') + (key === t ? ' today' : '') }, String(d), ic ? h('small', { class: 'ics' }, ic) : (on && days[key] ? h('small', {}, '⭐' + days[key]) : null)));
    }
    box.replaceChildren(h('div', { class: 'cal-h' }, h('button', { type: 'button', class: 'btn ghost small', onclick: () => { ym = new Date(y, m - 1, 1); draw(); } }, '‹'), h('b', {}, `${y} 年 ${m + 1} 月 · 练习 ${cnt} 天`), h('button', { type: 'button', class: 'btn ghost small', onclick: () => { ym = new Date(y, m + 1, 1); draw(); } }, '›')),
      h('div', { class: 'cal-w' }, ['日', '一', '二', '三', '四', '五', '六'].map(x => h('span', {}, x))), h('div', { class: 'cal-g' }, cells), legend);
  };
  draw(); return box;
}
// ---------------- 周报图片：家长存到相册/发朋友圈 ----------------
// 纯 canvas 画，不联网、不依赖任何库，离线也能用
function weekData(u) {
  const p = S.P(u.id), st = S.stats(u.id), pad = (n) => String(n).padStart(2, '0');
  const ds = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); ds.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`); }
  const set = new Set(ds), logs = p.log.filter(x => set.has(x.d));
  const per = ds.map(d => (p.days[d] && p.days[d].n) || 0);
  const active = new Set([...logs.map(x => x.d), ...ds.filter(d => (p.days[d] && p.days[d].n) > 0)]);
  const stars = per.reduce((a, n) => a + n, 0);
  const okN = logs.reduce((a, x) => a + (x.ok || 0), 0), totN = logs.reduce((a, x) => a + (x.total || 0), 0);
  const units = {}; Object.values(p.wrong).filter(e => set.has(e.d) && e.meta).forEach(e => { units[e.meta.title] = (units[e.meta.title] || 0) + 1; });
  const weakU = Object.entries(units).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t, n]) => `${t}（${n} 道）`);
  const cy = cycle(st.total);
  const tip = active.size < 4 ? '这周练习天数偏少，每天完成「今天做什么」里的任务就好，坚持比一次做很多更重要'
    : (totN && okN / totN < 0.6) ? '答对率偏低，建议先用「单词卡片 / 学一学」再做题，别急着多做'
      : weakU.length ? `周末陪孩子把「${weakU[0].replace(/（.*$/, '')}」再过一遍` : '这周状态不错，保持节奏，可以适当鼓励一下孩子';
  return { ds, per, active: active.size, stars, okN, totN, weakU, cy, tip, groups: logs.length };
}
function weekCard(u) {
  const d = weekData(u), W = 750, H = 1040, R = 2;
  const cv = document.createElement('canvas'); cv.width = W * R; cv.height = H * R;
  const c = cv.getContext('2d'); c.scale(R, R);
  const cssv = (k, fb) => { try { return getComputedStyle(document.documentElement).getPropertyValue(k).trim() || fb; } catch (e) { return fb; } };
  const accent = cssv('--accent', '#2f6fd0'), ink = '#1f2430', muted = '#8b93a3', lineC = '#e8ecf3';
  const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const font = (w, s) => `${w} ${s}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif`;
  // 背景 + 卡片
  c.fillStyle = '#f2f5fa'; c.fillRect(0, 0, W, H);
  c.save(); c.shadowColor = 'rgba(20,40,80,.10)'; c.shadowBlur = 24; c.shadowOffsetY = 8;
  c.fillStyle = '#fff'; rr(32, 32, W - 64, H - 64, 28); c.fill(); c.restore();
  // 顶部色带
  c.save(); rr(32, 32, W - 64, 250, 28); c.clip();
  const g = c.createLinearGradient(32, 32, W - 32, 282); g.addColorStop(0, accent); g.addColorStop(1, '#7aa7ea');
  c.fillStyle = g; c.fillRect(32, 32, W - 64, 250); c.restore();
  c.fillStyle = 'rgba(255,255,255,.92)'; c.font = font(500, 26); c.textBaseline = 'top';
  c.fillText('书山小路 · 本周小结', 68, 76);
  c.fillStyle = '#fff'; c.font = font(700, 54);
  c.fillText(`${u.display}`, 68, 118);
  c.font = font(500, 26); c.fillStyle = 'rgba(255,255,255,.9)';
  c.fillText(`${d.ds[0].slice(5)} ～ ${d.ds[6].slice(5)} · ${u.grade}`, 68, 190);
  // 三个数字
  const stats = [[String(d.active) + '/7', '练习天数'], ['⭐' + d.stars, '本周新得'], [d.totN ? Math.round(d.okN / d.totN * 100) + '%' : '—', '答对率']];
  stats.forEach(([v, t], i) => {
    const x = 32 + (W - 64) / 3 * i, w = (W - 64) / 3;
    c.textAlign = 'center';
    c.fillStyle = ink; c.font = font(700, 46); c.fillText(v, x + w / 2, 330);
    c.fillStyle = muted; c.font = font(400, 24); c.fillText(t, x + w / 2, 392);
  });
  // 每日星星柱状图
  const baseY = 620, topY = 470, barW = 52, gap = (W - 128 - barW * 7) / 6, max = Math.max(30, ...d.per);
  c.strokeStyle = lineC; c.lineWidth = 2; c.beginPath(); c.moveTo(64, baseY); c.lineTo(W - 64, baseY); c.stroke();
  d.per.forEach((n, i) => {
    const x = 64 + (barW + gap) * i, h = Math.max(n ? 8 : 2, (n / max) * (baseY - topY));
    c.fillStyle = n ? accent : '#e3e8f0';
    rr(x, baseY - h, barW, h, 10); c.fill();
    c.textAlign = 'center'; c.fillStyle = n ? ink : muted; c.font = font(600, 22);
    if (n) c.fillText(String(n), x + barW / 2, baseY - h - 30);
    c.fillStyle = muted; c.font = font(400, 20);
    c.fillText(d.ds[i].slice(8) + '日', x + barW / 2, baseY + 12);
  });
  c.textAlign = 'left';
  // 本周错得多的内容
  let y = 700;
  c.fillStyle = ink; c.font = font(700, 28); c.fillText('本周错得较多的内容', 64, y); y += 46;
  const list = d.weakU.length ? d.weakU : ['本周没有新增错题，很棒！'];
  c.font = font(400, 26); c.fillStyle = d.weakU.length ? '#3a4252' : accent;
  list.forEach(t => { c.fillText('· ' + t, 64, y); y += 40; });
  // 建议
  y += 12;
  c.fillStyle = ink; c.font = font(700, 28); c.fillText('给家长的建议', 64, y); y += 44;
  c.font = font(400, 26); c.fillStyle = '#3a4252';
  const maxW = W - 128; let line = '';
  for (const ch of d.tip) {
    if (c.measureText(line + ch).width > maxW) { c.fillText(line, 64, y); y += 40; line = ch; } else line += ch;
  }
  if (line) { c.fillText(line, 64, y); y += 40; }
  // 底部
  c.fillStyle = muted; c.font = font(400, 22);
  c.fillText(`累计 ⭐${S.stats(u.id).total} 颗 · 进度条 ${d.cy.pos} / ${goal()} · 错题本 ${S.stats(u.id).wrong} 道`, 64, H - 96);
  c.fillStyle = '#c3cad6'; c.font = font(400, 20);
  c.fillText('书山小路 · 每天十分钟', 64, H - 62);
  return cv.toDataURL('image/png');
}
function showCard(url, name) {
  const box = h('div', { style: 'position:fixed;inset:0;background:rgba(12,18,30,.78);z-index:999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px' },
    h('img', { src: url, style: 'max-width:100%;max-height:70vh;border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.45)' }),
    h('p', { style: 'color:#fff;font-size:15px;margin:0;text-align:center;line-height:1.6' }, '长按图片保存到相册，或者点下面的按钮下载'),
    h('div', { style: 'display:flex;gap:10px' },
      h('a', { class: 'btn primary', href: url, download: name, style: 'text-decoration:none' }, '⬇ 下载图片'),
      h('button', { class: 'btn ghost', style: 'color:#fff;border-color:rgba(255,255,255,.55)', onclick: () => box.remove() }, '关闭')));
  box.addEventListener('click', (e) => { if (e.target === box) box.remove(); });
  document.body.append(box);
}
function saveWeekCard(u, btn) {
  try {
    const url = weekCard(u);
    showCard(url, `书山小路-${u.display}-周报-${S.today()}.png`);
    if (btn) { const t = btn.textContent; btn.textContent = '✓ 已生成'; setTimeout(() => { btn.textContent = t; }, 1600); }
  } catch (e) { toast('生成图片失败，可以先复制文字发给家长'); }
}

export function records() {
  const u = user(), p = S.P(u.id), st = S.stats(u.id);
  const days = {};
  p.log.forEach(x => { const d = (days[x.d] = days[x.d] || { n: 0, s: 0 }); d.n++; d.s += x.stars; });
  const dayRows = Object.entries(days).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 7).map(([d, v]) => h('div', { class: 'row static' }, h('div', {}, h('b', {}, d)), h('span', { class: 'chip' }, `${v.n} 组 · ⭐${v.s}`)));
  const names = {}; Object.values(RANDOM).forEach(R => R.types.forEach(t => { names[t.id] = t.name; }));
  const weak = Object.entries(p.rand.types).filter(([, s]) => s.n >= 3).map(([id, s]) => ({ id, rate: s.w / s.n, s })).sort((a, b) => b.rate - a.rate).slice(0, 4);
  let text = summaryText(u);
  const ta = h('textarea', { class: 'sum', readonly: true, rows: text.split('\n').length + 1 }, text);
  const sumTabs = h('div', { class: 'chips' }, ...[['day', '今天小结'], ['week', '本周周报']].map(([k, n]) => h('button', { type: 'button', class: 'chipb' + (k === 'day' ? ' on' : ''), onclick: (ev) => {
    text = k === 'day' ? summaryText(u) : weeklyText(u); ta.value = text; ta.rows = text.split('\n').length + 1;
    sumTabs.querySelectorAll('.chipb').forEach(b => b.classList.toggle('on', b === ev.currentTarget));
  } }, n)));
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* 下面兜底 */ }
    try { ta.removeAttribute('readonly'); ta.focus(); ta.select(); const ok = document.execCommand('copy'); ta.setAttribute('readonly', ''); return ok; } catch (e) { return false; }
  };
  const toWechat = async () => {
    const ok = await copy();
    toast(ok ? '已复制，正在打开微信，粘贴发给家长' : '请长按上面的文字，选「复制」，再去微信粘贴');
    if (ok) setTimeout(() => { location.href = 'weixin://'; }, 900);
  };
  const shareOther = async () => {
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { return; }
    toast((await copy()) ? '已复制，去微信粘贴发给家长' : '请长按上面的文字，选「复制」');
  };
  mount(page('我的记录', [
    h('section', { class: 'jar mini' }, h('div', { class: 'jar-top' }, h('div', { class: 'jar-n' }, '⭐ ', h('b', {}, st.total)), h('div', { class: 'jar-s' }, `题库 ${st.bank} · 随机 ${st.rand}`))),
    h('div', { class: 'row static' }, h('div', {}, h('b', {}, '⏱ 今天学了'), h('small', {}, `满 ${Math.round((X.cfg.breakMinutes || 15))} 分钟会提醒休息 ${X.cfg.breakRestMinutes || 3} 分钟`)),
      h('span', { class: 'chip' }, `${S.studyMinutes()} 分钟`)),
    h('h2', { class: 'sh' }, '最近 7 天'), h('div', { class: 'list' }, dayRows.length ? dayRows : h('p', { class: 'note' }, '还没有记录，去做一组题吧。')),
    weak.length ? [h('h2', { class: 'sh' }, '随机练习里的弱项'), h('div', { class: 'list' }, weak.map(w => h('div', { class: 'row static' }, h('div', {}, h('b', {}, names[w.id] || w.id)), h('span', { class: 'chip' + (w.rate >= 0.4 ? ' bad' : ' ok') }, `错 ${w.s.w}/${w.s.n}`))))] : null,
    h('h2', { class: 'sh' }, '学习日历'), calendarNode(u),
    h('h2', { class: 'sh' }, '发给家长'), sumTabs, ta,
    h('button', { class: 'btn primary wide', onclick: (ev) => saveWeekCard(u, ev.currentTarget) }, '📷 周报存成图片（可发朋友圈）'),
    h('button', { class: 'btn primary wide', style: 'margin-top:10px', onclick: toWechat }, '复制并打开微信'),
    h('button', { class: 'btn ghost wide', style: 'margin-top:10px', onclick: shareOther }, '用其他方式分享'),
    h('p', { class: 'note' }, '打开微信后，找到家长的对话，长按输入框选「粘贴」，再发送。'),
    h('a', { class: 'link instl', href: '#/check' }, '🔧 有的内容打不开？点这里检查文件'),
    h('a', { class: 'link instl', href: '#/help' }, '🩺 没声音、打不开、更新不了？看看怎么办'),
    h('a', { class: 'link instl', href: '#/zone' }, '👨‍👩‍👧 家长专区：发金币 / 备份 / 打印试卷'),
  ]));
}

// ---------------- 口语打卡 ----------------
// 点 🎤 录下自己读的句子，放一遍给自己听，听过了才能打卡。
// 录音是纯本地的：不联网、不上传、退出页面就没了，所以微信里、断网、老手机都能用。
// 手机没有麦克风或者没给权限，就自动退回原来的直接打卡，绝不把孩子卡在这儿。
export async function speak(id) {
  const set = await loadSet(id), u = user();
  const readOk = new Set();     // 本次打开页面里录过第几句
  let busy = false, micBroken = false;
  const canRec = () => recReady() && !micBroken;
  const render = () => {
    const p = S.P(u.id);
    // 录一句：点一下开录，再点一下停，录完就能放给自己听
    const recOne = async (s, i, btn, info, infoTxt, box, bars, play) => {
      // 第二次点（这一句正在录）：停掉，出回放
      if (box._rec) {
        clearTimeout(box._timer);
        const r = await box._rec.stop();
        box._rec = null;
        busy = false;
        box.classList.remove('recing');
        bars.style.display = 'none';
        btn.textContent = '🔄 重录';
        if (!r.blob.size) {
          info.className = 'srres bad';
          infoTxt.textContent = '没录到声音，离手机近一点，再录一次';
          return;
        }
        readOk.add(i);
        if (box._url) URL.revokeObjectURL(box._url);
        box._url = r.url;
        const sec = Math.max(1, Math.round(r.ms / 1000));
        const a = new Audio(r.url);
        let rp = 'idle';   // idle 未播 | playing 播放中 | paused 已暂停 | done 播完
        a.onended = () => { rp = 'done'; play.textContent = `▶️ 再听一遍（${sec} 秒）`; };
        play.textContent = `▶️ 听我读的（${sec} 秒）`;
        play.style.display = '';
        play.onclick = () => {
          if (rp === 'playing') { a.pause(); rp = 'paused'; play.textContent = '▶ 继续'; return; }  // 暂停：保留进度
          if (rp === 'paused') { a.play(); rp = 'playing'; play.textContent = '⏸ 暂停'; return; }   // 继续：从停下的地方接着听
          if (rp === 'done') a.currentTime = 0;                                                        // 播完了想再听：从头
          a.play(); rp = 'playing'; play.textContent = '⏸ 暂停';
        };
        info.className = 'srres good';
        infoTxt.textContent = '录好啦，点 ▶️ 听一遍自己读的';
        sync();
        return;
      }
      if (busy) return;
      let ctl;
      try {
        ctl = await startRec({
          onLevel: (v) => bars.childNodes.forEach((b, k) => {
            const t = Date.now() / 100;
            b.style.transform = `scaleY(${1 + v * (1.6 + Math.sin(t + k * 1.3) * 1.2)})`;
          }),
          onTick: (sec) => { btn.textContent = `⏹ 停（已录 ${sec} 秒）`; },
          maxMs: 20000,
        });
      } catch (e) {
        micBroken = true; toast(micErrText(e), 4500); render(); return;
      }
      box._rec = ctl; busy = true;
      box.classList.add('recing');
      bars.style.display = '';
      info.className = 'srres recing';
      infoTxt.textContent = '正在录…大声读出来，读完点一下就停';
      btn.textContent = '⏹ 停（已录 0 秒）';
      play.style.display = 'none';
      // 录够 15 秒自己停，免得孩子忘按
      box._timer = setTimeout(() => recOne(s, i, btn, info, infoTxt, box, bars, play), 15000);
    };
    // 打卡按钮：还没录过一句时是灰的，点它会提示先去录
    const dayBtns = [];
    const canCheck = () => !canRec() || readOk.size > 0;
    const sync = () => dayBtns.forEach(b => {
      const ok = canCheck();
      b.className = 'btn small ' + (ok ? 'primary' : 'primary off');
      b.textContent = ok ? '今天读完了 ✅' : '先录一句 🎤';
    });
    const days = set.plan.map(d => {
      const key = `${set.id}-d${d.day}`, done = !!p.speak[key];
      return h('div', { class: 'day' + (done ? ' done' : '') }, h('div', {}, h('b', {}, `Day ${d.day}  ${d.title}`), h('small', {}, `${d.task} · ${d.minutes} 分钟`)),
        done ? h('span', { class: 'chip ok' }, '⭐ 已打卡') : (() => {
          const b = h('button', { class: 'btn small primary', onclick: () => {
            if (!canCheck()) { toast('先点一句的 🎤 录给手机听，录完就能打卡', 3500); return; }
            const r = S.award(u.id, { id: 'speak-' + key }, 'bank', set.id, cap()); S.markSpeak(u.id, key);
            toast(r === 'new' ? (readOk.size ? `⭐ +1  读了 ${readOk.size} 句，今天的口语完成啦！` : '⭐ +1  今天的口语完成啦！') : '已打卡');
            render();
          } }, '今天读完了 ✅');
          dayBtns.push(b); return b;
        })());
    });
    sync();
    const sents = set.sentences.map((s, i) => {
      const bars = h('span', { class: 'recbars', style: 'display:none' }, [0, 1, 2, 3, 4].map(() => h('i', {})));
      const infoTxt = h('span', {}, '');
      const info = h('small', { class: 'srres' }, bars, infoTxt);
      const play = h('button', { class: 'btn small ghost', style: 'display:none' }, '▶️ 听我读的');
      const box = h('div', { class: 'sent' + (readOk.has(i) ? ' ok' : '') },
        h('div', {}, h('b', {}, s.en), h('small', {}, s.zh)),
        h('div', { class: 'chips' },
          h('button', { class: 'btn small ghost', onclick: () => playSay('sp-' + slug(s.en), s.en, X.audio, speedMul()) }, '🔊'),
          canRec() ? h('button', { class: 'btn small ghost', onclick: (e) => recOne(s, i, e.currentTarget, info, infoTxt, box, bars, play) }, '🎤 录这句') : null,
          play),
        info);
      return box;
    });
    const tip = canRec()
      ? h('p', { class: 'note' }, '先点 🔊 听老师怎么读，再点 🎤 录下自己读的，然后点 ▶️ 听一遍。录过一句，下面才能打卡。录音只留在这台手机上，不会上传。')
      : h('p', { class: 'note' }, micBroken ? '这台手机用不了麦克风，已经换成原来的打卡方式，不影响打卡。' : '这台手机录不了音（在微信里打开就会这样），按原来的方式打卡就行。想听自己读的，用手机自带的浏览器（Safari / Chrome）打开。');
    const spd = h('button', { type: 'button', class: 'btn small ghost', onclick: () => { spd.textContent = '🐢 ' + cycleSpeed(); } }, '🐢 ' + speedText());
    // 顺序：先听 → 再录 → 听自己的 → 最后打卡（以前打卡在上面，孩子还没读就能点）
    mount(page(set.title, [h('ol', { class: 'steps' }, set.steps.map(t => h('li', {}, t))), tip,
      h('h2', { class: 'sh' }, '本单元句子（🔊 听 · 🎤 录 · ▶️ 听自己）'), h('div', { class: 'acts' }, spd), h('div', { class: 'list' }, sents),
      h('h2', { class: 'sh' }, `${set.plan.length} 天打卡`), h('div', { class: 'list' }, days)], { back: '#/s/' + ((GRADES[set.id.slice(0, 2)] || {}).speak || 'g4speaking') }));
  };
  render();
}

// ---------------- 打印版 ----------------
// 复习包：选一个科目，把这个科目错题本里的题，连同这些题所在课的知识卡，排成一份可打印的复习单
const wrongBySubject = (u) => {
  const m = {};
  Object.values(S.P(u.id).wrong).filter(e => e.q).forEach(e => {
    const sid = setOfQ(e.q.id), sm = setMeta(sid); if (!sm) return;
    const o = (m[sm.subject.id] = m[sm.subject.id] || { subject: sm.subject, sets: {} });
    (o.sets[sid] = o.sets[sid] || { meta: sm.meta, qs: [] }).qs.push(e);
  });
  return m;
};
export function packsPage() {
  const u = user(), m = wrongBySubject(u), list = Object.values(m);
  if (!list.length) { toast('错题本是空的，暂时不用做复习包'); location.hash = '#/errors'; return; }
  mount(page('复习包', [
    h('p', { class: 'note' }, '选一个科目：把这个科目错题本里还没毕业的题，加上这些题所在那一课的知识要点，排成一份复习单，可以直接看，也能打印。'),
    h('div', { class: 'list' }, list.map(o => {
      const n = Object.values(o.sets).reduce((a, x) => a + x.qs.length, 0);
      return h('a', { class: 'row', href: '#/pack/' + o.subject.id }, h('div', {}, h('b', {}, o.subject.icon + ' ' + o.subject.title), h('small', {}, `${Object.keys(o.sets).length} 课 · ${n} 道错题`)), h('span', {}, '›'));
    }))], { back: '#/errors' }));
}
// 打印用：这一套题是阅读题 / 古诗文题，就把原文印在题目前面；听力题印一句怎么做的提示。
// 以前复习包和错题复习卷只印题目，孩子拿到纸上没有原文，阅读题根本没法答。
async function printCtx(setId) {
  try {
    const set = await loadSet(setId);
    if (set.kind === 'listening') return h('p', { class: 'ptip' }, '听力题：请家长朗读原文两遍（或播放 App 里的音频），孩子先看题再听。');
    if (set.passage || set.dialogue) return h('div', { class: 'pctx' }, h('p', { class: 'ptip' }, '📖 先读短文，再做下面的题'), passageNode(set));
  } catch (e) { /* 原文取不到就只印题目 */ }
  return null;
}
const joinIntro = (a, b) => (a && b) ? h('div', {}, a, b) : (a || b || null);
export async function packView(subjectId, withAns) {
  const u = user(), o = wrongBySubject(u)[subjectId];
  if (!o) { toast('这个科目没有错题'); location.hash = '#/packs'; return; }
  const ids = Object.keys(o.sets).sort((a, b) => (o.sets[a].meta.title < o.sets[b].meta.title ? -1 : 1));
  let left = 40; const sections = [];
  for (const id of ids) {
    if (left <= 0) break;
    const qs = o.sets[id].qs.slice(0, left).map(e => ({ ...e.q })); left -= qs.length;
    const card = await cardBlock(id), ctx = await printCtx(id);
    sections.push({ title: o.sets[id].meta.title, questions: qs, intro: joinIntro(ctx, card) });
  }
  const total = sections.reduce((a, s) => a + s.questions.length, 0);
  const set = { title: `${u.display}的复习包 · ${o.subject.title}`, subtitle: `${S.today()} · ${sections.length} 课 · ${total} 道错题（先看每课的要点，再做题）`, sections };
  ev('复习包', subjectId, total);
  const shuf = shuffleOpts(set, seededRand('pack:' + subjectId + ':' + total));
  // 打乱会把题集整个复制一遍，页面节点（知识卡）复制不了，打乱后再按顺序挂回去
  shuf.sections.forEach((s, i) => { s.intro = sections[i].intro; });
  return renderPrint(shuf, withAns, '#/packs', '#/pack/' + subjectId + (withAns ? '' : '/a'));
}

// 每周错题复习卷：取最近 7 天做错的题（没有的话取错题本里最近的 30 题），排成一张可打印的卷子
export async function weekReview(withAns) {
  const u = user(), list = Object.values(S.P(u.id).wrong).filter(e => e.q);
  const dt = new Date(); dt.setDate(dt.getDate() - 7); const pad = (n) => String(n).padStart(2, '0');
  const lim = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
  let pick = list.filter(e => e.d >= lim); const recent = pick.length > 0;
  if (!recent) pick = list.slice().sort((a, b) => (a.d < b.d ? 1 : -1));
  pick = pick.sort((a, b) => (a.meta.title < b.meta.title ? -1 : a.meta.title > b.meta.title ? 1 : 0)).slice(0, 30);
  if (!pick.length) { toast('错题本是空的，暂时不用出复习卷'); location.hash = '#/errors'; return; }
  // 按「哪一套题」分组（随机练习的题没有题集，仍按标题合并）；阅读题的原文跟着题集一起印
  const secs = {};
  pick.forEach(e => { const sid = setOfQ(e.q.id), key = setMeta(sid) ? sid : 'T:' + e.meta.title; (secs[key] = secs[key] || { title: e.meta.title, sid: setMeta(sid) ? sid : null, questions: [] }).questions.push({ ...e.q }); });
  const sections = [];
  for (const o of Object.values(secs)) sections.push({ title: o.title, questions: o.questions, intro: o.sid ? await printCtx(o.sid) : null });
  const set = { title: `${u.display}的错题复习卷`, subtitle: `${S.today()} · 共 ${pick.length} 题` + (recent ? '（本周做错的题）' : '（错题本里最近的题）'), sections };
  // 错题卷同样打乱，原因同 printView；种子跟题目 id 挂钩：题变了顺序跟着变，题不变顺序稳定
  const seed = 'weekrev:' + pick.map(e => (e.q && e.q.id) || '').join('|');
  const shuf = shuffleOpts(set, seededRand(seed));
  shuf.sections.forEach((sec, i) => { sec.intro = sections[i].intro; });
  return renderPrint(shuf, withAns, '#/errors', '#/weekrev' + (withAns ? '' : '/a'));
}

export async function printView(id, withAns) {
  const set = await loadSet(id);
  // 打印卷也要打乱选项：老题集（尤其语文）正确答案几乎全在第一个位置，
  // 不打乱等于把答案位置印在卷子上（七年级语文 282 题 100% 在 A）。
  // 固定种子保证「题目卷」「含答案卷」以及重复打印出来的是同一份。
  return renderPrint(shuffleOpts(set, seededRand('print:' + id)), withAns, '#/set/' + id, '#/print/' + id + (withAns ? '' : '/a'));
}

function renderPrint(set, withAns, backHref, toggleHref) {
  const tools = h('div', { class: 'ptools noprint' },
    h('a', { class: 'btn ghost small', href: backHref }, '‹ 返回'),
    h('a', { class: 'btn ghost small', href: toggleHref }, withAns ? '不含答案' : '含答案（家长版）'),
    h('button', { class: 'btn primary small', onclick: () => window.print() }, '打印 / 保存为 PDF'));
  const doc = h('div', { class: 'print' }, tools, h('h1', {}, set.title), h('p', { class: 'psub' }, set.subtitle || ''),
    h('p', { class: 'pname' }, '姓名：__________   日期：__________   得分：______'));
  if (set.kind === 'reading') doc.append(passageNode(set));
  if (set.tip) doc.append(h('p', { class: 'ptip' }, '💡 ' + set.tip));
  if (set.kind === 'listening') doc.append(h('p', { class: 'ptip' }, '听力：请家长朗读原文两遍（或播放 App 里的音频），孩子先看题再听。'));
  let no = 0;
  set.sections.forEach(sec => {
    doc.append(h('h2', {}, sec.title));
    if (sec.intro) doc.append(sec.intro);
    if (sec.bank) doc.append(h('p', { class: 'bank' }, sec.bank.join('   ')));
    sec.questions.forEach(q => {
      no++;
      const b = h('div', { class: 'pq' });
      if (q.img) b.append(h('div', { class: 'pqimg', html: safeSvg(q.img) }));
      if (q.type === 'choice') {
        b.append(h('p', {}, `${no}. ${q.stem}`));
        if (q.optImgs) b.append(h('div', { class: 'poimg' }, q.options.map((t, k) => h('div', { class: 'poi' }, h('b', {}, `${'ABCD'[k]}.`), h('span', { html: safeSvg(q.optImgs[k] || '') })))));
        b.append(h('p', { class: 'po' }, q.options.map((t, k) => `${'ABCD'[k]}. ${t}`).join('     ')));
      }
      else if (q.type === 'tf') b.append(h('p', {}, `( )  ${no}. ${q.stem}`));
      else if (q.type === 'fill') b.append(h('p', {}, `${no}. ${q.stem}`, q.hint ? `  （${q.hint}）` : ''));
      else if (q.type === 'short') b.append(h('p', {}, `${no}. ${q.stem}`), h('p', {}, 'Answer: ______________________________'));
      else if (q.type === 'order') {
        // 纸上没法点，写成「( ) 项」让孩子填序号；显示顺序用打乱时算好的 q.show
        b.append(h('p', {}, `${no}. ${q.stem}`));
        const show = (Array.isArray(q.show) && q.show.length === q.items.length) ? q.show : q.items.map((_, i) => i);
        b.append(h('p', { class: 'po' }, show.map(ix => `(   ) ${q.items[ix]}`).join('     ')));
      } else if (q.type === 'self') b.append(h('p', {}, `${no}. ${q.stem}`), h('p', {}, '答：________________________________________'));
      else b.append(h('p', { html: `${no}. ${mathHtml(q.stem)} =` }), h('div', { class: 'work' }, '解：'), h('p', {}, '答案：____________'));
      doc.append(b);
    });
  });
  if (withAns) {
    doc.append(h('h2', { class: 'pagebreak' }, '家长页：答案与解析'));
    if (set.transcript) doc.append(h('h3', {}, '听力原文'), transcriptNode(set));
    let k = 0;
    set.sections.forEach(sec => sec.questions.forEach(q => { k++; doc.append(h('p', { class: 'pans' }, h('b', {}, `${k}. `), h('span', { html: q.type === 'math' ? mathHtml(answerText(q)) : esc(answerText(q)) }), q.why ? '　' + String(q.why).split('\n')[0] : '')); }));
  }
  mount(doc);
}
export { page, runQuiz };
