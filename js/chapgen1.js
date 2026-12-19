// 一年级上册数学（北师大版）章节随机出题：生活中的数、5以内数加与减、整理与分类、10以内数加与减、有趣的立体图形
// 孩子刚入学、识字很少：题干尽量短，数量用图（emoji）表示，每题都可以点「听题」让手机读出来。
import { chapTypes } from './chapgen.js';
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hash = (s) => { let x = 5381; for (const c of s) x = ((x << 5) + x + c.charCodeAt(0)) >>> 0; return x.toString(36); };
const Q = (typeId, stem, ans, steps, extra) => Object.assign({ type: 'math', typeId, stem, answer: String(ans), pts: 1, id: 'r-' + typeId + '-' + hash(stem + (extra && extra.img ? extra.img : '')), digits: true,
  why: steps.map((s, i) => `${i + 1}. ${s}`).join('\n') + `\n答案：${ans}` }, extra || {});
const MC = (typeId, stem, correct, wrongs, steps, extra) => {
  const ws = [...new Set(wrongs.map(String).filter(w => w !== String(correct)))].slice(0, 3); if (ws.length < 2) return null;
  const opts = shuf([String(correct), ...ws]);
  return Object.assign({ type: 'choice', plain: true, typeId, stem, options: opts, answer: 'ABCD'[opts.indexOf(String(correct))], pts: 1, id: 'r-' + typeId + '-' + hash(stem + correct + (extra && extra.img ? extra.img : '')),
    why: steps.map((s, i) => `${i + 1}. ${s}`).join('\n') + `\n答案：${correct}` }, extra || {});
};
const ICONS = ['🍎', '🐟', '⭐', '🌸', '🐥', '🎈', '🍓', '🚗'];
// 一排小图：n 个 emoji，最多两行，每行 10 个
const row = (icon, n, y0 = 30) => Array.from({ length: n }, (_, i) => `<text x="${14 + (i % 10) * 30}" y="${y0 + Math.floor(i / 10) * 34}" font-size="24">${icon}</text>`).join('');
const pic = (items, h = 60) => `<svg viewBox="0 0 320 ${h}" xmlns="http://www.w3.org/2000/svg">${items}</svg>`;
const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

