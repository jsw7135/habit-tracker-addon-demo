# Habit Tracker Add-on — POC HTML 목업 v1.4

클릭형 영업 목업입니다. **User / Admin / 알림톡 화면은 분리**되어 있으며, `demo-store.js`(localStorage)로 인증·포인트·쿠폰·테넌트·회원상태가 공유됩니다.

## 실행

`목업_오프라인열기.bat` 또는 `mockup/index.html`

## 구성

| 파일 | 역할 |
|------|------|
| `index.html` | 허브 · 화이트라벨 전환 · 시나리오 |
| `alimtalk.html` | 알림톡 케이스북 (8종) |
| `user.html` | 임직원 / 통합회원 앱 |
| `admin.html` | Corp / Super Admin |
| `demo-store.js` | 공유 상태 (`habit_addon_poc_v3`) |
| `ohs/` | 옴니케어 산업보건 사후관리 목업 (외부 경로 `/ohs/`) |

## 산업보건 사후관리 (`/ohs/`)

| URL 경로 | 화면 |
|----------|------|
| `/ohs/` 또는 `/ohs/index.html` | 시연 허브 · 원클릭 시연준비 |
| `/ohs/app.html` | 관리자 SPA (코어 8단계 + 유해인자·다음검진일) |

`.\deploy-mockup.ps1` 실행 시 형제 폴더 `omnicare-ohs-mockup/mockup`을 `mockup/ohs/`로 동기화한 뒤 배포합니다.

## 회원 · 운영기간 (v1.4)

| 구분 | 가능 | 불가 |
|------|------|------|
| **기업 회원** (운영기간·이용중) | 사내 커뮤니티 · 부서 랭킹 · 기업 포인트몰 · 기본 습관 | — |
| **통합회원** (소속 없음) | 닉네임 · 운동/식단/수분 · 공개 커뮤니티 | 부서 랭킹 · 사내 커뮤니티 · 기업 포인트몰 |

- **Admin 대상자 관리**: 클릭형 운영현황 카드(전체/이용중/중지/퇴사) · 실명·이메일·사번 표시(닉네임 비공개) · 검색·페이지네이션(50/100/200) · 500/1000명 대량 데모  
- **Admin UI**: 사이드바 접기/열기 · **고객사 정보**(담당자·로고·링크)  
- **User**: 기업코드 + 이메일/사번/전화로 소속 전환 → 전환 후 기존 기업 접속 불가  
- **타임라인**: 월간 캘린더 + 친근한 하루 리듬·인증 발자국 로그  
- **마음건강**: 우울·자살예방(위기) 자가점검 (홈/마이) · 결과 개인 보관 · 상담전화 안내  

## 권장 데모

1. Admin → **대상자 관리**: 현황 카드 클릭 필터 · 대량 데모 500명 · 등록/수정/중지/퇴사  
2. Admin → **고객사 정보** 저장 · 사이드바 ☰ 접기  
3. User: 배너·포인트몰·사내피드 잠금 확인  
4. User 홈/마이 → 우울·마음위기 자가점검  
5. 타임라인 → 월간 · 하루 리듬 · 오늘 발자국  
6. 허브에서 상태 초기화 후 재시연

## 공개 URL (온라인 목업)

### 비밀번호 없이 바로 보기 (Cloudflare Quick Tunnel)

| 항목 | 내용 |
|------|------|
| **URL** | https://bikini-feeds-wings-sunglasses.trycloudflare.com |
| **비밀번호** | 없음 (HTTPS) |
| **유지 조건** | 이 PC에서 serve + cloudflared가 **실행 중**일 때만 접속 가능 |
| **URL 수명** | 터널을 다시 띄울 때마다 *.trycloudflare.com 주소가 **바뀔 수 있음** (Quick Tunnel) |

다시 켜기 (프로젝트 루트):

```powershell
.\deploy-mockup.ps1 -Tunnel
```

기본 포트는 3456입니다. 변경: `.\deploy-mockup.ps1 -Tunnel -Port 8080`

### Netlify (익명 Drop — 비밀번호 있음)

| 항목 | 내용 |
|------|------|
| **URL** | https://warm-donut-d02b62.netlify.app/ |
| **산업보건** | https://warm-donut-d02b62.netlify.app/ohs/ |
| **관리자 앱** | https://warm-donut-d02b62.netlify.app/ohs/app.html |
| **비밀번호** | My-Drop-Site (Netlify Drop 익명 배포 기본값) |
| **재배포** | `.\deploy-mockup.ps1` (또는 `-Netlify`) — OHS는 배포 전 `omnicare-ohs-mockup`에서 자동 동기화 |
| **고정·무비밀번호** | Netlify 무료 계정으로 배포 출력의 **Claim** 링크로 사이트 연결(약 60분 이내 권장) |

> 이전 URL `magical-bienenstitch-9b2db3`은 익명 Drop 재배포 시 바뀔 수 있습니다. 위 최신 URL을 사용하세요.

### 로컬만 (오프라인)

목업_오프라인열기.bat 또는 mockup/index.html을 브라우저에서 직접 엽니다.