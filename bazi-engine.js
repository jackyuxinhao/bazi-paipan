/*!
 * bazi-engine.js — 八字排盘与流年推演引擎
 * MIT License. 历法（节气、干支、起运）由 lunar-javascript (MIT, 6tail) 提供。
 * 本文件只做两件事：把历法结果整理成命盘数据；按公开写明的规则做程式化推演。
 * 所有权重与规则集中在本文件顶部，便于审阅和修改。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('lunar-javascript'));
  else root.BaziEngine = factory(root);
})(typeof self !== 'undefined' ? self : this, function (L) {
  'use strict';
  var Solar = L.Solar, Lunar = L.Lunar, LunarYear = L.LunarYear, LunarMonth = L.LunarMonth;

  /* ───────── 基础表 ───────── */
  var GAN = '甲乙丙丁戊己庚辛壬癸'.split('');
  var ZHI = '子丑寅卯辰巳午未申酉戌亥'.split('');
  var WX = ['木', '火', '土', '金', '水'];
  var GAN_WX = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
  var ZHI_WX = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
  var HIDE = { 子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙庚戊', 午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲' };
  var HIDE_W = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1] };          // 本气/中气/余气权重
  var PILLAR_W = { gan: [10, 10, 0, 10], zhi: [10, 30, 15, 12] };        // 年月日时；日干为自身不计入扶抑，月令权重最大
  var JIAZI = []; for (var i = 0; i < 60; i++) JIAZI.push(GAN[i % 10] + ZHI[i % 12]);
  var SHISHEN = [['比肩', '劫财'], ['食神', '伤官'], ['偏财', '正财'], ['七杀', '正官'], ['偏印', '正印']];
  var CLS = ['比劫', '食伤', '财星', '官杀', '印星'];
  var LIUHE = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
  var HAI = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
  var XING = ['寅巳', '巳申', '申寅', '丑戌', '戌未', '未丑', '子卯', '卯子'];
  var ZIXING = '辰午酉亥';
  var SANHE = [['申', '子', '辰', '水'], ['亥', '卯', '未', '木'], ['寅', '午', '戌', '火'], ['巳', '酉', '丑', '金']];
  var SANHUI = [['寅', '卯', '辰', '木'], ['巳', '午', '未', '火'], ['申', '酉', '戌', '金'], ['亥', '子', '丑', '水']];
  var GAN_HE = { 甲: ['己', '土'], 己: ['甲', '土'], 乙: ['庚', '金'], 庚: ['乙', '金'], 丙: ['辛', '水'], 辛: ['丙', '水'], 丁: ['壬', '木'], 壬: ['丁', '木'], 戊: ['癸', '火'], 癸: ['戊', '火'] };
  var GAN_CHONG = { 甲: '庚', 庚: '甲', 乙: '辛', 辛: '乙', 丙: '壬', 壬: '丙', 丁: '癸', 癸: '丁' };
  var PILLAR_NAME = ['年', '月', '日', '时'];
  var GONG = ['祖上与早年', '父母与事业环境', '自身与配偶', '子女与晚年'];

  /* 神煞（取常用、口径较统一的几种） */
  var TIANYI = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '午寅' };
  var WENCHANG = { 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
  var LU = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
  var YANGREN = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };
  function sanheGroup(z) { for (var i = 0; i < 4; i++) if (SANHE[i].indexOf(z) >= 0 && SANHE[i].indexOf(z) < 3) return i; return -1; }
  var TAOHUA = ['酉', '子', '卯', '午'], YIMA = ['寅', '巳', '申', '亥'], HUAGAI = ['辰', '未', '戌', '丑'], JIANGXING = ['子', '卯', '午', '酉'];

  var ORGAN = { 木: '肝胆、筋骨与眼目', 火: '心血管、睡眠与情绪', 土: '脾胃与消化', 金: '肺、呼吸道与皮肤', 水: '肾、泌尿与生殖系统' };
  var INDUSTRY = {
    木: '教育培训、文化出版、设计、医药健康、农林园艺、家具与纸品',
    火: '互联网与电子、能源电力、传媒广告、餐饮、美业、照明与光学',
    土: '房地产与建筑、农业与食品、仓储、咨询中介、行政管理、矿产建材',
    金: '金融、法律、机械与汽车、精密制造、五金、军警与安保、审计',
    水: '贸易与物流、航运、旅游、水产与饮品、传播流通、咨询研究'
  };
  var DIRECTION = { 木: '东方', 火: '南方', 土: '本地或中部', 金: '西方', 水: '北方' };

  /* ───────── 基础函数 ───────── */
  function wxIdx(w) { return WX.indexOf(w); }
  function sheng(w) { return WX[(wxIdx(w) + 1) % 5]; }        // w 所生
  function ke(w) { return WX[(wxIdx(w) + 2) % 5]; }            // w 所克
  function shengBy(w) { return WX[(wxIdx(w) + 4) % 5]; }       // 生 w 者
  function keBy(w) { return WX[(wxIdx(w) + 3) % 5]; }          // 克 w 者
  function clsOf(dayWx, w) { return (wxIdx(w) - wxIdx(dayWx) + 5) % 5; }
  function shishen(dayGan, gan) {
    var c = clsOf(GAN_WX[dayGan], GAN_WX[gan]);
    var same = GAN.indexOf(dayGan) % 2 === GAN.indexOf(gan) % 2;
    return SHISHEN[c][same ? 0 : 1];
  }
  function hideOf(zhi) { var a = HIDE[zhi].split(''), w = HIDE_W[a.length]; return a.map(function (g, i) { return { gan: g, wx: GAN_WX[g], w: w[i] }; }); }
  function isChong(a, b) { return (ZHI.indexOf(a) + 6) % 12 === ZHI.indexOf(b); }
  function yearGZ(y) { return JIAZI[((y - 4) % 60 + 60) % 60]; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function round1(x) { return Math.round(x * 10) / 10; }

  /* 均时差（分钟），N 为年内第几天 */
  function equationOfTime(y, m, d) {
    var N = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86400000);
    var B = 2 * Math.PI * (N - 81) / 364;
    return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  }
  /* 中国大陆 1986–1991 夏令时（1986 年 5 月 4 日起；其后为 4 月、9 月第二个周日之后的周日规则） */
  function chinaDST(y, m, d) {
    if (y < 1986 || y > 1991) return false;
    function sunGE11(mon) { for (var dd = 11; dd < 18; dd++) if (new Date(Date.UTC(y, mon - 1, dd)).getUTCDay() === 0) return dd; }
    var start = y === 1986 ? Date.UTC(1986, 4, 4) : Date.UTC(y, 3, sunGE11(4));
    var end = Date.UTC(y, 8, sunGE11(9));
    var t = Date.UTC(y, m - 1, d);
    return t >= start && t < end;
  }
  function lunarInfo(y) {
    var leap = LunarYear.fromYear(y).getLeapMonth();
    return { leap: leap, days: function (m, isLeap) { var lm = LunarMonth.fromYm(y, isLeap ? -m : m); return lm ? lm.getDayCount() : 30; } };
  }

  /* ───────── 排盘 ───────── */
  function compute(input) {
    var solar;
    if (input.cal === 'lunar') {
      solar = Lunar.fromYmdHms(input.y, input.leap ? -input.m : input.m, input.d, input.hour, input.minute || 0, 0).getSolar();
    } else {
      solar = Solar.fromYmdHms(input.y, input.m, input.d, input.hour, input.minute || 0, 0);
    }
    var clock = solar.toYmdHms().slice(0, 16);
    var offset = 0, adjNotes = [];
    if (input.dst) { offset -= 60; adjNotes.push('夏令时 −60 分'); }
    if (input.lon != null && input.lon !== '' && !isNaN(+input.lon)) {
      var lonMin = (+input.lon - 120) * 4, eot = equationOfTime(solar.getYear(), solar.getMonth(), solar.getDay());
      offset += lonMin + eot;
      adjNotes.push('经度 ' + (+input.lon).toFixed(2) + '° 校正 ' + (lonMin >= 0 ? '+' : '') + Math.round(lonMin) + ' 分，均时差 ' + (eot >= 0 ? '+' : '') + Math.round(eot) + ' 分');
    }
    if (offset) {
      var t = new Date(Date.UTC(solar.getYear(), solar.getMonth() - 1, solar.getDay(), solar.getHour(), solar.getMinute()) + Math.round(offset) * 60000);
      solar = Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), 0);
    }
    var lunar = solar.getLunar(), ec = lunar.getEightChar();
    ec.setSect(input.sect === 1 ? 1 : 2);
    var gender = input.gender === 0 ? 0 : 1;
    var gz = [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()];
    var dayGan = gz[2][0], dayWx = GAN_WX[dayGan];
    var nayin = [ec.getYearNaYin(), ec.getMonthNaYin(), ec.getDayNaYin(), ec.getTimeNaYin()];
    var dishi = [ec.getYearDiShi(), ec.getMonthDiShi(), ec.getDayDiShi(), ec.getTimeDiShi()];
    var xk = [ec.getYearXunKong(), ec.getMonthXunKong(), ec.getDayXunKong(), ec.getTimeXunKong()];
    var pillars = gz.map(function (p, i) {
      return {
        name: PILLAR_NAME[i] + '柱', gong: GONG[i], gz: p, gan: p[0], zhi: p[1], ganWx: GAN_WX[p[0]], zhiWx: ZHI_WX[p[1]],
        ss: i === 2 ? '日主' : shishen(dayGan, p[0]),
        hide: hideOf(p[1]).map(function (h) { h.ss = shishen(dayGan, h.gan); return h; }),
        nayin: nayin[i], dishi: dishi[i], xunkong: xk[i]
      };
    });

    /* 五行力量 */
    var score = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }, count = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    var sup = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    pillars.forEach(function (p, i) {
      count[p.ganWx]++; count[p.zhiWx]++;
      score[p.ganWx] += 10; sup[p.ganWx] += PILLAR_W.gan[i];
      p.hide.forEach(function (h) { var v = PILLAR_W.zhi[i] * h.w; score[h.wx] += v; sup[h.wx] += v; });
    });
    var total = WX.reduce(function (s, w) { return s + score[w]; }, 0), supTotal = WX.reduce(function (s, w) { return s + sup[w]; }, 0);
    var wx = WX.map(function (w) { return { wx: w, score: round1(score[w]), pct: Math.round(score[w] / total * 100), count: count[w], cls: CLS[clsOf(dayWx, w)] }; });
    var clsScore = [0, 0, 0, 0, 0]; WX.forEach(function (w) { clsScore[clsOf(dayWx, w)] += sup[w]; });
    var clsPct = clsScore.map(function (v) { return v / supTotal; });

    /* 日主强弱（扶抑法） */
    var ratio = clsPct[0] + clsPct[4];
    var monthMain = pillars[1].hide[0].wx, mc = clsOf(dayWx, monthMain);
    var deling = mc === 0 || mc === 4;
    var roots = pillars.filter(function (p) { return p.hide.some(function (h) { return h.wx === dayWx; }); }).map(function (p) { return p.name[0] + '支' + p.zhi; });
    var helpers = [0, 1, 3].filter(function (i) { var c = clsOf(dayWx, pillars[i].ganWx); return c === 0 || c === 4; }).map(function (i) { return pillars[i].name[0] + '干' + pillars[i].gan; });
    var level = ratio >= 0.60 ? 2 : ratio >= 0.48 ? 1 : ratio >= 0.38 ? 0 : ratio >= 0.25 ? -1 : -2;
    var levelLabel = { 2: '身强', 1: '偏强', 0: '中和', '-1': '偏弱', '-2': '身弱' }[level];
    var strength = {
      ratio: Math.round(ratio * 100), level: level, label: levelLabel, deling: deling, roots: roots, helpers: helpers,
      notes: [
        (deling ? '得令：' : '失令：') + '生于' + pillars[1].zhi + '月，月令本气' + monthMain + (deling ? '生扶' : '不助') + '日主' + dayGan + dayWx,
        roots.length ? '得地：' + roots.join('、') + '藏有' + dayWx + '气为根' : '失地：四支无' + dayWx + '之根',
        helpers.length ? '得势：' + helpers.join('、') + '为印比帮身' : '失势：天干无印比相助'
      ]
    };
    if (ratio >= 0.8) strength.notes.push('印比占比极高，旧法或论专旺、从强，本程序仍按扶抑推演，结论请保守看待');
    if (ratio <= 0.15) strength.notes.push('印比占比极低，旧法或论从格，本程序仍按扶抑推演，结论请保守看待');

    /* 喜用 */
    var strongSide = level > 0 || (level === 0 && ratio >= 0.43);
    var yong, good, bad, why;
    var el = function (c) { return WX[(wxIdx(dayWx) + c) % 5]; };
    if (strongSide) {
      if (clsScore[0] >= clsScore[4]) {
        if (clsScore[3] < 6 && clsScore[1] > clsScore[3]) { yong = el(1); why = '比劫偏旺而官杀无力，取食伤泄秀'; }
        else { yong = el(3); why = '比劫偏旺，取官杀制衡'; }
      } else { yong = el(2); why = '印星偏旺，取财星制印'; }
      good = [el(3), el(1), el(2)]; bad = [el(4), el(0)];
    } else {
      var mx = Math.max(clsScore[1], clsScore[2], clsScore[3]);
      if (mx === clsScore[2]) { yong = el(0); why = '财星偏重，取比劫帮身担财'; }
      else if (mx === clsScore[3]) { yong = el(4); why = '官杀偏重，取印星化杀生身'; }
      else { yong = el(4); why = '食伤偏重，取印星制伤护身'; }
      good = [el(4), el(0)]; bad = [el(3), el(1), el(2)];
    }
    good = [yong].concat(good.filter(function (w) { return w !== yong; }));
    var mz = pillars[1].zhi, tiaohou = '';
    if ('巳午未'.indexOf(mz) >= 0) tiaohou = '生于夏月，气候偏燥热，调候上喜见水润';
    if ('亥子丑'.indexOf(mz) >= 0) tiaohou = '生于冬月，气候偏寒湿，调候上喜见火暖';
    var xiji = {
      yong: yong, good: good, bad: bad, scale: level === 0 ? 0.5 : 1, why: why, tiaohou: tiaohou,
      text: (level === 0 ? '日主中和，喜忌不显，略偏' + (strongSide ? '强' : '弱') + '；' : '日主' + levelLabel + '；') + why +
        '。喜' + good.join('、') + '，忌' + bad.join('、') + '。'
    };

    /* 大运 */
    var yun = ec.getYun(gender), dys = yun.getDaYun();
    var chart = {
      input: input, gender: gender, clock: clock, adjusted: offset ? solar.toYmdHms().slice(0, 16) : null, adjNotes: adjNotes,
      solar: solar.toYmdHms().slice(0, 16), lunar: lunar.toString() + ' ' + lunar.getTimeZhi() + '时', shengxiao: lunar.getYearShengXiaoByLiChun(),
      birthYear: solar.getYear(), pillars: pillars, gz: gz, dayGan: dayGan, dayWx: dayWx,
      wx: wx, clsScore: clsScore.map(round1), clsPct: clsPct, strength: strength, xiji: xiji,
      extras: {
        taiyuan: ec.getTaiYuan(), minggong: ec.getMingGong(), shengong: ec.getShenGong(),
        prevJie: lunar.getPrevJie(true).getName() + ' ' + lunar.getPrevJie(true).getSolar().toYmdHms().slice(0, 16),
        nextJie: lunar.getNextJie(true).getName() + ' ' + lunar.getNextJie(true).getSolar().toYmdHms().slice(0, 16)
      }
    };
    chart.relations = natalRelations(pillars);
    chart.shensha = natalShensha(chart);
    chart.yun = {
      forward: yun.isForward(),
      startText: '出生后 ' + yun.getStartYear() + ' 年 ' + yun.getStartMonth() + ' 个月 ' + yun.getStartDay() + ' 天起运',
      startSolar: yun.getStartSolar().toYmd(),
      dayun: dys.map(function (d) {
        var g = d.getGanZhi(), o = { index: d.getIndex(), gz: g, startYear: d.getStartYear(), endYear: d.getEndYear(), startAge: d.getStartAge(), endAge: d.getEndAge() };
        if (g) {
          o.ss = shishen(dayGan, g[0]); o.ssZhi = shishen(dayGan, HIDE[g[1]][0]);
          o.score = Math.round(clamp(60 + 13 * eff(xiji, GAN_WX[g[0]]) + hideOf(g[1]).reduce(function (s, h) { return s + 17 * h.w * eff(xiji, h.wx); }, 0)));
        }
        return o;
      })
    };
    return chart;
  }

  function clamp(x) { return Math.max(10, Math.min(98, x)); }
  function eff(xiji, w) { return xiji.scale * (w === xiji.yong ? 1.2 : xiji.good.indexOf(w) >= 0 ? 1 : -1); }

  /* 原局干支关系 */
  function natalRelations(P) {
    var out = [], n = PILLAR_NAME;
    for (var i = 0; i < 4; i++) for (var j = i + 1; j < 4; j++) {
      var a = P[i], b = P[j], tag = n[i] + n[j];
      if (GAN_HE[a.gan][0] === b.gan) out.push({ type: '天干五合', text: tag + '干 ' + a.gan + b.gan + '合' + GAN_HE[a.gan][1] });
      if (GAN_CHONG[a.gan] === b.gan) out.push({ type: '天干相冲', text: tag + '干 ' + a.gan + b.gan + '相冲' });
      if (LIUHE[a.zhi] === b.zhi) out.push({ type: '地支六合', text: tag + '支 ' + a.zhi + b.zhi + '相合' });
      if (isChong(a.zhi, b.zhi)) out.push({ type: '地支六冲', text: tag + '支 ' + a.zhi + b.zhi + '相冲' });
      if (HAI[a.zhi] === b.zhi) out.push({ type: '地支相害', text: tag + '支 ' + a.zhi + b.zhi + '相害' });
      if (XING.indexOf(a.zhi + b.zhi) >= 0 || XING.indexOf(b.zhi + a.zhi) >= 0) out.push({ type: '地支相刑', text: tag + '支 ' + a.zhi + b.zhi + '相刑' });
      if (a.zhi === b.zhi && ZIXING.indexOf(a.zhi) >= 0) out.push({ type: '地支自刑', text: tag + '支 ' + a.zhi + a.zhi + '自刑' });
    }
    var zs = P.map(function (p) { return p.zhi; });
    SANHE.forEach(function (g) {
      var has = g.slice(0, 3).filter(function (z) { return zs.indexOf(z) >= 0; });
      if (has.length === 3) out.push({ type: '三合局', text: g.slice(0, 3).join('') + '三合' + g[3] + '局' });
      else if (has.length === 2 && has.indexOf(g[1]) >= 0) out.push({ type: '半合', text: has.join('') + '半合' + g[3] + '局' });
    });
    SANHUI.forEach(function (g) {
      if (g.slice(0, 3).every(function (z) { return zs.indexOf(z) >= 0; })) out.push({ type: '三会方', text: g.slice(0, 3).join('') + '三会' + g[3] + '方' });
    });
    return out;
  }

  /* 神煞查法：以日干、年支、日支为基准 */
  function shenshaOf(chart, zhi) {
    var dg = chart.dayGan, yz = chart.pillars[0].zhi, dz = chart.pillars[2].zhi, r = [];
    if (TIANYI[dg].indexOf(zhi) >= 0) r.push('天乙贵人');
    if (WENCHANG[dg] === zhi) r.push('文昌');
    if (LU[dg] === zhi) r.push('禄神');
    if (YANGREN[dg] === zhi) r.push('羊刃');
    [yz, dz].forEach(function (b) {
      var g = sanheGroup(b);
      if (TAOHUA[g] === zhi && r.indexOf('桃花') < 0) r.push('桃花');
      if (YIMA[g] === zhi && r.indexOf('驿马') < 0) r.push('驿马');
      if (HUAGAI[g] === zhi && r.indexOf('华盖') < 0) r.push('华盖');
      if (JIANGXING[g] === zhi && r.indexOf('将星') < 0) r.push('将星');
    });
    return r;
  }
  var SHENSHA_DESC = {
    天乙贵人: '逢难有人相助，利人缘与求助', 文昌: '利读书、考试、文书写作', 禄神: '日主得禄，主自立与衣食',
    羊刃: '性刚气盛，利竞争，忌冲动', 桃花: '人缘与异性缘旺，注重形象', 驿马: '主奔波、迁移、出差远行',
    华盖: '喜独处钻研，近艺术、宗教、学术', 将星: '有主见与组织力，利担当要职'
  };
  function natalShensha(chart) {
    var map = {};
    chart.pillars.forEach(function (p, i) {
      shenshaOf(chart, p.zhi).forEach(function (s) {
        (map[s] = map[s] || []).push(PILLAR_NAME[i] + '支' + p.zhi);
      });
    });
    return Object.keys(map).map(function (k) { return { name: k, where: map[k], desc: SHENSHA_DESC[k] }; });
  }

  /* ───────── 流年 ───────── */
  var TEN = {
    比肩: { t: '自主与同辈', g: ['自主意识增强，适合独立负责项目，或与志同道合者协作', '靠自身能力和同伴助力得财，收入平稳', '朋友、同辈往来增多，能得到实际支持'], b: ['同行竞争加剧，固执己见容易错失合作', '人情开销增加，合伙与借贷宜立字据', '容易因争强好胜与亲友摩擦'] },
    劫财: { t: '竞争与破耗', g: ['敢闯敢拼，利开拓新市场、带队冲刺', '借助人脉资源得财，利合伙分工', '社交活跃，结识行动力强的伙伴'], b: ['易遇争夺、抢功，职场宜留痕自保', '破财信号较强，慎担保、慎借贷、慎高风险投资', '感情或友情中易有第三方介入与金钱纠葛'] },
    食神: { t: '才华与安享', g: ['才华有处发挥，利创作、技术产出、口碑积累', '靠专业与作品生财，财源自然而来', '心态松弛，人缘好，生活多口福与乐事'], b: ['易安于现状、动力不足，拖延误事', '享乐性消费偏多，积蓄难留', '过于随性，容易忽略对方的需要'] },
    伤官: { t: '表现与突破', g: ['创意和表达力突出，利创新、演讲、转型、技术突破', '靠创意、技术或自媒体变现，敢想敢做有回报', '魅力外显，容易吸引关注'], b: ['易顶撞上级、挑战规则，口舌是非多，签约发言需谨慎', '冲动决策导致亏损，忌赌性投入', '言语锋利伤感情，关系中宜多听少辩'] },
    偏财: { t: '机遇与流动之财', g: ['外部机会多，利业务拓展、谈判、跨界合作', '有偏财机遇，投资、副业、提成可期，宜见好就收', '交际面广，异性缘佳'], b: ['机会多而杂，精力分散，难有定着', '财来财去，投机易亏，忌加杠杆', '感情上易多线牵扯或因应酬生隙'] },
    正财: { t: '稳定与务实之财', g: ['踏实做事有回报，利稳定岗位、绩效与薪资提升', '正财稳健，适合储蓄、置业和长期规划', '关系务实稳定，利谈婚论嫁、经营家庭'], b: ['为钱所累，工作量与回报不成正比', '支出压力大，财务上宜量入为出', '因现实条件与金钱问题生矛盾'] },
    七杀: { t: '压力与魄力', g: ['临危受命，利攻坚、升任要职、在竞争中胜出', '敢担风险者得利，利开拓性业务', '遇到强势而有担当的人'], b: ['压力骤增，易遇小人、官非或强硬对手，宜守法合规', '突发性支出或损失，慎激进扩张', '关系中控制与对抗增多，宜避免硬碰硬'] },
    正官: { t: '职位与规范', g: ['利升职、考公、评职称、获得正式名分与认可', '收入随职位稳定提升', '关系走向正式、公开，受长辈认可'], b: ['受规则与上级约束，责任重、束手束脚', '按部就班，财务上难有突破', '被要求、被管束感强，宜坦诚沟通期待'] },
    偏印: { t: '钻研与变动', g: ['利钻研冷门技术、研究、策划、学一门新技能', '靠专业壁垒和信息差得财', '遇到知己型、精神契合的对象'], b: ['想法多而反复，计划常变，易半途转向', '易因判断失误或信息不全而失财', '多疑、疏离，宜主动表达而非闷在心里'] },
    正印: { t: '贵人与学习', g: ['得长辈、上级、平台庇护，利进修、考证、发表、入职好单位', '收入重稳不重快，利置业与长期资产', '受家人关爱，关系温和安定'], b: ['依赖心重，被动等待，错过主动争取的时机', '求稳过度，机会成本高', '受长辈意见牵制，宜划清边界'] }
  };

  function dayunAt(chart, year) {
    var d = chart.yun.dayun.filter(function (x) { return year >= x.startYear && year <= x.endYear; })[0];
    return d && d.gz ? d : null;
  }

  /* 单年推演：返回分数、因子、关系 */
  function yearCore(chart, year) {
    var gz = yearGZ(year), g = gz[0], z = gz[1], X = chart.xiji, P = chart.pillars, dg = chart.dayGan;
    var factors = [], rel = [], flags = {};
    var add = function (label, delta) { if (Math.abs(delta) >= 0.05) factors.push({ label: label, delta: round1(delta) }); };
    var eg = eff(X, GAN_WX[g]);
    add('流年天干' + g + GAN_WX[g] + '为' + (eg > 0 ? '喜' : '忌'), 9 * eg);
    var ez = hideOf(z).reduce(function (s, h) { return s + 11 * h.w * eff(X, h.wx); }, 0);
    add('流年地支' + z + '（藏' + HIDE[z] + '）综合为' + (ez > 0 ? '喜' : '忌'), ez);
    var dy = dayunAt(chart, year);
    if (dy) {
      var ed = 4 * eff(X, GAN_WX[dy.gz[0]]) + hideOf(dy.gz[1]).reduce(function (s, h) { return s + 6 * h.w * eff(X, h.wx); }, 0);
      add('大运' + dy.gz + '底色' + (ed > 0 ? '偏喜' : '偏忌'), ed);
    }
    /* 天干 */
    if (GAN_HE[g][0] === dg) { rel.push({ type: '合', text: '流年干' + g + '与日干' + dg + '相合，主合作、签约或感情机缘' }); add('流年干合日干', 2); flags.heDay = true; }
    if (GAN_CHONG[g] === dg) { rel.push({ type: '冲', text: '流年干' + g + '与日干' + dg + '相冲，主观上压力与对抗感增强' }); add('流年干冲日干', -2); }
    /* 地支 vs 四柱 */
    var wC = [4, 5, 6, 3], wH = [1.5, 1.5, 3, 1.5], wX = [2, 2, 3, 2], wHai = [1, 1, 2, 1];
    P.forEach(function (p, i) {
      var nm = PILLAR_NAME[i] + '支' + p.zhi;
      if (isChong(z, p.zhi)) {
        var tk = ke(GAN_WX[g]) === p.ganWx || ke(p.ganWx) === GAN_WX[g];
        var jiBranch = X.bad.indexOf(p.zhiWx) >= 0, d = -wC[i] * (jiBranch ? 0.5 : 1);
        rel.push({ type: '冲', text: '流年支' + z + '冲' + nm + '，' + ['祖上、长辈或早年根基', '工作环境、父母兄弟', '自身、配偶与居所', '子女、下属或晚景规划'][i] + '易有变动' + (jiBranch ? '（所冲为忌神，变动中或有转机）' : '') });
        add(z + '冲' + nm, d);
        if (tk) { rel.push({ type: '冲', text: '流年' + gz + '与' + PILLAR_NAME[i] + '柱' + p.gz + '天克地冲，变动力度大' }); add('与' + PILLAR_NAME[i] + '柱天克地冲', -3); flags.tkdc = flags.tkdc || []; flags.tkdc.push(i); }
        flags.chong = flags.chong || []; flags.chong.push(i);
      }
      if (LIUHE[z] === p.zhi) { rel.push({ type: '合', text: '流年支' + z + '合' + nm + '，' + ['得长辈或旧缘助力', '工作环境中有合作、结盟', '自身或配偶宫被合，人际与感情有牵引', '与子女、晚辈、下属关系拉近'][i] }); add(z + '合' + nm, wH[i]); flags.he = flags.he || []; flags.he.push(i); }
      if (XING.indexOf(z + p.zhi) >= 0 || XING.indexOf(p.zhi + z) >= 0) { rel.push({ type: '刑', text: '流年支' + z + '刑' + nm + '，留意是非、手续与身体小恙' }); add(z + '刑' + nm, -wX[i]); flags.xing = true; }
      if (HAI[z] === p.zhi) { rel.push({ type: '害', text: '流年支' + z + '害' + nm + '，人际中暗耗、误解增多' }); add(z + '害' + nm, -wHai[i]); }
      if (gz === p.gz) { rel.push({ type: '伏吟', text: '流年' + gz + '与' + PILLAR_NAME[i] + '柱伏吟，旧事重提、心绪反复' }); add('与' + PILLAR_NAME[i] + '柱伏吟', i === 2 ? -4 : -3); flags.fuyin = true; }
    });
    if (z === P[0].zhi) { rel.push({ type: '太岁', text: '本命年（值太岁），宜稳中求进，重大决定多做一轮核查' }); add('值太岁', -2); flags.benming = true; }
    /* 三合三会 */
    var zs = P.map(function (p) { return p.zhi; }); if (dy) zs.push(dy.gz[1]);
    [[SANHE, '三合', '局'], [SANHUI, '三会', '方']].forEach(function (cfg) {
      cfg[0].forEach(function (grp) {
        var m = grp.slice(0, 3);
        if (m.indexOf(z) >= 0 && m.every(function (b) { return b === z || zs.indexOf(b) >= 0; })) {
          var e = eff(X, grp[3]);
          rel.push({ type: '合', text: '流年支' + z + '与命局' + (dy ? '、大运' : '') + '凑成' + m.join('') + cfg[1] + grp[3] + cfg[2] + '，' + grp[3] + '气大旺，' + (e > 0 ? '正合所喜' : '助长所忌') });
          add(m.join('') + cfg[1] + grp[3] + cfg[2], 4 * e);
        }
      });
    });
    var score = Math.round(clamp(60 + factors.reduce(function (s, f) { return s + f.delta; }, 0)));
    var ss = shishen(dg, g), ssZhi = shishen(dg, HIDE[z][0]);
    return { year: year, gz: gz, gan: g, zhi: z, age: year - chart.birthYear + 1, ss: ss, ssZhi: ssZhi, dayun: dy, score: score, level: levelOf(score), factors: factors, relations: rel, flags: flags, shensha: shenshaOf(chart, z), ganGood: eg > 0, zhiGood: ez > 0 };
  }
  function levelOf(s) { return s >= 78 ? { k: 5, t: '顺遂' } : s >= 66 ? { k: 4, t: '向好' } : s >= 54 ? { k: 3, t: '平稳' } : s >= 42 ? { k: 2, t: '起伏' } : { k: 1, t: '谨慎' }; }

  function jieOfYear(year) {
    var t = Solar.fromYmd(year, 6, 1).getLunar().getJieQiTable();
    var names = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', 'XIAO_HAN'];
    return names.map(function (n) { return t[n].toYmd(); });
  }

  /* 流年详解 */
  function liunian(chart, year) {
    var c = yearCore(chart, year), X = chart.xiji, male = chart.gender === 1, dg = chart.dayGan;
    var a = TEN[c.ss], b = TEN[c.ssZhi], pick = function (o, good, i) { return (good ? o.g : o.b)[i]; };
    var sec = [];
    sec.push({
      title: '总评', text: year + ' 年' + c.gz + '，虚岁 ' + c.age + '。天干' + c.gan + '为' + c.ss + '（' + a.t + '），地支' + c.zhi + '本气为' + c.ssZhi + '（' + b.t + '）。' +
        (c.dayun ? '行' + c.dayun.gz + '大运（' + c.dayun.ss + '）。' : '尚未起运，以命局与流年为主。') +
        '综合指数 ' + c.score + '，属「' + c.level.t + '」。' +
        (c.ganGood === c.zhiGood ? (c.ganGood ? '干支皆为所喜，全年基调顺。' : '干支皆为所忌，全年宜守不宜攻。') : (c.ganGood ? '天干喜而地支忌，旧说上半年较顺、下半年转紧。' : '天干忌而地支喜，旧说上半年吃力、下半年回暖。'))
    });
    sec.push({ title: '事业学业', text: pick(a, c.ganGood, 0) + '；' + pick(b, c.zhiGood, 0) + '。' + (c.shensha.indexOf('文昌') >= 0 ? '流年逢文昌，利考试与文书。' : '') + (c.shensha.indexOf('驿马') >= 0 ? '流年逢驿马，多出差、调动或迁居之象。' : '') + (c.shensha.indexOf('将星') >= 0 ? '流年逢将星，有担责、带队的机会。' : '') });
    sec.push({ title: '财运', text: pick(a, c.ganGood, 1) + '；' + pick(b, c.zhiGood, 1) + '。' });
    var love = pick(a, c.ganGood, 2) + '；' + pick(b, c.zhiGood, 2) + '。';
    var cg = clsOf(chart.dayWx, GAN_WX[c.gan]), cz = clsOf(chart.dayWx, ZHI_WX[c.zhi]);
    if (male && (cg === 2 || cz === 2)) love += '男命财星为妻星，此年感情议题凸显，单身者机缘增多。';
    if (!male && (cg === 3 || cz === 3)) love += '女命官杀为夫星，此年感情议题凸显，单身者机缘增多。';
    if (c.shensha.indexOf('桃花') >= 0) love += '流年逢桃花，异性缘与社交热度上升。';
    if (c.flags.chong && c.flags.chong.indexOf(2) >= 0) love += '日支（配偶宫）受冲，已有伴侣者宜多沟通，避免在气头上做决定。';
    if (c.flags.he && c.flags.he.indexOf(2) >= 0) love += '日支（配偶宫）被合，关系易有实质进展。';
    sec.push({ title: '感情人际', text: love });
    var hw = GAN_WX[c.gan], victim = ke(hw), vp = chart.wx[wxIdx(victim)].pct, health = '';
    if (vp <= 12) health += '命局' + victim + '本弱（' + vp + '%），流年' + hw + '又来克之，传统上对应' + ORGAN[victim] + '，宜提前留意。';
    var over = chart.wx[wxIdx(hw)];
    if (over.pct >= 35 && X.bad.indexOf(hw) >= 0) health += '命局' + hw + '已偏旺，流年再添' + hw + '气，传统上对应' + ORGAN[hw] + '负担加重。';
    if (c.flags.chong && c.flags.chong.indexOf(2) >= 0) health += '日支受冲，出行、驾驶、运动宜稳，作息勿透支。';
    if (c.flags.xing) health += '逢刑，留意小伤小病与体检指标。';
    if (!health) health = '无明显冲克信号，保持常规作息与体检即可。';
    sec.push({ title: '身心', text: health });
    var adv = c.score >= 66 ? '可主动争取：把重要的申请、谈判、发布安排在这一年，并优先放在指数较高的月份。' : c.score >= 54 ? '稳扎稳打：守住主业，把资源集中在一两件确定的事上。' : '以守为主：减少新增承诺与大额支出，重要决定请多方求证，并留出缓冲时间。';
    if (c.shensha.indexOf('天乙贵人') >= 0) adv += '流年逢天乙贵人，遇事不妨开口求助。';
    sec.push({ title: '行动建议', text: adv });

    /* 流月（以节为界，寅月起） */
    var jie = jieOfYear(year), mg0 = (GAN.indexOf(c.gan) % 5 * 2 + 2) % 10;
    var months = [];
    for (var i = 0; i < 12; i++) {
      var mg = GAN[(mg0 + i) % 10], mz = ZHI[(i + 2) % 12];
      var raw = 60 + 9 * eff(X, GAN_WX[mg]) + hideOf(mz).reduce(function (s, h) { return s + 11 * h.w * eff(X, h.wx); }, 0);
      var note = [];
      if (isChong(mz, chart.pillars[2].zhi)) { raw -= 5; note.push('冲日支'); }
      if (isChong(mz, chart.pillars[1].zhi)) { raw -= 3; note.push('冲月支'); }
      if (LIUHE[mz] === chart.pillars[2].zhi) { raw += 2; note.push('合日支'); }
      var ms = Math.round(clamp(0.55 * c.score + 0.45 * raw));
      months.push({ name: ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'][i] + '月', gz: mg + mz, ss: shishen(dg, mg), start: jie[i], score: ms, level: levelOf(ms), note: note.join('、') });
    }
    c.sections = sec; c.months = months;
    return c;
  }

  /* 一生逐年扫描 */
  function scan(chart, span) {
    var out = [];
    for (var y = chart.birthYear, n = 0; n < (span || 90); n++, y++) {
      var c = yearCore(chart, y);
      out.push({ year: y, gz: c.gz, age: c.age, score: c.score, level: c.level, ss: c.ss, ssZhi: c.ssZhi, dayun: c.dayun ? c.dayun.gz : '', flags: c.flags, shensha: c.shensha, tags: tagsOf(c) });
    }
    return out;
  }
  function tagsOf(c) {
    var t = [];
    if (c.flags.tkdc) t.push('天克地冲' + c.flags.tkdc.map(function (i) { return PILLAR_NAME[i] + '柱'; }).join(''));
    else if (c.flags.chong) t.push('冲' + c.flags.chong.map(function (i) { return PILLAR_NAME[i] + '支'; }).join(''));
    if (c.flags.fuyin) t.push('伏吟');
    if (c.flags.benming) t.push('本命年');
    if (c.flags.he) t.push('合' + c.flags.he.map(function (i) { return PILLAR_NAME[i] + '支'; }).join(''));
    if (c.ganGood && c.zhiGood) t.push('干支皆喜'); else if (!c.ganGood && !c.zhiGood) t.push('干支皆忌');
    c.shensha.forEach(function (s) { if ('天乙贵人文昌驿马桃花'.indexOf(s) >= 0) t.push(s); });
    return t;
  }

  /* ───────── 专题解读 ───────── */
  function topics(chart, nowYear) {
    var X = chart.xiji, dw = chart.dayWx, male = chart.gender === 1, P = chart.pillars, cp = chart.clsPct;
    var all = scan(chart, 90), ageNow = nowYear - chart.birthYear + 1;
    var el = function (c) { return WX[(wxIdx(dw) + c) % 5]; };
    var isGood = function (c) { return X.good.indexOf(el(c)) >= 0; };
    var pc = function (c) { return Math.round(cp[c] * 100); };
    var tou = function (c) { return [0, 1, 3].some(function (i) { return clsOf(dw, P[i].ganWx) === c; }); };
    var yr = function (o, tag) { return { year: o.year, gz: o.gz, age: o.age, score: o.score, k: o.level.k, tag: tag || o.tags.slice(0, 2).join('、') }; };
    var win = function (a0, a1) { return all.filter(function (o) { return o.age >= a0 && o.age <= a1; }); };
    var future = function (list, n) { var f = list.filter(function (o) { return o.year >= nowYear; }); return (f.length ? f : list).slice(0, n); };
    var hasCls = function (o, c) { return clsOf(dw, GAN_WX[o.gz[0]]) === c || clsOf(dw, ZHI_WX[o.gz[1]]) === c; };
    var dys = chart.yun.dayun.filter(function (d) { return d.gz; });
    var bestDy = dys.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 2).sort(function (a, b) { return a.index - b.index; });
    var worstDy = dys.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, 2).sort(function (a, b) { return a.index - b.index; });
    var dyTxt = function (d) { return d.gz + '运（' + d.startAge + '–' + d.endAge + ' 岁，' + d.startYear + '–' + d.endYear + '）'; };
    var T = [];

    /* 事业 */
    var order = [1, 2, 3, 4, 0].sort(function (a, b) { return cp[b] - cp[a]; }), dom = order[0];
    var pts = [];
    var domText = {
      3: '官杀为命局重心（' + pc(3) + '%），重责任、规则与位置，适合在有层级、有考核的组织里凭担当晋升',
      1: '食伤为命局重心（' + pc(1) + '%），重表达、创造与技术输出，适合凭作品、专业和口碑立足',
      2: '财星为命局重心（' + pc(2) + '%），重资源、经营与结果，适合业务、经营、项目制的工作',
      4: '印星为命局重心（' + pc(4) + '%），重学习、资质与平台，适合研究、教学、专业资格路线',
      0: '比劫为命局重心（' + pc(0) + '%），重自主与同辈，适合独立负责、合伙或竞争性强的岗位'
    };
    pts.push(domText[dom] + '。');
    if (cp[3] >= 0.15 && cp[4] >= 0.15) pts.push('官杀与印星并见，成「官印相生」之势：职位与学识互相成就，利管理、公职与专业晋升。');
    if (cp[1] >= 0.15 && cp[2] >= 0.15) pts.push('食伤与财星并见，成「食伤生财」之势：才华能够变现，利技术创业、内容、经营。');
    if (cp[3] >= 0.2 && cp[1] >= 0.15 && P.some(function (p, i) { return i !== 2 && p.ss === '七杀'; })) pts.push('七杀透干而有食伤，成「食神制杀」之势：善于在高压环境中用专业解决难题。');
    pts.push(isGood(3) ? '官杀为喜：逢官杀之运年，易得职位、名分与上级认可。' : '官杀为忌：高压和强约束的环境消耗大，宜借印星之力（进修、资质、贵人、平台）化压力为资历。');
    if (bestDy.length) pts.push('事业较得力的大运：' + bestDy.map(dyTxt).join('、') + '。');
    var cy = win(18, 68).filter(function (o) { return o.score >= 66 && (hasCls(o, 3) || hasCls(o, 4) || hasCls(o, 1)); });
    T.push({ id: 'career', title: '事业运', lead: CLS[dom] + '主事，' + (isGood(dom) ? '重心为喜，顺势而为' : '重心为忌，宜借喜用调和'), points: pts, yearsTitle: '事业上较易出成果的年份', years: future(cy, 8).map(function (o) { return yr(o, o.ss + '年'); }) });

    /* 求职方向 */
    var role = {
      3: '管理、公职、法务合规、项目统筹等权责清晰的岗位', 1: '研发、设计、内容创作、咨询、讲师等以输出为核心的岗位',
      2: '销售、商务、投资、运营、创业等直接对结果负责的岗位', 4: '研究、教学、编辑、医疗、专业技术等凭资质积累的岗位',
      0: '自由职业、合伙经营、竞技、销售等自主度高的岗位'
    };
    var jp = [
      '行业取喜用五行：首选' + X.yong + '——' + INDUSTRY[X.yong] + '。',
      X.good.length > 1 ? '次选' + X.good.slice(1).map(function (w) { return w + '——' + INDUSTRY[w]; }).join('；') + '。' : '',
      '相对不利的五行为' + X.bad.join('、') + '，对应行业并非不可从事，但更费力，宜搭配喜用属性的岗位或城市。',
      '岗位类型看十神重心：' + role[dom] + '；其次' + role[order[1]] + '。',
      '有利方位：' + X.good.map(function (w) { return DIRECTION[w]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join('、') + '（相对出生地）。'
    ].filter(Boolean);
    if (X.tiaohou) jp.push(X.tiaohou + '，可作行业与居住地的辅助参考。');
    var jy = win(Math.max(16, ageNow - 1), Math.max(16, ageNow - 1) + 12).filter(function (o) { return o.score >= 62 || o.shensha.indexOf('驿马') >= 0; });
    T.push({ id: 'job', title: '求职方向', lead: '宜' + X.good.join('、') + '属性行业，' + role[dom].split('等')[0] + '类岗位', points: jp, yearsTitle: '适合求职、跳槽或转型的年份', years: jy.slice(0, 8).map(function (o) { return yr(o, o.shensha.indexOf('驿马') >= 0 ? '驿马动' : o.ss + '年'); }) });

    /* 财运 */
    var wp = [];
    if (cp[2] < 0.08) wp.push('财星不显（' + pc(2) + '%）：钱财多由技能、职位间接而来，不宜把重心放在投机上。');
    else if (chart.strength.level > 0) wp.push('身强能任财（财星 ' + pc(2) + '%）：有能力承担经营与投资的压力，逢财运可主动争取。');
    else if (chart.strength.level < 0 && cp[2] >= 0.25) wp.push('财多身弱（财星 ' + pc(2) + '%）：机会多于精力，容易为钱奔忙，宜借团队和平台之力，量力而行。');
    else wp.push('财星 ' + pc(2) + '%，与日主力量大致相称，财运随大运喜忌起落。');
    wp.push(tou(2) ? '财星透干，财务意识外显，进财渠道看得见。' : '财星藏支，财多为积蓄与隐性收益，宜长期规划。');
    if (cp[0] >= 0.3) wp.push('比劫偏旺，钱财易被分夺，合伙、借贷、担保务必写明规则。');
    if (cp[1] >= 0.2) wp.push('食伤有力，可生财，以专业和作品带动收入最为顺手。');
    var wy = win(18, 75).filter(function (o) { return o.score >= 66 && (hasCls(o, 2) || hasCls(o, 1)); });
    var wy2 = win(18, 75).filter(function (o) { return o.score < 48 && (hasCls(o, 0) || (o.flags.chong || []).length); });
    T.push({ id: 'wealth', title: '财运', lead: isGood(2) ? '财为喜，逢财则发' : '财为忌，求财宜稳', points: wp, yearsTitle: '财运较旺的年份', years: future(wy, 8).map(function (o) { return yr(o, o.ss + '年'); }), years2Title: '宜防破耗的年份', years2: future(wy2, 6).map(function (o) { return yr(o); }) });

    /* 婚恋 */
    var sc = male ? 2 : 3, dz = P[2].zhi, lp = [];
    lp.push((male ? '男命以财星为妻星' : '女命以官杀为夫星') + '，命中占比 ' + pc(sc) + '%，' + (cp[sc] < 0.08 ? '星弱，感情起步偏晚或需主动经营' : cp[sc] > 0.35 ? '星旺，感情机缘多，宜专一' : '力量适中') + '。');
    lp.push('日支' + dz + '为配偶宫，五行属' + ZHI_WX[dz] + '，' + (X.good.indexOf(ZHI_WX[dz]) >= 0 ? '为喜，配偶多能助力' : '为忌，相处需要更多磨合与体谅') + '。');
    chart.relations.forEach(function (r) { if (/日/.test(r.text.slice(0, 2)) && /支/.test(r.text) && (r.type === '地支六冲' || r.type === '地支相刑' || r.type === '地支相害')) lp.push('原局' + r.text + '，配偶宫不宁，婚恋中宜晚定、慢定。'); });
    chart.relations.forEach(function (r) { if (/日/.test(r.text.slice(0, 2)) && r.type === '地支六合') lp.push('原局' + r.text + '，配偶宫有合，关系黏合度高。'); });
    var ly = win(18, 55).filter(function (o) { return hasCls(o, sc) || (o.flags.he || []).indexOf(2) >= 0 || (o.flags.chong || []).indexOf(2) >= 0 || o.shensha.indexOf('桃花') >= 0; });
    T.push({
      id: 'love', title: '婚恋', lead: '配偶宫' + dz + ZHI_WX[dz] + (X.good.indexOf(ZHI_WX[dz]) >= 0 ? '为喜' : '为忌') + '，' + (male ? '妻星' : '夫星') + pc(sc) + '%', points: lp, yearsTitle: '感情易有进展或变动的年份',
      years: future(ly, 8).map(function (o) { return yr(o, (o.flags.chong || []).indexOf(2) >= 0 ? '冲配偶宫·变动' : (o.flags.he || []).indexOf(2) >= 0 ? '合配偶宫·进展' : hasCls(o, sc) ? (male ? '妻星年' : '夫星年') : '桃花'); })
    });

    /* 子女 */
    var cc = male ? 3 : 1, tp = P[3], kp = [];
    kp.push((male ? '男命以官杀为子女星' : '女命以食伤为子女星') + '，命中占比 ' + pc(cc) + '%，' + (cp[cc] < 0.08 ? '星弱，旧说子女缘来得较晚或子女数少' : cp[cc] > 0.35 ? '星旺，旧说子女缘厚，但也为子女多操心' : '力量适中') + '。');
    kp.push('时柱' + tp.gz + '为子女宫：时干' + tp.gan + tp.ganWx + (X.good.indexOf(tp.ganWx) >= 0 ? '为喜' : '为忌') + '，时支' + tp.zhi + tp.zhiWx + (X.good.indexOf(tp.zhiWx) >= 0 ? '为喜' : '为忌') + '。' +
      (X.good.indexOf(tp.ganWx) >= 0 && X.good.indexOf(tp.zhiWx) >= 0 ? '宫位得力，旧说子女懂事、晚年得靠。' : X.good.indexOf(tp.ganWx) < 0 && X.good.indexOf(tp.zhiWx) < 0 ? '宫位不得力，旧说教养上需多费心，宜以陪伴代替管束。' : '喜忌参半，亲子关系有近有远，重在沟通方式。'));
    if (P[2].xunkong.indexOf(tp.zhi) >= 0) kp.push('时支' + tp.zhi + '落日柱旬空（' + P[2].xunkong + '），旧说子女缘偏迟。');
    chart.relations.forEach(function (r) { if (/时/.test(r.text.slice(0, 2)) && r.type === '地支六冲') kp.push('原局' + r.text + '，子女宫受冲，旧说与子女聚少离多或观念差异大。'); });
    chart.shensha.forEach(function (s) { if (s.where.some(function (w) { return w[0] === '时'; }) && (s.name === '天乙贵人' || s.name === '文昌')) kp.push('时支带' + s.name + '，旧说子女聪慧或得贵人缘。'); });
    var ky = win(22, 50).filter(function (o) { return hasCls(o, cc) || LIUHE[o.gz[1]] === tp.zhi || (o.flags.chong || []).indexOf(3) >= 0; });
    T.push({ id: 'child', title: '子女运', lead: '子女星' + pc(cc) + '%，子女宫' + tp.gz, points: kp, yearsTitle: '子女缘较动的年份（22–50 岁）', years: future(ky, 8).map(function (o) { return yr(o, hasCls(o, cc) ? '子女星年' : LIUHE[o.gz[1]] === tp.zhi ? '合子女宫' : '冲子女宫'); }) });

    /* 健康与寿元 */
    var sorted = chart.wx.slice().sort(function (a, b) { return b.pct - a.pct; }), hi = sorted[0], lo = sorted[4], hp = [];
    hp.push('本程序不推算寿数，也不给出任何「大限」年份：这类断语没有可靠依据，且容易造成不必要的恐惧。这里只列出传统五行对应的养护重点和需要多留意的年份。');
    hp.push('五行最旺为' + hi.wx + '（' + hi.pct + '%）' + (hi.pct >= 35 ? '，偏旺，传统上对应' + ORGAN[hi.wx] + '易有过亢之象' : '，尚属均衡') + '。');
    hp.push('五行最弱为' + lo.wx + '（' + lo.pct + '%）' + (lo.pct <= 8 ? '，偏枯，传统上对应' + ORGAN[lo.wx] + '为先天薄弱处，宜长期养护' : '，不算缺') + '。');
    if (X.tiaohou) hp.push(X.tiaohou + '。');
    if (worstDy.length) hp.push('整体较吃力的大运：' + worstDy.map(dyTxt).join('、') + '，这些阶段宜定期体检、控制工作强度。');
    var hy = all.filter(function (o) { var t = o.flags.tkdc || []; return o.year >= nowYear && o.age <= 90 && (t.indexOf(2) >= 0 || (t.length && o.score < 60) || ((o.flags.chong || []).indexOf(2) >= 0 && o.score < 55) || o.score < 42); });
    T.push({ id: 'health', title: '健康与寿元', lead: hi.wx + '旺' + lo.wx + '弱，重在' + ORGAN[lo.pct <= 8 ? lo.wx : hi.wx].split('、')[0] + '的养护', points: hp, yearsTitle: '身体与安全上宜多留意的年份', years: hy.slice(0, 10).map(function (o) { return yr(o); }), note: '以上为传统文化说法，不构成医疗建议；身体不适请及时就医。' });

    /* 好运与注意年份 */
    var horizon = all.filter(function (o) { return o.year >= nowYear && o.year <= nowYear + 30; });
    if (!horizon.length) horizon = all.slice(-30);
    var good = horizon.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 8).sort(function (a, b) { return a.year - b.year; });
    var bad = horizon.slice().sort(function (a, b) { return a.score - b.score; }).filter(function (o, i) { return i < 3 || o.score < 58; }).slice(0, 8).sort(function (a, b) { return a.year - b.year; });
    return { topics: T, all: all, good: good.map(function (o) { return yr(o); }), caution: bad.map(function (o) { return yr(o); }), bestDy: bestDy, worstDy: worstDy, ageNow: ageNow };
  }

  /* 由四柱反推出生时间 */
  function fromPillars(y, m, d, t, sect) {
    var list = Solar.fromBaZi(y, m, d, t, sect === 1 ? 1 : 2, 1900) || [];
    return list.map(function (s) { return { y: s.getYear(), m: s.getMonth(), d: s.getDay(), hour: s.getHour(), minute: s.getMinute(), text: s.toYmdHms().slice(0, 16) }; });
  }
  /* 五虎遁、五鼠遁：给定年干/日干可用的月柱、时柱 */
  function monthOptions(yearGan) { var s = (GAN.indexOf(yearGan) % 5 * 2 + 2) % 10, r = []; for (var i = 0; i < 12; i++) r.push(GAN[(s + i) % 10] + ZHI[(i + 2) % 12]); return r; }
  function hourOptions(dayGan) { var s = GAN.indexOf(dayGan) % 5 * 2, r = []; for (var i = 0; i < 12; i++) r.push(GAN[(s + i) % 10] + ZHI[i]); return r; }

  return {
    GAN: GAN, ZHI: ZHI, WX: WX, JIAZI: JIAZI, GAN_WX: GAN_WX, ZHI_WX: ZHI_WX, CLS: CLS, TEN: TEN,
    compute: compute, liunian: liunian, yearCore: yearCore, scan: scan, topics: topics, fromPillars: fromPillars,
    monthOptions: monthOptions, hourOptions: hourOptions, shishen: shishen, yearGZ: yearGZ, chinaDST: chinaDST,
    equationOfTime: equationOfTime, lunarInfo: lunarInfo, levelOf: levelOf, dayunAt: dayunAt
  };
});
