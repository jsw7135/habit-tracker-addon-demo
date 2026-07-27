/**
 * 옴니케어 산업보건관리 · 코어 사후관리 목업 공유 상태
 * localStorage: omnicare_ohs_core_v2
 *
 * 핵심 흐름: 결과등록 → 유소견분류 → 사후관리생성 → 담당·기한배정
 *            → 상담·조치 → 증빙 → 종결 → 보고서
 * 건강진단 확장: 부서별 유해인자 → 임직원 부서매핑 → 다음 특수검진일
 */
(function (global) {
  const KEY = "omnicare_ohs_core_v2";
  const LEGACY = ["omnicare_ohs_core_v1"];

  const STEPS = [
    { id: "upload", label: "결과 등록", view: "upload" },
    { id: "classify", label: "유소견자 분류", view: "findings" },
    { id: "create", label: "사후관리 생성", view: "findings" },
    { id: "assign", label: "담당·기한 배정", view: "cases" },
    { id: "action", label: "상담·조치", view: "case-detail" },
    { id: "evidence", label: "증빙", view: "case-detail" },
    { id: "close", label: "종결", view: "case-detail" },
    { id: "report", label: "보고서", view: "report" },
  ];

  const COMPANY = {
    id: "hanbit",
    name: "한빛전자",
    sites: [
      { id: "seoul", name: "서울본사" },
      { id: "pyeongtaek", name: "평택사업장" },
      { id: "gumi", name: "구미사업장" },
    ],
    orgs: ["생산1팀", "생산2팀", "품질관리팀", "연구소"],
  };

  const HAZARDS = [
    { id: "noise", name: "소음", cycleMonths: 12, unit: "dB", note: "청력검사 중심" },
    { id: "solvent", name: "유기용제", cycleMonths: 12, unit: "ppm", note: "혈액·간·신경" },
    { id: "dust", name: "분진", cycleMonths: 12, unit: "mg/m³", note: "호흡기·흉부촬영" },
    { id: "heavy", name: "중금속", cycleMonths: 6, unit: "µg/L", note: "고노출 시 6개월" },
  ];

  const USERS = {
    healthMgr: { id: "u-kim", name: "김보건", role: "보건관리자", roleKey: "health" },
    doctor: { id: "u-lee", name: "이산업", role: "산업보건의", roleKey: "doctor" },
    nurse: { id: "u-park", name: "박간호", role: "상담간호사", roleKey: "nurse" },
    exec: { id: "u-exec", name: "최경영", role: "경영진", roleKey: "exec" },
  };

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function addDays(iso, n) {
    const d = new Date(iso + "T12:00:00");
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function addMonths(iso, months) {
    const d = new Date(iso + "T12:00:00");
    d.setMonth(d.getMonth() + months);
    return d.toISOString().slice(0, 10);
  }

  function daysBetween(a, b) {
    const da = new Date(a + "T12:00:00");
    const db = new Date(b + "T12:00:00");
    return Math.round((db - da) / 86400000);
  }

  function hazardById(id) {
    return HAZARDS.find((h) => h.id === id);
  }

  function defaultOrgHazards() {
    return [
      {
        id: "oh-1",
        siteId: "pyeongtaek",
        org: "생산1팀",
        process: "조립라인 A",
        hazardIds: ["noise", "solvent"],
        workers: 42,
        updatedAt: "2026-07-20",
      },
      {
        id: "oh-2",
        siteId: "gumi",
        org: "생산2팀",
        process: "프레스·도장",
        hazardIds: ["noise", "dust", "solvent"],
        workers: 58,
        updatedAt: "2026-07-18",
      },
      {
        id: "oh-3",
        siteId: "seoul",
        org: "연구소",
        process: "분석실",
        hazardIds: ["solvent", "heavy"],
        workers: 24,
        updatedAt: "2026-07-15",
      },
      {
        id: "oh-4",
        siteId: "seoul",
        org: "품질관리팀",
        process: "검사·시료",
        hazardIds: ["solvent"],
        workers: 18,
        updatedAt: "2026-07-10",
      },
    ];
  }

  function defaultEmployees() {
    return [
      {
        id: "e1",
        empId: "HB-1024",
        name: "박민수",
        siteId: "pyeongtaek",
        org: "생산1팀",
        job: "조립원",
        lastSpecialExam: "2025-09-10",
        mapped: true,
      },
      {
        id: "e2",
        empId: "HB-1188",
        name: "최지영",
        siteId: "seoul",
        org: "연구소",
        job: "연구원",
        lastSpecialExam: "2026-01-20",
        mapped: true,
      },
      {
        id: "e3",
        empId: "HB-1302",
        name: "정현우",
        siteId: "gumi",
        org: "생산2팀",
        job: "도장원",
        lastSpecialExam: "2025-06-18",
        mapped: true,
      },
      {
        id: "e4",
        empId: "HB-1411",
        name: "윤서진",
        siteId: "seoul",
        org: "품질관리팀",
        job: "품질검사",
        lastSpecialExam: "2025-12-05",
        mapped: true,
      },
      {
        id: "e5",
        empId: "HB-1508",
        name: "한도윤",
        siteId: "pyeongtaek",
        org: "",
        job: "신규배치 예정",
        lastSpecialExam: null,
        mapped: false,
      },
      {
        id: "e6",
        empId: "HB-1620",
        name: "오세린",
        siteId: "gumi",
        org: "생산2팀",
        job: "프레스원",
        lastSpecialExam: "2026-05-02",
        mapped: true,
      },
    ];
  }

  function enrichEmployee(emp, orgHazards) {
    const map = orgHazards.find((o) => o.org === emp.org && o.siteId === emp.siteId);
    const hazardIds = map && emp.mapped && emp.org ? map.hazardIds.slice() : [];
    const hazards = hazardIds.map(hazardById).filter(Boolean);
    let nextExamDate = null;
    let cycleMonths = null;
    let driverHazard = null;
    let basis = "부서 미매핑 또는 유해인자 없음";
    let examStatus = "해당없음";

    if (hazards.length && emp.lastSpecialExam) {
      const shortest = hazards.reduce((a, b) => (a.cycleMonths <= b.cycleMonths ? a : b));
      cycleMonths = shortest.cycleMonths;
      driverHazard = shortest.name;
      nextExamDate = addMonths(emp.lastSpecialExam, cycleMonths);
      basis =
        "최근 특수검진 " +
        emp.lastSpecialExam +
        " + " +
        driverHazard +
        " " +
        cycleMonths +
        "개월(부서 유해인자 중 최단주기)";
      const left = daysBetween(today(), nextExamDate);
      if (left < 0) examStatus = "기한 초과";
      else if (left <= 7) examStatus = "7일 내 임박";
      else if (left <= 30) examStatus = "30일 내 예정";
      else examStatus = "예정";
    } else if (hazards.length && !emp.lastSpecialExam) {
      examStatus = "확인 필요";
      basis = "유해인자 노출 대상이나 최근 검진일 없음 · 배치 전/첫 정기 일정 확인";
    }

    return Object.assign({}, emp, {
      hazardIds,
      hazardNames: hazards.map((h) => h.name),
      nextExamDate,
      cycleMonths,
      driverHazard,
      basis,
      examStatus,
    });
  }

  function defaultState() {
    const orgHazards = defaultOrgHazards();
    return {
      version: 2,
      role: "health",
      siteId: "all",
      view: "dashboard",
      selectedFindingId: null,
      selectedCaseId: null,
      selectedOrgHazardId: "oh-1",
      selectedEmpId: "e1",
      demoStep: 0,
      toast: null,
      selectedCaseIds: [],
      upload: {
        phase: "idle",
        fileName: null,
        institution: "서울메디체크",
        examType: "종합검진",
        period: "2026-06-01 ~ 2026-06-30",
        total: 0,
        ok: 0,
        warn: 0,
        error: 0,
        registeredAt: null,
      },
      orgHazards,
      employees: defaultEmployees(),
      findings: [
        {
          id: "f1",
          empId: "HB-1024",
          name: "박민수",
          siteId: "pyeongtaek",
          org: "생산1팀",
          examDate: "2026-06-12",
          examType: "종합검진",
          grade: "D",
          findings: "고혈압 의심, 혈당 경계",
          yoy: "악화",
          priority: "고위험",
          needFollowup: true,
          caseId: null,
          status: "사후관리 미생성",
        },
        {
          id: "f2",
          empId: "HB-1188",
          name: "최지영",
          siteId: "seoul",
          org: "연구소",
          examDate: "2026-06-14",
          examType: "종합검진",
          grade: "C",
          findings: "이상지질혈증, BMI 과체중",
          yoy: "유지",
          priority: "일반",
          needFollowup: true,
          caseId: null,
          status: "사후관리 미생성",
        },
        {
          id: "f3",
          empId: "HB-1302",
          name: "정현우",
          siteId: "gumi",
          org: "생산2팀",
          examDate: "2026-06-18",
          examType: "특수검진",
          grade: "C",
          findings: "소음 관련 청력 저하 의심",
          yoy: "신규",
          priority: "우선확인",
          needFollowup: true,
          caseId: "c-seed-1",
          status: "사후관리 진행중",
        },
        {
          id: "f4",
          empId: "HB-1411",
          name: "윤서진",
          siteId: "seoul",
          org: "품질관리팀",
          examDate: "2026-06-20",
          examType: "종합검진",
          grade: "C",
          findings: "간기능 경도 이상",
          yoy: "개선",
          priority: "일반",
          needFollowup: false,
          caseId: null,
          status: "제외 검토",
        },
      ],
      cases: [
        {
          id: "c-seed-1",
          findingId: "f3",
          caseNo: "AC-2026-0041",
          empId: "HB-1302",
          name: "정현우",
          siteId: "gumi",
          org: "생산2팀",
          type: "보호구·작업관리",
          summary: "청력 저하 의심 · 소음 공정",
          ownerId: "u-kim",
          ownerName: "김보건",
          dueDate: addDays(today(), -3),
          startDate: "2026-06-22",
          status: "기한 초과",
          progress: 40,
          actions: [
            { id: "a1", title: "소음 보호구 지급 확인", done: true },
            { id: "a2", title: "작업환경 재측정 요청", done: false },
            { id: "a3", title: "보건교육 이수", done: false },
          ],
          consults: [],
          evidence: [],
          closedAt: null,
          closedBy: null,
        },
      ],
      reports: [],
      activity: [
        { at: "2026-07-27 09:12", text: "구미사업장 특수검진 결과 3건 오류 검증 대기" },
        { at: "2026-07-26 16:40", text: "정현우 사후관리 기한 초과 알림 발송" },
        { at: "2026-07-26 11:05", text: "월간 사후관리 보고서 초안 생성 가능" },
        { at: "2026-07-25 14:20", text: "생산2팀 유해인자(소음·분진·유기용제) 매핑 갱신" },
      ],
    };
  }

  function load() {
    try {
      let raw = localStorage.getItem(KEY);
      if (!raw) {
        for (let i = 0; i < LEGACY.length; i++) {
          const leg = localStorage.getItem(LEGACY[i]);
          if (leg) {
            localStorage.removeItem(LEGACY[i]);
            break;
          }
        }
        return defaultState();
      }
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return Object.assign({}, base, parsed, {
        findings: parsed.findings || base.findings,
        cases: parsed.cases || base.cases,
        orgHazards: parsed.orgHazards || base.orgHazards,
        employees: parsed.employees || base.employees,
        selectedCaseIds: parsed.selectedCaseIds || [],
      });
    } catch (e) {
      return defaultState();
    }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
    global.dispatchEvent(new CustomEvent("ohs-store", { detail: state }));
  }

  function get() {
    return load();
  }

  function update(mutator) {
    const state = load();
    mutator(state);
    save(state);
    return state;
  }

  function reset() {
    const s = defaultState();
    save(s);
    return s;
  }

  function setRole(roleKey) {
    return update((s) => {
      s.role = roleKey;
    });
  }

  function setSite(siteId) {
    return update((s) => {
      s.siteId = siteId;
    });
  }

  function setView(view, opts) {
    return update((s) => {
      s.view = view;
      if (opts && opts.findingId !== undefined) s.selectedFindingId = opts.findingId;
      if (opts && opts.caseId !== undefined) s.selectedCaseId = opts.caseId;
      if (opts && opts.orgHazardId !== undefined) s.selectedOrgHazardId = opts.orgHazardId;
      if (opts && opts.empId !== undefined) s.selectedEmpId = opts.empId;
    });
  }

  function setDemoStep(idx) {
    return update((s) => {
      s.demoStep = Math.max(0, Math.min(STEPS.length - 1, idx));
      const step = STEPS[s.demoStep];
      s.view = step.view;
      if (step.id === "action" || step.id === "evidence" || step.id === "close") {
        const open = s.cases.find((c) => c.status !== "종결") || s.cases[0];
        if (open) s.selectedCaseId = open.id;
      }
    });
  }

  function toast(msg) {
    return update((s) => {
      s.toast = { msg, at: Date.now() };
    });
  }

  function runUpload(phase) {
    return update((s) => {
      if (phase === "select") {
        s.upload.phase = "mapping";
        s.upload.fileName = "한빛전자_종합검진_2026상반기.xlsx";
        s.upload.total = 248;
        s.upload.ok = 231;
        s.upload.warn = 12;
        s.upload.error = 5;
      } else if (phase === "validate") {
        s.upload.phase = "validated";
      } else if (phase === "register") {
        s.upload.phase = "registered";
        s.upload.registeredAt = today() + " 14:22";
        s.demoStep = Math.max(s.demoStep, 1);
        s.activity.unshift({
          at: today() + " 14:22",
          text: "종합검진 결과 248건 등록 · 유소견 후보 분류 대기",
        });
        s.findings.forEach((f) => {
          if (!f.caseId && f.needFollowup) f.status = "신규 분류";
        });
        s.view = "findings";
      }
    });
  }

  function createCaseFromFinding(findingId, opts) {
    opts = opts || {};
    return update((s) => {
      const f = s.findings.find((x) => x.id === findingId);
      if (!f || f.caseId) return;
      const id = "c-" + Date.now().toString(36);
      const type =
        opts.type ||
        (f.grade === "D" ? "건강상담" : f.examType === "특수검진" ? "보호구·작업관리" : "의료기관 진료 권고");
      const caseObj = {
        id,
        findingId: f.id,
        caseNo: "AC-2026-" + String(40 + s.cases.length + 1).padStart(4, "0"),
        empId: f.empId,
        name: f.name,
        siteId: f.siteId,
        org: f.org,
        type,
        summary: f.findings,
        ownerId: opts.ownerId || null,
        ownerName: opts.ownerName || null,
        dueDate: opts.dueDate || null,
        startDate: today(),
        status: opts.ownerId ? "진행 중" : "미배정",
        progress: 0,
        actions: defaultActions(type),
        consults: [],
        evidence: [],
        closedAt: null,
        closedBy: null,
      };
      s.cases.unshift(caseObj);
      f.caseId = id;
      f.status = caseObj.status === "미배정" ? "사후관리 미배정" : "사후관리 진행중";
      s.selectedCaseId = id;
      s.demoStep = Math.max(s.demoStep, 2);
      s.activity.unshift({
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        text: f.name + " 사후관리 케이스 " + caseObj.caseNo + " 생성",
      });
      if (opts.goAssign) {
        s.view = "cases";
        s.demoStep = Math.max(s.demoStep, 3);
      }
    });
  }

  function defaultActions(type) {
    if (type === "건강상담") {
      return [
        { id: "na1", title: "건강상담 실시", done: false },
        { id: "na2", title: "생활습관 개선 안내", done: false },
        { id: "na3", title: "재검·추적 일정 확인", done: false },
      ];
    }
    if (type === "보호구·작업관리") {
      return [
        { id: "na1", title: "보호구 지급·착용 확인", done: false },
        { id: "na2", title: "작업환경 조치", done: false },
        { id: "na3", title: "보건교육 이수", done: false },
      ];
    }
    return [
      { id: "na1", title: "의료기관 진료 권고 안내", done: false },
      { id: "na2", title: "진료 결과 회신 확인", done: false },
      { id: "na3", title: "상담일지 작성", done: false },
    ];
  }

  function assignCase(caseId, ownerId, dueDate) {
    return update((s) => {
      const c = s.cases.find((x) => x.id === caseId);
      if (!c) return;
      const owner = Object.values(USERS).find((u) => u.id === ownerId);
      c.ownerId = ownerId;
      c.ownerName = owner ? owner.name : "미지정";
      c.dueDate = dueDate;
      if (c.status === "미배정" || c.status === "기한 초과") {
        const overdue = dueDate && dueDate < today();
        c.status = overdue ? "기한 초과" : "진행 중";
      }
      const f = s.findings.find((x) => x.id === c.findingId);
      if (f) f.status = "사후관리 진행중";
      s.demoStep = Math.max(s.demoStep, 3);
      s.activity.unshift({
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        text: c.name + " 담당 " + c.ownerName + " · 기한 " + dueDate + " 배정",
      });
    });
  }

  function bulkAssignCases(caseIds, ownerId, dueDate) {
    return update((s) => {
      const owner = Object.values(USERS).find((u) => u.id === ownerId);
      let n = 0;
      (caseIds || []).forEach((id) => {
        const c = s.cases.find((x) => x.id === id);
        if (!c || c.status === "종결") return;
        c.ownerId = ownerId;
        c.ownerName = owner ? owner.name : "미지정";
        c.dueDate = dueDate;
        if (c.status === "미배정" || c.status === "기한 초과") {
          c.status = dueDate && dueDate < today() ? "기한 초과" : "진행 중";
        }
        const f = s.findings.find((x) => x.id === c.findingId);
        if (f) f.status = "사후관리 진행중";
        n++;
      });
      s.selectedCaseIds = [];
      s.demoStep = Math.max(s.demoStep, 3);
      s.activity.unshift({
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        text: "일괄 배정 " + n + "건 · " + (owner ? owner.name : "") + " · 기한 " + dueDate,
      });
      s.toast = { msg: n + "건 담당·기한을 일괄 배정했습니다.", at: Date.now() };
    });
  }

  function bulkCreateFromFindings(findingIds) {
    return update((s) => {
      let n = 0;
      (findingIds || []).forEach((fid) => {
        const f = s.findings.find((x) => x.id === fid);
        if (!f || f.caseId || !f.needFollowup) return;
        const id = "c-" + Date.now().toString(36) + n;
        const type = f.grade === "D" ? "건강상담" : "의료기관 진료 권고";
        s.cases.unshift({
          id,
          findingId: f.id,
          caseNo: "AC-2026-" + String(40 + s.cases.length + 1).padStart(4, "0"),
          empId: f.empId,
          name: f.name,
          siteId: f.siteId,
          org: f.org,
          type,
          summary: f.findings,
          ownerId: null,
          ownerName: null,
          dueDate: null,
          startDate: today(),
          status: "미배정",
          progress: 0,
          actions: defaultActions(type),
          consults: [],
          evidence: [],
          closedAt: null,
          closedBy: null,
        });
        f.caseId = id;
        f.status = "사후관리 미배정";
        n++;
      });
      s.view = "cases";
      s.demoStep = Math.max(s.demoStep, 2);
      s.toast = { msg: n + "건 사후관리 케이스를 생성했습니다. 일괄 배정하세요.", at: Date.now() };
    });
  }

  function toggleAction(caseId, actionId) {
    return update((s) => {
      const c = s.cases.find((x) => x.id === caseId);
      if (!c) return;
      const a = c.actions.find((x) => x.id === actionId);
      if (!a) return;
      a.done = !a.done;
      const done = c.actions.filter((x) => x.done).length;
      c.progress = Math.round((done / c.actions.length) * 100);
      if (c.status === "미배정" && c.ownerId) c.status = "진행 중";
      s.demoStep = Math.max(s.demoStep, 4);
    });
  }

  function addConsult(caseId, payload) {
    return update((s) => {
      const c = s.cases.find((x) => x.id === caseId);
      if (!c) return;
      c.consults.unshift({
        id: "cs-" + Date.now().toString(36),
        date: payload.date || today(),
        counselor: payload.counselor || "박간호",
        type: payload.type || "건강진단 사후상담",
        channel: payload.channel || "대면",
        note: payload.note || "",
        plan: payload.plan || "",
      });
      const act = c.actions.find((x) => /상담/.test(x.title) && !x.done);
      if (act) act.done = true;
      const done = c.actions.filter((x) => x.done).length;
      c.progress = Math.round((done / c.actions.length) * 100);
      c.status = "진행 중";
      s.demoStep = Math.max(s.demoStep, 4);
      s.activity.unshift({
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        text: c.name + " 상담일지 작성 완료",
      });
    });
  }

  function addEvidence(caseId, title) {
    return update((s) => {
      const c = s.cases.find((x) => x.id === caseId);
      if (!c) return;
      c.evidence.unshift({
        id: "ev-" + Date.now().toString(36),
        title: title || "상담일지 PDF",
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        by: "김보건",
      });
      s.demoStep = Math.max(s.demoStep, 5);
      s.activity.unshift({
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        text: c.name + " 증빙 첨부: " + (title || "상담일지 PDF"),
      });
    });
  }

  function closeCase(caseId) {
    return update((s) => {
      const c = s.cases.find((x) => x.id === caseId);
      if (!c) return;
      const allDone = c.actions.every((a) => a.done);
      if (!allDone) {
        s.toast = { msg: "필수 조치가 남아 있어 종결할 수 없습니다.", at: Date.now() };
        return;
      }
      if (!c.evidence.length) {
        s.toast = { msg: "증빙을 첨부한 뒤 종결하세요.", at: Date.now() };
        return;
      }
      c.status = "종결";
      c.progress = 100;
      c.closedAt = today();
      c.closedBy = "김보건";
      const f = s.findings.find((x) => x.id === c.findingId);
      if (f) f.status = "종결";
      s.demoStep = Math.max(s.demoStep, 6);
      s.activity.unshift({
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        text: c.name + " 사후관리 " + c.caseNo + " 종결",
      });
      s.toast = { msg: "종결되었습니다. 보고서에서 실적을 확인하세요.", at: Date.now() };
    });
  }

  function generateReport() {
    return update((s) => {
      const closed = s.cases.filter((c) => c.status === "종결").length;
      const open = s.cases.filter((c) => c.status !== "종결").length;
      const overdue = s.cases.filter((c) => c.status === "기한 초과").length;
      const emps = enrichedEmployees(s);
      const specialOverdue = emps.filter((e) => e.examStatus === "기한 초과").length;
      const report = {
        id: "r-" + Date.now().toString(36),
        title: "2026년 7월 사후관리·특수검진 현황",
        createdAt: today() + " " + new Date().toTimeString().slice(0, 5),
        metrics: {
          findings: s.findings.filter((f) => f.needFollowup).length,
          cases: s.cases.length,
          closed,
          open,
          overdue,
          specialOverdue,
          onTimeRate: s.cases.length
            ? Math.round(((s.cases.length - overdue) / s.cases.length) * 100)
            : 100,
        },
      };
      s.reports.unshift(report);
      s.view = "report";
      s.demoStep = 7;
      s.activity.unshift({
        at: report.createdAt,
        text: "월간 사후관리·특수검진 보고서 생성",
      });
      s.toast = { msg: "보고서가 생성되었습니다.", at: Date.now() };
    });
  }

  function setOrgHazards(orgHazardId, hazardIds) {
    return update((s) => {
      const row = s.orgHazards.find((o) => o.id === orgHazardId);
      if (!row) return;
      row.hazardIds = hazardIds.slice();
      row.updatedAt = today();
      s.activity.unshift({
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        text:
          row.org +
          " 유해인자 갱신: " +
          hazardIds.map((id) => (hazardById(id) || {}).name).filter(Boolean).join("·"),
      });
      s.toast = {
        msg: row.org + " 유해인자가 저장되었습니다. 임직원 다음 검진일이 재계산됩니다.",
        at: Date.now(),
      };
    });
  }

  function mapEmployeeToOrg(empId, siteId, org, job) {
    return update((s) => {
      const emp = s.employees.find((e) => e.id === empId);
      if (!emp) return;
      emp.siteId = siteId;
      emp.org = org;
      if (job) emp.job = job;
      emp.mapped = !!(org && siteId);
      s.activity.unshift({
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        text: emp.name + " → " + siteName(siteId) + " " + org + " 부서 매핑",
      });
      s.toast = {
        msg: emp.name + " 부서 매핑 완료. 유해인자·다음 검진일이 반영됩니다.",
        at: Date.now(),
      };
    });
  }

  function setLastSpecialExam(empId, date) {
    return update((s) => {
      const emp = s.employees.find((e) => e.id === empId);
      if (!emp) return;
      emp.lastSpecialExam = date || null;
      s.toast = { msg: emp.name + " 최근 특수검진일을 저장했습니다.", at: Date.now() };
    });
  }

  function recalculateAllSpecial() {
    return update((s) => {
      const emps = enrichedEmployees(s);
      const overdue = emps.filter((e) => e.examStatus === "기한 초과").length;
      const soon = emps.filter((e) => e.examStatus === "7일 내 임박" || e.examStatus === "30일 내 예정").length;
      s.activity.unshift({
        at: today() + " " + new Date().toTimeString().slice(0, 5),
        text: "특수검진 주기 재계산 · 초과 " + overdue + " · 임박/예정 " + soon,
      });
      s.toast = {
        msg: "전체 대상자 다음 검진일을 재계산했습니다. (초과 " + overdue + " / 임박·예정 " + soon + ")",
        at: Date.now(),
      };
      s.view = "special";
    });
  }

  function enrichedEmployees(state) {
    return (state.employees || []).map((e) => enrichEmployee(e, state.orgHazards || []));
  }

  function runGuidedDemo() {
    reset();
    return update((s) => {
      s.upload.phase = "registered";
      s.upload.fileName = "한빛전자_종합검진_2026상반기.xlsx";
      s.upload.institution = "서울메디체크";
      s.upload.total = 248;
      s.upload.ok = 231;
      s.upload.warn = 12;
      s.upload.error = 5;
      s.upload.registeredAt = today() + " 14:22";

      const f = s.findings.find((x) => x.id === "f1");
      const id = "c-demo-minsu";
      const caseObj = {
        id,
        findingId: "f1",
        caseNo: "AC-2026-0042",
        empId: f.empId,
        name: f.name,
        siteId: f.siteId,
        org: f.org,
        type: "건강상담",
        summary: f.findings,
        ownerId: "u-kim",
        ownerName: "김보건",
        dueDate: addDays(today(), 14),
        startDate: today(),
        status: "진행 중",
        progress: 33,
        actions: [
          { id: "d1", title: "건강상담 실시", done: true },
          { id: "d2", title: "생활습관 개선 안내", done: false },
          { id: "d3", title: "재검·추적 일정 확인", done: false },
        ],
        consults: [
          {
            id: "cs-demo",
            date: today(),
            counselor: "박간호",
            type: "건강진단 사후상담",
            channel: "대면",
            note: "혈압·혈당 관리 필요성 설명. 저염식·걷기 목표 합의.",
            plan: "2주 후 재상담, 필요 시 내과 진료 권고",
          },
        ],
        evidence: [
          {
            id: "ev-demo",
            title: "상담일지_박민수_20260727.pdf",
            at: today() + " 15:10",
            by: "박간호",
          },
        ],
        closedAt: null,
        closedBy: null,
      };
      s.cases.unshift(caseObj);
      f.caseId = id;
      f.status = "사후관리 진행중";
      s.selectedCaseId = id;
      s.selectedFindingId = "f1";
      s.view = "dashboard";
      s.demoStep = 4;
      s.activity.unshift(
        { at: today() + " 15:10", text: "박민수 상담일지·증빙 첨부" },
        { at: today() + " 14:40", text: "박민수 담당·기한 배정 완료" },
        { at: today() + " 14:22", text: "종합검진 결과 등록 및 유소견 분류" }
      );
      s.toast = {
        msg: "시연 준비 완료 · 대시보드 할 일에서 사후관리·특수검진을 이어서 보여주세요.",
        at: Date.now(),
      };
    });
  }

  function kpis(state) {
    const siteFilter = (x) => state.siteId === "all" || x.siteId === state.siteId;
    const cases = state.cases.filter(siteFilter);
    const findings = state.findings.filter(siteFilter);
    const emps = enrichedEmployees(state).filter(siteFilter);
    return {
      followup: cases.filter((c) => c.status !== "종결").length,
      overdue: cases.filter((c) => c.status === "기한 초과").length,
      unassigned: cases.filter((c) => c.status === "미배정").length,
      consultOpen: cases.filter((c) => c.status !== "종결" && !c.consults.length).length,
      findingsNew: findings.filter((f) => f.needFollowup && !f.caseId).length,
      closed: cases.filter((c) => c.status === "종결").length,
      specialOverdue: emps.filter((e) => e.examStatus === "기한 초과").length,
      specialSoon: emps.filter((e) => e.examStatus === "7일 내 임박" || e.examStatus === "30일 내 예정").length,
      unmapped: emps.filter((e) => !e.mapped || !e.org).length,
    };
  }

  function siteName(id) {
    if (id === "all") return "전체 사업장";
    const s = COMPANY.sites.find((x) => x.id === id);
    return s ? s.name : id;
  }

  function statusClass(status) {
    if (status === "종결" || status === "완료" || status === "예정") return "ok";
    if (status === "기한 초과") return "danger";
    if (
      status === "미배정" ||
      status === "사후관리 미생성" ||
      status === "신규 분류" ||
      status === "7일 내 임박" ||
      status === "30일 내 예정" ||
      status === "확인 필요"
    )
      return "warn";
    if (status === "검토 요청") return "warn";
    if (status === "해당없음") return "neutral";
    return "info";
  }

  global.OHS = {
    KEY,
    STEPS,
    COMPANY,
    HAZARDS,
    USERS,
    get,
    save,
    update,
    reset,
    setRole,
    setSite,
    setView,
    setDemoStep,
    toast,
    runUpload,
    createCaseFromFinding,
    assignCase,
    bulkAssignCases,
    bulkCreateFromFindings,
    toggleAction,
    addConsult,
    addEvidence,
    closeCase,
    generateReport,
    setOrgHazards,
    mapEmployeeToOrg,
    setLastSpecialExam,
    recalculateAllSpecial,
    enrichedEmployees,
    runGuidedDemo,
    kpis,
    siteName,
    statusClass,
    today,
    addDays,
    addMonths,
    hazardById,
  };
})(window);
