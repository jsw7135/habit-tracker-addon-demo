/**
 * Habit Tracker POC — 화면 간 공유 상태 (User / Admin / Alimtalk 분리 유지)
 * localStorage key: habit_addon_poc_v3
 */
(function (global) {
  const KEY = "habit_addon_poc_v3";
  const LEGACY_KEYS = ["habit_addon_poc_v2", "habit_addon_poc_v1"];

  const TENANTS = {
    acme: {
      id: "acme",
      name: "Acme Corp",
      product: "Acme Habit",
      logo: "A",
      domain: "@acme.com",
      primary: "#2F6FED",
      primarySoft: "#E8F0FE",
      code: "ACME-2026",
    },
    partner: {
      id: "partner",
      name: "Beta Health",
      product: "Beta Wellness",
      logo: "B",
      domain: "@beta.co.kr",
      primary: "#0F766E",
      primarySoft: "#E6F4F1",
      code: "BETA-WELL",
    },
    lms: {
      id: "lms",
      name: "LMS Partner X",
      product: "LearnFit Add-on",
      logo: "L",
      domain: "SSO",
      primary: "#334155",
      primarySoft: "#E8ECF1",
      code: "LMS-EMBED",
    },
  };

  const LABELS = {
    exercise: "🏃‍♂️ 운동",
    diet: "🥗 식단",
    water: "💧 수분",
    lifestyle: "🌱 생활습관",
  };

  function defaultGoalConfigs() {
    return {
      exercise: {
        enabled: true,
        emoji: "🏃‍♂️",
        title: "운동",
        target: 30,
        unit: "분",
        period: "daily",
        difficulty: 2,
      },
      diet: {
        enabled: true,
        emoji: "🥗",
        title: "식단",
        target: 1,
        unit: "회",
        period: "daily",
        difficulty: 2,
      },
      water: {
        enabled: true,
        emoji: "💧",
        title: "수분",
        target: 2000,
        unit: "ml",
        period: "daily",
        difficulty: 3,
      },
    };
  }

  function defaultChallenges() {
    return [
      {
        id: "ch-water7",
        emoji: "💧",
        title: "물 마시기 7일",
        desc: "7일 연속 수분 목표 달성",
        category: "water",
        days: 7,
        reward: 100,
        participants: 186,
      },
      {
        id: "ch-walk5",
        emoji: "🏃‍♂️",
        title: "점심 산책 5회",
        desc: "이번 주 운동 인증 5회",
        category: "exercise",
        days: 5,
        reward: 80,
        participants: 142,
      },
      {
        id: "ch-salad",
        emoji: "🥗",
        title: "가벼운 한 끼 챌린지",
        desc: "식단 인증 4회 (주간)",
        category: "diet",
        days: 4,
        reward: 60,
        participants: 98,
      },
    ];
  }

  function defaultTimeline() {
    return {
      week: {
        exercise: [1, 1, 0, 1, 1, 0.5, 1],
        diet: [1, 0.5, 1, 0, 1, 1, 0],
        water: [1, 1, 1, 0.5, 1, 1, 0.5],
      },
      month: {
        exercise: [1, 0, 1, 1, 0.5, 1, 0, 1, 1, 0, 1, 0.5, 1, 1, 0, 1, 1, 0.5, 0, 1, 1, 1, 0, 0.5, 1, 1, 0, 1],
        diet: [0.5, 1, 0, 1, 1, 0, 1, 0.5, 1, 1, 0, 1, 0, 1, 1, 0.5, 1, 0, 1, 1, 0, 1, 0.5, 1, 0, 1, 1, 0],
        water: [1, 1, 0.5, 1, 1, 1, 0.5, 1, 1, 1, 0, 1, 1, 0.5, 1, 1, 1, 1, 0.5, 1, 1, 0, 1, 1, 1, 0.5, 1, 1],
      },
    };
  }

  function defaultContents() {
    return [
      {
        id: "ct1",
        emoji: "🦴",
        title: "사무실 근골격계 5분",
        tag: "근골격",
        time: "3분",
        type: "edu",
        blurb: "목·어깨 풀기 루틴",
      },
      {
        id: "ct2",
        emoji: "❤️",
        title: "뇌심혈 예방 스트레칭",
        tag: "뇌심혈",
        time: "4분",
        type: "edu",
        blurb: "보건관리자 추천",
      },
      {
        id: "ct3",
        emoji: "💧",
        title: "수분과 집중력",
        tag: "생활",
        time: "2분",
        type: "edu",
        blurb: "오후에 한 잔 더",
      },
      {
        id: "ct4",
        emoji: "🩸",
        title: "공복혈당 관리 식단",
        tag: "당뇨",
        time: "5분",
        type: "edu",
        blurb: "검진 주의 항목 연계",
        disease: "diabetes",
      },
      {
        id: "ct5",
        emoji: "🫀",
        title: "혈압을 낮추는 걷기",
        tag: "혈압",
        time: "4분",
        type: "edu",
        blurb: "하루 30분 루틴",
        disease: "bp",
      },
      {
        id: "scr-phq",
        emoji: "🌿",
        title: "우울 자가점검",
        tag: "마음건강",
        time: "2분",
        type: "screen",
        screenId: "phq2",
        blurb: "최근 2주 기분을 가볍게 살펴봐요",
      },
      {
        id: "scr-crisis",
        emoji: "💙",
        title: "자살예방 · 마음위기 점검",
        tag: "위기예방",
        time: "3분",
        type: "screen",
        screenId: "crisis",
        blurb: "혼자 감당하기 힘들 때 먼저 확인해요",
      },
    ];
  }

  /** 병원 엑셀 적재 가정 — 사용자 결과 조회용 데모 */
  function defaultCheckup() {
    return {
      person: {
        name: "김서연",
        age: 34,
        sex: "F",
        birthYear: 1992,
      },
      exams: [
        {
          id: "ex-2025-comp",
          date: "2025-11-12",
          type: "comprehensive",
          typeLabel: "종합검진",
          org: "Acme 제휴검진센터",
        },
        {
          id: "ex-2024-nat",
          date: "2024-09-03",
          type: "national",
          typeLabel: "국가검진",
          org: "국민건강보험 지정",
        },
        {
          id: "ex-2022-nat",
          date: "2022-08-18",
          type: "national",
          typeLabel: "국가검진",
          org: "국민건강보험 지정",
        },
      ],
      categories: [
        { id: "diabetes", label: "당뇨", icon: "🩸" },
        { id: "bp", label: "혈압", icon: "💓" },
        { id: "obesity", label: "비만", icon: "⚖️" },
        { id: "lipid", label: "이상지질", icon: "🧪" },
        { id: "liver", label: "간", icon: "🫁" },
      ],
      metrics: [
        {
          id: "fbs",
          name: "공복혈당",
          unit: "mg/dL",
          category: "diabetes",
          low: 70,
          high: 100,
          cautionHigh: 125,
          tip: "공복혈당이 참고 구간을 조금 넘었어요. 규칙적인 식사·걷기와 함께 관찰해 보세요. (의료 진단이 아닙니다)",
          habitLinks: ["diet", "exercise"],
          contentIds: ["ct4"],
          challengeIds: ["ch-walk5"],
          history: [
            { examId: "ex-2022-nat", value: 98 },
            { examId: "ex-2024-nat", value: 108 },
            { examId: "ex-2025-comp", value: 113 },
          ],
        },
        {
          id: "sbp",
          name: "수축기 혈압",
          unit: "mmHg",
          category: "bp",
          low: 90,
          high: 120,
          cautionHigh: 139,
          tip: "수축기 혈압이 주의 구간에 있어요. 염분·스트레스 관리와 가벼운 유산소가 도움이 될 수 있어요.",
          habitLinks: ["exercise", "water"],
          contentIds: ["ct5", "ct2"],
          challengeIds: ["ch-walk5"],
          history: [
            { examId: "ex-2022-nat", value: 118 },
            { examId: "ex-2024-nat", value: 126 },
            { examId: "ex-2025-comp", value: 132 },
          ],
        },
        {
          id: "dbp",
          name: "이완기 혈압",
          unit: "mmHg",
          category: "bp",
          low: 60,
          high: 80,
          cautionHigh: 89,
          tip: "이완기 혈압은 참고 구간 안이에요. 수축기와 함께 추이를 봐 주세요.",
          habitLinks: ["exercise"],
          contentIds: ["ct5"],
          challengeIds: ["ch-walk5"],
          history: [
            { examId: "ex-2022-nat", value: 74 },
            { examId: "ex-2024-nat", value: 78 },
            { examId: "ex-2025-comp", value: 82 },
          ],
        },
        {
          id: "bmi",
          name: "BMI",
          unit: "kg/m²",
          category: "obesity",
          low: 18.5,
          high: 23,
          cautionHigh: 24.9,
          tip: "BMI는 정상 구간에 있어요. 체중보다 허리둘레·근육량도 함께 보면 좋아요.",
          habitLinks: ["exercise", "diet"],
          contentIds: ["ct1"],
          challengeIds: ["ch-walk5", "ch-salad"],
          history: [
            { examId: "ex-2022-nat", value: 21.8 },
            { examId: "ex-2024-nat", value: 22.1 },
            { examId: "ex-2025-comp", value: 22.4 },
          ],
        },
        {
          id: "waist",
          name: "허리둘레",
          unit: "cm",
          category: "obesity",
          low: 0,
          high: 85,
          cautionHigh: 90,
          tip: "여성 참고 기준(85cm) 안이에요. 복부 둘레 유지를 위해 걷기·식단을 이어가 보세요.",
          habitLinks: ["exercise", "diet"],
          contentIds: ["ct1"],
          challengeIds: ["ch-walk5"],
          history: [
            { examId: "ex-2022-nat", value: 72 },
            { examId: "ex-2024-nat", value: 74 },
            { examId: "ex-2025-comp", value: 75 },
          ],
        },
        {
          id: "ldl",
          name: "LDL 콜레스테롤",
          unit: "mg/dL",
          category: "lipid",
          low: 0,
          high: 130,
          cautionHigh: 159,
          tip: "LDL은 참고 구간 안이에요. 포화지방·식이섬유 균형을 유지해 보세요.",
          habitLinks: ["diet", "exercise"],
          contentIds: ["ct2"],
          challengeIds: ["ch-salad"],
          history: [
            { examId: "ex-2022-nat", value: 108 },
            { examId: "ex-2024-nat", value: 118 },
            { examId: "ex-2025-comp", value: 124 },
          ],
        },
        {
          id: "tg",
          name: "중성지방",
          unit: "mg/dL",
          category: "lipid",
          low: 0,
          high: 150,
          cautionHigh: 199,
          tip: "중성지방이 주의 구간에 있어요. 단순당·음주 줄이기와 규칙적인 식사가 도움이 될 수 있어요.",
          habitLinks: ["diet", "water"],
          contentIds: ["ct3", "ct4"],
          challengeIds: ["ch-salad", "ch-water7"],
          history: [
            { examId: "ex-2022-nat", value: 132 },
            { examId: "ex-2024-nat", value: 148 },
            { examId: "ex-2025-comp", value: 168 },
          ],
        },
        {
          id: "ast",
          name: "AST(GOT)",
          unit: "U/L",
          category: "liver",
          low: 0,
          high: 40,
          cautionHigh: 50,
          tip: "간 효소 수치는 참고 구간 안이에요. 과도한 음주·피로를 피하면 좋아요.",
          habitLinks: ["water"],
          contentIds: ["ct3"],
          challengeIds: ["ch-water7"],
          history: [
            { examId: "ex-2022-nat", value: 22 },
            { examId: "ex-2024-nat", value: 24 },
            { examId: "ex-2025-comp", value: 26 },
          ],
        },
        {
          id: "alt",
          name: "ALT(GPT)",
          unit: "U/L",
          category: "liver",
          low: 0,
          high: 40,
          cautionHigh: 50,
          tip: "ALT도 참고 구간 안입니다. 다음 검진까지 생활습관을 유지해 보세요.",
          habitLinks: ["diet", "water"],
          contentIds: ["ct3"],
          challengeIds: ["ch-water7"],
          history: [
            { examId: "ex-2022-nat", value: 18 },
            { examId: "ex-2024-nat", value: 20 },
            { examId: "ex-2025-comp", value: 21 },
          ],
        },
      ],
    };
  }

  function statusOfMetric(metric, value) {
    if (value == null || Number.isNaN(value)) return "unknown";
    if (value < metric.low) return "low";
    if (value <= metric.high) return "ok";
    if (metric.cautionHigh != null && value <= metric.cautionHigh) return "caution";
    return "risk";
  }

  /** 생활습관 안내용 연령대 (진단 아님) */
  function ageBandOf(age) {
    const n = Number(age);
    if (!n || n < 1) return "young";
    if (n < 40) return "young";
    if (n < 50) return "mid";
    return "senior";
  }

  var AGE_BAND_META = {
    young: { id: "young", label: "20–39세", short: "청장년" },
    mid: { id: "mid", label: "40–49세", short: "중년 초반" },
    senior: { id: "senior", label: "50세 이상", short: "중장년" },
  };

  /**
   * 항목 × 상태 × 연령대 생활습관 템플릿
   * - 의학적 진단·처방 금지
   * - actions: 바로 실천 힌트
   * - refs: 일반 생활습관 레퍼런스(교육용 문구)
   */
  function lifestyleGuideCatalog() {
    return {
      fbs: {
        ok: {
          young: {
            headline: "공복혈당이 참고 구간이에요. 지금의 리듬을 유지해 보세요.",
            actions: ["끼니를 거르지 않고 규칙적으로", "주 3회 이상 가벼운 유산소", "당 음료 대신 물·무가당 음료"],
            refs: ["규칙적 식사·신체활동은 혈당 관리에 도움이 될 수 있어요", "다음 검진까지 추이를 가볍게 확인해 보세요"],
          },
          mid: {
            headline: "참고 구간을 잘 유지 중이에요. 40대에는 ‘유지만’으로도 충분합니다.",
            actions: ["저녁 과식·야식 줄이기", "하루 20–30분 걷기", "체중·허리둘레를 함께 관찰"],
            refs: ["중년기에는 생활습관 유지가 다음 검진 결과에 영향을 줄 수 있어요"],
          },
          senior: {
            headline: "참고 구간입니다. 근육량·활동량을 함께 챙기면 좋아요.",
            actions: ["걷기 + 가벼운 근력 운동 병행", "식사 간격이 너무 길지 않게", "수면·스트레스를 함께 관리"],
            refs: ["연령이 올라갈수록 활동량 유지가 혈당 리듬에 도움이 될 수 있어요"],
          },
        },
        caution: {
          young: {
            headline: "참고 구간을 조금 넘었어요. 지금 습관을 잡으면 장기적으로 유리합니다.",
            actions: ["탄수화물·단 음료를 한 단계 줄이기", "식후 10–15분 걷기", "주 3–5회 유산소 루틴 만들기"],
            refs: ["젊은 연령대일수록 생활습관 개선 효과가 빠르게 나타날 수 있어요", "진단이 아니며, 지속·악화 시 의료기관 상담을 권장합니다"],
          },
          mid: {
            headline: "주의 구간이에요. 40대에는 식사·운동을 조금 더 의식적으로 관리해 보세요.",
            actions: ["저녁 탄수화물 양 조절", "주 150분 걷기 목표", "음주 빈도·양을 줄이기"],
            refs: ["중년기 혈당 상승은 생활습관과 함께 관찰하는 것이 좋아요", "필요 시 검진기관·주치의 상담을 권장합니다"],
          },
          senior: {
            headline: "주의 구간입니다. 무리한 다이어트보다 꾸준한 활동·식사 리듬이 우선입니다.",
            actions: ["매일 걷기 습관", "단백질·채소를 균형 있게", "급격한 단식·과훈련 피하기"],
            refs: ["50대 이후에는 안전하고 지속 가능한 습관이 더 중요합니다", "증상이나 급격한 변화가 있으면 의료기관 상담을 권장합니다"],
          },
        },
        risk: {
          young: {
            headline: "참고 구간을 꽤 벗어났어요. 생활습관 점검과 함께 전문가 상담을 권합니다.",
            actions: ["당·음료·야식부터 줄이기", "매일 걷기 루틴 시작", "다음 조치 전 의료기관 상담"],
            refs: ["생활 안내는 참고용이며 진단·처방이 아닙니다"],
          },
          mid: {
            headline: "위험 구간에 가깝습니다. 생활관리와 의료기관 상담을 함께 권장합니다.",
            actions: ["식단·음주·활동량을 점검", "걷기부터 재개", "검진 결과지로 상담 예약"],
            refs: ["자가 판단으로 약을 시작하거나 중단하지 마세요"],
          },
          senior: {
            headline: "위험 구간에 해당할 수 있어요. 생활습관만으로 단정하지 말고 상담을 우선하세요.",
            actions: ["무리한 운동 대신 일상 활동량 늘리기", "수분·규칙적 식사 유지", "의료기관 상담"],
            refs: ["본 안내는 교육용 생활습관 참고이며 진단이 아닙니다"],
          },
        },
      },
      sbp: {
        ok: {
          young: {
            headline: "수축기 혈압이 참고 구간이에요. 염분·스트레스 관리를 유지해 보세요.",
            actions: ["국·찌개 염분 한 단계 줄이기", "주 3회 유산소", "수면 시간 지키기"],
            refs: ["규칙적 활동과 나트륨 조절은 혈압 관리에 도움이 될 수 있어요"],
          },
          mid: {
            headline: "참고 구간 유지 중입니다. 40대부터는 염분·음주를 더 의식해 보세요.",
            actions: ["가공식품·외식 염분 점검", "하루 7천–1만 보 목표", "과음 줄이기"],
            refs: ["중년기에는 생활습관이 혈압 추이에 영향을 줄 수 있어요"],
          },
          senior: {
            headline: "참고 구간입니다. 갑작스러운 고강도 운동보다 꾸준한 걷기가 좋아요.",
            actions: ["매일 걷기", "기립성 어지럼 주의하며 기립", "수분·염분 균형"],
            refs: ["혈압은 측정 환경·컨디션에도 영향을 받습니다"],
          },
        },
        caution: {
          young: {
            headline: "주의 구간이에요. 젊은 연령대라도 염분·야근·스트레스를 함께 봐 주세요.",
            actions: ["짜게 먹는 습관 줄이기", "점심 산책·스트레칭", "카페인·야식 과다 줄이기"],
            refs: ["생활습관 개선은 보조적 참고이며, 지속 시 의료기관 상담을 권장합니다"],
          },
          mid: {
            headline: "주의 구간입니다. 40대에는 유산소·염분·음주 관리가 특히 도움이 될 수 있어요.",
            actions: ["주 150분 걷기", "국물 최소화", "주 2회 이상 음주 줄이기"],
            refs: ["가정 혈압을 기록해 두면 다음 상담에 도움이 될 수 있어요"],
          },
          senior: {
            headline: "주의 구간입니다. 무리한 근력보다 걷기·호흡·수면 리듬을 우선하세요.",
            actions: ["매일 가벼운 걷기", "짠 안주·야식 줄이기", "혈압 측정 습관화"],
            refs: ["증상(두통·흉통·호흡곤란 등)이 있으면 즉시 의료기관을 찾으세요"],
          },
        },
        risk: {
          young: {
            headline: "위험 구간에 가까워요. 생활관리와 함께 전문 상담을 권장합니다.",
            actions: ["고염·음주부터 줄이기", "걷기 시작", "의료기관 상담"],
            refs: ["진단·처방은 의료진의 영역입니다"],
          },
          mid: {
            headline: "위험 구간일 수 있어요. 생활습관만으로 단정하지 말고 상담을 우선하세요.",
            actions: ["염분·음주·흡연 점검", "규칙적 걷기", "검진 결과 상담"],
            refs: ["본 안내는 비진단 생활습관 참고입니다"],
          },
          senior: {
            headline: "위험 구간 가능성이 있어요. 즉시 생활 무리가 아닌 상담을 권합니다.",
            actions: ["고강도 운동 피하기", "규칙적 복약·상담(해당 시)", "의료기관 방문"],
            refs: ["응급 증상이 있으면 즉시 진료받으세요"],
          },
        },
      },
      dbp: {
        ok: {
          young: {
            headline: "이완기 혈압은 참고 구간이에요. 수축기와 함께 추이를 보면 충분합니다.",
            actions: ["주 3회 유산소 유지", "염분·스트레스 과다 피하기"],
            refs: ["한 지표만 보지 말고 수축기·이완기를 함께 보세요"],
          },
          mid: {
            headline: "참고 구간입니다. 수축기 추이와 생활습관을 함께 점검해 보세요.",
            actions: ["걷기 루틴", "야식·음주 조절"],
            refs: ["중년기에는 복합 지표를 함께 보는 것이 좋아요"],
          },
          senior: {
            headline: "참고 구간입니다. 컨디션에 따라 변동될 수 있으니 추이를 봐 주세요.",
            actions: ["가벼운 걷기", "충분한 수면"],
            refs: ["측정 전 휴식·자세도 결과에 영향을 줄 수 있어요"],
          },
        },
        caution: {
          young: {
            headline: "이완기가 주의 구간이에요. 염분·활동량·수면을 함께 조정해 보세요.",
            actions: ["짠 음식 줄이기", "규칙적 유산소", "수면 시간 확보"],
            refs: ["비진단 안내이며 지속 시 상담을 권장합니다"],
          },
          mid: {
            headline: "주의 구간입니다. 40대에는 유산소와 염분 관리를 우선해 보세요.",
            actions: ["주 150분 걷기", "국물·가공식품 줄이기"],
            refs: ["수축기 수치와 함께 관찰하는 것이 좋습니다"],
          },
          senior: {
            headline: "주의 구간입니다. 급격한 운동보다 꾸준한 일상 활동이 안전합니다.",
            actions: ["매일 걷기", "염분 조절", "혈압 기록"],
            refs: ["증상 동반 시 의료기관 상담을 권장합니다"],
          },
        },
        risk: {
          young: {
            headline: "위험 구간에 가까워요. 생활습관 점검과 상담을 함께 권합니다.",
            actions: ["고염·음주 줄이기", "걷기", "의료기관 상담"],
            refs: ["진단이 아닌 생활 참고 안내입니다"],
          },
          mid: {
            headline: "위험 구간일 수 있어요. 상담을 우선하세요.",
            actions: ["생활습관 점검", "의료기관 상담"],
            refs: ["자가 처치는 권하지 않습니다"],
          },
          senior: {
            headline: "위험 구간 가능성이 있어요. 전문 상담을 권장합니다.",
            actions: ["무리한 운동 금지", "의료기관 방문"],
            refs: ["본 안내는 교육용입니다"],
          },
        },
      },
      bmi: {
        ok: {
          young: {
            headline: "BMI는 참고 구간이에요. 체중보다 근력·허리둘레도 함께 보면 좋아요.",
            actions: ["주 2회 가벼운 근력", "단백질·채소 균형", "장시간 앉아 있기 줄이기"],
            refs: ["BMI만으로 건강을 단정하지 않습니다"],
          },
          mid: {
            headline: "참고 구간 유지 중입니다. 근육량 감소를 막는 것이 포인트예요.",
            actions: ["걷기 + 근력", "급격한 체중 감량 피하기"],
            refs: ["중년기에는 체중보다 체조성 변화가 중요할 수 있어요"],
          },
          senior: {
            headline: "참고 구간입니다. 과도한 감량보다 근손실 예방이 우선입니다.",
            actions: ["가벼운 근력·균형 운동", "단백질 섭취 신경 쓰기"],
            refs: ["급격한 체중 변화는 상담이 필요할 수 있어요"],
          },
        },
        caution: {
          young: {
            headline: "BMI가 주의 구간이에요. 극단 다이어트보다 활동량·식사 질을 올려 보세요.",
            actions: ["하루 걸음 늘리기", "가당 음료·야식 줄이기", "주 2회 근력"],
            refs: ["생활습관 참고이며 체형 비난이 목적이 아닙니다"],
          },
          mid: {
            headline: "주의 구간입니다. 40대에는 복부·근력 관리가 함께 중요해요.",
            actions: ["유산소 + 근력", "저녁 과식 줄이기"],
            refs: ["허리둘레와 함께 보면 더 유용합니다"],
          },
          senior: {
            headline: "주의 구간입니다. 무리한 절식 대신 활동·식사 균형을 권합니다.",
            actions: ["매일 걷기", "근력 유지", "급격한 단식 피하기"],
            refs: ["기저질환이 있으면 상담 후 운동하세요"],
          },
        },
        risk: {
          young: {
            headline: "참고 구간을 꽤 벗어났어요. 지속 가능한 습관과 필요 시 상담을 권합니다.",
            actions: ["활동량 단계적 증가", "식사 패턴 점검", "전문가 상담 고려"],
            refs: ["비진단 생활 안내입니다"],
          },
          mid: {
            headline: "위험 구간에 가까워요. 생활관리와 상담을 함께 고려하세요.",
            actions: ["걷기부터", "야식·음주 조절", "상담 고려"],
            refs: ["단기간 급감량은 권하지 않습니다"],
          },
          senior: {
            headline: "위험 구간 가능성이 있어요. 안전 중심의 관리·상담을 권합니다.",
            actions: ["저강도 활동", "영양 균형", "의료기관 상담"],
            refs: ["본 안내는 교육용입니다"],
          },
        },
        low: {
          young: {
            headline: "BMI가 낮은 편이에요. 과도한 절식 여부를 점검해 보세요.",
            actions: ["규칙적 식사", "근력·단백질 챙기기"],
            refs: ["저체중이 지속되면 상담을 권장할 수 있어요"],
          },
          mid: {
            headline: "낮은 편입니다. 근손실·영양 부족이 없는지 살펴보세요.",
            actions: ["단백질·균형 식사", "가벼운 근력"],
            refs: ["급격한 체중 감소는 상담이 필요할 수 있어요"],
          },
          senior: {
            headline: "낮은 편입니다. 영양·근력 유지가 우선입니다.",
            actions: ["소량씩 자주 먹기", "균형 운동", "필요 시 상담"],
            refs: ["노년기 저체중은 생활·건강 점검 신호가 될 수 있어요"],
          },
        },
      },
      waist: {
        ok: {
          young: {
            headline: "허리둘레가 참고 구간이에요. 앉은 시간을 줄이는 습관을 유지해 보세요.",
            actions: ["1시간마다 일어나기", "주 3회 걷기", "야식 줄이기"],
            refs: ["복부 둘레는 생활습관과 관련이 클 수 있어요"],
          },
          mid: {
            headline: "참고 구간입니다. 40대에는 복부 둘레 유지가 특히 의미 있어요.",
            actions: ["유산소 + 코어", "저녁 과식 줄이기"],
            refs: ["BMI와 함께 보면 더 도움이 됩니다"],
          },
          senior: {
            headline: "참고 구간입니다. 활동량과 식사 리듬을 유지해 보세요.",
            actions: ["매일 걷기", "균형 식사"],
            refs: ["급격한 둘레 변화는 추이를 확인해 보세요"],
          },
        },
        caution: {
          young: {
            headline: "주의 구간에 가까워요. 활동량·야식부터 조정해 보세요.",
            actions: ["식후 걷기", "가당 음료 줄이기", "좌식 시간 줄이기"],
            refs: ["성별·연령 참고 기준은 교육용입니다"],
          },
          mid: {
            headline: "주의 구간입니다. 중년기 복부 관리는 유산소·식사가 핵심이에요.",
            actions: ["주 150분 걷기", "야식·음주 줄이기"],
            refs: ["비진단 생활습관 참고입니다"],
          },
          senior: {
            headline: "주의 구간입니다. 무리한 복부 운동보다 전신 활동을 권합니다.",
            actions: ["매일 걷기", "식사 속도 천천히", "수면 관리"],
            refs: ["지속 시 의료기관 상담을 권장합니다"],
          },
        },
        risk: {
          young: {
            headline: "참고 구간을 넘었어요. 생활습관 개선과 필요 시 상담을 권합니다.",
            actions: ["활동량 늘리기", "식사 패턴 점검", "상담 고려"],
            refs: ["진단이 아닙니다"],
          },
          mid: {
            headline: "위험 구간에 가까워요. 생활관리와 상담을 함께 고려하세요.",
            actions: ["걷기·식단 조절", "음주 줄이기", "상담 고려"],
            refs: ["교육용 안내입니다"],
          },
          senior: {
            headline: "위험 구간 가능성이 있어요. 안전 중심 관리·상담을 권합니다.",
            actions: ["저강도 활동", "의료기관 상담"],
            refs: ["본 안내는 비진단입니다"],
          },
        },
      },
      ldl: {
        ok: {
          young: {
            headline: "LDL이 참고 구간이에요. 포화지방보다 식이섬유·활동을 유지해 보세요.",
            actions: ["채소·통곡 늘리기", "주 3회 유산소", "가공육·튀김 줄이기"],
            refs: ["생활습관은 지질 관리에 도움이 될 수 있어요"],
          },
          mid: {
            headline: "참고 구간입니다. 40대부터는 식단 질을 더 의식해 보세요.",
            actions: ["포화지방 줄이기", "걷기 루틴", "금연 유지"],
            refs: ["중년기에는 생활습관 유지가 중요할 수 있어요"],
          },
          senior: {
            headline: "참고 구간입니다. 급격한 식단 변화보다 꾸준함이 우선입니다.",
            actions: ["균형 식사", "매일 걷기"],
            refs: ["다른 지질 지표와 함께 보세요"],
          },
        },
        caution: {
          young: {
            headline: "주의 구간이에요. 식단·활동부터 조정해 보세요.",
            actions: ["튀김·가공육 줄이기", "식이섬유 늘리기", "유산소 루틴"],
            refs: ["비진단 안내이며 지속 시 상담을 권장합니다"],
          },
          mid: {
            headline: "주의 구간입니다. 중년기에는 식사·운동·체중을 함께 봐 주세요.",
            actions: ["포화지방 줄이기", "주 150분 걷기", "체중 급변 피하기"],
            refs: ["가족력·생활요인을 상담 시 함께 공유하면 좋아요"],
          },
          senior: {
            headline: "주의 구간입니다. 무리한 절식보다 질 좋은 식사·걷기를 권합니다.",
            actions: ["채소·생선 위주 한 끼", "매일 걷기", "상담 고려"],
            refs: ["본 안내는 생활습관 참고입니다"],
          },
        },
        risk: {
          young: {
            headline: "위험 구간에 가까워요. 생활관리와 상담을 함께 권합니다.",
            actions: ["식단 점검", "유산소", "의료기관 상담"],
            refs: ["진단·처방이 아닙니다"],
          },
          mid: {
            headline: "위험 구간일 수 있어요. 상담을 우선하세요.",
            actions: ["생활습관 점검", "의료기관 상담"],
            refs: ["교육용 안내입니다"],
          },
          senior: {
            headline: "위험 구간 가능성이 있어요. 전문 상담을 권장합니다.",
            actions: ["균형 식사 유지", "의료기관 방문"],
            refs: ["자가 투약은 하지 마세요"],
          },
        },
      },
      tg: {
        ok: {
          young: {
            headline: "중성지방이 참고 구간이에요. 단순당·음주만 과하지 않게 유지해 보세요.",
            actions: ["가당 음료 줄이기", "규칙적 식사", "주 3회 걷기"],
            refs: ["중성지방은 식사·음주에 민감할 수 있어요"],
          },
          mid: {
            headline: "참고 구간입니다. 40대에는 야식·음주 빈도를 점검해 보세요.",
            actions: ["야식 줄이기", "음주 간격 두기", "유산소"],
            refs: ["생활습관 유지가 다음 결과에 도움이 될 수 있어요"],
          },
          senior: {
            headline: "참고 구간입니다. 규칙적 식사·가벼운 활동을 이어가 보세요.",
            actions: ["식사 거르지 않기", "매일 걷기"],
            refs: ["다른 지질·혈당 지표와 함께 보세요"],
          },
        },
        caution: {
          young: {
            headline: "주의 구간이에요. 단순당·음주·야식부터 줄여 보세요.",
            actions: ["가당 음료 끊기", "금주 데이 만들기", "식후 걷기"],
            refs: ["젊은 연령대에서도 생활습관 효과가 클 수 있어요", "비진단 안내입니다"],
          },
          mid: {
            headline: "주의 구간입니다. 중년기에는 음주·야식·활동량이 핵심 포인트예요.",
            actions: ["주당 음주 횟수 줄이기", "저녁 탄수화물 조절", "주 150분 걷기"],
            refs: ["지속 시 의료기관 상담을 권장합니다"],
          },
          senior: {
            headline: "주의 구간입니다. 급격한 단식보다 음주·단순당 조절이 우선입니다.",
            actions: ["단순당 줄이기", "음주 줄이기", "매일 걷기"],
            refs: ["본 안내는 생활습관 참고이며 진단이 아닙니다"],
          },
        },
        risk: {
          young: {
            headline: "위험 구간에 가까워요. 생활점검과 상담을 함께 권합니다.",
            actions: ["당·음주 대폭 줄이기", "걷기", "의료기관 상담"],
            refs: ["진단이 아닙니다"],
          },
          mid: {
            headline: "위험 구간일 수 있어요. 상담을 우선하세요.",
            actions: ["야식·음주 중단 시도", "의료기관 상담"],
            refs: ["교육용 안내입니다"],
          },
          senior: {
            headline: "위험 구간 가능성이 있어요. 전문 상담을 권장합니다.",
            actions: ["무리한 절식 금지", "의료기관 방문"],
            refs: ["자가 처치는 권하지 않습니다"],
          },
        },
      },
      ast: {
        ok: {
          young: {
            headline: "AST가 참고 구간이에요. 음주·수면·피로 관리를 유지해 보세요.",
            actions: ["과음 피하기", "수면 시간 지키기", "수분 챙기기"],
            refs: ["간 수치는 일시 요인에도 영향을 받을 수 있어요"],
          },
          mid: {
            headline: "참고 구간입니다. 중년기에는 음주·약물·피로를 함께 점검해 보세요.",
            actions: ["금주 데이", "규칙적 수면", "불필요한 약·건강식품 과다 주의"],
            refs: ["생활습관 참고이며 진단이 아닙니다"],
          },
          senior: {
            headline: "참고 구간입니다. 무리한 음주·과로를 피하세요.",
            actions: ["수분 섭취", "충분한 휴식", "걷기"],
            refs: ["다른 간 지표(ALT 등)와 함께 보세요"],
          },
        },
        caution: {
          young: {
            headline: "주의 구간이에요. 음주·수면·피로부터 조정해 보세요.",
            actions: ["2주간 금주 시도", "야근·과로 줄이기", "수분·규칙적 식사"],
            refs: ["지속·악화 시 의료기관 상담을 권장합니다"],
          },
          mid: {
            headline: "주의 구간입니다. 40대에는 음주·체중·약물을 함께 봐 주세요.",
            actions: ["음주 줄이기", "복부·체중 관리", "상담 고려"],
            refs: ["비진단 생활 안내입니다"],
          },
          senior: {
            headline: "주의 구간입니다. 자가 해석보다 상담을 권장할 수 있어요.",
            actions: ["음주 중단 시도", "휴식", "의료기관 상담"],
            refs: ["본 안내는 교육용입니다"],
          },
        },
        risk: {
          young: {
            headline: "위험 구간에 가까워요. 생활관리만으로 단정하지 말고 상담하세요.",
            actions: ["금주", "과로 금지", "의료기관 상담"],
            refs: ["진단이 아닙니다"],
          },
          mid: {
            headline: "위험 구간일 수 있어요. 상담을 우선하세요.",
            actions: ["음주 중단", "의료기관 방문"],
            refs: ["교육용 안내입니다"],
          },
          senior: {
            headline: "위험 구간 가능성이 있어요. 전문 상담을 권장합니다.",
            actions: ["의료기관 방문", "임의 약 복용 주의"],
            refs: ["응급 증상 시 즉시 진료"],
          },
        },
      },
      alt: {
        ok: {
          young: {
            headline: "ALT가 참고 구간이에요. 음주·활동·수면 리듬을 유지해 보세요.",
            actions: ["과음 피하기", "규칙적 식사", "걷기"],
            refs: ["AST와 함께 보면 더 도움이 됩니다"],
          },
          mid: {
            headline: "참고 구간입니다. 중년기에는 체중·음주 관리가 특히 의미 있어요.",
            actions: ["금주 데이", "복부 관리", "수면"],
            refs: ["생활습관 참고입니다"],
          },
          senior: {
            headline: "참고 구간입니다. 무리한 음주·과로를 피하세요.",
            actions: ["수분", "휴식", "가벼운 활동"],
            refs: ["추이를 함께 확인해 보세요"],
          },
        },
        caution: {
          young: {
            headline: "주의 구간이에요. 음주·야식·피로를 줄여 보세요.",
            actions: ["금주 시도", "야식 줄이기", "수면 확보"],
            refs: ["지속 시 상담을 권장합니다"],
          },
          mid: {
            headline: "주의 구간입니다. 식사·음주·활동량을 함께 조정해 보세요.",
            actions: ["음주 줄이기", "걷기", "체중 급변 피하기"],
            refs: ["비진단 안내입니다"],
          },
          senior: {
            headline: "주의 구간입니다. 상담을 함께 고려하세요.",
            actions: ["음주 중단 시도", "휴식", "의료기관 상담"],
            refs: ["교육용 생활습관 참고입니다"],
          },
        },
        risk: {
          young: {
            headline: "위험 구간에 가까워요. 상담을 권장합니다.",
            actions: ["금주", "의료기관 상담"],
            refs: ["진단이 아닙니다"],
          },
          mid: {
            headline: "위험 구간일 수 있어요. 상담을 우선하세요.",
            actions: ["의료기관 방문"],
            refs: ["교육용 안내입니다"],
          },
          senior: {
            headline: "위험 구간 가능성이 있어요. 전문 상담을 권장합니다.",
            actions: ["의료기관 방문"],
            refs: ["자가 처치는 하지 마세요"],
          },
        },
      },
    };
  }

  function resolveLifestyleGuide(metric, status, age, sex) {
    const band = ageBandOf(age);
    const bandMeta = AGE_BAND_META[band];
    const catalog = lifestyleGuideCatalog();
    const byMetric = catalog[metric && metric.id] || {};
    const statusKey = status === "unknown" ? "ok" : status;
    const byStatus = byMetric[statusKey] || byMetric.caution || byMetric.ok || {};
    let pack = byStatus[band] || byStatus.young || byStatus.mid || byStatus.senior;

    if (!pack) {
      pack = {
        headline: metric && metric.tip
          ? metric.tip
          : "생활습관을 가볍게 점검해 보세요. (의료 진단이 아닙니다)",
        actions: ["규칙적 식사", "걷기 등 가벼운 활동", "수면·수분 챙기기"],
        refs: ["본 안내는 연령을 감안한 생활습관 참고이며 진단·처방이 아닙니다"],
      };
    }

    const actions = (pack.actions || []).slice();
    const refs = (pack.refs || []).slice();
    if (metric && metric.id === "waist" && sex === "F") {
      refs.unshift("여성 허리둘레 참고 기준을 교육용으로 함께 표기합니다");
    }
    if (metric && metric.id === "waist" && sex === "M") {
      refs.unshift("남성 허리둘레 참고 기준을 교육용으로 함께 표기합니다");
    }

    return {
      band: band,
      bandLabel: bandMeta.label,
      bandShort: bandMeta.short,
      age: age,
      status: statusKey,
      headline: pack.headline,
      actions: actions,
      refs: refs,
      disclaimer: "의학적 진단·처방이 아닌 생활습관 참고 안내입니다.",
    };
  }

  function getCheckupSummary(checkup, examId) {
    const data = checkup || defaultCheckup();
    const exam = data.exams.find((e) => e.id === examId) || data.exams[0];
    const age = data.person && data.person.age;
    const sex = data.person && data.person.sex;
    const rows = data.metrics.map((m) => {
      const hit = m.history.find((h) => h.examId === exam.id);
      const value = hit ? hit.value : null;
      const status = statusOfMetric(m, value);
      const prevExam = data.exams.find((e) => {
        const idx = data.exams.findIndex((x) => x.id === exam.id);
        return idx >= 0 && data.exams[idx + 1] && e.id === data.exams[idx + 1].id;
      });
      let delta = null;
      if (prevExam) {
        const prev = m.history.find((h) => h.examId === prevExam.id);
        if (prev && value != null) delta = Math.round((value - prev.value) * 10) / 10;
      }
      const guide = resolveLifestyleGuide(m, status, age, sex);
      return Object.assign({}, m, {
        value: value,
        status: status,
        delta: delta,
        guide: guide,
        tip: guide.headline,
      });
    });
    const attention = rows.filter((r) => r.status === "caution" || r.status === "risk" || r.status === "low");
    return {
      exam: exam,
      rows: rows,
      attention: attention,
      person: data.person,
      categories: data.categories,
      exams: data.exams,
      ageBand: ageBandOf(age),
      ageBandMeta: AGE_BAND_META[ageBandOf(age)],
    };
  }

  function setCheckupAge(age) {
    const n = Number(age);
    if (!n || n < 1 || n > 120) return load();
    return update((s) => {
      s.checkup = s.checkup || defaultCheckup();
      s.checkup.person = Object.assign({}, s.checkup.person || defaultCheckup().person, { age: n });
    });
  }

  function defaultEmployees() {
    return [
      {
        id: "e-me",
        name: "김서연",
        nick: "🥗열정적인샐러드",
        dept: "디자인팀",
        email: "seoyeon.kim@acme.com",
        empNo: "A1024",
        phone: "010-1234-5678",
        periodStart: "2026-01-01",
        periodEnd: "2026-12-31",
        status: "active",
        isMe: true,
      },
      {
        id: "e2",
        name: "박지훈",
        nick: "💧맑은물방울",
        dept: "개발팀",
        email: "jihoon.park@acme.com",
        empNo: "A2041",
        phone: "010-2345-6789",
        periodStart: "2026-03-01",
        periodEnd: "2026-08-31",
        status: "active",
      },
      {
        id: "e3",
        name: "이도윤",
        nick: "🏃‍♂️월요병탈출",
        dept: "영업팀",
        email: "doyoon.lee@acme.com",
        empNo: "A3310",
        phone: "010-3456-7890",
        periodStart: "2025-01-01",
        periodEnd: "2025-12-31",
        status: "suspended",
      },
      {
        id: "e4",
        name: "최수아",
        nick: "🥗바쁜대리님",
        dept: "경영지원",
        email: "sua.choi@acme.com",
        empNo: "A1102",
        phone: "010-4567-8901",
        periodStart: "2024-01-01",
        periodEnd: "2025-06-30",
        status: "resigned",
      },
    ];
  }

  function defaultOrgProfile() {
    return {
      companyName: "Acme Corp",
      managerName: "정현우",
      managerEmail: "wellness@acme.com",
      managerPhone: "02-1234-5678",
      logoText: "A",
      logoUrl: "",
      website: "https://www.acme.com",
      wellnessLink: "https://wellness.acme.com",
      address: "서울시 강남구 테헤란로 123",
      memo: "보건관리팀 담당 · B2B 웰니스 애드온",
    };
  }

  function defaultState() {
    return {
      tenantId: "acme",
      points: 1240,
      streak: 4,
      nickname: "🥗열정적인샐러드",
      department: "디자인팀",
      /* 회원·운영 */
      membershipType: "corporate", // corporate | public
      serviceStatus: "active", // active | suspended | resigned
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
      email: "kim@acme.com",
      empNo: "A1024",
      phone: "010-1234-5678",
      blockedTenantIds: [],
      employees: defaultEmployees(),
      goalConfigs: defaultGoalConfigs(),
      goals: { exercise: true, diet: false, water: false },
      progress: { exercise: 30, diet: 0, water: 800 },
      timeline: defaultTimeline(),
      challenges: defaultChallenges(),
      joinedChallenges: {
        "ch-water7": { progress: 4, joined: true },
      },
      challengeRanks: {
        "ch-water7": [
          { nick: "💧맑은물방울", score: 7 },
          { nick: "🥗열정적인샐러드", score: 4, me: true },
          { nick: "🏃‍♂️월요병탈출", score: 3 },
        ],
        "ch-walk5": [
          { nick: "🏃‍♂️뛰어가는대리", score: 5 },
          { nick: "🥗바쁜대리님", score: 4 },
          { nick: "💧맑은물방울", score: 3 },
        ],
        "ch-salad": [
          { nick: "🥗열정적인샐러드", score: 2, me: true },
          { nick: "🥗바쁜대리님", score: 2 },
          { nick: "💧맑은물방울", score: 1 },
        ],
      },
      deptRanks: [
        { name: "디자인팀", rate: 82, me: true },
        { name: "개발팀", rate: 71 },
        { name: "영업팀", rate: 64 },
        { name: "경영지원", rate: 59 },
      ],
      personalRanks: [
        { nick: "🥗열정적인샐러드", score: 980, me: true },
        { nick: "💧맑은물방울", score: 870 },
        { nick: "🏃‍♂️월요병탈출", score: 820 },
        { nick: "🥗바쁜대리님", score: 760 },
      ],
      contents: defaultContents(),
      screenResults: [],
      checkup: defaultCheckup(),
      orgProfile: defaultOrgProfile(),
      checkins: [
        {
          id: "ex-1",
          category: "exercise",
          label: "🏃‍♂️ 운동",
          at: "08:40",
          source: "app",
          points: 10,
          mode: "quick",
          value: 30,
          shared: false,
        },
      ],
      ledgers: [
        { id: "l0", delta: 10, balanceAfter: 1240, reason: "운동 인증", at: "어제 08:40", type: "earn" },
        { id: "l1", delta: 10, balanceAfter: 1230, reason: "수분 인증", at: "어제 15:20", type: "earn" },
        { id: "l2", delta: -3000, balanceAfter: 1220, reason: "스타벅스 교환(과거 데모)", at: "그제", type: "spend" },
      ],
      coupons: [
        { id: "c1", nick: "🥗열정적인샐러드", product: "스타벅스 아메리카노", status: "pending" },
        { id: "c2", nick: "💧맑은물방울", product: "영화 관람권", status: "pending" },
        { id: "c3", nick: "🏃‍♂️월요병탈출", product: "치킨 쿠폰", status: "sent" },
      ],
      weekStats: { daysDone: 5, daysTotal: 7, pointsEarned: 120, checkinCount: 9 },
      restMode: false,
      onboarded: true,
      alimtalkCount: 0,
      lastQuickCategory: null,
      updatedAt: Date.now(),
    };
  }

  function todayISO() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  /** 기업 전용 기능 이용 가능 여부 */
  function getAccess(state) {
    const s = state || load();
    if (s.membershipType !== "corporate") {
      return {
        corporate: false,
        reason: "public",
        label: "통합회원 · 기본 무료 서비스만 이용 가능",
        periodOk: false,
        statusOk: false,
      };
    }
    if (s.blockedTenantIds && s.blockedTenantIds.indexOf(s.tenantId) >= 0) {
      return {
        corporate: false,
        reason: "blocked",
        label: "이전 기업 접속이 차단되었습니다",
        periodOk: false,
        statusOk: false,
      };
    }
    if (s.serviceStatus === "resigned") {
      return {
        corporate: false,
        reason: "resigned",
        label: "퇴사 처리됨 · 통합회원으로 전환됩니다",
        periodOk: false,
        statusOk: false,
      };
    }
    if (s.serviceStatus === "suspended") {
      return {
        corporate: false,
        reason: "suspended",
        label: "서비스 이용 중지 · 기업 기능 일시 제한",
        periodOk: false,
        statusOk: false,
      };
    }
    const today = todayISO();
    const periodOk = (!s.periodStart || s.periodStart <= today) && (!s.periodEnd || s.periodEnd >= today);
    if (!periodOk) {
      return {
        corporate: false,
        reason: "period",
        label: "운영기간 외 · " + (s.periodStart || "?") + " ~ " + (s.periodEnd || "?"),
        periodOk: false,
        statusOk: true,
      };
    }
    return {
      corporate: true,
      reason: "ok",
      label: "기업 회원 · " + (s.periodStart || "") + " ~ " + (s.periodEnd || ""),
      periodOk: true,
      statusOk: true,
    };
  }

  function syncMeFromRoster(s) {
    const me = (s.employees || []).find((e) => e.isMe);
    if (!me) return;
    s.periodStart = me.periodStart;
    s.periodEnd = me.periodEnd;
    s.serviceStatus = me.status === "active" ? "active" : me.status;
    s.department = me.dept;
    if (me.status === "resigned" || me.status === "suspended") {
      // 기업 기능 불가 — 퇴사 시 통합회원으로
      if (me.status === "resigned") {
        s.membershipType = "public";
        s.department = "";
      }
    } else if (s.membershipType === "corporate") {
      s.membershipType = "corporate";
    }
  }

  function migrate(raw) {
    const base = defaultState();
    const merged = Object.assign({}, base, raw || {});
    if (!merged.goalConfigs) merged.goalConfigs = defaultGoalConfigs();
    Object.keys(defaultGoalConfigs()).forEach((k) => {
      merged.goalConfigs[k] = Object.assign(
        {},
        defaultGoalConfigs()[k],
        (raw && raw.goalConfigs && raw.goalConfigs[k]) || {}
      );
    });
    if (!merged.progress) merged.progress = { exercise: 0, diet: 0, water: 0 };
    if (!Array.isArray(merged.ledgers)) merged.ledgers = base.ledgers;
    if (!merged.weekStats) merged.weekStats = base.weekStats;
    if (!merged.goals) merged.goals = { exercise: false, diet: false, water: false };
    if (!merged.timeline) merged.timeline = defaultTimeline();
    if (!merged.challenges) merged.challenges = defaultChallenges();
    if (!merged.joinedChallenges) merged.joinedChallenges = base.joinedChallenges;
    if (!merged.challengeRanks) merged.challengeRanks = base.challengeRanks;
    if (!merged.deptRanks) merged.deptRanks = base.deptRanks;
    if (!merged.personalRanks) merged.personalRanks = base.personalRanks;
    if (!merged.contents) merged.contents = defaultContents();
    else {
      const base = defaultContents();
      const ids = (merged.contents || []).map((c) => c.id);
      base.forEach((c) => {
        if (ids.indexOf(c.id) < 0) merged.contents.push(c);
      });
    }
    if (!Array.isArray(merged.screenResults)) merged.screenResults = [];
    if (!merged.checkup) merged.checkup = defaultCheckup();
    if (!merged.orgProfile) merged.orgProfile = defaultOrgProfile();
    else merged.orgProfile = Object.assign({}, defaultOrgProfile(), merged.orgProfile);
    if (!Array.isArray(merged.employees)) merged.employees = defaultEmployees();
    else {
      const namePool = ["김서연", "박지훈", "이도윤", "최수아", "정민호", "한예진", "오세훈", "윤채원"];
      merged.employees = merged.employees.map((e, i) => {
        const next = Object.assign({}, e);
        if (!next.name) next.name = namePool[i % namePool.length];
        return next;
      });
    }
    if (!merged.department && merged.membershipType !== "public") merged.department = "디자인팀";
    if (!merged.membershipType) merged.membershipType = "corporate";
    if (!merged.serviceStatus) merged.serviceStatus = "active";
    if (!merged.periodStart) merged.periodStart = "2026-01-01";
    if (!merged.periodEnd) merged.periodEnd = "2026-12-31";
    if (!Array.isArray(merged.blockedTenantIds)) merged.blockedTenantIds = [];
    syncMeFromRoster(merged);
    return merged;
  }

  function load() {
    try {
      let raw = localStorage.getItem(KEY);
      if (!raw) {
        for (let i = 0; i < LEGACY_KEYS.length; i++) {
          const legacy = localStorage.getItem(LEGACY_KEYS[i]);
          if (legacy) {
            const migrated = migrate(JSON.parse(legacy));
            save(migrated);
            return migrated;
          }
        }
        return defaultState();
      }
      return migrate(JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  function save(state) {
    state.updatedAt = Date.now();
    localStorage.setItem(KEY, JSON.stringify(state));
    try {
      global.dispatchEvent(new CustomEvent("habit-demo-sync", { detail: state }));
    } catch (e) {}
    return state;
  }

  function update(mutator) {
    const s = load();
    mutator(s);
    return save(s);
  }

  function tenant(state) {
    return TENANTS[(state || load()).tenantId] || TENANTS.acme;
  }

  function applyTheme(root) {
    const t = tenant();
    const el = root || document.documentElement;
    el.style.setProperty("--primary", t.primary);
    el.style.setProperty("--primary-soft", t.primarySoft);
    el.style.setProperty("--accent", t.primary);
    document.querySelectorAll("[data-tenant-logo]").forEach((n) => (n.textContent = t.logo));
    document.querySelectorAll("[data-tenant-product]").forEach((n) => (n.textContent = t.product));
    document.querySelectorAll("[data-tenant-name]").forEach((n) => (n.textContent = t.name));
    document.querySelectorAll("[data-tenant-code]").forEach((n) => {
      if (n.tagName === "INPUT") n.value = t.code;
      else n.textContent = t.code;
    });
    document.querySelectorAll("[data-tenant-domain]").forEach((n) => (n.textContent = t.domain));
    return t;
  }

  function setTenant(id) {
    if (!TENANTS[id]) return load();
    return update((s) => {
      s.tenantId = id;
    });
  }

  function pushLedger(s, delta, reason, type) {
    s.ledgers = s.ledgers || [];
    s.ledgers.unshift({
      id: "l-" + Date.now(),
      delta,
      balanceAfter: s.points,
      reason,
      at: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
      type: type || (delta >= 0 ? "earn" : "spend"),
    });
    if (s.ledgers.length > 30) s.ledgers.length = 30;
  }

  function addCheckin(category, source, points, meta) {
    meta = meta || {};
    const pts = points == null ? 10 : points;
    return update((s) => {
      const cfg = (s.goalConfigs && s.goalConfigs[category]) || {};
      const target = cfg.target || 1;
      let value = meta.value != null ? Number(meta.value) : target;
      if (meta.mode === "quick") value = target;
      s.progress = s.progress || {};
      if (category === "water" && meta.mode === "value") {
        s.progress.water = Math.min(target, (s.progress.water || 0) + value);
        value = s.progress.water;
        s.goals.water = s.progress.water >= target;
      } else {
        s.progress[category] = value;
        s.goals[category] = true;
      }
      s.points += pts;
      s.alimtalkCount += source === "alimtalk" ? 1 : 0;
      s.lastQuickCategory = category;
      s.weekStats = s.weekStats || { daysDone: 5, daysTotal: 7, pointsEarned: 120, checkinCount: 9 };
      s.weekStats.pointsEarned += pts;
      s.weekStats.checkinCount += 1;
      const label = LABELS[category] || category;
      s.checkins.unshift({
        id: category + "-" + Date.now(),
        category,
        label,
        at: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
        source,
        points: pts,
        mode: meta.mode || "quick",
        value,
        unit: cfg.unit || "",
        shared: !!meta.shared,
      });
      if (s.checkins.length > 12) s.checkins.length = 12;
      pushLedger(s, pts, label + " 인증" + (source === "alimtalk" ? " (알림톡)" : ""), "earn");

      // 오늘 칸을 달성으로 갱신 (주간 타임라인 마지막 = 오늘)
      if (s.timeline && s.timeline.week && s.timeline.week[category]) {
        const arr = s.timeline.week[category].slice();
        arr[arr.length - 1] = s.goals[category] ? 1 : 0.5;
        s.timeline.week[category] = arr;
      }
      if (s.timeline && s.timeline.month && s.timeline.month[category]) {
        const arr = s.timeline.month[category].slice();
        arr[arr.length - 1] = s.goals[category] ? 1 : 0.5;
        s.timeline.month[category] = arr;
      }

      // 참여 중 챌린지 진행도
      Object.keys(s.joinedChallenges || {}).forEach((cid) => {
        const ch = (s.challenges || []).find((c) => c.id === cid);
        const j = s.joinedChallenges[cid];
        if (!ch || !j || !j.joined) return;
        if (ch.category === category && s.goals[category]) {
          j.progress = Math.min(ch.days, (j.progress || 0) + 1);
          const ranks = (s.challengeRanks && s.challengeRanks[cid]) || [];
          const me = ranks.find((r) => r.me);
          if (me) me.score = j.progress;
          ranks.sort((a, b) => b.score - a.score);
        }
      });
    });
  }

  function joinChallenge(id) {
    return update((s) => {
      s.joinedChallenges = s.joinedChallenges || {};
      if (!s.joinedChallenges[id]) s.joinedChallenges[id] = { progress: 0, joined: true };
      else s.joinedChallenges[id].joined = true;
      const ch = (s.challenges || []).find((c) => c.id === id);
      if (ch) ch.participants = (ch.participants || 0) + 1;
      s.challengeRanks = s.challengeRanks || {};
      if (!s.challengeRanks[id]) s.challengeRanks[id] = [];
      if (!s.challengeRanks[id].some((r) => r.me)) {
        s.challengeRanks[id].push({
          nick: s.nickname,
          score: s.joinedChallenges[id].progress || 0,
          me: true,
        });
      }
      s.challengeRanks[id].sort((a, b) => b.score - a.score);
      s.points += 5;
      pushLedger(s, 5, (ch ? ch.title : "챌린지") + " 참여 보너스", "earn");
    });
  }

  function leaveChallenge(id) {
    return update((s) => {
      if (s.joinedChallenges && s.joinedChallenges[id]) s.joinedChallenges[id].joined = false;
    });
  }

  function saveGoalConfigs(configs) {
    return update((s) => {
      s.goalConfigs = Object.assign({}, s.goalConfigs, configs);
    });
  }

  function redeem(cost, product) {
    const s = load();
    if (s.points < cost) return { ok: false, state: s };
    const next = update((st) => {
      st.points -= cost;
      st.coupons.unshift({
        id: "c-" + Date.now(),
        nick: st.nickname,
        product,
        status: "pending",
      });
      pushLedger(st, -cost, product + " 교환", "spend");
    });
    return { ok: true, state: next };
  }

  function fulfillCoupon(id) {
    return update((s) => {
      const c = s.coupons.find((x) => x.id === id);
      if (c) c.status = "sent";
    });
  }

  function setEmployeePeriod(id, start, end) {
    return update((s) => {
      const e = (s.employees || []).find((x) => x.id === id);
      if (!e) return;
      e.periodStart = start;
      e.periodEnd = end;
      if (e.isMe) {
        s.periodStart = start;
        s.periodEnd = end;
      }
    });
  }

  function setEmployeeStatus(id, status) {
    return update((s) => {
      const e = (s.employees || []).find((x) => x.id === id);
      if (!e) return;
      e.status = status;
      if (e.isMe) {
        s.serviceStatus = status === "active" ? "active" : status;
        if (status === "resigned") {
          s.membershipType = "public";
          s.department = "";
          s.blockedTenantIds = s.blockedTenantIds || [];
          if (s.blockedTenantIds.indexOf(s.tenantId) < 0) s.blockedTenantIds.push(s.tenantId);
        } else if (status === "active" && s.membershipType === "public" && !s.blockedTenantIds.includes(s.tenantId)) {
          s.membershipType = "corporate";
          s.department = e.dept;
        } else if (status === "suspended") {
          s.serviceStatus = "suspended";
        }
      }
    });
  }

  /** 대상자 등록/수정 — Admin은 실명 기준, 닉네임은 User 전용으로 내부 보관 */
  function upsertEmployee(payload) {
    payload = payload || {};
    const name = (payload.name || "").trim();
    const dept = (payload.dept || "").trim();
    if (!name) return { ok: false, error: "이름을 입력해 주세요" };
    if (!dept) return { ok: false, error: "부서를 입력해 주세요" };
    let savedId = payload.id;
    update((s) => {
      s.employees = s.employees || [];
      if (payload.id) {
        const e = s.employees.find((x) => x.id === payload.id);
        if (!e) return;
        e.name = name;
        e.dept = dept;
        e.email = payload.email || e.email;
        e.empNo = payload.empNo || e.empNo;
        e.phone = payload.phone || e.phone;
        e.periodStart = payload.periodStart || e.periodStart;
        e.periodEnd = payload.periodEnd || e.periodEnd;
        if (payload.status) e.status = payload.status;
        if (!e.nick) e.nick = "🙂" + name;
        if (e.isMe) {
          s.department = e.dept;
          s.periodStart = e.periodStart;
          s.periodEnd = e.periodEnd;
        }
      } else {
        savedId = "e-" + Date.now();
        s.employees.unshift({
          id: savedId,
          name: name,
          nick: "🙂" + name,
          dept: dept,
          email: payload.email || "—",
          empNo: payload.empNo || "—",
          phone: payload.phone || "—",
          periodStart: payload.periodStart || todayISO().slice(0, 8) + "01",
          periodEnd: payload.periodEnd || "2026-12-31",
          status: payload.status || "active",
          isMe: false,
        });
      }
    });
    return { ok: true, id: savedId };
  }

  function saveOrgProfile(profile) {
    return update((s) => {
      s.orgProfile = Object.assign({}, defaultOrgProfile(), s.orgProfile || {}, profile || {});
    });
  }

  /** 대량 운영 데모용 대상자 시드 (기존 명단 유지, 부족분만 채움) */
  function seedBulkEmployees(count) {
    count = Math.max(1, Math.min(Number(count) || 500, 1000));
    const depts = ["디자인팀", "개발팀", "영업팀", "경영지원", "인사팀", "마케팅", "생산", "품질"];
    const family = ["김", "이", "박", "최", "정", "강", "조", "윤", "장", "임"];
    const given = ["민수", "서연", "지훈", "수아", "도윤", "예진", "현우", "채원", "준호", "하은"];
    update((s) => {
      s.employees = s.employees || [];
      const existing = s.employees.slice();
      const need = count - existing.length;
      if (need <= 0) {
        s.employees = existing.slice(0, count);
        if (s.employees[0]) s.employees[0].isMe = true;
        return;
      }
      for (let i = 0; i < need; i++) {
        const n = existing.length + i + 1;
        const name = family[n % family.length] + given[n % given.length];
        const st = n % 17 === 0 ? "resigned" : n % 11 === 0 ? "suspended" : "active";
        const y = 2026;
        existing.push({
          id: "e-bulk-" + n,
          name: name,
          nick: "🙂" + name,
          dept: depts[n % depts.length],
          email: "user" + n + "@acme.com",
          empNo: "A" + String(1000 + n),
          phone: "010-" + String(1000 + (n % 9000)).padStart(4, "0") + "-" + String(1000 + ((n * 7) % 9000)).padStart(4, "0"),
          periodStart: y + "-01-01",
          periodEnd: y + (st === "resigned" ? "-06-30" : "-12-31"),
          status: st,
          isMe: false,
        });
      }
      s.employees = existing;
    });
    return load().employees.length;
  }

  function deleteEmployee(id) {
    const s = load();
    const e = (s.employees || []).find((x) => x.id === id);
    if (!e) return { ok: false, error: "대상을 찾을 수 없습니다" };
    if (e.isMe) return { ok: false, error: "데모 계정은 삭제할 수 없습니다. 퇴사 처리를 이용해 주세요" };
    update((st) => {
      st.employees = (st.employees || []).filter((x) => x.id !== id);
    });
    return { ok: true };
  }

  function saveScreenResult(payload) {
    payload = payload || {};
    return update((s) => {
      s.screenResults = s.screenResults || [];
      s.screenResults.unshift({
        id: "sr-" + Date.now(),
        screenId: payload.screenId,
        title: payload.title,
        level: payload.level,
        label: payload.label,
        tip: payload.tip,
        score: payload.score,
        at: new Date().toLocaleString("ko-KR", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
      if (s.screenResults.length > 20) s.screenResults.length = 20;
      if (payload.points) {
        s.points += payload.points;
        s.ledgers = s.ledgers || [];
        s.ledgers.unshift({
          id: "l-scr-" + Date.now(),
          delta: payload.points,
          balanceAfter: s.points,
          reason: payload.title + " 완료",
          at: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
          type: "earn",
        });
      }
    });
  }

  function setDemoMembership(type) {
    return update((s) => {
      s.membershipType = type;
      if (type === "public") {
        s.department = "";
      } else {
        s.blockedTenantIds = (s.blockedTenantIds || []).filter((id) => id !== s.tenantId);
        const me = (s.employees || []).find((e) => e.isMe);
        s.department = (me && me.dept) || "디자인팀";
        s.serviceStatus = "active";
        if (me) {
          s.periodStart = me.periodStart;
          s.periodEnd = me.periodEnd;
          me.status = "active";
        }
      }
    });
  }

  /**
   * 소속 전환: 기업코드 + 인증정보 → 새 테넌트. 기존 기업은 차단.
   */
  function switchAffiliation(payload) {
    payload = payload || {};
    const code = (payload.code || "").trim().toUpperCase();
    const found = Object.values(TENANTS).find((t) => t.code.toUpperCase() === code);
    if (!found) return { ok: false, error: "유효하지 않은 기업 코드입니다" };
    if (!payload.email && !payload.empNo && !payload.phone) {
      return { ok: false, error: "이메일·사번·휴대전화 중 하나 이상 입력해 주세요" };
    }
    const s = load();
    if (found.id === s.tenantId && s.membershipType === "corporate" && s.serviceStatus === "active") {
      return { ok: false, error: "이미 해당 기업에 소속되어 있습니다" };
    }
    if (s.blockedTenantIds && s.blockedTenantIds.indexOf(found.id) >= 0) {
      return { ok: false, error: "전환 후 차단된 기업으로는 다시 접속할 수 없습니다" };
    }
    update((st) => {
      const prev = st.tenantId;
      st.blockedTenantIds = st.blockedTenantIds || [];
      if (prev && prev !== found.id && st.blockedTenantIds.indexOf(prev) < 0) {
        st.blockedTenantIds.push(prev);
      }
      st.tenantId = found.id;
      st.membershipType = "corporate";
      st.serviceStatus = "active";
      st.email = payload.email || st.email;
      st.empNo = payload.empNo || st.empNo;
      st.phone = payload.phone || st.phone;
      st.periodStart = todayISO().slice(0, 8) + "01";
      st.periodEnd = "2026-12-31";
      st.department = payload.dept || "신규배치";
      st.employees = defaultEmployees().map((e) => {
        if (e.isMe) {
          return Object.assign({}, e, {
            dept: st.department,
            email: (st.email || "").replace(/(.{1}).+(@.+)/, "$1**$2") || e.email,
            empNo: st.empNo || e.empNo,
            periodStart: st.periodStart,
            periodEnd: st.periodEnd,
            status: "active",
          });
        }
        return e;
      });
    });
    return { ok: true, tenant: found };
  }

  function resetDemo() {
    const t = load().tenantId;
    const s = defaultState();
    s.tenantId = t;
    return save(s);
  }

  global.HabitDemo = {
    KEY,
    TENANTS,
    LABELS,
    load,
    save,
    update,
    tenant,
    applyTheme,
    setTenant,
    addCheckin,
    joinChallenge,
    leaveChallenge,
    saveGoalConfigs,
    redeem,
    fulfillCoupon,
    resetDemo,
    defaultState,
    defaultGoalConfigs,
    getAccess,
    setEmployeePeriod,
    setEmployeeStatus,
    upsertEmployee,
    deleteEmployee,
    saveScreenResult,
    saveOrgProfile,
    seedBulkEmployees,
    setDemoMembership,
    switchAffiliation,
    todayISO,
    defaultCheckup,
    statusOfMetric,
    getCheckupSummary,
    ageBandOf,
    resolveLifestyleGuide,
    setCheckupAge,
    AGE_BAND_META,
  };
})(window);
