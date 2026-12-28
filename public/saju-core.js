/* =========================================================
   十二支占い — 사주(四柱) 계산 코어
   순수 계산 로직만 담당합니다. (DOM 의존 없음)
   - 절기(節氣): 태양의 겉보기 황경(황도 경도)을 계산해 입춘·경칩 등
     12절의 순간을 분 단위로 찾습니다. (동아시아 표준시 UTC+9 기준)
   - 연주: 입춘 기준 60갑자
   - 월주: 절기 월지 + 오호둔법(五虎遁法)
   - 일주: 율리우스일(JDN) 기반 60갑자 (자정 기준 · 조자시)
   - 시주: 시지 + 오서둔법(五鼠遁法)
   ========================================================= */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.SajuCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  // 오행 0木 1火 2土 3金 4水
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var ELEM_KEYS = ['wood', 'fire', 'earth', 'metal', 'water'];
  var ZODIAC_KEYS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'boar'];

  // 12절(節): 태양 황경 → 월지
  // 315 입춘→寅, 345 경칩→卯, 15 청명→辰, 45 입하→巳, 75 망종→午, 105 소서→未,
  // 135 입추→申, 165 백로→酉, 195 한로→戌, 225 입동→亥, 255 대설→子, 285 소한→丑
  var TERMS = [
    { lon: 315, branch: 2, key: 'ipchun' },
    { lon: 345, branch: 3, key: 'gyeongchip' },
    { lon: 15, branch: 4, key: 'cheongmyeong' },
    { lon: 45, branch: 5, key: 'ipha' },
    { lon: 75, branch: 6, key: 'mangjong' },
    { lon: 105, branch: 7, key: 'soseo' },
    { lon: 135, branch: 8, key: 'ipchu' },
    { lon: 165, branch: 9, key: 'baengno' },
    { lon: 195, branch: 10, key: 'hanro' },
    { lon: 225, branch: 11, key: 'ipdong' },
    { lon: 255, branch: 0, key: 'daeseol' },
    { lon: 285, branch: 1, key: 'sohan' }
  ];

  // rough month/day guesses (UTC) for Newton iteration start
  var TERM_GUESS = {
    315: [2, 4], 345: [3, 5], 15: [4, 5], 45: [5, 5], 75: [6, 6], 105: [7, 7],
    135: [8, 7], 165: [9, 7], 195: [10, 8], 225: [11, 7], 255: [12, 7], 285: [1, 5]
  };

  // 절입 시각 lookup (동아시아 표준시 UTC+9, 1938~2028). TERMS 순서대로 "MMDDHHMM"
  // (천문 계산으로 구한 값과 같은 값이며, 표 범위 밖은 아래 태양황경 계산으로 대체합니다)
  var TERM_TABLE_KST = {
    1938: "02042014 03061433 04051948 05061335 06061806 07080431 08081412 09081648 10090801 11081048 12080321 01060831",
    1939: "02050210 03062026 04060137 05061921 06062351 07081018 08082003 09082242 10091356 11081643 12080917 01061427",
    1940: "02050807 03060223 04050734 05060116 06060544 07071608 08080151 09080429 10081942 11072226 12071457 01062023",
    1941: "02041349 03060810 04051324 05060709 06061139 07072203 08080745 09081023 10090138 11080424 12072055 01060203",
    1942: "02041948 03061409 04051923 05061306 06061732 07080351 08081330 09081606 10090721 11081011 12080246 01060802",
    1943: "02050140 03061958 04060111 05061853 06062318 07080938 08081918 09082155 10091310 11081558 12080832 01061354",
    1944: "02050722 03060140 04050653 05060039 06060510 07071536 08080118 09080355 10081908 11072154 12071427 01061939",
    1945: "02041319 03060737 04051251 05060636 06061105 07072126 08080705 09080938 10090049 11080334 12072007 01060134",
    1946: "02041903 03061324 04051838 05061221 06061648 07080310 08081251 09081527 10090640 11080927 12080200 01060716",
    1947: "02050050 03061907 04060020 05061802 06062231 07080855 08081840 09082121 10091237 11081524 12080756 01061306",
    1948: "02050642 03060057 04050609 05052352 06060420 07071443 08080026 09080304 10081820 11072106 12071337 01061900",
    1949: "02041222 03060639 04051151 05060536 06061006 07072031 08080614 09080854 10090011 11080259 12071933 01060041",
    1950: "02041820 03061235 04051744 05061124 06061551 07080213 08081155 09081433 10090551 11080843 12080121 01060638",
    1951: "02050013 03061826 04052332 05061709 06062132 07080753 08081737 09082018 10091136 11081426 12080702 01061230",
    1952: "02050552 03060007 04050515 05052254 06060320 07071344 08072330 09080213 10081732 11072021 12071255 01061809",
    1953: "02041145 03060602 04051112 05060452 06060916 07071934 08080514 09080752 10082310 11080200 12071836 01060002",
    1954: "02041730 03061148 04051659 05061038 06061500 07080119 08081059 09081337 10090457 11080750 12080028 01060545",
    1955: "02042317 03061730 04052238 05061617 06062043 07080705 08081650 09081931 10091052 11081345 12080622 01061135",
    1956: "02050511 03052324 04050431 05052209 06060235 07071257 08072240 09080118 10081635 11071925 12071202 01061730",
    1957: "02041054 03060510 04051018 05060358 06060824 07071848 08080432 09080712 10082229 11080120 12071755 01052310",
    1958: "02041649 03061104 04051612 05060949 06061412 07080033 08081017 09081258 10090419 11080711 12072349 01060504",
    1959: "02042242 03061656 04052203 05061538 06062000 07080619 08081604 09081847 10091009 11081302 12080537 01061058",
    1960: "02050423 03052236 04050343 05052122 06060148 07071212 08072159 09080045 10081608 11071902 12071137 01061642",
    1961: "02041022 03060434 04050942 05060321 06060746 07071806 08080348 09080629 10082150 11080046 12071725 01052242",
    1962: "02041617 03061029 04051534 05060909 06061331 07072351 08080933 09081215 10090337 11080634 12072316 01060434",
    1963: "02042207 03061617 04052118 05061451 06061914 07080537 08081525 09081811 10090936 11081232 12080512 01061026",
    1964: "02050404 03052215 04050318 05052051 06060111 07071132 08072116 09072359 10081521 11071815 12071053 01061622",
    1965: "02040946 03060400 04050906 05060241 06060702 07071721 08080304 09080547 10082111 11080006 12071645 01052201",
    1966: "02041537 03060951 04051456 05060830 06061249 07072306 08080848 09081132 10090256 11080555 12072237 01060354",
    1967: "02042130 03061541 04052044 05061417 06061836 07080453 08081434 09081717 10090841 11081137 12080417 01060948",
    1968: "02050307 03052117 04050220 05051955 06060019 07071041 08072027 09072311 10081434 11071729 12071008 01061526",
    1969: "02040858 03060310 04050814 05060149 06060611 07071631 08080214 09080455 10082016 11072311 12071551 01052116",
    1970: "02041445 03060858 04051401 05060733 06061152 07072210 08080754 09081037 10090201 11080457 12072137 01060301",
    1971: "02042025 03061434 04051936 05061308 06061728 07080351 08081340 09081630 10090758 11081056 12080335 01060845",
    1972: "02050220 03052028 04050128 05051901 06052321 07070942 08071928 09072215 10081341 11071639 12070918 01061441",
    1973: "02040804 03060212 04050713 05060046 06060506 07071527 08080112 09080359 10081927 11072227 12071510 01052025",
    1974: "02041400 03060807 04051305 05060633 06061051 07072111 08080657 09080945 10090114 11080417 12072104 01060219",
    1975: "02041959 03061405 04051901 05061227 06061642 07080259 08081244 09081533 10090702 11081002 12080246 01060817",
    1976: "02050139 03051948 04050046 05051814 06052231 07070850 08071838 09072128 10081258 11071558 12070840 01061357",
    1977: "02040733 03060144 04050645 05060016 06060432 07071447 08080030 09080315 10081843 11072145 12071430 01051951",
    1978: "02041326 03060738 04051239 05060608 06061023 07072036 08080617 09080902 10090030 11080334 12072020 01060143",
    1979: "02041912 03061319 04051817 05061147 06061605 07080224 08081210 09081459 10090630 11080932 12080217 01060731",
    1980: "02050109 03051916 04050014 05051744 06052203 07070823 08071808 09072053 10081219 11071518 12070801 01061328",
    1981: "02040655 03060105 04050605 05052334 06060352 07071411 08072357 09080243 10081809 11072108 12071351 01051912",
    1982: "02041245 03060654 04051152 05060519 06060935 07071954 08080541 09080831 10090002 11080304 12071948 01060102",
    1983: "02041839 03061247 04051744 05061110 06061525 07080143 08081129 09081420 10090551 11080852 12080133 01060658",
    1984: "02050018 03051824 04042322 05051650 06052108 07070729 08071717 09072009 10081142 11071445 12070728 01061240",
    1985: "02040611 03060016 04050513 05052242 06060259 07071318 08072304 09080153 10081724 11072029 12071316 01051835",
    1986: "02041207 03060612 04051106 05060430 06060844 07071900 08080445 09080734 10082306 11080212 12071900 01060028",
    1987: "02041751 03061153 04051644 05061005 06061418 07080038 08081029 09081324 10090459 11080805 12080052 01060613",
    1988: "02042342 03051746 04042239 05051601 06052014 07070632 08071620 09071911 10081044 11071348 12070634 01061203",
    1989: "02040527 03052334 04050429 05052153 06060205 07071219 08072203 09080053 10081627 11071933 12071220 01051745",
    1990: "02041114 03060519 04051012 05060335 06060746 07071800 08080345 09080637 10082213 11080123 12071814 01052333",
    1991: "02041708 03061112 04051604 05060926 06061338 07072352 08080937 09081227 10090401 11080707 12072356 01060528",
    1992: "02042248 03051652 04042145 05051508 06051922 07070540 08071527 09071818 10080951 11071257 12070544 01061108",
    1993: "02040437 03052242 04050337 05052101 06060115 07071132 08072117 09080007 10081540 11071845 12071133 01051656",
    1994: "02041030 03060437 04050931 05060254 06060704 07071719 08080304 09080555 10082129 11080035 12071722 01052248",
    1995: "02041612 03061016 04051508 05060830 06061242 07072301 08080851 09081148 10090327 11080635 12072322 01060434",
    1996: "02042207 03051609 04042102 05051426 06051840 07070500 08071448 09071742 10080918 11071226 12070514 01061031",
    1997: "02040401 03052204 04050256 05052019 06060032 07071049 08072036 09072328 10081505 11071814 12071104 01051624",
    1998: "02040956 03060357 04050844 05060203 06060613 07071630 08080219 09080515 10082055 11080008 12071701 01052218",
    1999: "02041557 03060957 04051444 05060801 06061209 07072224 08080814 09081109 10090248 11080557 12072247 01060417",
    2000: "02042140 03051542 04042031 05051350 06051758 07070413 08071402 09071659 10080838 11071148 12070437 01061000",
    2001: "02040328 03052132 04050224 05051944 06052353 07071006 08071952 09072246 10081425 11071736 12071028 01051549",
    2002: "02040924 03060327 04050818 05060137 06060544 07071556 08080139 09080431 10082009 11072321 12071614 01052143",
    2003: "02041505 03060904 04051352 05060710 06061119 07072135 08080724 09081020 10090200 11080513 12072205 01060327",
    2004: "02042056 03051455 04041943 05051302 06051713 07070331 08071319 09071612 10080749 11071058 12070348 01060918",
    2005: "02040243 03052045 04050134 05051852 06052301 07070916 08071903 09072156 10081333 11071642 12070932 01051502",
    2006: "02040827 03060228 04050715 05060030 06060436 07071451 08080040 09080339 10081921 11072234 12071526 01052046",
    2007: "02041418 03060817 04051304 05060620 06061027 07072041 08080631 09080929 10090111 11080424 12072114 01060240",
    2008: "02042000 03051358 04041845 05051203 06051611 07070226 08071216 09071514 10080656 11071010 12070302 01060824",
    2009: "02040149 03051947 04050033 05051750 06052159 07070813 08071801 09072057 10081240 11071556 12070852 01051414",
    2010: "02040747 03060146 04050630 05052344 06060349 07071402 08072349 09080244 10081826 11072142 12071438 01052008",
    2011: "02041332 03060729 04051211 05060523 06060927 07071942 08080533 09080834 10090019 11080334 12072029 01060154",
    2012: "02041922 03051321 04041805 05051119 06051525 07070140 08071130 09071429 10080611 11070925 12070218 01060743",
    2013: "02040113 03051914 04050002 05051718 06052123 07070734 08071720 09072016 10081158 11071513 12070808 01051333",
    2014: "02040703 03060102 04050546 05052259 06060303 07071314 08072302 09080201 10081747 11072106 12071404 01051924",
    2015: "02041258 03060655 04051139 05060452 06060858 07071912 08080501 09080759 10082342 11080258 12071953 01060120",
    2016: "02041846 03051243 04041727 05051041 06051448 07070103 08071053 09071351 10080533 11070847 12070141 01060708",
    2017: "02040034 03051832 04042317 05051631 06052036 07070650 08071640 09071938 10081122 11071437 12070732 01051255",
    2018: "02040628 03060028 04050512 05052225 06060229 07071241 08072230 09080129 10081714 11072031 12071325 01051848",
    2019: "02041214 03060609 04051051 05060402 06060806 07071820 08080413 09080716 10082305 11080224 12071918 01060038",
    2020: "02041803 03051156 04041638 05050951 06051358 07070014 08071006 09071308 10080455 11070813 12070109 01060630",
    2021: "02032358 03051753 04042235 05051547 06051952 07070605 08071553 09071852 10081039 11071358 12070657 01051223",
    2022: "02040550 03052343 04050420 05052125 06060125 07071138 08072129 09080032 10081622 11071945 12071246 01051814",
    2023: "02041142 03060536 04051013 05060318 06060718 07071730 08080322 09080626 10082215 11080135 12071832 01060004",
    2024: "02041727 03051122 04041602 05050910 06051309 07062320 08070909 09071211 10080359 11070720 12070017 01060549",
    2025: "02032310 03051707 04042148 05051457 06051856 07070504 08071451 09071751 10080941 11071304 12070604 01051132",
    2026: "02040502 03052259 04050340 05052048 06060048 07071056 08072042 09072341 10081529 11071852 12071152 01051723",
    2027: "02041046 03060439 04050917 05060225 06060625 07071637 08080226 09080528 10082117 11080038 12071737 01052309",
    2028: "02041631 03051024 04041503 05050812 06051216 07062230 08070821 09071122 10080308 11070627 12062324 01060454"
  };

  function mod(n, m) { return ((n % m) + m) % m; }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }

  /* ---------- Julian Day ---------- */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  // local KST datetime → JD (UT)
  function toJD(y, m, d, h, mi) {
    h = h || 0; mi = mi || 0;
    return jdn(y, m, d) - 0.5 + (h - 9) / 24 + mi / 1440;
  }

  function jdToKST(jd) {
    var ms = Math.round((jd + 9 / 24 - 2440587.5) * 86400000);
    var dt = new Date(ms);
    return {
      y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(),
      h: dt.getUTCHours(), mi: dt.getUTCMinutes()
    };
  }

  /* ---------- Apparent solar longitude (deg) ---------- */
  function solarLongitude(jd) {
    var T = (jd - 2451545.0) / 36525;
    var L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var Mr = M * Math.PI / 180;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
      + 0.000289 * Math.sin(3 * Mr);
    var trueLong = L0 + C;
    var omega = (125.04 - 1934.136 * T) * Math.PI / 180;
    var lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega);
    return norm360(lambda);
  }

  // JD (UT) when the sun reaches target longitude `lon` in `year`
  function termJD(year, lon) {
    var g = TERM_GUESS[lon] || [2, 4];
    var jd = jdn(year, g[0], g[1]) - 0.5;
    for (var i = 0; i < 10; i++) {
      var cur = solarLongitude(jd);
      var diff = lon - cur;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      jd += diff * 365.2422 / 360;
      if (Math.abs(diff) < 1e-6) break;
    }
    return jd;
  }

  function solarTermsOfYear(year) {
    var row = TERM_TABLE_KST[year];
    if (row) {
      var cells = row.split(' ');
      return TERMS.map(function (t, i) {
        var c = cells[i] || '';
        var mm = parseInt(c.slice(0, 2), 10), dd = parseInt(c.slice(2, 4), 10);
        var hh = parseInt(c.slice(4, 6), 10), mi = parseInt(c.slice(6, 8), 10);
        var jd = toJD(year, mm, dd, hh, mi);
        return { lon: t.lon, branch: t.branch, key: t.key, year: year, jd: jd, kst: { y: year, m: mm, d: dd, h: hh, mi: mi } };
      });
    }
    return TERMS.map(function (t) {
      var jd = termJD(year, t.lon);
      return { lon: t.lon, branch: t.branch, key: t.key, year: year, jd: jd, kst: jdToKST(jd) };
    });
  }

  /* ---------- Sexagenary helpers ---------- */
  function sexagenaryIndex(stem, branch) {
    for (var i = 0; i < 60; i++) {
      if (i % 10 === stem && i % 12 === branch) return i;
    }
    return 0;
  }
  function pillarOf(idx) {
    return { index: idx, stem: idx % 10, branch: idx % 12, stemChar: STEMS[idx % 10], branchChar: BRANCHES[idx % 12] };
  }

  /* ---------- Four pillars ---------- */
  /**
   * profile: { year, month, day, hourBranch: null|0..11 }
   * returns full chart
   */
  function getPillars(profile) {
    var y = profile.year, m = profile.month, d = profile.day;
    var hourBranch = (profile.hourBranch === undefined || profile.hourBranch === null) ? null : profile.hourBranch;
    // 시진을 고른 경우 그 시진의 한가운데 시각, 모르면 정오로 절기 경계를 판정
    var clock = hourBranch === null ? 12 : hourBranch * 2;
    var birthJd = toJD(y, m, d, clock, 0);

    // collect terms around birth
    var terms = [];
    [y - 1, y].forEach(function (yy) {
      solarTermsOfYear(yy).forEach(function (t) { terms.push(t); });
    });
    terms.sort(function (a, b) { return a.jd - b.jd; });

    var latest = null, latestIpchun = null;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      if (t.jd <= birthJd) {
        latest = t;
        if (t.lon === 315) latestIpchun = t;
      }
    }
    if (!latest) latest = terms[0];
    // effective year (입춘 기준)
    var effYear = latestIpchun ? latestIpchun.year : y - 1;
    var yearIdx = mod(effYear - 4, 60);
    var yearStem = yearIdx % 10;
    var yearBranch = yearIdx % 12;

    // month pillar: month branch from solar term + 五虎遁法
    var monthBranch = latest.branch;
    var offsetFromYin = mod(monthBranch - 2, 12);
    var monthStem = mod((yearStem % 5) * 2 + 2 + offsetFromYin, 10);
    var monthIdx = sexagenaryIndex(monthStem, monthBranch);

    // day pillar: JDN based (自 midnight, 조자시)
    var dayIdx = mod(jdn(y, m, d) + 49, 60);
    var dayStem = dayIdx % 10;
    var dayBranch = dayIdx % 12;

    // hour pillar: 五鼠遁法
    var hourStem = null, hourIdx = null;
    if (hourBranch !== null) {
      hourStem = mod((dayStem % 5) * 2 + hourBranch, 10);
      hourIdx = sexagenaryIndex(hourStem, hourBranch);
    }

    // five elements count (main qi of each of 8 or 6 chars)
    var counts = [0, 0, 0, 0, 0];
    var chars = [];
    function pushChar(kind, stemOrBranch) {
      var el = kind === 'stem' ? STEM_ELEM[stemOrBranch] : BRANCH_ELEM[stemOrBranch];
      counts[el]++;
      chars.push({ kind: kind, elem: el });
    }
    pushChar('stem', yearStem); pushChar('branch', yearBranch);
    pushChar('stem', monthStem); pushChar('branch', monthBranch);
    pushChar('stem', dayStem); pushChar('branch', dayBranch);
    if (hourBranch !== null) { pushChar('stem', hourStem); pushChar('branch', hourBranch); }

    var total = chars.length;
    var maxCount = Math.max.apply(null, counts);
    var minCount = Math.min.apply(null, counts);
    var strongest = [], weakest = [], lacking = [];
    for (var e = 0; e < 5; e++) {
      if (counts[e] === maxCount) strongest.push(e);
      if (counts[e] === minCount) weakest.push(e);
      if (counts[e] === 0) lacking.push(e);
    }
    // 보완하고 싶은 기운 하나: 없는 기운 우선, 그다음 덜 든 기운(단, 일간을 생하는 인성 계열은 제외하지 않음)
    var boost = weakest[0];
    if (lacking.length) boost = lacking[0];

    // ten gods of year/month/hour stems relative to day master
    var dayElem = STEM_ELEM[dayStem];
    var tenGods = {
      year: tenGodGroup(dayStem, yearStem),
      month: tenGodGroup(dayStem, monthStem),
      day: 0, // self
      hour: hourStem === null ? null : tenGodGroup(dayStem, hourStem)
    };

    // branch main elements for display
    return {
      effYear: effYear,
      profile: { year: y, month: m, day: d, hourBranch: hourBranch },
      birthTerm: { key: latest.key, lon: latest.lon, jd: latest.jd, kst: latest.kst },
      year: pillarOf(yearIdx),
      month: pillarOf(monthIdx),
      day: pillarOf(dayIdx),
      hour: hourIdx === null ? null : pillarOf(hourIdx),
      yearStem: yearStem, yearBranch: yearBranch, yearIdx: yearIdx,
      monthStem: monthStem, monthBranch: monthBranch, monthIdx: monthIdx,
      dayStem: dayStem, dayBranch: dayBranch, dayIdx: dayIdx,
      hourStem: hourStem, hourBranch: hourBranch, hourIdx: hourIdx,
      dayMaster: { stem: dayStem, char: STEMS[dayStem], elem: dayElem, yinYang: dayStem % 2 === 0 ? 'yang' : 'yin' },
      elements: counts,
      total: total,
      strongest: strongest,
      weakest: weakest,
      lacking: lacking,
      boost: boost,
      tenGods: tenGods,
      zodiacKey: ZODIAC_KEYS[yearBranch]
    };
  }

  /* ---------- Ten gods group ---------- */
  // 0 비겁(比劫) 1 식상(食傷) 2 재성(財星) 3 관성(官星) 4 인성(印星)
  function tenGodGroup(dayStem, otherStem) {
    var dm = STEM_ELEM[dayStem], oe = STEM_ELEM[otherStem];
    if (dm === oe) return 0;
    if (mod(dm + 1, 5) === oe) return 1; // 내가 생하는 기운
    if (mod(dm + 2, 5) === oe) return 2; // 내가 극하는 기운
    if (mod(oe + 2, 5) === dm) return 3; // 나를 극하는 기운
    return 4;                             // 나를 생하는 기운
  }

  /* ---------- Branch relations ---------- */
  var LIUHE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var SANHE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]]; // 申子辰 水 / 亥卯未 木 / 寅午戌 火 / 巳酉丑 金
  var HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
  var XING = [[2, 5], [5, 8], [8, 2], [1, 10], [10, 7], [7, 1], [0, 3], [3, 0]]; // + self (辰午酉亥)

  function hasPair(list, a, b) {
    return list.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); });
  }
  function inSanhe(a, b) {
    return SANHE.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0 && a !== b; });
  }

  function branchRelation(a, b) {
    if (a === b) return { type: 'same', delta: 0 };
    if (hasPair(LIUHE, a, b)) return { type: 'liuhe', delta: 16 };
    if (inSanhe(a, b)) return { type: 'sanhe', delta: 13 };
    if (mod(a - b, 12) === 6) return { type: 'chong', delta: -18 };
    if (hasPair(HAI, a, b)) return { type: 'hai', delta: -7 };
    if (hasPair(XING, a, b)) return { type: 'xing', delta: -8 };
    return { type: 'none', delta: 0 };
  }

  /* ---------- Deterministic RNG ---------- */
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Today ---------- */
  function dayPillarOf(y, m, d) {
    var idx = mod(jdn(y, m, d) + 49, 60);
    return { index: idx, stem: idx % 10, branch: idx % 12, stemChar: STEMS[idx % 10], branchChar: BRANCHES[idx % 12] };
  }

  function todayFortune(chart, today) {
    // today: {year, month, day} (local calendar date)
    var tp = dayPillarOf(today.year, today.month, today.day);
    var rel = tenGodGroup(chart.dayStem, tp.stem);
    var br = branchRelation(chart.dayBranch, tp.branch);
    var r = mulberry32(hashStr(['today', chart.yearIdx, chart.dayIdx, today.year, today.month, today.day].join('|')));

    var brBonus = br.delta * 0.45;
    var relBonus = [4, 3, 4, 2, 3][rel];
    var money = clamp(Math.round(50 + r() * 32 + (rel === 2 ? 14 : rel === 0 ? -5 : 0) + brBonus), 22, 99);
    var love = clamp(Math.round(50 + r() * 32 + (rel === 1 ? 9 : rel === 3 ? 3 : 0) + brBonus), 22, 99);
    var work = clamp(Math.round(50 + r() * 32 + (rel === 3 ? 12 : rel === 4 ? 6 : rel === 1 ? 3 : 0) + brBonus), 22, 99);
    var health = clamp(Math.round(50 + r() * 32 + (rel === 4 ? 8 : rel === 1 ? -3 : rel === 3 ? -2 : 0) + brBonus), 22, 99);
    var overall = clamp(Math.round((money + love + work + health) / 4 * 0.68 + (55 + r() * 30 + relBonus + brBonus) * 0.32), 25, 99);

    return {
      date: { year: today.year, month: today.month, day: today.day },
      dayPillar: tp,
      rel: rel,
      branchRel: br,
      scores: { overall: overall, money: money, love: love, work: work, health: health }
    };
  }

  /* ---------- 2027 丁未年 ---------- */
  var Y2027 = { stem: 3, branch: 7, name: '丁未', year: 2027 };

  function year2027(chart) {
    var rel = tenGodGroup(chart.dayStem, Y2027.stem);
    var yRel = branchRelation(chart.yearBranch, Y2027.branch);
    var dRel = branchRelation(chart.dayBranch, Y2027.branch);
    var r = mulberry32(hashStr(['y2027', chart.yearIdx, chart.dayIdx, chart.monthBranch].join('|')));
    var brBonus = yRel.delta * 0.8 + dRel.delta * 0.4;
    var relBonus = [3, 4, 5, 4, 5][rel];
    var money = clamp(Math.round(52 + r() * 30 + (rel === 2 ? 14 : rel === 0 ? -4 : 0) + brBonus * 0.4), 22, 99);
    var love = clamp(Math.round(52 + r() * 30 + (rel === 1 ? 8 : rel === 3 ? 4 : 0) + brBonus * 0.6), 22, 99);
    var work = clamp(Math.round(52 + r() * 30 + (rel === 3 ? 12 : rel === 4 ? 8 : rel === 1 ? 4 : 0) + brBonus * 0.4), 22, 99);
    var health = clamp(Math.round(52 + r() * 30 + (rel === 4 ? 7 : 0) + (yRel.type === 'chong' ? -8 : yRel.type === 'xing' ? -4 : 0)), 22, 99);
    var overall = clamp(Math.round((money + love + work + health) / 4 * 0.65 + (55 + r() * 28 + relBonus + brBonus * 0.5) * 0.35), 25, 99);
    return {
      year: 2027, stem: Y2027.stem, branch: Y2027.branch, name: Y2027.name,
      rel: rel, yearBranchRel: yRel, dayBranchRel: dRel,
      scores: { overall: overall, money: money, love: love, work: work, health: health }
    };
  }

  /* ---------- Compatibility ---------- */
  function compGain(myChart, otherChart) {
    // 내게 보완이 필요한 기운(chart.boost)을 상대가 얼마나 채워주는지
    var i = myChart.boost;
    var cnt = otherChart.elements[i];
    var omax = Math.max.apply(null, otherChart.elements);
    var gain = 0;
    if (cnt > 0) {
      if (cnt === omax && omax >= 2) gain = 8; // 상대의 대표 기운이 내가 원하는 기운
      else if (cnt >= 2) gain = 4;
      else gain = 2;
      if (myChart.elements[i] === 0) gain += 2; // 내게 아예 없던 기운이면 보너스
    }
    return Math.min(gain, 10);
  }

  function compatibility(chartA, chartB) {
    var yr = branchRelation(chartA.yearBranch, chartB.yearBranch);
    var dr = branchRelation(chartA.dayBranch, chartB.dayBranch);
    var gA = compGain(chartA, chartB);
    var gB = compGain(chartB, chartA);
    var gain = Math.min(14, gA + gB);
    var r = mulberry32(hashStr(['compat', chartA.yearIdx, chartA.dayIdx, chartB.yearIdx, chartB.dayIdx].join('|')));
    var score = clamp(Math.round(47 + yr.delta + dr.delta * 0.55 + gain + r() * 6), 18, 99);
    return {
      score: score,
      yearRel: yr,
      dayRel: dr,
      gainA: gA,
      gainB: gB,
      gain: gain
    };
  }

  /* ---------- Ranking (fixed 2027 table lives in content, core just sorts) ---------- */
  function rank2027(zodiacList) {
    return zodiacList.slice().map(function (z) { return { key: z.id, branch: z.branch, score: z.score2027 }; })
      .sort(function (a, b) { return b.score - a.score; });
  }

  return {
    STEMS: STEMS, BRANCHES: BRANCHES, STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM,
    ELEM_KEYS: ELEM_KEYS, ZODIAC_KEYS: ZODIAC_KEYS, TERMS: TERMS, Y2027: Y2027,
    mod: mod, clamp: clamp,
    jdn: jdn, toJD: toJD, jdToKST: jdToKST,
    solarLongitude: solarLongitude, termJD: termJD, solarTermsOfYear: solarTermsOfYear,
    sexagenaryIndex: sexagenaryIndex, pillarOf: pillarOf,
    getPillars: getPillars, tenGodGroup: tenGodGroup, branchRelation: branchRelation,
    dayPillarOf: dayPillarOf, todayFortune: todayFortune, year2027: year2027,
    compatibility: compatibility, rank2027: rank2027,
    hashStr: hashStr, mulberry32: mulberry32
  };
});
