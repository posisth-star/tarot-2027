# 🎄 크리스마스 특별 타로 · 2027 신년 운세 (무료 웹앱)

크리스마스 시즌 한정 컨셉으로 단장한 **2027 정미년(丁未年 · 붉은 양의 해)** 신년 운세 무료 웹앱입니다.
딥 에메랄드 그린 · 버건디 · 웜 골드의 프리미엄 홀리데이 무드에 금박 별자리 카드 뒷면과
부드러운 눈송이(Canvas), 페어리 라이트 장식을 더했습니다.
설치·로그인·서버 없이 브라우저에서 바로 동작하며, 결과를 복사해 스레드·카톡·문자로 공유할 수 있습니다.

**라이브**: https://posisth-star.github.io/tarot-2027/
**공유 미리보기**: `assets/og.png` (1200×630 · 크리스마스 타로 컨셉)

## 기능

1. **3카드 타로**
   - 질문 분야 4가지(종합운 / 연애·인간관계 / 재물·사업 / 이직·진로)
   - 배치 2가지(과거·현재·조언 / 상반기·하반기·핵심 조언)
   - 메이저 아르카나 22장 중 3장을 직접 탭 → 정·역방향 랜덤 → 카드별 상세 해석 + 분야별 조언 + 종합 한 줄 조언
   - 결과 텍스트 복사 / 웹 공유(모바일)
2. **12띠 운세**
   - 출생연도 입력 또는 12띠 직접 선택
   - 2027 키워드 · 총운 · 재물 · 연애 · 직장 · 행운의 색·숫자
3. **수익 연결(CTA)**
   - 결과 하단에서 두 전자책으로 연결 (국내 기본 = 크몽, 해외 대안 = Gumroad)
   - 「타로 78장 셀프 리딩 가이드」 크몽 https://kmong.com/gig/926243 (15,000원) · Gumroad https://posisthuser.gumroad.com/l/tarot-78-self-reading-guide ($9)
   - 「2027 정미년 12띠 총람」 크몽 https://kmong.com/gig/926165 (12,000원) · Gumroad https://posisthuser.gumroad.com/l/2027-zodiac-fortune-ko ($9)
   - 크몽 프로필(두 상품 모음): https://kmong.com/@푸른연예인8381

## 화면 캡처

`screenshots/` — `01-hero-desktop` 히어로(데스크톱), `02-deck-desktop` 덱, `03-result-desktop` 타로 결과, `04-zodiac-desktop` 띠별 결과, `05-cta-desktop` CTA, `06-mobile-390` 모바일(390px), `07-mobile-result` 모바일 결과, `08-mobile-cta` 모바일 CTA, `09-mobile-deck` 모바일 덱

## 구성

```
index.html          마크업 + 22장 아르카나 SVG 심볼(defs) + 홀리데이 장식
assets/style.css    에메랄드·버건디·웜 골드 UI, 금박 카드 3D 뒤집기, 페어리 라이트, 모바일 우선
assets/data.js      타로 22장 해석(정/역방향 × 4분야) + 12띠 운세 데이터
assets/app.js       뽑기·해석·복사·공유 + 눈송이 캔버스 로직 (의존성 없음)
assets/card-back.webp  크리스마스 금박 별자리 카드 뒷면 일러스트
assets/og.png       공유 미리보기 이미지 (1200×630, 256색 최적화)
assets/og-bg.jpg    OG 이미지 배경 원본 (에메랄드·버건디 홀리데이 프레임)
assets/share-thumb.png  정사각 썸네일 (630×630)
make_og.py          OG·썸네일 재생성 스크립트 (Pillow + Noto Serif/Sans CJK KR)
```

## 로컬에서 보기

`index.html`을 브라우저로 열면 됩니다. 외부 CDN·폰트 의존성이 없어 오프라인에서도 동작합니다.

## 배포

GitHub Pages (main 브랜치 루트). 파일을 수정한 뒤 `main`에 push하면 1~2분 내 반영됩니다.

## 저작권

카드 해석·띠별 운세 문구는 직접 작성한 것으로, 재배포·재판매 시 출처 표기가 필요합니다.
이 앱의 운세는 재미로 즐기는 콘텐츠이며, 중요한 결정의 근거가 아닙니다.
