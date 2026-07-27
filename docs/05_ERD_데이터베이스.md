# 05. 데이터베이스 모델링 (ERD)

**DBMS 권장**: PostgreSQL 15+  
**원칙**: 멀티테넌트(`tenant_id`), 개인 민감데이터와 집계 데이터 분리, Soft delete + 감사로그

---

## 1. ERD (논리)

```
tenants ─┬─ tenant_domains
         ├─ tenant_themes
         ├─ departments
         ├─ invite_codes
         ├─ encouragement_policies
         ├─ point_rules
         ├─ wallet_accounts (충전금)
         ├─ wallet_transactions
         ├─ contents
         └─ users (members)
                ├─ user_privacy_consents
                ├─ habit_goals
                ├─ habit_logs          ※ 수치·미디어: Admin 뷰 제외
                ├─ rest_modes
                ├─ feed_posts ── feed_reactions / feed_nudges / feed_reports
                ├─ point_balances
                ├─ point_ledgers
                ├─ coupon_orders ── coupon_vault_items
                └─ leaderboard_scores (materialized/주기적)

alimtalk_dispatch_logs
report_snapshots (PDF용 집계)
audit_logs
```

---

## 2. 테이블 상세

### 2.1 테넌트·조직

#### `tenants`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| name | VARCHAR(120) | 기업명 |
| status | ENUM(active,suspended,trial) | |
| timezone | VARCHAR(40) | Asia/Seoul |
| created_at | TIMESTAMPTZ | |

#### `tenant_domains`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID FK | |
| domain | VARCHAR(255) | company.com UNIQUE per tenant |
| verified_at | TIMESTAMPTZ | |

#### `tenant_themes`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| tenant_id | UUID PK/FK | |
| primary_color | CHAR(7) | #2F6FED |
| logo_url | TEXT | |
| product_name | VARCHAR(80) | 화이트라벨 표기명 |

#### `departments`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID FK | |
| name | VARCHAR(120) | |
| parent_id | UUID NULL | 팀 계층 옵션 |

#### `invite_codes`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID FK | |
| code | VARCHAR(32) UNIQUE | |
| max_uses | INT NULL | |
| used_count | INT | |
| expires_at | TIMESTAMPTZ | |
| created_by | UUID | admin user |

---

### 2.2 사용자·프라이버시

#### `users`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID FK | |
| kakao_id | VARCHAR(64) UNIQUE | |
| email | CITEXT | 회사메일 |
| email_verified_at | TIMESTAMPTZ | |
| department_id | UUID NULL | |
| anonymous_nickname | VARCHAR(40) | 🥗열정적인샐러드 |
| nickname_emoji | VARCHAR(8) | |
| role | ENUM(user,corp_admin,super_admin) | |
| status | ENUM(active,withdrawn,banned) | |
| last_active_at | TIMESTAMPTZ | 독려레벨 산출 |
| created_at | TIMESTAMPTZ | |

> 실명·사번 등 HR 식별자는 **저장하지 않거나** 별도 vault. MVP는 미저장 권장.

#### `user_privacy_consents`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| user_id | UUID FK | |
| policy_version | VARCHAR(20) | |
| accepted_at | TIMESTAMPTZ | |

---

### 2.3 습관·인증

#### `habit_goals`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| user_id | UUID FK | |
| tenant_id | UUID FK | |
| category | ENUM(exercise,diet,hydration,lifestyle) | |
| title | VARCHAR(80) | |
| target_value | NUMERIC(10,2) | |
| target_unit | VARCHAR(16) | ml,kcal,min,count |
| period | ENUM(daily,weekly,monthly) | |
| difficulty | SMALLINT | 1–5 |
| starts_on | DATE | |
| ends_on | DATE NULL | |
| is_active | BOOLEAN | |

