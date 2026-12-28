# 🚀 十二支占い — 배포·결제 오픈 가이드 (LAUNCH_GUIDE)

이 폴더(`saju-eto-deploy/`)는 12지신 사주·운세 웹앱을 **실제 인터넷 사이트로 오픈**하기 위한 배포용 풀 패키지입니다.
도메인 구매 → Vercel 배포 → 결제 연결(Paddle 또는 Gumroad) → 일본 결제 심사 대비 → 오픈까지 순서대로 따라 하면 됩니다.

> 걸리는 시간: 도메인·Vercel 배포만 하면 30분, 결제까지 연결하면 반나절~며칠(Paddle 심사 대기 포함) 정도예요.
> 준비물: 이메일 계정, 신용/체크카드(도메인 구매용), 결제사 정산 계좌.

---

## ⚠️ 0. 시작하기 전에 — 결제사부터 확인하세요 (2026-12-28 기준)

**Lemon Squeezy는 2026-11-16부로 신규 스토어 가입을 전면 중단했고, 2027-03-31에 결제 처리를 완전히 종료합니다.**
(공식 공지 "Saying goodbye to Lemon Squeezy", 마이그레이션 안내: 신규 가입 중단 2026-11-16 · 결제 종료 2027-03-31)

- 이미 Lemon Squeezy 계정이 있다 → 이 패키지의 기존 LS 연동 코드를 그대로 쓸 수 있습니다(4-C장, 2027-03-31 전까지).
- **계정이 없다(지금 새로 시작한다) → Lemon Squeezy에는 가입할 수 없습니다.** 아래 두 경로 중 하나를 고르세요.

| 경로 | 한국 판매자 | 이 패키지에서 | 어떤 경우에 |
|---|---|---|---|
| **① Paddle Billing** | 가능(한국은 제재국 아님) | **완전 연동됨** (결제창·웹훅·검증 자동) | **정식 SaaS/웹앱 판매**. 해외 판매 대행(MoR)으로 일본 소비세 등 세금을 대신 처리. 월 1회 정산(최소 $100), 사업/개인 정보·상품 심사 있음 |
| **② Gumroad** | 가능(국내 원화 계좌 정산 지원) | **완전 연동됨** (라이선스 키 입력 방식) | **사업자 없이 가장 빠르게 시작하는 우회로**. 개인 크리에이터에 비교적 간단. 대신 구매자가 라이선스 키를 한 번 복사·붙여넣어야 함 |
| ③ Lemon Squeezy (레거시) | 신규 가입 불가 | 기존 코드 유지 | 이미 계정이 있을 때만 (2027-03-31 종료) |
| Stripe Managed Payments | **가입 불가**(지원 37개국에 한국 없음) | — | — |

### 어떤 결제사로 동작하는지 (환경변수 자동 분기)

`api/checkout.js`가 환경변수를 보고 자동으로 고릅니다. **우선순위대로** 하나만 설정하세요.

1. `PADDLE_API_KEY` + `PADDLE_PRICE_ID` → **Paddle Billing**
2. `LEMONSQUEEZY_API_KEY` + `LEMONSQUEEZY_STORE_ID` + `LEMONSQUEEZY_VARIANT_ID` → **Lemon Squeezy**
3. `GUMROAD_PRODUCT_ID` (또는 `GUMROAD_PRODUCT_PERMALINK`) → **Gumroad**
4. 아무것도 없음 → **데모 모드** (상세 리포트 무료 미리보기)

프론트엔드(`public/index.html`)는 `/api/checkout`의 `GET` 응답으로 결제사를 알아내 알맞은 버튼(Paddle 오버레이 / Gumroad 키 입력 / LS 결제창 이동 / 데모)을 자동으로 보여 줍니다.

---

## 1. 폴더 구조

