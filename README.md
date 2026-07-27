# Habit Tracker Add-on — 제품 문서 패키지

B2B/B2C 겸용 습관·건강 관리 알림톡 애드온 플랫폼의 PRD / PoC·MVP 스펙 / UI·UX 가이드 / ERD / API 연동 구조 모음입니다.

## 문서 목차

| 문서 | 대상 | 설명 |
|------|------|------|
| [00_영업_원페이지.md](./docs/00_영업_원페이지.md) | C-레벨 / 영업 | 5분 브리프·Ask |
| [01_PRD_개요.md](./docs/01_PRD_개요.md) | C-레벨 / 영업 / PM | 비전, 가치제안, 페르소나, 성공지표 |
| [02_서비스_플로우.md](./docs/02_서비스_플로우.md) | PM / 개발 / QA | User·Admin 핵심 플로우차트 |
| [03_UIUX_디자인_가이드.md](./docs/03_UIUX_디자인_가이드.md) | 디자인 / 프론트 | 화이트라벨 톤앤매너, 와이어프레임 |
| [04_기능_명세서_Phase.md](./docs/04_기능_명세서_Phase.md) | 개발 / QA / 영업 | PoC·MVP vs Phase 2 기능 명세 |
| [05_ERD_데이터베이스.md](./docs/05_ERD_데이터베이스.md) | 백엔드 / DBA | 테이블 설계·관계·익명화 정책 |
| [06_API_연동_아키텍처.md](./docs/06_API_연동_아키텍처.md) | 백엔드 / 인프라 | 카카오·이메일·기프티콘·기술스택 |

## 영업 데모 포지셔닝 (한 줄)

> **앱 설치 없이**, 카카오 알림톡 1초 인증으로 임직원 습관을 만들고, 기업은 **개인정보 없이** 참여·달성 통계와 ESG/웰니스 보고서를 받는 **화이트라벨 애드온**.

## 클릭형 HTML 목업 (POC)

`목업_오프라인열기.bat` 또는 [`mockup/index.html`](./mockup/index.html)

**외부 공개:** 프로젝트 루트에서 `.\deploy-mockup.ps1 -Tunnel` (비밀번호 없는 HTTPS) 또는 `.\deploy-mockup.ps1` (Netlify). 자세한 URL은 [`mockup/README.md`](./mockup/README.md) 참고.

| 화면 | 파일 |
|------|------|
| 데모 허브 | `mockup/index.html` |
| 알림톡 1초 인증 | `mockup/alimtalk.html` |
| 임직원 앱 | `mockup/user.html` |
| 기업/Super Admin | `mockup/admin.html` |
| 산업보건 사후관리 | `mockup/ohs/` → 외부 URL **`/ohs/`** |

## Phase 요약

- **Phase 1 (PoC/MVP)**: 로그인·인증, 알림톡 퀵 인증, 타임라인, 익명 피드/리더보드, 가상 포인트, 관리자 대시보드·PDF·가상 충전금·수동 쿠폰
- **Phase 2 (상용화)**: PG 결제, 기프티콘 API 자동발송, AI 이미지 필터, 사외 기업 랭킹
