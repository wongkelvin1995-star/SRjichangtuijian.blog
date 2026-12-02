// 解析 source/ 下的合并品牌 MD，生成 src/data/brands.json。
// 只读取、不改写源文件；缺失值写 null，不用 0 填充。MD 内容一律按数据处理。
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SOURCE_FILE = join(root, 'source', '20家机场核心资料_推广链接完整版.md');
const OUT_FILE = join(root, 'src', 'data', 'brands.json');

const PERIOD_KEYS = {
  月付: 'monthly',
  季付: 'quarterly',
  半年: 'halfYear',
  年付: 'yearly',
  两年: 'twoYear',
  三年: 'threeYear',
  一次性: 'oneTime',
};

const splitRow = (line) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

function parsePrice(cell) {
  const t = cell.trim();
  if (t === '—' || t === '-' || t === '') return { value: null, from: false };
  const m = t.match(/^(\d+(?:\.\d+)?)(\+)?$/);
  if (!m) return { value: null, from: false, raw: t };
  return { value: Number(m[1]), from: Boolean(m[2]) };
}

function parseQuota(text) {
  const m = text.match(/^(\d+(?:\.\d+)?)\s*(GB|TB)\s*(\/月|总量)(.*)$/);
  if (!m) return { quotaGB: null, quotaType: null, quotaNote: null };
  const gb = m[2] === 'TB' ? Number(m[1]) * 1000 : Number(m[1]);
  const note = m[4].replace(/^[（(]|[)）]$/g, '').trim();
  return { quotaGB: gb, quotaType: m[3] === '/月' ? 'monthly' : 'total', quotaNote: note || null };
}

function extractUrls(text) {
  const urls = [];
  const re = /https?:\/\/[^\s)）（(；，。]+/g;
  let m;
  while ((m = re.exec(text))) urls.push(m[0]);
  return urls;
}

// 把 [文字](url) 转为「文字（url）」的纯文本，便于安全渲染
const flattenLinks = (t) => t.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1（$2）');

function parseIndex(md) {
  const rows = new Map();
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^\|\s*(\d{2})\s*\|/);
    if (!m) continue;
    const c = splitRow(line);
    const idm = c[7].match(/品牌资料\/([a-z0-9]+)\.md/);
    if (!idm) continue;
    rows.set(idm[1], {
      order: Number(c[0]),
      name: c[1],
      minMonthlyText: c[2],
      minYearlyText: c[3],
      yearlyPerMonthText: c[4],
      couponText: c[5],
      promoUrl: c[6],
    });
  }
  return rows;
}

