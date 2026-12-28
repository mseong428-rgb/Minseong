'use strict';

/*
 * saju-eto-deploy — 사주 엔진 기반 상세 심층 리포트 생성기.
 * public/saju-core.js (명식·오행·십신·절기 계산) 와 public/eto-content.js (12지신/오행/십신 문구)를
 * 그대로 재사용해 서버에서 결정적으로 같은 품질의 리포트를 만든다. (외부 의존성 없음)
 *
 * buildReport(profile, lang) → report object
 *   report = { v, lang, title, meta, sections:[summary, dayun, outlook, love, career, monthly, actions] }
 */

const S = require('../public/saju-core.js');
const E = require('../public/eto-content.js');

const YEAR_NOW = 2026;
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function band(s) {
  return s >= 72 ? 'hi' : (s < 45 ? 'low' : 'mid');
}

function fmt(str, vars) {
  return String(str).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));
}

/* ============================================================
   Localized copy (ja / ko / en)
   ============================================================ */

const T = {
  ja: {
    reportTitle: '深層鑑定レポート',
    sec: {
      summary: { title: '総合鑑定', icon: '✨' },
      dayun: { title: '一生の大運カレンダー', icon: '🗓️' },
      outlook: { title: '2027–2029年 年間展望', icon: '🔭' },
      love: { title: '恋愛・結婚 深読み', icon: '💕' },
      career: { title: '仕事・お金 深読み', icon: '💼' },
      monthly: { title: '2027年 月別運勢', icon: '📅' },
      actions: { title: '幸運を呼ぶ開運アクション', icon: '🍀' },
    },
    dirForward: '順行（未来へ進む流れ）',
    dirReverse: '逆行（過去へ遡る流れ）',
    dayunIntro: '生まれたときから10年ごとに巡る「大運」の流れです。{dir}で、約{start}歳から始まるリズムで読んでいきます。{note}',
    dayunNoteUnknown: '（性別が未選択のため、生まれた年の陰陽をもとにした標準的な巡り方で計算しました）',
    ageFmt: '約{start}〜{end}歳',
    nowBadge: '現在',
    monthName: (m) => `${m}月`,
    monthIntro: '2027年（丁未年）の12か月を、月ごとの十神と地支のめぐりから読みました。スコアはその月の追い風の強さの目安です。',
    outlookIntro: '2027年から2029年までの3年間を、年の干支とあなたの命式の関係から読みました。',
    cardPillars: '命式',
    cardBirth: '生年月日',
    cardZodiac: '十二支',
    cardDayMaster: '日主',
    summaryLine: '{name}さんの命式は「{pillars}」。日主（自分自身の本質）は「{dayChar}」の{elemName}で、{nature}。強みは「{strength}」です。',
    summaryElem: '五行のバランスは 木{e0}・火{e1}・土{e2}・金{e3}・水{e4}（全{total}文字）。いちばん強いのは「{strong}」で、{trait}があなたの特技です。{boost}',
    summaryZodiac: '十二支のキャラクターは「{zname}」（{word}）。2027年（丁未年）の総合スコアは{score}点（{bandWord}）。{yText}',
    bandWord: { hi: '追い風の年', mid: '育てる年', low: '充電の年' },
    groupTheme: ['自分を立てる十年', '才能が花開く十年', '実りを収穫する十年', '責任と成長の十年', '学びと回復の十年'],
    groupText: [
      'この10年は「自分らしさ」と自立心が育つ時期です。仲間や同僚と力を合わせつつ、自分の意見をまっすぐ伝える場面が増えます。頑固になりすぎず、バランスをとると力が倍増します。',
      'この10年は表現力とひらめきが輝く時期です。言葉・文章・コンテンツ・創作など、自分の内側にあるものを外へ出すほどチャンスがついてきます。話が先走らないよう、最後までやり切るとさらに安定します。',
      'この10年は現実感覚と金運が前に出る時期です。仕事やお金で具体的な結果を作りやすく、計画を数字で管理すると力になります。欲が出やすいときこそ、出費と健康のバランスを大切に。',
      'この10年は責任と役割が大きくなる時期です。仕事・試験・昇進など、組織や社会の中でポジションを築きやすいとき。ルールとマナーを味方につけると評価が上がります。負担が重なったら、ひとりで抱え込まず分け合って。',
      'この10年は学びと内面が深まる時期です。勉強・資格・研究など土台を固めるのに向き、困ったときは目上の人や貴人の助けを得やすいときです。考えすぎて決断が遅れないよう、ときには思い切って動いてみて。',
    ],
    brTone: {
      liuhe: '日支と六合のやわらかな関係。人との縁がなめらかにつながり、誰かと一緒に進める事柄で良い分け前が回ってきます。',
      sanhe: '日支と三合の関係。同じ目標を持つ仲間と力を合わせやすい追い風の流れです。',
      same: '日支と同じ文字のめぐり。慣れ親しんだことを一つの場所で深く掘り下げるのに良い時期です。',
      chong: '日支と冲の関係。環境の変化や移動、切り替えが多くなりやすい時期です。大きな決断は急がず、もう一度確かめてから。',
      hai: '日支と害の関係。小さな行き違いが生まれやすいので、言葉をひと呼吸やわらげると流れが開けます。',
      xing: '日支と刑の関係。自分自身との葛藤が大きくなりやすいので、規則正しい生活と十分な休息が薬になります。',
      none: '日支との特別な合・冲はなく、穏やかなめぐりです。コツコツ続けることがいちばんの武器になります。',
    },
    yearAdvice: [
      '自分のペースを大切にしつつ、まわりと協力すると運が広がる年です。',
      '表現や発信が実を結びやすい年。学んだことをアウトプットすると吉。',
      '仕事やお金に具体的な成果が出やすい年。計画を数字で立てると強みになります。',
      '責任のある立場や新しい役割が巡ってくる年。誠実さが評価につながります。',
      '学び直しや準備に集中しやすい年。焦らず土台を固めると後半に効いてきます。',
    ],
    yearBr: {
      liuhe: '年の地支と六合で、人とのご縁が味方する年です。',
      sanhe: '年の地支と三合で、仲間と力を合わせやすい年です。',
      same: '年の地支と同じ巡りで、落ち着いて進めます。',
      chong: '年の地支と冲。環境の変化があるので、柔軟に構えましょう。',
      hai: '年の地支と害。小さな行き違いに気をつけて。',
      xing: '年の地支と刑。無理をせずペースを守りましょう。',
      none: '年の地支との大きな衝突はなく、穏やかな流れです。',
    },
    monthGuide: [
      '仲間や友だちと過ごすと元気がチャージされる月。自分の主張だけを押し通さなければ、良い知らせが舞い込みます。',
      '言葉とアイデアがよく回る月。文章・コンテンツ・趣味など、思いついたことを外に出してみると評価につながります。',
      'お金の感覚が研ぎ澄まされる月。収入と支出を数字で整理すると、しっかりした実りが生まれます。',
      'やるべきことは増えるものの、評価されやすい月。予定を整理して原則を守ると安心感が増します。',
      '頭も心も休ませたい月。勉強や資格の学び直し、たっぷりの睡眠が運を満たしてくれます。',
    ],
    monthKeyword: ['仲間と力を合わせる月', '表現と才能が光る月', '収入と支出を整える月', '仕事と責任が増す月', '学びと休息の月'],
    monthBr: {
      liuhe: '縁の流れがやわらかくつながる月です。',
      sanhe: '同じ目標の人と息が合いやすい月です。',
      same: '慣れた流れで安定して進める月です。',
      chong: '予定の変更や移動が多くなりがち。余裕を持って動きましょう。',
      hai: '小さな誤解が生まれないよう、言葉づかいに気をつけて。',
      xing: '敏感になりやすいので、無理せず休みながら進めましょう。',
      none: '穏やかな流れの中で、続けることが光ります。',
    },
    loveZodiac: '恋愛の土台を見る「日支（配偶者宮）」は「{zname}」。{word}タイプで、{zdesc}',
    loveStarName: '「{star}」',
    loveStrong: '命式に{star}の気が2つ以上あり、恋愛・結婚への意識が自然と高まりやすい人です。相手を大切にしたい気持ちが強く、関係を築く力があります。',
    loveMid: '命式に{star}の気がひとつあり、ご縁があれば自然と関係を深めていけるタイプです。受け身になりすぎず、一歩を踏み出すと流れが動きます。',
    loveQuiet: '命式のなかでは{star}の気が控えめなので、恋愛は「待つ」より「自分から選ぶ」ほうが向いています。好きな人や趣味の場に足を運ぶことが開運の近道です。',
    loveMatch: '相性の良い相手の十二支は{list}。{extra}',
    loveMatchExtra: '特に六合の相手とは、一緒にいるだけで安心できる空気が流れます。',
    love2027: '2027年の恋愛運スコアは{score}点。{text}',
    loveTips: [
      '不足しがちな{elemName}の気を身のまわりに（{colorName}・{direction}）。ご縁の流れを整えてくれます。',
      '気持ちは言葉に。感謝やうれしかったことを、その日のうちにひとつ伝えてみてください。',
      '相手の話を最後まで聞く「ひと呼吸」が、縁を深めるいちばんの鍵になります。',
    ],
    careerField: '命式で最も強い「{elemName}」の気は、{fields}といった分野と相性が良いです。',
    careerStyle: '仕事ぶりは「{tenGod}」（{tenGodShort}）のタイプ。{text}',
    careerMoneyHigh: '命式に財星が複数あり、お金への嗅覚と現実力があります。貯めるだけでなく、生み出す仕組みを作ると大きく育ちます。',
    careerMoneyLow: '命式の財星は控えめなので、派手な一発よりコツコツ貯める方式が向いています。毎月の自動積立と小さな副収入が力になります。',
    careerOrgHigh: '官星が複数あり、組織や資格、肩書きを活かすほど安定します。上司やルールとの信頼を築くと評価が早くなります。',
    careerOrgLow: '官星は控えめ。自由な働き方や専門性で勝負するほうが向いています。ただし締め切りと約束を守ることで信用が積み上がります。',
    career2027: '2027年の仕事運は{work}点、金運は{money}点。{workText} {moneyText}',
    careerTips: [
      '集中したいときは「{elemShort}」のアイテム（{item}）や{colorName}をデスクに置くと、仕事の流れが整います。',
      'お金は「先取り貯金」。毎月決まった日に自動で分けると、自然に貯まっていきます。',
      '仕事の頼まれごとは、受ける前に「いつまでに」を確認。{orgTip}',
    ],
    careerOrgTipHigh: '組織での信頼がそのまま資産になります。',
    careerOrgTipLow: '自分の時間を守ることが生産性を上げます。',
    actionsLack: '{elemName}を足すヒント',
    actionsBullets: [
      '{elemName}の気を日常に：{habit}',
      '開運カラー「{colorName}」を小物やスマホ壁紙に取り入れてみてください。',
      'ラッキーアイテム「{item}」を身近に置くと、気の流れが整います。',
      '{tenGodAction}',
    ],
    tenGodActions: [
      '週に一度は信頼できる友だちに連絡を。人とのつながりが運を運んできます。',
      '思いついたことをメモして、週にひとつは外へ発信してみましょう。',
      'お金の使い道を週に一度見直す時間を作ると、実りが大きくなります。',
      'やることを3つに絞ってから一日を始めると、評価がぐっと上がります。',
      '寝る前の10分読書か、早めの就寝を。学びと休息が運を満たします。',
    ],
  },

  ko: {
    reportTitle: '상세 심층 리포트',
    sec: {
      summary: { title: '종합 심층 풀이', icon: '✨' },
      dayun: { title: '평생 대운 캘린더', icon: '🗓️' },
      outlook: { title: '2027–2029년 연도별 전망', icon: '🔭' },
      love: { title: '연애·결혼 심층 풀이', icon: '💕' },
      career: { title: '직업·재물 풀이', icon: '💼' },
      monthly: { title: '2027년 월별 운세', icon: '📅' },
      actions: { title: '행운을 부르는 개운 액션', icon: '🍀' },
    },
    dirForward: '순행(앞으로 흐르는 방향)',
    dirReverse: '역행(뒤로 도는 방향)',
    dayunIntro: '태어난 때부터 10년마다 돌아오는 ‘대운’의 흐름이에요. {dir}으로 약 {start}세부터 시작하는 리듬으로 풀어 드려요.{note}',
    dayunNoteUnknown: ' (성별을 선택하지 않아 태어난 해의 음양을 기준으로 계산했어요.)',
    ageFmt: '약 {start}~{end}세',
    nowBadge: '지금',
    monthName: (m) => `${m}월`,
    monthIntro: '2027년(정미년) 12개월을 월별 십신과 지지의 흐름으로 읽었어요. 점수는 그 달의 순풍이 얼마나 센지를 나타내는 기준이에요.',
    outlookIntro: '2027년부터 2029년까지 3년의 흐름을 해의 간지와 내 명식의 관계로 읽었어요.',
    cardPillars: '명식',
    cardBirth: '생년월일',
    cardZodiac: '십이지',
    cardDayMaster: '일간',
    summaryLine: '{name} 님의 명식은 「{pillars}」. 일간(나 자신의 본질)은 ‘{dayChar}’의 {elemName} 기운으로, {nature}. 강점은 ‘{strength}’이에요.',
    summaryElem: '오행 밸런스는 목{e0}·화{e1}·토{e2}·금{e3}·수{e4}(전체 {total}글자). 가장 강한 것은 ‘{strong}’ 기운이고, {trait}이 나의 특기예요. {boost}',
    summaryZodiac: '십이지 캐릭터는 ‘{zname}’({word}). 2027년(정미년) 종합 점수는 {score}점({bandWord}). {yText}',
    bandWord: { hi: '순풍의 해', mid: '키워 가는 해', low: '충전의 해' },
    groupTheme: ['나를 세우는 10년', '재능이 꽃피는 10년', '결실을 거두는 10년', '책임과 성장의 10년', '배움과 회복의 10년'],
    groupText: [
      '이 10년은 ‘나다움’과 독립심이 커지는 시기예요. 친구·동료와 힘을 합치면 좋지만 고집과 승부욕이 과해지지 않게 균형을 잡는 게 관건이에요. 내 이름으로 무언가를 시작하기에 힘이 실리는 때입니다.',
      '이 10년은 표현력과 아이디어가 빛나는 시기예요. 말·글·콘텐츠·창작처럼 내 안의 것을 꺼내 보여줄수록 기회가 따라와요. 다만 말이 앞서지 않도록 마무리까지 챙기면 더 단단해집니다.',
      '이 10년은 현실 감각과 재물운이 앞서는 시기예요. 일과 돈에서 구체적인 결과를 만들기 좋고, 계획을 숫자로 바꿔 보는 것이 힘이 돼요. 욕심이 커질 때일수록 지출과 건강의 균형을 챙기세요.',
      '이 10년은 책임과 역할이 커지는 시기예요. 직장·시험·승진처럼 조직과 사회에서 자리를 잡기 좋고, 규칙과 매너를 내 편으로 만들면 평가가 올라가요. 부담이 몰릴 땐 혼자 다 짊어지지 말고 나눠 가지세요.',
      '이 10년은 배움과 내면이 깊어지는 시기예요. 공부·자격증·연구처럼 기초를 쌓기 좋고, 어려울 때 윗사람이나 귀인의 도움을 받기 쉬워요. 생각이 많아져 결정이 늦어지지 않도록 가끔은 과감하게 움직여 보세요.',
    ],
    brTone: {
      liuhe: '일지와 육합(六合)이라 사람과의 인연이 부드럽게 이어지고, 함께하는 일에서 좋은 몫이 돌아와요.',
      sanhe: '일지와 삼합(三合)이라 같은 목표를 가진 사람들과 힘을 모으기 좋은 흐름이에요.',
      same: '일지와 같은 글자라 익숙함이 강하고, 한 우물을 깊게 파기 좋은 시기예요.',
      chong: '일지와 충(冲)이라 환경 변화·이동·전환이 많을 수 있어요. 큰 결정은 서두르지 말고 한 번 더 확인하세요.',
      hai: '일지와 해(害)라 작은 오해가 생기기 쉬워요. 말을 한 박자 부드럽게 하면 흐름이 풀려요.',
      xing: '일지와 형(刑)이라 나 자신과의 싸움이 커질 수 있어요. 규칙적인 생활과 충분한 휴식이 약이 돼요.',
      none: '일지와 특별한 합·충 없이 무난한 흐름이에요. 꾸준함이 가장 큰 무기가 됩니다.',
    },
    yearAdvice: [
      '내 속도를 지키되 주변과 협력하면 운이 넓어지는 해예요.',
      '표현과 발신이 결실을 맺기 좋은 해. 배운 것을 밖으로 꺼내 보이면 길해요.',
      '일과 돈에서 구체적인 성과가 나오기 쉬운 해. 계획을 숫자로 세우면 힘이 돼요.',
      '책임 있는 자리나 새로운 역할이 다가오는 해. 성실함이 평가로 이어져요.',
      '배움과 준비에 집중하기 좋은 해. 서두르지 않고 기초를 다지면 뒤에 빛을 봐요.',
    ],
    yearBr: {
      liuhe: '해의 지지와 육합이라 사람과의 인연이 내 편이 돼요.',
      sanhe: '해의 지지와 삼합이라 동료와 힘을 모으기 좋은 해예요.',
      same: '해의 지지와 같은 글자라 차분하게 밀고 나가기 좋아요.',
      chong: '해의 지지와 충이라 환경 변화가 있을 수 있어요. 유연하게 대비하세요.',
      hai: '해의 지지와 해라 작은 엇갈림을 조심하세요.',
      xing: '해의 지지와 형이라 무리하지 말고 내 속도를 지키세요.',
      none: '해의 지지와 큰 충돌 없이 잔잔한 흐름이에요.',
    },
    monthGuide: [
      '동료·친구와 어울리면 기운이 충전되는 달. 내 고집만 앞세우지 않으면 좋은 소식이 들어와요.',
      '말과 아이디어가 잘 풀리는 달. 글·콘텐츠·취미처럼 떠오른 것을 밖으로 꺼내 보이면 칭찬이 따라와요.',
      '재물 감각이 예리해지는 달. 수입과 지출을 숫자로 정리하면 실속이 생겨요.',
      '해야 할 일은 늘지만 평가받기 좋은 달. 일정을 정리하고 원칙을 지키면 든든해져요.',
      '머리와 마음이 쉬고 싶어 하는 달. 공부나 자격증, 충분한 수면이 운을 채워 줘요.',
    ],
    monthKeyword: ['동료와 힘을 합치는 달', '표현과 재능이 빛나는 달', '수입과 지출을 다스리는 달', '일과 책임이 커지는 달', '배움과 휴식의 달'],
    monthBr: {
      liuhe: '인연의 흐름이 따뜻하게 이어지는 달이에요.',
      sanhe: '같은 목표의 사람과 손발이 잘 맞는 달이에요.',
      same: '익숙한 흐름이라 안정적으로 가기 좋은 달이에요.',
      chong: '일정 변경과 이동이 잦을 수 있으니 여유 있게 움직이세요.',
      hai: '작은 오해가 생기지 않도록 말조심하세요.',
      xing: '예민해지기 쉬우니 무리하지 말고 쉬어 가세요.',
      none: '무난한 흐름 속에서 꾸준함이 빛을 봐요.',
    },
    loveZodiac: '연애의 토대를 보는 일지(배우자 자리)는 ‘{zname}’. {word} 기질로, {zdesc}',
    loveStarName: '‘{star}’',
    loveStrong: '명식에 {star} 기운이 두 개 이상 있어 연애·결혼에 대한 감각이 자연스럽게 살아나는 타입이에요. 상대를 아끼려는 마음이 크고, 관계를 키우는 힘이 있어요.',
    loveMid: '명식에 {star} 기운이 하나 있어 인연이 닿으면 자연스럽게 관계를 깊게 만들어 가는 타입이에요. 너무 수동적으로만 있지 말고 한 걸음 먼저 다가가면 흐름이 움직여요.',
    loveQuiet: '명식 안에서 {star} 기운이 잔잔한 편이라 연애는 ‘기다리는 것’보다 ‘내가 고르는 것’이 잘 맞아요. 좋아하는 사람이나 취미가 있는 자리에 발걸음을 옮기는 것이 개운의 지름길이에요.',
    loveMatch: '잘 맞는 상대의 띠는 {list}. {extra}',
    loveMatchExtra: '특히 육합의 상대와는 함께 있는 것만으로 마음이 놓이는 편안한 기류가 흘러요.',
    love2027: '2027년 연애운 점수는 {score}점. {text}',
    loveTips: [
      '부족하기 쉬운 {elemName} 기운을 가까이하세요({colorName}·{direction}). 인연의 흐름이 부드러워져요.',
      '마음은 말로 표현하기. 고맙거나 좋았던 일을 그날 안에 한 가지 전해 보세요.',
      '상대의 이야기를 끝까지 들어 주는 ‘한 박자 여유’가 인연을 깊게 해요.',
    ],
    careerField: '명식에서 가장 강한 ‘{elemName}’ 기운은 {fields} 같은 분야와 잘 맞아요.',
    careerStyle: '일하는 스타일은 ‘{tenGod}’({tenGodShort}) 유형. {text}',
    careerMoneyHigh: '명식에 재성이 두 개 이상 있어 돈을 보는 눈과 현실 감각이 있어요. 모으는 데서 그치지 않고 수익을 만드는 구조를 만들면 크게 자라요.',
    careerMoneyLow: '명식의 재성은 잔잔한 편이라 한 방보다 꾸준히 모으는 방식이 잘 맞아요. 매달 자동 저축과 작은 부수입이 힘이 돼요.',
    careerOrgHigh: '관성이 두 개 이상 있어 조직·자격·직함을 살릴수록 안정적이에요. 윗사람과 규칙 사이의 신뢰를 쌓으면 평가가 빨라져요.',
    careerOrgLow: '관성은 잔잔한 편이에요. 자유로운 일 방식이나 전문성으로 승부하는 쪽이 잘 맞아요. 다만 마감과 약속을 지키면 신용이 차곡차곡 쌓여요.',
    career2027: '2027년 직장·학업운은 {work}점, 재물운은 {money}점. {workText} {moneyText}',
    careerTips: [
      '집중하고 싶은 날은 ‘{elemShort}’ 아이템({item})이나 {colorName}을 책상에 두면 일의 흐름이 정돈돼요.',
      '돈은 ‘선저축’. 매달 정해진 날에 자동으로 떼어 두면 자연스럽게 모여요.',
      '일 부탁을 받으면 “언제까지”를 먼저 확인하세요. {orgTip}',
    ],
    careerOrgTipHigh: '조직 안의 신뢰가 그대로 자산이 됩니다.',
    careerOrgTipLow: '내 시간을 지키는 것이 생산성을 높입니다.',
    actionsLack: '{elemName} 보충 힌트',
    actionsBullets: [
      '{elemName} 기운을 일상에: {habit}',
      '개운 컬러 ‘{colorName}’을 소품이나 휴대폰 배경에 써 보세요.',
      '행운 아이템 ‘{item}’을 가까이 두면 기운의 흐름이 정돈돼요.',
      '{tenGodAction}',
    ],
    tenGodActions: [
      '일주일에 한 번은 믿는 친구에게 연락해 보세요. 사람과의 연결이 운을 데려와요.',
      '떠오른 생각을 메모하고, 일주일에 하나는 밖으로 꺼내 보여 주세요.',
      '돈 쓸 곳을 일주일에 한 번 점검하는 시간을 만들면 결실이 커져요.',
      '할 일을 3개로 추린 뒤 하루를 시작하면 평가가 쑥 올라가요.',
      '자기 전 10분 독서나 일찍 자기. 배움과 휴식이 운을 채워 줘요.',
    ],
  },

  en: {
    reportTitle: 'Premium In-depth Report',
    sec: {
      summary: { title: 'In-depth Overview', icon: '✨' },
      dayun: { title: 'Lifetime Luck Calendar (Da-yun)', icon: '🗓️' },
      outlook: { title: '2027–2029 Year Outlook', icon: '🔭' },
      love: { title: 'Love & Marriage', icon: '💕' },
      career: { title: 'Career & Wealth', icon: '💼' },
      monthly: { title: '2027 Month-by-Month', icon: '📅' },
      actions: { title: 'Lucky Actions', icon: '🍀' },
    },
    dirForward: 'forward (toward the future)',
    dirReverse: 'reverse (backward)',
    dayunIntro: 'This is your Da-yun — the decade-by-decade luck cycle that turns from birth. It runs {dir} and begins around age {start}.{note}',
    dayunNoteUnknown: ' (Gender was not selected, so we used the standard year-polarity rule.)',
    ageFmt: 'approx. {start}–{end}',
    nowBadge: 'Now',
    monthName: (m) => MONTHS_EN[m - 1],
    monthIntro: 'The twelve months of 2027 (Year of Ding-Wei), read from each month’s Ten God and branch flow. The score shows how strong that month’s tailwind is.',
    outlookIntro: 'A three-year look at 2027–2029, read from each year’s pillar and how it meets your chart.',
    cardPillars: 'Chart',
    cardBirth: 'Birthday',
    cardZodiac: 'Zodiac',
    cardDayMaster: 'Day Master',
    summaryLine: 'Your chart is “{pillars}”. Your Day Master (your core self) is the {dayChar} {elemName} — {nature}. Your strength: {strength}.',
    summaryElem: 'Your five-element balance is Wood {e0} · Fire {e1} · Earth {e2} · Metal {e3} · Water {e4} (out of {total} characters). Your strongest energy is {strong}, and {trait} is your superpower. {boost}',
    summaryZodiac: 'Your zodiac character is the {zname} ({word}). In 2027 (Year of Ding-Wei) your overall score is {score} ({bandWord}). {yText}',
    bandWord: { hi: 'a tailwind year', mid: 'a growing year', low: 'a recharge year' },
    groupTheme: ['A decade of standing on your own', 'A decade of blooming talent', 'A decade of harvest', 'A decade of duty and growth', 'A decade of learning and recovery'],
    groupText: [
      'These ten years grow your individuality and independence. Team up with friends and peers, yet say your own mind clearly. Keep stubbornness in balance and your strength doubles.',
      'These ten years let expression and inspiration shine. The more you bring out what is inside — words, writing, content, craft — the more chances follow. Finish what you start and it steadies even further.',
      'These ten years bring practical sense and money luck forward. Concrete results in work and money come more easily; manage plans in numbers. When appetite grows, keep spending and health in balance.',
      'These ten years grow your responsibilities and roles. Work, exams and promotion favor building a position in an organization or society. Rules and courtesy lift your standing. When the load piles up, share it instead of carrying it alone.',
      'These ten years deepen learning and inner life. Study, qualifications and research build a firm base, and mentors or helpers are easier to find when you are stuck. Don’t let overthinking delay decisions — move boldly now and then.',
    ],
    brTone: {
      liuhe: 'Your day branch is in a gentle Six Harmony link: bonds flow smoothly and shared work brings a fair share back to you.',
      sanhe: 'Your day branch forms a Three Harmony: teammates who share your goal are easy to rally with.',
      same: 'Your day branch meets its own sign: a good period to dig deep in one place rather than scatter.',
      chong: 'Your day branch is in a Clash: changes, moves and switches come more often. Don’t rush big decisions — check once more.',
      hai: 'Your day branch is in a Harm link: small crossed wires appear easily; soften your words by one breath and the flow opens.',
      xing: 'Your day branch is in a Punishment link: inner friction can grow, so a steady routine and real rest are your medicine.',
      none: 'Your day branch has no special link or clash — a calm cycle. Consistency is your greatest weapon.',
    },
    yearAdvice: [
      'Keep your own pace while teaming up with others — your luck widens.',
      'A year for expression and sharing. Put what you learn out into the world.',
      'Concrete results in work and money; putting plans into numbers is your strength.',
      'New duties and roles come your way; sincerity earns recognition.',
      'A year to study and prepare. Build your foundation steadily and it pays off later.',
    ],
    yearBr: {
      liuhe: 'A Six Harmony year link — people and connections take your side.',
      sanhe: 'A Three Harmony year link — easy to gather strength with allies.',
      same: 'Same sign as the year — steady and calm progress.',
      chong: 'A Clash with the year branch — stay flexible as surroundings shift.',
      hai: 'A Harm link with the year — watch for small misunderstandings.',
      xing: 'A Punishment link with the year — don’t overdo it; keep your pace.',
      none: 'No major clash with the year — a gentle, steady flow.',
    },
    monthGuide: [
      'Time with friends and peers recharges you. Don’t push only your own view and good news rolls in.',
      'Words and ideas flow well. Share writing, content or hobbies and recognition follows.',
      'Money sense sharpens. Organize income and spending in numbers for solid gains.',
      'Tasks pile up but you are noticed. Clear your schedule, keep your principles and feel secure.',
      'Mind and body want rest. Studying, a qualification or plenty of sleep fills your luck.',
    ],
    monthKeyword: ['Team up with friends', 'Expression shines', 'Order your money', 'Duty grows', 'Learn and rest'],
    monthBr: {
      liuhe: 'Bonds flow warmly this month.',
      sanhe: 'Easy sync with people heading to the same goal.',
      same: 'A familiar flow — steady progress.',
      chong: 'Schedules and travel shift easily; leave some margin.',
      hai: 'Mind your words so small misunderstandings don’t grow.',
      xing: 'You may feel sensitive — rest rather than force it.',
      none: 'A calm flow where consistency shines.',
    },
    loveZodiac: 'Your day branch (the “spouse palace”) is the {zname} — the {word}. {zdesc}',
    loveStarName: 'the “{star}” star',
    loveStrong: 'Your chart holds two or more {star} energies, so love and marriage naturally wake up in you. You care deeply for a partner and have real skill at building a relationship.',
    loveMid: 'Your chart holds one {star} energy: when a connection appears you naturally deepen it. Don’t stay only on the receiving end — one first step sets the flow moving.',
    loveQuiet: 'The {star} energy is quiet in your chart, so choosing rather than waiting suits your love life. Visiting places with people or hobbies you love is your shortcut to luck.',
    loveMatch: 'Zodiac signs that harmonize well with you: {list}. {extra}',
    loveMatchExtra: 'With a Six Harmony partner especially, you feel at ease just being together.',
    love2027: 'Your 2027 love score is {score}. {text}',
    loveTips: [
      'Bring more {elemName} energy near you ({colorName}, {direction}) to smooth the flow of connections.',
      'Say it out loud: share one thank-you or happy moment before the day ends.',
      'One extra breath before replying is the surest key to deepening a bond.',
    ],
    careerField: 'The strongest energy in your chart, {elemName}, pairs well with fields such as {fields}.',
    careerStyle: 'Your working style is the “{tenGod}” ({tenGodShort}) type. {text}',
    careerMoneyHigh: 'With two or more Wealth stars, you have a sharp nose for money and practical sense. Beyond saving, build systems that create income and it grows large.',
    careerMoneyLow: 'Your Wealth stars are quiet, so steady saving suits you better than one big swing. Monthly automatic saving and a small side income are your power.',
    careerOrgHigh: 'With two or more Career stars, organizations, credentials and titles help you settle into stability. Trust with seniors and rules speeds up recognition.',
    careerOrgLow: 'Your Career stars are quiet — freedom and expertise suit you better. Still, keeping deadlines and promises quietly builds your credit.',
    career2027: 'Your 2027 work score is {work} and wealth score is {money}. {workText} {moneyText}',
    careerTips: [
      'On days you need focus, put a {elemShort} item ({item}) or {colorName} on your desk to settle the flow of work.',
      'Pay yourself first: an automatic transfer on a fixed day each month makes savings grow naturally.',
      'Before accepting a request at work, confirm “by when”. {orgTip}',
    ],
    careerOrgTipHigh: 'Trust inside an organization becomes an asset.',
    careerOrgTipLow: 'Protecting your own time raises your productivity.',
    actionsLack: 'Tip to add {elemName}',
    actionsBullets: [
      'Bring {elemName} into your routine: {habit}',
      'Try the lucky color {colorName} on a small item or your phone wallpaper.',
      'Keep your lucky item ({item}) close to settle the flow of energy.',
      '{tenGodAction}',
    ],
    tenGodActions: [
      'Message a trusted friend once a week — connections carry luck to you.',
      'Jot down ideas and share one of them with the world each week.',
      'Review where your money goes once a week and your harvest grows.',
      'Narrow your day to three tasks before starting and recognition climbs.',
      'Ten minutes of reading before bed, or an early night. Learning and rest fill your luck.',
    ],
  },
};

