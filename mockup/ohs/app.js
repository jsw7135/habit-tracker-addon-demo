(function () {
  const S = window.OHS;
  let detailTab = "actions";
  let findingFilter = "need";
  let caseFilter = "all";
  let specialFilter = "alert";
  let searchQ = "";
  let selectedFindingIds = [];
  let selectedCaseIds = [];

  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isExec(state) {
    return state.role === "exec";
  }

  function render() {
    const state = S.get();
    renderDemo(state);
    renderTop(state);
    renderNav(state);
    const main = $("#main");
    if (!main) return;
    if (
      isExec(state) &&
      (state.view === "case-detail" ||
        state.view === "findings" ||
        state.view === "cases" ||
        state.view === "board")
    ) {
      main.innerHTML = renderExecBlocked(state);
    } else {
      switch (state.view) {
        case "dashboard":
          main.innerHTML = renderDashboard(state);
          break;
        case "upload":
          main.innerHTML = renderUpload(state);
          break;
        case "findings":
          main.innerHTML = renderFindings(state);
          break;
        case "org-hazards":
          main.innerHTML = renderOrgHazards(state);
          break;
        case "special":
          main.innerHTML = renderSpecial(state);
          break;
        case "cases":
          main.innerHTML = renderCases(state);
          break;
        case "board":
          main.innerHTML = renderBoard(state);
          break;
        case "case-detail":
          main.innerHTML = renderCaseDetail(state);
          break;
        case "report":
          main.innerHTML = renderReport(state);
          break;
        default:
          main.innerHTML = renderDashboard(state);
      }
    }
    bindGlobal(state);
    showToast(state);
  }

  function renderDemo(state) {
    const wrap = $("#demo-steps");
    if (!wrap) return;
    wrap.innerHTML = S.STEPS.map((st, i) => {
      const cls =
        "demo-step" +
        (i === state.demoStep ? " on" : "") +
        (i < state.demoStep ? " done" : "");
      return `<button type="button" class="${cls}" data-demo-step="${i}">
        <span class="num">${i + 1}</span><span>${esc(st.label)}</span>
      </button>`;
    }).join("");
  }

  function renderTop(state) {
    const site = $("#site-select");
    const role = $("#role-select");
    if (site && site.value !== state.siteId) site.value = state.siteId;
    if (role && role.value !== state.role) role.value = state.role;
    const pill = $("#role-pill");
    if (pill) {
      const labels = {
        health: "김보건 · 보건관리자",
        doctor: "이산업 · 산업보건의",
        nurse: "박간호 · 상담간호사",
        exec: "최경영 · 경영진 (집계만)",
      };
      pill.textContent = labels[state.role] || labels.health;
      pill.classList.toggle("exec", state.role === "exec");
    }
    const crumb = $("#crumb");
    if (crumb) {
      const titles = {
        dashboard: "통합 대시보드",
        upload: "건강진단 결과자료 등록",
        findings: "유소견자 통합관리",
        "org-hazards": "부서별 특수검진 유해인자 관리",
        special: "임직원 부서 매핑 기반 유해인자·다음검진일",
        cases: "사후관리 대상자",
        board: "조치 업무보드",
        "case-detail": "사후관리 상세",
        report: "보고서·증빙",
      };
      crumb.innerHTML =
        `<span>${esc(titles[state.view] || "")}</span>` +
        `<span class="muted">${esc(S.COMPANY.name)} · ${esc(S.siteName(state.siteId))}</span>`;
    }
  }

  function renderNav(state) {
    const k = S.kpis(state);
    $$(".nav-item[data-view]").forEach((btn) => {
      btn.classList.toggle("on", btn.dataset.view === state.view);
    });
    const badgeMap = {
      findingsNew: k.findingsNew,
      work: k.overdue + k.unassigned,
      overdue: k.overdue,
      specialAlert: k.specialOverdue + k.specialSoon + k.unmapped,
    };
    $$("[data-badge]").forEach((el) => {
      const n = badgeMap[el.dataset.badge] || 0;
      el.textContent = n > 0 ? String(n) : "";
      el.classList.toggle("show", n > 0);
      el.classList.toggle("warn", el.dataset.badge === "findingsNew" || el.dataset.badge === "specialAlert");
    });
  }

  function renderAdminBar(state) {
    const k = S.kpis(state);
    const masked = isExec(state);
    return `
      <div class="admin-bar">
        <span class="label">빠른 업무</span>
        <button class="btn" data-go="findings" ${masked ? "disabled" : ""}>미생성 유소견 ${k.findingsNew}</button>
        <button class="btn" ${masked || !k.findingsNew ? "disabled" : ""} data-action="bulk-create-findings">
          분류대기 일괄생성 ${k.findingsNew}
        </button>
        <button class="btn" data-go="cases" ${masked ? "disabled" : ""}>미배정 ${k.unassigned}</button>
        <button class="btn ${k.overdue ? "danger-outline" : ""}" data-go="board" ${masked ? "disabled" : ""}>기한초과 ${k.overdue}</button>
        <span class="sep"></span>
        <button class="btn" data-go="org-hazards">부서 유해인자</button>
        <button class="btn" data-go="special">
          유해인자·다음검진일 ${k.specialOverdue + k.specialSoon + k.unmapped}
        </button>
        <button class="btn ${k.specialOverdue || k.specialSoon || k.unmapped ? "danger-outline" : ""}" ${masked || !(k.specialOverdue || k.specialSoon || k.unmapped) ? "disabled" : ""} data-action="recalc-special">
          다음검진일 재계산
        </button>
        <button class="btn primary" data-go="report">보고서</button>
      </div>
    `;
  }

  function renderExecBlocked(state) {
    return `
      <div class="intent-banner">
        <div>
          <strong>경영진 권한 · 개인 건강정보 비공개</strong>
          <span>개인별 질환명·판정·상담내용은 조회할 수 없습니다. 집계 대시보드와 보고서만 제공합니다.</span>
        </div>
      </div>
      ${renderDashboard(state)}
    `;
  }

  function renderDashboard(state) {
    const k = S.kpis(state);
    const masked = isExec(state);
    const siteFilter = (x) => state.siteId === "all" || x.siteId === state.siteId;
    const todos = masked
      ? []
      : state.cases
          .filter(siteFilter)
          .filter((c) => c.status !== "종결");
    const emps = S.enrichedEmployees(state).filter(siteFilter);
    const specialAlerts = masked
      ? []
      : emps.filter(
          (e) =>
            e.examStatus === "기한 초과" ||
            e.examStatus === "7일 내 임박" ||
            e.examStatus === "확인 필요" ||
            !e.mapped
        );
    const queue = [];
    if (k.findingsNew)
      queue.push({
        tag: "분류",
        title: "유소견 사후관리 미생성 " + k.findingsNew + "명",
        desc: "일괄 케이스 생성 후 담당 배정",
        go: "findings",
        cls: "warn",
      });
    if (k.unassigned)
      queue.push({
        tag: "배정",
        title: "담당·기한 미배정 " + k.unassigned + "건",
        desc: "대상자 목록에서 일괄 배정",
        go: "cases",
        cls: "warn",
      });
    if (k.overdue)
      queue.push({
        tag: "초과",
        title: "조치 기한 초과 " + k.overdue + "건",
        desc: "업무보드에서 우선 처리",
        go: "board",
        cls: "danger",
      });
    if (k.specialOverdue || k.unmapped)
      queue.push({
        tag: "특수",
        title:
          "특수검진 초과 " +
          k.specialOverdue +
          " · 부서 미매핑 " +
          k.unmapped,
        desc: "부서 유해인자 → 임직원 매핑 → 다음 검진일",
        go: "special",
        cls: "danger",
      });
    if (!queue.length)
      queue.push({
        tag: "정상",
        title: "긴급 할 일 없음",
        desc: "월간보고서 또는 신규 결과 등록을 진행하세요",
        go: "report",
        cls: "ok",
      });

    return `
      ${renderAdminBar(state)}
      <div class="page-head">
        <div>
          <h1>관리자 업무함</h1>
          <p>오늘 처리할 사후관리·특수검진을 우선순위로 모았습니다. KPI를 눌러 바로 업무 화면으로 이동합니다.</p>
        </div>
        <div class="page-actions">
          <button class="btn" data-go="upload">결과 등록</button>
          <button class="btn" data-go="org-hazards">유해인자</button>
          <button class="btn primary" data-go="cases">일괄 배정</button>
        </div>
      </div>
      <div class="intent-banner">
        <div>
          <strong>관리자 사용성</strong>
          <span>필터·일괄처리·내비 배지로 ‘무엇을 먼저 할지’가 보이게 구성했습니다. 유해인자는 부서에 붙이고, 임직원 부서 매핑으로 다음 검진일을 자동 도출합니다.</span>
        </div>
      </div>
      <div class="kpi-row">
        <div class="kpi" style="cursor:pointer" data-go="cases"><div class="label">사후관리 진행</div><div class="value">${k.followup}</div><div class="sub">클릭 → 대상자</div></div>
        <div class="kpi danger" style="cursor:pointer" data-go="board"><div class="label">기한 초과</div><div class="value">${k.overdue}</div><div class="sub">클릭 → 업무보드</div></div>
        <div class="kpi warn" style="cursor:pointer" data-go="cases"><div class="label">미배정</div><div class="value">${k.unassigned}</div><div class="sub">일괄 배정 대상</div></div>
        <div class="kpi warn" style="cursor:pointer" data-go="findings"><div class="label">분류 대기</div><div class="value">${k.findingsNew}</div><div class="sub">사후관리 미생성</div></div>
        <div class="kpi danger" style="cursor:pointer" data-go="special"><div class="label">특수검진 주의</div><div class="value">${k.specialOverdue + k.specialSoon}</div><div class="sub">초과·임박 · 미매핑 ${k.unmapped}</div></div>
      </div>
      <div class="grid-2">
        <div class="panel panel-pad">
          <div class="section-title" style="margin-top:0">우선 할 일</div>
          <div class="work-queue">
            ${queue
              .map(
                (q) => `<button type="button" class="work-item" data-go="${q.go}">
                <span class="tag badge ${q.cls}">${esc(q.tag)}</span>
                <div><div class="title">${esc(q.title)}</div><div class="desc">${esc(q.desc)}</div></div>
                <span class="badge info">이동</span>
              </button>`
              )
              .join("")}
          </div>
        </div>
        <div class="panel panel-pad">
          <div class="section-title" style="margin-top:0">사후관리 할 일</div>
          ${
            todos.length
              ? `<table class="data"><thead><tr><th>대상</th><th>기한</th><th>상태</th></tr></thead><tbody>
              ${todos
                .slice(0, 5)
                .map(
                  (c) => `<tr data-open-case="${c.id}">
                  <td><div class="name">${esc(c.name)}</div><div class="sub">${esc(c.type)}</div></td>
                  <td>${esc(c.dueDate || "—")}</td>
                  <td><span class="badge ${S.statusClass(c.status)}">${esc(c.status)}</span></td>
                </tr>`
                )
                .join("")}
            </tbody></table>`
              : masked
                ? `<div class="empty">경영진은 개인 건강정보 비공개 · 집계만 제공됩니다.</div>`
                : `<div class="empty">진행 중 할 일이 없습니다.</div>`
          }
          <div class="section-title">특수검진 알림</div>
          ${
            specialAlerts.length
              ? `<table class="data"><thead><tr><th>임직원</th><th>다음검진</th><th>상태</th></tr></thead><tbody>
              ${specialAlerts
                .slice(0, 4)
                .map(
                  (e) => `<tr data-go="special" data-select-emp="${e.id}">
                  <td><div class="name">${esc(e.name)}</div><div class="sub">${esc(e.org || "미매핑")}</div></td>
                  <td>${esc(e.nextExamDate || "—")}</td>
                  <td><span class="badge ${S.statusClass(e.examStatus)}">${esc(e.mapped ? e.examStatus : "미매핑")}</span></td>
                </tr>`
                )
                .join("")}
            </tbody></table>`
              : masked
                ? `<div class="empty">경영진은 개인 다음 검진일 비공개 · 집계만 제공됩니다.</div>`
                : `<div class="empty">특수검진 주의 대상 없음</div>`
          }
        </div>
      </div>
      <div class="panel panel-pad" style="margin-top:12px">
        <div class="section-title" style="margin-top:0">최근 활동</div>
        <div class="timeline">
          ${state.activity
            .slice(0, 6)
            .map(
              (a) => `<div class="tl-item"><div class="when">${esc(a.at)}</div><div class="what">${esc(a.text)}</div></div>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderUpload(state) {
    const u = state.upload;
    const phases = ["idle", "mapping", "validated", "registered"];
    const idx = phases.indexOf(u.phase);
    const step = (i, title, desc) => {
      const cls = i < idx ? "done" : i === idx ? "on" : "";
      return `<div class="w-step ${cls}"><div class="n">${i + 1}</div><div><div class="t">${title}</div><div class="d">${desc}</div></div></div>`;
    };
    return `
      <div class="page-head">
        <div>
          <h1>건강진단 결과자료 등록</h1>
          <p>검진기관별 파일을 표준 데이터로 변환하고, 등록 직후 유소견자 분류로 이어집니다.</p>
        </div>
        <div class="page-actions">
          ${
            u.phase === "idle"
              ? `<button class="btn primary" id="btn-select-file">파일 선택 (시연)</button>`
              : ""
          }
          ${
            u.phase === "mapping"
              ? `<button class="btn primary" id="btn-validate">오류 검증</button>`
              : ""
          }
          ${
            u.phase === "validated"
              ? `<button class="btn ok" id="btn-register">최종 등록 · 분류 실행</button>`
              : ""
          }
          ${
            u.phase === "registered"
              ? `<button class="btn primary" data-go="findings">유소견자 확인</button>`
              : ""
          }
        </div>
      </div>
      <div class="wizard">
        <div class="panel wizard-steps">
          ${step(0, "파일 선택", "엑셀·CSV")}
          ${step(1, "매핑·미리보기", "기관·유형·컬럼")}
          ${step(2, "오류 검증", "식별·중복·판정")}
          ${step(3, "등록·분류", "유소견 후보 생성")}
        </div>
        <div class="panel panel-pad">
          ${
            u.phase === "idle"
              ? `<div class="dropzone">
                  <strong>결과 파일을 선택하세요</strong>
                  <p>시연용으로는 한빛전자 종합검진 상반기 파일을 사용합니다.</p>
                  <button class="btn primary" id="btn-select-file">한빛전자_종합검진_2026상반기.xlsx</button>
                </div>`
              : ""
          }
          ${
            u.phase !== "idle"
              ? `
            <div class="kv">
              <div class="kv-row"><div class="k">파일</div><div class="v">${esc(u.fileName)}</div></div>
              <div class="kv-row"><div class="k">검진기관</div><div class="v">${esc(u.institution)}</div></div>
              <div class="kv-row"><div class="k">검진유형</div><div class="v">${esc(u.examType)}</div></div>
              <div class="kv-row"><div class="k">수검기간</div><div class="v">${esc(u.period)}</div></div>
              ${u.registeredAt ? `<div class="kv-row"><div class="k">등록일시</div><div class="v">${esc(u.registeredAt)}</div></div>` : ""}
            </div>
            <div class="stat-grid">
              <div class="stat"><div class="l">전체</div><div class="v">${u.total}</div></div>
              <div class="stat"><div class="l">정상</div><div class="v" style="color:var(--ok)">${u.ok}</div></div>
              <div class="stat"><div class="l">경고</div><div class="v" style="color:var(--warn)">${u.warn}</div></div>
              <div class="stat"><div class="l">오류</div><div class="v" style="color:var(--danger)">${u.error}</div></div>
            </div>
            ${
              u.phase === "mapping"
                ? `<p style="margin-top:14px;color:var(--muted)">컬럼 자동매핑 완료 · 사번/성명/판정/소견/검진일 매칭됨. 오류 검증을 진행하세요.</p>`
                : ""
            }
            ${
              u.phase === "validated"
                ? `<p style="margin-top:14px;color:var(--muted)">오류 5건은 보류 목록으로 분리됩니다. 정상·경고 건만 등록하면 유소견 자동분류가 실행됩니다.</p>`
                : ""
            }
            ${
              u.phase === "registered"
                ? `<div class="intent-banner" style="margin-top:14px;margin-bottom:0">
                    <div><strong>등록 완료 · 다음 단계</strong><span>유소견자 통합관리에서 후보를 확정하고 사후관리 케이스를 생성하세요.</span></div>
                  </div>`
                : ""
            }
          `
              : ""
          }
        </div>
      </div>
    `;
  }

  function filteredFindings(state) {
    const q = searchQ.trim();
    return state.findings.filter((f) => {
      if (state.siteId !== "all" && f.siteId !== state.siteId) return false;
      if (findingFilter === "need" && !(f.needFollowup && !f.caseId)) return false;
      if (findingFilter === "high" && f.priority === "일반") return false;
      if (findingFilter === "cased" && !f.caseId) return false;
      if (q && !(f.name + f.empId + f.findings).includes(q)) return false;
      return true;
    });
  }

  function renderFindings(state) {
    const list = filteredFindings(state);
    const selected =
      state.findings.find((f) => f.id === state.selectedFindingId) || list[0] || null;
    const k = S.kpis(state);
    return `
      <div class="page-head">
        <div>
          <h1>유소견자 통합관리</h1>
          <p>자동 분류된 후보를 확정하고, 체크 후 일괄로 사후관리 케이스를 생성합니다.</p>
        </div>
        <div class="page-actions">
          <button class="btn" data-go="upload">결과 등록</button>
          <button class="btn primary" id="btn-bulk-create">선택·미생성 일괄 생성</button>
        </div>
      </div>
      ${renderAdminBar(state)}
      <div class="kpi-row">
        <div class="kpi"><div class="label">전체 유소견</div><div class="value">${state.findings.length}</div></div>
        <div class="kpi warn"><div class="label">사후관리 미생성</div><div class="value">${k.findingsNew}</div></div>
        <div class="kpi danger"><div class="label">고위험·우선</div><div class="value">${state.findings.filter((f) => f.priority !== "일반").length}</div></div>
        <div class="kpi"><div class="label">케이스 연결</div><div class="value">${state.findings.filter((f) => f.caseId).length}</div></div>
        <div class="kpi ok"><div class="label">종결</div><div class="value">${k.closed}</div></div>
      </div>
      <div class="bulk-bar ${selectedFindingIds.length ? "show" : ""}">
        <strong>${selectedFindingIds.length}명 선택</strong>
        <button class="btn primary" id="btn-bulk-create-sel">사후관리 일괄 생성</button>
        <button class="btn" id="btn-clear-findings">선택 해제</button>
      </div>
      <div class="filters">
        <input class="search" id="search-q" placeholder="이름·사번·소견 검색" value="${esc(searchQ)}" />
        <button class="chip ${findingFilter === "need" ? "on" : ""}" data-ff="need">미생성</button>
        <button class="chip ${findingFilter === "high" ? "on" : ""}" data-ff="high">고위험·우선</button>
        <button class="chip ${findingFilter === "cased" ? "on" : ""}" data-ff="cased">케이스 있음</button>
        <button class="chip ${findingFilter === "all" ? "on" : ""}" data-ff="all">전체</button>
        <button class="btn" id="btn-select-all-findings" style="height:28px">미생성 전체선택</button>
      </div>
      <div class="layout-split">
        <div class="panel" style="overflow:auto">
          <table class="data">
            <thead>
              <tr>
                <th style="width:36px"></th><th>임직원</th><th>사업장·조직</th><th>판정</th><th>주요 소견</th><th>우선</th><th>상태</th>
              </tr>
            </thead>
            <tbody>
              ${
                list.length
                  ? list
                      .map((f) => {
                        const on = selected && selected.id === f.id ? "on" : "";
                        const sens = isExec(state) ? "masked" : "";
                        const can = f.needFollowup && !f.caseId;
                        const checked = selectedFindingIds.indexOf(f.id) >= 0;
                        return `<tr class="${on}" data-select-finding="${f.id}">
                          <td>${can ? `<input type="checkbox" class="f-check" data-fid="${f.id}" ${checked ? "checked" : ""} />` : ""}</td>
                          <td><div class="name">${esc(f.name)}</div><div class="sub">${esc(f.empId)}</div></td>
                          <td>${esc(S.siteName(f.siteId))}<div class="sub">${esc(f.org)}</div></td>
                          <td><span class="badge ${f.grade === "D" ? "danger" : "warn"}">${esc(f.grade)}</span></td>
                          <td class="${sens}">${esc(f.findings)}</td>
                          <td>${esc(f.priority)}</td>
                          <td><span class="badge ${S.statusClass(f.status)}">${esc(f.status)}</span></td>
                        </tr>`;
                      })
                      .join("")
                  : `<tr><td colspan="7"><div class="empty">조건에 맞는 유소견자가 없습니다.</div></td></tr>`
              }
            </tbody>
          </table>
        </div>
        <div class="panel panel-pad detail">
          ${
            selected
              ? `
            <div class="dh">
              <div>
                <h3>${esc(selected.name)}</h3>
                <div class="meta">${esc(selected.empId)} · ${esc(S.siteName(selected.siteId))} · ${esc(selected.org)}</div>
              </div>
              <span class="badge ${S.statusClass(selected.status)}">${esc(selected.status)}</span>
            </div>
            <div class="section-title">검진 요약</div>
            <div class="kv">
              <div class="kv-row"><div class="k">검진일</div><div class="v">${esc(selected.examDate)}</div></div>
              <div class="kv-row"><div class="k">유형</div><div class="v">${esc(selected.examType)}</div></div>
              <div class="kv-row"><div class="k">판정</div><div class="v">${esc(selected.grade)}</div></div>
              <div class="kv-row"><div class="k">전년대비</div><div class="v">${esc(selected.yoy)}</div></div>
              <div class="kv-row"><div class="k">소견</div><div class="v ${isExec(state) ? "masked" : ""}">${esc(selected.findings)}</div></div>
            </div>
            <div class="section-title">권고</div>
            <p style="font-size:12.5px;color:var(--muted);line-height:1.55">
              ${
                selected.needFollowup
                  ? "사후관리 대상 권고. 단건 생성 또는 체크박스로 일괄 생성하세요."
                  : "사후관리 제외 검토 가능. 제외 시 사유를 남깁니다."
              }
            </p>
            <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
              ${
                !selected.caseId && selected.needFollowup
                  ? `<button class="btn primary" id="btn-create-case" data-finding="${selected.id}">사후관리 생성</button>
                     <button class="btn" id="btn-create-assign" data-finding="${selected.id}">생성 후 배정</button>`
                  : selected.caseId
                    ? `<button class="btn primary" data-open-case="${selected.caseId}">케이스 열기</button>`
                    : `<button class="btn" disabled>제외 처리 (시연)</button>`
              }
            </div>
          `
              : `<div class="empty">행을 선택하세요</div>`
          }
        </div>
      </div>
    `;
  }

  function filteredCases(state) {
    const q = searchQ.trim();
    return state.cases.filter((c) => {
      if (state.siteId !== "all" && c.siteId !== state.siteId) return false;
      if (caseFilter !== "all" && c.status !== caseFilter) return false;
      if (q && !(c.name + c.caseNo + c.type).includes(q)) return false;
      return true;
    });
  }

  function renderCases(state) {
    const list = filteredCases(state);
    const selected =
      state.cases.find((c) => c.id === state.selectedCaseId) || list[0] || null;
    const k = S.kpis(state);
    return `
      ${renderAdminBar(state)}
      <div class="page-head">
        <div>
          <h1>사후관리 대상자</h1>
          <p>체크 후 담당·기한을 일괄 배정하고, 진행·증빙을 한 화면에서 관리합니다.</p>
        </div>
        <div class="page-actions">
          <button class="btn" data-go="board">업무보드</button>
          <button class="btn primary" data-go="findings">유소견에서 추가</button>
        </div>
      </div>
      <div class="kpi-row">
        <div class="kpi"><div class="label">전체</div><div class="value">${state.cases.length}</div></div>
        <div class="kpi warn"><div class="label">미배정</div><div class="value">${k.unassigned}</div></div>
        <div class="kpi"><div class="label">진행 중</div><div class="value">${state.cases.filter((c) => c.status === "진행 중").length}</div></div>
        <div class="kpi ok"><div class="label">종결</div><div class="value">${k.closed}</div></div>
        <div class="kpi danger"><div class="label">기한 초과</div><div class="value">${k.overdue}</div></div>
      </div>
      <div class="bulk-bar ${selectedCaseIds.length ? "show" : ""}">
        <strong>${selectedCaseIds.length}건 선택</strong>
        <select class="sel" id="bulk-owner" style="height:32px">
          <option value="u-kim">김보건</option>
          <option value="u-park">박간호</option>
          <option value="u-lee">이산업</option>
        </select>
        <input type="date" class="sel" id="bulk-due" value="${esc(S.addDays(S.today(), 14))}" style="height:32px" />
        <button class="btn primary" id="btn-bulk-assign">일괄 배정</button>
        <button class="btn" id="btn-clear-cases">선택 해제</button>
        <button class="btn" id="btn-select-unassigned">미배정 전체선택</button>
      </div>
      <div class="filters">
        <input class="search" id="search-q" placeholder="이름·케이스번호 검색" value="${esc(searchQ)}" />
        <button class="chip ${caseFilter === "all" ? "on" : ""}" data-cf="all">전체</button>
        <button class="chip ${caseFilter === "미배정" ? "on" : ""}" data-cf="미배정">미배정</button>
        <button class="chip ${caseFilter === "진행 중" ? "on" : ""}" data-cf="진행 중">진행 중</button>
        <button class="chip ${caseFilter === "기한 초과" ? "on" : ""}" data-cf="기한 초과">기한 초과</button>
        <button class="chip ${caseFilter === "종결" ? "on" : ""}" data-cf="종결">종결</button>
      </div>
      <div class="layout-split wide-detail">
        <div class="panel" style="overflow:auto">
          <table class="data">
            <thead>
              <tr><th style="width:36px"></th><th>케이스</th><th>유형</th><th>담당</th><th>기한</th><th>진행</th><th>상태</th></tr>
            </thead>
            <tbody>
              ${
                list
                  .map((c) => {
                    const on = selected && selected.id === c.id ? "on" : "";
                    const checked = selectedCaseIds.indexOf(c.id) >= 0;
                    return `<tr class="${on}" data-select-case="${c.id}">
                      <td>${c.status !== "종결" ? `<input type="checkbox" class="c-check" data-cid="${c.id}" ${checked ? "checked" : ""} />` : ""}</td>
                      <td><div class="name">${esc(c.name)}</div><div class="sub">${esc(c.caseNo)} · ${esc(c.org)}</div></td>
                      <td>${esc(c.type)}</td>
                      <td>${esc(c.ownerName || "미배정")}</td>
                      <td>${esc(c.dueDate || "—")}</td>
                      <td style="min-width:90px"><div class="progress"><i style="width:${c.progress}%"></i></div><div class="sub">${c.progress}%</div></td>
                      <td><span class="badge ${S.statusClass(c.status)}">${esc(c.status)}</span></td>
                    </tr>`;
                  })
                  .join("") || `<tr><td colspan="7"><div class="empty">대상자가 없습니다.</div></td></tr>`
              }
            </tbody>
          </table>
        </div>
        <div class="panel panel-pad detail">
          ${
            selected
              ? renderAssignPanel(selected)
              : `<div class="empty">케이스를 선택하세요</div>`
          }
        </div>
      </div>
    `;
  }

  function renderAssignPanel(c) {
    return `
      <div class="dh">
        <div>
          <h3>${esc(c.name)}</h3>
          <div class="meta">${esc(c.caseNo)} · ${esc(c.type)}</div>
        </div>
        <span class="badge ${S.statusClass(c.status)}">${esc(c.status)}</span>
      </div>
      <div class="section-title">담당자·기한 배정</div>
      <div class="form-grid">
        <div class="field">
          <label>담당자</label>
          <select id="assign-owner">
            <option value="u-kim" ${c.ownerId === "u-kim" ? "selected" : ""}>김보건 (보건관리자)</option>
            <option value="u-park" ${c.ownerId === "u-park" ? "selected" : ""}>박간호 (상담간호사)</option>
            <option value="u-lee" ${c.ownerId === "u-lee" ? "selected" : ""}>이산업 (산업보건의)</option>
          </select>
        </div>
        <div class="field">
          <label>조치기한</label>
          <input type="date" id="assign-due" value="${esc(c.dueDate || S.addDays(S.today(), 14))}" />
        </div>
      </div>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" id="btn-assign" data-case="${c.id}">배정 저장</button>
        <button class="btn" data-open-case="${c.id}">상세 · 상담·증빙</button>
      </div>
      <div class="section-title">필수 조치</div>
      <div class="check-list">
        ${c.actions
          .map(
            (a) => `<label class="check-item ${a.done ? "done" : ""}">
            <input type="checkbox" data-toggle-action="${c.id}" data-action="${a.id}" ${a.done ? "checked" : ""} />
            <span>${esc(a.title)}</span>
          </label>`
          )
          .join("")}
      </div>
      <div class="section-title">증빙</div>
      <p style="font-size:12.5px;color:var(--muted)">${c.evidence.length ? c.evidence.length + "건 첨부됨" : "증빙 없음 · 종결 전 필수"}</p>
    `;
  }

  function renderOrgHazards(state) {
    const rows = (state.orgHazards || []).filter(
      (o) => state.siteId === "all" || o.siteId === state.siteId
    );
    const selected =
      rows.find((o) => o.id === state.selectedOrgHazardId) || rows[0] || null;
    return `
      ${renderAdminBar(state)}
      <div class="page-head">
        <div>
          <h1>부서별 특수검진 유해인자 관리</h1>
          <p>사업장·부서(공정)에 유해인자를 연결하면, 해당 부서 임직원에게 노출 인자와 검진 주기가 상속됩니다.</p>
        </div>
        <div class="page-actions">
          <button class="btn" data-go="special">임직원 매핑·다음검진일</button>
          <button class="btn primary" id="btn-recalc-special">전체 주기 재계산</button>
        </div>
      </div>
      <div class="flow-mini">
        <span>1 부서·공정 선택</span><i>→</i>
        <span>2 유해인자 체크</span><i>→</i>
        <span>3 저장</span><i>→</i>
        <span>4 임직원 매핑에 반영</span>
      </div>
      <div class="layout-split">
        <div class="panel" style="overflow:auto">
          <table class="data">
            <thead>
              <tr><th>사업장·부서</th><th>공정</th><th>유해인자</th><th>인원</th><th>갱신</th></tr>
            </thead>
            <tbody>
              ${rows
                .map((o) => {
                  const on = selected && selected.id === o.id ? "on" : "";
                  const names = o.hazardIds
                    .map((id) => (S.hazardById(id) || {}).name)
                    .filter(Boolean)
                    .join(" · ");
                  return `<tr class="${on}" data-select-org="${o.id}">
                    <td><div class="name">${esc(o.org)}</div><div class="sub">${esc(S.siteName(o.siteId))}</div></td>
                    <td>${esc(o.process)}</td>
                    <td>${esc(names || "—")}</td>
                    <td>${o.workers}</td>
                    <td>${esc(o.updatedAt)}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
        <div class="panel panel-pad detail">
          ${
            selected
              ? `
            <div class="dh">
              <div>
                <h3>${esc(selected.org)}</h3>
                <div class="meta">${esc(S.siteName(selected.siteId))} · ${esc(selected.process)}</div>
              </div>
            </div>
            <div class="section-title">유해인자 연결</div>
            <div class="hazard-chips" id="hazard-edit">
              ${S.HAZARDS.map((h) => {
                const on = selected.hazardIds.indexOf(h.id) >= 0;
                return `<label class="hazard-chip ${on ? "on" : ""}">
                  <input type="checkbox" data-hid="${h.id}" ${on ? "checked" : ""} />
                  ${esc(h.name)} <span class="sub">(${h.cycleMonths}개월)</span>
                </label>`;
              }).join("")}
            </div>
            <div class="formula">
              <strong>주기 규칙</strong><br />
              부서에 연결된 유해인자 중 <strong>가장 짧은 주기</strong>가 해당 부서 임직원의 대표 검진 주기로 쓰입니다.
              (예: 중금속 6개월 + 소음 12개월 → 6개월)
            </div>
            <div style="margin-top:12px;display:flex;gap:8px">
              <button class="btn primary" id="btn-save-org-hazards" data-org="${selected.id}">유해인자 저장</button>
              <button class="btn" data-go="special">임직원 반영 확인</button>
            </div>
          `
              : `<div class="empty">부서를 선택하세요</div>`
          }
        </div>
      </div>
    `;
  }

  function renderSpecial(state) {
    const emps = S.enrichedEmployees(state).filter(
      (e) => state.siteId === "all" || e.siteId === state.siteId
    );
    const list = emps.filter((e) => {
      if (specialFilter === "alert")
        return (
          !e.mapped ||
          e.examStatus === "기한 초과" ||
          e.examStatus === "7일 내 임박" ||
          e.examStatus === "30일 내 예정" ||
          e.examStatus === "확인 필요"
        );
      if (specialFilter === "overdue") return e.examStatus === "기한 초과";
      if (specialFilter === "unmap") return !e.mapped || !e.org;
      return true;
    });
    const selected =
      list.find((e) => e.id === state.selectedEmpId) ||
      emps.find((e) => e.id === state.selectedEmpId) ||
      list[0] ||
      emps[0] ||
      null;
    const k = S.kpis(state);
    if (isExec(state)) {
      return `
        ${renderAdminBar(state)}
        <div class="page-head">
          <div>
            <h1>임직원별 부서 매핑 기반 유해인자·다음 검진일</h1>
            <p>경영진은 개인의 다음 검진일을 조회할 수 없습니다. 초과/임박/미매핑 등 <strong>집계 현황</strong>만 제공합니다.</p>
          </div>
        </div>
        <div class="kpi-row">
          <div class="kpi"><div class="label">대상(임직원)</div><div class="value">${emps.length}</div></div>
          <div class="kpi danger"><div class="label">기한 초과</div><div class="value">${k.specialOverdue}</div></div>
          <div class="kpi warn"><div class="label">임박·예정</div><div class="value">${k.specialSoon}</div></div>
          <div class="kpi warn"><div class="label">부서 미매핑</div><div class="value">${k.unmapped}</div></div>
          <div class="kpi"><div class="label">확인 필요</div><div class="value">${emps.filter((e) => e.examStatus === "확인 필요").length}</div></div>
        </div>
        <div class="panel panel-pad">
          <div class="section-title" style="margin-top:0">집계 요약</div>
          <p style="color:var(--muted);font-size:12.5px;line-height:1.6">
            부서 유해인자와 마지막 검진일 기반으로 다음 검진일을 산출합니다(개인 상세는 비공개).
          </p>
        </div>
      `;
    }
    return `
      ${renderAdminBar(state)}
      <div class="page-head">
        <div>
          <h1>임직원별 부서 매핑 기반 유해인자·다음 검진일</h1>
          <p>
            임직원을 부서에 매핑하면 부서 유해인자 구성이 상속되고,
            <strong>최근 특수검진일(마지막 검진일) + 주기(최단 주기)</strong>로 다음 검진일이 도출됩니다.
          </p>
        </div>
        <div class="page-actions">
          <button class="btn" data-go="org-hazards">부서 유해인자</button>
          <button class="btn primary" id="btn-recalc-special">다음 검진일 재계산</button>
        </div>
      </div>
      <div class="flow-mini">
        <span>부서 유해인자</span><i>→</i>
        <span>임직원 부서 매핑</span><i>→</i>
        <span>최근 검진일</span><i>→</i>
        <span>다음 검진일 자동 도출</span>
      </div>
      <div class="kpi-row">
        <div class="kpi"><div class="label">매핑 대상</div><div class="value">${emps.length}</div></div>
        <div class="kpi danger"><div class="label">기한 초과</div><div class="value">${k.specialOverdue}</div></div>
        <div class="kpi warn"><div class="label">임박·예정</div><div class="value">${k.specialSoon}</div></div>
        <div class="kpi warn"><div class="label">부서 미매핑</div><div class="value">${k.unmapped}</div></div>
        <div class="kpi"><div class="label">확인 필요</div><div class="value">${emps.filter((e) => e.examStatus === "확인 필요").length}</div></div>
      </div>
      <div class="filters">
        <button class="chip ${specialFilter === "alert" ? "on" : ""}" data-sf="alert">주의 대상</button>
        <button class="chip ${specialFilter === "overdue" ? "on" : ""}" data-sf="overdue">기한 초과</button>
        <button class="chip ${specialFilter === "unmap" ? "on" : ""}" data-sf="unmap">미매핑</button>
        <button class="chip ${specialFilter === "all" ? "on" : ""}" data-sf="all">전체</button>
      </div>
      <div class="layout-split wide-detail">
        <div class="panel" style="overflow:auto">
          <table class="data">
            <thead>
              <tr><th>임직원</th><th>부서·직무</th><th>유해인자</th><th>최근검진</th><th>다음검진</th><th>상태</th></tr>
            </thead>
            <tbody>
              ${
                list.length
                  ? list
                      .map((e) => {
                        const on = selected && selected.id === e.id ? "on" : "";
                        return `<tr class="${on}" data-select-emp="${e.id}">
                          <td><div class="name">${esc(e.name)}</div><div class="sub">${esc(e.empId)}</div></td>
                          <td>${esc(e.org || "미매핑")}<div class="sub">${esc(e.job || "")}</div></td>
                          <td>${esc(e.hazardNames.join(" · ") || "—")}</td>
                          <td>${esc(e.lastSpecialExam || "—")}</td>
                          <td>${esc(e.nextExamDate || "—")}</td>
                          <td><span class="badge ${S.statusClass(e.mapped ? e.examStatus : "확인 필요")}">${esc(e.mapped ? e.examStatus : "미매핑")}</span></td>
                        </tr>`;
                      })
                      .join("")
                  : `<tr><td colspan="6"><div class="empty">조건에 맞는 대상이 없습니다.</div></td></tr>`
              }
            </tbody>
          </table>
        </div>
        <div class="panel panel-pad detail">
          ${
            selected
              ? `
            <div class="dh">
              <div>
                <h3>${esc(selected.name)}</h3>
                <div class="meta">${esc(selected.empId)} · ${esc(S.siteName(selected.siteId))}</div>
              </div>
              <span class="badge ${S.statusClass(selected.mapped ? selected.examStatus : "확인 필요")}">${esc(selected.mapped ? selected.examStatus : "미매핑")}</span>
            </div>
            <div class="section-title">부서 매핑</div>
            <div class="form-grid">
              <div class="field">
                <label>사업장</label>
                <select id="map-site">
                  ${S.COMPANY.sites
                    .map(
                      (s) =>
                        `<option value="${s.id}" ${selected.siteId === s.id ? "selected" : ""}>${esc(s.name)}</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div class="field">
                <label>부서</label>
                <select id="map-org">
                  <option value="">(미매핑)</option>
                  ${S.COMPANY.orgs
                    .map(
                      (o) =>
                        `<option value="${esc(o)}" ${selected.org === o ? "selected" : ""}>${esc(o)}</option>`
                    )
                    .join("")}
                </select>
              </div>
              <div class="field">
                <label>직무</label>
                <input id="map-job" value="${esc(selected.job || "")}" />
              </div>
              <div class="field">
                <label>최근 특수검진일</label>
                <input type="date" id="map-last" value="${esc(selected.lastSpecialExam || "")}" />
              </div>
            </div>
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn primary" id="btn-save-map" data-emp="${selected.id}">매핑·검진일 저장</button>
            </div>
            <div class="section-title">계산 결과</div>
            <div class="kv">
              <div class="kv-row"><div class="k">상속 인자</div><div class="v">${esc(selected.hazardNames.join(" · ") || "없음")}</div></div>
              <div class="kv-row"><div class="k">적용 주기</div><div class="v">${selected.cycleMonths ? selected.cycleMonths + "개월 (" + esc(selected.driverHazard || "") + ")" : "—"}</div></div>
              <div class="kv-row"><div class="k">다음 검진</div><div class="v">${esc(selected.nextExamDate || "—")}</div></div>
            </div>
            <div class="formula">${esc(selected.basis)}</div>
          `
              : `<div class="empty">임직원을 선택하세요</div>`
          }
        </div>
      </div>
    `;
  }

  function renderBoard(state) {
    const cols = [
      { key: "미배정", title: "미배정" },
      { key: "진행 중", title: "진행 중" },
      { key: "기한 초과", title: "기한 초과" },
      { key: "종결", title: "종결" },
    ];
    const siteFilter = (x) => state.siteId === "all" || x.siteId === state.siteId;
    return `
      <div class="page-head">
        <div>
          <h1>조치 업무보드</h1>
          <p>상태별 칸반으로 배분·지연을 빠르게 파악합니다.</p>
        </div>
        <div class="page-actions">
          <button class="btn" data-go="cases">목록으로</button>
        </div>
      </div>
      <div class="board">
        ${cols
          .map((col) => {
            const items = state.cases.filter(siteFilter).filter((c) => c.status === col.key);
            return `<div class="col">
              <h4>${esc(col.title)} <span class="badge neutral">${items.length}</span></h4>
              ${items
                .map(
                  (c) => `<div class="card-task" data-open-case="${c.id}">
                  <div class="t">${esc(c.name)}</div>
                  <div class="m">${esc(c.type)} · ${esc(c.ownerName || "미배정")}</div>
                  <div class="m">기한 ${esc(c.dueDate || "—")}</div>
                </div>`
                )
                .join("") || `<div class="empty">없음</div>`}
            </div>`;
          })
          .join("")}
      </div>
    `;
  }

  function renderCaseDetail(state) {
    const c =
      state.cases.find((x) => x.id === state.selectedCaseId) ||
      state.cases.find((x) => x.status !== "종결") ||
      state.cases[0];
    if (!c) {
      return `<div class="empty">케이스가 없습니다. 유소견자에서 사후관리를 생성하세요.
        <div style="margin-top:12px"><button class="btn primary" data-go="findings">유소견자 관리</button></div></div>`;
    }
    const tab = detailTab;
    return `
      <div class="page-head">
        <div>
          <h1>${esc(c.name)} · 사후관리 상세</h1>
          <p>${esc(c.caseNo)} · ${esc(c.type)} · ${esc(S.siteName(c.siteId))} ${esc(c.org)}</p>
        </div>
        <div class="page-actions">
          <button class="btn" data-go="cases">목록</button>
          ${
            c.status !== "종결"
              ? `<button class="btn ok" id="btn-close-case" data-case="${c.id}">종결</button>`
              : `<button class="btn primary" data-go="report">보고서 반영</button>`
          }
        </div>
      </div>
      <div class="case-hero panel panel-pad">
        <div>
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
            <span class="badge ${S.statusClass(c.status)}">${esc(c.status)}</span>
            <span class="badge info">진행 ${c.progress}%</span>
          </div>
          <div class="kv">
            <div class="kv-row"><div class="k">담당</div><div class="v">${esc(c.ownerName || "미배정")}</div></div>
            <div class="kv-row"><div class="k">기한</div><div class="v">${esc(c.dueDate || "—")}</div></div>
            <div class="kv-row"><div class="k">소견</div><div class="v">${esc(c.summary)}</div></div>
            ${c.closedAt ? `<div class="kv-row"><div class="k">종결</div><div class="v">${esc(c.closedAt)} · ${esc(c.closedBy)}</div></div>` : ""}
          </div>
        </div>
        <div style="min-width:180px">
          <div class="section-title" style="margin-top:0">진행률</div>
          <div class="progress" style="height:10px"><i style="width:${c.progress}%"></i></div>
          <p style="margin-top:8px;color:var(--muted);font-size:12px">조치 ${c.actions.filter((a) => a.done).length}/${c.actions.length} · 상담 ${c.consults.length} · 증빙 ${c.evidence.length}</p>
        </div>
      </div>
      <div class="panel panel-pad">
        <div class="tabs">
          <button class="tab ${tab === "actions" ? "on" : ""}" data-dtab="actions">상담·조치</button>
          <button class="tab ${tab === "evidence" ? "on" : ""}" data-dtab="evidence">증빙</button>
          <button class="tab ${tab === "close" ? "on" : ""}" data-dtab="close">종결 조건</button>
        </div>
        ${tab === "actions" ? renderActionTab(c) : ""}
        ${tab === "evidence" ? renderEvidenceTab(c) : ""}
        ${tab === "close" ? renderCloseTab(c) : ""}
      </div>
    `;
  }

  function renderActionTab(c) {
    return `
      <div class="grid-2">
        <div>
          <div class="section-title" style="margin-top:0">체크리스트</div>
          <div class="check-list">
            ${c.actions
              .map(
                (a) => `<label class="check-item ${a.done ? "done" : ""}">
                <input type="checkbox" data-toggle-action="${c.id}" data-action="${a.id}" ${a.done ? "checked" : ""} ${c.status === "종결" ? "disabled" : ""} />
                <span>${esc(a.title)}</span>
              </label>`
              )
              .join("")}
          </div>
          <div class="section-title">상담 이력</div>
          ${
            c.consults.length
              ? c.consults
                  .map(
                    (cs) => `<div class="panel panel-pad" style="margin-bottom:8px;box-shadow:none">
                    <div class="name">${esc(cs.date)} · ${esc(cs.counselor)} · ${esc(cs.channel)}</div>
                    <div class="sub" style="margin-top:4px">${esc(cs.type)}</div>
                    <p style="margin-top:8px;font-size:12.5px">${esc(cs.note)}</p>
                    <p style="margin-top:4px;font-size:12px;color:var(--muted)">후속: ${esc(cs.plan)}</p>
                  </div>`
                  )
                  .join("")
              : `<div class="empty">상담 이력이 없습니다.</div>`
          }
        </div>
        <div>
          <div class="section-title" style="margin-top:0">상담일지 작성</div>
          ${
            c.status === "종결"
              ? `<div class="empty">종결된 케이스입니다.</div>`
              : `<div class="form-grid">
                <div class="field"><label>상담유형</label>
                  <select id="cs-type">
                    <option>건강진단 사후상담</option>
                    <option>생활습관 상담</option>
                    <option>작업관리 상담</option>
                  </select>
                </div>
                <div class="field"><label>채널</label>
                  <select id="cs-channel"><option>대면</option><option>전화</option><option>화상</option></select>
                </div>
                <div class="field"><label>상담내용</label>
                  <textarea id="cs-note" placeholder="상담 요지, 안내 내용"></textarea>
                </div>
                <div class="field"><label>후속 계획</label>
                  <textarea id="cs-plan" placeholder="재상담·진료권고 등"></textarea>
                </div>
                <button class="btn primary" id="btn-add-consult" data-case="${c.id}">상담일지 저장</button>
              </div>`
          }
        </div>
      </div>
    `;
  }

  function renderEvidenceTab(c) {
    return `
      <div class="section-title" style="margin-top:0">증빙 보관</div>
      <p style="color:var(--muted);margin-bottom:10px;font-size:12.5px">종결 전 상담일지·안내문·교육이수 등 법정·내부 증빙을 첨부합니다.</p>
      ${
        c.status !== "종결"
          ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
              <button class="btn primary" data-add-ev="${c.id}" data-title="상담일지_${c.name}.pdf">상담일지 첨부</button>
              <button class="btn" data-add-ev="${c.id}" data-title="조치안내문_${c.name}.pdf">안내문 첨부</button>
              <button class="btn" data-add-ev="${c.id}" data-title="교육이수증_${c.name}.pdf">교육증빙 첨부</button>
            </div>`
          : ""
      }
      ${
        c.evidence.length
          ? `<table class="data"><thead><tr><th>파일</th><th>등록</th><th>등록자</th></tr></thead><tbody>
            ${c.evidence
              .map(
                (e) => `<tr><td class="name">${esc(e.title)}</td><td>${esc(e.at)}</td><td>${esc(e.by)}</td></tr>`
              )
              .join("")}
          </tbody></table>`
          : `<div class="empty">첨부된 증빙이 없습니다.</div>`
      }
    `;
  }

  function renderCloseTab(c) {
    const allDone = c.actions.every((a) => a.done);
    const hasEv = c.evidence.length > 0;
    const ok = allDone && hasEv && c.ownerId && c.dueDate;
    return `
      <div class="section-title" style="margin-top:0">종결 조건 체크</div>
      <div class="check-list">
        <div class="check-item ${c.ownerId ? "done" : ""}"><span>담당자 배정 ${c.ownerId ? "✓" : "—"}</span></div>
        <div class="check-item ${c.dueDate ? "done" : ""}"><span>조치기한 설정 ${c.dueDate ? "✓" : "—"}</span></div>
        <div class="check-item ${allDone ? "done" : ""}"><span>필수 조치 완료 ${allDone ? "✓" : "—"}</span></div>
        <div class="check-item ${hasEv ? "done" : ""}"><span>증빙 첨부 ${hasEv ? "✓" : "—"}</span></div>
      </div>
      <div style="margin-top:14px">
        ${
          c.status === "종결"
            ? `<div class="intent-banner" style="margin:0"><div><strong>종결 완료</strong><span>${esc(c.closedAt)} · ${esc(c.closedBy)} · 보고서에서 실적으로 집계됩니다.</span></div></div>`
            : `<button class="btn ok" id="btn-close-case" data-case="${c.id}" ${ok ? "" : ""}>조건 확인 후 종결</button>
               <p style="margin-top:8px;color:var(--muted);font-size:12px">미충족 시 안내 토스트가 표시됩니다.</p>`
        }
      </div>
    `;
  }

  function renderReport(state) {
    const k = S.kpis(state);
    const latest = state.reports[0];
    const siteFilter = (x) => state.siteId === "all" || x.siteId === state.siteId;
    const rows = state.cases.filter(siteFilter);
    const emps = S.enrichedEmployees(state).filter(siteFilter);
    return `
      ${renderAdminBar(state)}
      <div class="page-head">
        <div>
          <h1>보고서·증빙센터</h1>
          <p>사후관리 이행과 특수검진 기한을 한 보고서로 묶어 제출합니다.</p>
        </div>
        <div class="page-actions">
          <button class="btn primary" id="btn-gen-report">월간보고서 생성</button>
        </div>
      </div>
      <div class="report-sheet">
        <h2>${latest ? esc(latest.title) : "2026년 7월 사후관리·특수검진 현황 (미리보기)"}</h2>
        <div class="meta-line">${esc(S.COMPANY.name)} · ${esc(S.siteName(state.siteId))} · 작성 ${latest ? esc(latest.createdAt) : "미생성"} · 작성자 김보건</div>
        <div class="metric-row">
          <div class="metric"><div class="l">관리 케이스</div><div class="v">${latest ? latest.metrics.cases : rows.length}</div></div>
          <div class="metric"><div class="l">종결</div><div class="v">${latest ? latest.metrics.closed : k.closed}</div></div>
          <div class="metric"><div class="l">조치 기한초과</div><div class="v">${latest ? latest.metrics.overdue : k.overdue}</div></div>
          <div class="metric"><div class="l">특수검진 초과</div><div class="v">${latest && latest.metrics.specialOverdue != null ? latest.metrics.specialOverdue : k.specialOverdue}</div></div>
        </div>
        <table class="data">
          <thead><tr><th>임직원</th><th>유형</th><th>담당</th><th>기한</th><th>상태</th><th>증빙</th></tr></thead>
          <tbody>
            ${rows
              .map(
                (c) => `<tr>
                <td class="name">${isExec(state) ? "익명처리" : esc(c.name)}</td>
                <td>${esc(c.type)}</td>
                <td>${esc(c.ownerName || "—")}</td>
                <td>${esc(c.dueDate || "—")}</td>
                <td><span class="badge ${S.statusClass(c.status)}">${esc(c.status)}</span></td>
                <td>${c.evidence.length}건</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <div class="section-title">특수검진 일정 요약</div>
        <table class="data">
          <thead><tr><th>임직원</th><th>부서</th><th>유해인자</th><th>다음검진</th><th>상태</th></tr></thead>
          <tbody>
            ${emps
              .filter((e) => e.mapped)
              .map(
                (e) => `<tr>
                <td class="name">${isExec(state) ? "익명처리" : esc(e.name)}</td>
                <td>${esc(e.org)}</td>
                <td>${esc(e.hazardNames.join(" · ") || "—")}</td>
                <td>${esc(e.nextExamDate || "—")}</td>
                <td><span class="badge ${S.statusClass(e.examStatus)}">${esc(e.examStatus)}</span></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <p style="margin-top:14px;color:var(--muted);font-size:12.5px">
          경영진 권한으로 보면 개인 식별·상세 소견은 마스킹되고 집계·이행률만 남습니다.
        </p>
      </div>
    `;
  }

  function showToast(state) {
    const old = $(".toast");
    if (old) old.remove();
    if (!state.toast) return;
    if (Date.now() - state.toast.at > 5000) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = state.toast.msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function bindGlobal(state) {
    $$("[data-go]").forEach((btn) =>
      btn.addEventListener("click", () => S.setView(btn.dataset.go))
    );
    $$("[data-demo-step]").forEach((btn) =>
      btn.addEventListener("click", () => S.setDemoStep(Number(btn.dataset.demoStep)))
    );
    $$("[data-open-case]").forEach((btn) =>
      btn.addEventListener("click", () => {
        S.setView("case-detail", { caseId: btn.dataset.openCase });
        detailTab = "actions";
      })
    );
    $$("[data-select-finding]").forEach((tr) =>
      tr.addEventListener("click", () => {
        S.update((s) => {
          s.selectedFindingId = tr.dataset.selectFinding;
        });
      })
    );
    $$("[data-select-case]").forEach((tr) =>
      tr.addEventListener("click", () => {
        S.update((s) => {
          s.selectedCaseId = tr.dataset.selectCase;
        });
      })
    );
    $$("[data-select-org]").forEach((tr) =>
      tr.addEventListener("click", () => {
        S.update((s) => {
          s.selectedOrgHazardId = tr.dataset.selectOrg;
        });
      })
    );
    $$("[data-select-emp]").forEach((el) =>
      el.addEventListener("click", () => {
        if (el.dataset.selectEmp) {
          S.setView("special", { empId: el.dataset.selectEmp });
        }
      })
    );
    $$("[data-sf]").forEach((btn) =>
      btn.addEventListener("click", () => {
        specialFilter = btn.dataset.sf;
        render();
      })
    );
    $$(".f-check").forEach((inp) =>
      inp.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = inp.dataset.fid;
        if (inp.checked) {
          if (selectedFindingIds.indexOf(id) < 0) selectedFindingIds.push(id);
        } else {
          selectedFindingIds = selectedFindingIds.filter((x) => x !== id);
        }
        render();
      })
    );
    $$(".c-check").forEach((inp) =>
      inp.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = inp.dataset.cid;
        if (inp.checked) {
          if (selectedCaseIds.indexOf(id) < 0) selectedCaseIds.push(id);
        } else {
          selectedCaseIds = selectedCaseIds.filter((x) => x !== id);
        }
        render();
      })
    );
    $$(".hazard-chip").forEach((lab) =>
      lab.addEventListener("click", (e) => {
        e.preventDefault();
        lab.classList.toggle("on");
        const inp = lab.querySelector("input");
        if (inp) inp.checked = lab.classList.contains("on");
      })
    );
    $$("[data-ff]").forEach((btn) =>
      btn.addEventListener("click", () => {
        findingFilter = btn.dataset.ff;
        render();
      })
    );
    $$("[data-cf]").forEach((btn) =>
      btn.addEventListener("click", () => {
        caseFilter = btn.dataset.cf;
        render();
      })
    );
    $$("[data-dtab]").forEach((btn) =>
      btn.addEventListener("click", () => {
        detailTab = btn.dataset.dtab;
        const stepMap = { actions: 4, evidence: 5, close: 6 };
        if (stepMap[detailTab] != null) {
          S.update((s) => {
            s.demoStep = Math.max(s.demoStep, stepMap[detailTab]);
          });
        } else render();
      })
    );
    $$("[data-toggle-action]").forEach((inp) =>
      inp.addEventListener("change", () => {
        S.toggleAction(inp.dataset.toggleAction, inp.dataset.action);
      })
    );
    $$("[data-add-ev]").forEach((btn) =>
      btn.addEventListener("click", () => {
        S.addEvidence(btn.dataset.addEv, btn.dataset.title);
        detailTab = "evidence";
      })
    );

    const search = $("#search-q");
    if (search) {
      search.addEventListener("input", () => {
        searchQ = search.value;
      });
      search.addEventListener("keydown", (e) => {
        if (e.key === "Enter") render();
      });
    }

    const selFile = $("#btn-select-file");
    if (selFile) selFile.addEventListener("click", () => S.runUpload("select"));
    const val = $("#btn-validate");
    if (val) val.addEventListener("click", () => S.runUpload("validate"));
    const reg = $("#btn-register");
    if (reg) reg.addEventListener("click", () => S.runUpload("register"));

    const create = $("#btn-create-case");
    if (create)
      create.addEventListener("click", () => {
        S.createCaseFromFinding(create.dataset.finding);
        S.setView("cases");
        S.toast("사후관리 케이스가 생성되었습니다. 담당·기한을 배정하세요.");
      });
    const createAssign = $("#btn-create-assign");
    if (createAssign)
      createAssign.addEventListener("click", () => {
        S.createCaseFromFinding(createAssign.dataset.finding, {
          ownerId: "u-kim",
          ownerName: "김보건",
          dueDate: S.addDays(S.today(), 14),
          goAssign: true,
        });
        S.toast("케이스 생성 및 김보건·2주 기한으로 배정했습니다.");
      });

    const assign = $("#btn-assign");
    if (assign)
      assign.addEventListener("click", () => {
        S.assignCase(assign.dataset.case, $("#assign-owner").value, $("#assign-due").value);
        S.toast("담당자·기한이 저장되었습니다.");
      });

    const addCs = $("#btn-add-consult");
    if (addCs)
      addCs.addEventListener("click", () => {
        S.addConsult(addCs.dataset.case, {
          type: $("#cs-type").value,
          channel: $("#cs-channel").value,
          note: $("#cs-note").value || "건강진단 사후상담 실시. 관리 목표 합의.",
          plan: $("#cs-plan").value || "2주 후 경과 확인",
        });
        detailTab = "actions";
        S.toast("상담일지가 저장되었습니다.");
      });

    const closeBtn = $("#btn-close-case");
    if (closeBtn)
      closeBtn.addEventListener("click", () => {
        S.closeCase(closeBtn.dataset.case);
        detailTab = "close";
      });

    const gen = $("#btn-gen-report");
    if (gen) gen.addEventListener("click", () => S.generateReport());

    const bulkCreate = $("#btn-bulk-create");
    if (bulkCreate)
      bulkCreate.addEventListener("click", () => {
        const ids =
          selectedFindingIds.length > 0
            ? selectedFindingIds.slice()
            : state.findings.filter((f) => f.needFollowup && !f.caseId).map((f) => f.id);
        selectedFindingIds = [];
        S.bulkCreateFromFindings(ids);
      });
    const bulkCreateSel = $("#btn-bulk-create-sel");
    if (bulkCreateSel)
      bulkCreateSel.addEventListener("click", () => {
        const ids = selectedFindingIds.slice();
        selectedFindingIds = [];
        S.bulkCreateFromFindings(ids);
      });
    const clearF = $("#btn-clear-findings");
    if (clearF)
      clearF.addEventListener("click", () => {
        selectedFindingIds = [];
        render();
      });
    const selAllF = $("#btn-select-all-findings");
    if (selAllF)
      selAllF.addEventListener("click", () => {
        selectedFindingIds = filteredFindings(state)
          .filter((f) => f.needFollowup && !f.caseId)
          .map((f) => f.id);
        render();
      });

    const bulkAssign = $("#btn-bulk-assign");
    if (bulkAssign)
      bulkAssign.addEventListener("click", () => {
        if (!selectedCaseIds.length) {
          S.toast("배정할 케이스를 선택하세요.");
          return;
        }
        const owner = $("#bulk-owner").value;
        const due = $("#bulk-due").value;
        const ids = selectedCaseIds.slice();
        selectedCaseIds = [];
        S.bulkAssignCases(ids, owner, due);
      });
    const clearC = $("#btn-clear-cases");
    if (clearC)
      clearC.addEventListener("click", () => {
        selectedCaseIds = [];
        render();
      });
    const selUn = $("#btn-select-unassigned");
    if (selUn)
      selUn.addEventListener("click", () => {
        selectedCaseIds = filteredCases(state)
          .filter((c) => c.status === "미배정" || c.status === "기한 초과")
          .map((c) => c.id);
        caseFilter = "all";
        render();
      });

    const saveOrg = $("#btn-save-org-hazards");
    if (saveOrg)
      saveOrg.addEventListener("click", () => {
        const ids = $$("#hazard-edit .hazard-chip.on input").map((i) => i.dataset.hid);
        S.setOrgHazards(saveOrg.dataset.org, ids);
      });
    const recalc = $("#btn-recalc-special");
    if (recalc) recalc.addEventListener("click", () => S.recalculateAllSpecial());

    const saveMap = $("#btn-save-map");
    if (saveMap)
      saveMap.addEventListener("click", () => {
        const empId = saveMap.dataset.emp;
        S.mapEmployeeToOrg(empId, $("#map-site").value, $("#map-org").value, $("#map-job").value);
        S.setLastSpecialExam(empId, $("#map-last").value || null);
        S.setView("special", { empId });
      });

    const bulkAction = $("[data-action='bulk-create-findings']");
    if (bulkAction)
      bulkAction.addEventListener("click", () => {
        if (isExec(state)) return;
        const ids = state.findings
          .filter(
            (f) =>
              (state.siteId === "all" || f.siteId === state.siteId) &&
              f.needFollowup &&
              !f.caseId
          )
          .map((f) => f.id);
        selectedFindingIds = [];
        selectedCaseIds = [];
        S.bulkCreateFromFindings(ids);
      });

    const recalcAction = $("[data-action='recalc-special']");
    if (recalcAction)
      recalcAction.addEventListener("click", () => {
        if (isExec(state)) return;
        S.recalculateAllSpecial();
      });
  }

  function boot() {
    $("#site-select").addEventListener("change", (e) => S.setSite(e.target.value));
    $("#role-select").addEventListener("change", (e) => S.setRole(e.target.value));
    $("#btn-reset").addEventListener("click", () => {
      searchQ = "";
      findingFilter = "need";
      caseFilter = "all";
      specialFilter = "alert";
      selectedFindingIds = [];
      selectedCaseIds = [];
      detailTab = "actions";
      S.reset();
      S.toast("시연 데이터가 초기화되었습니다.");
    });
    $("#btn-guided").addEventListener("click", () => {
      detailTab = "actions";
      selectedFindingIds = [];
      selectedCaseIds = [];
      S.runGuidedDemo();
    });
    $$(".nav-item[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.classList.contains("disabled")) return;
        S.setView(btn.dataset.view);
      });
    });
    window.addEventListener("ohs-store", render);
    render();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
