// 运行：npm install && npm test
const assert = require('assert');
const E = require('../bazi-engine.js');
const gz = (o) => E.compute(Object.assign({ cal: 'solar', minute: 0, gender: 1, sect: 2 }, o)).gz.join(' ');

// 已知命盘
assert.strictEqual(gz({ y: 2000, m: 1, d: 1, hour: 0 }), '己卯 丙子 戊午 壬子');
assert.strictEqual(gz({ y: 1949, m: 10, d: 1, hour: 15 }), '己丑 癸酉 甲子 壬申');
// 立春换年（2024-02-04 16:27 立春）
assert.strictEqual(gz({ y: 2024, m: 2, d: 4, hour: 16, minute: 20 }).slice(0, 5), '癸卯 乙丑');
assert.strictEqual(gz({ y: 2024, m: 2, d: 4, hour: 16, minute: 30 }).slice(0, 5), '甲辰 丙寅');
// 晚子时两种口径
assert.strictEqual(gz({ y: 2023, m: 12, d: 31, hour: 23, minute: 30, sect: 2 }).split(' ')[2], '癸亥');
assert.strictEqual(gz({ y: 2023, m: 12, d: 31, hour: 23, minute: 30, sect: 1 }).split(' ')[2], '甲子');
// 农历输入与公历一致
assert.strictEqual(gz({ cal: 'lunar', y: 1990, m: 4, d: 21, hour: 14, minute: 30 }), gz({ y: 1990, m: 5, d: 15, hour: 14, minute: 30 }));
// 十神
assert.strictEqual(E.shishen('甲', '乙'), '劫财'); assert.strictEqual(E.shishen('甲', '庚'), '七杀');
assert.strictEqual(E.shishen('庚', '癸'), '伤官'); assert.strictEqual(E.shishen('丙', '乙'), '正印');
// 五虎遁、五鼠遁
assert.strictEqual(E.monthOptions('甲')[0], '丙寅'); assert.strictEqual(E.hourOptions('甲')[0], '甲子'); assert.strictEqual(E.hourOptions('戊')[0], '壬子');
// 流年干支
assert.strictEqual(E.yearGZ(2026), '丙午'); assert.strictEqual(E.yearGZ(1984), '甲子');
// 夏令时
assert.strictEqual(E.chinaDST(1990, 5, 15), true); assert.strictEqual(E.chinaDST(1990, 4, 14), false); assert.strictEqual(E.chinaDST(1992, 6, 1), false);
// 四柱反推
const c = E.fromPillars('庚午', '辛巳', '庚辰', '癸未', 2);
assert.ok(c.some((x) => x.text.startsWith('1990-05-15')));

// 结构完整性：随机 400 个命盘不抛错，分数在范围内
let seed = 7; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
for (let i = 0; i < 400; i++) {
  const ch = E.compute({ cal: 'solar', y: 1930 + rnd(95), m: 1 + rnd(12), d: 1 + rnd(28), hour: rnd(24), minute: rnd(60), gender: rnd(2), sect: 2 });
  assert.strictEqual(ch.wx.reduce((s, w) => s + w.count, 0), 8);
  assert.strictEqual(ch.xiji.good.length + ch.xiji.bad.length, 5);
  const t = E.topics(ch, 2026); assert.strictEqual(t.all.length, 90); assert.strictEqual(t.topics.length, 6);
  t.all.forEach((o) => assert.ok(o.score >= 10 && o.score <= 98));
  const ln = E.liunian(ch, 2026); assert.strictEqual(ln.months.length, 12); assert.strictEqual(ln.sections.length, 6);
}
console.log('全部通过');