```
saju-eto-deploy/
├── public/                  ← 웹사이트 (정적 파일)
│   ├── index.html           앱 본체 (푸터·결제·리포트 표시 연결됨)
│   ├── saju-core.js         사주 계산 엔진
│   ├── eto-content.js       캐릭터·문구 사전 (ja/ko/en)
│   ├── assets/eto-*.png     12지신 캐릭터 이미지 12장
│   ├── legal.css            약관 페이지 공용 스타일
│   ├── terms.html           이용약관 (ja/ko/en)
│   ├── privacy.html         개인정보처리방침 (ja/ko/en)
│   └── tokushoho.html       특정상거래법 표기 (ja/ko/en) ← 깜민이 채울 칸 있음
├── api/                     ← Vercel 서버리스 함수 (Node 표준 라이브러리만 사용, 설치할 패키지 0)
│   ├── checkout.js          GET/POST /api/checkout — 결제사 자동 분기 (Paddle/LS/Gumroad/데모)
│   ├── webhook.js           POST /api/webhook — Paddle-Signature · Lemon Squeezy X-Signature HMAC 검증
│   ├── report.js            POST /api/report — 결제 검증 + 무상태 토큰 + 심층 리포트 발급
│   ├── _lib.js              공용 도우미 (결제사 분기, 토큰 서명·검증, 요청 검증)
│   ├── _engine.js           사주 엔진 기반 상세 리포트 (평생 대운·2027~2029·연애/결혼·직업/재물·2027 월별·개운 액션)
│   └── _ai.js               (선택) OPENAI_API_KEY 있으면 AI가 문장을 다듬음 · 실패 시 엔진 리포트로 자동 폴백
├── vercel.json              Vercel 설정 (함수 실행시간·보안 헤더)
├── package.json             프로젝트 정보 (의존성 없음)
├── .env.example             환경변수 예시 (Vercel에 넣을 목록)
└── LAUNCH_GUIDE.md          이 문서
```

> `public/`만 Cloudflare Pages 같은 정적 호스팅에 올리면 화면·데모 체험은 되지만, **결제와 리포트 API(`/api/*`)는 동작하지 않습니다.** 결제까지 하려면 Vercel을 쓰세요(Vercel 무료 Hobby 플랜으로 충분).

---

## 2. 도메인 구매

1. 가기 좋은 곳: **Cloudflare Registrar** (원가 그대로, 무료 프라이버시 보호), **Namecheap**, 국내라면 **가비아**.
2. 이름 고르기: 짧고 기억하기 쉬운 `.com` 우선. 예: `junishizodiac.com`, `saju-eto.com`, `twelvezodiac.app`
   - 일본 타겟이면 `.jp`도 좋지만 등록 조건·가격이 더 까다로워요. 처음엔 `.com` 추천.
3. 예산: `.com` 기준 연 1.5~2.5만 원 안팎.
4. 결제 후 도메인이 "활성(Active)" 상태가 될 때까지 몇 분~몇 시간 걸릴 수 있어요.

---

## 3. Vercel에 배포하기

### 방법 A — GitHub로 올리기 (추천 · 나중에 수정이 편함)

1. GitHub에 새 저장소(Repository)를 **Private**으로 하나 만듭니다. 이름 예: `saju-eto`
2. 이 `saju-eto-deploy` 폴더의 **안에 있는 내용물 전체**를 저장소 루트에 그대로 업로드합니다.
   - ⚠️ `vercel.json` · `public/` · `api/`가 저장소의 **최상위**에 와야 합니다.
   - GitHub 웹사이트에서 **Add file → Upload files**로 폴더째 끌어다 놓으면 편해요(파일 12장 이미지 포함 약 7MB).