#### `habit_logs`  ※ 민감
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID FK | |
| user_id | UUID FK | |
| goal_id | UUID FK | |
| log_date | DATE | |
| source | ENUM(app,alimtalk,admin_adjust) | |
| value | NUMERIC(10,2) NULL | |
| note | TEXT NULL | |
| media_object_key | TEXT NULL | S3 key, Admin API 제외 |
| share_to_feed | BOOLEAN | |
| created_at | TIMESTAMPTZ | |
| UNIQUE(user_id, goal_id, log_date) | | 정책에 따라 partial |

#### `rest_modes`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| user_id | UUID FK | |
| starts_at | TIMESTAMPTZ | |
| ends_at | TIMESTAMPTZ NULL | |
| reason | VARCHAR(40) | burnout_suggest 등 |

#### `quick_checkin_tokens`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| jti | UUID PK | nonce |
| user_id | UUID | |
| goal_id | UUID | |
| log_date | DATE | |
| expires_at | TIMESTAMPTZ | |
| used_at | TIMESTAMPTZ NULL | |

---

### 2.4 커뮤니티·리더보드

#### `feed_posts`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID FK | |
| author_id | UUID FK | |
| scope | ENUM(internal,external) | MVP는 internal |
| category | ENUM(...) | |
| body | TEXT | |
| media_object_key | TEXT NULL | |
| habit_log_id | UUID NULL | |
| is_blinded | BOOLEAN | |
| created_at | TIMESTAMPTZ | |

#### `feed_reactions`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| post_id | UUID | |
| user_id | UUID | |
| emoji | VARCHAR(8) | 🔥👏❤️ |
| PRIMARY KEY(post_id,user_id,emoji) | | |

#### `feed_nudges`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| from_user_id | UUID | |
| to_user_id | UUID | |
| post_id | UUID NULL | |
| created_at | TIMESTAMPTZ | |
| 일일 한도는 앱 로직 | | |

#### `feed_reports`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| post_id | UUID | |
| reporter_id | UUID | |
| reason | VARCHAR(40) | |
| status | ENUM(open,blinded,dismissed) | |
| handled_by | UUID NULL | |
| handled_at | TIMESTAMPTZ NULL | |

#### `leaderboard_scores`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID | |
| period_type | ENUM(weekly,monthly) | |
| period_key | VARCHAR(16) | 2026-W30 |
| subject_type | ENUM(user,department) | |
| subject_id | UUID | user 또는 department |
| score | INT | |
| rank | INT | |
| UNIQUE(tenant_id,period_type,period_key,subject_type,subject_id) | | |

> 리더보드 API는 `users.anonymous_nickname`만 조인. 이메일·kakao_id 미포함 뷰 사용.

---

### 2.5 포인트·충전금·쿠폰

#### `point_balances`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| user_id | UUID PK | |
| tenant_id | UUID | |
| balance | INT | ≥0 체크 |

#### `point_ledgers`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| user_id | UUID | |
| tenant_id | UUID | |
| delta | INT | +/− |
| balance_after | INT | |
| reason_code | VARCHAR(40) | checkin, reaction, redeem… |
| ref_type | VARCHAR(40) NULL | |
| ref_id | UUID NULL | |
| created_at | TIMESTAMPTZ | |

#### `point_rules`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID | |
| event_code | VARCHAR(40) | |
| points | INT | |
| daily_cap | INT NULL | |
| funded_by | ENUM(platform,tenant_wallet) | |
| is_active | BOOLEAN | |

#### `wallet_accounts` (기업 충전금)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| tenant_id | UUID PK | |
| balance_krw | BIGINT | MVP 가상 |
| currency | CHAR(3) | KRW |

#### `wallet_transactions`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID | |
| type | ENUM(credit_virtual,credit_pg,debit_reward,adjust) | |
| amount_krw | BIGINT | |
| note | TEXT | |
| created_by | UUID | |
| created_at | TIMESTAMPTZ | |

#### `coupon_products`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| sku | VARCHAR(40) | |
| name | VARCHAR(80) | |
| cost_points | INT | |
| vendor | VARCHAR(40) | mock / giftishow… |
| is_active | BOOLEAN | |