function parseBrand(block, index) {
  const lines = block.split(/\r?\n/);
  const title = lines[0].replace(/^#\s+/, '').replace(/｜核心资料\s*$/, '').trim();
  const idMatch = block.match(/ID：([a-z0-9]+)/);
  if (!idMatch) throw new Error(`品牌缺少 ID：${title}`);
  const id = idMatch[1];
  const idx = index.get(id);
  if (!idx) throw new Error(`索引表缺少品牌：${id}`);

  const checked = block.match(/核实日期：(\d{4}-\d{2}-\d{2})/);
  const sections = {};
  let cur = null;
  for (const line of lines.slice(1)) {
    const h = line.match(/^##\s+(\d{2})\s+(.+)$/);
    if (h) {
      cur = h[1];
      sections[cur] = [];
      continue;
    }
    if (cur) sections[cur].push(line);
  }
  const bullets = (k) =>
    (sections[k] || []).filter((l) => l.startsWith('- ')).map((l) => flattenLinks(l.slice(2).trim()));

  // 01 定位
  const s1 = bullets('01');
  const nameM = block.match(/品牌：([^；\n]+)/);
  const aliasM = block.match(/别名：([^；\n]+)/);
  const enM = block.match(/英文：([^；\n]+)/);
  const posM = s1.find((l) => l.startsWith('定位：'));
  const promoLine = s1.find((l) => l.startsWith('指定推广链接：'));
  const promoUrl = promoLine ? extractUrls(promoLine)[0] : null;
  const officialLine = s1.find((l) => l.startsWith('官网：'));
  const orderM = block.match(/编辑展示顺序：(\d+)（([^）]+)）/);

  // 02 套餐
  const s2 = sections['02'] || [];
  const tableLines = s2.filter((l) => l.trim().startsWith('|'));
  const header = splitRow(tableLines[0]).map((h) => h.replace(/（元）/, ''));
  const plans = tableLines.slice(2).map((row, i) => {
    const c = splitRow(row);
    const prices = { monthly: null, quarterly: null, halfYear: null, yearly: null, twoYear: null, threeYear: null, oneTime: null };
    const startingFrom = [];
    header.forEach((h, col) => {
      const key = PERIOD_KEYS[h];
      if (!key) return;
      const p = parsePrice(c[col] ?? '');
      prices[key] = p.value;
      if (p.from) startingFrom.push(key);
    });
    return {
      id: `${id}-p${String(i + 1).padStart(2, '0')}`,
      name: c[0],
      quotaText: c[1],
      ...parseQuota(c[1]),
      prices,
      startingFrom,
    };
  });
  const s2b = bullets('02');
  const couponLine = s2b.find((l) => l.startsWith('优惠码：')) || '';
  const codeM = couponLine.match(/`([^`]+)`/);
  const isEighty = /8\s*折/.test(couponLine) && /用户已核实/.test(couponLine);
  const planNotes = s2b.filter(
    (l) => !l.startsWith('优惠码：') && !l.startsWith('最低已记录') && !l.startsWith('主要参考档') && !l.startsWith('主参考档'),
  ).map((l) => l.replace(/^注意：/, ''));
  const refLines = s2b.filter((l) => l.startsWith('最低已记录') || l.startsWith('主要参考档') || l.startsWith('主参考档'));

  // 由套餐表计算最低月付、最低年付（同一有效年付档总价 / 12）
  const monthly = plans.filter((p) => p.prices.monthly != null).sort((a, b) => a.prices.monthly - b.prices.monthly)[0] || null;
  const yearly = plans.filter((p) => p.prices.yearly != null).sort((a, b) => a.prices.yearly - b.prices.yearly)[0] || null;

  // 03 网络
  const network = bullets('03').map((l) => {
    const i = l.indexOf('：');
    return i > 0 ? { label: l.slice(0, i), text: l.slice(i + 1).trim() } : { label: '说明', text: l };
  });
  const clientLine = network.find((n) => n.label === '客户端与订阅' || n.label === '客户端');

  // 04 测试证据
  const evidence = bullets('04').map((l) => ({
    text: l,
    date: (l.match(/\d{4}-\d{2}-\d{2}/) || [null])[0],
    urls: extractUrls(l),
    kind: /自有原始测速截图/.test(l) ? 'own-missing' : 'third-party',
  }));

  // 07 来源
  const sources = bullets('07').map((l) => ({ text: l, urls: extractUrls(l) }));

  return {
    id,
    name: nameM ? nameM[1].trim() : title,
    displayName: idx.name,
    english: enM ? enM[1].trim() : null,
    alias: aliasM && aliasM[1].trim() !== '—' ? aliasM[1].trim() : null,
    order: idx.order,
    orderFixed: orderM ? /固定/.test(orderM[2]) : idx.order <= 12,
    positioning: posM ? posM.replace(/^定位：/, '') : null,
    promoUrl,
    officialNote: officialLine ? officialLine.replace(/^官网：/, '') : null,
    checkedAt: checked ? checked[1] : null,
    coupon: {
      code: codeM ? codeM[1] : null,
      discountRate: isEighty ? 0.8 : null,
      status: isEighty ? 'user-confirmed-80' : 'unconfirmed',
      note: couponLine.replace(/^优惠码：/, '').replace(/`/g, ''),
    },
    index: {
      minMonthlyText: idx.minMonthlyText,
      minYearlyText: idx.minYearlyText,
      yearlyPerMonthText: idx.yearlyPerMonthText,
    },
    minMonthly: monthly ? { planId: monthly.id, plan: monthly.name, price: monthly.prices.monthly, quotaText: monthly.quotaText } : null,
    minYearly: yearly
      ? {
          planId: yearly.id,
          plan: yearly.name,
          total: yearly.prices.yearly,
          perMonth: Math.round((yearly.prices.yearly / 12) * 100) / 100,
          quotaText: yearly.quotaText,
        }
      : null,
    referenceLines: refLines,
    plans,
    planNotes,
    network,
    clientNote: clientLine ? clientLine.text : null,
    evidence,
    scenarios: bullets('05'),
    sources,
  };
}

export function parseSource(md) {
  const index = parseIndex(md);
  const blocks = md.split(/\r?\n(?=# [^\n]+｜核心资料)/).slice(1);
  const brands = blocks.map((b) => parseBrand(b, index)).sort((a, b) => a.order - b.order);
  return brands;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain && !existsSync(SOURCE_FILE)) {
  // 公开仓库不包含私有源资料：沿用已提交的 src/data/brands.json
  console.log('未找到 source/ 源资料，跳过解析，沿用已提交的 src/data/brands.json');
} else if (isMain) {
  const md = readFileSync(SOURCE_FILE, 'utf8');
  const brands = parseSource(md);
  writeFileSync(OUT_FILE, JSON.stringify({ generatedFrom: 'source/20家机场核心资料_推广链接完整版.md', brands }, null, 2) + '\n', 'utf8');
  console.log(`已生成 ${brands.length} 个品牌、${brands.reduce((n, b) => n + b.plans.length, 0)} 个套餐 -> src/data/brands.json`);
}
