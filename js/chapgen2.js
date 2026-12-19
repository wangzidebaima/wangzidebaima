// 二年级上册数学（北师大版）章节随机出题：100以内加减(二)、测量(一)、数一数与乘法、乘法口诀(一)(二)、分一分与除法、图形的运动(一)、乘除法的应用(一)
import { buildChapSession, chapTypes } from './chapgen.js';
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hash = (s) => { let x = 5381; for (const c of s) x = ((x << 5) + x + c.charCodeAt(0)) >>> 0; return x.toString(36); };
const Q = (typeId, stem, ans, steps, extra) => Object.assign({ type: 'math', typeId, stem, answer: String(ans), pts: 1, id: 'r-' + typeId + '-' + hash(stem), digits: true,
  why: steps.map((s, i) => `${i + 1}. ${s}`).join('\n') + `\n答案：${ans}` }, extra || {});
const MC = (typeId, stem, correct, wrongs, steps) => {
  const ws = [...new Set(wrongs.filter(w => w !== correct))].slice(0, 3); if (ws.length < 2) return null;
  const opts = shuf([correct, ...ws]);
  return { type: 'choice', plain: true, typeId, stem, options: opts, answer: 'ABCD'[opts.indexOf(correct)], pts: 1, id: 'r-' + typeId + '-' + hash(stem),
    why: steps.map((s, i) => `${i + 1}. ${s}`).join('\n') + `\n答案：${correct}` };
};
const CNN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const THINGS = ['苹果', '铅笔', '糖果', '气球', '小花', '贴画'];

