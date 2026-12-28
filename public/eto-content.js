/* =========================================================
   十二支占い — コンテンツ / ことば辞書 (ja / ko / en)
   ========================================================= */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ETO = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function yearsOf(branch) {
    var out = [];
    for (var y = 1940; y <= 2026; y++) {
      if (((y - 4) % 12 + 12) % 12 === branch) out.push(y);
    }
    return out;
  }

  /* ---------- 十二支キャラクター ---------- */
  var ZODIAC = [
    {
      id: 'rat', branch: 0, hanja: '子', file: 'eto-rat.png', elem: 4, score2027: 64,
      hanjaName: { ja: '子（ね）', ko: '자(子)', en: 'Zi (子)' },
      name: { ja: 'ねずみ', ko: '쥐', en: 'Rat' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: 'ちょこまか知恵もの', ko: '쫘르르 지혜꾼', en: 'tiny clever one' },
      desc: {
        ja: '小さい体に大きな知恵。チャンスを見つけるのがだれより上手な、縁起のいい子だよ。',
        ko: '작은 몸에 큰 지혜. 기회를 발견하는 재주가 누구보다 뛰어난 복덩이예요.',
        en: 'Tiny body, big brain. Quick to spot a good chance, and a lucky little friend to have around.'
      },
      y2027: {
        ja: '人に話すと運が動く年。ちょっとした工夫が評判になるよ。',
        ko: '누군가에게 말을 걸면 운이 움직여요. 작은 아이디어가 칭찬받는 해예요.',
        en: 'Speak up and luck moves. A small idea of yours gets noticed this year.'
      },
      short2027: { ja: '話すと運が動く', ko: '말 걸면 운이 움직여요', en: 'Speak up, luck moves' }
    },
    {
      id: 'ox', branch: 1, hanja: '丑', file: 'eto-ox.png', elem: 2, score2027: 52,
      hanjaName: { ja: '丑（うし）', ko: '축(丑)', en: 'Chou (丑)' },
      name: { ja: 'うし', ko: '소', en: 'Ox' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: 'こつこつ働きもの', ko: '묵묵한 일꾼', en: 'steady little worker' },
      desc: {
        ja: 'コツコツをいちばんの必殺技にしている、まじめでやさしい働きもの。',
        ko: '묵묵히 쌓아 올리는 성실함이 무기인 다정한 일꾼이에요.',
        en: 'Steady, patient, and kind — the hardest little worker around.'
      },
      y2027: {
        ja: 'あわてず自分のペースを守って。焦らないほど良いことが積み上がるよ。',
        ko: '서두르지 않고 내 속도를 지키세요. 조급해하지 않을수록 좋은 일이 쌓여요.',
        en: 'Keep your own pace. The less you rush, the more good things stack up.'
      },
      short2027: { ja: 'マイペースが吉', ko: '내 속도가 길해요', en: 'Own pace wins' }
    },
    {
      id: 'tiger', branch: 2, hanja: '寅', file: 'eto-tiger.png', elem: 0, score2027: 73,
      hanjaName: { ja: '寅（とら）', ko: '인(寅)', en: 'Yin (寅)' },
      name: { ja: 'とら', ko: '호랑이', en: 'Tiger' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: '堂々の勇気もの', ko: '당당한 용기쟁이', en: 'bold little hero' },
      desc: {
        ja: '堂々とした勇気の持ち主。みんなを引っぱるエネルギーにあふれているよ。',
        ko: '당당한 용기의 소유자. 모두를 이끄는 에너지가 넘쳐요.',
        en: 'Bold and brave, with enough spark to lead the whole group.'
      },
      y2027: {
        ja: '新しいことへの一歩が開く年。勢いはそのまま、休むのも忘れずにね。',
        ko: '새로운 도전에 한 걸음 내딛기 좋은 해. 기세는 그대로, 쉬는 것도 잊지 마세요.',
        en: 'A year to take a fresh step. Keep your momentum — and remember to rest.'
      },
      short2027: { ja: '新しき一歩の年', ko: '새로운 한 걸음의 해', en: 'A fresh first step' }
    },
    {
      id: 'rabbit', branch: 3, hanja: '卯', file: 'eto-rabbit.png', elem: 0, score2027: 88,
      hanjaName: { ja: '卯（う）', ko: '묘(卯)', en: 'Mao (卯)' },
      name: { ja: 'うさぎ', ko: '토끼', en: 'Rabbit' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: 'ふわふわ癒やしやさん', ko: '몽글몽글 힐러', en: 'fluffy peacemaker' },
      desc: {
        ja: 'ふわふわのやさしさと、人を見る目のある子。みんなをほっとさせる名人だよ。',
        ko: '몽글몽글 다정하고 사람 보는 눈이 밝아요. 모두를 안심시키는 달인이에요.',
        en: 'Soft-spoken, graceful, and a great judge of people. A natural peacemaker.'
      },
      y2027: {
        ja: '縁がふわっと広がる年。新しい出会いや趣味が、いい流れを運んでくるよ。',
        ko: '인연이 살포시 넓어지는 해. 새로운 만남이나 취미가 좋은 흐름을 데려와요.',
        en: 'Connections bloom. New meetings and hobbies bring a gentle wave of luck.'
      },
      short2027: { ja: '縁がふわっと広がる', ko: '인연이 살포시 넓어져요', en: 'Connections bloom' }
    },
    {
      id: 'dragon', branch: 4, hanja: '辰', file: 'eto-dragon.png', elem: 2, score2027: 70,
      hanjaName: { ja: '辰（たつ）', ko: '진(辰)', en: 'Chen (辰)' },
      name: { ja: 'たつ', ko: '용', en: 'Dragon' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: 'スケール大きいスター', ko: '스케일 큰 스타', en: 'big-dream star' },
      desc: {
        ja: 'スケールの大きな夢を抱く、堂々のスター気質。なぜか目立っちゃう運命だよ。',
        ko: '큰 꿈을 품는 당당한 스타 기질. 왠지 모르게 눈에 띄는 운명이에요.',
        en: 'Big dreams, big presence — a natural star who somehow always stands out.'
      },
      y2027: {
        ja: 'まわりを巻き込む企画が当たりやすい年。小さな目標から始めてみて。',
        ko: '주변을 끌어들이는 기획이 통하기 쉬운 해. 작은 목표부터 시작해 보세요.',
        en: 'Team projects hit the mark. Start with a small goal and watch it grow.'
      },
      short2027: { ja: '巻き込む企画が当たる', ko: '기획이 통하는 해', en: 'Team plans hit' }
    },
    {
      id: 'snake', branch: 5, hanja: '巳', file: 'eto-snake.png', elem: 1, score2027: 72,
      hanjaName: { ja: '巳（み）', ko: '사(巳)', en: 'Si (巳)' },
      name: { ja: 'へび', ko: '뱀', en: 'Snake' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: 'しっとり知恵もの', ko: '차분한 지혜자', en: 'calm wise one' },
      desc: {
        ja: 'しっとり落ち着いて、物事の本質を見ぬく知恵者。実は情に厚いところもあるよ。',
        ko: '차분히 가라앉아 본질을 꿰뚫는 지혜자. 사실은 정이 많은 면도 있어요.',
        en: 'Calm, deep, and sharp-eyed. Quiet on the outside, very loyal inside.'
      },
      y2027: {
        ja: 'じっくり研究するほど実りが出る年。お財布の見直しが金運アップのカギ。',
        ko: '차분히 연구할수록 열매가 맺히는 해. 지출 점검이 금운 상승의 열쇠예요.',
        en: 'Slow study pays off. Reviewing your spending is your golden key.'
      },
      short2027: { ja: '研究が実る・財布見直し', ko: '연구가 결실·지출 점검', en: 'Study pays, budgets shine' }
    },
    {
      id: 'horse', branch: 6, hanja: '午', file: 'eto-horse.png', elem: 1, score2027: 92,
      hanjaName: { ja: '午（うま）', ko: '오(午)', en: 'Wu (午)' },
      name: { ja: 'うま', ko: '말', en: 'Horse' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: '風のように自由人', ko: '바람 같은 자유인', en: 'free spirit' },
      desc: {
        ja: '風のように自由で、情熱のままにまっすぐ走る元気印。',
        ko: '바람처럼 자유롭고 정열을 따라 곧장 달리는 활력소예요.',
        en: 'Free as the wind and full of heart — runs straight at whatever lights a fire.'
      },
      y2027: {
        ja: '運気がぐんぐん上がる年！ 旅や新しい趣味が、さらに運を連れてきてくれるよ。',
        ko: '운기가 쑥쑥 오르는 해! 여행이나 새 취미가 운을 더 끌어와요.',
        en: 'Your luck climbs fast! Travel and fresh hobbies bring even more in.'
      },
      short2027: { ja: '運気ぐんぐん上昇', ko: '운기 쑥쑥 상승', en: 'Luck climbing fast' }
    },
    {
      id: 'sheep', branch: 7, hanja: '未', file: 'eto-sheep.png', elem: 2, score2027: 79,
      hanjaName: { ja: '未（ひつじ）', ko: '미(未)', en: 'Wei (未)' },
      name: { ja: 'ひつじ', ko: '양', en: 'Sheep' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: 'のんびり癒やし系', ko: '느긋한 힐링계', en: 'cozy soul' },
      desc: {
        ja: 'ぽかぽかのんびり、みんなと仲よくできる癒やし系。センスもいいんだよ。',
        ko: '새근새근 느긋하고 누구와도 사이좋은 힐링 계열. 감각도 좋아요.',
        en: 'Cozy, gentle, easy to get along with — and quietly stylish.'
      },
      y2027: {
        ja: '自分の年（本命年）だけど、実は心機一転のチャンス。無理せず新しい自分を育てて。',
        ko: '본명년(자기 띠의 해)이지만 새로 시작하는 기회. 무리하지 않으면서 새로운 나를 키워 보세요.',
        en: 'Your own year in the cycle — not an omen but a fresh start. Grow a new version of you, gently.'
      },
      short2027: { ja: '本命年・心機一転', ko: '본명년·새 출발', en: 'Own year, fresh start' }
    },
    {
      id: 'monkey', branch: 8, hanja: '申', file: 'eto-monkey.png', elem: 3, score2027: 77,
      hanjaName: { ja: '申（さる）', ko: '신(申)', en: 'Shen (申)' },
      name: { ja: 'さる', ko: '원숭이', en: 'Monkey' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: 'ひらめき名人', ko: '번뜩이는 재치꾼', en: 'clever spark' },
      desc: {
        ja: 'ひらめきと器用さの天才。ユーモアでその場をぱっと明るくしちゃうよ。',
        ko: '번뜩이는 재치와 손재주의 천재. 유머로 분위기를 순식간에 밝혀요.',
        en: 'Clever, nimble, and funny — can light up a room in seconds.'
      },
      y2027: {
        ja: '学びとチャレンジが実を結ぶ年。頭で考えたことをひとつ行動に移してみて。',
        ko: '배움과 도전이 열매를 맺는 해. 머릿속 생각 하나를 행동으로 옮겨 보세요.',
        en: 'Learning pays off. Pick one idea and actually try it.'
      },
      short2027: { ja: '学びと挑戦が実る', ko: '배움과 도전이 결실', en: 'Learn & try, it pays' }
    },
    {
      id: 'rooster', branch: 9, hanja: '酉', file: 'eto-rooster.png', elem: 3, score2027: 75,
      hanjaName: { ja: '酉（とり）', ko: '유(酉)', en: 'You (酉)' },
      name: { ja: 'とり', ko: '닭', en: 'Rooster' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: 'きっちり努力家', ko: '깔끔한 노력가', en: 'polished go-getter' },
      desc: {
        ja: 'こだわり屋さんの努力家。きっちり完璧に仕上げる力と、美しいものを愛でる心があるよ。',
        ko: '디테일을 챙기는 노력가. 깔끔하게 끝내는 힘과 아름다움을 알아보는 눈이 있어요.',
        en: 'Detail-loving perfectionist with an eye for beauty and effort to match.'
      },
      y2027: {
        ja: '努力がちゃんと認められる年。得意なことを発信するとさらにGood！',
        ko: '노력이 제대로 인정받는 해. 잘하는 것을 적극 알리면 더 좋아요!',
        en: 'Your effort gets noticed. Share what you are good at.'
      },
      short2027: { ja: '努力が認められる', ko: '노력이 인정받아요', en: 'Effort gets noticed' }
    },
    {
      id: 'dog', branch: 10, hanja: '戌', file: 'eto-dog.png', elem: 2, score2027: 60,
      hanjaName: { ja: '戌（いぬ）', ko: '술(戌)', en: 'Xu (戌)' },
      name: { ja: 'いぬ', ko: '개', en: 'Dog' },
      note: { ja: '', ko: '', en: '' },
      word: { ja: '頼れる相棒', ko: '든든한 단짝', en: 'loyal best friend' },
      desc: {
        ja: 'まっすぐで義理がたい、頼れる相棒タイプ。大切な人を守ろうとするやさしさがあるよ。',
        ko: '곧고 의리가 깊은 든든한 파트너 타입. 소중한 사람을 지키려는 다정함이 있어요.',
        en: 'Honest, loyal, and dependable — the friend who always has your back.'
      },
      y2027: {
        ja: '信頼が形になる年。まずは自分自身をいちばん大事にしてあげてね。',
        ko: '신뢰가 결과로 맺히는 해. 무엇보다 나 자신을 제일 아껴 주세요.',
        en: 'Trust turns into results. Put yourself first for a change.'
      },
      short2027: { ja: '信頼が形になる', ko: '신뢰가 결과로', en: 'Trust takes shape' }
    },
    {
      id: 'boar', branch: 11, hanja: '亥', file: 'eto-boar.png', elem: 4, score2027: 88,
      hanjaName: { ja: '亥（い）', ko: '해(亥)', en: 'Hai (亥)' },
      name: { ja: 'いのしし', ko: '돼지', en: 'Boar / Pig' },
      note: { ja: 'イノシシ', ko: '일본에선 멧돼지', en: 'wild boar in Japan' },
      word: { ja: 'まっすぐ親友タイプ', ko: '곧은 소울메이트', en: 'warm-hearted buddy' },
      desc: {
        ja: 'まっすぐで温かい、親友みたいな存在。食べると幸せになれるし、人を幸せにする力もあるよ。',
        ko: '곧고 따뜻한, 소울메이트 같은 존재. 잘 먹고 행복해지며 주변도 행복하게 하는 힘이 있어요.',
        en: 'Warm, straightforward, and the best kind of friend. Loves good food, and brings good luck with it.'
      },
      y2027: {
        ja: '人とのつながりが宝物になる年。感謝を言葉にすると運がめぐってくるよ。',
        ko: '사람과의 인연이 보물이 되는 해. 고마운 마음을 말로 전하면 운이 돌아와요.',
        en: 'Friendships become treasure. Say thanks out loud and luck circles back.'
      },
      short2027: { ja: 'つながりが宝物', ko: '인연이 보물', en: 'Friendships are treasure' }
    }
  ];
  ZODIAC.forEach(function (z) { z.years = yearsOf(z.branch); });

  /* ---------- 十干（日主の性質） ---------- */
  var STEM_INFO = [
    { char: '甲', elem: 0, yang: true, nature: { ja: '大樹', ko: '큰 나무', en: 'a tall tree' },
      desc: { ja: 'まっすぐ伸びる大樹のように、まわりを引っぱるリーダー気質。', ko: '곧게 뻗은 큰 나무처럼 앞장서는 리더 기질.', en: 'Like a tall tree reaching for the sky — a natural leader.' },
      strength: { ja: '決めたらぶれない、みんなの柱になれるところ', ko: '한번 정하면 흔들리지 않는 기둥 같은 점', en: 'steady as a pillar once you decide' },
      caution: { ja: 'ひとりで抱え込みやすいから、たまには甘えてね', ko: '혼자 다 안으려 하니 가끔은 기대도 돼요', en: 'you tend to carry it all alone — lean on someone sometimes' } },
    { char: '乙', elem: 0, yang: false, nature: { ja: '草花', ko: '풀꽃', en: 'a soft flower' },
      desc: { ja: 'やわらかな草花のように、しなやかで人を和ませる名人。', ko: '부드러운 풀꽃처럼 유연하고 사람을 편안하게 하는 달인.', en: 'Like a soft flower — flexible, graceful, and soothing to be around.' },
      strength: { ja: 'やわらかく寄り添えるところ', ko: '부드럽게 곁을 지켜 주는 점', en: 'gentle, flexible support' },
      caution: { ja: '流されやすいから、自分の「好き」を大事にね', ko: '휩쓸리기 쉬우니 내 ‘좋아함’을 챙기세요', en: 'easily swayed — keep hold of what you love' } },
    { char: '丙', elem: 1, yang: true, nature: { ja: '太陽', ko: '태양', en: 'the sun' },
      desc: { ja: '太陽のように明るくオープン。いるだけで場がぽかぽかになるよ。', ko: '태양처럼 밝고 솔직. 있는 것만으로 분위기가 따뜻해져요.', en: 'Sunny and open — warms up any room just by being there.' },
      strength: { ja: '場を明るくする太陽パワー', ko: '분위기를 밝히는 태양 에너지', en: 'sunny energy that lights a room' },
      caution: { ja: '勢いで突っ走りがち。ひと休みも大切だよ', ko: '기세로 달리기 쉬워요. 한숨 돌리기도 중요해요', en: 'you dash ahead — remember to pause' } },
    { char: '丁', elem: 1, yang: false, nature: { ja: '灯火', ko: '촛불', en: 'candlelight' },
      desc: { ja: '灯火のように、繊細で心を照らすやさしさの持ち主。', ko: '촛불처럼 섬세하고 마음을 밝혀 주는 다정한 사람.', en: 'Like candlelight — delicate, thoughtful, and quietly comforting.' },
      strength: { ja: '小さな気持ちの変化に気づけるやさしさ', ko: '작은 마음의 변화를 알아채는 섬세함', en: 'noticing tiny shifts in how people feel' },
      caution: { ja: '考えすぎて疲れやすいから、早めの休息を', ko: '생각이 많아 지치기 쉬우니 일찍 쉬세요', en: 'overthinking tires you — rest early' } },
    { char: '戊', elem: 2, yang: true, nature: { ja: '山', ko: '큰 산', en: 'a mountain' },
      desc: { ja: '大きな山のように、どっしり構えて動じない安心感。', ko: '큰 산처럼 묵직하게 버티는 든든함.', en: 'Like a mountain — steady, grounded, and calm.' },
      strength: { ja: 'どっしり頼れる安定感', ko: '묵직하게 믿음직스러운 안정감', en: 'rock-solid dependability' },
      caution: { ja: 'がんばりすぎ注意。たまには力をぬいてね', ko: '과하게 버티기 주의. 가끔은 힘을 빼세요', en: 'don’t over-grit — loosen up sometimes' } },
    { char: '己', elem: 2, yang: false, nature: { ja: '田畑', ko: '밭', en: 'a fertile field' },
      desc: { ja: '田んぼのように、まわりを育む包容力いっぱいの世話焼きさん。', ko: '밭처럼 주변을 키워 내는 포용력 가득한 돌봄형.', en: 'Like a fertile field — nurturing and quietly generous.' },
      strength: { ja: '人を育てる包容力', ko: '사람을 키워 내는 포용력', en: 'nurturing patience' },
      caution: { ja: 'まわりを気にかけすぎて自分を後回しにしがち', ko: '주변을 챙기다 나를 뒤로 미루기 쉬워요', en: 'you put yourself last — save some care for you' } },
    { char: '庚', elem: 3, yang: true, nature: { ja: '刀剣', ko: '칼', en: 'a sharp blade' },
      desc: { ja: '刃先のように、決断力があってはっきりしている行動派。', ko: '칼날처럼 결단력 있고 시원시원한 행동파.', en: 'Like a sharp blade — decisive, direct, and action-first.' },
      strength: { ja: '迷わず決められる潔さ', ko: '망설임 없는 결단력', en: 'clean, decisive action' },
      caution: { ja: 'まっすぐすぎて言葉が強く響くかも。やわらかさもプラスして', ko: '곧아서 말이 세게 들릴 수 있어요. 부드러움을 더해요', en: 'your directness can land hard — add softness' } },
    { char: '辛', elem: 3, yang: false, nature: { ja: '宝石', ko: '보석', en: 'a jewel' },
      desc: { ja: '宝石のように、きらりと光るセンスとこだわりの美学。', ko: '보석처럼 반짝이는 감각과 남다른 미의식.', en: 'Like a jewel — sparkle, taste, and a refined eye.' },
      strength: { ja: '細部までこだわる美意識', ko: '디테일까지 챙기는 미적 감각', en: 'refined taste for detail' },
      caution: { ja: '完璧を求めすぎて疲れたら、八割でよし！', ko: '완벽을 바라다 지치면 8할이면 충분!', en: 'chasing perfect? eighty percent is plenty' } },
    { char: '壬', elem: 4, yang: true, nature: { ja: '大海', ko: '큰 바다', en: 'the ocean' },
      desc: { ja: '大海のように、スケールが大きくて自由に広がる発想力。', ko: '큰 바다처럼 스케일 크고 자유롭게 뻗는 발상.', en: 'Like the ocean — big-hearted, free, and imaginative.' },
      strength: { ja: '大きく自由な発想力', ko: '크고 자유로운 발상', en: 'big, free imagination' },
      caution: { ja: '広がりすぎたアイデアは、ひとつに絞ると実るよ', ko: '넓어진 생각은 하나로 모으면 열매가 돼요', en: 'narrow your ideas to one and it grows' } },
    { char: '癸', elem: 4, yang: false, nature: { ja: '雨露', ko: '빗방울·이슬', en: 'rain and dew' },
      desc: { ja: '雨つゆのように、静かで細やか、人を潤すやさしさ。', ko: '이슬비처럼 잔잔하고 섬세하게 사람을 적셔 주는 다정함.', en: 'Like rain and dew — gentle, delicate, and quietly refreshing.' },
      strength: { ja: '細やかな気づきとやさしさ', ko: '섬세한 눈치와 다정함', en: 'delicate attentiveness' },
      caution: { ja: '気にしすぎて疲れたら、ぬるめのお風呂でリセット', ko: '너무 신경 쓰다 지치면 미지근한 목욕으로 리셋', en: 'when worry tires you, a warm bath resets you' } }
  ];

  /* ---------- 五行 ---------- */
  var ELEMENTS = [
    {
      key: 'wood', kanji: '木', hex: '#7FB069', soft: '#E7F2DC',
      name: { ja: '木（もく）', ko: '목(木)', en: 'Wood' }, short: { ja: '木', ko: '목', en: 'Wood' },
      colorName: { ja: 'わかくさ色', ko: '연두색', en: 'leaf green' }, colorHex: '#86C166',
      direction: { ja: '東', ko: '동쪽', en: 'East' }, season: { ja: '春', ko: '봄', en: 'spring' },
      trait: { ja: '成長・発想・やさしさ', ko: '성장·기획·다정함', en: 'growth · ideas · kindness' },
      tip: { ja: '観葉植物やグリーンの小物を身近に置いて。朝のさんぽも◎', ko: '관엽식물이나 초록 소품을 가까이 두세요. 아침 산책도 좋아요.', en: 'Keep a green plant close by and take a morning walk.' },
      item: { ja: '観葉植物・グリーンの小物', ko: '관엽식물·초록 소품', en: 'a green plant or accessory' }
    },
    {
      key: 'fire', kanji: '火', hex: '#F27A6E', soft: '#FCE4E0',
      name: { ja: '火（か）', ko: '화(火)', en: 'Fire' }, short: { ja: '火', ko: '화', en: 'Fire' },
      colorName: { ja: 'コーラルレッド', ko: '산호색 빨강', en: 'coral red' }, colorHex: '#F27A6E',
      direction: { ja: '南', ko: '남쪽', en: 'South' }, season: { ja: '夏', ko: '여름', en: 'summer' },
      trait: { ja: '情熱・表現・華やかさ', ko: '열정·표현·화려함', en: 'passion · expression · sparkle' },
      tip: { ja: '小さなキャンドルや赤・ピンクの小物で、運気に火を灯して。', ko: '작은 캔들이나 빨강·핑크 소품으로 운기에 불을 밝히세요.', en: 'Light a small candle or add a red or pink accent.' },
      item: { ja: 'キャンドル・赤やピンクの小物', ko: '캔들·빨강·핑크 소품', en: 'a candle or something red or pink' }
    },
    {
      key: 'earth', kanji: '土', hex: '#E2A83A', soft: '#FBF0D5',
      name: { ja: '土（ど）', ko: '토(土)', en: 'Earth' }, short: { ja: '土', ko: '토', en: 'Earth' },
      colorName: { ja: 'やまぶき色', ko: '노란색', en: 'golden yellow' }, colorHex: '#E8B33C',
      direction: { ja: '中央・南西', ko: '중앙·남서쪽', en: 'center & southwest' }, season: { ja: '四季の変わり目', ko: '계절의 갈림길', en: 'seasonal shifts' },
      trait: { ja: '安定・信頼・包容力', ko: '안정·신뢰·포용력', en: 'stability · trust · warmth' },
      tip: { ja: '焼き物のカップや黄色い小物を。規則正しい生活がいちばんの開運。', ko: '도자기 컵이나 노란 소품을. 규칙적인 생활이 최고의 개운법이에요.', en: 'Use a ceramic cup or yellow accent; a steady routine is your best luck charm.' },
      item: { ja: '焼き物のカップ・黄色い小物', ko: '도자기 컵·노란 소품', en: 'a ceramic cup or yellow accent' }
    },
    {
      key: 'metal', kanji: '金', hex: '#B9B3A6', soft: '#F1EEE6',
      name: { ja: '金（ごん）', ko: '금(金)', en: 'Metal' }, short: { ja: '金', ko: '금', en: 'Metal' },
      colorName: { ja: '白とゴールド', ko: '흰색·골드', en: 'white & gold' }, colorHex: '#E4D6AE',
      direction: { ja: '西', ko: '서쪽', en: 'West' }, season: { ja: '秋', ko: '가을', en: 'autumn' },
      trait: { ja: '決断・美意識・整理整頓', ko: '결단·미의식·정리정돈', en: 'decision · taste · order' },
      tip: { ja: '白やゴールドの小物、身のまわりの整理整頓で運気すっきり。', ko: '흰색·골드 소품, 주변 정리정돈으로 운기를 맑게.', en: 'White or gold accents and a tidy desk clear your luck.' },
      item: { ja: '白やゴールドの小物', ko: '흰색·골드 소품', en: 'white or gold accessories' }
    },
    {
      key: 'water', kanji: '水', hex: '#5AA9E6', soft: '#DDEFFA',
      name: { ja: '水（すい）', ko: '수(水)', en: 'Water' }, short: { ja: '水', ko: '수', en: 'Water' },
      colorName: { ja: 'そらいろ', ko: '하늘색', en: 'sky blue' }, colorHex: '#5AA9E6',
      direction: { ja: '北', ko: '북쪽', en: 'North' }, season: { ja: '冬', ko: '겨울', en: 'winter' },
      trait: { ja: '知恵・流れ・柔軟さ', ko: '지혜·흐름·유연함', en: 'wisdom · flow · flexibility' },
      tip: { ja: 'こまめに水を飲んで、青い小物や入浴でリフレッシュ。', ko: '물을 자주 마시고 파란 소품·반신욕으로 리프레시.', en: 'Drink water often; blue accents and a warm bath refresh your luck.' },
      item: { ja: '青い小物・入浴剤', ko: '파란 소품·입욕제', en: 'something blue or a bath soak' }
    }
  ];

  /* ---------- 通変星（十神）グループ ---------- */
  var TEN_GODS = [
    {
      ja: '比劫', ko: '비겁', en: 'Peers',
      short: { ja: '仲間・自分らしさ', ko: '동료·나다움', en: 'friends · being yourself' },
      today: {
        ja: '今日は自分の気持ちに正直に。友だちと話すと元気チャージ！',
        ko: '오늘은 내 마음에 솔직하게. 친구와 수다 떨면 기운이 충전돼요!',
        en: 'Be true to yourself today — chatting with a friend recharges you!'
      }
    },
    {
      ja: '食傷', ko: '식상', en: 'Expression',
      short: { ja: '表現・ひらめき', ko: '표현·재치', en: 'words · ideas' },
      today: {
        ja: '言葉とひらめきが光る日。思いついたことをメモしておくと吉。',
        ko: '말과 아이디어가 빛나는 날. 떠오른 생각을 메모해 두면 길해요.',
        en: 'Words and ideas shine today. Jot down whatever pops into your head.'
      }
    },
    {
      ja: '財星', ko: '재성', en: 'Wealth',
      short: { ja: 'お金・現実力', ko: '재물·현실감각', en: 'money · practical sense' },
      today: {
        ja: 'お財布の感覚が冴える日。欲しいものより「本当に使えるもの」を選んで。',
        ko: '지갑 감각이 예리한 날. 갖고 싶은 것보다 ‘정말 쓸모 있는 것’을 고르세요.',
        en: 'Your money sense is sharp. Choose what you will truly use over what you want.'
      }
    },
    {
      ja: '官星', ko: '관성', en: 'Career',
      short: { ja: '仕事・責任', ko: '일·책임', en: 'work · duty' },
      today: {
        ja: 'やるべきことがはかどる日。ルールを味方につけると評価アップ。',
        ko: '해야 할 일이 술술 풀리는 날. 규칙을 내 편으로 만들면 평가가 올라요.',
        en: 'Tasks flow today. Play by the rules and you will earn extra credit.'
      }
    },
    {
      ja: '印星', ko: '인성', en: 'Support',
      short: { ja: '学び・守り', ko: '배움·보호', en: 'learning · rest' },
      today: {
        ja: '頭も心も充電に向く日。本を読んだり、早めに休むのが正解。',
        ko: '머리와 마음 모두 충전하기 좋은 날. 책을 읽거나 일찍 쉬는 게 정답.',
        en: 'A day to recharge. Read a little and turn in early.'
      }
    }
  ];

  /* ---------- 今日の運勢テキスト（点数帯別） ---------- */
  var TODAY_TEXT = {
    overall: {
      hi: { ja: 'ふわっと追い風の日。思いついたらすぐ動くと◎', ko: '살랑살랑 순풍이 부는 날. 떠오르면 바로 움직이면 좋아요.', en: 'A gentle tailwind day — act on ideas right away.' },
      mid: { ja: 'のんびりいつも通りで十分。小さな達成を大切に。', ko: '느긋하게 평소대로면 충분해요. 작은 성취를 소중히.', en: 'An ordinary, easy day. Enjoy the small wins.' },
      low: { ja: 'ちょっとだけ休憩モード。無理せず自分にやさしくね。', ko: '살짝 쉬어 가는 날. 무리하지 말고 나에게 다정하게.', en: 'A rest-ish day. Go easy and be kind to yourself.' }
    },
    money: {
      hi: { ja: '思いがけないお得に出会えそう。欲しかったものを見直すと吉。', ko: '뜻밖의 이득을 만날 수 있어요. 사고 싶던 것을 다시 보면 좋아요.', en: 'A bargain might find you — revisit something you wanted.' },
      mid: { ja: 'ムダづかい注意報。固定費をチェックすると小さな幸せ。', ko: '낭비 주의보. 고정 지출을 점검하면 소소한 행복이 와요.', en: 'Watch little splurges; checking subscriptions brings a tiny win.' },
      low: { ja: '今日はお財布はお休み。買い物は明日の楽しみに取っておいて。', ko: '오늘은 지갑을 쉬게 해 주세요. 쇼핑은 내일의 즐거움으로.', en: 'Give your wallet a day off; save shopping for tomorrow.' }
    },
    love: {
      hi: { ja: '笑顔がまぶしい日。好きな人に話しかけるなら今日！', ko: '미소가 반짝이는 날. 좋아하는 사람에게 말 걸기 딱 좋아요!', en: 'Your smile shines — a great day to say hi to your crush.' },
      mid: { ja: 'やさしい言葉が恋の栄養。返事はゆっくりでも大丈夫。', ko: '다정한 말 한마디가 사랑의 영양. 답장은 천천히여도 괜찮아요.', en: 'Kind words feed love. No rush on replies.' },
      low: { ja: '自分の気持ちを大切に。無理に合わせなくて大丈夫だよ。', ko: '내 마음을 소중히. 억지로 맞추지 않아도 괜찮아요.', en: 'Put your own feelings first. No need to force anything.' }
    },
    work: {
      hi: { ja: '集中力ばっちり。難しい課題も「まず5分」で片づくよ。', ko: '집중력이 짱짱. 어려운 일도 ‘일단 5분’만 하면 풀려요.', en: 'Laser focus. Even hard tasks give way if you start with five minutes.' },
      mid: { ja: 'リストを作って一つずつ。確実に前に進める日。', ko: '목록을 만들어 하나씩. 착실히 앞으로 나아가는 날.', en: 'Make a list and tick things off steadily.' },
      low: { ja: '詰め込みは禁物。休憩をこまめに入れると能率アップ。', ko: '벼락치기는 금물. 짬짬이 쉬어야 효율이 올라요.', en: 'Don’t cram; short breaks boost your output.' }
    },
    health: {
      hi: { ja: '体も心も軽やか。外に出て風を感じると最高。', ko: '몸도 마음도 가벼워요. 밖에 나가 바람을 쐬면 최고.', en: 'Body and mind feel light — get outside for some air.' },
      mid: { ja: '水分をこまめに。早めの就寝が明日の運気を上げるよ。', ko: '물을 자주 마시고 일찍 자면 내일 운이 올라가요.', en: 'Sip water and sleep a bit early to lift tomorrow’s luck.' },
      low: { ja: '今日は無理のない範囲で。温かいものを食べてゆっくり休んで。', ko: '오늘은 무리하지 말고 따뜻한 음식을 먹고 푹 쉬세요.', en: 'Take it easy — warm food and proper rest.' }
    }
  };

  /* ---------- 2027年 運勢テキスト（点数帯別） ---------- */
  var Y2027_TEXT = {
    overall: {
      hi: { ja: '2027年はあなたの本領発揮！ 種まきがぐんぐん育つ年。', ko: '2027년은 당신의 진가가 발휘되는 해! 뿌린 씨앗이 쑥쑥 자라요.', en: '2027 is your time to shine — seeds you plant grow fast.' },
      mid: { ja: '2027年はじっくり育てる年。小さな習慣が一年後の宝物に。', ko: '2027년은 차분히 키워 가는 해. 작은 습관이 일 년 뒤 보물이 돼요.', en: '2027 is for patient growing — small habits become treasure.' },
      low: { ja: '2027年は守りと充電の年。無理せず自分をいたわると流れが変わるよ。', ko: '2027년은 지킴과 충전의 해. 무리하지 않고 나를 아끼면 흐름이 바뀌어요.', en: '2027 is for protecting and recharging; care for yourself and the tide turns.' }
    },
    money: {
      hi: { ja: '収入アップのチャンス。資格や副収入など新しい道が開くよ。', ko: '수입 상승 찬스. 자격증·부수입 등 새로운 길이 열려요.', en: 'A raise-up chance: new paths like skills or side income open.' },
      mid: { ja: '貯める習慣が力になる年。毎月の積み立てを決めて。', ko: '모으는 습관이 힘이 되는 해. 매달 저축액을 정해 보세요.', en: 'Saving habits pay: set a monthly amount.' },
      low: { ja: '大きな出費は慎重に。使う前に一晩考えるだけで守れるよ。', ko: '큰 지출은 신중히. 쓰기 전에 하룻밤 고민하면 지켜져요.', en: 'Be careful with big spends — sleep on it a night.' }
    },
    love: {
      hi: { ja: 'ご縁が花開く年。すてきな出会いや関係の深まりが期待できるよ。', ko: '인연이 꽃피는 해. 멋진 만남과 관계의 깊어짐이 기대돼요.', en: 'Romance blooms — sweet meetings and deeper bonds are on the way.' },
      mid: { ja: 'ゆっくり距離を縮める年。素直な気持ちが味方してくれる。', ko: '천천히 가까워지는 해. 솔직한 마음이 내 편이 돼요.', en: 'Draw closer at your own pace; honesty works in your favor.' },
      low: { ja: '気持ちのすれ違いに注意。言葉にする前にひと呼吸おいてね。', ko: '마음의 엇갈림 주의. 말하기 전에 한 박자 쉬어 가세요.', en: 'Watch for crossed wires; pause before you speak.' }
    },
    work: {
      hi: { ja: '評価アップの年。チャレンジしたいことがあるなら向いているよ。', ko: '평가 상승의 해. 도전하고 싶은 일이 있다면 딱 좋아요.', en: 'Recognition rises — a good year to take on a challenge.' },
      mid: { ja: 'コツコツが実る年。学び直しや資格が未来の武器になる。', ko: '꾸준함이 맺히는 해. 재교육·자격증이 미래의 무기가 돼요.', en: 'Steady work pays; studying or a qualification becomes your weapon.' },
      low: { ja: '環境の変化に戸惑ったら、信頼できる人に相談してみて。', ko: '환경 변화에 당황된다면 믿는 사람에게 상담해 보세요.', en: 'If changes rattle you, lean on someone you trust.' }
    },
    health: {
      hi: { ja: '体力も気力も満ちる年。新しい運動を始めるのにぴったり。', ko: '체력과 의욕이 넘치는 해. 새 운동을 시작하기 딱이에요.', en: 'Energy is plentiful — a great year to start a new workout.' },
      mid: { ja: '睡眠を味方に。時々立ち止まる時間も大切にしてね。', ko: '수면을 내 편으로. 가끔 멈춰 쉬어 가는 시간도 소중해요.', en: 'Make sleep your ally, and pause now and then.' },
      low: { ja: '疲れたら早めに休んで。こまめな健康チェックが安心を呼ぶよ。', ko: '피곤하면 일찍 쉬세요. 잦은 건강 체크가 안심을 불러와요.', en: 'Rest early when tired; regular checkups bring peace of mind.' }
    }
  };

  /* ---------- 相性テキスト ---------- */
  var COMPAT_TEXT = {
    liuhe: {
      ja: '見ているだけで安心できる、息ぴったりの「六合」カップル。一緒にいると自然と笑顔になれるよ。',
      ko: '보고만 있어도 안심되는 찰떡 ‘육합’ 커플. 함께 있으면 저절로 웃음이 나요.',
      en: 'A Six Harmony match — comfortable at a glance and smiling together before you know it.'
    },
    sanhe: {
      ja: '同じ景色をめざせる「三合」の仲よしコンビ。お出かけもおしゃべりも弾むよ。',
      ko: '같은 풍경을 바라보는 ‘삼합’ 단짝 콤비. 나들이도 수다도 신나요.',
      en: 'A Three Harmony duo with the same vision — trips and talks both sparkle.'
    },
    same: {
      ja: '同じ地支の「仲間」どうし。気がつけば似ていて、安心して素の自分でいられるよ。',
      ko: '같은 지지의 ‘동료’ 사이. 알다 보면 닮아 있고, 있는 그대로 편안해요.',
      en: 'Same-sign buddies — alike in surprising ways and easy to be yourself with.'
    },
    none: {
      ja: 'ほどよい距離感のふつうの相性。おたがいの違いを楽しめるとなおGood！',
      ko: '적당한 거리감의 무난한 궁합. 서로의 다름을 즐기면 더 좋아요!',
      en: 'A comfortable, ordinary match — enjoy your differences and it gets even better.'
    },
    chong: {
      ja: '正反対でぶつかりやすい「冲」の関係。でも、あなたにないものを持っているから惹かれ合うかも。すれ違いには「ひと呼吸」を。',
      ko: '정반대라 부딪히기 쉬운 ‘충’의 관계. 그래도 서로에게 없는 걸 가졌기에 끌릴 수 있어요. 엇갈릴 땐 ‘한 박자’ 여유를.',
      en: 'Opposites that can clash — yet you are drawn by what the other has. Pause before reacting.'
    },
    hai: {
      ja: '気づくとちょっとすれ違う「害」の関係。言葉をやわらかくするとグッと仲よくなれるよ。',
      ko: '어쩐지 살짝 어긋나는 ‘해’의 관계. 말투를 부드럽게 하면 금세 가까워져요.',
      en: 'A Harm match that trips over small misses — soften your words and you will click.'
    },
    xing: {
      ja: '刺激し合って育つ「刑」の関係。おたがいを尊重すると、ぐんぐん成長できる仲に。',
      ko: '자극하며 함께 자라는 ‘형’의 관계. 서로를 존중하면 쑥쑥 성장하는 사이가 돼요.',
      en: 'A Punishment match that grows through friction — respect each other and you both level up.'
    }
  };

  var REL_NAME = {
    liuhe: { ja: '六合（ろくごう）・ベストマッチ', ko: '육합(六合) · 찰떡궁합', en: 'Six Harmony · sweet match' },
    sanhe: { ja: '三合（さんごう）・仲よしコンビ', ko: '삼합(三合) · 단짝 콤비', en: 'Three Harmony · best buddies' },
    same: { ja: '同支（どうし）・同じ仲間', ko: '동지(同支) · 같은 띠', en: 'Same sign · buddies' },
    chong: { ja: '冲（ちゅう）・正反対', ko: '충(冲) · 정반대', en: 'Clash · opposites' },
    hai: { ja: '害（がい）・すれ違い注意', ko: '해(害) · 엇갈리기 쉬움', en: 'Harm · easily crossed' },
    xing: { ja: '刑（けい）・刺激し合う', ko: '형(刑) · 서로 자극', en: 'Punishment · sparking each other' },
    none: { ja: 'ふつうの相性', ko: '무난한 궁합', en: 'Easy neutral match' }
  };

  /* ---------- UI ことば ---------- */
  var UI = {
    ja: {
      htmlLang: 'ja',
      appTagline: '十二支ヒーリング占い',
      appTitle: '十二支占い',
      appSub: 'どうぶつたちに、今日のきもちを聞いてみてね',
      navPillars: '命式', navElements: '五行', navToday: '今日', nav2027: '2027年', navMatch: '相性', navZodiac: '図鑑', navShare: 'カード',
      pillarsTitle: '四柱推命・あなたの命式', charCountUnit: '文字',
      formTitle: '生年月日を入れてね',
      nameLabel: 'ニックネーム', namePlaceholder: 'なくてもOKだよ',
      birthLabel: '誕生日（新暦）',
      unitY: '年', unitM: '月', unitD: '日',
      timeLabel: '生まれた時間（だいたいでOK）',
      timeUnknown: 'わからない',
      hours: ['子の刻（23〜1時）', '丑の刻（1〜3時）', '寅の刻（3〜5時）', '卯の刻（5〜7時）', '辰の刻（7〜9時）', '巳の刻（9〜11時）', '午の刻（11〜13時）', '未の刻（13〜15時）', '申の刻（15〜17時）', '酉の刻（17〜19時）', '戌の刻（19〜21時）', '亥の刻（21〜23時）'],
      genderLabel: '性別（任意）', genderNone: '答えない', genderF: '女性', genderM: '男性',
      quickLabel: 'かんたん入力', preset1: '1994-04-28（サンプル）', presetToday: '今日',
      calcBtn: 'うらなってみる',
      formNote: '節入り（立春・清明など）の瞬間から干支が切り替わるよ。時刻は東アジア標準時（UTC+9）基準。',
      errDate: 'うーん、その日付はないみたい。もう一度えらんでね。',
      helloName: '{name}ちゃんの運勢', helloAnon: 'あなたの運勢',
      zodiacLabel: 'あなたの十二支', bornLine: '{year}年（{hanja}年）生まれ',
      dayMasterLabel: '日主（あなたの本質）', dayMasterLine: '「{char}」の日主 — {nature}',
      strengthLabel: 'つよみ', cautionLabel: '気をつけて',
      strongest: 'いちばん多い気', boost: '足したい気', lackNote: '{name}がゼロ！', elCountUnit: 'コ',
      pillarTitles: ['年柱', '月柱', '日柱', '時柱'],
      pillarSubs: ['生まれ年', '生まれ月', 'あなた自身', '生まれた時間'],
      stemLabel: '天干', branchLabel: '地支', meBadge: '日主', hourUnknown: '不明',
      pillarsNote: '時柱は生まれた時間がわかるときだけ入るよ（わからないときは3柱・6文字で鑑定）。',
      elTitle: '五行バランス', elSub: '命式の文字にふくまれる気の数だよ',
      elTrait: 'キーワード',
      luckyColor: 'ラッキーカラー', luckyDir: 'ラッキー方角', luckyItem: 'お守りアイテム', luckyHabit: '開運習慣',
      elTipTitle: '開運のヒント', elStrongSentence: '「{strong}」がいちばん多い気。{trait}があなたの得意ワザだよ。',
      lackSentence: '「{name}」の気がゼロ！ {tip}',
      elBoostSentence: '「{boost}」の気を足すとさらにGood。{tip}',
      elNoLack: 'バランスよくそろっているよ！',
      todayTitle: '今日の運勢', todayTheme: '今日のテーマ', todayLucky: '今日のラッキーカラー',
      scoreLabels: { overall: '総合', money: '金運', love: '恋愛運', work: '仕事・学業運', health: '健康運' },
      pts: '点',
      yTitle: '2027年 丁未（ひのとひつじ）年の運勢',
      ySub: '2027年は「未（ひつじ）」年。丁の火と未の土がまざる、やさしく育む年回り。',
      yTheme: '2027年のキーワード',
      matchTitle: '十二支キャラ相性', matchSub: '気になる人の誕生日を入れると、ふたりの十二支がごあいさつするよ',
      partnerNameLabel: 'お相手のニックネーム', partnerBirthLabel: 'お相手の誕生日',
      matchBtn: '相性を見てみる', matchScore: '相性スコア',
      matchYou: 'あなた', matchThem: 'お相手',
      matchYearRel: '十二支（年の地支）', matchDayRel: '本質（日の地支）', matchElem: '五行の補い合い',
      matchGainText: 'おたがいの足りない気を補い合う度合い',
      matchEmpty: '生年月日を入れると、ふたりの相性ストーリーが出てくるよ。',
      matchNote: '※ 十二支の合・冲・害・刑と五行バランスから計算したエンタメ鑑定だよ。',
      zTitle: '十二支図鑑', zSub: '気になるキャラをタップしてみてね',
      zYearsLabel: 'この年生まれ', zNoteLabel: '2027年のひとこと', zElemLabel: '気の属性', zClose: 'とじる',
      zRankTitle: '2027年 十二支ランキング', zRankYou: 'あなた', rankFmt: '{rank}位',
      shareTitle: 'シェアカード', shareSub: '今日の運勢をかわいいカードでおすそわけ',
      saveBtn: '画像を保存', copyBtn: 'テキストをコピー', copied: 'コピーしたよ！',
      saveHint: '保存できないときは、カードを長押しして保存してね。',
      saveFail: 'この環境では画像を保存できなかったよ。長押しで保存してみてね。',
      premTitle: 'もっと深く知りたい？', premName: '詳細鑑定レポート', premPrice: '¥200', premOrigPrice: '¥480', premEvent: '🎉 1月31日まで限定 58% OFF',
      premItems: ['詳しい恋愛運・相性の深読み', '一生の大運カレンダー', '2028年以降の年別アドバイス', '幸運を呼ぶ開運アクション'],
      premLockBtn: 'ロックを開ける（デモ）', premDemoBtn: 'デモ表示中', premDemoNotice: 'これはデモ画面だよ。決済はまだつながっていないよ。',
      premTease: 'この命式「{pillars}」から、10年ごとの大運と恋愛の傾向をもっと深く読み解きます。',
      footer: '十二支占いはヒーリング・エンタメ占いです。大切な決断は事実と自分の心をもとにね。',
      shareTextTitle: '十二支占い', shareTextOverall: '今日の総運', shareTextY2027: '2027年', shareTextZodiac: 'わたしの十二支'
    },
    ko: {
      htmlLang: 'ko',
      appTagline: '12지신 힐링 사주',
      appTitle: '십이지 사주·운세',
      appSub: '12마리 귀여운 친구들이 오늘의 운을 알려 줘요',
      navPillars: '명식', navElements: '오행', navToday: '오늘', nav2027: '2027년', navMatch: '궁합', navZodiac: '도감', navShare: '카드',
      pillarsTitle: '사주팔자 · 내 명식', charCountUnit: '글자',
      formTitle: '생년월일을 알려 줘요',
      nameLabel: '닉네임', namePlaceholder: '없어도 돼요',
      birthLabel: '생년월일 (양력)',
      unitY: '년', unitM: '월', unitD: '일',
      timeLabel: '태어난 시간 (대략 좋아요)',
      timeUnknown: '모름',
      hours: ['자시 (23~1시)', '축시 (1~3시)', '인시 (3~5시)', '묘시 (5~7시)', '진시 (7~9시)', '사시 (9~11시)', '오시 (11~13시)', '미시 (13~15시)', '신시 (15~17시)', '유시 (17~19시)', '술시 (19~21시)', '해시 (21~23시)'],
      genderLabel: '성별 (선택)', genderNone: '선택 안 함', genderF: '여성', genderM: '남성',
      quickLabel: '간편 입력', preset1: '1994-04-28 (깜민)', presetToday: '오늘',
      calcBtn: '운세 보기',
      formNote: '입춘·청명 같은 절입 시각을 기준으로 간지가 바뀌어요. 시각은 한국 시간(UTC+9) 기준.',
      errDate: '앗, 그런 날짜는 없어요. 다시 골라 주세요.',
      helloName: '{name} 님의 운세', helloAnon: '나의 운세',
      zodiacLabel: '내 띠', bornLine: '{year}년생 · {hanja}띠',
      dayMasterLabel: '일간(日主) · 나의 본질', dayMasterLine: "‘{char}’ 일간 — {nature}",
      strengthLabel: '강점', cautionLabel: '주의할 점',
      strongest: '가장 강한 기운', boost: '보완할 기운', lackNote: '{name} 없음!', elCountUnit: '개',
      pillarTitles: ['연주', '월주', '일주', '시주'],
      pillarSubs: ['태어난 해', '태어난 달', '나 자신', '태어난 시간'],
      stemLabel: '천간', branchLabel: '지지', meBadge: '일간', hourUnknown: '모름',
      pillarsNote: '시주는 태어난 시간을 알 때만 들어가요 (모르면 3주 6글자로 풀이).',
      elTitle: '오행 밸런스', elSub: '명식 글자에 담긴 기운의 수예요',
      elTrait: '키워드',
      luckyColor: '행운의 색', luckyDir: '행운의 방향', luckyItem: '행운 아이템', luckyHabit: '개운 습관',
      elTipTitle: '개운 힌트', elStrongSentence: '‘{strong}’ 기운이 가장 많아요. {trait}이 나의 특기예요.',
      lackSentence: '‘{name}’ 기운이 하나도 없어요! {tip}',
      elBoostSentence: '‘{boost}’ 기운을 보태면 더 좋아요. {tip}',
      elNoLack: '오행이 고르게 갖춰져 있어요!',
      todayTitle: '오늘의 운세', todayTheme: '오늘의 키워드', todayLucky: '오늘의 행운 색',
      scoreLabels: { overall: '총운', money: '재물운', love: '연애운', work: '직장·학업운', health: '건강운' },
      pts: '점',
      yTitle: '2027년 정미(丁未)년 신년운세',
      ySub: '2027년은 ‘양(未)’의 해. 정(丁)의 불과 미(未)의 흙이 어우러진, 부드럽게 키우는 해예요.',
      yTheme: '2027년 키워드',
      matchTitle: '캐릭터 궁합', matchSub: '궁금한 사람의 생일을 넣으면 두 띠 캐릭터가 서로 인사해요',
      partnerNameLabel: '상대 닉네임', partnerBirthLabel: '상대 생년월일',
      matchBtn: '궁합 보기', matchScore: '궁합 점수',
      matchYou: '나', matchThem: '상대',
      matchYearRel: '띠 (년지)', matchDayRel: '본질 (일지)', matchElem: '오행 보완',
      matchGainText: '서로 부족한 기운을 채워 주는 정도',
      matchEmpty: '생년월일을 넣으면 두 사람의 이야기가 나와요.',
      matchNote: '※ 십이지 합·충·해·형과 오행 밸런스로 계산한 재미용 궁합이에요.',
      zTitle: '십이지 도감', zSub: '궁금한 친구를 눌러 보세요',
      zYearsLabel: '이 해에 태어난 사람', zNoteLabel: '2027년 한마디', zElemLabel: '기운 속성', zClose: '닫기',
      zRankTitle: '2027년 띠별 랭킹', zRankYou: '내 띠', rankFmt: '{rank}위',
      shareTitle: '공유 카드', shareSub: '오늘의 운세를 귀여운 카드로 나눠 보세요',
      saveBtn: '이미지 저장', copyBtn: '텍스트 복사', copied: '복사했어요!',
      saveHint: '저장이 안 되면 카드를 길게 눌러 저장해 주세요.',
      saveFail: '이 환경에서는 이미지 저장이 안 돼요. 길게 눌러 저장해 보세요.',
      premTitle: '더 깊이 알고 싶다면?', premName: '상세 심층 리포트', premPrice: '¥200', premOrigPrice: '¥480', premEvent: '🎉 1월 31일까지 한정 특가 58% OFF',
      premItems: ['자세한 연애운·궁합 심층 풀이', '평생 대운 캘린더', '2028년 이후 연도별 조언', '행운을 부르는 개운 액션'],
      premLockBtn: '잠금 해제 (데모)', premDemoBtn: '데모 표시 중', premDemoNotice: '결제 연동 전 데모 화면이에요. 실제 결제는 아직 연결되지 않았어요.',
      premTease: '이 명식 「{pillars}」에서 10년 단위 대운과 연애 흐름을 더 깊이 읽어 드려요.',
      footer: '십이지 사주는 힐링·재미용 운세예요. 중요한 결정은 사실과 자기 마음을 바탕으로 해 주세요.',
      shareTextTitle: '십이지 사주·운세', shareTextOverall: '오늘의 총운', shareTextY2027: '2027년', shareTextZodiac: '내 띠'
    },
    en: {
      htmlLang: 'en',
      appTagline: '12 Zodiac Healing Fortune',
      appTitle: 'Twelve Zodiac Fortune',
      appSub: 'Let the twelve little zodiac friends read your day',
      navPillars: 'Chart', navElements: 'Elements', navToday: 'Today', nav2027: '2027', navMatch: 'Match', navZodiac: 'Friends', navShare: 'Card',
      pillarsTitle: 'Your Four Pillars Chart', charCountUnit: 'chars',
      formTitle: 'Tell me your birthday',
      nameLabel: 'Nickname', namePlaceholder: 'optional',
      birthLabel: 'Birthday (solar calendar)',
      unitY: '', unitM: '', unitD: '',
      timeLabel: 'Birth time (rough is fine)',
      timeUnknown: 'Not sure',
      hours: ['Rat hour · 23–01', 'Ox hour · 01–03', 'Tiger hour · 03–05', 'Rabbit hour · 05–07', 'Dragon hour · 07–09', 'Snake hour · 09–11', 'Horse hour · 11–13', 'Sheep hour · 13–15', 'Monkey hour · 15–17', 'Rooster hour · 17–19', 'Dog hour · 19–21', 'Boar hour · 21–23'],
      genderLabel: 'Gender (optional)', genderNone: 'Skip', genderF: 'Female', genderM: 'Male',
      quickLabel: 'Quick pick', preset1: '1994-04-28 (sample)', presetToday: 'Today',
      calcBtn: 'Read my fortune',
      formNote: 'The zodiac pillars switch at the exact solar-term moment (spring begins, clear & bright, etc.), in East Asian time (UTC+9).',
      errDate: 'Hmm, that date does not exist. Please pick again.',
      helloName: "{name}'s fortune", helloAnon: 'Your fortune',
      zodiacLabel: 'Your zodiac', bornLine: 'Born {year} · {hanja} year',
      dayMasterLabel: 'Day Master (your essence)', dayMasterLine: 'Day Master “{char}” — {nature}',
      strengthLabel: 'Strength', cautionLabel: 'Gentle caution',
      strongest: 'Strongest energy', boost: 'Energy to boost', lackNote: 'no {name} at all!', elCountUnit: '',
      pillarTitles: ['Year', 'Month', 'Day', 'Hour'],
      pillarSubs: ['birth year', 'birth month', 'you', 'birth time'],
      stemLabel: 'Stem', branchLabel: 'Branch', meBadge: 'Self', hourUnknown: 'Unknown',
      pillarsNote: 'The hour pillar appears when birth time is known (otherwise a 3-pillar, 6-character reading).',
      elTitle: 'Five Elements Balance', elSub: 'Count of each energy in your chart characters',
      elTrait: 'Keywords',
      luckyColor: 'Lucky color', luckyDir: 'Lucky direction', luckyItem: 'Lucky item', luckyHabit: 'Lucky habit',
      elTipTitle: 'Luck tips', elStrongSentence: 'Your strongest energy is {strong} — {trait} is your superpower.',
      lackSentence: 'No {name} energy at all! {tip}',
      elBoostSentence: 'Add a little {boost} to feel even better. {tip}',
      elNoLack: 'Your five elements are nicely balanced!',
      todayTitle: "Today's Fortune", todayTheme: "Today's theme", todayLucky: "Today's lucky color",
      scoreLabels: { overall: 'Overall', money: 'Wealth', love: 'Love', work: 'Work & Study', health: 'Health' },
      pts: 'pts',
      yTitle: '2027 Fortune — Year of Ding-Wei (Fire Sheep)',
      ySub: '2027 is the year of the Sheep. The fire of Ding meets the earth of Wei — a year for gently growing things.',
      yTheme: '2027 theme',
      matchTitle: 'Zodiac Character Match', matchSub: "Enter someone's birthday and watch your two zodiac friends say hello",
      partnerNameLabel: 'Their nickname', partnerBirthLabel: 'Their birthday',
      matchBtn: 'See compatibility', matchScore: 'Match score',
      matchYou: 'You', matchThem: 'Them',
      matchYearRel: 'Zodiac (year branch)', matchDayRel: 'Essence (day branch)', matchElem: 'Five-element balance',
      matchGainText: 'How well you fill each other’s gaps',
      matchEmpty: 'Add a birthday to see your two-character story.',
      matchNote: '* A just-for-fun reading based on zodiac harmony, clash, harm, punishment and element balance.',
      zTitle: 'The 12 Zodiac Friends', zSub: 'Tap a character to peek inside',
      zYearsLabel: 'Born in these years', zNoteLabel: '2027 in a sentence', zElemLabel: 'Element', zClose: 'Close',
      zRankTitle: '2027 Zodiac Luck Ranking', zRankYou: 'You', rankFmt: '#{rank}',
      shareTitle: 'Share Card', shareSub: "Share today's reading as a cute card",
      saveBtn: 'Save image', copyBtn: 'Copy text', copied: 'Copied!',
      saveHint: 'If saving fails, long-press the card to save it.',
      saveFail: 'Could not save the image here — try long-pressing the card.',
      premTitle: 'Want to go deeper?', premName: 'Detailed Premium Report', premPrice: '¥200', premOrigPrice: '¥480', premEvent: '🎉 Until Jan 31 · 58% OFF',
      premItems: ['In-depth love & relationship reading', 'Lifetime luck timeline (Da-yun)', 'Year-by-year advice from 2028', 'Lucky actions to invite fortune'],
      premLockBtn: 'Unlock (demo)', premDemoBtn: 'Demo shown', premDemoNotice: "This is a demo screen — payment isn't connected yet.",
      premTease: 'We will read your decade-by-decade luck cycle and love patterns more deeply from this chart “{pillars}”.',
      footer: 'Twelve Zodiac Fortune is a feel-good entertainment reading. Make big decisions on facts and your own heart.',
      shareTextTitle: 'Twelve Zodiac Fortune', shareTextOverall: "Today's overall", shareTextY2027: '2027', shareTextZodiac: 'My zodiac'
    }
  };

  return {
    ZODIAC: ZODIAC, STEM_INFO: STEM_INFO, ELEMENTS: ELEMENTS, TEN_GODS: TEN_GODS,
    TODAY_TEXT: TODAY_TEXT, Y2027_TEXT: Y2027_TEXT, COMPAT_TEXT: COMPAT_TEXT, REL_NAME: REL_NAME, UI: UI
  };
});