3. [vercel.com](https://vercel.com) 가입(무료 Hobby) → **Add New… → Project** → 방금 저장소 **Import**
4. 설정 화면에서:
   - **Framework Preset** → `Other`
   - **Root Directory** → 그대로 `.` (저장소 최상위)
   - Build Command / Output Directory → 비워 두기
5. **Deploy** 클릭 → 1~2분 뒤 `https://<프로젝트명>.vercel.app` 주소로 사이트가 열립니다.
   - 결제 환경변수가 없으면 자동으로 "데모 모드"로 동작해요.

### 방법 B — 내 컴퓨터 터미널에서 바로 올리기 (Vercel CLI)

```bash
npm install -g vercel
cd saju-eto-deploy
vercel          # 처음 실행: 로그인 → 기본값으로 진행
vercel --prod   # 운영 주소로 배포
```

### 도메인 연결

1. Vercel 프로젝트 → **Settings → Domains → Add** → 산 도메인 입력 (예: `saju-eto.com`)
2. Vercel이 보여 주는 DNS 레코드를 도메인 업체의 DNS 설정에 추가합니다.
   - 루트(`@`): `A` → `76.76.21.21` (Vercel 화면에 표시된 값 우선)
   - `www`: `CNAME` → `cname.vercel-dns.com` (화면에 표시된 값 우선)
3. 10분~수 시간 후 HTTPS 인증서가 자동으로 붙고 `https://도메인`이 열립니다. Vercel Domains 화면에서 "Valid Configuration"인지 확인하세요.

---

## 4. 결제 연결 — 두 가지 경로 중 하나를 고르세요

> 공통: 결제사 대시보드에서 **테스트(Sandbox/Test) 모드**로 먼저 전체 흐름을 확인한 뒤 라이브로 전환하세요.
> 공통 환경변수 `PUBLIC_URL`(예: `https://saju-eto.com`)은 꼭 넣어 주세요. 결제 후 돌아올 주소와 체크아웃 링크를 만드는 데 쓰입니다.

### 4-A. ① Paddle Billing (권장 · 정식 판매)

한국 사업자/개인 판매자 가입이 가능하고, Paddle이 판매 대행(MoR)으로서 **일본 소비세를 포함한 세금 계산·신고·납부를 대신 처리**합니다. 결제창(Paddle.js 오버레이) → 결제 완료 → 자동으로 사이트로 복귀 → 리포트 표시까지 전부 자동이에요.

**준비물**: Paddle 계정(판매자 심사 통과), 상품+가격(Price), API 키, 클라이언트 토큰, 웹훅 시크릿.

1. **가입·판매자 설정**: [paddle.com](https://www.paddle.com) → Sign up → Country: **South Korea** → 계정/사업 정보와 본인 인증(KYC)을 마칩니다. (심사·승인까지 다소 시간이 걸릴 수 있어요.)
2. **상품과 가격 만들기**: Paddle 대시보드 → **Catalog → Products → New product**
   - 이름 예: `十二支占い 詳細鑑定レポート` / 설명·이미지 입력 (디지털 상품 카테고리)
   - **Add price**: 1회 결제(One-time), 예: `JPY 480` (또는 `USD 3.99`). Paddle이 구매자 국가에 맞춰 현지 통화로 보여 줍니다.
   - 저장 후 그 가격의 **Price ID**(`pri_...`)를 복사 → `PADDLE_PRICE_ID`
3. **API 키와 클라이언트 토큰**: **Developer tools → Authentication**
   - **API keys** → Create API key → `pdl_apikey_...` (Sandbox는 `pdl_sdbx_apikey_...`) 복사 → `PADDLE_API_KEY`
   - **Client-side tokens** → Create client-side token → `live_...` / `test_...` 복사 → `PADDLE_CLIENT_TOKEN`
4. **Checkout 설정과 도메인 승인**:
   - **Checkout → Checkout settings → Default payment link** 에 `https://<내 도메인>/` 입력 (사이트 첫 페이지에 Paddle.js 자동 오픈 로직이 이미 들어 있어요)
   - **My account → Settings → Website approval** 에서 내 도메인을 승인 요청·등록 (라이브 계정은 승인된 도메인에서만 결제창이 열립니다)
5. **웹훅(알림) 등록**: **Developer tools → Notifications → New destination**
   - Type: `URL`, URL: `https://<내 도메인>/api/webhook`
   - 이벤트: **`transaction.completed`** 필수 (권장: `transaction.paid`, `adjustment.created` 등 거래·환불 관련)
   - 저장 후 destination의 **secret key**(`pdl_ntfset_...`) 복사 → `PADDLE_WEBHOOK_SECRET`
6. **Sandbox 테스트**: Paddle은 Sandbox 환경이 따로 있습니다. Sandbox용 API 키(`pdl_sdbx_...`)·클라이언트 토큰(`test_...`)·가격 ID로 먼저 테스트하세요.
   - `PADDLE_ENVIRONMENT=sandbox` (비우면 API 키에 `sdbx`가 있을 때 자동으로 sandbox 판별)
   - Sandbox 대시보드에서 가상 결제로 `결제 → 복귀 → 리포트` 흐름을 확인합니다.
7. **Vercel 환경변수 등록**

   | 변수명 | 필수 | 설명 |
   |---|---|---|
   | `PADDLE_API_KEY` | ✅ | API 키 (`pdl_apikey_...` / sandbox `pdl_sdbx_apikey_...`) |
   | `PADDLE_PRICE_ID` | ✅ | 가격 ID (`pri_...`) |
   | `PADDLE_CLIENT_TOKEN` | ✅ | 클라이언트 토큰 (`live_...` / `test_...`) — 브라우저 결제창용(공개되어도 안전) |
   | `PADDLE_WEBHOOK_SECRET` | ✅ | Notification destination 의 secret (`pdl_ntfset_...`) |
   | `PADDLE_ENVIRONMENT` | 권장 | `sandbox` 또는 `production` (비우면 키로 자동 판별) |
   | `PUBLIC_URL` | ✅ | 예: `https://saju-eto.com` |
   | `REPORT_TOKEN_SECRET` | ✅ | 32자 이상 랜덤 문자열 (예: `openssl rand -hex 32`) |
   | `OPENAI_API_KEY` | 선택 | 넣으면 유료 리포트 문장을 AI가 다듬음 (없어도 엔진 리포트 제공) |

8. **동작 흐름** (참고)
   - 결제 버튼 클릭 → `POST /api/checkout` → Paddle `POST /transactions` 생성 → `Paddle.js` 오버레이로 결제창 열기(`transactionId`)
   - 결제 완료 → 성공 URL `/?paddle_txn=txn_...&py=...&pm=...&pd=...` 로 복귀 → 앱이 `POST /api/report` 호출
   - 서버가 Paddle `GET /transactions/{id}` 로 **status가 `completed` 또는 `paid`** 이고 **가격 ID가 일치**하며 **환불(adjustment)이 없는지** 확인 → HMAC 서명 토큰 발급 → 리포트 표시
   - `?_ptxn=txn_...` 링크(기본 결제 링크)로 들어오는 경우에도 `index.html`이 Paddle.js를 초기화해 결제창을 자동으로 엽니다.
9. **참고**: Paddle 정산은 월 1회(최소 $100), 은행 송금/페이오니어 등으로 지급됩니다. 정산·세금 세부는 Paddle 공식 문서를 확인하세요.

### 4-B. ② Gumroad (사업자 없이 가장 빠른 우회로 · 원화 계좌 정산)

Gumroad는 판매 대행(MoR)으로서 해외 소비세를 처리하고, **한국 셀러의 국내 원화 계좌 정산(KRW)**을 지원합니다. 이 패키지는 Gumroad의 **라이선스 키**로 리포트를 여는 흐름을 지원해요.

**준비물**: Gumroad 계정(개인 가능), 국내 원화 계좌, 상품(라이선스 키 활성화).

1. **가입·정산 설정**: [gumroad.com](https://gumroad.com) → 계정 만들기 → **Settings → Payments** → Country: South Korea, 원화 계좌 정보 입력(본인 인증).
2. **상품 만들기**: 대시보드 → **New product**
   - Name 예: `Detailed Premium Report — Twelve Zodiac Fortune`
   - Type: 디지털 상품, 가격 예: `$3.99` 또는 `¥480` (Gumroad 상품 통화 기준)
   - 설명에 서비스 내용·즉시 제공·환불 규정을 적고, 이용약관/특정상거래법 페이지 링크(`https://<내 도메인>/terms.html`, `.../tokushoho.html`)를 넣어 주세요.
3. **라이선스 키 켜기**: 상품 편집 → **Content** 탭 → **Insert → License key** 블록을 페이지에 추가합니다.
   - 이 블록이 있어야 판매마다 고유 라이선스 키가 발급되고, 구매자 영수증/다운로드 페이지에 키가 표시됩니다.
   - 라이선스 키 블록에 표시되는 **Product ID** 를 복사 → `GUMROAD_PRODUCT_ID`
4. **상품 주소 복사**: `https://<계정>.gumroad.com/l/<permalink>` → `GUMROAD_PRODUCT_URL`
5. **Vercel 환경변수 등록**

   | 변수명 | 필수 | 설명 |
   |---|---|---|
   | `GUMROAD_PRODUCT_ID` | ✅ | 상품 편집 → Content → License key 블록에 표시되는 Product ID |
   | `GUMROAD_PRODUCT_URL` | ✅ | 구매 버튼에 연결할 상품 페이지 주소 (`https://....gumroad.com/l/...`) |
   | `GUMROAD_PRODUCT_PERMALINK` | 선택 | `GUMROAD_PRODUCT_ID`가 없을 때만 쓰는 대체 값(상품 permalink) |
   | `PUBLIC_URL` | 권장 | 예: `https://saju-eto.com` |
   | `REPORT_TOKEN_SECRET` | ✅ | 32자 이상 랜덤 문자열 |
   | `OPENAI_API_KEY` | 선택 | 유료 리포트 문장을 AI로 다듬기 |

6. **동작 흐름**
   - 사이트 프리미엄 카드의 **`Gumroad에서 구매하기`** 버튼 → Gumroad 결제 페이지(새 탭)
   - 결제 후 Gumroad 영수증 메일/구매 페이지에 표시되는 **라이선스 키**를 복사
   - 사이트로 돌아와 **라이선스 키 입력창**에 붙여넣고 **`키로 리포트 열기`** 클릭 → `POST /api/report` → 서버가 Gumroad `POST /v2/licenses/verify` 로 검증(환불·차지백·분쟁·종료 구독 제외, 사용 횟수 증가 없음) → 리포트 표시
   - 한 번 연 리포트는 브라우저에 저장되어 같은 기기에서 다시 열 수 있어요.
7. **장단점**: 가입·심사가 가볍고 **사업자 없이도 바로 시작 가능**, 원화 계좌 정산. 단점은 구매자가 키를 한 번 복사·붙여넣어야 하는 마찰이 있다는 점이에요. 매출이 붙으면 Paddle 같은 완전 자동 결제창으로 옮기는 것을 추천합니다. (Gumroad 수수료·정산 주기·최소 지급액은 Gumroad 공식 도움말 확인)

### 4-C. ③ Lemon Squeezy (레거시 · 기존 계정 보유 시에만)

> ⚠️ 2026-11-16 신규 가입 중단 · **2027-03-31 결제 처리 종료**. 이미 계정이 있거나 종료 전 테스트 용도로만 쓰세요.

1. Store 만들기(Store currency `JPY` 등), **Settings → Payout** 정산 연결
2. **Products → New Product**: 디지털 상품, **one-time(1회 결제)**, 가격 `¥480` 등, Variant ID 복사
3. **Settings → API** 에서 API 키, **Settings → Stores** 에서 Store ID
4. **Settings → Webhooks**: URL `https://<내 도메인>/api/webhook`, Signing secret(6~40자), 이벤트 `order_created`(+`order_refunded` 권장)
5. 환경변수: `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_VARIANT_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET`, `PUBLIC_URL`, `REPORT_TOKEN_SECRET`, (선택) `OPENAI_API_KEY`
6. 흐름: 결제 버튼 → Lemon Squeezy 결제 페이지 → 결제 후 확인 화면의 버튼(또는 영수증 메일 링크) → `/?order_id=...&order_identifier=...` 복귀 → Orders API 검증 → 리포트

---

## 5. 환경변수 한눈에 보기 (Vercel → Settings → Environment Variables)

| 변수명 | 어디에 | 필수 |
|---|---|---|
| `PADDLE_API_KEY` / `PADDLE_PRICE_ID` / `PADDLE_CLIENT_TOKEN` / `PADDLE_WEBHOOK_SECRET` | Paddle 경로 | ✅ Paddle 쓸 때 |
| `PADDLE_ENVIRONMENT` (`sandbox`/`production`) | Paddle 경로 | 권장 |
| `GUMROAD_PRODUCT_ID` / `GUMROAD_PRODUCT_URL` | Gumroad 경로 | ✅ Gumroad 쓸 때 |
| `LEMONSQUEEZY_API_KEY` / `_STORE_ID` / `_VARIANT_ID` / `_WEBHOOK_SECRET` | LS 레거시 | 기존 계정 시 |
| `PUBLIC_URL` | 공통 | ✅ 예: `https://saju-eto.com` |
| `REPORT_TOKEN_SECRET` | 공통 | ✅ (32자 이상 랜덤) |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | 공통(선택) | 선택 (기본 `gpt-4o-mini`) |
| `ALLOW_DEMO` | 공통(선택) | 비우면: 결제사 미설정일 때만 데모 허용 / `true` 강제 허용 / `false` 차단 |

> ⚠️ **결제사는 한 번에 하나만** 설정하세요(Paddle > LS > Gumroad > 데모 우선순위). 환경변수를 추가·수정한 뒤에는 **Deployments → 최신 배포 → ⋯ → Redeploy** 를 해야 적용됩니다.

---

## 6. 배포 후 동작 확인

### ① 지금 어떤 결제사로 도는지 확인 (GET)

```bash
curl -s https://<내 도메인>/api/checkout
# 예: {"ok":true,"provider":"paddle","demo":false,"environment":"production","clientToken":"live_...","hasClientToken":true}
# 예: {"ok":true,"provider":"gumroad","demo":false,"productUrl":"https://....gumroad.com/l/..."}
# 예: {"ok":true,"provider":"demo","demo":true}   ← 아직 결제사 미설정
```

### ② 데모 모드 (결제사 미설정 상태)
- 사이트 맨 아래 **상세 심층 리포트** 카드 → `상세 심층 리포트 보기 (¥480)` 클릭 → "데모 버전으로 미리 보실 수 있어요" 안내 + **데모 리포트 보기** 버튼 → 클릭 → 7개 섹션 리포트가 열리면 OK.
- 언어(🇯🇵/🇰🇷/🇺🇸)를 바꾸면 리포트도 해당 언어로 다시 그려집니다.

```bash
# 데모 리포트 직접 호출 (결제사 미설정일 때만)
curl -s -X POST https://<내 도메인>/api/report -H 'content-type: application/json' \
  -d '{"demo":true,"lang":"ja","profile":{"year":1994,"month":4,"day":28,"hourBranch":null,"gender":"none"}}'
```

### ③ 실제 결제 테스트
- **Paddle**: Sandbox 계정으로 사이트에서 `상세 심층 리포트 보기` → Paddle 결제창(오버레이) 열림 → 가상 결제 완료 → 자동 복귀 → `購入済み` 배지와 리포트 확인 → Paddle 대시보드 → Notifications/Logs 와 Vercel → Logs 에서 `paddle_webhook` 이벤트(`transaction.completed`) 확인.
- **Gumroad**: 테스트 구매(또는 Gumroad의 테스트 흐름)로 받은 라이선스 키를 사이트 입력창에 넣어 `키로 리포트 열기` → 리포트 확인. 잘못된 키/환불된 키는 오류 메시지가 나와야 합니다.
- **Lemon Squeezy**: Test mode 카드 `4242 4242 4242 4242` → 확인 화면 버튼 → 자동 복귀 → 리포트 확인 → Vercel Logs 에서 `lemonsqueezy_webhook` 확인.

---

## 7. 출시 전 체크리스트 (일본 결제 심사 대비)

- [ ] `public/tokushoho.html`의 노란색 하이라이트 4곳을 실제 정보로 교체
  1. 販売事業者 / 판매 사업자 — `[여기에 본인 성명/상호 입력]`
  2. 運営統括責任者 / 운영 총괄 책임자
  3. 所在地 / 소재지
  4. 連絡先メールアドレス / 연락처 이메일 **← 실제로 받을 수 있는 메일이어야 합니다**
  - (같은 파일 `terms.html`·`privacy.html`의 `運営者`/`메일` 자리도 똑같이 교체)
- [ ] 가격 표기가 실제 결제 금액과 같은지 확인 (¥480 / $3.99 / ₩4,900, 세금 포함 여부)
- [ ] 환불 규정 문구가 결제사 정책·상품 설명과 같은지 확인
- [ ] 3개 약관 페이지가 푸터에서 모든 언어로 연결되는지 확인 (이미 연결됨)
- [ ] 결제사 상품 설명에 "디지털 콘텐츠·즉시 제공·이용약관/특정상거래법 링크" 기재
- [ ] 결제사 심사용으로 실제 결제 1건을 테스트하고 환불 절차 확인
- [ ] 도메인 메일(예: `support@도메인`)을 만들고 받은편지함을 자주 확인
- [ ] (결제를 켠 뒤) 데모 무료 열람이 꺼졌는지 확인 — 결제 환경변수가 설정되면 기본적으로 자동 차단됩니다. (`ALLOW_DEMO=false` 명시 권장)

---

## 8. 오픈 후 운영 팁

- **AI 리포트 비용**: `OPENAI_API_KEY`를 쓰면 결제 1건당 소량의 API 비용이 들어요(기본 `gpt-4o-mini` 기준 수 원 이하 수준). 비용이 부담되면 키를 빼면 사주 엔진이 쓴 상세 리포트가 그대로 나오고, 품질을 올리고 싶으면 `OPENAI_MODEL`만 바꾸면 됩니다. AI 호출이 실패해도 엔진 리포트로 자동 폴백하므로 결제 고객이 빈 화면을 보는 일은 없습니다.
- **유입**: 공유 카드(이미지 저장·텍스트 복사)를 X·인스타 스토리에 올리고, 무료 운세 결과를 SNS에 공유해 링크 유입을 만들면 좋아요. 처음엔 일본어(X·틱톡) 타겟이 1순위.
- **분석 도구**: 원하면 Vercel Web Analytics(무료 플랜)를 켜서 방문자 수·페이지를 볼 수 있어요. 액세스 분석 도구를 도입하면 개인정보처리방침에 해당 내용을 추가하세요(현재 문서는 쿠키 미사용 기준).
- **세무**: 결제사가 MoR(판매 대행)로서 해외 소비세를 처리해 주더라도, 국내 수입은 사업/기타소득 신고 대상이 될 수 있으니 정산 내역을 월별로 저장해 두세요. 세무사 상담 권장.
- **백업**: GitHub 저장소를 Private으로 유지하고, 환경변수는 `.env.example`에 메모만 남기고 실제 값은 비밀번호 관리자에 보관하세요.
- **가격·상품 실험**: 가격을 바꾸려면 결제사 상품 가격 + `public/tokushoho.html` 가격 표기를 함께 바꿔야 합니다. 리포트 내용을 바꾸려면 `api/_engine.js`의 문구 사전(`T`)을 수정하세요.

---

## 9. 트러블슈팅

| 증상 | 원인·해결 |
|---|---|
| `404` on `/api/checkout` | Vercel 프로젝트의 Root Directory가 `saju-eto-deploy`(vercel.json이 있는 폴더)인지 확인. 저장소에 `saju-eto-deploy/saju-eto-deploy/...`로 들어갔는지 확인 |
| 결제 버튼을 눌러도 데모 안내만 뜬다 | 결제 환경변수가 하나도 없는 상태. `GET /api/checkout` 으로 `provider` 확인 → 환경변수 추가 후 **Redeploy** |
| Paddle인데 "결제 설정이 아직 끝나지 않았어요(PADDLE_CLIENT_TOKEN 누락)" | `PADDLE_CLIENT_TOKEN` 추가 후 Redeploy |
| Paddle 결제창이 안 열린다 / `errPaddleLoad` | ① `PADDLE_CLIENT_TOKEN`이 맞는지(라이브/샌드박스 구분) ② `PADDLE_ENVIRONMENT`와 키 일치 ③ Paddle **Website approval** 에 도메인이 승인됐는지 ④ 광고 차단기가 `cdn.paddle.com` 을 막는지 |
| Paddle 결제 후 "결제 확인이 아직…" | 거래가 아직 처리 중일 수 있음(잠시 후 다시). Vercel Logs 의 `[report] Paddle` 오류와 Paddle 대시보드 거래 상태(`completed`) 확인 |
| Paddle 결제 후 "거래를 찾을 수 없음" | `PADDLE_ENVIRONMENT`(sandbox/production)와 `PADDLE_API_KEY`가 라이브/샌드박스로 서로 맞는지 확인 |
| Gumroad 키가 "올바르지 않아요" | ① `GUMROAD_PRODUCT_ID`가 그 상품의 License key 블록 Product ID와 같은지 ② 상품 Content에 License key 블록이 있는지 ③ 키를 영수증에서 그대로 복사했는지 |
| Gumroad 구매 버튼이 안 보인다 | `GUMROAD_PRODUCT_URL` 설정 확인(없으면 키 입력창만 보임) |
| 결제 후 돌아왔는데 "결제 확인에 실패" (LS) | ① 주문이 아직 pending ② Store/Variant ID 불일치 ③ `order_id`·`order_identifier` 파라미터 확인 |
| 결제 후 `[order_id]`가 글자 그대로 보임 | 결제 후 확인 화면의 버튼(또는 영수증 메일의 버튼)을 눌러야 주소가 치환됩니다. 사이트는 안내 문구를 보여 주고 대기합니다 |
| 웹훅 로그에 `401` | Paddle: `PADDLE_WEBHOOK_SECRET`(pdl_ntfset_...)이 Notification destination 의 secret과 같은지, 서버 시계가 맞는지(타임스탬프 허용 오차 기본 300초) 확인. LS: `LEMONSQUEEZY_WEBHOOK_SECRET` 확인 |
| 리포트가 영어/일본어로 안 바뀜 | 네트워크가 느리면 잠시 후 다시 시도. 유료 토큰이 만료(5년)됐거나 비밀키를 바꾼 경우엔 구매했던 경로(영수증 링크·라이선스 키)로 다시 열면 새로 발급됩니다 |
| AI 리포트가 아니라 엔진 리포트가 나옴 | `OPENAI_API_KEY` 미설정이거나 OpenAI 호출 실패(쿼터·모델명). Vercel Logs에서 `[report] AI` 로그 확인 |
| `req.body` 오류·서명 실패 | `api/webhook.js`는 `config.api.bodyParser = false`로 원문 바디를 받습니다. 이 설정을 지우지 마세요 |
| 모바일에서 글자가 넘침 | `public/index.html`의 해당 `@media` CSS 확인. 현재 390px 폭까지 자동 검증됨 |

---

## 10. 이 패키지에 대해

- **프론트**: 기본 일본어 + 한국어/영어 전환, 12지신 캐릭터, 사주(四柱) 명식·오행·십신, 오늘의 운세, 2027 정미년 운세, 궁합, 십이지 도감, 공유 카드, **상세 심층 리포트(결제/데모)**, 약관 푸터.
- **결제(자동 분기)**:
  - **Paddle Billing** — `POST /transactions` → Paddle.js 오버레이 → 완료 후 `?paddle_txn=` 복귀 → `GET /transactions/{id}` 로 상태·가격·환불 검증 → 무상태 HMAC 토큰 → 리포트. 웹훅은 `Paddle-Signature`(ts:body) HMAC 검증.
  - **Gumroad** — 상품 링크로 결제 → 영수증의 라이선스 키 입력 → `POST /v2/licenses/verify` 검증 → 리포트.
  - **Lemon Squeezy(레거시)** — Checkout API + Orders API 검증 + `X-Signature` 웹훅 검증.
  - 아무것도 없으면 데모 미리보기.
- **프라이버시**: 생년월일 등 입력은 브라우저 `localStorage`에만 저장. 서버에는 DB가 없고 리포트 생성 시에만 일시 처리. AI 사용 시 개인 식별 정보(이름·이메일)는 전송하지 않음.
- **의존성 0**: `npm install`할 패키지가 없습니다. Node.js 표준 `crypto`·`fetch`만 사용.