#### `coupon_orders`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| user_id | UUID | |
| tenant_id | UUID | |
| product_id | UUID | |
| points_spent | INT | |
| status | ENUM(pending_manual,sent,failed,cancelled) | |
| fulfill_mode | ENUM(manual,api) | MVP=manual |
| external_tx_id | VARCHAR(80) NULL | P2 |
| created_at | TIMESTAMPTZ | |

#### `coupon_vault_items`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| order_id | UUID | |
| user_id | UUID | |
| code_masked | VARCHAR(40) | |
| code_encrypted | BYTEA | KMS |
| image_url | TEXT NULL | |
| expires_at | TIMESTAMPTZ NULL | |

---

### 2.6 알림톡·보고서·감사

#### `encouragement_policies`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID | |
| level | SMALLINT | 1–5 |
| min_inactive_days | INT | |
| max_inactive_days | INT NULL | |
| alimtalk_template_code | VARCHAR(40) | |
| max_per_week | INT | |
| copy_tone | VARCHAR(20) | cheer, soft, rest |

#### `alimtalk_dispatch_logs`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID | |
| user_id | UUID | |
| level | SMALLINT | |
| template_code | VARCHAR(40) | |
| status | ENUM(queued,sent,failed) | |
| provider_msg_id | VARCHAR(80) NULL | |
| sent_at | TIMESTAMPTZ | |

#### `report_snapshots`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID | |
| period_key | VARCHAR(16) | 2026-07 |
| metrics_json | JSONB | WAU,MAU,dept rates… |
| pdf_object_key | TEXT NULL | |
| created_at | TIMESTAMPTZ | |

#### `audit_logs`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | BIGSERIAL | |
| tenant_id | UUID NULL | |
| actor_id | UUID | |
| action | VARCHAR(60) | invite.reissue, pdf.download… |
| meta | JSONB | |
| created_at | TIMESTAMPTZ | |

#### `contents`
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | UUID PK | |
| tenant_id | UUID | |
| title | VARCHAR(120) | |
| category | VARCHAR(40) | cardio, msk… |
| url | TEXT | |
| starts_at / ends_at | TIMESTAMPTZ | |

---

## 3. 집계 뷰 (Admin 전용 예시)

```sql
-- 개인 식별 컬럼 없는 부서 달성률 뷰
CREATE VIEW v_admin_dept_achievement AS
SELECT tenant_id, department_id, period_key,
       avg_completion_rate, active_users
FROM /* 집계 테이블 */
;
```

`habit_logs.media_object_key`, `value` 상세는 Admin 역할 JWT에 **컬럼 레벨 미포함 DTO**.

---

## 4. 인덱싱 권장

- `habit_logs (tenant_id, log_date)`, `(user_id, log_date)`
- `feed_posts (tenant_id, created_at DESC) WHERE NOT is_blinded`
- `leaderboard_scores (tenant_id, period_key, subject_type, rank)`
- `alimtalk_dispatch_logs (user_id, sent_at)`
- `point_ledgers (user_id, created_at DESC)`

---

## 5. Mermaid ERD (핵심만)

```mermaid
erDiagram
  TENANTS ||--o{ USERS : has
  TENANTS ||--o{ DEPARTMENTS : has
  TENANTS ||--o{ INVITE_CODES : issues
  USERS ||--o{ HABIT_GOALS : sets
  HABIT_GOALS ||--o{ HABIT_LOGS : records
  USERS ||--o{ FEED_POSTS : writes
  FEED_POSTS ||--o{ FEED_REACTIONS : gets
  USERS ||--|| POINT_BALANCES : holds
  POINT_BALANCES ||--o{ POINT_LEDGERS : tracks
  TENANTS ||--|| WALLET_ACCOUNTS : funds
  USERS ||--o{ COUPON_ORDERS : redeems
  TENANTS ||--o{ ENCOURAGEMENT_POLICIES : configures
  TENANTS ||--o{ REPORT_SNAPSHOTS : generates
```