/* ============================================================
   Chart-based computations
   ============================================================ */

function constellationOf(profile) {
  const chart = S.getPillars({
    year: profile.year,
    month: profile.month,
    day: profile.day,
    hourBranch: profile.hourBranch,
  });
  return chart;
}

function pillarsText(chart) {
  const arr = [chart.year, chart.month, chart.day];
  if (chart.hour) arr.push(chart.hour);
  return arr.map((p) => p.stemChar + p.branchChar).join(' ');
}

function buildDayun(chart, profile) {
  const y = profile.year, m = profile.month, d = profile.day;
  const clock = profile.hourBranch === null ? 12 : profile.hourBranch * 2;
  const birthJd = S.toJD(y, m, d, clock, 0);

  let terms = [];
  [y - 1, y, y + 1].forEach((yy) => {
    try {
      terms = terms.concat(S.solarTermsOfYear(yy));
    } catch (e) { /* outside table — solar longitude fallback already inside solarTermsOfYear */ }
  });
  terms = terms.filter((t) => t && typeof t.jd === 'number').sort((a, b) => a.jd - b.jd);

  let prev = null, next = null;
  for (let i = 0; i < terms.length; i++) {
    if (terms[i].jd <= birthJd) prev = terms[i];
    else if (!next) next = terms[i];
  }
  if (!prev) prev = terms[0];
  if (!next) next = terms[terms.length - 1];

  const isYangYear = chart.yearStem % 2 === 0;
  let forward;
  let unknownGender = false;
  if (profile.gender === 'm') forward = isYangYear;
  else if (profile.gender === 'f') forward = !isYangYear;
  else {
    unknownGender = true;
    forward = isYangYear; // neutral convention: yang year → forward
  }

  const gapDays = Math.max(0.2, forward ? (next.jd - birthJd) : (birthJd - prev.jd));
  let startAge = Math.round(gapDays / 3); // 3 days ≈ 1 year
  if (!Number.isFinite(startAge) || startAge < 1) startAge = 1;
  if (startAge > 10) startAge = 10;

  const dir = forward ? 1 : -1;
  const ageNow = YEAR_NOW - profile.year;
  const cycles = [];
  for (let i = 1; i <= 8; i++) {
    const idx = S.mod(chart.monthIdx + dir * i, 60);
    const p = S.pillarOf(idx);
    const ageStart = startAge + (i - 1) * 10;
    const ageEnd = ageStart + 9;
    const tenGod = S.tenGodGroup(chart.dayStem, p.stem);
    const brRel = S.branchRelation(chart.dayBranch, p.branch);
    cycles.push({
      i,
      pillar: p.stemChar + p.branchChar,
      stemChar: p.stemChar,
      branchChar: p.branchChar,
      ageStart,
      ageEnd,
      calStart: y + ageStart,
      calEnd: y + ageEnd,
      stemElem: S.STEM_ELEM[p.stem],
      tenGod,
      brRel,
      current: ageNow >= ageStart && ageNow <= ageEnd,
    });
  }
  return { forward, unknownGender, startAge, cycles };
}

