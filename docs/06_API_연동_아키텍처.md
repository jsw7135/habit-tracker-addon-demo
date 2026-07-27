# 06. API 연동 아키텍처 & 기술 스택

---

## 1. 전체 아키텍처 (논리)

```
[User Web/App]     [Kakao Alimtalk Button]
       │                    │
       ▼                    ▼
   CloudFront/CDN      HTTPS Landing (SSR)
       │                    │
       └────────┬───────────┘
                ▼
         API Gateway / BFF
                │
     ┌──────────┼──────────┬────────────┐
     ▼          ▼          ▼            ▼
 Auth Service  Habit    Community    Reward
 (Kakao OAuth) Service  Service      Service
 Email OTP
     │          │          │            │
     └──────────┴────┬─────┴────────────┘
                     ▼
              PostgreSQL + Redis
                     │
         ┌───────────┼────────────┐
         ▼           ▼            ▼
   Object Storage  Worker     External
   (인증샷)      (Bull/SQS)   Providers
                              ├ Kakao Biz Message
                              ├ SMTP/Email
                              ├ Gift API (P2)
                              └ PG (P2)
```

**멀티테넌트**: 모든 요청 `X-Tenant-ID` 또는 JWT claim `tenant_id` 강제.

---

## 2. 추천 기술 스택 (MVP)

| 계층 | 추천 | 대안 |
|------|------|------|
| Frontend User | Next.js 14+ (App Router) + TypeScript | React Native(후순위) |
| Frontend Admin | Next.js 동일 모노레포 `/admin` | |
| UI | CSS Variables + Tailwind (neutral) | |
| BFF/API | NestJS 또는 FastAPI | |
| DB | PostgreSQL 15 | |
| Cache/Queue | Redis + BullMQ | |
| Auth | Kakao OAuth2 + JWT(Access/Refresh) | |
| File | S3 호환 (비공개 버킷, Signed URL) | |
| PDF | Puppeteer/Playwright HTML→PDF | |
| Infra | AWS (ECS/Fargate) or GCP Cloud Run | PoC는 단일 서비스도 가능 |
| Observability | OpenTelemetry + CloudWatch/Datadog | |
| Feature Flag | env 또는 Unleash | |

**모노레포 제안**: `apps/web`, `apps/admin`, `apps/api`, `packages/ui`, `packages/domain`

---

## 3. 카카오 알림톡 연동

### 3.1 준비
1. 카카오 비즈니스 / 톡 채널 / 발신 프로필
2. 알림톡 템플릿 검수 (`{{이름}}` 대신 익명 닉네임 또는 일반 호칭)
3. 버튼 타입: **웹링크** → `https://{domain}/q/{jti}` 또는 쿼리 JWT

### 3.2 발송 시퀀스
```
PolicyEngine.pickUsers(level)
  → create QuickCheckinToken (jti, exp=24h)
  → Kakao Alimtalk API send(template_code, button_url)
  → alimtalk_dispatch_logs INSERT
```

### 3.3 퀵인증 API
```
GET/POST /api/v1/quick-checkin
Headers: none or short-lived
Body/Query: token | jti

1. Verify signature & exp & used_at IS NULL
2. Mark used (atomic UPDATE … WHERE used_at IS NULL)
3. Upsert habit_log (source=alimtalk)
4. Grant points (idempotent by ref)
5. Return 200 HTML success page (모바일 최적화)
```

### 3.4 MVP 검수 전 대안
- 테스트폰 등록 + 디벨로퍼 발송
- 또는 이메일/푸시 목업 버튼으로 동일 딥링크 검증 (데모용)
- UI에는 알림톡 미리보기 컴포넌트 제공 → 영업 시 “실채널 연결만 남음” 메시지

### 3.5 권장 템플릿 카피
- `✅ 오늘의 {{category}} , 1초면 끝!`
- 버튼1: `✅ 1초 완료!` / 버튼2: `자세히 보기`

---

## 4. 이메일 점유 인증

### 4.1 흐름
```
POST /auth/email/request { email, org_code }
  → domain allowlist check
  → create email_verification (otp_hash, exp=15m)
  → SMTP send magic link + 6digit OTP

POST /auth/email/confirm { token | otp }
  → bind user.email_verified_at
  → attach tenant membership
```

### 4.2 보안
- OTP bcrypt/argon2 해시 저장
- 동일 이메일 분당 1회, 일 10회
- 링크는 1회용