const E1 = [
  { id: 'count', name: '数一数', gen: (L) => { const n = ri(1, L === 1 ? 5 : 10), ic = pick(ICONS);
    return Q('m1-e1-count', '数一数，一共有几个？', n, [`一个一个数，不重复，不漏掉`, `一共有 ${n} 个`], { img: pic(row(ic, n)) }); } },
  { id: 'more', name: '哪边多', gen: (L) => { let a, b; do { a = ri(1, L === 1 ? 6 : 10); b = ri(1, L === 1 ? 6 : 10); } while (a === b); const i1 = ICONS[0], i2 = ICONS[1];
    const svg = pic(row(i1, a, 26) + row(i2, b, 66), 76);
    return MC('m1-e1-more', `上面一行是${i1}，下面一行是${i2}。哪一行多？`, a > b ? '上面一行' : '下面一行', ['上面一行', '下面一行', '一样多'], ['数一数每一行有几个', `${a} 和 ${b} 比，${a > b ? '上面' : '下面'}多`], { img: svg }); } },
  { id: 'order', name: '数的顺序', gen: (L) => { const mx = L === 1 ? 6 : 10, s = ri(1, mx - 2);
    if (Math.random() < 0.5) return Q('m1-e1-order', `${s}，____，${s + 2}`, s + 1, ['按顺序数数', `${s}、${s + 1}、${s + 2}`]);
    const a = ri(1, mx - 1); return MC('m1-e1-order', `比 ${a} 大 1 的数是几？`, a + 1, [a - 1 >= 0 ? a - 1 : a + 2, a + 2, a], [`数到 ${a}，再往后数 1 个就是 ${a + 1}`]); } },
  { id: 'ordinal', name: '第几个', gen: (L) => { const n = ri(5, L === 1 ? 6 : 8), k = ri(1, n), ic = pick(['🐶', '🐱', '🐰', '🐼']);
    return MC('m1-e1-ordinal', `从左边数起，小红旗 🚩 排第几？`, k, [ri(1, n), ri(1, n), k + 1, k - 1].filter(x => x >= 1 && x <= n), [`从左边开始数，数到 🚩 就是第 ${k}`],
      { img: pic(Array.from({ length: n }, (_, i) => `<text x="${14 + i * 36}" y="38" font-size="26">${i + 1 === k ? '🚩' : ic}</text>`).join(''), 52) }); } },
  { id: 'cmp', name: '比大小', gen: (L) => { const mx = L === 1 ? 6 : 10; let a, b; a = ri(0, mx); b = ri(0, mx); const rel = a > b ? '>' : a < b ? '<' : '=';
    return MC('m1-e1-cmp', `${a} ○ ${b}，圆圈里填什么？`, rel, ['>', '<', '='], ['大的一边开口朝着大的数', `${a} 和 ${b} 比，选 ${rel}`], { sayText: `${a}和${b}比，圆圈里填大于号、小于号还是等于号？` }); } },
];
const E2 = [
  { id: 'add', name: '5以内加法', gen: (L) => { const s = ri(2, 5), a = ri(0, s), b = s - a; return Q('m1-e2-add', `${a} + ${b} = ?`, s, [`${a} 和 ${b} 合起来是 ${s}`], { sayText: `${a}加${b}等于几？` }); } },
  { id: 'sub', name: '5以内减法', gen: (L) => { const a = ri(1, 5), b = ri(0, a); return Q('m1-e2-sub', `${a} − ${b} = ?`, a - b, [`从 ${a} 里去掉 ${b}，还剩 ${a - b}`], { sayText: `${a}减${b}等于几？` }); } },
  { id: 'story', name: '看图列算式', gen: (L) => { const a = ri(1, 4), b = ri(1, 5 - a), ic = pick(ICONS);
    return Q('m1-e2-story', `左边有 ${a} 个，又来了 ${b} 个。一共有几个？`, a + b, [`合起来，用加法：${a}+${b}=${a + b}`], { img: pic(row(ic, a) + `<text x="${14 + a * 30 + 10}" y="30" font-size="22">＋</text>` + Array.from({ length: b }, (_, i) => `<text x="${14 + a * 30 + 44 + i * 30}" y="30" font-size="24">${ic}</text>`).join('')), sayText: `左边有${a}个，又来了${b}个。一共有几个？` }); } },
  { id: 'away', name: '飞走了几个', gen: (L) => { const a = ri(2, 5), b = ri(1, a - 1), ic = pick(['🐥', '🐦', '🦆']);
    return Q('m1-e2-away', `有 ${a} 只，飞走了 ${b} 只。还剩几只？`, a - b, [`飞走了，用减法：${a}−${b}=${a - b}`], { img: pic(row(ic, a)), sayText: `有${a}只，飞走了${b}只。还剩几只？` }); } },
  { id: 'zero', name: '认识 0', gen: () => { const a = ri(1, 5), f = pick([0, 1, 2]);
    const stem = f === 0 ? `${a} − ${a} = ?` : f === 1 ? `${a} + 0 = ?` : `0 + ${a} = ?`;
    return Q('m1-e2-zero', stem, f === 0 ? 0 : a, [f === 0 ? '全部去掉，什么也不剩，是 0' : '加上 0，数不变'], { sayText: stem.replace('+', '加').replace('−', '减').replace('= ?', '等于几？') }); } },
];
const E3 = [
  { id: 'kind', name: '哪个不一样', gen: () => {
    const g = [['🍎', '🍌', '🍇', '🍓'], ['🐶', '🐱', '🐰', '🐼'], ['🚗', '🚌', '🚲', '✈️']], odd = [['⚽', '水果'], ['🌳', '动物'], ['🍎', '交通工具']];
    const k = ri(0, 2), a = shuf(g[k]).slice(0, 3), o = odd[k][0], opts = shuf([...a, o]);
    return Object.assign({ type: 'choice', plain: true, typeId: 'm1-e3-kind', stem: `哪一个和其他三个不是一类？`, options: opts, answer: 'ABCD'[opts.indexOf(o)], pts: 1, id: 'r-m1-e3-kind-' + hash(opts.join('')), why: `其他三个是${odd[k][1]}，${o} 不是。\n答案：${o}`, sayText: '哪一个和其他三个不是一类？' }); } },
  { id: 'cnt', name: '分类数一数', gen: (L) => { const a = ri(1, 6), b = ri(1, 6), i1 = '🍎', i2 = '🐟', all = shuf([...Array(a).fill(i1), ...Array(b).fill(i2)]); const which = pick([i1, i2]), n = which === i1 ? a : b;
    return Q('m1-e3-cnt', `一共有几个 ${which} ？`, n, [`只数 ${which}，别的不数`], { img: pic(all.map((c, i) => `<text x="${14 + (i % 10) * 30}" y="${30 + Math.floor(i / 10) * 34}" font-size="24">${c}</text>`).join(''), 70), sayText: '只数指定的那一种，一共有几个？' }); } },
  { id: 'more', name: '哪类多', gen: () => { let a, b; do { a = ri(1, 7); b = ri(1, 7); } while (a === b); const all = shuf([...Array(a).fill('🍎'), ...Array(b).fill('🐟')]);
    return MC('m1-e3-more', '🍎 和 🐟，哪一种多？', a > b ? '🍎' : '🐟', ['🍎', '🐟', '一样多'], [`数一数：🍎 有 ${a} 个，🐟 有 ${b} 个`], { img: pic(all.map((c, i) => `<text x="${14 + (i % 10) * 30}" y="${30 + Math.floor(i / 10) * 34}" font-size="24">${c}</text>`).join(''), 70), sayText: '苹果和小鱼，哪一种多？' }); } },
];
const E4 = [
  { id: 'add', name: '10以内加法', gen: (L) => { const s = ri(L === 1 ? 5 : 6, 10), a = ri(L === 3 ? 2 : 1, s - 1), b = s - a; return Q('m1-e4-add', `${a} + ${b} = ?`, s, [`${a} 和 ${b} 合起来是 ${s}`], { sayText: `${a}加${b}等于几？` }); } },
  { id: 'sub', name: '10以内减法', gen: (L) => { const a = ri(L === 1 ? 5 : 6, 10), b = ri(1, a - 1); return Q('m1-e4-sub', `${a} − ${b} = ?`, a - b, [`想：${b} 加几得 ${a}？`, `${a}−${b}=${a - b}`], { sayText: `${a}减${b}等于几？` }); } },
  { id: 'ten', name: '凑十', gen: () => { const a = ri(1, 9); return Q('m1-e4-ten', `${a} + ____ = 10`, 10 - a, [`${a} 和几合起来是 10？`, `${a}+${10 - a}=10`], { sayText: `${a}加几等于十？` }); } },
  { id: 'miss', name: '填一填', gen: () => { const s = ri(4, 10), a = ri(1, s - 1), f = pick([0, 1]);
    const stem = f ? `${s} − ____ = ${a}` : `${a} + ____ = ${s}`, ans = s - a;
    return Q('m1-e4-miss', stem, ans, [f ? `想：${s} 去掉几，还剩 ${a}？` : `想：${a} 加几得 ${s}？`, `答案是 ${ans}`], { sayText: stem.replace('+', '加').replace('−', '减').replace('= ', '等于').replace('____', '几') }); } },
  { id: 'chain', name: '连加连减', gen: (L) => { if (Math.random() < 0.5) { const a = ri(1, 4), b = ri(1, 4), c = ri(1, 10 - a - b > 1 ? Math.min(4, 10 - a - b) : 1); const t = a + b + c; if (t > 10) return null; return Q('m1-e4-chain', `${a} + ${b} + ${c} = ?`, t, ['从左往右算', `${a}+${b}=${a + b}`, `${a + b}+${c}=${t}`], { sayText: `${a}加${b}加${c}等于几？` }); }
    const a = ri(6, 10), b = ri(1, 3), c = ri(1, Math.min(3, a - b)); return Q('m1-e4-chain', `${a} − ${b} − ${c} = ?`, a - b - c, ['从左往右算', `${a}-${b}=${a - b}`, `${a - b}-${c}=${a - b - c}`], { sayText: `${a}减${b}减${c}等于几？` }); } },
  { id: 'app', name: '小故事', gen: () => { const a = ri(2, 8), b = ri(1, 10 - a), nm = pick(['苹果', '气球', '小鱼', '铅笔']);
    if (Math.random() < 0.5) return Q('m1-e4-app', `小明有 ${a} 个${nm}，又得到 ${b} 个。现在有几个？`, a + b, ['又得到了，用加法', `${a}+${b}=${a + b}`], { sayText: `小明有${a}个${nm}，又得到${b}个。现在有几个？` });
    const c = ri(1, a - 1); return Q('m1-e4-app', `小红有 ${a} 个${nm}，送给别人 ${c} 个。还剩几个？`, a - c, ['送出去了，用减法', `${a}-${c}=${a - c}`], { sayText: `小红有${a}个${nm}，送给别人${c}个。还剩几个？` }); } },
];
const E5 = [
  { id: 'shape', name: '认识形状', gen: () => {
    const items = [['魔方', '正方体'], ['骰子', '正方体'], ['牙膏盒', '长方体'], ['鞋盒', '长方体'], ['罐头', '圆柱'], ['水杯', '圆柱'], ['足球', '球'], ['乒乓球', '球']];
    const x = pick(items); return MC('m1-e5-shape', `${x[0]}像什么形状？`, x[1], ['正方体', '长方体', '圆柱', '球'].filter(s => s !== x[1]), [`${x[0]}的样子像${x[1]}`], { sayText: `${x[0]}像什么形状？` }); } },
  { id: 'roll', name: '会滚的', gen: () => {
    const roll = ['足球', '乒乓球', '水杯（侧放）', '罐头'], flat = ['魔方', '骰子', '牙膏盒', '鞋盒']; const a = pick(roll), bs = shuf(flat).slice(0, 3);
    return MC('m1-e5-roll', '哪一个最容易滚起来？', a, bs, ['有圆圆的面的，容易滚', '方方正正的不容易滚'], { sayText: '哪一个最容易滚起来？' }); } },
];
// ================= 一年级下册（北师大版）：第一单元 20以内数与加法、图形大变身（一）、20以内数与减法、100以内数的认识、100以内数加与减（一）、有趣的平面图形（一） =================
const say = (s) => s.replace(/\+/g, '加').replace(/−/g, '减').replace(/=\s*\?/g, '等于几').replace(/____/g, '几').replace(/○/g, '圆圈');
const F1 = [
  { id: 'cmp', name: '10 加几是十几', gen: () => { const b = ri(1, 9), s = `10 + ${b} = ?`;
    return Q('m1-f1-cmp', s, 10 + b, [`10 个一和 ${b} 个一合起来，是十${CN[b]}`, `10+${b}=${10 + b}`], { sayText: say(s) }); } },
  { id: 'comp', name: '十几的组成', gen: () => { const n = ri(11, 19), f = pick([0, 1]);
    return f ? Q('m1-f1-comp', `${n} 里面有 ____ 个十和 ${n - 10} 个一`, 1, ['十几里面有 1 个十', `${n} = 10 + ${n - 10}`], { sayText: `${n}里面有几个十和${n - 10}个一？` })
      : Q('m1-f1-comp', `1 个十和 ${n - 10} 个一，合起来是 ____`, n, [`10 + ${n - 10} = ${n}`], { sayText: `一个十和${n - 10}个一，合起来是几？` }); } },
  { id: 'tens', name: '数的顺序', gen: (L) => { const s = ri(10, 17), f = pick([0, 1, 2]);
    if (f === 0) return Q('m1-f1-tens', `${s}，____，${s + 2}`, s + 1, ['按顺序往后数', `${s}、${s + 1}、${s + 2}`], { sayText: `${s}，几，${s + 2}` });
    if (f === 1) return Q('m1-f1-tens', `比 ${s + 2} 小 1 的数是 ____`, s + 1, [`从 ${s + 2} 往前数 1 个`, `是 ${s + 1}`], { sayText: `比${s + 2}小一的数是几？` });
    return Q('m1-f1-tens', `比 ${s} 大 2 的数是 ____`, s + 2, [`从 ${s} 往后数 2 个`, `${s}、${s + 1}、${s + 2}`], { sayText: `比${s}大二的数是几？` }); } },
  { id: 'add9', name: '9 加几（凑十法）', gen: (L) => { const b = ri(2, 9), s = `9 + ${b} = ?`;
    return Q('m1-f1-add9', s, 9 + b, [`把 ${b} 分成 1 和 ${b - 1}`, `9+1=10，10+${b - 1}=${9 + b}`], { sayText: say(s) }); } },
  { id: 'add', name: '20以内进位加法', gen: (L) => { const a = ri(L === 1 ? 7 : 5, 9), b = ri(10 - a + 1, 9), s = `${a} + ${b} = ?`, t = 10 - a;
    return Q('m1-f1-add', s, a + b, [`凑十：${a} 要 ${t} 凑成 10，把 ${b} 分成 ${t} 和 ${b - t}`, `${a}+${t}=10，10+${b - t}=${a + b}`], { sayText: say(s) }); } },
  { id: 'story', name: '加法应用题', gen: () => { const a = ri(6, 9), b = ri(5, 9), n = pick(['小红', '小明', '小丽']), t = pick([['有', '本书', '又买了'], ['有', '个苹果', '又摘了'], ['有', '朵花', '又开了']]);
    const stem = `${n}${t[0]} ${a} ${t[1]}，${t[2]} ${b} ${t[1].slice(0, 1)}。一共有几${t[1].slice(0, 1)}？`;
    return Q('m1-f1-story', stem, a + b, ['合起来，用加法', `${a}+${b}=${a + b}`], { sayText: stem }); } },
];
const F2 = [
  { id: 'face', name: '立体图形的面', gen: () => { const o = pick([['正方体', '正方形'], ['长方体', '长方形'], ['圆柱', '圆']]);
    return MC('m1-f2-face', `${o[0]}的面上，会有哪种平面图形？`, o[1], ['三角形', '五边形', '半圆'], [`摸一摸、描一描：${o[0]}有${o[1]}的面`], { sayText: `${o[0]}的面上，会有哪种平面图形？` }); } },
  { id: 'make', name: '拼一拼', gen: () => { const a = pick([['2 个一样的三角形', '长方形'], ['2 个一样的长方形', '大一点的长方形'], ['4 个一样的小正方形', '大正方形']]);
    return MC('m1-f2-make', `用 ${a[0]}可以拼成什么？`, a[1], ['圆', '三角形', '半圆', '星星'], ['动手拼一拼，摆一摆就能看出来'], { sayText: `用${a[0].replace(/\s/g, '')}可以拼成什么？` }); } },
  { id: 'cnt', name: '数图形', gen: () => { const n = ri(2, 6), ic = pick(['🟦', '🔺', '🟡']), nm = { '🟦': '正方形', '🔺': '三角形', '🟡': '圆' }[ic];
    return Q('m1-f2-cnt', `图中有几个${nm}？`, n, ['一个一个数，别漏掉'], { img: pic(row(ic, n)), sayText: `图中有几个${nm}？` }); } },
  { id: 'dec', name: '图案找规律', gen: () => { const [a, b] = shuf(['🔴', '🔵', '🟢', '🟡']).slice(0, 2), seq = [a, b, a, b, a, b], k = ri(4, 5);
    const ans = seq[k]; const bs = ['🔴', '🔵', '🟢', '🟡'];
    return MC('m1-f2-dec', `接下来摆什么？`, ans, bs, [`${a}${b} 一组一组重复，接下来是${ans}`], { img: pic(seq.slice(0, k).map((c, i) => `<text x="${14 + i * 34}" y="38" font-size="26">${c}</text>`).join('') + `<text x="${14 + k * 34}" y="38" font-size="26">❓</text>`, 52), sayText: '接下来摆什么？' }); } },
];
const F3 = [
  { id: 'sub9', name: '十几减 9', gen: () => { const a = ri(10, 18), s = `${a} − 9 = ?`;
    return Q('m1-f3-sub9', s, a - 9, [`想：9 加几得 ${a}？`, `${a}−9=${a - 9}`], { sayText: say(s) }); } },
  { id: 'sub', name: '20以内退位减法', gen: (L) => { const b = ri(L === 1 ? 7 : 3, 9), a = ri(11, 9 + b), s = `${a} − ${b} = ?`, r = a - 10;
    return Q('m1-f3-sub', s, a - b, [`破十法：把 ${a} 分成 10 和 ${r}`, `10−${b}=${10 - b}，${10 - b}+${r}=${a - b}`], { sayText: say(s) }); } },
  { id: 'miss', name: '想加算减', gen: () => { const b = ri(3, 9), a = ri(11, 9 + b), s = `${b} + ____ = ${a}`;
    return Q('m1-f3-miss', s, a - b, [`${b} 加几得 ${a}？用减法：${a}−${b}`, `${a}−${b}=${a - b}`], { sayText: `${b}加几等于${a}？` }); } },
  { id: 'cmp', name: '算一算比一比', gen: () => { const a = ri(11, 18), b = ri(2, 9), c = ri(11, 18), d = ri(2, 9); const x = a - b, y = c - d, r = x > y ? '>' : x < y ? '<' : '=';
    return MC('m1-f3-cmp', `${a} − ${b} ○ ${c} − ${d}`, r, ['>', '<', '='], [`先算：${a}−${b}=${x}，${c}−${d}=${y}`, `${x} ${r} ${y}`], { sayText: `${a}减${b}，和${c}减${d}，比大小` }); } },
  { id: 'story', name: '减法应用题', gen: () => { const a = ri(12, 18), b = ri(3, 9), n = pick(['小明', '小红', '小丽']), t = pick([['有', '个气球', '飞走了'], ['有', '块糖', '吃了'], ['有', '支笔', '借走了']]);
    const stem = `${n}${t[0]} ${a} ${t[1]}，${t[2]} ${b} ${t[1].slice(0, 1)}。还剩几${t[1].slice(0, 1)}？`;
    return Q('m1-f3-story', stem, a - b, ['去掉一部分，用减法', `${a}−${b}=${a - b}`], { sayText: stem }); } },
  { id: 'chain', name: '加减混合', gen: () => { const a = ri(6, 9), b = ri(5, 9), c = ri(2, 9), s = `${a} + ${b} − ${c} = ?`;
    return Q('m1-f3-chain', s, a + b - c, [`从左往右算：${a}+${b}=${a + b}`, `${a + b}−${c}=${a + b - c}`], { sayText: `${a}加${b}减${c}等于几？` }); } },
];
const F4 = [
  { id: 'read', name: '数和读写', gen: () => { const n = ri(21, 99), t = Math.floor(n / 10), o = n % 10;
    return Q('m1-f4-read', `${t} 个十和 ${o} 个一，合起来是 ____`, n, [`${t} 个十是 ${t * 10}`, `${t * 10}+${o}=${n}`], { sayText: `${t}个十和${o}个一，合起来是几？` }); } },
  { id: 'place', name: '几十几', gen: () => { const n = ri(21, 99), t = Math.floor(n / 10), o = n % 10, f = pick([0, 1]);
    return Q('m1-f4-place', f ? `${n} 的个位上是 ____` : `${n} 的十位上是 ____`, f ? o : t, [f ? '个位在右边' : '十位在左边', `${n} 的${f ? '个' : '十'}位是 ${f ? o : t}`], { sayText: f ? `${n}的个位上是几？` : `${n}的十位上是几？` }); } },
  { id: 'cmp', name: '比大小', gen: () => { let a = ri(10, 99), b = ri(10, 99); if (Math.random() < 0.3) b = Math.floor(a / 10) * 10 + ri(0, 9); const r = a > b ? '>' : a < b ? '<' : '=';
    return MC('m1-f4-cmp', `${a} ○ ${b}，圆圈里填什么？`, r, ['>', '<', '='], ['先比十位，十位大的数大', '十位一样，再比个位', `${a} ${r} ${b}`], { sayText: `${a}和${b}比，圆圈里填大于、小于还是等于？` }); } },
  { id: 'next', name: '数一数', gen: () => { const f = pick([0, 1, 2]), s = ri(2, 9) * 10 + ri(1, 5);
    if (f === 0) return Q('m1-f4-next', `${s}，${s + 1}，____，${s + 3}`, s + 2, ['一个一个往后数'], { sayText: `${s}，${s + 1}，几，${s + 3}` });
    if (f === 1) { const t = ri(1, 8) * 10; return Q('m1-f4-next', `${t}，${t + 10}，${t + 20}，____`, t + 30, ['一十一十地数，十位加 1'], { sayText: `${t}，${t + 10}，${t + 20}，几？` }); }
    return Q('m1-f4-next', `比 ${s} 大 1 的数是 ____`, s + 1, [`${s} 后面一个数是 ${s + 1}`], { sayText: `比${s}大一的数是几？` }); } },
  { id: 'mon', name: '认识人民币', gen: () => { const f = pick([0, 1, 2]);
    if (f === 0) return Q('m1-f4-mon', '1 元 = ____ 角', 10, ['1 元可以换 10 张 1 角'], { sayText: '一元等于几角？' });
    if (f === 1) { const n = ri(2, 9); return Q('m1-f4-mon', `${n} 张 1 元，一共是 ____ 元`, n, [`每张 1 元，${n} 张就是 ${n} 元`], { sayText: `${n}张一元，一共是几元？` }); }
    const n = ri(2, 9); return Q('m1-f4-mon', `${n} 个 1 角，一共是 ____ 角`, n, [`每个 1 角，${n} 个就是 ${n} 角`], { sayText: `${n}个一角，一共是几角？` }); } },
];
const F5 = [
  { id: 'ten', name: '整十数加减', gen: () => { const a = ri(1, 8) * 10, b = ri(1, 9 - a / 10 + 1) * 10, add = Math.random() < 0.5; const s = add ? `${a} + ${b} = ?` : `${a + b} − ${b} = ?`; const ans = add ? a + b : a;
    return Q('m1-f5-ten', s, ans, [add ? `${a / 10} 个十加 ${b / 10} 个十，是 ${(a + b) / 10} 个十` : `${(a + b) / 10} 个十减 ${b / 10} 个十，是 ${a / 10} 个十`, `答案是 ${ans}`], { sayText: say(s) }); } },
  { id: 'one', name: '两位数加一位数', gen: (L) => { const o = ri(0, 4), t = ri(2, 8) * 10, a = t + o, b = ri(1, 9 - o), s = `${a} + ${b} = ?`;
    return Q('m1-f5-one', s, a + b, [`个位加个位：${o}+${b}=${o + b}`, `${t}+${o + b}=${a + b}`], { sayText: say(s) }); } },
  { id: 'tenadd', name: '两位数加整十数', gen: () => { const t = ri(1, 6) * 10, o = ri(1, 9), c = ri(1, 3) * 10, a = t + o, s = `${a} + ${c} = ?`;
    return Q('m1-f5-tenadd', s, a + c, ['个位不变，十位相加', `${t / 10}+${c / 10}=${(t + c) / 10}，个位还是 ${o}`, `${a}+${c}=${a + c}`], { sayText: say(s) }); } },
  { id: 'sub', name: '两位数减一位数、整十数', gen: () => { const f = pick([0, 1]);
    if (f) { const a = ri(3, 9) * 10 + ri(1, 9), c = ri(1, 2) * 10, s = `${a} − ${c} = ?`; return Q('m1-f5-sub', s, a - c, ['个位不变，十位相减', `${a}−${c}=${a - c}`], { sayText: say(s) }); }
    const o = ri(3, 9), t = ri(2, 8) * 10, b = ri(1, o), a = t + o, s = `${a} − ${b} = ?`; return Q('m1-f5-sub', s, a - b, [`个位减个位：${o}−${b}=${o - b}`, `${t}+${o - b}=${a - b}`], { sayText: say(s) }); } },
  { id: 'story', name: '100以内应用题', gen: () => { const t = pick([['班里有', '名男生', '名女生', '共有多少名同学？', 1], ['树上有', '只小鸟', '只飞走了', '还剩多少只？', 0]]);
    const a = ri(20, 50) + ri(1, 5), b = ri(2, 9), add = t[4], stem = add ? `${t[0]} ${a} ${t[1]}，${b} ${t[2]}。${t[3]}` : `${t[0]} ${a + b} ${t[1]}，${b} ${t[2]}。${t[3]}`;
    return Q('m1-f5-story', stem, add ? a + b : a, [add ? '求合起来，用加法' : '去掉一部分，用减法', add ? `${a}+${b}=${a + b}` : `${a + b}−${b}=${a}`], { sayText: stem }); } },
  { id: 'fillnum', name: '填数游戏', gen: () => { const a = ri(11, 60), b = ri(2, 9), c = a + b;
    return Q('m1-f5-fillnum', `□ + ${b} = ${c}，□ 是几？`, a, [`求加数，用减法：${c}−${b}=${a}`], { sayText: `方框加${b}等于${c}，方框是几？` }); } },
];
const F6 = [
  { id: 'know', name: '认识平面图形', gen: () => { const o = pick([['有 3 条边、3 个角', '三角形'], ['有 4 条边，4 条边一样长，4 个角都是直角', '正方形'], ['有 4 条边，两条长两条短，4 个角都是直角', '长方形'], ['圆圆的，没有角', '圆'], ['有 4 条边，对边平行且相等，但角不是直角', '平行四边形']]);
    return MC('m1-f6-know', `${o[0]}的图形是？`, o[1], ['三角形', '正方形', '长方形', '圆', '平行四边形'], [`记住特点：${o[0]}，是${o[1]}`], { sayText: `${o[0]}的图形是什么？` }); } },
  { id: 'real', name: '生活中的图形', gen: () => { const o = pick([['红领巾', '三角形'], ['黑板面', '长方形'], ['硬币的面', '圆'], ['魔方的一个面', '正方形'], ['课本封面', '长方形'], ['时钟的钟面', '圆']]);
    return MC('m1-f6-real', `${o[0]}是什么形状？`, o[1], ['三角形', '长方形', '圆', '正方形'], [`${o[0]}是${o[1]}`], { sayText: `${o[0]}是什么形状？` }); } },
  { id: 'side', name: '数边数角', gen: () => { const o = pick([['三角形', 3], ['正方形', 4], ['长方形', 4], ['平行四边形', 4]]), w = pick(['条边', '个角']);
    return Q('m1-f6-side', `${o[0]}有几${w}？`, o[1], [`数一数：${o[0]}有 ${o[1]} ${w}`], { sayText: `${o[0]}有几${w.slice(1) === '边' ? '条边' : '个角'}？` }); } },
  { id: 'comb', name: '数图形', gen: () => { const n = ri(2, 8), ic = pick([['🟦', '正方形'], ['🔺', '三角形'], ['🟡', '圆']]);
    return Q('m1-f6-comb', `图中有几个${ic[1]}？`, n, ['一个一个数，别漏掉'], { img: pic(row(ic[0], n)), sayText: `图中有几个${ic[1]}？` }); } },
];

export const CH1 = [
  { id: 'e1', name: '生活中的数', types: E1 },
  { id: 'e2', name: '5以内数加与减', types: E2 },
  { id: 'e3', name: '整理与分类', types: E3 },
  { id: 'e4', name: '10以内数加与减', types: E4 },
  { id: 'e5', name: '有趣的立体图形', types: E5 },
  { id: 'f1', name: '下册·20以内数与加法', types: F1 },
  { id: 'f2', name: '下册·图形大变身（一）', types: F2 },
  { id: 'f3', name: '下册·20以内数与减法', types: F3 },
  { id: 'f4', name: '下册·100以内数的认识', types: F4 },
  { id: 'f5', name: '下册·100以内数加与减（一）', types: F5 },
  { id: 'f6', name: '下册·有趣的平面图形（一）', types: F6 },
];
export const CHAP1_TYPES = chapTypes(CH1, 'm1-');