function monthlyScore(chart, m) {
  let mc;
  try {
    mc = S.getPillars({ year: 2027, month: m, day: 15, hourBranch: null });
  } catch (e) {
    mc = null;
  }
  if (!mc) {
    return { m, rel: 0, br: { type: 'none', delta: 0 }, score: 60 };
  }
  const rel = S.tenGodGroup(chart.dayStem, mc.monthStem);
  const br = S.branchRelation(chart.dayBranch, mc.monthBranch);
  const r = S.mulberry32(S.hashStr(['m2027', chart.yearIdx, chart.dayIdx, m].join('|')));
  const base = 50 + r() * 30 + [3, 4, 6, 3, 5][rel] + br.delta * 0.5;
  return { m, rel, br, score: S.clamp(Math.round(base), 25, 99) };
}

function yearOutlookScore(chart, year, stem, branch) {
  const rel = S.tenGodGroup(chart.dayStem, stem);
  const yRel = S.branchRelation(chart.yearBranch, branch);
  const dRel = S.branchRelation(chart.dayBranch, branch);
  const r = S.mulberry32(S.hashStr(['year', year, chart.yearIdx, chart.dayIdx, chart.monthBranch].join('|')));
  const base = 52 + r() * 24 + [3, 4, 5, 4, 5][rel] + (yRel.delta + dRel.delta * 0.5) * 0.45;
  return { rel, br: dRel, score: S.clamp(Math.round(base), 25, 99) };
}

