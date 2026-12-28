/**
 * js/causal_decree.js
 * ============================================================================
 * Động cơ Phán Quyết Nhân Quả (Dân ↔ Sói Thần phản ánh nhau),
 * Quy hoạch Đảo & 4 Nhánh Tháp Tự Phát theo Học Thuyết,
 * và Hệ thống Lên Cấp / Cộng Điểm Tiềm Năng RPG (STR / VIT / AGI / INT).
 * Thuần Vanilla JS (window.BW2.CausalDecree), dùng chung cho runtime & unit test.
 */
(function (global) {
  "use strict";

  global.BW2 = global.BW2 || {};

  const DOCTRINE_META = {
    war: {
      id: "war",
      name: "Chiến Trận",
      icon: "⚔",
      color: "#ff8c52",
      desc: "Dân ưu tiên dựng Tháp Cung Tiễn, Pháo Lôi & Dân Quân bảo vệ bờ biển.",
    },
    prosperity: {
      id: "prosperity",
      name: "Phồn Vinh",
      icon: "🏛",
      color: "#f0ca6b",
      desc: "Dân mở rộng Nhà, Chợ Giao Thương & Kho Lúa, sinh dồi dào Kim Cương nuôi đồ Sói.",
    },
    spirit: {
      id: "spirit",
      name: "Linh Khí",
      icon: "✦",
      color: "#7cf5ff",
      desc: "Dân dựng Đài Linh Quang, Tháp Băng Sương & Trường Học tăng hồi phục và giảm hồi chiêu.",
    },
    feral: {
      id: "feral",
      name: "Dã Tính",
      icon: "🐺",
      color: "#e066ff",
      desc: "Dân lập Đài Chiến Thần & Tháp Băng dâng lễ tăng mạnh ATK, Chí Mạng, Hút Máu cho Sói.",
    },
  };

  const RPG_STAT_DEFS = {
    str: {
      id: "str",
      label: "Sức Mạnh",
      code: "STR",
      color: "#ff845c",
      desc: "+6 ATK · +3% ST Chí Mạng",
      atkPerPt: 6,
      critDmgPctPerPt: 3,
    },
    vit: {
      id: "vit",
      label: "Thể Lực",
      code: "VIT",
      color: "#4de69b",
      desc: "+28 Max HP · +0.6 HP/s",
      hpPerPt: 28,
      regenPerPt: 0.6,
    },
    agi: {
      id: "agi",
      label: "Nhanh Nhẹn",
      code: "AGI",
      color: "#ffe27a",
      desc: "+2.5% Chí Mạng · +3% Tốc Đánh · +1.8% Chạy",
      critPerPt: 2.5,
      atkSpeedPctPerPt: 3,
      moveSpeedPctPerPt: 1.8,
    },
    int: {
      id: "int",
      label: "Linh Lực",
      code: "INT",
      color: "#7cf5ff",
      desc: "+4% Uy Lực Kỹ Năng · +2.5% Giảm Hồi Chiêu",
      spellPctPerPt: 4,
      cdrPctPerPt: 2.5,
    },
  };

  /** 3 Hòn Đảo Chiến Dịch với luật môi trường & hệ số thưởng riêng */
  const ISLAND_DEFS = {
    sunlit: {
      id: "sunlit",
      name: "Đảo Bình Minh",
      shortName: "Bình Minh",
      icon: "☀",
      color: "#f0ca6b",
      tintRgba: "rgba(0, 0, 0, 0)",
      difficultyLabel: "Cân Bằng",
      desc: "Hòn đảo nguyên thủy ôn hòa. Nhịp độ tự xây, thời tiết và đợt Hải Quái cân bằng chuẩn mực.",
      rulesText: "Chuẩn · Thời tiết ôn hòa · Hệ số thưởng 100%",
      towerRateMult: 1.0,
      autoBuildMult: 1.0,
      wolfAtkMult: 1.0,
      wolfXpMult: 1.0,
      diamondMult: 1.0,
      enemyHpMult: 1.0,
      enemySpeedMult: 1.0,
      dreadGainMult: 1.0,
      earlySpecialWaveOffset: 0,
      guaranteedBossEpic: false,
    },
    tempest: {
      id: "tempest",
      name: "Đảo Bão Tố",
      shortName: "Bão Tố",
      icon: "⛈",
      color: "#63d2ff",
      tintRgba: "rgba(18, 52, 86, 0.22)",
      difficultyLabel: "Khắc Nghiệt",
      desc: "Quần đảo sấm chớp quanh năm. Tháp bắn cực nhanh, nhưng dân xây chậm hơn và Yêu Điểu/Pháp Sư kéo tới sớm hơn 1 đợt.",
      rulesText: "+25% Tốc bắn Tháp · -15% Tốc tự xây · Quái đặc biệt sớm 1 đợt · +20% 💎",
      towerRateMult: 1.25,
      autoBuildMult: 0.85,
      wolfAtkMult: 1.0,
      wolfXpMult: 1.08,
      diamondMult: 1.2,
      enemyHpMult: 1.08,
      enemySpeedMult: 1.06,
      dreadGainMult: 1.0,
      earlySpecialWaveOffset: 1,
      guaranteedBossEpic: false,
    },
    ashen: {
      id: "ashen",
      name: "Đảo Tro Tàn",
      shortName: "Tro Tàn",
      icon: "🌋",
      color: "#ff6b4a",
      tintRgba: "rgba(74, 22, 16, 0.24)",
      difficultyLabel: "Cực Hạn",
      desc: "Miệng núi lửa rực tro. Quái trâu và hung hãn hơn, Khiếp Sợ tăng nhanh, đổi lại Sói mạnh vượt trội và Boss chắc chắn rơi Ấn Ký Boss Sử Thi+.",
      rulesText: "Quái +20% HP & nhanh · Sói +18% ATK & +15% EXP · Boss rơi chắc Ấn Ký Sử Thi+",
      towerRateMult: 1.0,
      autoBuildMult: 0.95,
      wolfAtkMult: 1.18,
      wolfXpMult: 1.15,
      diamondMult: 1.3,
      enemyHpMult: 1.2,
      enemySpeedMult: 1.12,
      dreadGainMult: 1.35,
      earlySpecialWaveOffset: 1,
      guaranteedBossEpic: true,
    },
  };

  const ISLAND_ORDER = ["sunlit", "tempest", "ashen"];

  /** 4 Hình Thái Sói Thần gắn trực tiếp với 4 Học Thuyết (ngưỡng thức tỉnh >= 25, trễ chuyển đổi 10) */
  const DOCTRINE_WOLF_FORMS = {
    origin: {
      id: "origin",
      doctrine: null,
      name: "Sói Khởi Nguyên",
      icon: "🐺",
      color: "#9be8ff",
      ringRgba: "rgba(155, 232, 255, 0.34)",
      passiveDesc: "Đạt 25 điểm ở bất kỳ Học Thuyết nào qua Phán Quyết để thức tỉnh Hình Thái & Tuyệt Kỹ riêng.",
      lv7SkillName: "Trảm Sóng Cổ Ngữ",
      ultName: "Thánh Quang Hộ Đảo",
      ultDesc: "Hồi 40% HP Sói & Thánh Đền, đẩy lùi Hải Quái xung quanh.",
      bonuses: {},
    },
    war: {
      id: "war",
      doctrine: "war",
      name: "Chiến Lang Pháo Đài",
      icon: "⚔",
      color: "#ff9a52",
      ringRgba: "rgba(255, 154, 82, 0.50)",
      passiveDesc: "+12% ATK Sói · +15% Sát thương toàn bộ Tháp · +10% Giảm sát thương nhận vào.",
      lv7SkillName: "Hiệu Lệnh Pháo Kích",
      ultName: "Loạt Đạn Pháo Đài",
      ultDesc: "Bùng nổ 180 ST diện rộng, bật Khiên Pháo Đài 8s và tăng +50% tốc bắn toàn bộ Tháp trong 8s.",
      bonuses: { wolfAtkPct: 12, towerDmgPct: 15, wolfDamageReducePct: 10 },
    },
    prosperity: {
      id: "prosperity",
      doctrine: "prosperity",
      name: "Kim Lang Thương Đạo",
      icon: "🏛",
      color: "#f5d372",
      ringRgba: "rgba(245, 211, 114, 0.50)",
      passiveDesc: "+20% Kim Cương rơi · +20% Tốc làng tự xây · +12% Max HP Sói.",
      lv7SkillName: "Chấn Động Kim Quang",
      ultName: "Mưa Kim Bảo Thần Thương",
      ultDesc: "Hồi 45% HP Sói & Đền, quét 145 ST quang kim và kết tinh ngay +18💎 cùng 1 rương Ấn Ký.",
      bonuses: { diamondBonusPct: 20, autoBuildSpeedPct: 20, wolfHpPct: 12 },
    },
    spirit: {
      id: "spirit",
      doctrine: "spirit",
      name: "Tinh Tú Linh Lang",
      icon: "✦",
      color: "#7cf5ff",
      ringRgba: "rgba(124, 245, 255, 0.52)",
      passiveDesc: "+14% Giảm hồi chiêu · +18% Uy lực kỹ năng · Hồi +3 HP/s cho Thánh Đền.",
      lv7SkillName: "Băng Lôi Tinh Tú",
      ultName: "Thiên Băng Tinh Tú",
      ultDesc: "Đóng băng làm chậm toàn bộ quái 5s, giáng 4 tia Lôi Tinh Tú và hồi +30% HP Đền.",
      bonuses: { wolfCdrPct: 14, wolfSpellPowerPct: 18, nexusRegen: 3 },
    },
    feral: {
      id: "feral",
      doctrine: "feral",
      name: "Cuồng Lang Thâm Uyên",
      icon: "🔥",
      color: "#e65cff",
      ringRgba: "rgba(230, 92, 255, 0.52)",
      passiveDesc: "+18% ATK Sói · +10% Chí mạng · +8% Hút máu cận chiến.",
      lv7SkillName: "Huyết Trảo Xé Không",
      ultName: "Cuồng Nộ Huyết Nguyệt",
      ultDesc: "Đập đất 230 ST diện rộng + Choáng 1.5s + Cuồng Chiến 14s (+35% tốc đánh & hút máu).",
      bonuses: { wolfAtkPct: 18, wolfCritPct: 10, wolfLifestealPct: 8 },
    },
  };

  /** Hiệu ứng tiến hóa Tháp Cấp 4 Tối Thượng theo Học Thuyết (mở khóa khi Học Thuyết dẫn đầu >= 35) */
  const TIER4_UNLOCK_POINTS = 35;
  const TIER4_TOWER_META = {
    war: {
      doctrine: "war",
      title: "Tối Thượng Chiến Trận",
      color: "#ff9a52",
      desc: "Tháp Lv.4 xuyên giáp (+28% ST Boss) và Pháo Lôi giật lan tối đa 5 mục tiêu.",
    },
    prosperity: {
      doctrine: "prosperity",
      title: "Tối Thượng Kim Bảo",
      color: "#f5d372",
      desc: "Tháp Lv.4 có 25% cơ hội kết tinh +2💎 khi kết liễu quái & tăng +15% tốc bắn.",
    },
    spirit: {
      doctrine: "spirit",
      title: "Tối Thượng Linh Quang",
      color: "#7cf5ff",
      desc: "Tháp Lv.4 đóng băng cứng 1.1s & Đài Linh Quang tạo khiên hấp thụ sát thương cho Sói.",
    },
    feral: {
      doctrine: "feral",
      title: "Tối Thượng Săn Mồi",
      color: "#e65cff",
      desc: "Đạn Tháp Lv.4 khắc Dấu Ấn Săn Mồi khiến Sói gây thêm +20% sát thương lên mục tiêu đó.",
    },
  };

  /** 3 Khủng Hoảng Ngưỡng (kích hoạt khi Kính Yêu >= 80, Khiếp Sợ >= 75, hoặc Kính Yêu <= 20) */
  const THRESHOLD_CRISES = [
    {
      id: "crisis_fanatic_zeal",
      isCrisis: true,
      crisisLabel: "KHỦNG HOẢNG NGƯỠNG · KÍNH YÊU ≥ 80",
      title: "Làn Sóng Cuồng Tín Thánh Đạo",
      tag: "crisis",
      check(s) {
        return (s.devotion || 0) >= 80;
      },
      villagerVoice(s) {
        return `Lòng Kính Yêu đạt ${Math.round(s.devotion)}! Hàng chục dân làng bỏ xưởng rèn kéo về quỳ lạy quanh Thánh Đền suốt ngày đêm, đòi hiến sạch kho dự trữ để xây tượng vàng.`;
      },
      wolfReaction(s) {
        return "Sói Thần gầm trầm đẩy nhẹ đám đông lùi khỏi bức tường nứt: 'Đức tin quá nhiệt khiến họ quên mất ngoài biển vẫn còn Hải Quái. Phải dẫn dắt cơn cuồng tín này đúng hướng!'";
      },
      choices: [
        {
          id: "channel_zeal_crusade",
          stance: "order",
          title: "Biến cơn cuồng tín thành đội Thập Tự Chinh hộ đảo",
          doctrine: "war",
          doctrinePts: 16,
          immediate: { towerDmgPct: 14, towerRatePct: 10, autoBuildSpeedPct: -12, devotion: -14, dread: 10 },
          hiddenEcho: {
            delayWaves: 1,
            isBackfire: true,
            title: "Cuồng Tín Kiệt Sức · Hải Tặc Chớp Thời Cơ!",
            summary: "Xưởng làng bỏ trống quá lâu khiến bờ biển sơ hở: 3 Hải Quái đột kích bất ngờ và Đền nứt -10% HP!",
            effect: { ambushWaveCount: 3, altarDamagePct: 10, enemyAtkPct: 8 },
          },
        },
        {
          id: "embrace_sacred_miracle",
          stance: "village",
          title: "Hiến kho mở Đại Lễ — chuyển hóa đức tin thành Linh Lực",
          doctrine: "spirit",
          doctrinePts: 18,
          immediate: { wolfCdrPct: 9, nexusRegen: 2.5, healAltarPct: 35, diamonds: -18, autoBuildSpeedPct: -14, devotion: -12 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Dư Âm Thánh Ca",
            summary: "Sau buổi lễ, dân làng trở lại xưởng với tinh thần phấn chấn (+14% Tốc tự xây & +8% Max HP Sói).",
            effect: { autoBuildSpeedPct: 14, wolfHpPct: 8 },
          },
        },
        {
          id: "wolf_calm_crowd",
          stance: "wolf",
          title: "Để Sói gầm thức tỉnh — đưa dân về sản xuất & rèn Ấn Ký",
          doctrine: "prosperity",
          doctrinePts: 16,
          immediate: { diamonds: 24, autoBuildSpeedPct: 12, wolfAtkPct: -6, devotion: -18 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Đức Tin Tỉnh Táo",
            summary: "Làng cân bằng giữa tín ngưỡng và thực tế, mang về 1 Ấn Ký Sử Thi nhưng đức tin vẫn hơi nguội.",
            effect: { dropRarity: "epic", devotion: 4 },
          },
        },
      ],
    },
    {
      id: "crisis_dread_rebellion",
      isCrisis: true,
      crisisLabel: "KHỦNG HOẢNG NGƯỠNG · KHIẾP SỢ ≥ 75",
      title: "Đêm Dân Làng Đòi Bỏ Đảo",
      tag: "crisis",
      check(s) {
        return (s.dread || 0) >= 75;
      },
      villagerVoice(s) {
        return `Nỗi Khiếp Sợ chạm ngưỡng ${Math.round(s.dread)}! Một nhóm thợ đóng thuyền lén chất gỗ lên bờ cát, định căng buồm trốn khỏi hòn đảo vì sợ sự khắc nghiệt của Thần và Sói.`;
      },
      wolfReaction(s) {
        return "Sói Thần đứng chắn trước bãi cát, ánh mắt đỏ rực rồi dịu xuống: 'Nếu dùng nanh vuốt giữ họ lại, họ sẽ nghe lệnh nhưng chắc chắn có kẻ phản bội ngầm. Ngài quyết sao?'";
      },
      choices: [
        {
          id: "amnesty_and_rebuild",
          stance: "village",
          title: "Ân xá toàn bộ, mở kho đền bù lấy lại lòng dân",
          doctrine: "prosperity",
          doctrinePts: 16,
          immediate: { dread: -24, devotion: 14, autoBuildSpeedPct: 12, diamonds: -22, wolfAtkPct: -6 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Trở Về Xây Quê Hương",
            summary: "Nhóm thợ thuyền cảm kích ở lại dựng cố định 1 Đài Linh Quang và biếu +20💎!",
            effect: { diamonds: 20, autoBuildNow: "tower_aura", autoBuildNowLabel: "Đài Linh Quang" },
          },
        },
        {
          id: "iron_discipline_oath",
          stance: "wolf",
          title: "Để Sói tru đàn áp đẫm máu — biến nỗi sợ thành bạo lực",
          doctrine: "feral",
          doctrinePts: 20,
          immediate: { wolfAtkPct: 16, wolfLifestealPct: 5, autoBuildSpeedPct: -18, towerDmgPct: -10, altarDamagePct: 12, dread: 6 },
          hiddenEcho: {
            delayWaves: 1,
            isBackfire: true,
            title: "Kẻ Phản Bội Dẫn Đường Cho Hải Tặc!",
            summary: "Dân phẫn uất lén đốt đèn hiệu gọi Hải Tặc: 4 Quái đột kích bờ biển, +12% ATK Quái & -8% ST Tháp!",
            effect: { ambushWaveCount: 4, enemyAtkPct: 12, towerDmgPct: -8 },
          },
        },
        {
          id: "conscript_watch_duty",
          stance: "order",
          title: "Ép nhóm bỏ trốn sang trực gác Tháp Phòng Thủ",
          doctrine: "war",
          doctrinePts: 18,
          immediate: { towerRatePct: 14, towerDmgPct: 8, wolfHpPct: -8, dread: -14, devotion: -8 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Cựu Binh Bờ Biển",
            summary: "Đội gác quen trận mạc nhưng lòng dân vẫn nặng nề (+14💎 & +8% ST Tháp, -6 Kính Yêu).",
            effect: { diamonds: 14, towerDmgPct: 8, devotion: -6 },
          },
        },
      ],
    },
    {
      id: "crisis_faith_fracture",
      isCrisis: true,
      crisisLabel: "KHỦNG HOẢNG NGƯỠNG · KÍNH YÊU ≤ 20",
      title: "Rạn Nứt Đức Tin Tại Thánh Đền",
      tag: "crisis",
      check(s) {
        return (s.devotion || 0) <= 20 && (s.waveNumber || 0) >= 2;
      },
      villagerVoice(s) {
        return `Kính Yêu tụt xuống còn ${Math.round(s.devotion)}! Ngọn lửa thiêng trên Thánh Đền gần tắt, nhiều gia đình nghi ngờ liệu vị Thần này có thực sự che chở cho hòn đảo hay không.`;
      },
      wolfReaction(s) {
        return "Sói Thần cúi đầu chạm mũi vào chân bệ Thánh Đền, truyền linh khí vào ngọn lửa yếu ớt: 'Nếu bỏ mặc ngọn lửa này tắt, lũ quái biển sẽ tràn vào cắn xé Thánh Đền!'";
      },
      choices: [
        {
          id: "rekindle_altar_flame",
          stance: "village",
          title: "Rút thần lực & kho đá thắp lại lửa thiêng cứu Đền",
          doctrine: "spirit",
          doctrinePts: 18,
          immediate: { devotion: 22, healAltarPct: 35, diamonds: -24, wolfAtkPct: -8 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Ngọn Lửa Bất Diệt",
            summary: "Đức tin hồi sinh rực rỡ: +12% Tốc tự xây & +18💎 lễ vật mới.",
            effect: { autoBuildSpeedPct: 12, diamonds: 18, devotion: 6 },
          },
        },
        {
          id: "share_treasure_relief",
          stance: "order",
          title: "Mở kho cứu trợ và lập Hội Chợ lấy lại lòng dân",
          doctrine: "prosperity",
          doctrinePts: 16,
          immediate: { devotion: 18, autoBuildNow: "market", autoBuildNowLabel: "Chợ Giao Thương", diamonds: -20, enemyHpPct: 8 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Phố Chợ Phục Hưng",
            summary: "Tiếng cười trở lại khắp đảo (+22💎 & +8% Max HP Sói).",
            effect: { diamonds: 22, wolfHpPct: 8 },
          },
        },
        {
          id: "prove_by_blood_hunt",
          stance: "wolf",
          title: "Mặc kệ Thánh Đền — Sói tự mình săn máu chứng minh uy lực",
          doctrine: "feral",
          doctrinePts: 18,
          immediate: { wolfAtkFlat: 16, wolfCritPct: 7, dread: 14, altarDamagePct: 15 },
          hiddenEcho: {
            delayWaves: 1,
            isBackfire: true,
            title: "Lửa Đền Tắt Lịm · Hải Quái Tập Kích!",
            summary: "Thánh Đền mất hộ thể bị nứt thêm -14% HP, +10% HP Quái & 3 Hải Quái tràn lên bờ!",
            effect: { altarDamagePct: 14, ambushWaveCount: 3, enemyHpPct: 10 },
          },
        },
      ],
    },
  ];

  /** 3 Chuỗi Nhân Quả 3 Hồi (Hồi I Đợt 2 → Hồi II Đợt 5 → Hồi III Đợt 8) */
  const STORY_ARC_SCENARIOS = {
    abyss_awakening: {
      arcId: "abyss_awakening",
      arcTitle: "Chuỗi Biển Sâu Thức Giấc",
      acts: [
        {
          actNumber: 1,
          minWave: 2,
          title: "Hồi I · Tiếng Trống Dưới Đáy Vực",
          villagerVoice: () =>
            "Ngư dân vớt được một mảnh vỏ ốc khắc cổ ngữ phát sáng xanh ngoài ghềnh đá. Họ lo đó là tín hiệu của Hải Vương Leviathan đang thăm dò hòn đảo.",
          wolfReaction: () =>
            "Sói Thần ngửi mảnh vỏ ốc rồi dựng lông gáy: 'Mùi đáy vực rất nồng — phong ấn nó, nghiên cứu nó hay đập vỡ để khiêu chiến đều sẽ mở ra tương lai khác hẳn.'",
          choices: [
            {
              id: "abyss_act1_seal",
              stance: "village",
              branchTag: "sealed",
              title: "Phong ấn mảnh cổ ngữ vào Đài Linh Quang",
              doctrine: "spirit",
              doctrinePts: 18,
              immediate: { wolfCdrPct: 8, healAltarPct: 25, devotion: 8 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Ấn Chú Biển Sâu An Tĩnh",
                summary: "Phong ấn ổn định giúp Đài Linh Quang và Tháp Băng tăng uy lực (+12% ST Tháp).",
                effect: { towerDmgPct: 12 },
              },
            },
            {
              id: "abyss_act1_forge",
              stance: "order",
              branchTag: "forged",
              title: "Nấu chảy vỏ ốc để gia cố đạn Pháo Lôi",
              doctrine: "war",
              doctrinePts: 18,
              immediate: { towerDmgPct: 14, towerRatePct: 8, dread: 4 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Đạn Sét San Hô",
                summary: "Thợ rèn hoàn thiện hợp kim đáy biển (+22💎 & +10% Tốc bắn Tháp).",
                effect: { diamonds: 22, towerRatePct: 10 },
              },
            },
            {
              id: "abyss_act1_shatter",
              stance: "wolf",
              branchTag: "taunted",
              title: "Để Sói cắn vỡ vỏ ốc — gửi lời thách đấu thẳng ra biển",
              doctrine: "feral",
              doctrinePts: 18,
              immediate: { wolfAtkFlat: 15, wolfCritPct: 7, xpGain: 75, dread: 6 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Huyết Khí Biển Sâu",
                summary: "Mảnh năng lượng đáy vực thấm vào nanh Sói (+6% Hút máu & +10% ATK).",
                effect: { wolfLifestealPct: 6, wolfAtkPct: 10 },
              },
            },
          ],
        },
        {
          actNumber: 2,
          minWave: 5,
          title: "Hồi II · Thủy Triều Đen Dâng Cao",
          villagerVoice: (s, branch) =>
            branch === "sealed"
              ? "Phong ấn từ Hồi I rung chuyển dữ dội khi thủy triều đen ập vào bờ! Các pháp sư làng xin thêm linh lực để chuyển phong ấn thành bẫy băng đóng cứng đội quân biển sâu."
              : branch === "forged"
                ? "Hợp kim đáy biển từ Hồi I phát sáng cộng hưởng với bão tố ngoài khơi! Thợ rèn phát hiện có thể kết nối toàn bộ Tháp thành lưới điện phòng thủ."
                : "Lời thách đấu ở Hồi I đã đánh động tiền quân Leviathan! Sóng đen vây kín bãi cát, dân làng nín thở chờ Sói và Thần phản đòn.",
          wolfReaction: () =>
            "Sói Thần bước lên mỏm đá cao, hào quang rực cháy: 'Cơn sóng lớn nhất sắp tới rồi — chọn đúng bước này sẽ quyết định cục diện Hồi III!'",
          choices: [
            {
              id: "abyss_act2_frost_trap",
              stance: "village",
              branchTag: "frost_net",
              title: "Kích hoạt Bẫy Băng Sương khóa chặt bờ biển",
              doctrine: "spirit",
              doctrinePts: 20,
              immediate: { autoBuildNow: "tower_frost", autoBuildNowLabel: "Tháp Băng Sương", wolfCdrPct: 8, devotion: 8 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Bờ Biển Đóng Băng",
                summary: "Lớp băng cổ lưu lại trên cát (+12% Max HP Sói & +24💎).",
                effect: { wolfHpPct: 12, diamonds: 24 },
              },
            },
            {
              id: "abyss_act2_overcharge",
              stance: "order",
              branchTag: "grid_fire",
              title: "Quá tải lưới Tháp Pháo Lôi xuyên qua thủy triều",
              doctrine: "war",
              doctrinePts: 20,
              immediate: { towerDmgPct: 16, autoBuildNow: "tower_lightning", autoBuildNowLabel: "Tháp Pháo Lôi", dread: 5 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Lưới Điện Phòng Tuyến",
                summary: "Hệ thống dẫn sét vận hành trơn tru (+14% Tốc bắn Tháp & +20💎).",
                effect: { towerRatePct: 14, diamonds: 20 },
              },
            },
            {
              id: "abyss_act2_devour_tide",
              stance: "wolf",
              branchTag: "apex_hunt",
              title: "Để Sói lao thẳng vào tâm triều hấp thụ tinh hoa",
              doctrine: "feral",
              doctrinePts: 20,
              immediate: { wolfAtkPct: 14, wolfLifestealPct: 6, xpGain: 120, healWolfPct: 40 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Thợ Săn Thủy Triều",
                summary: "Sói thuần hóa năng lượng biển sâu (+8% Chí mạng & rơi Ấn Ký Sử Thi).",
                effect: { wolfCritPct: 8, dropRarity: "epic" },
              },
            },
          ],
        },
        {
          actNumber: 3,
          minWave: 8,
          title: "Hồi III · Di Sản Của Vực Thẳm",
          villagerVoice: () =>
            "Cuộc đối đầu kéo dài từ Đợt 2 nay đã đến hồi kết! Trái tim tinh thể của biển sâu nổi lên giữa vịnh — cả làng chờ phán quyết cuối cùng để khắc vào sử sách hòn đảo.",
          wolfReaction: () =>
            "Sói Thần đứng sừng sững bên Thánh Đền: 'Mọi nhân quả ta gieo từ đầu hành trình đều hội tụ tại đây. Hãy chọn di sản vĩnh viễn cho hòn đảo này!'",
          choices: [
            {
              id: "abyss_act3_crown_spirit",
              stance: "village",
              title: "Dựng Thánh Tích Biển Sâu — ban phước vĩnh cửu cho đảo",
              doctrine: "spirit",
              doctrinePts: 24,
              immediate: { wolfHpPct: 16, wolfCdrPct: 10, nexusRegen: 5, healAltarPct: 60, dropRarity: "mythic" },
              hiddenEcho: {
                delayWaves: 1,
                title: "Kỷ Nguyên Thanh Bình",
                summary: "Biển sâu thuần phục, mang tới +45💎 và +15% Tốc tự xây vĩnh viễn!",
                effect: { diamonds: 45, autoBuildSpeedPct: 15 },
              },
            },
            {
              id: "abyss_act3_citadel",
              stance: "order",
              title: "Rèn Trái Tim Biển Sâu thành lõi pháo đài bất diệt",
              doctrine: "war",
              doctrinePts: 24,
              immediate: { towerDmgPct: 22, towerRatePct: 16, diamonds: 40, dropRarity: "mythic" },
              hiddenEcho: {
                delayWaves: 1,
                title: "Pháo Đài Không Bao Giờ Gục Ngã",
                summary: "Toàn bộ 4 nhánh Tháp cộng hưởng tinh thể (+14% ATK Sói & +30💎).",
                effect: { wolfAtkPct: 14, diamonds: 30 },
              },
            },
            {
              id: "abyss_act3_ascend_wolf",
              stance: "wolf",
              title: "Hấp thụ trọn vẹn Trái Tim vào Sói Thần — hóa Huyền Thoại",
              doctrine: "feral",
              doctrinePts: 24,
              immediate: { wolfAtkPct: 20, wolfCritPct: 12, wolfLifestealPct: 8, xpGain: 220, dropRarity: "mythic" },
              hiddenEcho: {
                delayWaves: 1,
                title: "Chúa Tể Đại Dương & Đất Liền",
                summary: "Uy danh Sói Thần vang khắp vùng biển (+20 ATK & +35💎).",
                effect: { wolfAtkFlat: 20, diamonds: 35 },
              },
            },
          ],
        },
      ],
    },
    black_armada: {
      arcId: "black_armada",
      arcTitle: "Chuỗi Thương Hội Đen",
      acts: [
        {
          actNumber: 1,
          minWave: 2,
          title: "Hồi I · Con Tàu Buôn Không Cờ",
          villagerVoice: () =>
            "Một chiếc thuyền buôn bí ẩn cập bến lúc sương mù, đề nghị đổi rương Ấn Ký Cổ và Kim Cương lấy bản đồ vị trí các Tháp Phòng Thủ trên đảo.",
          wolfReaction: () =>
            "Sói Thần nhe nanh cảnh giác nhìn đoàn lái buôn: 'Chúng mang mùi thuốc súng của Hạm Trưởng Hải Tặc. Giao dịch khéo thì giàu nhanh, nhưng coi chừng nuôi ong tay áo!'",
          choices: [
            {
              id: "armada_act1_trade",
              stance: "order",
              branchTag: "traded",
              title: "Giao dịch lấy Kim Cương & bản vẽ Chợ lớn",
              doctrine: "prosperity",
              doctrinePts: 19,
              immediate: { diamonds: 38, diamondBonusPct: 14, dread: 5 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Lợi Nhuận Béo Bở",
                summary: "Thương hội gửi thêm lô hàng quý (+28💎), dù có tin đồn tàu hải tặc đang dò đường.",
                effect: { diamonds: 28, towerRatePct: 6 },
              },
            },
            {
              id: "armada_act1_seize",
              stance: "wolf",
              branchTag: "seized",
              title: "Tịch thu toàn bộ hàng lậu — đuổi thẳng ra khơi",
              doctrine: "war",
              doctrinePts: 18,
              immediate: { dropRarity: "epic", towerDmgPct: 12, dread: 8 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Kho Vũ Khí Chiến Lợi Phẩm",
                summary: "Thuốc súng tịch thu giúp Tháp tăng mạnh uy lực (+12% ST Tháp & +18💎).",
                effect: { towerDmgPct: 12, diamonds: 18 },
              },
            },
            {
              id: "armada_act1_refuse",
              stance: "village",
              branchTag: "refused",
              title: "Từ chối minh bạch — giữ bí mật phòng tuyến & uy tín đảo",
              doctrine: "spirit",
              doctrinePts: 17,
              immediate: { devotion: 12, autoBuildSpeedPct: 12, wolfHpPct: 8 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Danh Tiếng Thanh Liêm",
                summary: "Các thương nhân lương thiện tìm tới giao thương (+25💎 & +10% Tốc tự xây).",
                effect: { diamonds: 25, autoBuildSpeedPct: 10 },
              },
            },
          ],
        },
        {
          actNumber: 2,
          minWave: 5,
          title: "Hồi II · Hạm Đội Đòi Nợ Ngoài Vịnh",
          villagerVoice: (s, branch) =>
            branch === "traded"
              ? "Đúng như Sói cảnh báo ở Hồi I! Thương Hội Đen quay lại cùng hạm đội pháo thuyền đòi chia nửa kho báu của đảo nếu không sẽ nã pháo vào khu Chợ."
              : "Hạm đội của Thương Hội Đen kéo tới phong tỏa đường biển sau vụ đụng độ ở Hồi I! Dân làng xin quyết định: mua chuộc phá vỡ liên minh hay đánh phủ đầu.",
          wolfReaction: () =>
            "Sói Thần bật móng sẵn sàng lao ra bờ cát: 'Lần này chúng lộ rõ mặt hải tặc rồi. Đánh tan hạm đội này, cả kho báu của chúng sẽ thuộc về ta!'",
          choices: [
            {
              id: "armada_act2_buyout",
              stance: "order",
              title: "Dùng vàng bạc chia rẽ nội bộ hạm đội",
              doctrine: "prosperity",
              doctrinePts: 20,
              immediate: { diamondBonusPct: 16, autoBuildNow: "market", autoBuildNowLabel: "Chợ Giao Thương", devotion: 6 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Hạm Đội Rạn Nứt",
                summary: "Một tàu kho báu đào ngũ cập bến đầu hàng (+35💎 & rơi Ấn Ký Sử Thi)!",
                effect: { diamonds: 35, dropRarity: "epic" },
              },
            },
            {
              id: "armada_act2_cannon_duel",
              stance: "village",
              title: "Bắn phủ đầu bằng toàn bộ hệ thống Tháp ven biển",
              doctrine: "war",
              doctrinePts: 20,
              immediate: { towerDmgPct: 16, towerRatePct: 12, diamonds: 24 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Xác Tàu Đầy Kho Báu",
                summary: "Dân làng trục vớt mảnh thép quý (+14% ST Tháp & +26💎).",
                effect: { towerDmgPct: 14, diamonds: 26 },
              },
            },
            {
              id: "armada_act2_wolf_raid",
              stance: "wolf",
              title: "Để Sói đột kích soái hạm bẻ gãy cột buồm chỉ huy",
              doctrine: "feral",
              doctrinePts: 20,
              immediate: { wolfAtkFlat: 18, wolfSpeedPct: 10, xpGain: 120 },
              hiddenEcho: {
                delayWaves: 2,
                title: "Nỗi Khiếp Sợ Của Hải Tặc",
                summary: "Uy danh Sói khiến kẻ địch chùn bước (+10% Chí mạng & +28💎).",
                effect: { wolfCritPct: 10, diamonds: 28 },
              },
            },
          ],
        },
        {
          actNumber: 3,
          minWave: 8,
          title: "Hồi III · Đế Chế Hàng Hải Mới",
          villagerVoice: () =>
            "Thương Hội Đen đã bị khuất phục hoàn toàn! Toàn bộ tuyến hải trình giàu có nhất vùng biển nay mở rộng trước mắt Đảo Thần Thoại.",
          wolfReaction: () =>
            "Sói Thần vẫy đuôi đầy tự hào trên bến cảng: 'Từ kẻ bị đe dọa, ta đã trở thành chủ nhân của cả vùng vịnh. Hãy định đoạt kho tàng này!'",
          choices: [
            {
              id: "armada_act3_golden_age",
              stance: "order",
              title: "Mở Thời Đại Hoàng Kim — dồn tài nguyên rèn Ấn Ký Thần Thoại",
              doctrine: "prosperity",
              doctrinePts: 24,
              immediate: { diamonds: 65, diamondBonusPct: 20, autoBuildSpeedPct: 18, dropRarity: "mythic" },
              hiddenEcho: {
                delayWaves: 1,
                title: "Kho Tàng Vô Tận",
                summary: "Thuyền buôn tấp nập mang về +45💎 và +15% Max HP Sói.",
                effect: { diamonds: 45, wolfHpPct: 15 },
              },
            },
            {
              id: "armada_act3_navy_fort",
              stance: "village",
              title: "Biến hạm đội chiến lợi phẩm thành pháo đài bảo vệ đảo",
              doctrine: "war",
              doctrinePts: 24,
              immediate: { towerDmgPct: 24, towerRatePct: 14, healAltarPct: 50, dropRarity: "mythic" },
              hiddenEcho: {
                delayWaves: 1,
                title: "Hỏa Lực Bất Khả Xâm Phạm",
                summary: "Phòng tuyến đảo đạt đỉnh cao (+16% ATK Sói & +30💎).",
                effect: { wolfAtkPct: 16, diamonds: 30 },
              },
            },
            {
              id: "armada_act3_free_seas",
              stance: "wolf",
              title: "Ban tự do cho thủy thủ & trao thánh vật cho Sói Thần",
              doctrine: "spirit",
              doctrinePts: 24,
              immediate: { wolfCdrPct: 12, wolfAtkPct: 14, devotion: 16, dropRarity: "mythic" },
              hiddenEcho: {
                delayWaves: 1,
                title: "Lời Chúc Phúc Của Biển Cả",
                summary: "Thủy thủ muôn phương ca ngợi hòn đảo (+40💎 & +4 HP/s Đền).",
                effect: { diamonds: 40, nexusRegen: 4 },
              },
            },
          ],
        },
      ],
    },
  };

  const STORY_ARC_ORDER = ["abyss_awakening", "black_armada"];


  function createEmptyModifiers() {
    return {
      wolfAtkFlat: 0,
      wolfAtkPct: 0,
      wolfHpPct: 0,
      wolfCritPct: 0,
      wolfLifestealPct: 0,
      wolfCdrPct: 0,
      wolfSpeedPct: 0,
      wolfXpMultPct: 0,
      towerDmgPct: 0,
      towerRatePct: 0,
      autoBuildSpeedPct: 0,
      diamondBonusPct: 0,
      nexusRegen: 0,
      enemyHpPct: 0,
      enemyAtkPct: 0,
    };
  }

  function xpRequiredForLevel(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    return Math.round(54 + (lv - 1) * 36 + Math.pow(lv - 1, 1.42) * 10);
  }

  function formatModBadges(eff = {}, doctrine = null) {
    const out = [];
    const pushSigned = (val, label, suffix = "", goodWhenPos = true) => {
      if (!val || !Number.isFinite(val)) return;
      const sign = val > 0 ? "+" : "";
      const tone = (val > 0) === goodWhenPos ? "pos" : "neg";
      out.push({ text: `${sign}${val}${suffix} ${label}`, tone });
    };
    pushSigned(eff.wolfAtkFlat, "ATK Sói");
    pushSigned(eff.wolfAtkPct, "ATK Sói", "%");
    pushSigned(eff.wolfHpPct, "Max HP Sói", "%");
    pushSigned(eff.wolfCritPct, "Chí Mạng", "%");
    pushSigned(eff.wolfLifestealPct, "Hút Máu", "%");
    pushSigned(eff.wolfCdrPct, "Giảm Hồi Chiêu", "%");
    pushSigned(eff.wolfSpeedPct, "Tốc Chạy", "%");
    pushSigned(eff.wolfXpMultPct, "EXP Sói", "%");
    pushSigned(eff.towerDmgPct, "ST Tháp", "%");
    pushSigned(eff.towerRatePct, "Tốc Bắn Tháp", "%");
    pushSigned(eff.autoBuildSpeedPct, "Tốc Tự Xây", "%");
    pushSigned(eff.diamondBonusPct, "Tỷ Lệ 💎", "%");
    pushSigned(eff.nexusRegen, "HP Đền/s");
    pushSigned(eff.enemyHpPct, "HP Quái", "%", false);
    pushSigned(eff.enemyAtkPct, "ATK Quái", "%", false);
    if (eff.diamonds) pushSigned(eff.diamonds, "💎");
    if (eff.xpGain) pushSigned(eff.xpGain, "EXP Sói");
    if (eff.healWolfPct) out.push({ text: `Hồi ${eff.healWolfPct}% HP Sói`, tone: "pos" });
    if (eff.healAltarPct) out.push({ text: `Sửa ${eff.healAltarPct}% Đền`, tone: "pos" });
    if (eff.altarDamagePct) out.push({ text: `⚠ -${eff.altarDamagePct}% HP Đền`, tone: "neg" });
    if (eff.ambushWaveCount) out.push({ text: `⚠ Đột kích ${eff.ambushWaveCount} Hải Quái!`, tone: "neg" });
    if (eff.autoBuildNow) out.push({ text: `Dựng ngay ${eff.autoBuildNowLabel || "công trình"}`, tone: "pos" });
    if (eff.startRivalDuel) out.push({ text: "⚔ Mở Võ Đài 1v1 Thần Thú", tone: "pos" });
    if (eff.devotion) pushSigned(eff.devotion, "Kính Yêu");
    if (eff.dread) pushSigned(eff.dread, "Khiếp Sợ", "", false);
    if (doctrine && DOCTRINE_META[doctrine]) {
      const dm = DOCTRINE_META[doctrine];
      out.push({ text: `Hướng ${dm.name}`, tone: "doctrine", color: dm.color });
    }
    return out;
  }

  /**
   * 18 Tình Huống Giả Lập Phản Ánh 2 Chiều (Dân Làng ↔ Sói Thần)
   * Mỗi tình huống có:
   *  - điều kiện kích hoạt từ trạng thái thực của hòn đảo
   *  - lời thoại Dân Làng & lời phản ứng Sói Thần thay đổi động theo trạng thái
   *  - 3 hướng phán quyết: minh bạch chỉ số tức thì, ẩn Hậu Quả Trễ (hiddenEcho)
   */
  const MIRROR_SCENARIOS = [
    {
      id: "first_bastion_debate",
      title: "Phòng Tuyến Bờ Biển Đầu Tiên",
      tag: "defense",
      score(s) {
        return s.waveNumber <= 2 ? 95 : 15;
      },
      villagerVoice(s) {
        return `Bờ biển đã lộ bóng thuyền Hải Tặc! Dân làng xin dựng tháp phòng thủ quanh đền để giữ mạng cho người già và trẻ nhỏ (hiện có ${s.towerCount} tháp).`;
      },
      wolfReaction(s) {
        return s.dread > s.devotion
          ? "Sói Thần khịt mũi gầm thấp: 'Lũ tường gỗ yếu ớt chỉ làm vướng bước săn mồi. Hãy dồn sức mạnh vào vuốt nanh của ta!'"
          : "Sói Thần liếc nhìn bờ cát rồi nhìn dân làng: 'Ta sẽ xông lên trước, nhưng nếu có tháp băng hoặc cung tiễn yểm trợ, ta có thể chặn cả hạm đội.'";
      },
      choices: [
        {
          id: "build_iron_ring",
          stance: "village",
          title: "Chuẩn y lập vòng Tháp Phòng Thủ",
          doctrine: "war",
          doctrinePts: 16,
          immediate: { towerDmgPct: 12, autoBuildSpeedPct: 15, devotion: 8, autoBuildNow: "tower", autoBuildNowLabel: "Tháp Cung Tiễn" },
          hiddenEcho: {
            delayWaves: 1,
            title: "Thợ Rèn Làng Quen Tay",
            summary: "Nhờ được xây tháp từ sớm, thợ làng tự tìm ra mũi tên sắc hơn và bắn nhanh hơn.",
            effect: { towerRatePct: 12, diamonds: 14, devotion: 4 },
          },
        },
        {
          id: "hone_wolf_fangs",
          stance: "wolf",
          title: "Dồn tài lực rèn bản năng Sói Thần",
          doctrine: "feral",
          doctrinePts: 16,
          immediate: { wolfAtkFlat: 10, wolfCritPct: 6, xpGain: 55, dread: 7 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Bản Năng Lãnh Chúa Bờ Biển",
            summary: "Sói quen tự gánh mũi tiên phong nên càng đánh càng hút sinh lực mạnh, nhưng dân e dè chậm xây nhà.",
            effect: { wolfLifestealPct: 6, autoBuildSpeedPct: -8, dread: 6 },
          },
        },
        {
          id: "frost_harmony",
          stance: "order",
          title: "Dựng Tháp Băng làm chậm để Sói kết liễu",
          doctrine: "spirit",
          doctrinePts: 15,
          immediate: { wolfCdrPct: 6, towerDmgPct: 6, devotion: 4, autoBuildNow: "tower_frost", autoBuildNowLabel: "Tháp Băng Sương" },
          hiddenEcho: {
            delayWaves: 2,
            title: "Cộng Hưởng Băng Phong",
            summary: "Dân và Sói phối hợp nhịp nhàng giữa làn sương băng, gia tăng khả năng hồi sức quanh Thánh Đền.",
            effect: { nexusRegen: 2.5, wolfHpPct: 8, devotion: 6 },
          },
        },
      ],
    },
    {
      id: "market_vs_arsenal",
      title: "Đất Vàng Nên Mở Chợ Hay Đúc Pháo Lôi?",
      tag: "economy",
      score(s) {
        return s.waveNumber >= 1 && s.marketCount < 2 ? 78 : 30;
      },
      villagerVoice(s) {
        return `Bãi đất phía Đông vừa dọn xong. Thương nhân trong làng muốn mở Chợ Đảo đổi lấy Kim Cương, nhưng nhóm dân quân lại đòi dựng Tháp Pháo Lôi chặn Cua Đá.`;
      },
      wolfReaction(s) {
        return s.wolfLevel >= 7
          ? "Chiến Lang 2 Chân khoanh tay trầm giọng: 'Kim Cương giúp cường hóa Ấn Ký của ta sắc bén hơn — nhưng Đền đổ thì mọi kho báu đều thành tro.'"
          : "Sói Thần vẫy đuôi nhìn ánh lấp lánh của tinh thể Kim Cương rồi quay sang gầm nhẹ về phía ghềnh đá.";
      },
      choices: [
        {
          id: "open_island_market",
          stance: "village",
          title: "Mở Chợ Giao Thương sinh Kim Cương",
          doctrine: "prosperity",
          doctrinePts: 18,
          immediate: { diamonds: 24, diamondBonusPct: 12, devotion: 7, autoBuildNow: "market", autoBuildNowLabel: "Chợ Giao Thương" },
          hiddenEcho: {
            delayWaves: 2,
            title: "Thương Đoàn Đêm Mang Ấn Ký Lạ",
            summary: "Chợ đảo nức tiếng thu hút thương nhân ngoài khơi dâng tặng một rương Ấn Ký Hiếm/Sử Thi!",
            effect: { dropRarity: "epic", diamonds: 18, devotion: 5 },
          },
        },
        {
          id: "erect_lightning_tower",
          stance: "order",
          title: "Ưu tiên dựng ngay Tháp Pháo Lôi",
          doctrine: "war",
          doctrinePts: 18,
          immediate: { towerDmgPct: 14, towerRatePct: 8, dread: 4, autoBuildNow: "tower_lightning", autoBuildNowLabel: "Tháp Pháo Lôi" },
          hiddenEcho: {
            delayWaves: 2,
            title: "Cột Thu Lôi Tự Nạp Điện",
            summary: "Tia sét từ Tháp Pháo Lôi tích tụ vào bờm Sói Thần, giúp kỹ năng hồi nhanh hơn.",
            effect: { wolfCdrPct: 7, towerDmgPct: 8 },
          },
        },
        {
          id: "tax_for_wolf_forge",
          stance: "wolf",
          title: "Thu thuế gắt gom Kim Cương cho Sói",
          doctrine: "feral",
          doctrinePts: 14,
          immediate: { diamonds: 34, wolfAtkPct: 8, dread: 11, devotion: -6 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Tiếng Thở Dài Sau Quầy Hàng",
            summary: "Dân đóng thuế đủ nhưng mất hứng mở rộng làng (-10% tốc tự xây), bù lại Sói cực kỳ sung sức.",
            effect: { autoBuildSpeedPct: -10, wolfCritPct: 6, dread: 5 },
          },
        },
      ],
    },
    {
      id: "wounded_wolf_care",
      title: "Sói Thần Đẫm Máu Sau Trận Chiến",
      tag: "injury",
      score(s) {
        return s.wolfHpRatio < 0.72 ? 115 : 22;
      },
      villagerVoice(s) {
        return `Sói Thần vừa hứng trọn đòn công phá thay cả làng (HP còn ${Math.round(s.wolfHpRatio * 100)}%). Các thầy thuốc xin lập Đài Linh Quang để chữa lành cho Ngài!`;
      },
      wolfReaction(s) {
        return s.devotion >= s.dread
          ? "Sói Thần liếm vết thương, ánh mắt dịu xuống khi thấy lũ trẻ đem cỏ thuốc lại gần Đền."
          : "Sói Thần gầm vang xua người lại gần: 'Đừng thương hại ta! Vết sẹo chỉ khiến nanh vuốt của ta thêm khát máu!'";
      },
      choices: [
        {
          id: "build_aura_sanctuary",
          stance: "village",
          title: "Cho dân lập Đài Linh Quang chữa lành",
          doctrine: "spirit",
          doctrinePts: 18,
          immediate: { healWolfPct: 45, wolfHpPct: 10, devotion: 10, autoBuildNow: "tower_aura", autoBuildNowLabel: "Đài Linh Quang" },
          hiddenEcho: {
            delayWaves: 1,
            title: "Lời Nguyện Chữa Lành Lan Tỏa",
            summary: "Dân làng quen chăm sóc Sói Thần: mỗi khi Đền bị đánh đều tự động hồi phục nhanh hơn.",
            effect: { nexusRegen: 3.5, wolfHpPct: 8, devotion: 6 },
          },
        },
        {
          id: "embrace_battle_scars",
          stance: "wolf",
          title: "Tôi luyện vết thương thành chiến ý",
          doctrine: "feral",
          doctrinePts: 18,
          immediate: { wolfAtkFlat: 12, wolfLifestealPct: 6, dread: 8, xpGain: 60 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Huyết Mạch Chiến Lang Bất Khuất",
            summary: "Những vết sẹo hóa thành giáp tự nhiên, tăng mạnh sát thương chí mạng và sức chịu đựng.",
            effect: { wolfAtkPct: 10, wolfHpPct: 8 },
          },
        },
        {
          id: "fortify_militia_shield",
          stance: "order",
          title: "Lập đội Dân Quân chia lửa tuyến đầu",
          doctrine: "war",
          doctrinePts: 15,
          immediate: { healWolfPct: 25, towerRatePct: 10, autoBuildSpeedPct: 10, devotion: 5 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Kỷ Luật Phối Hợp Tuyến Đầu",
            summary: "Tháp và Dân Quân giữ chân kẻ địch chuẩn xác hơn, thưởng thêm Kim Cương chiến lợi phẩm.",
            effect: { towerDmgPct: 10, diamonds: 20 },
          },
        },
      ],
    },
    {
      id: "fear_shadow_over_village",
      title: "Bóng Dáng Khiếp Sợ Bao Trùm Làng",
      tag: "social",
      score(s) {
        return s.dread - s.devotion >= 12 ? 120 : 18;
      },
      villagerVoice(s) {
        return `Trưởng làng run giọng quỳ trước Đền: 'Dân làng đang quá khiếp sợ uy áp của Sói Thần (Khiếp Sợ ${s.dread} / Kính Yêu ${s.devotion}). Nhiều người định bỏ thuyền rời đảo!'`;
      },
      wolfReaction(s) {
        return "Sói Thần nhìn thẳng vào đám đông đang lùi bước, đôi mắt rực sáng: 'Kẻ yếu chỉ biết kính trọng sức mạnh tuyệt đối — hoặc hãy cho họ thấy ta thực sự che chở ai.'";
      },
      choices: [
        {
          id: "wolf_kneel_oath",
          stance: "village",
          title: "Lệnh Sói thu uy áp, thề hộ vệ dân",
          doctrine: "spirit",
          doctrinePts: 16,
          immediate: { devotion: 16, dread: -12, autoBuildSpeedPct: 16, healAltarPct: 25 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Tình Làng Ấm Lại Sau Cơn Sợ",
            summary: "Dân làng ở lại hăng hái dựng thêm nhà cửa và dâng lễ vật cảm tạ Thần.",
            effect: { diamonds: 25, autoBuildSpeedPct: 10, devotion: 8 },
          },
        },
        {
          id: "rule_by_iron_awe",
          stance: "wolf",
          title: "Duy trì Thiết Luật — sợ hãi sinh kỷ luật",
          doctrine: "feral",
          doctrinePts: 18,
          immediate: { wolfAtkPct: 14, wolfCritPct: 8, dread: 10, devotion: -5 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Lao Dịch Cực Hạn Dưới Uy Quyền",
            summary: "Dân răm rắp rèn vũ khí thâu đêm giúp tháp mạnh hẳn lên, nhưng một nhóm nhỏ bất mãn làm giảm hồi máu Đền.",
            effect: { towerDmgPct: 15, nexusRegen: -1.5, diamonds: 22 },
          },
        },
        {
          id: "festival_of_spoils",
          stance: "order",
          title: "Chia chiến lợi phẩm mở tiệc trấn an",
          doctrine: "prosperity",
          doctrinePts: 16,
          immediate: { devotion: 9, dread: -5, diamondBonusPct: 10, wolfHpPct: 6 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Hội Chợ Chiến Thắng Định Kỳ",
            summary: "Cả dân lẫn Sói tìm được tiếng nói chung qua chiến thắng: tăng đồng đều cả EXP lẫn Kim Cương.",
            effect: { wolfXpMultPct: 12, diamonds: 20, devotion: 5 },
          },
        },
      ],
    },
    {
      id: "boss_omen_horizon",
      title: "Điềm Báo Cự Thú Từ Đường Chân Trời",
      tag: "boss",
      score(s) {
        return (s.waveNumber + 1) % 3 === 0 ? 115 : 28;
      },
      villagerVoice(s) {
        return `Sóng biển ngoài khơi đổi màu đen kịt — một Cự Thú Boss sắp đổ bộ vào Đợt ${s.waveNumber + 1}! Thợ làng hỏi nên gia cố Thánh Đền hay đúc đạn phá giáp?`;
      },
      wolfReaction(s) {
        return "Sói Thần dựng lông gáy, tru một tiếng dài vang khắp đảo: 'Cuối cùng cũng có con mồi xứng tầm! Hãy để ta đón đầu nó!'";
      },
      choices: [
        {
          id: "armor_piercing_towers",
          stance: "order",
          title: "Đúc mũi tên & sét chuyên phá giáp Boss",
          doctrine: "war",
          doctrinePts: 18,
          immediate: { towerDmgPct: 16, towerRatePct: 8, autoBuildNow: "tower_lightning", autoBuildNowLabel: "Tháp Pháo Lôi" },
          hiddenEcho: {
            delayWaves: 1,
            title: "Chiến Công Phá Giáp Cự Thú",
            summary: "Mảnh giáp Boss sau trận được thợ làng tận dụng để nâng cấp toàn bộ phòng tuyến!",
            effect: { towerDmgPct: 10, diamonds: 26 },
          },
        },
        {
          id: "blood_duel_blessing",
          stance: "wolf",
          title: "Ban Huyết Ấn cho Sói quyết đấu tay đôi",
          doctrine: "feral",
          doctrinePts: 18,
          immediate: { wolfAtkFlat: 15, wolfLifestealPct: 7, wolfCritPct: 7, dread: 6 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Danh Tiếng Lang Vương Săn Boss",
            summary: "Khí phách đánh Boss khiến tinh linh biển phải dâng tặng một Ấn Ký Sử Thi!",
            effect: { dropRarity: "epic", xpGain: 90 },
          },
        },
        {
          id: "sanctuary_ward_altar",
          stance: "village",
          title: "Bọc kết giới Linh Quang bảo vệ Thánh Đền",
          doctrine: "spirit",
          doctrinePts: 16,
          immediate: { healAltarPct: 45, nexusRegen: 3.5, wolfCdrPct: 7, devotion: 9 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Kết Giới Thánh Đền Bền Vững",
            summary: "Hào quang cổ ngữ còn lưu lại trên bậc thềm Đền giúp Sói nhận thêm +12% Max HP.",
            effect: { wolfHpPct: 12, devotion: 6 },
          },
        },
      ],
    },
    {
      id: "biped_awakening_awe",
      title: "Dân Làng Trước Hình Thái Chiến Lang 2 Chân",
      tag: "evolution",
      score(s) {
        return s.wolfLevel >= 7 && !s.seenIds.has("biped_awakening_awe") ? 140 : 0;
      },
      villagerVoice(s) {
        return `Cả hòn đảo sững sờ khi thấy Sói Thần đứng thẳng 2 chân như vị chiến thần cổ đại (Lv.${s.wolfLevel})! Các bô lão xin dựng tượng tôn thờ, còn thanh niên xin theo học võ nghệ.`;
      },
      wolfReaction(s) {
        return "Chiến Lang 2 Chân nắm chặt vuốt sét, ánh mắt trầm tĩnh đầy uy nghiêm: 'Hình hài mới không phải để đứng trên bệ đá. Hãy chọn con đường xứng đáng với sức mạnh này.'";
      },
      choices: [
        {
          id: "train_war_disciples",
          stance: "order",
          title: "Mở trường luyện chiến binh cùng Sói",
          doctrine: "war",
          doctrinePts: 20,
          immediate: { wolfAtkPct: 10, towerRatePct: 14, autoBuildSpeedPct: 12, devotion: 8 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Đội Cận Vệ Bạch Lang",
            summary: "Thế hệ dân quân học theo thế đánh của Chiến Lang giúp toàn bộ tháp tăng sát thương vượt bậc.",
            effect: { towerDmgPct: 16, wolfCritPct: 6, diamonds: 24 },
          },
        },
        {
          id: "ascend_mythic_avatar",
          stance: "wolf",
          title: "Hấp thụ toàn bộ linh khí đột phá bản thể",
          doctrine: "feral",
          doctrinePts: 20,
          immediate: { wolfAtkFlat: 20, wolfHpPct: 14, wolfLifestealPct: 6, dread: 9 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Uy Lực Thượng Cổ Thức Tỉnh",
            summary: "Từng bước chân của Chiến Lang rung chuyển mặt đất: mở khóa rương Ấn Ký Thần Thoại/Sử Thi!",
            effect: { dropRarity: "mythic", wolfAtkPct: 10 },
          },
        },
        {
          id: "golden_statue_pilgrims",
          stance: "village",
          title: "Dựng Đài Thần lan tỏa danh tiếng khắp biển",
          doctrine: "prosperity",
          doctrinePts: 20,
          immediate: { diamonds: 40, diamondBonusPct: 15, devotion: 14, autoBuildNow: "shrine", autoBuildNowLabel: "Đài Chiến Thần" },
          hiddenEcho: {
            delayWaves: 1,
            title: "Lễ Triều Cống Từ Đảo Lân Cận",
            summary: "Danh tiếng Chiến Lang thu hút thuyền triều cống chở đầy Kim Cương và Cổ Vật!",
            effect: { diamonds: 36, dropRarity: "epic", devotion: 6 },
          },
        },
      ],
    },
    {
      id: "harpy_sky_raid",
      title: "Bóng Cánh Yêu Điểu Lượn Trên Mái Nhà",
      tag: "aerial",
      score(s) {
        return s.waveNumber >= 2 ? 72 : 12;
      },
      villagerVoice(s) {
        return `Đàn Yêu Điểu Hải Tặc liên tục sà xuống quấy phá mái nhà! Dân làng kiến nghị xây thêm Tháp Cung Tiễn bắn tầm cao thay vì chờ Sói chạy đuổi từng con.`;
      },
      wolfReaction(s) {
        return "Sói Thần ngẩng đầu gầm gừ về phía bầu trời, tia sét xanh lách tách quanh vai: 'Cứ để chúng sà xuống — một cú Gầm Địa Chấn là đủ kéo sạch cánh chúng!'";
      },
      choices: [
        {
          id: "sky_arrow_network",
          stance: "village",
          title: "Dựng mạng lưới Tháp Cung Tiễn phòng không",
          doctrine: "war",
          doctrinePts: 16,
          immediate: { towerRatePct: 14, towerDmgPct: 8, devotion: 6, autoBuildNow: "tower", autoBuildNowLabel: "Tháp Cung Tiễn" },
          hiddenEcho: {
            delayWaves: 2,
            title: "Xạ Thủ Bầu Trời",
            summary: "Các tháp cung tiễn quen ngắm bắn mục tiêu bay, gia tăng thêm sát thương cho toàn tuyến phòng thủ.",
            effect: { towerDmgPct: 12, diamonds: 18 },
          },
        },
        {
          id: "storm_roar_training",
          stance: "wolf",
          title: "Cường hóa sấm sét chống không cho Sói",
          doctrine: "spirit",
          doctrinePts: 16,
          immediate: { wolfCdrPct: 9, wolfAtkFlat: 9, wolfSpeedPct: 8 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Lôi Điện Dẫn Lối",
            summary: "Kỹ năng của Sói tích điện mạnh hơn, tăng chí mạng và EXP săn quái.",
            effect: { wolfCritPct: 7, wolfXpMultPct: 12 },
          },
        },
        {
          id: "bait_and_harvest",
          stance: "order",
          title: "Đặt mồi nhử trên mái nhà để thu chiến lợi phẩm",
          doctrine: "prosperity",
          doctrinePts: 14,
          immediate: { diamonds: 28, diamondBonusPct: 10, dread: 6 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Bẫy Lông Vũ Đổi Ngọc",
            summary: "Lông Yêu Điểu bán được giá cao (+24💎), nhưng vài mái nhà bị xước cần sửa chữa.",
            effect: { diamonds: 24, healAltarPct: -10, devotion: -4 },
          },
        },
      ],
    },
    {
      id: "shaman_curse_mist",
      title: "Sương Xanh Pháp Sư Hải Tặc",
      tag: "magic",
      score(s) {
        return s.waveNumber >= 3 ? 76 : 10;
      },
      villagerVoice(s) {
        return `Sau lần Pháp Sư Hải Tặc đặt chân lên bờ, giếng nước đầu làng nhuốm ánh xanh kỳ lạ. Học giả tại Trường Học xin giải mã ma pháp này để khắc chế khiên của chúng.`;
      },
      wolfReaction(s) {
        return "Sói Thần đánh hơi làn sương xanh, đôi tai dựng thẳng: 'Tà khí đó rất độc nhưng chứa linh lực đậm đặc. Đốt sạch hay hấp thụ đều do Ngài định đoạt.'";
      },
      choices: [
        {
          id: "purify_well_spirit",
          stance: "village",
          title: "Thanh tẩy giếng bằng Đài Linh Quang",
          doctrine: "spirit",
          doctrinePts: 17,
          immediate: { healWolfPct: 35, healAltarPct: 30, wolfCdrPct: 8, devotion: 9 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Mạch Nước Thanh Tịnh",
            summary: "Nguồn nước sạch giúp cả đảo khỏe mạnh: tăng tốc tự xây và hồi máu thụ động cho Thánh Đền.",
            effect: { autoBuildSpeedPct: 14, nexusRegen: 2.5, devotion: 5 },
          },
        },
        {
          id: "decode_anti_shield",
          stance: "order",
          title: "Cho Trường Học giải mã ma pháp phá khiên",
          doctrine: "prosperity",
          doctrinePts: 15,
          immediate: { towerDmgPct: 12, wolfXpMultPct: 14, diamonds: 16, autoBuildNow: "school", autoBuildNowLabel: "Trường Học" },
          hiddenEcho: {
            delayWaves: 2,
            title: "Bản Thảo Phá Ma Pháp",
            summary: "Học giả truyền lại bí thuật giúp Sói tăng mạnh sát thương và tỷ lệ chí mạng!",
            effect: { wolfAtkPct: 10, wolfCritPct: 6, diamonds: 20 },
          },
        },
        {
          id: "absorb_curse_core",
          stance: "wolf",
          title: "Để Sói nuốt lõi sương xanh tăng bạo lực",
          doctrine: "feral",
          doctrinePts: 18,
          immediate: { wolfAtkFlat: 16, wolfLifestealPct: 7, dread: 9, devotion: -4 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Phản Phệ Tà Khí Hóa Thần Lực",
            summary: "Cơn sốt qua đi để lại lớp vảy băng-điện dày cứng: +12% Max HP & +8% Giảm Hồi Chiêu!",
            effect: { wolfHpPct: 12, wolfCdrPct: 8 },
          },
        },
      ],
    },
    {
      id: "auto_expansion_boom",
      title: "Làn Sóng Dân Tự Mở Rộng Làng",
      tag: "growth",
      score(s) {
        return s.buildingCount >= 3 ? 68 : 25;
      },
      villagerVoice(s) {
        return `Hòn đảo nay đã mọc ${s.buildingCount} công trình sầm uất! Dân làng hào hứng xin mở rộng thêm khu dân cư và kho bãi, nhưng lo càng rộng càng khó bảo vệ trước Hải Quái.`;
      },
      wolfReaction(s) {
        return "Sói Thần phóng tầm mắt bao quát khắp bờ biển: 'Làng càng rộng, ta càng cần chạy nhanh hơn — hoặc dựng thêm Tháp Băng khóa chân địch từ xa.'";
      },
      choices: [
        {
          id: "expand_prosperous_town",
          stance: "village",
          title: "Khuyến khích tự phát triển đô thị phồn vinh",
          doctrine: "prosperity",
          doctrinePts: 18,
          immediate: { autoBuildSpeedPct: 20, diamondBonusPct: 14, devotion: 8, autoBuildNow: "house", autoBuildNowLabel: "Nhà Dân" },
          hiddenEcho: {
            delayWaves: 2,
            title: "Phố Cảng Sầm Uất",
            summary: "Thuế giao thương tự động chảy về kho mỗi đợt: tặng ngay +32💎 & +10% Tốc tự xây!",
            effect: { diamonds: 32, autoBuildSpeedPct: 10 },
          },
        },
        {
          id: "frost_perimeter_belt",
          stance: "order",
          title: "Siết chặt vành đai Tháp Băng quanh làng",
          doctrine: "spirit",
          doctrinePts: 17,
          immediate: { towerRatePct: 12, towerDmgPct: 10, autoBuildNow: "tower_frost", autoBuildNowLabel: "Tháp Băng Sương" },
          hiddenEcho: {
            delayWaves: 2,
            title: "Vành Đai Sương Giá Bất Khả Xâm Phạm",
            summary: "Lớp băng quanh đảo khiến kẻ địch lộ sơ hở, tăng sức mạnh cho cả Sói và phòng tuyến.",
            effect: { towerDmgPct: 12, wolfCritPct: 6 },
          },
        },
        {
          id: "swift_wolf_patrol",
          stance: "wolf",
          title: "Tăng tốc tuần tra để Sói bao trọn hòn đảo",
          doctrine: "feral",
          doctrinePts: 16,
          immediate: { wolfSpeedPct: 14, wolfAtkFlat: 10, wolfXpMultPct: 12, dread: 4 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Bước Chạy Xé Gió",
            summary: "Tốc độ phản ứng thần tốc giúp Sói tích nộ và giảm hồi chiêu nhanh hơn.",
            effect: { wolfCdrPct: 8, wolfSpeedPct: 6 },
          },
        },
      ],
    },
    {
      id: "broken_shrine_relic",
      title: "Cổ Vật Bị Sóng Đánh Dạt Vào Ghềnh Đá",
      tag: "relic",
      score(s) {
        return s.waveNumber >= 2 ? 70 : 35;
      },
      villagerVoice(s) {
        return `Ngư dân kéo lưới vướng một khối tinh thạch cổ phát sáng rực rỡ. Thợ rèn muốn đập ra lấy bụi Kim Cương nâng cấp tháp, còn bô lão muốn dâng nguyên vẹn cho Sói Thần.`;
      },
      wolfReaction(s) {
        return "Sói Thần chăm chú nhìn khối tinh thạch rung nhẹ theo nhịp tim mình: 'Bên trong nó có hơi thở của chiến thần đời trước...'";
      },
      choices: [
        {
          id: "offer_relic_to_wolf",
          stance: "wolf",
          title: "Dâng nguyên vẹn tinh thạch cho Sói Thần",
          doctrine: "feral",
          doctrinePts: 17,
          immediate: { xpGain: 85, wolfAtkPct: 9, wolfHpPct: 8, dread: 3 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Tinh Thạch Kết Tinh Thành Ấn Ký",
            summary: "Linh lực tinh thạch hóa thành một món Ấn Ký Sử Thi hoàn chỉnh rơi ngay dưới chân Sói!",
            effect: { dropRarity: "epic", wolfCritPct: 5 },
          },
        },
        {
          id: "crush_for_diamonds",
          stance: "village",
          title: "Nghiền lấy Kim Cương đầu tư chợ & kho đồ",
          doctrine: "prosperity",
          doctrinePts: 17,
          immediate: { diamonds: 36, diamondBonusPct: 10, devotion: 5 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Tay Nghề Chế Tác Nâng Tầm",
            summary: "Thợ kim hoàn học được cách mài ngọc cổ: +20💎 & +12% tốc độ tự xây công trình!",
            effect: { diamonds: 20, autoBuildSpeedPct: 12 },
          },
        },
        {
          id: "embed_into_altar",
          stance: "order",
          title: "Khảm tinh thạch vào đỉnh Thánh Đền",
          doctrine: "spirit",
          doctrinePts: 18,
          immediate: { healAltarPct: 40, nexusRegen: 3, towerDmgPct: 10, devotion: 8 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Ngọn Hải Đăng Cổ Ngữ",
            summary: "Ánh sáng từ đỉnh Đền dẫn lối cho tia sét và hồi sinh lực cho Sói Thần.",
            effect: { wolfCdrPct: 8, towerRatePct: 10 },
          },
        },
      ],
    },
    {
      id: "devotion_golden_age",
      title: "Lòng Dân Đồng Lòng Dưới Ánh Thánh Đền",
      tag: "devotion",
      score(s) {
        return s.devotion >= 58 ? 105 : 20;
      },
      villagerVoice(s) {
        return `Kính Yêu đang dâng cao rực rỡ (${s.devotion})! Dân làng tự nguyện góp công ngày đêm — họ hỏi Ngài muốn hướng sức mạnh đoàn kết này về đâu?`;
      },
      wolfReaction(s) {
        return "Sói Thần ngẩng cao đầu giữa vòng dân làng đang reo hò, ánh hào quang xanh dịu lan tỏa quanh thân: 'Khi họ tin ta, ta sẽ không để bất kỳ kẻ thù nào chạm tới bậc thềm Đền.'";
      },
      choices: [
        {
          id: "people_fortress_pact",
          stance: "village",
          title: "Dồn công lực dựng thành lũy bất khả xâm phạm",
          doctrine: "war",
          doctrinePts: 18,
          immediate: { towerDmgPct: 14, towerRatePct: 12, autoBuildSpeedPct: 15, devotion: 6 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Ý Chí Sắt Đá Toàn Đảo",
            summary: "Từng viên đá trên tháp đều mang lời thề giữ đảo: Đền tự hồi máu và tăng thêm sức mạnh phòng tuyến!",
            effect: { nexusRegen: 3, towerDmgPct: 10, diamonds: 22 },
          },
        },
        {
          id: "bless_wolf_champion",
          stance: "wolf",
          title: "Chuyển hóa lòng tin thành thần lực cho Sói",
          doctrine: "spirit",
          doctrinePts: 18,
          immediate: { wolfHpPct: 14, wolfAtkPct: 10, wolfCdrPct: 8, healWolfPct: 40 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Hào Quang Hộ Quốc Thần Thú",
            summary: "Lòng tin thuần khiết kết tụ thành điểm kinh nghiệm dồi dào và hút máu nhẹ cho Sói.",
            effect: { xpGain: 95, wolfLifestealPct: 5 },
          },
        },
        {
          id: "trade_golden_fleet",
          stance: "order",
          title: "Mở hải trình giao thương thu hút tài bảo",
          doctrine: "prosperity",
          doctrinePts: 18,
          immediate: { diamonds: 34, diamondBonusPct: 15, autoBuildNow: "market", autoBuildNowLabel: "Chợ Giao Thương" },
          hiddenEcho: {
            delayWaves: 2,
            title: "Kho Báu Thời Hoàng Kim",
            summary: "Hải trình thành công mang về rương Ấn Ký Hiếm/Sử Thi cùng +28💎!",
            effect: { dropRarity: "epic", diamonds: 28 },
          },
        },
      ],
    },
    {
      id: "night_watch_dispute",
      title: "Đêm Sương Mù & Tiếng Tru Ngoài Khơi",
      tag: "night",
      score(s) {
        return s.waveNumber >= 3 ? 66 : 24;
      },
      villagerVoice(s) {
        return `Mỗi khi màn đêm buông xuống, tiếng Hải Quái rình quanh bãi cát khiến thợ không dám ra mỏ. Dân xin giảm ca đêm để giữ sức, hoặc xin Sói trực tiếp canh gác.`;
      },
      wolfReaction(s) {
        return "Sói Thần sáng rực đôi mắt trong màn đêm: 'Bóng tối mới là lãnh địa thật sự của loài sói! Hãy để ta săn chúng trước khi chúng kịp đặt chân lên bờ.'";
      },
      choices: [
        {
          id: "wolf_night_hunter",
          stance: "wolf",
          title: "Giao màn đêm cho Sói Thần săn mồi",
          doctrine: "feral",
          doctrinePts: 17,
          immediate: { wolfCritPct: 8, wolfSpeedPct: 10, wolfAtkFlat: 11, devotion: 5 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Thợ Săn Dưới Trăng",
            summary: "Sói thuần thục kỹ năng phục kích đêm, vĩnh viễn tăng +6% Hút Máu & +10% EXP!",
            effect: { wolfLifestealPct: 6, wolfXpMultPct: 10 },
          },
        },
        {
          id: "beacon_towers_lit",
          stance: "village",
          title: "Thắp sáng đài hỏa hiệu trên mọi Tháp",
          doctrine: "spirit",
          doctrinePts: 16,
          immediate: { towerRatePct: 14, autoBuildSpeedPct: 12, devotion: 8, autoBuildNow: "tower_aura", autoBuildNowLabel: "Đài Linh Quang" },
          hiddenEcho: {
            delayWaves: 2,
            title: "Đêm Không Còn Nỗi Sợ",
            summary: "Ánh đèn linh quang giúp dân làm việc an tâm suốt đêm, mang về +26💎 & hồi Đền.",
            effect: { diamonds: 26, healAltarPct: 25 },
          },
        },
        {
          id: "strict_curfew_drill",
          stance: "order",
          title: "Ban lệnh giới nghiêm & tập trận đêm",
          doctrine: "war",
          doctrinePts: 16,
          immediate: { towerDmgPct: 14, wolfHpPct: 8, dread: 7 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Phản Xạ Sẵn Sàng Chiến Đấu",
            summary: "Phòng tuyến không còn bị bất ngờ trong các đợt tập kích: +10% tốc bắn tháp & +18💎.",
            effect: { towerRatePct: 10, diamonds: 18 },
          },
        },
      ],
    },
    {
      id: "ruin_aftermath_choice",
      title: "Gạch Vụn Sau Cơn Càn Quét",
      tag: "rebuild",
      score(s) {
        return s.altarHpRatio < 0.85 || s.damagedBuildings > 0 ? 112 : 16;
      },
      villagerVoice(s) {
        return `Đợt quái vừa qua để lại vết nứt trên tường thành (HP Đền ${Math.round(s.altarHpRatio * 100)}%). Thợ xây đang quá tải — nên ưu tiên vá Thánh Đền hay dựng tháp mới mạnh hơn?`;
      },
      wolfReaction(s) {
        return "Sói Thần cào móng xuống nền đá nứt, gầm nhẹ đầy tự trách: 'Ta sẽ không để chúng tiến gần Đền thêm một bước nữa!'";
      },
      choices: [
        {
          id: "restore_sacred_altar",
          stance: "village",
          title: "Dồn toàn lực tu bổ Thánh Đền & Công trình",
          doctrine: "spirit",
          doctrinePts: 17,
          immediate: { healAltarPct: 50, nexusRegen: 3.5, autoBuildSpeedPct: 14, devotion: 9 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Tường Đá Gia Cố Cổ Truyền",
            summary: "Thợ xây rút kinh nghiệm từ vết nứt cũ, giúp làng tự sửa chữa và xây dựng nhanh hơn.",
            effect: { autoBuildSpeedPct: 12, wolfHpPct: 8 },
          },
        },
        {
          id: "rebuild_into_fortress",
          stance: "order",
          title: "Biến đống đổ nát thành trận địa Pháo Lôi",
          doctrine: "war",
          doctrinePts: 18,
          immediate: { towerDmgPct: 15, autoBuildNow: "tower_lightning", autoBuildNowLabel: "Tháp Pháo Lôi", dread: 4 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Hỏa Lực Phục Hận",
            summary: "Từng tia sét nện xuống bãi đổ bộ đều uy lực hơn hẳn (+12% ST Tháp & +20💎).",
            effect: { towerDmgPct: 12, diamonds: 20 },
          },
        },
        {
          id: "wolf_vengeance_vow",
          stance: "wolf",
          title: "Khắc Lời Thề Báo Thù lên nanh Sói",
          doctrine: "feral",
          doctrinePts: 18,
          immediate: { wolfAtkPct: 12, wolfCritPct: 7, healWolfPct: 35, dread: 6 },
          hiddenEcho: {
            delayWaves: 2,
            title: "Cơn Thịnh Nộ Của Kẻ Hộ Vệ",
            summary: "Mỗi lần hạ gục kẻ địch, Sói thu thêm kinh nghiệm và uy lực đánh lan mạnh hơn!",
            effect: { wolfXpMultPct: 15, wolfAtkFlat: 14 },
          },
        },
      ],
    },
    {
      id: "rival_beast_challenge",
      title: "Thần Thú Địch Khiêu Chiến Võ Đài",
      tag: "duel",
      score: (s) => (s.wolfLevel >= 4 && s.waveNumber >= 3 && !s.rivalDuelActive ? 88 : 0),
      villagerVoice: () =>
        "“Bẩm Thần! Một Thần Thú cổ đại từ đảo xa vừa đặt chân lên bãi đá phía Đông gầm vang thách đấu! Dân làng lo sợ nếu từ chối sẽ mất uy thế, còn đón đánh lại sợ vỡ trận!”",
      wolfReaction: () =>
        "Sói Thần dựng lông gáy, cào mạnh xuống đất gầm vang đáp trả: “Kẻ lạ dám bước lên lãnh địa của ta sao? Hãy để ta xé toạc danh hiệu của nó ngay trên võ đài!”",
      choices: [
        {
          id: "rival_duel_accept",
          stance: "wolf",
          title: "⚔ Nghênh chiến tay đôi 1v1 ngay lập tức",
          doctrine: "feral",
          doctrinePts: 15,
          immediate: { startRivalDuel: true, wolfAtkPct: 6, xpGain: 90, devotion: 6 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Uy Danh Kẻ Săn Thần Thú",
            summary: "Chiến ý lan khắp đảo: +25💎 chiến lợi phẩm & +6% Chí Mạng vĩnh viễn cho Sói!",
            effect: { diamonds: 25, wolfCritPct: 6 },
          },
        },
        {
          id: "rival_duel_ambush",
          stance: "order",
          title: "❄ Dàn trận Tháp Băng & bẫy chặn bờ đá",
          doctrine: "war",
          doctrinePts: 15,
          immediate: { autoBuildNow: "tower_frost", autoBuildNowLabel: "Tháp Băng", towerDmgPct: 10, diamonds: 16, devotion: 6 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Vành Đai Bẫy Lạnh Đã Khóa Bờ",
            summary: "Thần Thú địch phải rút lui trước lưới phòng thủ: +10% Tốc Bắn Tháp & +18💎.",
            effect: { towerRatePct: 10, diamonds: 18 },
          },
        },
        {
          id: "rival_duel_tribute",
          stance: "village",
          title: "🏛 Cống nạp thương ước đổi hòa bình xây làng",
          doctrine: "prosperity",
          doctrinePts: 15,
          immediate: { healAltarPct: 30, autoBuildSpeedPct: 14, devotion: 10, dread: -6 },
          hiddenEcho: {
            delayWaves: 1,
            title: "Thương Đoàn Biển Lớn Ghé Bến",
            summary: "Hòa ước mở đường giao thương: +35💎 và +12% Max HP cho Sói Thần.",
            effect: { diamonds: 35, wolfHpPct: 12 },
          },
        },
      ],
    },
  ];

  /** 3 Kỷ Nguyên RPG leo thang + Viễn Chinh vô tận */
  const RPG_ERAS = [
    {
      id: "era1",
      num: 1,
      minWave: 0,
      maxWave: 3,
      shortName: "Hồi I · Khởi Nguyên",
      title: "HỒI I · KHỞI NGUYÊN",
      subtitle: "Đảo dựng phòng tuyến đầu tiên — Sói Thần bắt đầu săn mồi & tích lũy EXP.",
      accent: "#7cf5ff",
      skyTint: "rgba(18, 42, 66, 0)",
    },
    {
      id: "era2",
      num: 2,
      minWave: 4,
      maxWave: 7,
      shortName: "Hồi II · Thức Tỉnh",
      title: "HỒI II · THỨC TỈNH",
      subtitle: "Quái Tinh Anh mang Hào Quang đặc biệt đổ bộ — Sói mở khóa kỹ năng & rẽ nhánh Thiên Phú!",
      accent: "#f5c25b",
      skyTint: "rgba(64, 34, 18, 0.10)",
    },
    {
      id: "era3",
      num: 3,
      minWave: 8,
      maxWave: 10,
      shortName: "Hồi III · Chung Kết",
      title: "HỒI III · CHUNG KẾT",
      subtitle: "Đại quân biển sâu tổng tấn công — Hải Vương Đợt 10 hai giai đoạn đang tiến gần!",
      accent: "#ff6e7a",
      skyTint: "rgba(74, 14, 28, 0.16)",
    },
    {
      id: "endless",
      num: 4,
      minWave: 11,
      maxWave: 999,
      shortName: "Viễn Chinh",
      title: "KỶ NGUYÊN VIỄN CHINH",
      subtitle: "Bão biển vô tận — Thần Thú & Tinh Anh leo thang không giới hạn!",
      accent: "#c896ff",
      skyTint: "rgba(42, 16, 68, 0.15)",
    },
  ];

  function getEraForWave(waveNumber) {
    const w = Math.max(0, Math.floor(Number(waveNumber) || 0));
    if (w >= 11) return RPG_ERAS[3];
    if (w >= 8) return RPG_ERAS[2];
    if (w >= 4) return RPG_ERAS[1];
    return RPG_ERAS[0];
  }

  /** Rẽ nhánh Thiên Phú Kỹ Năng tại 3 mốc RPG: Lv.5 (E), Lv.7 (Q), Lv.10 (R & Nội Tại) */
  const TALENT_TIERS = {
    5: {
      tier: 5,
      skillKey: "E",
      title: "Rẽ Nhánh Thiên Phú Lv.5 · Gầm Địa Chấn (E)",
      subtitle: "Chọn 1 trong 2 hướng tiến hóa vĩnh viễn cho kỹ năng Gầm Địa Chấn:",
      branches: [
        {
          id: "armor_break",
          icon: "⚔",
          name: "Gầm Phá Giáp",
          shortName: "Phá Giáp",
          tag: "Sát Thương & Xuyên Boss",
          accent: "#ff8c52",
          desc: "Gầm Địa Chấn gây thêm +35% sát thương và đánh dấu Phá Giáp (+25% sát thương nhận vào trong 5s, hiệu quả trên cả Tinh Anh & Boss).",
        },
        {
          id: "shockwave",
          icon: "🌊",
          name: "Gầm Chấn Động",
          shortName: "Chấn Động",
          tag: "Khống Chế Diện Rộng",
          accent: "#7cf5ff",
          desc: "Mở rộng bán kính Gầm thêm +45%, tăng thời gian Choáng thêm +1.0s và đẩy lùi quái mạnh hơn 45% để bảo vệ Đền Thờ.",
        },
      ],
    },
    7: {
      tier: 7,
      skillKey: "Q",
      title: "Rẽ Nhánh Thiên Phú Lv.7 · Chiêu Thức Học Thuyết (Q)",
      subtitle: "Sói Thần đã hóa hình 2 chân — chọn hướng cường hóa vĩnh viễn cho chiêu Q:",
      branches: [
        {
          id: "quick_pulse",
          icon: "⚡",
          name: "Cuồng Nhịp Thức Tỉnh",
          shortName: "Cuồng Nhịp",
          tag: "Tốc Độ & Hồi Chiêu",
          accent: "#7cf5ff",
          desc: "Giảm 25% thời gian hồi chiêu Q và tăng +20% tốc độ đánh cho Sói Thần trong 4s sau mỗi lần thi triển.",
        },
        {
          id: "overpower",
          icon: "🔥",
          name: "Uy Lực Tối Thượng",
          shortName: "Uy Lực",
          tag: "Bùng Nổ Sát Thương",
          accent: "#f5c25b",
          desc: "Tăng +40% sát thương / giáp hấp thụ của chiêu Q và tạo thêm xung nổ lan gây 60% ATK lên mọi quái trong tầm.",
        },
      ],
    },
    10: {
      tier: 10,
      skillKey: "R",
      title: "Đại Thức Tỉnh Lv.10 · Sói Thần Đỉnh Phong",
      subtitle: "Chọn bản mệnh cuối cùng định hình sức mạnh vượt ngưỡng ở Hồi III & Viễn Chinh:",
      branches: [
        {
          id: "war_god",
          icon: "🩸",
          name: "Sói Chiến Thần",
          shortName: "Chiến Thần",
          tag: "Độc Chiến & Hồi Máu",
          accent: "#ff6e7a",
          desc: "+30% tốc độ tích Nộ Tuyệt Kỹ, +18% Chí Mạng vĩnh viễn và hồi ngay 15% Max HP mỗi khi hạ gục Quái Tinh Anh hoặc Boss.",
        },
        {
          id: "island_warden",
          icon: "⛩",
          name: "Thần Hộ Đảo",
          shortName: "Hộ Đảo",
          tag: "Hộ Đền & Tháp Pháo",
          accent: "#7ee8a9",
          desc: "Mỗi khi xả Tuyệt Kỹ (R), toàn bộ Tháp Canh trên đảo tăng +35% tốc bắn trong 8s và hồi ngay 12% Max HP cho Đền Thờ Trung Tâm.",
        },
      ],
    },
  };

  /** Mô tả ý đồ thuần kể chuyện (KHÔNG lộ con số chỉ số trước khi người chơi chốt Phán Quyết) */
  function getChoiceNarrativeCue(choice) {
    if (!choice) return "Định hướng vận mệnh hòn đảo theo ý chỉ của Thần.";
    const stanceMap = {
      village: "Ưu tiên lòng dân, giữ vững Thánh Đền và nếp sống yên bình trên đảo.",
      wolf: "Khơi dậy bản năng hoang dã và sức chiến đấu đơn độc của Sói Thần.",
      order: "Củng cố kỷ cương, phòng tuyến và nguồn lực dài hạn cho bộ tộc.",
    };
    const docMap = {
      war: "Nghiêng về binh khí, pháo đài và thế trận kiên cố trước sóng biển.",
      prosperity: "Nghiêng về giao thương, tích lũy kho báu và phát triển làng mạc.",
      spirit: "Nghiêng về linh quang, cổ ngữ và sự che chở của Thánh Đền.",
      feral: "Nghiêng về uy áp tuyệt đối, săn mồi khốc liệt và bản thể cuồng dã.",
    };
    return docMap[choice.doctrine] || stanceMap[choice.stance] || "Định hướng vận mệnh hòn đảo theo ý chỉ của Thần.";
  }

  class CausalDecreeManager {
    constructor() {
      this.reset();
    }

    reset(islandId) {
      this.islandId = ISLAND_DEFS[islandId] ? islandId : this.islandId && ISLAND_DEFS[this.islandId] ? this.islandId : "sunlit";
      this.doctrines = { war: 0, prosperity: 0, spirit: 0, feral: 0 };
      this.modifiers = createEmptyModifiers();
      this.devotion = 35; // 0..100
      this.dread = 12; // 0..100
      this.activeWolfFormId = "origin";
      this.crisisCooldown = 0; // Đếm ngược số đợt trước khi Khủng Hoảng Ngưỡng có thể tái diễn
      this.storyArcs = {
        activeArcId: null,
        completedArcIds: [],
        acts: {}, // { [arcId]: { stage: 0|1|2|3, branchTag: "" } }
      };
      this.rpg = {
        level: 1,
        xp: 0,
        xpToNext: xpRequiredForLevel(1),
        statPoints: 3, // Tặng sẵn 3 điểm khởi đầu để người chơi trải nghiệm cộng điểm RPG ngay!
        allocated: { str: 0, vit: 0, agi: 0, int: 0 },
      };
      this.talents = { 5: null, 7: null, 10: null };
      this.pendingTalentTiers = [];
      this.pendingScenario = null;
      this.activeEchoNotice = null;
      this.pendingEchoes = [];
      this.chronicle = [];
      this.seenScenarioIds = [];
      this.decreeCount = 0;
      this.scenarioCooldown = 14.0;
      this.autoBuildTimer = 9.0;
      this.autoBuildProgress = 0;
      this.autoBuiltCount = 0;
      this.lastAutoBuildNote = "";
    }

    getIslandDef() {
      return ISLAND_DEFS[this.islandId] || ISLAND_DEFS.sunlit;
    }

    setIsland(id) {
      if (ISLAND_DEFS[id]) {
        this.islandId = id;
      }
      return this.getIslandDef();
    }

    getLeadingDoctrine() {
      let bestId = "war";
      let bestVal = -1;
      for (const id of ["war", "prosperity", "spirit", "feral"]) {
        const v = Number(this.doctrines[id]) || 0;
        if (v > bestVal) {
          bestVal = v;
          bestId = id;
        }
      }
      return {
        id: bestId,
        value: bestVal,
        meta: DOCTRINE_META[bestId],
      };
    }

    /** Cập nhật & trả về Hình Thái Sói Thần gắn trực tiếp với 4 Học Thuyết (ngưỡng >= 25, độ trễ đổi 10) */
    refreshActiveWolfForm() {
      const lead = this.getLeadingDoctrine();
      const curId = this.activeWolfFormId || "origin";
      if (lead.value < 25) {
        this.activeWolfFormId = "origin";
      } else if (curId === "origin" || !DOCTRINE_WOLF_FORMS[curId]) {
        this.activeWolfFormId = lead.id;
      } else if (curId !== lead.id) {
        const curVal = Number(this.doctrines[curId]) || 0;
        if (lead.value >= curVal + 10) {
          this.activeWolfFormId = lead.id;
        }
      }
      return DOCTRINE_WOLF_FORMS[this.activeWolfFormId] || DOCTRINE_WOLF_FORMS.origin;
    }

    getActiveWolfForm() {
      return this.refreshActiveWolfForm();
    }

    isTier4Unlocked() {
      const lead = this.getLeadingDoctrine();
      return lead.value >= TIER4_UNLOCK_POINTS;
    }

    getTier4Doctrine() {
      if (!this.isTier4Unlocked()) return null;
      return this.getLeadingDoctrine().id;
    }

    getRpgBonuses() {
      const a = this.rpg.allocated || { str: 0, vit: 0, agi: 0, int: 0 };
      const str = Math.max(0, Math.floor(Number(a.str) || 0));
      const vit = Math.max(0, Math.floor(Number(a.vit) || 0));
      const agi = Math.max(0, Math.floor(Number(a.agi) || 0));
      const intel = Math.max(0, Math.floor(Number(a.int) || 0));
      return {
        atkFlat: str * RPG_STAT_DEFS.str.atkPerPt,
        critDmgMultBonus: (str * RPG_STAT_DEFS.str.critDmgPctPerPt) / 100,
        maxHpFlat: vit * RPG_STAT_DEFS.vit.hpPerPt,
        hpRegen: vit * RPG_STAT_DEFS.vit.regenPerPt,
        critChance: agi * RPG_STAT_DEFS.agi.critPerPt,
        atkSpeedMult: 1 + (agi * RPG_STAT_DEFS.agi.atkSpeedPctPerPt) / 100,
        moveSpeedPct: agi * RPG_STAT_DEFS.agi.moveSpeedPctPerPt,
        spellPowerPct: intel * RPG_STAT_DEFS.int.spellPctPerPt,
        cdrPct: intel * RPG_STAT_DEFS.int.cdrPctPerPt,
      };
    }

    /** Tổng hợp toàn bộ chỉ số từ Phán Quyết + RPG + Hình Thái Học Thuyết + Luật Hòn Đảo */
    getCombinedBonuses() {
      const m = this.modifiers || createEmptyModifiers();
      const r = this.getRpgBonuses();
      const form = this.getActiveWolfForm();
      const fb = (form && form.bonuses) || {};
      const isl = this.getIslandDef();
      const devotionRatio = Math.max(0, Math.min(1, (this.devotion || 0) / 100));
      const dreadRatio = Math.max(0, Math.min(1, (this.dread || 0) / 100));
      // Mốc Thức Tỉnh Đỉnh Phong ở Cấp 10 (gộp tinh hoa Apex cũ vào tiến trình RPG duy nhất)
      const lv10Awaken = (this.rpg.level || 1) >= 10;
      const lv10AtkPct = lv10Awaken ? 12 : 0;
      const lv10HpPct = lv10Awaken ? 12 : 0;
      const islandAtkPct = Math.round(((isl.wolfAtkMult || 1) - 1) * 100);
      const islandXpPct = Math.round(((isl.wolfXpMult || 1) - 1) * 100);
      const islandDiaPct = Math.round(((isl.diamondMult || 1) - 1) * 100);
      const talents = this.talents || { 5: null, 7: null, 10: null };
      const warGodCritPct = talents[10] === "war_god" ? 18 : 0;
      const warGodUltMult = talents[10] === "war_god" ? 1.3 : 1.0;

      return {
        wolfAtkFlat: (m.wolfAtkFlat || 0) + r.atkFlat,
        wolfAtkPct: (m.wolfAtkPct || 0) + Math.round(dreadRatio * 12) + (fb.wolfAtkPct || 0) + lv10AtkPct + islandAtkPct,
        wolfHpFlat: r.maxHpFlat,
        wolfHpPct: (m.wolfHpPct || 0) + Math.round(devotionRatio * 10) + (fb.wolfHpPct || 0) + lv10HpPct,
        wolfCritPct: (m.wolfCritPct || 0) + r.critChance + (fb.wolfCritPct || 0) + warGodCritPct,
        wolfCritDmgMultBonus: r.critDmgMultBonus,
        wolfLifestealPct: (m.wolfLifestealPct || 0) + (fb.wolfLifestealPct || 0),
        wolfDamageReducePct: fb.wolfDamageReducePct || 0,
        wolfCdrPct: Math.min(50, (m.wolfCdrPct || 0) + r.cdrPct + (fb.wolfCdrPct || 0)),
        wolfSpeedPct: (m.wolfSpeedPct || 0) + r.moveSpeedPct,
        wolfAtkSpeedMult: r.atkSpeedMult,
        wolfHpRegen: r.hpRegen,
        wolfSpellPowerPct: r.spellPowerPct + (fb.wolfSpellPowerPct || 0),
        wolfXpMultPct: (m.wolfXpMultPct || 0) + islandXpPct,
        ultGainMult: warGodUltMult,
        talents: Object.assign({ 5: null, 7: null, 10: null }, talents),
        towerDmgMult: Math.max(0.6, 1 + ((m.towerDmgPct || 0) + (fb.towerDmgPct || 0) + Math.round(dreadRatio * 8)) / 100),
        towerRateMult: Math.max(0.55, (1 + (m.towerRatePct || 0) / 100) * (isl.towerRateMult || 1)),
        autoBuildSpeedMult: Math.max(
          0.5,
          (1 + ((m.autoBuildSpeedPct || 0) + (fb.autoBuildSpeedPct || 0) + Math.round(devotionRatio * 15)) / 100) *
            (isl.autoBuildMult || 1)
        ),
        diamondBonusPct: Math.max(0, (m.diamondBonusPct || 0) + (fb.diamondBonusPct || 0) + islandDiaPct),
        nexusRegen: Math.max(0, (m.nexusRegen || 0) + (fb.nexusRegen || 0) + devotionRatio * 1.6),
        enemyHpPct: Math.max(0, Math.min(85, Math.round((m.enemyHpPct || 0) + Math.max(0, this.dread - 65) * 0.45))),
        enemyAtkPct: Math.max(0, Math.min(85, Math.round((m.enemyAtkPct || 0) + Math.max(0, this.dread - 65) * 0.45))),
        wolfForm: form,
        island: isl,
      };
    }

    gainXp(rawAmount) {
      const isl = this.getIslandDef ? this.getIslandDef() : null;
      const islXpMult = isl && Number.isFinite(isl.wolfXpMult) ? isl.wolfXpMult : 1.0;
      const bonusMult = (1 + Math.max(0, Number(this.modifiers.wolfXpMultPct) || 0) / 100) * islXpMult;
      const gained = Math.max(1, Math.round((Number(rawAmount) || 0) * bonusMult));
      this.rpg.xp += gained;
      let levelsGained = 0;
      const newTalentTiers = [];
      if (!this.talents) this.talents = { 5: null, 7: null, 10: null };
      if (!Array.isArray(this.pendingTalentTiers)) this.pendingTalentTiers = [];
      while (this.rpg.xp >= this.rpg.xpToNext && this.rpg.level < 30) {
        this.rpg.xp -= this.rpg.xpToNext;
        this.rpg.level += 1;
        this.rpg.statPoints += 3;
        this.rpg.xpToNext = xpRequiredForLevel(this.rpg.level);
        levelsGained += 1;
        if (
          TALENT_TIERS[this.rpg.level] &&
          !this.talents[this.rpg.level] &&
          !this.pendingTalentTiers.includes(this.rpg.level)
        ) {
          this.pendingTalentTiers.push(this.rpg.level);
          newTalentTiers.push(this.rpg.level);
        }
      }
      return {
        gained,
        levelsGained,
        level: this.rpg.level,
        statPoints: this.rpg.statPoints,
        newTalentTiers,
      };
    }

    getNextPendingTalentTier() {
      if (!Array.isArray(this.pendingTalentTiers)) this.pendingTalentTiers = [];
      while (this.pendingTalentTiers.length > 0) {
        const tier = this.pendingTalentTiers[0];
        if (TALENT_TIERS[tier] && !(this.talents && this.talents[tier])) {
          return tier;
        }
        this.pendingTalentTiers.shift();
      }
      return null;
    }

    chooseTalent(tier, branchId) {
      const tNum = Number(tier);
      const tierDef = TALENT_TIERS[tNum];
      if (!tierDef) return { ok: false, reason: "Mốc Thiên Phú không hợp lệ." };
      const branch = tierDef.branches.find((b) => b.id === branchId);
      if (!branch) return { ok: false, reason: "Nhánh Thiên Phú không hợp lệ." };
      if (!this.talents) this.talents = { 5: null, 7: null, 10: null };
      this.talents[tNum] = branch.id;
      if (Array.isArray(this.pendingTalentTiers)) {
        this.pendingTalentTiers = this.pendingTalentTiers.filter((t) => Number(t) !== tNum);
      }
      this.chronicle.unshift({
        wave: 0,
        kind: "talent",
        title: `Thiên Phú Lv.${tNum} (${tierDef.skillKey})`,
        choice: `${branch.icon} ${branch.name}`,
        doctrine: this.getLeadingDoctrine().id,
        badges: [branch.tag],
      });
      if (this.chronicle.length > 24) this.chronicle.length = 24;
      return { ok: true, tier: tNum, branch, tierDef };
    }

    allocateStat(statKey) {
      if (!RPG_STAT_DEFS[statKey]) return { ok: false, reason: "Chỉ số không hợp lệ." };
      if ((this.rpg.statPoints || 0) <= 0) return { ok: false, reason: "Chưa có Điểm Tiềm Năng (hạ quái để lên cấp)!" };
      this.rpg.statPoints -= 1;
      this.rpg.allocated[statKey] = (this.rpg.allocated[statKey] || 0) + 1;
      return { ok: true, statKey, value: this.rpg.allocated[statKey], remaining: this.rpg.statPoints };
    }

    resetStatPoints(equipment) {
      const a = this.rpg.allocated;
      const totalSpent = (a.str || 0) + (a.vit || 0) + (a.agi || 0) + (a.int || 0);
      if (totalSpent <= 0) return { ok: false, reason: "Chưa cộng điểm tiềm năng nào!" };
      const cost = 40;
      if (equipment && (equipment.essence || 0) < cost) {
        return { ok: false, reason: `Cần ${cost}💎 để tẩy điểm tiềm năng!` };
      }
      if (equipment) equipment.essence -= cost;
      this.rpg.allocated = { str: 0, vit: 0, agi: 0, int: 0 };
      this.rpg.statPoints += totalSpent;
      return { ok: true, refunded: totalSpent, cost };
    }

    /** Chọn 1 Tình Huống Phản Ánh 2 Chiều (Ưu tiên: Khủng Hoảng Ngưỡng → Chuỗi 3 Hồi → 14 Tình Huống Mô Phỏng) */
    selectScenario(snapshot = {}) {
      const seenSet = new Set(this.seenScenarioIds.slice(-6));
      const snap = Object.assign(
        {
          waveNumber: 0,
          wolfLevel: this.rpg.level,
          wolfHpRatio: 1,
          altarHpRatio: 1,
          towerCount: 0,
          marketCount: 0,
          buildingCount: 1,
          damagedBuildings: 0,
          devotion: this.devotion,
          dread: this.dread,
          seenIds: new Set(this.seenScenarioIds),
        },
        snapshot
      );

      // 1. Ưu tiên cao nhất: Khủng Hoảng Ngưỡng (Kính Yêu >= 80, Khiếp Sợ >= 75, hoặc Kính Yêu <= 20)
      if ((this.crisisCooldown || 0) <= 0) {
        for (const cr of THRESHOLD_CRISES) {
          if (typeof cr.check === "function" && cr.check(snap)) {
            return {
              id: cr.id,
              title: cr.title,
              tag: cr.tag,
              isCrisis: true,
              crisisLabel: cr.crisisLabel,
              villagerText: cr.villagerVoice(snap),
              wolfText: cr.wolfReaction(snap),
              choices: cr.choices.map((ch) => ({
                id: ch.id,
                stance: ch.stance,
                title: ch.title,
                doctrine: ch.doctrine,
                doctrinePts: ch.doctrinePts || 16,
                immediate: Object.assign({}, ch.immediate),
                badges: formatModBadges(ch.immediate, ch.doctrine),
                narrativeCue: ch.narrativeCue || getChoiceNarrativeCue(ch),
                hiddenEcho: ch.hiddenEcho ? Object.assign({}, ch.hiddenEcho) : null,
              })),
            };
          }
        }
      }

      // 2. Ưu tiên thứ hai: Chuỗi Cốt Truyện Nhân Quả 3 Hồi (Đợt 2 -> Đợt 5 -> Đợt 8)
      const wave = Math.max(0, Math.floor(Number(snap.waveNumber) || 0));
      if (!this.storyArcs) this.storyArcs = { activeArcId: null, completedArcIds: [], acts: {} };
      let arcId = this.storyArcs.activeArcId;
      if (!arcId && wave >= 2) {
        const remainingArcs = STORY_ARC_ORDER.filter((id) => !(this.storyArcs.completedArcIds || []).includes(id));
        if (remainingArcs.length > 0) {
          arcId = remainingArcs[0];
        }
      }
      if (arcId && STORY_ARC_SCENARIOS[arcId]) {
        const arcDef = STORY_ARC_SCENARIOS[arcId];
        const arcState = (this.storyArcs.acts && this.storyArcs.acts[arcId]) || { stage: 0, branchTag: "" };
        const nextAct = arcDef.acts[arcState.stage];
        if (nextAct && wave >= nextAct.minWave && !snap.skipStoryArc) {
          return {
            id: `${arcId}_act_${nextAct.actNumber}`,
            title: nextAct.title,
            tag: "arc",
            isStoryArc: true,
            arcId,
            arcTitle: arcDef.arcTitle,
            actNumber: nextAct.actNumber,
            maxActs: arcDef.acts.length,
            villagerText: nextAct.villagerVoice(snap, arcState.branchTag),
            wolfText: nextAct.wolfReaction(snap, arcState.branchTag),
            choices: nextAct.choices.map((ch) => ({
              id: ch.id,
              stance: ch.stance,
              branchTag: ch.branchTag || arcState.branchTag || "",
              title: ch.title,
              doctrine: ch.doctrine,
              doctrinePts: ch.doctrinePts || 18,
              immediate: Object.assign({}, ch.immediate),
              badges: formatModBadges(ch.immediate, ch.doctrine),
              narrativeCue: ch.narrativeCue || getChoiceNarrativeCue(ch),
              hiddenEcho: ch.hiddenEcho ? Object.assign({}, ch.hiddenEcho) : null,
            })),
          };
        }
      }

      // 3. 14 Tình Huống Phản Ánh 2 Chiều tiêu chuẩn theo trạng thái đảo
      const scored = MIRROR_SCENARIOS.map((sc) => {
        let score = typeof sc.score === "function" ? sc.score(snap) : 40;
        if (score <= 0) return { sc, score: 0 };
        if (seenSet.has(sc.id)) score *= 0.15;
        return { sc, score: score + Math.random() * 18 };
      })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);

      if (scored.length === 0) return null;
      const picked = scored[0].sc;
      return {
        id: picked.id,
        title: picked.title,
        tag: picked.tag,
        villagerText: picked.villagerVoice(snap),
        wolfText: picked.wolfReaction(snap),
        choices: picked.choices.map((ch) => ({
          id: ch.id,
          stance: ch.stance,
          title: ch.title,
          doctrine: ch.doctrine,
          doctrinePts: ch.doctrinePts || 12,
          immediate: Object.assign({}, ch.immediate),
          badges: formatModBadges(ch.immediate, ch.doctrine),
          narrativeCue: ch.narrativeCue || getChoiceNarrativeCue(ch),
          hiddenEcho: ch.hiddenEcho ? Object.assign({}, ch.hiddenEcho) : null,
        })),
      };
    }

    /** Áp một gói hiệu ứng chỉ số (từ phán quyết ngay hoặc hồi âm nhân quả trễ) */
    applyEffectPayload(eff = {}) {
      if (!eff || typeof eff !== "object") return { immediateActions: {} };
      const modKeys = [
        "wolfAtkFlat",
        "wolfAtkPct",
        "wolfHpPct",
        "wolfCritPct",
        "wolfLifestealPct",
        "wolfCdrPct",
        "wolfSpeedPct",
        "wolfXpMultPct",
        "towerDmgPct",
        "towerRatePct",
        "autoBuildSpeedPct",
        "diamondBonusPct",
        "nexusRegen",
        "enemyHpPct",
        "enemyAtkPct",
      ];
      for (const k of modKeys) {
        if (Number.isFinite(eff[k])) {
          this.modifiers[k] = Math.round(((this.modifiers[k] || 0) + eff[k]) * 10) / 10;
        }
      }
      if (Number.isFinite(eff.devotion)) {
        this.devotion = Math.max(0, Math.min(100, Math.round(this.devotion + eff.devotion)));
      }
      if (Number.isFinite(eff.dread)) {
        const isl = this.getIslandDef();
        const scaledDread = eff.dread > 0 ? Math.round(eff.dread * (isl.dreadGainMult || 1)) : eff.dread;
        this.dread = Math.max(0, Math.min(100, Math.round(this.dread + scaledDread)));
      }
      let xpRes = null;
      if (Number.isFinite(eff.xpGain) && eff.xpGain > 0) {
        xpRes = this.gainXp(eff.xpGain);
      }
      return {
        xpRes,
        immediateActions: {
          diamonds: Number.isFinite(eff.diamonds) ? eff.diamonds : 0,
          healWolfPct: Number.isFinite(eff.healWolfPct) ? eff.healWolfPct : 0,
          healAltarPct: Number.isFinite(eff.healAltarPct) ? eff.healAltarPct : 0,
          altarDamagePct: Number.isFinite(eff.altarDamagePct) ? eff.altarDamagePct : 0,
          ambushWaveCount: Number.isFinite(eff.ambushWaveCount) ? eff.ambushWaveCount : 0,
          autoBuildNow: eff.autoBuildNow || null,
          autoBuildNowLabel: eff.autoBuildNowLabel || "",
          startRivalDuel: Boolean(eff.startRivalDuel),
          dropRarity: eff.dropRarity || null,
        },
      };
    }

    /** Đánh giá sai lầm theo bối cảnh đảo hiện tại -> nếu chọn tham lam/bạo ngược lúc đảo bất ổn sẽ gieo Hậu Quả Phản Tác Dụng! */
    evaluateContextualBackfire(choice, currentWave = 0, snapshot = null) {
      if (!choice) return null;
      const imm = choice.immediate || {};
      const snap = snapshot || {};
      const dreadBefore = Number.isFinite(snap.dread) ? snap.dread : this.dread || 0;
      const devBefore = Number.isFinite(snap.devotion) ? snap.devotion : this.devotion || 35;
      const altarRatio = Number.isFinite(snap.altarHpRatio) ? snap.altarHpRatio : 1;
      const towerCount = Number.isFinite(snap.towerCount) ? snap.towerCount : 2;
      const w = Math.max(0, Math.floor(Number(currentWave) || 0));

      if (dreadBefore >= 48 && (imm.dread || 0) > 0) {
        return {
          title: "Phản Tác Dụng · Dân Ngầm Phá Hoại!",
          summary: "Tiếp tục gieo Khiếp Sợ khi đảo đang căng thẳng khiến thợ làng phá ngầm Tháp & dẫn Hải Quái lên bờ!",
          delayWaves: 1,
          isBackfire: true,
          effect: { towerDmgPct: -10, altarDamagePct: 12, enemyAtkPct: 10, ambushWaveCount: 3 },
        };
      }
      if (devBefore <= 30 && (imm.devotion || 0) < 0) {
        return {
          title: "Phản Tác Dụng · Đức Tin Rạn Vỡ!",
          summary: "Bỏ mặc lòng dân khi Kính Yêu chạm đáy làm Thánh Đền rạn nứt (-15% HP) và quái càng hung hãn (+12% HP Quái)!",
          delayWaves: 1,
          isBackfire: true,
          effect: { altarDamagePct: 15, autoBuildSpeedPct: -12, enemyHpPct: 12, ambushWaveCount: 2 },
        };
      }
      if (w >= 2 && towerCount < 2 && !imm.autoBuildNow && ((imm.diamonds || 0) >= 15 || choice.stance === "wolf")) {
        return {
          title: "Phản Tác Dụng · Phòng Tuyến Trống Trải!",
          summary: "Bỏ bê tháp canh khi bờ biển còn trống khiến Hải Tặc đánh úp 3 hướng vào thẳng Đền Thờ!",
          delayWaves: 1,
          isBackfire: true,
          effect: { ambushWaveCount: 3, enemyAtkPct: 8, altarDamagePct: 10 },
        };
      }
      if (altarRatio < 0.65 && (imm.dread || 0) >= 6 && !(imm.healAltarPct > 0)) {
        return {
          title: "Phản Tác Dụng · Đền Thờ Nguy Kịch!",
          summary: "Bỏ mặc Thánh Đền đang rạn nứt để truy cầu sức mạnh khiến tường Đền lún thêm -12% HP!",
          delayWaves: 1,
          isBackfire: true,
          effect: { altarDamagePct: 12, enemyHpPct: 8 },
        };
      }
      return null;
    }

    /** Người chơi chốt 1 hướng Phán Quyết -> áp chỉ số ngay + cập nhật Hình Thái/Hồi Truyện + gieo Hạt Nhân Quả ẩn (gồm Phản Tác Dụng nếu chọn sai!) */
    resolveDecree(choiceId, currentWave = 0, snapshot = null) {
      const sc = this.pendingScenario;
      if (!sc) return { ok: false };
      const choice = (sc.choices || []).find((c) => c.id === choiceId);
      if (!choice) return { ok: false };

      const prevFormId = this.activeWolfFormId || "origin";
      const contextualBackfire = this.evaluateContextualBackfire(choice, currentWave, snapshot);
      if (choice.doctrine && this.doctrines[choice.doctrine] !== undefined) {
        this.doctrines[choice.doctrine] += choice.doctrinePts || 15;
      }

      const applied = this.applyEffectPayload(choice.immediate);
      const newForm = this.refreshActiveWolfForm();
      const formChanged = newForm.id !== prevFormId;

      this.decreeCount += 1;
      if (!this.seenScenarioIds.includes(sc.id)) {
        this.seenScenarioIds.push(sc.id);
      } else {
        this.seenScenarioIds = this.seenScenarioIds.filter((id) => id !== sc.id).concat(sc.id);
      }

      // Cập nhật Khủng Hoảng Ngưỡng hoặc tiến độ Chuỗi 3 Hồi
      if (sc.isCrisis) {
        this.crisisCooldown = 2; // 2 đợt mới có thể xảy ra Khủng Hoảng tiếp
      }
      if (sc.isStoryArc && sc.arcId) {
        if (!this.storyArcs) this.storyArcs = { activeArcId: null, completedArcIds: [], acts: {} };
        const prevActState = (this.storyArcs.acts && this.storyArcs.acts[sc.arcId]) || { stage: 0, branchTag: "" };
        const nextStage = Math.max(prevActState.stage + 1, sc.actNumber || 1);
        this.storyArcs.acts[sc.arcId] = {
          stage: nextStage,
          branchTag: choice.branchTag || prevActState.branchTag || "",
        };
        if (nextStage >= (sc.maxActs || 3)) {
          if (!this.storyArcs.completedArcIds.includes(sc.arcId)) {
            this.storyArcs.completedArcIds.push(sc.arcId);
          }
          this.storyArcs.activeArcId = null;
        } else {
          this.storyArcs.activeArcId = sc.arcId;
        }
      }

      if (choice.hiddenEcho) {
        this.pendingEchoes.push({
          id: `echo_${sc.id}_${choice.id}_${this.decreeCount}`,
          sourceTitle: sc.title,
          sourceChoice: choice.title,
          triggerWave: Math.max(1, Math.floor(Number(currentWave) || 0) + (choice.hiddenEcho.delayWaves || 1)),
          title: choice.hiddenEcho.title,
          summary: choice.hiddenEcho.summary,
          isBackfire: Boolean(choice.hiddenEcho.isBackfire),
          effect: Object.assign({}, choice.hiddenEcho.effect),
        });
      }
      if (contextualBackfire && !(choice.hiddenEcho && choice.hiddenEcho.isBackfire)) {
        this.pendingEchoes.push({
          id: `backfire_${sc.id}_${choice.id}_${this.decreeCount}`,
          sourceTitle: sc.title,
          sourceChoice: choice.title,
          triggerWave: Math.max(1, Math.floor(Number(currentWave) || 0) + (contextualBackfire.delayWaves || 1)),
          title: contextualBackfire.title,
          summary: contextualBackfire.summary,
          isBackfire: true,
          effect: Object.assign({}, contextualBackfire.effect),
        });
      }

      this.chronicle.unshift({
        wave: Math.max(0, Math.floor(Number(currentWave) || 0)),
        kind: sc.isCrisis ? "crisis" : sc.isStoryArc ? "arc" : "decree",
        arcLabel: sc.isStoryArc ? `${sc.arcTitle} (${sc.actNumber}/${sc.maxActs})` : sc.isCrisis ? sc.crisisLabel : "",
        title: sc.title,
        choice: choice.title,
        doctrine: choice.doctrine,
        badges: choice.badges.slice(0, 4).map((b) => b.text),
      });
      if (this.chronicle.length > 24) this.chronicle.length = 24;

      this.pendingScenario = null;
      this.scenarioCooldown = 26.0;

      return {
        ok: true,
        scenario: sc,
        choice,
        xpRes: applied.xpRes,
        immediateActions: applied.immediateActions,
        wolfForm: newForm,
        formChanged,
        contextualBackfire,
      };
    }

    onWaveCleared() {
      if ((this.crisisCooldown || 0) > 0) {
        this.crisisCooldown = Math.max(0, this.crisisCooldown - 1);
      }
    }

    /** Di trú an toàn dữ liệu cũ (Trưởng Thành 0-100% & Điểm Apex cũ) sang Cấp RPG duy nhất + Kim Cương 💎 */
    migrateLegacySave(creatureData, equipment) {
      if (!creatureData || typeof creatureData !== "object") return { migrated: false };
      let migrated = false;
      let refundedDiamonds = 0;
      let grantedXp = 0;

      // 1. Nếu bản lưu cũ chưa từng có cấp RPG nhưng Sói đã có Trưởng Thành đáng kể -> quy đổi thành EXP RPG
      const legacyGrowth = Number(creatureData.growth) || 0;
      if (this.rpg.level === 1 && this.rpg.xp === 0 && legacyGrowth >= 15) {
        const targetLv = Math.min(15, Math.max(2, Math.floor(legacyGrowth / 10) + 1));
        while (this.rpg.level < targetLv) {
          const need = this.rpg.xpToNext - this.rpg.xp;
          this.gainXp(need);
          grantedXp += need;
        }
        migrated = true;
      }

      // 2. Nếu bản lưu cũ từng tiêu Kim Cương vào Apex (5 nhánh) -> hoàn trả 100% vào kho Ấn Ký
      let apexSpent = Math.max(0, Math.floor(Number(creatureData.apexSpentDiamonds) || 0));
      if (apexSpent <= 0 && creatureData.apexUpgrades && typeof creatureData.apexUpgrades === "object") {
        const up = creatureData.apexUpgrades;
        const totalRanks =
          Math.max(0, Math.floor(Number(up.hp) || 0)) +
          Math.max(0, Math.floor(Number(up.atk) || 0)) +
          Math.max(0, Math.floor(Number(up.speed) || 0)) +
          Math.max(0, Math.floor(Number(up.magic) || 0)) +
          Math.max(0, Math.floor(Number(up.defense) || 0));
        if (totalRanks > 0) {
          apexSpent = totalRanks * 28;
        }
      }
      if (apexSpent > 0 && equipment) {
        equipment.essence = (equipment.essence || 0) + apexSpent;
        creatureData.apexSpentDiamonds = 0;
        refundedDiamonds = apexSpent;
        migrated = true;
      }

      return { migrated, refundedDiamonds, grantedXp, level: this.rpg.level };
    }

    /** Kiểm tra & kích hoạt Hạt Nhân Quả đã chín muồi khi sang đợt mới */
    popDueEchoes(currentWave) {
      const w = Math.max(0, Math.floor(Number(currentWave) || 0));
      const due = [];
      const keep = [];
      for (const echo of this.pendingEchoes) {
        if (w >= echo.triggerWave) {
          due.push(echo);
        } else {
          keep.push(echo);
        }
      }
      this.pendingEchoes = keep;
      const results = [];
      for (const echo of due) {
        const applied = this.applyEffectPayload(echo.effect);
        const badges = formatModBadges(echo.effect, null);
        this.chronicle.unshift({
          wave: w,
          kind: "echo",
          title: echo.title,
          sourceChoice: echo.sourceChoice,
          summary: echo.summary,
          badges: badges.slice(0, 4).map((b) => b.text),
        });
        if (this.chronicle.length > 24) this.chronicle.length = 24;
        results.push({
          echo,
          badges,
          xpRes: applied.xpRes,
          immediateActions: applied.immediateActions,
        });
      }
      return results;
    }

    /**
     * Bộ não Quy Hoạch Tự Phát của Dân Làng (Autonomous Village & 4 Tower Branches)
     * Chọn công trình tiếp theo cần tự dựng hoặc nâng cấp dựa theo 4 Học Thuyết của Thần.
     */
    planNextAutoBuild(snapshot = {}) {
      const counts = snapshot.counts || {};
      const limits = snapshot.limits || {};
      const canBuild = (type) => (counts[type] || 0) < (limits[type] || 3);
      const upgradeable = Array.isArray(snapshot.upgradeable) ? snapshot.upgradeable : [];
      const lead = this.getLeadingDoctrine().id;
      const totalTowers =
        (counts.tower || 0) + (counts.tower_frost || 0) + (counts.tower_lightning || 0) + (counts.tower_aura || 0);

      // 1. Bảo đảm phòng tuyến cơ bản: luôn có ít nhất 1 tháp sớm để chống đợt đầu
      if (totalTowers === 0) {
        if (lead === "spirit" && canBuild("tower_frost")) return { action: "build", type: "tower_frost", reason: "dựng chốt Băng Sương đầu tiên" };
        if (lead === "war" && canBuild("tower_lightning")) return { action: "build", type: "tower_lightning", reason: "dựng Pháo Lôi bảo vệ bờ biển" };
        if (canBuild("tower")) return { action: "build", type: "tower", reason: "dựng Tháp Cung Tiễn canh gác" };
      }

      // 2. Nếu Học Thuyết >= 35 và có tháp Cấp 3 sẵn sàng tiến hóa Cấp 4 Tối Thượng -> ưu tiên nâng ngay!
      const tier4Doc = this.getTier4Doctrine();
      if (tier4Doc && upgradeable.length > 0) {
        const tier4Cand = upgradeable.find(
          (b) => (b.level || 1) === 3 && (b.type === "tower" || b.type === "tower_frost" || b.type === "tower_lightning" || b.type === "tower_aura")
        );
        if (tier4Cand) {
          return {
            action: "upgrade",
            buildingId: tier4Cand.id,
            type: tier4Cand.type,
            tier4Doctrine: tier4Doc,
            reason: `tiến hóa Cấp 4 ${TIER4_TOWER_META[tier4Doc].title}`,
          };
        }
      }

      // 3. Nếu có đủ công trình và có tháp cấp thấp (<3), đôi khi ưu tiên tự nâng cấp tháp!
      if (upgradeable.length > 0 && (totalTowers >= 3 || Math.random() < 0.32)) {
        const pickUpg = upgradeable.slice().sort((a, b) => (a.level || 1) - (b.level || 1))[0];
        if (pickUpg) {
          return {
            action: "upgrade",
            buildingId: pickUpg.id,
            type: pickUpg.type,
            tier4Doctrine: (pickUpg.level || 1) === 3 ? tier4Doc : null,
            reason: `tự nâng cấp lên Cấp ${(pickUpg.level || 1) + 1}`,
          };
        }
      }

      // 4. Danh sách ưu tiên theo Học Thuyết dẫn đầu
      const doctrineQueues = {
        war: ["tower", "tower_lightning", "tower_frost", "shrine", "house", "tower_aura", "market", "wonder"],
        prosperity: ["house", "market", "granary", "tower", "tower_aura", "school", "tower_lightning", "wonder"],
        spirit: ["tower_aura", "tower_frost", "school", "shrine", "tower_lightning", "house", "wonder", "tower"],
        feral: ["shrine", "tower_frost", "tower_lightning", "tower", "house", "tower_aura", "market", "wonder"],
      };
      const queue = doctrineQueues[lead] || doctrineQueues.war;
      for (const type of queue) {
        if (type === "wonder" && (snapshot.waveNumber || 0) < 4) continue;
        if (canBuild(type)) {
          return {
            action: "build",
            type,
            reason: `tự phát theo hướng ${DOCTRINE_META[lead].name}`,
          };
        }
      }

      // 5. Khi đã gần kín công trình -> tiếp tục nâng cấp công trình còn lại lên Cấp 3/4
      if (upgradeable.length > 0) {
        const pickUpg = upgradeable[0];
        return {
          action: "upgrade",
          buildingId: pickUpg.id,
          type: pickUpg.type,
          tier4Doctrine: (pickUpg.level || 1) === 3 ? tier4Doc : null,
          reason: `nâng cấp lên Cấp ${(pickUpg.level || 1) + 1}`,
        };
      }
      return null;
    }

    serialize() {
      return {
        islandId: this.islandId || "sunlit",
        doctrines: Object.assign({}, this.doctrines),
        modifiers: Object.assign({}, this.modifiers),
        devotion: this.devotion,
        dread: this.dread,
        activeWolfFormId: this.activeWolfFormId || "origin",
        crisisCooldown: this.crisisCooldown || 0,
        storyArcs: {
          activeArcId: (this.storyArcs && this.storyArcs.activeArcId) || null,
          completedArcIds: Array.isArray(this.storyArcs && this.storyArcs.completedArcIds)
            ? this.storyArcs.completedArcIds.slice()
            : [],
          acts: Object.assign({}, (this.storyArcs && this.storyArcs.acts) || {}),
        },
        rpg: {
          level: this.rpg.level,
          xp: this.rpg.xp,
          xpToNext: this.rpg.xpToNext,
          statPoints: this.rpg.statPoints,
          allocated: Object.assign({}, this.rpg.allocated),
        },
        talents: Object.assign({ 5: null, 7: null, 10: null }, this.talents || {}),
        pendingTalentTiers: Array.isArray(this.pendingTalentTiers) ? this.pendingTalentTiers.slice() : [],
        pendingEchoes: this.pendingEchoes.slice(),
        chronicle: this.chronicle.slice(0, 24),
        seenScenarioIds: this.seenScenarioIds.slice(-18),
        decreeCount: this.decreeCount,
        autoBuiltCount: this.autoBuiltCount,
      };
    }

    deserialize(data) {
      if (!data || typeof data !== "object") return;
      this.reset(data.islandId || "sunlit");
      if (data.doctrines) Object.assign(this.doctrines, data.doctrines);
      if (data.modifiers) Object.assign(this.modifiers, data.modifiers);
      if (Number.isFinite(data.devotion)) this.devotion = Math.max(0, Math.min(100, Math.round(data.devotion)));
      if (Number.isFinite(data.dread)) this.dread = Math.max(0, Math.min(100, Math.round(data.dread)));
      if (data.activeWolfFormId && DOCTRINE_WOLF_FORMS[data.activeWolfFormId]) {
        this.activeWolfFormId = data.activeWolfFormId;
      }
      if (Number.isFinite(data.crisisCooldown)) this.crisisCooldown = Math.max(0, Math.floor(data.crisisCooldown));
      if (data.storyArcs && typeof data.storyArcs === "object") {
        this.storyArcs = {
          activeArcId: data.storyArcs.activeArcId || null,
          completedArcIds: Array.isArray(data.storyArcs.completedArcIds) ? data.storyArcs.completedArcIds.slice() : [],
          acts: Object.assign({}, data.storyArcs.acts || {}),
        };
      }
      if (data.rpg && typeof data.rpg === "object") {
        this.rpg.level = Math.max(1, Math.min(30, Math.floor(Number(data.rpg.level) || 1)));
        this.rpg.xp = Math.max(0, Math.floor(Number(data.rpg.xp) || 0));
        this.rpg.xpToNext = xpRequiredForLevel(this.rpg.level);
        this.rpg.statPoints = Math.max(0, Math.floor(Number(data.rpg.statPoints) || 0));
        if (data.rpg.allocated) {
          this.rpg.allocated = {
            str: Math.max(0, Math.floor(Number(data.rpg.allocated.str) || 0)),
            vit: Math.max(0, Math.floor(Number(data.rpg.allocated.vit) || 0)),
            agi: Math.max(0, Math.floor(Number(data.rpg.allocated.agi) || 0)),
            int: Math.max(0, Math.floor(Number(data.rpg.allocated.int) || 0)),
          };
        }
      }
      if (data.talents && typeof data.talents === "object") {
        this.talents = {
          5: data.talents[5] || null,
          7: data.talents[7] || null,
          10: data.talents[10] || null,
        };
      }
      if (Array.isArray(data.pendingTalentTiers)) {
        this.pendingTalentTiers = data.pendingTalentTiers
          .map((t) => Number(t))
          .filter((t) => Boolean(TALENT_TIERS[t]) && !this.talents[t]);
      }
      if (Array.isArray(data.pendingEchoes)) this.pendingEchoes = data.pendingEchoes.slice(0, 12);
      if (Array.isArray(data.chronicle)) this.chronicle = data.chronicle.slice(0, 24);
      if (Array.isArray(data.seenScenarioIds)) this.seenScenarioIds = data.seenScenarioIds.slice(-18);
      if (Number.isFinite(data.decreeCount)) this.decreeCount = Math.max(0, Math.floor(data.decreeCount));
      if (Number.isFinite(data.autoBuiltCount)) this.autoBuiltCount = Math.max(0, Math.floor(data.autoBuiltCount));
      this.refreshActiveWolfForm();
    }
  }

  global.BW2.CausalDecree = {
    DOCTRINE_META,
    RPG_STAT_DEFS,
    ISLAND_DEFS,
    ISLAND_ORDER,
    DOCTRINE_WOLF_FORMS,
    TIER4_UNLOCK_POINTS,
    TIER4_TOWER_META,
    THRESHOLD_CRISES,
    STORY_ARC_SCENARIOS,
    STORY_ARC_ORDER,
    MIRROR_SCENARIOS,
    RPG_ERAS,
    getEraForWave,
    TALENT_TIERS,
    getChoiceNarrativeCue,
    createEmptyModifiers,
    xpRequiredForLevel,
    formatModBadges,
    CausalDecreeManager,
  };
})(typeof window !== "undefined" ? window : globalThis);