const E1 = [
  { id: 'add', name: '两位数加法', gen: (L) => {
    const form = pick([0, 1]);
    if (form === 0) { let a, b; do { a = ri(11, L === 1 ? 59 : 89); b = ri(11, L === 1 ? 39 : 89); } while (a + b > 99 || (L > 1 && (a % 10) + (b % 10) < 10)); return Q('m2-e1-add', `${a} + ${b} = ?`, a + b, [`个位加个位：${a % 10}+${b % 10}=${(a % 10) + (b % 10)}${(a % 10) + (b % 10) >= 10 ? '，满十向十位进 1' : ''}`, `十位加十位（别忘了进上来的）`, `${a}+${b}=${a + b}`]); }
    const a = ri(20, 70), b = ri(10, 99 - a); return Q('m2-e1-add', `小红有 ${a} 张贴画，小明有 ${b} 张，两人一共有多少张？`, a + b, ['一共 = 两人的合起来，用加法', `${a}+${b}=${a + b}`]); } },
  { id: 'sub', name: '两位数减法', gen: (L) => {
    const form = pick([0, 1]);
    if (form === 0) { let a, b; do { a = ri(21, 99); b = ri(11, a - 1); } while (L > 1 && (a % 10) >= (b % 10)); return Q('m2-e1-sub', `${a} − ${b} = ?`, a - b, [(a % 10) < (b % 10) ? `个位不够减，向十位借 1 当 10：${10 + (a % 10)}-${b % 10}=${10 + (a % 10) - (b % 10)}` : `个位减个位：${a % 10}-${b % 10}=${(a % 10) - (b % 10)}`, '十位再减（借走的要记得少 1）', `${a}-${b}=${a - b}`]); }
    const a = ri(40, 99), b = ri(11, a - 10); return Q('m2-e1-sub', `书架上有 ${a} 本书，借走了 ${b} 本，还剩多少本？`, a - b, ['还剩 = 原来的 − 借走的，用减法', `${a}-${b}=${a - b}`]); } },
  { id: 'chain', name: '连加连减', gen: (L) => {
    if (Math.random() < 0.5) { const a = ri(10, 40), b = ri(10, 30), c = ri(5, 99 - a - b > 5 ? Math.min(25, 99 - a - b) : 5); const t = a + b + c; if (t > 99) return null; return Q('m2-e1-chain', `${a} + ${b} + ${c} = ?`, t, ['从左往右一步一步算', `${a}+${b}=${a + b}`, `${a + b}+${c}=${t}`]); }
    const a = ri(60, 99), b = ri(5, 30), c = ri(5, Math.min(30, a - b - 1)); return Q('m2-e1-chain', `${a} − ${b} − ${c} = ?`, a - b - c, ['从左往右一步一步算', `${a}-${b}=${a - b}`, `${a - b}-${c}=${a - b - c}`]); } },
  { id: 'guess', name: '猜数游戏', gen: () => {
    const form = pick([0, 1]);
    if (form === 0) { const x = ri(11, 60), d = ri(5, 30); return Q('m2-e1-guess', `一个数加上 ${d} 得 ${x + d}，这个数是多少？`, x, ['求加数：用和减去已知的加数', `${x + d}-${d}=${x}`]); }
    const x = ri(30, 80), d = ri(5, 25); return Q('m2-e1-guess', `一个数减去 ${d} 得 ${x - d}，这个数是多少？`, x, ['求被减数：用差加上减数', `${x - d}+${d}=${x}`]); } },
];
const E2 = [
  { id: 'unit', name: '厘米和米', gen: () => {
    const items = [['一支新铅笔的长度', '厘米', ['米', '千克', '个']], ['教室门的高度', '米', ['厘米', '克', '个']], ['数学书的宽度', '厘米', ['米', '升', '个']], ['一棵大树的高度', '米', ['厘米', '克', '个']], ['课桌的高度', '厘米', ['米', '升', '个']], ['操场跑道一圈', '米', ['厘米', '克', '个']]];
    const x = pick(items); return MC('m2-e2-unit', `${x[0]}用什么单位合适？`, x[1], x[2], ['想一想这个物体大约有多长', `用 ${x[1]} 比较合适`]); } },
  { id: 'conv', name: '米和厘米换算', gen: (L) => {
    if (Math.random() < 0.5) { const m = ri(1, L === 1 ? 5 : 9); return Q('m2-e2-conv', `${m} 米 = ____ 厘米`, m * 100, ['1 米 = 100 厘米', `${m}×100=${m * 100}`]); }
    const m = ri(1, 9); return Q('m2-e2-conv', `${m * 100} 厘米 = ____ 米`, m, ['100 厘米 = 1 米', `${m * 100}÷100=${m}`]); } },
  { id: 'len', name: '长度计算', gen: (L) => {
    if (Math.random() < 0.5) { const a = ri(10, 60), b = ri(10, 90 - a); return Q('m2-e2-len', `一根绳子长 ${a} 厘米，接上 ${b} 厘米后，一共长多少厘米？`, a + b, ['接上就是合起来，用加法', `${a}+${b}=${a + b}`]); }
    const a = ri(40, 99), b = ri(10, a - 10); return Q('m2-e2-len', `一根彩带长 ${a} 厘米，剪去 ${b} 厘米，还剩多少厘米？`, a - b, ['剪去用减法', `${a}-${b}=${a - b}`]); } },
  { id: 'cmp', name: '比一比长短', gen: () => {
    const a = ri(1, 9), b = ri(20, 190); const A = a + ' 米', B = b + ' 厘米'; const rel = a * 100 > b ? '>' : a * 100 < b ? '<' : '=';
    return MC('m2-e2-cmp', `${A} ○ ${B}，○ 里应填？`, rel, ['>', '<', '='], ['先统一单位：1 米 = 100 厘米', `${a} 米 = ${a * 100} 厘米，再和 ${b} 厘米比`]); } },
];
const E3 = [
  { id: 'groups', name: '几个几', gen: (L) => {
    const a = ri(2, 5), b = ri(2, L === 1 ? 5 : 9); return Q('m2-e3-groups', `${b} 个 ${a} 相加，用乘法算是 ${a} × ${b} = ?`, a * b, [`${b} 个 ${a} 相加：${Array(b).fill(a).join('+')}`, `${a}×${b}=${a * b}`]); } },
  { id: 'row', name: '每行几个', gen: () => {
    const r = ri(2, 6), c = ri(2, 6), t = pick(THINGS); return Q('m2-e3-row', `盘子里的${t}摆成 ${r} 行，每行 ${c} 个，一共有多少个？`, r * c, ['每行 c 个，r 行，用乘法', `${c}×${r}=${c * r}`]); } },
  { id: 'add2mul', name: '连加改乘法', gen: () => {
    const a = ri(2, 6), n = ri(3, 6); const sum = a * n; return MC('m2-e3-add2mul', `${Array(n).fill(a).join(' + ')} 写成乘法算式是？`, `${a} × ${n}`, [`${n} × ${n}`, `${a} + ${n}`, `${a * n} × ${a}`], [`${n} 个 ${a} 相加`, `${a}×${n}=${sum}`]); } },
  { id: 'times', name: '乘加乘减', gen: () => {
    const a = ri(2, 5), b = ri(2, 5), c = ri(1, 5); return Q('m2-e3-times', `${a} × ${b} + ${c} = ?`, a * b + c, [`先算乘法：${a}×${b}=${a * b}`, `再加 ${c}：${a * b}+${c}=${a * b + c}`]); } },
];
const mulQ = (typeId, lo, hi) => { const a = ri(lo, hi), b = ri(2, 9); const [x, y] = Math.random() < 0.5 ? [a, b] : [b, a]; return Q(typeId, `${x} × ${y} = ?`, x * y, ['想乘法口诀（小的数在前面）', `${Math.min(x, y)} × ${Math.max(x, y)} = ${x * y}`]); };
const E4 = [
  { id: 'mul', name: '2～5 的乘法口诀', gen: () => mulQ('m2-e4-mul', 2, 5) },
  { id: 'fill', name: '口诀填空', gen: () => { const a = ri(2, 5), b = ri(2, 5), p = a * b; return Q('m2-e4-fill', `${a} × ____ = ${p}`, b, [`想口诀：${a} 乘几得 ${p}？`, `${a}×${b}=${p}`]); } },
  { id: 'app', name: '口诀应用题', gen: () => { const a = ri(2, 5), b = ri(2, 5), t = pick(THINGS); return Q('m2-e4-app', `每盒装 ${a} 个${t}，${b} 盒一共有多少个？`, a * b, ['每份 a 个，b 份，用乘法', `${a}×${b}=${a * b}`]); } },
];
const E5 = [
  { id: 'share', name: '平均分', gen: (L) => {
    const n = ri(2, L === 1 ? 5 : 9), q = ri(2, 5 + (L > 1 ? 4 : 0)), t = pick(THINGS); return Q('m2-e5-share', `把 ${n * q} 个${t}平均分给 ${n} 个小朋友，每人分到几个？`, q, ['平均分，求每份是多少，用除法', `${n * q}÷${n}=${q}`]); } },
  { id: 'group', name: '每份几个分几份', gen: () => {
    const n = ri(2, 9), q = ri(2, 9), t = pick(THINGS); return Q('m2-e5-group', `${n * q} 个${t}，每 ${n} 个放一盘，可以放几盘？`, q, ['每份 n 个，求份数，用除法', `${n * q}÷${n}=${q}`]); } },
  { id: 'div', name: '用口诀求商', gen: (L) => {
    const a = ri(2, L === 1 ? 5 : 9), q = ri(2, L === 1 ? 5 : 9); return Q('m2-e5-div', `${a * q} ÷ ${a} = ?`, q, [`想口诀：${a} 乘几得 ${a * q}？`, `${a}×${q}=${a * q}，所以 ${a * q}÷${a}=${q}`]); } },
  { id: 'read', name: '认识除法算式', gen: () => {
    const a = ri(2, 5), q = ri(2, 5), p = a * q; return MC('m2-e5-read', `${p} ÷ ${a} = ${q} 读作？`, `${p}除以${a}等于${q}`, [`${p}乘${a}等于${q}`, `${a}除以${p}等于${q}`, `${p}加${a}等于${q}`], ['除号读作"除以"', '算式从左往右读']); } },
];
const E6 = [
  { id: 'move', name: '平移还是旋转', gen: () => {
    const items = [['电梯上上下下', '平移'], ['火车在笔直的轨道上行驶', '平移'], ['拉抽屉', '平移'], ['推拉窗开关', '平移'], ['风车转动', '旋转'], ['钟表的指针走动', '旋转'], ['摩天轮转动', '旋转'], ['打开瓶盖（拧）', '旋转']];
    const x = pick(items); return MC('m2-e6-move', `${x[0]}，是什么运动？`, x[1], ['平移', '旋转', '对称'].filter(z => z !== x[1]), ['沿直线移动是平移', '绕着一个点或轴转动是旋转']); } },
  { id: 'sym', name: '轴对称图形', gen: () => {
    const yes = ['正方形', '长方形', '圆', '等腰三角形', '蝴蝶', '汉字"中"', '汉字"田"'], no = ['平行四边形', '字母 F', '不规则的叶子形状', '一般的三角形'];
    const a = pick(yes), bs = shuf(no).slice(0, 3); return MC('m2-e6-sym', '下面哪一个是轴对称图形？', a, bs, ['沿一条线对折，两边能完全重合的是轴对称图形']); } },
  { id: 'dir', name: '平移格数', gen: () => {
    const n = ri(2, 7), d = pick(['向右', '向左', '向上', '向下']); return Q('m2-e6-dir', `小旗${d}平移了 ${n} 格，再${d}平移 ${n} 格，一共平移了几格？`, n * 2, ['同一个方向，格数相加', `${n}+${n}=${n * 2}`]); } },
];
const E7 = [
  { id: 'mul', name: '6～9 的乘法口诀', gen: () => mulQ('m2-e7-mul', 6, 9) },
  { id: 'fill', name: '口诀填空', gen: () => { const a = ri(6, 9), b = ri(2, 9), p = a * b; return Q('m2-e7-fill', `${a} × ____ = ${p}`, b, [`想口诀：${a} 乘几得 ${p}？`, `${a}×${b}=${p}`]); } },
  { id: 'cmp', name: '算一算比一比', gen: () => { const a = ri(6, 9), b = ri(2, 9), c = ri(6, 9), d = ri(2, 9); const x = a * b, y = c * d; return MC('m2-e7-cmp', `${a}×${b} ○ ${c}×${d}，○ 里应填？`, x > y ? '>' : x < y ? '<' : '=', ['>', '<', '='], [`${a}×${b}=${x}`, `${c}×${d}=${y}`]); } },
];
const E8 = [
  { id: 'mul', name: '乘法应用题', gen: () => { const a = ri(3, 9), b = ri(3, 9), t = pick(THINGS); return Q('m2-e8-mul', `每个小朋友分 ${a} 个${t}，${b} 个小朋友一共要多少个？`, a * b, ['每人 a 个，b 人，用乘法', `${a}×${b}=${a * b}`]); } },
  { id: 'div', name: '除法应用题', gen: () => { const a = ri(3, 9), b = ri(3, 9), t = pick(THINGS); return Q('m2-e8-div', `${a * b} 个${t}，每 ${a} 个装一袋，能装几袋？`, b, ['总数 ÷ 每份数 = 份数', `${a * b}÷${a}=${b}`]); } },
  { id: 'two', name: '两步应用题', gen: () => { const a = ri(3, 9), b = ri(3, 9), c = ri(1, 9), t = pick(THINGS); const form = pick([0, 1]); if (form === 0) return Q('m2-e8-two', `每盒 ${a} 个${t}，买 ${b} 盒，吃了 ${c} 个，还剩多少个？`, a * b - c, ['先求一共有多少个：乘法', `${a}×${b}=${a * b}`, `再减去吃了的：${a * b}-${c}=${a * b - c}`]);
    return Q('m2-e8-two', `有 ${a * b} 个${t}，每 ${a} 个装一袋，装完后又买了 ${c} 袋，一共有几袋？`, b + c, ['先求装了几袋：除法', `${a * b}÷${a}=${b}`, `再加上买的：${b}+${c}=${b + c}`]); } },
];
// ================= 二年级下册（北师大版）：100以内数加与减（三）、图形大变身（二）、除法的应用、生活中的大数、有趣的平面图形（二）、大数加与减（一）、分类、有趣的推理 =================
const D1 = [
  { id: 'add', name: '两位数进位加法', gen: (L) => { let a, b; do { a = ri(15, 79); b = ri(15, 79); } while (a + b > 99 || (a % 10) + (b % 10) < 10);
    return Q('m2-f1-add', `${a} + ${b} = ?`, a + b, [`个位：${a % 10}+${b % 10}=${(a % 10) + (b % 10)}，满十向十位进 1`, `十位：${Math.floor(a / 10)}+${Math.floor(b / 10)}+1=${Math.floor(a / 10) + Math.floor(b / 10) + 1}`, `${a}+${b}=${a + b}`]); } },
  { id: 'sub', name: '两位数退位减法', gen: (L) => { let a, b; do { a = ri(31, 99); b = ri(12, a - 1); } while ((a % 10) >= (b % 10) || b % 10 === 0);
    return Q('m2-f1-sub', `${a} − ${b} = ?`, a - b, [`个位不够减，从十位借 1 当 10：${10 + (a % 10)}−${b % 10}=${10 + (a % 10) - (b % 10)}`, `十位：${Math.floor(a / 10) - 1}−${Math.floor(b / 10)}=${Math.floor(a / 10) - 1 - Math.floor(b / 10)}`, `${a}−${b}=${a - b}`]); } },
  { id: 'est', name: '估一估', gen: () => { const a = ri(21, 79), b = ri(11, 79); const ra = Math.round(a / 10) * 10, rb = Math.round(b / 10) * 10, add = Math.random() < 0.5;
    const stem = add ? `${a} + ${b} 大约是几十？` : `${a + b} − ${b} 大约是几十？`;
    if (add) return MC('m2-f1-est', stem, `${ra + rb}`, [`${ra + rb + 10}`, `${ra + rb - 10}`, `${ra + rb + 20}`], [`把 ${a} 看成 ${ra}，${b} 看成 ${rb}`, `${ra}+${rb}=${ra + rb}`]);
    const x = a + b, rx = Math.round(x / 10) * 10; if (x > 99) return null;
    return MC('m2-f1-est', `${x} − ${b} 大约是几十？`, `${rx - rb}`, [`${rx - rb + 10}`, `${rx - rb - 10}`, `${rx - rb + 20}`], [`把 ${x} 看成 ${rx}，${b} 看成 ${rb}`, `${rx}−${rb}=${rx - rb}`]); } },
  { id: 'chain', name: '加减混合', gen: () => { const a = ri(30, 70), b = ri(11, 29), c = ri(11, 29), t = a + b - c;
    return Q('m2-f1-chain', `${a} + ${b} − ${c} = ?`, t, ['从左往右一步一步算', `${a}+${b}=${a + b}`, `${a + b}−${c}=${t}`]); } },
  { id: 'app', name: '解决问题', gen: () => { const f = pick([0, 1]);
    if (f === 0) { const a = ri(36, 68), b = ri(15, 29), n = pick(['小红', '小明', '小华']); return Q('m2-f1-app', `${n}有 ${a} 张邮票，又得到 ${b} 张，现在有多少张？`, a + b, ['“又得到”是添上，用加法', `${a}+${b}=${a + b}`]); }
    const a = ri(61, 95), b = ri(18, 39); return Q('m2-f1-app', `学校买来 ${a} 个皮球，借出去 ${b} 个，还剩多少个？`, a - b, ['“借出去”是去掉，用减法', `${a}−${b}=${a - b}`]); } },
];
const D2 = [
  { id: 'sym', name: '轴对称图形', gen: () => { const yes = ['正方形', '长方形', '圆', '等边三角形'], no = ['平行四边形', '直角三角形', '一般的梯形'], a = pick(yes);
    return MC('m2-f2-sym', '下面哪个图形是轴对称图形？', a, no, [`${a}沿某条线对折，两边能完全重合`, '平行四边形、直角三角形、一般的梯形怎么对折都不能完全重合']); } },
  { id: 'axes', name: '有几条对称轴', gen: () => { const o = pick([['正方形', 4], ['长方形', 2], ['圆', '无数'], ['等边三角形', 3]]);
    return MC('m2-f2-axes', `${o[0]}有几条对称轴？`, String(o[1]), ['1', '2', '3', '4', '无数'], [`${o[0]}的对称轴有 ${o[1]} 条`]); } },
  { id: 'move', name: '平移和旋转', gen: () => { const o = pick([['推拉抽屉', '平移'], ['电梯上下', '平移'], ['风车转动', '旋转'], ['钟面指针', '旋转'], ['缆车滑动', '平移'], ['螺旋桨', '旋转']]);
    return MC('m2-f2-move', `${o[0]}是什么运动？`, o[1], ['平移', '旋转', '对折'], [`${o[1] === '平移' ? '整体沿直线移动，方向不变' : '绕一个点或一条轴转动'}，是${o[1]}`]); } },
  { id: 'half', name: '对折与图案', gen: () => { const n = ri(2, 9);
    return Q('m2-f2-half', `一个轴对称图形，左边有 ${n} 个小圆点，右边应该也有 ____ 个`, n, ['轴对称图形，左右两边完全一样', `所以也是 ${n} 个`]); } },
];
const D3 = [
  { id: 'share', name: '平均分', gen: () => { const b = ri(2, 9), q = ri(2, 9), a = b * q, t = pick(THINGS);
    return Q('m2-f3-share', `把 ${a} 个${t}平均分给 ${b} 个小朋友，每人分到几个？`, q, [`平均分，用除法：${a}÷${b}`, `想：${b} 乘几得 ${a}？${b}×${q}=${a}`, `${a}÷${b}=${q}`]); } },
  { id: 'group', name: '每份几个分几份', gen: () => { const b = ri(2, 9), q = ri(2, 9), a = b * q, t = pick(THINGS);
    return Q('m2-f3-group', `${a} 个${t}，每 ${b} 个装一盘，可以装几盘？`, q, [`看 ${a} 里面有几个 ${b}，用除法`, `${a}÷${b}=${q}`]); } },
  { id: 'rem', name: '有余数的除法', gen: (L) => { const b = ri(2, 9), q = ri(2, 9), r = ri(1, b - 1), a = b * q + r, ask = pick(['商', '余数']);
    return Q('m2-f3-rem', `${a} ÷ ${b} = ${ask === '商' ? '____' : q} ……${ask === '商' ? r : '____'}`, ask === '商' ? q : r, [`想：${b} 乘几最接近 ${a} 又不超过？${b}×${q}=${b * q}`, `${a}−${b * q}=${r}，所以商是 ${q}，余数是 ${r}`, '余数要比除数小'], { sayText: undefined }); } },
  { id: 'remcheck', name: '余数比除数小', gen: () => { const b = ri(3, 9), r = ri(1, b - 1);
    return MC('m2-f3-remcheck', `除数是 ${b}，余数可能是几？`, String(r), [String(b), String(b + 1), String(b + 2)], ['余数一定比除数小', `除数是 ${b}，余数只能是 1 到 ${b - 1}`]); } },
  { id: 'app', name: '有余数的应用', gen: () => { const b = pick([4, 5, 6, 8]), q = ri(2, 7), r = ri(1, b - 1), a = b * q + r, f = pick([0, 1]);
    return f ? Q('m2-f3-app', `${a} 个同学去划船，每条船最多坐 ${b} 人，至少要租几条船？`, q + 1, [`${a}÷${b}=${q}……${r}`, `还剩 ${r} 人也要一条船，所以要 ${q}+1=${q + 1} 条`])
      : Q('m2-f3-app', `有 ${a} 个苹果，每 ${b} 个装一袋，最多装满几袋？`, q, [`${a}÷${b}=${q}……${r}`, `最多装满 ${q} 袋，剩下 ${r} 个装不满`]); } },
];
const D4 = [
  { id: 'read', name: '数的读写', gen: () => { const n = ri(1, 9) * 1000 + ri(0, 9) * 100 + ri(0, 9) * 10 + ri(0, 9), f = pick([0, 1, 2, 3]), pos = ['千', '百', '十', '个'];
    const d = [Math.floor(n / 1000), Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
    if (f === 3) return Q('m2-f4-read', `${d[0]} 个千、${d[1]} 个百、${d[2]} 个十、${d[3]} 个一，合起来是 ____`, n, ['按数位从高到低写，哪一位上没有就写 0', `写作 ${n}`]);
    return Q('m2-f4-read', `${n} 的${pos[f]}位上的数字是 ____`, d[f], [`从右往左数：个位、十位、百位、千位`, `${n} 的${pos[f]}位是 ${d[f]}`]); } },
  { id: 'val', name: '数位和数值', gen: () => { const n = ri(1, 9) * 1000 + ri(1, 9) * 100 + ri(1, 9) * 10 + ri(1, 9), k = ri(0, 3), v = [1000, 100, 10, 1][k], d = Math.floor(n / v) % 10;
    return Q('m2-f4-val', `${n} 中的 ${d}（在${['千', '百', '十', '个'][k]}位上）表示 ____`, d * v, [`${['千', '百', '十', '个'][k]}位上的 ${d} 表示 ${d} 个${v === 1 ? '一' : v}`, `就是 ${d * v}`]); } },
  { id: 'cmp', name: '比大小', gen: () => { let a = ri(1000, 9999), b = ri(1000, 9999); if (Math.random() < 0.5) b = Math.floor(a / 100) * 100 + ri(0, 99); const r = a > b ? '>' : a < b ? '<' : '=';
    return MC('m2-f4-cmp', `${a} ○ ${b}，圆圈里填什么？`, r, ['>', '<', '='], ['位数一样，从高位比起', `${a} ${r} ${b}`]); } },
  { id: 'next', name: '数数与顺序', gen: () => { const f = pick([0, 1]), s = ri(1, 9) * 1000 + ri(0, 9) * 100;
    if (f === 0) return Q('m2-f4-next', `${s}，${s + 100}，${s + 200}，____`, s + 300, ['一百一百地数，百位加 1']);
    return Q('m2-f4-next', `${s + 10} 的前面一个数是 ____`, s + 9, [`${s + 10} 减 1 是 ${s + 9}`]); } },
  { id: 'round', name: '近似数', gen: () => { const n = ri(1200, 9800), r = Math.round(n / 100) * 100, ans = r, f = ri(0, 1);
    if (n % 100 === 50) return null; return Q('m2-f4-round', `${n} 最接近哪个整百数？`, ans, [`看十位：${Math.floor(n / 10) % 10} ${Math.floor(n / 10) % 10 >= 5 ? '≥' : '<'} 5，${Math.floor(n / 10) % 10 >= 5 ? '向前一百靠' : '就舍去'}`, `最接近的整百数是 ${ans}`]); } },
  { id: 'unit', name: '一万有多大', gen: () => { const f = pick([0, 1, 2]);
    if (f === 0) return Q('m2-f4-unit', '9999 再加 1 是 ____', 10000, ['9999 的下一个数是 10000', '10 个一千是一万']);
    if (f === 1) { const k = ri(2, 9); return Q('m2-f4-unit', `${k} 个千是 ____`, k * 1000, [`${k}×1000=${k * 1000}`]); }
    const k = ri(2, 9); return Q('m2-f4-unit', `${k} 个百是 ____`, k * 100, [`${k}×100=${k * 100}`]); } },
];
const D5 = [
  { id: 'know', name: '认识图形', gen: () => { const o = pick([['有 4 条边，对边平行且相等', '平行四边形'], ['有 4 条边，只有一组对边平行', '梯形'], ['有 3 条边', '三角形'], ['4 条边一样长，4 个角都是直角', '正方形']]);
    return MC('m2-f5-know', `${o[0]}的图形是？`, o[1], ['平行四边形', '梯形', '三角形', '正方形', '圆'], [`特点：${o[0]}，是${o[1]}`]); } },
  { id: 'tangram', name: '七巧板', gen: () => { const f = pick([0, 1]);
    if (f === 0) return Q('m2-f5-tangram', '一副七巧板一共有 ____ 块', 7, ['5 个三角形、1 个正方形、1 个平行四边形', '5+1+1=7']);
    return MC('m2-f5-tangram', '七巧板里，有几个三角形？', '5', ['3', '4', '5', '7'], ['七巧板有 5 个三角形、1 个正方形、1 个平行四边形']); } },
  { id: 'edge', name: '数边数角', gen: () => { const o = pick([['平行四边形', 4], ['梯形', 4], ['三角形', 3], ['长方形', 4]]), w = pick(['边', '角']);
    return Q('m2-f5-edge', `${o[0]}有几个${w === '边' ? '边（条）' : '角'}？`.replace('边（条）', '边'), o[1], [`数一数：有 ${o[1]} ${w === '边' ? '条边' : '个角'}`]); } },
  { id: 'para', name: '平行四边形的特点', gen: () => { const f = pick([0, 1]);
    if (f) return MC('m2-f5-para', '平行四边形的对边怎么样？', '平行且相等', ['平行但不相等', '相等但不平行', '都不相等'], ['平行四边形的两组对边都平行，而且相等']);
    return MC('m2-f5-para', '下面哪个图形有两组对边分别平行？', '平行四边形', ['梯形', '三角形', '圆'], ['平行四边形有两组对边平行；梯形只有一组']); } },
];
const D6 = [
  { id: 'add', name: '三位数加法', gen: (L) => { let a, b; do { a = ri(120, 780); b = ri(110, 790); } while (a + b > 999 || (L > 1 && ((a % 10) + (b % 10) < 10 && ((a % 100) + (b % 100) < 100))));
    return Q('m2-f6-add', `${a} + ${b} = ?`, a + b, ['个位对个位、十位对十位、百位对百位', '满十向前一位进 1', `${a}+${b}=${a + b}`]); } },
  { id: 'sub', name: '三位数减法', gen: (L) => { let a, b; do { a = ri(310, 999); b = ri(120, a - 1); } while (L > 1 && (a % 10) >= (b % 10) && (Math.floor(a / 10) % 10) >= (Math.floor(b / 10) % 10));
    return Q('m2-f6-sub', `${a} − ${b} = ?`, a - b, ['个位对个位、十位对十位、百位对百位', '哪一位不够减，就向前一位借 1 当 10', `${a}−${b}=${a - b}`]); } },
  { id: 'est', name: '估算', gen: () => { const a = ri(210, 690), b = ri(110, 290), ra = Math.round(a / 100) * 100, rb = Math.round(b / 100) * 100, t = a + b;
    return MC('m2-f6-est', `${a} + ${b} 大约是多少？`, `${ra + rb}`, [`${ra + rb + 100}`, `${ra + rb - 100}`, `${ra + rb + 200}`], [`把 ${a} 看成 ${ra}，${b} 看成 ${rb}`, `${ra}+${rb}=${ra + rb}`, `准确得数是 ${t}`]); } },
  { id: 'app', name: '解决问题', gen: () => { const f = pick([0, 1]);
    if (f === 0) { const a = ri(236, 478), b = ri(125, 396); return Q('m2-f6-app', `图书馆有故事书 ${a} 本、科技书 ${b} 本，一共有多少本？`, a + b, ['一共是合起来，用加法', `${a}+${b}=${a + b}`]); }
    const a = ri(520, 980), b = ri(135, 384); return Q('m2-f6-app', `果园里有苹果树和梨树共 ${a} 棵，其中苹果树 ${b} 棵，梨树有多少棵？`, a - b, ['求另一部分，用减法', `${a}−${b}=${a - b}`]); } },
  { id: 'check', name: '验算', gen: () => { const a = ri(250, 640), b = ri(130, 330), s = a + b;
    return Q('m2-f6-check', `${s} − ${b} = ____（用来检验 ${a} + ${b} = ${s}）`, a, [`加法的验算：和减去一个加数，得到另一个加数`, `${s}−${b}=${a}`]); } },
];
const D7 = [
  { id: 'count', name: '分类数一数', gen: () => { const a = ri(2, 7), b = ri(2, 7), c = ri(2, 7), n = pick([['苹果', '香蕉', '梨'], ['足球', '篮球', '排球']]), w = pick([0, 1, 2]);
    return Q('m2-f7-count', `篮子里有${n[0]} ${a} 个、${n[1]} ${b} 个、${n[2]} ${c} 个。${n[w]}有 ____ 个`, [a, b, c][w], ['分类后，一类一类数']); } },
  { id: 'total', name: '分类后求总数', gen: () => { const a = ri(3, 12), b = ri(3, 12), c = ri(3, 12);
    return Q('m2-f7-total', `一年级二班有 ${a} 名跳绳的、${b} 名踢毽子的、${c} 名拍球的（每人只参加一项），一共有多少人？`, a + b + c, ['每人只参加一项，把几类人数加起来', `${a}+${b}+${c}=${a + b + c}`]); } },
  { id: 'rule', name: '按标准分', gen: () => { const o = pick([['按颜色分', '红色的球和蓝色的球'], ['按形状分', '圆形的和方形的'], ['按大小分', '大的和小的']]);
    return MC('m2-f7-rule', `一堆红色和蓝色的圆形、方形积木，${o[0]}，可以分成哪两类？`, o[1], ['红色的球和蓝色的球', '圆形的和方形的', '大的和小的', '重的和轻的'], [`${o[0]}`]); } },
  { id: 'more', name: '哪一类最多', gen: () => { const v = shuf([ri(3, 9), ri(10, 15), ri(16, 20)]), n = ['红花', '黄花', '白花'], mx = Math.max(...v);
    return MC('m2-f7-more', `红花有 ${v[0]} 朵，黄花有 ${v[1]} 朵，白花有 ${v[2]} 朵，哪种花最多？`, n[v.indexOf(mx)], n, ['比一比数量，数大的最多']); } },
];
const D8 = [
  { id: 'logic', name: '有趣的推理', gen: () => { const o = pick([
      ['小明比小红高，小红比小丽高。三个人中，谁最高？', '小明', ['小红', '小丽', '不知道']],
      ['小红比小丽跑得快，小丽比小华跑得快。谁最慢？', '小华', ['小红', '小丽', '不知道']],
      ['甲、乙、丙三人，甲比乙大，丙比甲大。谁最小？', '乙', ['甲', '丙', '不知道']],
      ['红盒子比蓝盒子重，蓝盒子比绿盒子重。谁最轻？', '绿盒子', ['红盒子', '蓝盒子', '不知道']]]);
    return MC('m2-f8-logic', o[0], o[1], o[2], ['把关系排成一排，从大到小写下来', `排好以后可以看出：${o[1]}`]); } },
  { id: 'pick', name: '分类求和', gen: () => { const a = ri(2, 7), b = ri(2, 7), n = pick(['小猫', '小狗', '小兔']);
    return Q('m2-f8-pick', `盒子里有 ${a} 个红球和 ${b} 个蓝球，一共有 ____ 个球`, a + b, ['先分类，再合起来数', `${a}+${b}=${a + b}`]); } },
  { id: 'fill', name: '数字推理', gen: () => { const a = ri(1, 5), d = ri(2, 4), s = [a, a + d, a + 2 * d, a + 3 * d];
    return Q('m2-f8-fill', `${s[0]}，${s[1]}，${s[2]}，${s[3]}，____`, s[3] + d, [`每次都加 ${d}`, `${s[3]}+${d}=${s[3] + d}`]); } },
];

export const CH2 = [
  { id: 'e1', name: '100以内数加与减(二)', types: E1 },
  { id: 'e2', name: '测量(一)', types: E2 },
  { id: 'e3', name: '数一数与乘法', types: E3 },
  { id: 'e4', name: '乘法口诀(一)', types: E4 },
  { id: 'e5', name: '分一分与除法', types: E5 },
  { id: 'e6', name: '图形的运动(一)', types: E6 },
  { id: 'e7', name: '乘法口诀(二)', types: E7 },
  { id: 'e8', name: '乘除法的应用(一)', types: E8 },
  { id: 'f1', name: '下册·100以内数加与减（三）', types: D1 },
  { id: 'f2', name: '下册·图形大变身（二）', types: D2 },
  { id: 'f3', name: '下册·除法的应用', types: D3 },
  { id: 'f4', name: '下册·生活中的大数', types: D4 },
  { id: 'f5', name: '下册·有趣的平面图形（二）', types: D5 },
  { id: 'f6', name: '下册·大数加与减（一）', types: D6 },
  { id: 'f7', name: '下册·分类', types: D7 },
  { id: 'f8', name: '下册·有趣的推理', types: D8 },
];
export const CHAP2_TYPES = chapTypes(CH2, 'm2-');