function birthLabel(profile, lang) {
  if (lang === 'ja') return `${profile.year}年${profile.month}月${profile.day}日`;
  if (lang === 'ko') return `${profile.year}년 ${profile.month}월 ${profile.day}일`;
  return `${MONTHS_EN[profile.month - 1]} ${profile.day}, ${profile.year}`;
}

function countTenGods(chart) {
  const counts = [0, 0, 0, 0, 0];
  ['year', 'month', 'hour'].forEach((k) => {
    const g = chart.tenGods[k];
    if (typeof g === 'number' && g >= 0 && g <= 4) counts[g]++;
  });
  return counts;
}

function dominantIndex(counts) {
  let best = 0;
  for (let i = 1; i < counts.length; i++) {
    if (counts[i] > counts[best]) best = i;
  }
  return best;
}

/** 상대 띠(년지) 추천: 일지와 육합/삼합이 되는 지지 2~3개 */
function harmonyBranches(dayBranch) {
  const list = [];
  for (let b = 0; b < 12; b++) {
    if (b === dayBranch) continue;
    const rel = S.branchRelation(dayBranch, b).type;
    if (rel === 'liuhe') list.unshift({ b, rel });
    else if (rel === 'sanhe') list.push({ b, rel });
  }
  return list.slice(0, 3);
}