### 4.3 제공사
- PoC: Amazon SES / SendGrid / 사내 SMTP
- From: `noreply@{product-domain}` (테넌트 도메인 위장은 SPF 이슈 → 기본 플랫폼 도메인)

---

## 5. 기프티콘 API (Phase 2) & MVP 수동 모드

### 5.1 MVP (수동)
```
User redeem → coupon_orders(status=pending_manual)
Admin Console → “발송 처리” → 코드 입력/CSV
  → vault_item + status=sent
  → (선택) 알림톡 “쿠폰이 도착했어요”
```

### 5.2 Phase 2 (자동)
```
RewardService.redeem()
  → wallet/point 트랜잭션
  → GiftProvider.purchase(sku, callback_url)
  → Webhook /poll → sent | failed
  → 재시도 큐 (최대 3)
```

**국내 연동 후보** (계약 시점 재평가): 기프티쇼, 비즈뿌리오 쿠폰, 카카오톡 선물하기 비즈 등  
어댑터 패턴: `GiftProvider` 인터페이스로 벤더 교체.

---

## 6. 핵심 REST API 목록 (MVP)

### Auth
- `POST /auth/kakao/callback`
- `POST /auth/org-code/verify`
- `POST /auth/email/request` · `POST /auth/email/confirm`
- `POST /auth/privacy/consent`
- `PATCH /me/nickname`

### Habits
- `GET/POST /goals`
- `POST /goals/:id/checkin`
- `GET /timeline?from&to`
- `POST /rest-mode`

### Quick
- `GET /q/:jti` (SSR) · `POST /api/v1/quick-checkin`

### Community
- `GET/POST /feeds?scope=internal`
- `POST /feeds/:id/reactions`
- `POST /feeds/:id/nudge`
- `POST /feeds/:id/report`
- `GET /leaderboards?type=user|department`

### Rewards
- `GET /points/balance` · `GET /points/ledgers`
- `GET /mall/products` · `POST /mall/redeem`
- `GET /vault`

### Admin
- `GET /admin/metrics/overview`
- `POST /admin/invite-codes`
- `POST /admin/reports/monthly` · `GET /admin/reports/:id/pdf`
- `POST /admin/wallet/credit-virtual`
- `PUT /admin/point-rules`
- `PUT /admin/encouragement-policies`
- `GET /admin/moderation/reports` · `POST .../blind`
- `GET /admin/coupon-orders` · `POST .../fulfill-manual`

**금지 Admin API**: `GET /admin/users/:id/habit-logs` (원본), 미디어 Signed URL 발급

---

## 7. 이벤트·워커

| Job | 주기 | 역할 |
|-----|------|------|
| `dispatch-alimtalk` | cron 매시/설정된 슬롯 | 독려레벨별 발송 |
| `recompute-leaderboard` | 매시 또는 일 1회 | score/rank |
| `burnout-scan` | 일 1회 | 휴식 제안 플래그 |
| `report-snapshot` | 월 1회 또는 on-demand | PDF metrics |
| `coupon-fulfill` | P2 | 벤더 동기화 |

---

## 8. 보안·컴플라이언스 체크리스트

- [ ] 테넌트 격리 (row-level `tenant_id` 미즈필터 방지 테스트)
- [ ] Admin JWT에 `habit:read_raw` 클레임 없음
- [ ] 인증샷 버킷 private + 짧은 TTL Signed URL (본인만)
- [ ] 퀵인증 토큰 1회용·짧은 TTL
- [ ] 감사로그 최소 1년 (계약에 따름)
- [ ] 개인정보처리방침·위탁 고지 (카카오·이메일·쿠폰)
- [ ] 민감정보(건강) 최소화 — 진단명 저장 금지

---

## 9. 환경 변수 (요약)

```
KAKAO_REST_KEY=
KAKAO_ALIMTALK_SENDER_KEY=
KAKAO_TEMPLATE_QUICK_CHECKIN=
SMTP_URL=
JWT_SECRET=
DATABASE_URL=
REDIS_URL=
S3_BUCKET_MEDIA=
FEATURE_PG_PAYMENTS=false
FEATURE_GIFT_API=false
FEATURE_EXTERNAL_RANK=false
```

---

## 10. PoC 배포 토폴로지 (최소)

```
1 × API+Worker 컨테이너
1 × PostgreSQL managed
1 × Redis
1 × S3
1 × Next.js (User+Admin)
```

상용화 시 Auth/Habit/Reward 서비스 분리 + 큐 독립 스케일.