/* ============================================================
   Report builder
   ============================================================ */

function buildReport(profile, lang) {
  const L = T[lang] || T.ja;
  const chart = constellationOf(profile);
  const y2027 = S.year2027(chart);
  const dayun = buildDayun(chart, profile);
  const ui = E.UI[lang];

  const name = profile.name || '';
  const nameOrYou = name || (lang === 'ja' ? 'あなた' : lang === 'ko' ? '나' : 'you');
  const dayStemInfo = E.STEM_INFO[chart.dayStem];
  const dayElemName = E.ELEMENTS[chart.dayMaster.elem].name[lang];
  const z = E.ZODIAC[chart.yearBranch];
  const dayZ = E.ZODIAC[chart.dayBranch];
  const boostEl = E.ELEMENTS[chart.boost];
  const strongestEls = chart.strongest.map((i) => E.ELEMENTS[i].name[lang]).join(' / ');
  const totalChars = chart.total;

  /* ---------- summary ---------- */
  const p1 = fmt(L.summaryLine, {
    name: nameOrYou,
    pillars: pillarsText(chart),
    dayChar: chart.dayMaster.char,
    elemName: dayElemName,
    nature: dayStemInfo.nature[lang],
    strength: dayStemInfo.strength[lang],
  });

  let boostSentence;
  if (chart.lacking.indexOf(chart.boost) >= 0) {
    boostSentence = fmt(ui.lackSentence, { name: boostEl.name[lang], tip: boostEl.tip[lang] });
  } else {
    boostSentence = fmt(ui.elBoostSentence, { boost: boostEl.name[lang], tip: boostEl.tip[lang] });
  }
  const p2 = fmt(L.summaryElem, {
    e0: chart.elements[0], e1: chart.elements[1], e2: chart.elements[2], e3: chart.elements[3], e4: chart.elements[4],
    total: totalChars,
    strong: strongestEls,
    trait: E.ELEMENTS[chart.strongest[0]].trait[lang],
    boost: boostSentence,
  });

  const yBand = band(y2027.scores.overall);
  const p3 = fmt(L.summaryZodiac, {
    zname: z.name[lang],
    word: z.word[lang],
    score: y2027.scores.overall,
    bandWord: L.bandWord[yBand],
    yText: E.Y2027_TEXT.overall[yBand][lang],
  });

  /* ---------- dayun ---------- */
  const dayunItems = dayun.cycles.map((c) => ({
    age: fmt(L.ageFmt, { start: c.ageStart, end: c.ageEnd }),
    years: `${c.calStart}–${c.calEnd}`,
    pillar: c.pillar,
    theme: L.groupTheme[c.tenGod],
    text: `${L.groupText[c.tenGod]} ${L.brTone[c.brRel.type]}`,
    current: c.current,
    element: E.ELEMENTS[c.stemElem].short[lang],
  }));

  /* ---------- outlook 2027–2029 ---------- */
  const outlookDefs = [
    { year: 2027, stem: 3, branch: 7, glyph: '丁未', fixedScore: y2027.scores.overall },
    { year: 2028, stem: 4, branch: 8, glyph: '戊申' },
    { year: 2029, stem: 5, branch: 9, glyph: '己酉' },
  ];
  const outlookItems = outlookDefs.map((d) => {
    const o = yearOutlookScore(chart, d.year, d.stem, d.branch);
    const score = d.fixedScore !== undefined ? d.fixedScore : o.score;
    const tg = E.TEN_GODS[o.rel];
    return {
      year: d.year,
      glyph: d.glyph,
      score,
      keyword: `${tg[lang]} · ${tg.short[lang]}`,
      text: `${L.yearAdvice[o.rel]} ${L.yearBr[o.br.type]}`,
    };
  });

  /* ---------- love ---------- */
  const starGroup = profile.gender === 'm' ? 2 : (profile.gender === 'f' ? 3 : (chart.tenGods.year === 2 || chart.tenGods.month === 2 || chart.tenGods.hour === 2 ? 2 : 3));
  const starCount = (chart.tenGods.year === starGroup ? 1 : 0) + (chart.tenGods.month === starGroup ? 1 : 0) + (chart.tenGods.hour === starGroup ? 1 : 0);
  const starName = L.loveStarName.replace('{star}', E.TEN_GODS[starGroup][lang]);
  const starTemplate = starCount >= 2 ? L.loveStrong : (starCount === 1 ? L.loveMid : L.loveQuiet);
  const loveStarText = fmt(starTemplate, { star: starName });

  const harmon = harmonyBranches(chart.dayBranch);
  const harmonList = harmon.map((h) => E.ZODIAC[h.b].name[lang]).join(lang === 'en' ? ', ' : '・');
  const hasLiuhe = harmon.some((h) => h.rel === 'liuhe');
  const loveMatchText = fmt(L.loveMatch, { list: harmonList, extra: hasLiuhe ? L.loveMatchExtra : '' });
  const love2027Text = fmt(L.love2027, { score: y2027.scores.love, text: E.Y2027_TEXT.love[band(y2027.scores.love)][lang] });

  const loveParas = [
    fmt(L.loveZodiac, { zname: dayZ.name[lang], word: dayZ.word[lang], zdesc: dayZ.desc[lang] }),
    loveStarText,
    loveMatchText,
    love2027Text,
  ];
  const loveTips = [
    fmt(L.loveTips[0], { elemName: boostEl.name[lang], colorName: boostEl.colorName[lang], direction: boostEl.direction[lang] }),
    L.loveTips[1],
    L.loveTips[2],
  ];

  /* ---------- career ---------- */
  const tgCounts = countTenGods(chart);
  const domGroup = dominantIndex(tgCounts);
  const wealthCount = tgCounts[2];
  const careerCount = tgCounts[3];
  const strongElemIdx = chart.strongest[0];
  const careerFields = {
    ja: {
      wood: '企画・コンテンツ・教育・出版・ファッション・植物',
      fire: 'マーケティング・芸術・メディア・飲食・サービス',
      earth: '不動産・流通・福祉・行政・ものづくり',
      metal: '金融・IT・法務・品質管理・整理整頓に関わる仕事',
      water: '貿易・販売・カウンセリング・旅行・データや研究',
    },
    ko: {
      wood: '기획·콘텐츠·교육·출판·패션·식물',
      fire: '마케팅·예술·미디어·요식·서비스',
      earth: '부동산·유통·복지·행정·제조(제작)',
      metal: '금융·IT·법무·품질관리·정리정돈이 필요한 일',
      water: '무역·영업·상담·여행·데이터·연구',
    },
    en: {
      wood: 'planning, content, education, publishing, fashion and plants',
      fire: 'marketing, arts, media, food and service',
      earth: 'real estate, retail, welfare, administration and manufacturing',
      metal: 'finance, IT, legal, quality control and organizing',
      water: 'trade, sales, counseling, travel, data and research',
    },
  }[lang][E.ELEMENTS[strongElemIdx].key];

  const careerStyleText = {
    ja: [
      '自分の力で道を切り開く独立心があり、仲間と組むとさらに強くなる仕事ぶり。競い合うより、得意分野を分担すると力を発揮します。',
      'アイデアと表現力で価値を作る人。話す・書く・見せる仕事で力を発揮し、発信するほど評価がついてきます。',
      '現実的な成果や数字で結果を出すのが得意。コスト感覚と交渉力があり、事業やお金にまつわる場面で光ります。',
      '責任と信頼で評価されるタイプ。ルールや仕組みを整えるのが上手で、組織や資格を味方にすると安定して伸びます。',
      '学びと専門性で信頼を積み重ねる人。調査・研究・指導・サポートの分野と相性が良く、資格や知識が強みになります。',
    ],
    ko: [
      '자기 힘으로 길을 여는 독립심이 있고, 동료와 뭉칠수록 더 강해지는 일 스타일이에요. 경쟁하기보다 잘하는 분야를 나누면 힘을 발휘해요.',
      '아이디어와 표현력으로 가치를 만드는 사람. 말하거나 쓰고 보여 주는 일에서 힘을 발휘하고, 알릴수록 평가가 따라와요.',
      '현실적인 성과와 숫자로 결과를 내는 데 능숙한 타입. 원가 감각과 협상력이 있어 사업·돈과 얽힌 자리에서 빛나요.',
      '책임과 신뢰로 평가받는 타입. 규칙과 시스템을 정리하는 데 능하고, 조직·자격증을 내 편으로 만들면 안정적으로 성장해요.',
      '배움과 전문성으로 신뢰를 쌓는 사람. 조사·연구·지도·지원 분야와 잘 맞고, 자격증과 지식이 강점이 돼요.',
    ],
    en: [
      'An independent streak opens doors on your own — and you get even stronger when teamed up. Splitting strengths beats competing.',
      'You create value with ideas and expression. You shine in roles that speak, write and show; the more you share, the more recognition follows.',
      'You excel at practical results and numbers. A strong sense of cost and negotiation makes you shine in business and money settings.',
      'You earn trust through responsibility. Good at building rules and systems; organizations and credentials help you grow steadily.',
      'You build trust through learning and expertise. Research, teaching and support suit you, and qualifications are your strength.',
    ],
  }[lang][domGroup];

  const careerParas = [
    fmt(L.careerField, { elemName: E.ELEMENTS[strongElemIdx].name[lang], fields: careerFields }),
    fmt(L.careerStyle, { tenGod: E.TEN_GODS[domGroup][lang], tenGodShort: E.TEN_GODS[domGroup].short[lang], text: careerStyleText }),
    wealthCount >= 2 ? L.careerMoneyHigh : L.careerMoneyLow,
    careerCount >= 2 ? L.careerOrgHigh : L.careerOrgLow,
    fmt(L.career2027, {
      work: y2027.scores.work,
      money: y2027.scores.money,
      workText: E.Y2027_TEXT.work[band(y2027.scores.work)][lang],
      moneyText: E.Y2027_TEXT.money[band(y2027.scores.money)][lang],
    }),
  ];
  const careerTips = [
    fmt(L.careerTips[0], { elemShort: boostEl.short[lang], item: boostEl.item[lang], colorName: boostEl.colorName[lang] }),
    L.careerTips[1],
    fmt(L.careerTips[2], { orgTip: careerCount >= 2 ? L.careerOrgTipHigh : L.careerOrgTipLow }),
  ];

  /* ---------- monthly 2027 ---------- */
  const monthlyItems = [];
  for (let m = 1; m <= 12; m++) {
    const ms = monthlyScore(chart, m);
    monthlyItems.push({
      month: m,
      label: L.monthName(m),
      score: ms.score,
      keyword: L.monthKeyword[ms.rel],
      text: `${L.monthGuide[ms.rel]} ${L.monthBr[ms.br.type]}`,
    });
  }

  /* ---------- actions ---------- */
  const actionItems = [
    { label: ui.luckyColor, value: `${boostEl.colorName[lang]} (${boostEl.colorHex})` },
    { label: ui.luckyDir, value: boostEl.direction[lang] },
    { label: ui.luckyItem, value: boostEl.item[lang] },
    { label: ui.luckyHabit, value: boostEl.tip[lang] },
  ];
  chart.lacking.forEach((e) => {
    if (e === chart.boost) return;
    const el = E.ELEMENTS[e];
    actionItems.push({ label: fmt(L.actionsLack, { elemName: el.name[lang] }), value: el.tip[lang] });
  });
  const actionBullets = [
    fmt(L.actionsBullets[0], { elemName: boostEl.name[lang], habit: boostEl.tip[lang] }),
    fmt(L.actionsBullets[1], { colorName: boostEl.colorName[lang] }),
    fmt(L.actionsBullets[2], { item: boostEl.item[lang] }),
    L.tenGodActions[domGroup],
  ];

  /* ---------- assemble ---------- */
  const sections = [
    { id: 'summary', icon: L.sec.summary.icon, title: L.sec.summary.title, paragraphs: [p1, p2, p3] },
    {
      id: 'dayun',
      icon: L.sec.dayun.icon,
      title: L.sec.dayun.title,
      intro: fmt(L.dayunIntro, {
        dir: dayun.forward ? L.dirForward : L.dirReverse,
        start: dayun.startAge,
        note: dayun.unknownGender ? L.dayunNoteUnknown : '',
      }),
      items: dayunItems,
    },
    { id: 'outlook', icon: L.sec.outlook.icon, title: L.sec.outlook.title, intro: L.outlookIntro, items: outlookItems },
    { id: 'love', icon: L.sec.love.icon, title: L.sec.love.title, paragraphs: loveParas, tips: loveTips },
    { id: 'career', icon: L.sec.career.icon, title: L.sec.career.title, paragraphs: careerParas, tips: careerTips },
    { id: 'monthly', icon: L.sec.monthly.icon, title: L.sec.monthly.title, intro: L.monthIntro, items: monthlyItems },
    { id: 'actions', icon: L.sec.actions.icon, title: L.sec.actions.title, items: actionItems, bullets: actionBullets },
  ];

  return {
    v: 1,
    lang,
    title: L.reportTitle,
    meta: {
      name,
      birth: birthLabel(profile, lang),
      pillars: pillarsText(chart),
      timeKnown: chart.hour !== null,
      zodiac: { name: z.name[lang], hanja: z.hanjaName[lang], word: z.word[lang], file: z.file },
      dayMaster: { char: chart.dayMaster.char, element: E.ELEMENTS[chart.dayMaster.elem].name[lang] },
    },
    facts: {
      year: profile.year, month: profile.month, day: profile.day,
      hourBranch: profile.hourBranch, gender: profile.gender,
      pillars: pillarsText(chart),
      dayMaster: { char: chart.dayMaster.char, elem: E.ELEMENTS[chart.dayMaster.elem].key, yinYang: chart.dayMaster.yinYang },
      elements: {
        wood: chart.elements[0], fire: chart.elements[1], earth: chart.elements[2], metal: chart.elements[3], water: chart.elements[4],
      },
      strongest: chart.strongest.map((i) => E.ELEMENTS[i].key),
      lacking: chart.lacking.map((i) => E.ELEMENTS[i].key),
      boost: boostEl.key,
      tenGods: {
        year: E.TEN_GODS[chart.tenGods.year][lang],
        month: E.TEN_GODS[chart.tenGods.month][lang],
        hour: chart.tenGods.hour === null ? null : E.TEN_GODS[chart.tenGods.hour][lang],
      },
      zodiac: { ja: z.name.ja, ko: z.name.ko, en: z.name.en, file: z.file },
      dayBranchZodiac: dayZ.name[lang],
      year2027: y2027.scores,
    },
    sections,
  };
}

function boostElIdxSafe(chart) {
  const b = chart.boost;
  return (typeof b === 'number' && b >= 0 && b <= 4) ? b : 0;
}
/* ============================================================
   AI 결과 병합 (OpenAI 응답 검증·정규화)
   ============================================================ */

function cleanStr(s, maxLen) {
  if (typeof s !== 'string') return '';
  return s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen || 900);
}

function strArray(v, minCount, maxCount, maxLen) {
  if (!Array.isArray(v)) return null;
  const out = v.map((x) => cleanStr(x, maxLen)).filter((x) => x.length > 0);
  if (out.length < minCount) return null;
  return out.slice(0, maxCount);
}

/**
 * Merge an AI-written JSON into the engine report structure (numbers/pillars stay from engine).
 * Returns a new report object with source 'ai', or null if the AI payload is not usable.
 */
function mergeAiReport(engineReport, ai) {
  if (!ai || typeof ai !== 'object') return null;
  const rep = JSON.parse(JSON.stringify(engineReport));
  let applied = 0;

  const getSec = (id) => rep.sections.find((s) => s.id === id);

  // summary
  const summaryParas = strArray(ai.summary && ai.summary.paragraphs, 2, 5, 800);
  if (summaryParas) {
    getSec('summary').paragraphs = summaryParas;
    applied++;
  }

  // dayun
  const aiDayun = ai.dayun && Array.isArray(ai.dayun.items) ? ai.dayun.items : null;
  if (aiDayun) {
    const sec = getSec('dayun');
    const intro = cleanStr(ai.dayun.intro, 600);
    let filled = 0;
    const nextItems = sec.items.map((it, i) => {
      const a = aiDayun[i];
      if (!a || typeof a !== 'object') return it;
      const theme = cleanStr(a.theme, 60);
      const text = cleanStr(a.text, 800);
      if (!theme || !text) return it;
      filled++;
      return Object.assign({}, it, { theme, text });
    });
    if (filled >= Math.max(4, Math.floor(sec.items.length * 0.6))) {
      sec.items = nextItems;
      if (intro) sec.intro = intro;
      applied++;
    }
  }

  // outlook
  const aiOutlook = ai.outlook && Array.isArray(ai.outlook.items) ? ai.outlook.items : null;
  if (aiOutlook) {
    const sec = getSec('outlook');
    const intro = cleanStr(ai.outlook.intro, 600);
    if (intro) { sec.intro = intro; applied++; }
    let filled = 0;
    sec.items.forEach((it, i) => {
      const a = aiOutlook[i];
      if (!a || typeof a !== 'object') return;
      const keyword = cleanStr(a.keyword, 60);
      const text = cleanStr(a.text, 800);
      if (keyword && text) {
        it.keyword = keyword;
        it.text = text;
        filled++;
      }
    });
    if (filled < sec.items.length) {
      const orig = engineReport.sections.find((s) => s.id === 'outlook');
      sec.items = orig.items;
      if (!intro) sec.intro = orig.intro;
    } else applied++;
  }

  // love / career
  ['love', 'career'].forEach((id) => {
    const a = ai[id];
    if (!a || typeof a !== 'object') return;
    const sec = getSec(id);
    const paras = strArray(a.paragraphs, 2, 5, 800);
    const tips = strArray(a.tips, 2, 5, 400);
    if (paras) { sec.paragraphs = paras; applied++; }
    if (tips) { sec.tips = tips; applied++; }
  });

  // monthly
  const aiMonthly = ai.monthly && Array.isArray(ai.monthly.items) ? ai.monthly.items : null;
  if (aiMonthly) {
    const sec = getSec('monthly');
    let filled = 0;
    sec.items.forEach((it, i) => {
      const a = aiMonthly[i];
      if (!a || typeof a !== 'object') return;
      const keyword = cleanStr(a.keyword, 40);
      const text = cleanStr(a.text, 600);
      if (keyword && text) {
        it.keyword = keyword;
        it.text = text;
        filled++;
      }
    });
    if (filled < sec.items.length) {
      sec.items = engineReport.sections.find((s) => s.id === 'monthly').items;
    } else applied++;
  }

  // actions
  const aiActions = ai.actions && Array.isArray(ai.actions.bullets) ? ai.actions.bullets : null;
  if (aiActions) {
    const bullets = strArray(aiActions, 3, 6, 400);
    if (bullets) { getSec('actions').bullets = bullets; applied++; }
  }

  if (applied < 4) return null;
  rep.source = 'ai';
  return rep;
}

/** AI에게 넘길 facts 요약 (개인 식별 정보 제외) */
function buildAiInput(engineReport) {
  return {
    lang: engineReport.lang,
    meta: engineReport.meta,
    facts: engineReport.facts,
    dayun: engineReport.sections.find((s) => s.id === 'dayun').items.map((it) => ({
      age: it.age, years: it.years, pillar: it.pillar, current: !!it.current, engineTheme: it.theme,
    })),
    outlook: engineReport.sections.find((s) => s.id === 'outlook').items.map((it) => ({
      year: it.year, glyph: it.glyph, score: it.score, engineKeyword: it.keyword,
    })),
    monthly: engineReport.sections.find((s) => s.id === 'monthly').items.map((it) => ({
      month: it.month, score: it.score, engineKeyword: it.keyword,
    })),
    actions: engineReport.sections.find((s) => s.id === 'actions').items,
  };
}

module.exports = {
  buildReport,
  mergeAiReport,
  buildAiInput,
  cleanStr,
  strArray,
  _internal: { buildDayun, monthlyScore, yearOutlookScore, harmonyBranches },
};
