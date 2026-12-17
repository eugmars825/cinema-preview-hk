import type {
  LegroomOption,
  SeatWidthOption,
  VisualAccuracyOption,
} from '../types/cinema';
import type { Locale } from './cinemaNamesEn';

export interface Translations {
  docTitle: (venues: number, halls: number) => string;
  langSwitchLabel: string;
  langSwitchAria: string;
  topChips: {
    venuesCount: (covered: number, total: number) => string;
    venuesAria: (covered: number, total: number) => string;
    hallChipAria: (cinema: string, hall: string) => string;
    back: string;
    backAria: string;
  };
  topTitles: {
    seat: (row: string, num: number) => string;
    height: (cm: number) => string;
    halls: (count: number) => string;
    calibrate: string;
  };
  straddle: {
    eyeLevelAria: (row: string) => string;
    eyeLevelTitle: (range: string) => string;
    bookTickets: string;
    bookTicketsAria: (chain: string) => string;
    bookTicketsTitle: (chain: string, url: string) => string;
    calibrateSeat: string;
    calibrateAria: string;
    switchVenueAria: string;
    switchVenueTitle: string;
  };
  modePill: {
    navAria: string;
    viewfinder: string;
    seatmap: string;
    studio: string;
    directory: string;
  };
  desktopTabs: {
    viewfinderSectionAria: string;
    inspectorSectionAria: string;
    tablistAria: string;
    seatmap: string;
    studio: string;
    directory: string;
  };
  immersive: {
    enter: string;
    exit: string;
    toggleAria: string;
  };
  dock: {
    prevSeatAria: string;
    nextSeatAria: string;
    tools: string;
    toolsAria: string;
    toolsTitle: string;
    aspectLabel: string;
    guidesToggle: string;
    guidesOn: string;
    guidesOff: string;
    bookShort: string;
    calibrateShort: string;
    sheetExpandAria: string;
    sheetHalfAria: string;
    sheetCloseAria: string;
    live3dBadge: string;
    hideDetails: string;
    showDetails: string;
    bodyFitShort: (cm: number) => string;
    lensWhole: string;
    lensEye: string;
    lensToggleAria: string;
    arMotionOn: string;
    arMotionOff: string;
    arMotionAria: string;
    pinchHint: string;
    bookCompact: string;
    backToSeatShort: string;
  };
  journey: {
    stepCinema: string;
    stepSeat: string;
    stepView: string;
    stepBook: string;
    ctaToSeat: string;
    ctaToView: string;
    ctaToBook: string;
    promptTitle: string;
    promptSub: string;
    moviesHeading: string;
    moviesTabNow: string;
    moviesTabUpcoming: string;
    moviesClearSelection: string;
    moviesSelectedTipPrefix: string;
    moviesFilterApplied: (formatLabel: string) => string;
    selectedVenueBarLabel: string;
    seatStepHelper: string;
    seatStepLive3dHint: string;
    watchTrailerQuick: string;
    watchTrailerFor: (title: string) => string;
    watchTrailerExternalAria: string;
    trailerSoundOn: string;
    trailerSoundMuted: string;
    trailerSoundAria: string;
    stopTrailer: string;
    trailerMoviePickLabel: string;
  };
  booking: {
    eyebrow: string;
    title: (cinema: string) => string;
    movieSelectedLabel: string;
    movieNotChosen: string;
    seatLabel: string;
    aspectLabel: string;
    verdictLabel: string;
    backupTitle: string;
    backupHint: string;
    checklistTitle: string;
    step1Title: string;
    step1Desc: (chain: string, movieTitle: string | null) => string;
    step2Title: string;
    step2Desc: (hall: string, formats: string) => string;
    step3Title: string;
    step3DescRtl: (row: string, num: number) => string;
    step3DescLtr: (row: string, num: number) => string;
    copySeat: string;
    copiedSeat: string;
    openOfficial: (chain: string) => string;
    noOfficialUrl: string;
    backTo3d: string;
    changeSeat: string;
    calibratePrompt: string;
  };
  viewfinder: {
    webglErrorTitle: string;
    webglErrorDesc: string;
    webglRetry: string;
    loading3d: string;
    playbackGroupAria: string;
    playbackOptics: string;
    playbackAntipiracy: string;
    playbackTrailer: string;
    playbackAntipiracyTitle: string;
    playbackTrailerTitle: (title: string) => string;
    quickSwitchAria: string;
    railGrid: string;
    railHead: string;
    railHeadCm: (cm: number) => string;
    railEye: string;
    railSpecs: string;
    railReset: string;
    railGridAriaShow: string;
    railGridAriaHide: string;
    railHeadAria: string;
    railEyeAria: (row: string) => string;
    railSpecsAria: string;
    railResetAria: string;
    panCompassReset: (yawDeg: number) => string;
    headDrawerTitle: string;
    headDrawerCloseAria: string;
    occluderNone: string;
    occluderNoneSub: string;
    occluderFemale: string;
    occluderMale: string;
    occluderTall: string;
    specsDrawerTitle: string;
    specsDrawerCloseAria: string;
    specsDefaultDesc: string;
    specsDims: (w: number, h: number, pitch: number, riser: number) => string;
    rowScrubberLabel: string;
    prevRowAria: string;
    nextRowAria: string;
    telemetryAria: string;
    eyeHeight: string;
    elevation: string;
    distance: string;
    fov: string;
    pannedState: string;
    dragHint: string;
    tierOptimal: string;
    tierMild: string;
    tierDanger: string;
    fovImmersive: string;
    fovBalanced: string;
    fovPanoramic: string;
    obstructionClear: string;
    obstructionFrontRow: (row: string) => string;
    obstructionUnblocked: (cm: number) => string;
    obstructionPartial: (cm: number, pct: number) => string;
    obstructionBlocked: (cm: number) => string;
    canvasHeader: (aspect: string) => string;
    canvasSafeZone: string;
    canvasHeadline: string;
    canvasSubline: string;
    arToggleLabel: string;
    arToggleAria: string;
    arEyeHorizon: string;
    arScreenTag: (w: number, h: number, ratio: string) => string;
    arDistanceTag: (dist: string, deg: string) => string;
  };
  seatmap: {
    loadingPreview: string;
    previewCollapsed: (deg: string, label: string) => string;
    showPreview: string;
    hidePreview: string;
    expand3d: string;
    expand3dAria: string;
    elevationBadge: (deg: string) => string;
    hallMeta: (chain: string, pitch: number, riser: number) => string;
    seatReadout: (row: string, num: number) => string;
    seatTypeWheelchair: string;
    seatTypeCouple: string;
    seatType4dx: string;
    seatTypeMx4d: string;
    seatTypeStandard: string;
    eyeLevelBadge: (range: string) => string;
    eyeLevelTooltip: (row: string, deg: string) => string;
    jumpFront: (row: string) => string;
    jumpMid: (row: string) => string;
    jumpEye: (row: string) => string;
    zoomIn: string;
    fitWidth: string;
    legendRegular: string;
    legendSelected: string;
    legendCouple: string;
    legendWheelchair: (rows: string) => string;
    legendReserved: string;
    numberingRtl: string;
    numberingLtr: string;
    screenDirection: (w: number, h: number) => string;
    walkway: string;
    walkwayAria: string;
    reservedTitle: (row: string) => string;
    reservedAria: (row: string) => string;
    seatAria: (row: string, num: number, suffix: string) => string;
    seatSuffixWheelchair: string;
    seatSuffixCouple: string;
    specDisclaimer: string;
  };
  studio: {
    sittingEyeLabel: string;
    eyeLevelButton: (range: string) => string;
    chartSectionAria: string;
    chartTitle: string;
    chartHint: string;
    chartBarAria: (row: string, deg: string) => string;
    tileAccuracyTitle: string;
    tileAccuracyBuilding: string;
    tileAccuracySub: string;
    tileLegroomTitle: string;
    tileSeatWidthTitle: string;
    profileSectionAria: string;
    profileTitle: string;
    profileHint: string;
    heightLabel: string;
    weightLabel: string;
    weightPlaceholder: string;
    weightClearAria: string;
    weightUnit: string;
    comfortSectionAria: string;
    crowdVerifiedBadge: string;
    physicalEstimateBadge: string;
    calibrateAction: string;
    crowdVerifiedBody: (profile: string, count: number, pct: number, matched: number) => string;
    physicalEstimateBody: (pitch: number, width: number, profile: string, leg: string, seat: string) => string;
    reportProgressLabel: string;
    reportCount: (count: number) => string;
    reportThresholdHint: string;
    envTagsTitle: string;
    envTagsCount: (count: number) => string;
    envTagsEmpty: string;
    reportNow: string;
    legalDisclaimer: string;
    legroomWide: (pitch: number) => string;
    legroomMedium: (pitch: number) => string;
    legroomTight: (pitch: number) => string;
    widthWide: (w: number) => string;
    widthMedium: (w: number) => string;
    widthNarrow: (w: number) => string;
  };
  directory: {
    coverageSummary: (covered: number, total: number, halls: number, updated: string) => string;
    heading: string;
    formatGroupAria: string;
    formatAllLabel: string;
    formatAllShort: string;
    formatImaxShort: string;
    formatInfinityLabel: string;
    formatInfinityShort: string;
    formatLuxeLabel: string;
    formatLuxeShort: string;
    formatMotionLabel: string;
    formatMotionShort: string;
    currentBadge: (district: string) => string;
    rowsSeatsCount: (rows: number, seats: number) => string;
    launchViewfinderAria: string;
    screenAspectCaption: (w: number, h: number, ratio: string) => string;
    switchHallTitle: (count: number) => string;
    searchLabel: string;
    searchPlaceholder: string;
    searchClearAria: string;
    filterAll: (n: number) => string;
    filterCovered: (n: number) => string;
    filterUpcoming: (n: number) => string;
    emptyTitle: string;
    emptyHint: string;
    resetFilters: string;
    movieScrollPrevAria: string;
    movieScrollNextAria: string;
    regionCovered: (covered: number, total: number) => string;
    statusSimulating: string;
    hallCountBadge: (count: number) => string;
    statusUpcoming: string;
    footerNote: (total: number) => string;
  };
  quickSwitcher: {
    eyebrow: string;
    title: string;
    closeAria: string;
    filterByFormat: string;
    selectCinemaLabel: string;
    selectHallLabel: string;
    regionGroupLabel: (region: string, venues: number, halls: number) => string;
    venueOption: (district: string, name: string, halls: number) => string;
    venueUpcomingOption: (district: string, name: string) => string;
    quickPickHalls: string;
    doneButton: string;
  };
  calibration: {
    decisionLabel: string;
    cancelAria: string;
    confirmAria: string;
    heading: (row: string, num: number) => string;
    errHeight: string;
    errWeight: string;
    bodyTitle: string;
    prefillBody: string;
    clearBody: string;
    heightLabel: string;
    weightLabel: string;
    optionalPlaceholder: string;
    accuracyQuestion: string;
    legroomQuestion: string;
    seatWidthQuestion: string;
    envTagsQuestion: string;
    otherTagButton: string;
    customTagAria: string;
    customTagPlaceholder: string;
    addTagButton: string;
    noteLabel: string;
    notePlaceholder: string;
    disclaimer: string;
    toastSaved: (label: string) => string;
    accuracyOptions: Record<VisualAccuracyOption, string>;
    legroomOptions: Record<LegroomOption, string>;
    seatWidthOptions: Record<SeatWidthOption, string>;
    envTagLabels: Record<string, string>;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  'zh-HK': {
    docTitle: (venues, halls) => `香港戲院 3D 座位視角模擬器｜${venues} 間戲院 ${halls} 個影廳`,
    langSwitchLabel: 'EN',
    langSwitchAria: 'Switch language to English',
    topChips: {
      venuesCount: (covered, total) => `${covered}/${total}`,
      venuesAria: (covered, total) => `瀏覽全港戲院覆蓋清單 (${covered}/${total})`,
      hallChipAria: (cinema, hall) => `切換戲院或影廳：目前 ${cinema} ${hall}`,
      back: '返回',
      backAria: '取消並返回模擬器',
    },
    topTitles: {
      seat: (row, num) => `${row} 排 ${num} 號`,
      height: (cm) => `身高 ${cm}cm`,
      halls: (count) => `${count} 影廳`,
      calibrate: '校準模擬',
    },
    straddle: {
      eyeLevelAria: (row) => `跳至黃金平視推薦排 (${row} 排)`,
      eyeLevelTitle: (range) => `黃金平視推薦：${range}`,
      bookTickets: '前往購票',
      bookTicketsAria: (chain) => `前往 ${chain} 官網購票`,
      bookTicketsTitle: (chain, url) => `前往 ${chain} 官網購票 (${url})`,
      calibrateSeat: '校準此座',
      calibrateAria: '回報此座位體感或校準模擬',
      switchVenueAria: '切換戲院與影廳',
      switchVenueTitle: '快速切換戲院與影廳',
    },
    modePill: {
      navAria: '主功能切換',
      viewfinder: '視角',
      seatmap: '座位',
      studio: '身形',
      directory: '戲院',
    },
    desktopTabs: {
      viewfinderSectionAria: '3D 實時座位視角',
      inspectorSectionAria: '互動式座位表與身形配對',
      tablistAria: '右欄功能分頁',
      seatmap: '互動座位表',
      studio: '身形與體感',
      directory: '全港戲院',
    },
    immersive: {
      enter: '純淨觀影',
      exit: '顯示控制',
      toggleAria: '切換純淨全螢幕觀影模式',
    },
    dock: {
      prevSeatAria: '移至左側鄰座',
      nextSeatAria: '移至右側鄰座',
      tools: '光學工具',
      toolsAria: '開啟光學工具與影廳規格選單',
      toolsTitle: '光學與影廳工具',
      aspectLabel: '放映畫幅比例',
      guidesToggle: '觀景器格線與字幕安全區',
      guidesOn: '已顯示',
      guidesOff: '已隱藏',
      bookShort: '購票',
      calibrateShort: '校準',
      sheetExpandAria: '展開控制面板至全高',
      sheetHalfAria: '收起控制面板為半高以預覽 3D',
      sheetCloseAria: '關閉控制面板並返回全螢幕 3D',
      live3dBadge: '3D 實時連動',
      hideDetails: '隱藏',
      showDetails: '顯示',
      bodyFitShort: (cm) => `身形 ${cm}cm`,
      lensWhole: '全景',
      lensEye: '1× 人眼',
      lensToggleAria: '切換全廳全景視角或真實人眼 1× 焦距',
      arMotionOn: 'AR 體感',
      arMotionOff: 'AR 視窗',
      arMotionAria: '切換 AR 體感傾斜環視或滑鼠空間視差',
      pinchHint: '雙指縮放 · 拖曳環視',
      bookCompact: '購票',
      backToSeatShort: '座位',
    },
    journey: {
      stepCinema: '選戲院',
      stepSeat: '揀座位',
      stepView: '3D 視角',
      stepBook: '購票指引',
      ctaToSeat: '下一步：揀座位',
      ctaToView: '進入 3D 實時視角',
      ctaToBook: '前往購票指引',
      promptTitle: '今次想睇邊套戲？邊間戲院？',
      promptSub: '先點選熱映或即將上映電影自動配對畫幅及制式，再挑選戲院與影廳',
      moviesHeading: '現正上映與即將上映',
      moviesTabNow: '現正上映',
      moviesTabUpcoming: '即將上映',
      moviesClearSelection: '取消電影篩選',
      moviesSelectedTipPrefix: '選位貼士：',
      moviesFilterApplied: (formatLabel) => `已套用推薦制式：${formatLabel}`,
      selectedVenueBarLabel: '已選影廳',
      seatStepHelper: '點選心水座位，左側即時呈現第一身 3D 視角與仰角數據',
      seatStepLive3dHint: '拖曳 3D 畫面可環視影廳',
      watchTrailerQuick: '於銀幕試播預告',
      watchTrailerFor: (title) => `試播《${title}》預告`,
      watchTrailerExternalAria: '於 YouTube 新分頁開啟官方預告',
      trailerSoundOn: '聲音已開',
      trailerSoundMuted: '點按開聲',
      trailerSoundAria: '切換預告片聲音開關',
      stopTrailer: '返回光學畫面',
      trailerMoviePickLabel: '切換銀幕預告電影',
    },
    booking: {
      eyebrow: '步驟 4 · 購票前最後確認',
      title: (cinema) => `${cinema} 購票清單`,
      movieSelectedLabel: '目標電影',
      movieNotChosen: '未指定電影（自由模擬模式）',
      seatLabel: '鎖定心水座位',
      aspectLabel: '模擬畫幅',
      verdictLabel: '視角與遮擋評估',
      backupTitle: '同區備選好位（點選可即時預覽）',
      backupHint: '熱門場次如首選已售，可順選以下相近位置：',
      checklistTitle: '官網選座 3 步防錯提示',
      step1Title: '1. 確認院線與場次',
      step1Desc: (chain, movieTitle) =>
        movieTitle
          ? `前往 ${chain} 官網揀選《${movieTitle}》對應場次。`
          : `前往 ${chain} 官網揀選心水電影與放映時間。`,
      step2Title: '2. 核對指定影廳與制式',
      step2Desc: (hall, formats) => `請務必確認場次標示為「${hall}」（${formats}）。`,
      step3Title: '3. 留意戲院座位編號方向',
      step3DescRtl: (row, num) => `此廳座號由右向左遞增，請在官網座位圖選取「${row} 排 ${num} 號」。`,
      step3DescLtr: (row, num) => `此廳座號由左向右遞增，請在官網座位圖選取「${row} 排 ${num} 號」。`,
      copySeat: '複製選座備忘',
      copiedSeat: '已複製備忘 ✓',
      openOfficial: (chain) => `前往 ${chain} 官網購票`,
      noOfficialUrl: '此影廳暫未連結網上購票網址，請親臨戲院票房或院線 App 選購。',
      backTo3d: '返回 3D 視角微調',
      changeSeat: '重選座位',
      calibratePrompt: '睇完戲歡迎校準體感',
    },
    viewfinder: {
      webglErrorTitle: '3D 視角引擎未能啟動',
      webglErrorDesc: '此裝置或瀏覽器暫時無法啟用 WebGL 3D 繪圖，你仍可使用座位表與身形配對功能。',
      webglRetry: '重新載入 3D 視角',
      loading3d: '載入 3D 影廳光學模型...',
      playbackGroupAria: '銀幕播放模式切換',
      playbackOptics: '參考畫面',
      playbackAntipiracy: '反盜錄',
      playbackTrailer: '電影預告',
      playbackAntipiracyTitle: '香港知識產權署《反戲院盜錄宣傳片》',
      playbackTrailerTitle: (title) => `${title} 官方預告片`,
      quickSwitchAria: '快速切換戲院或影廳',
      railGrid: '格線',
      railHead: '遮擋',
      railHeadCm: (cm) => `${cm}公分`,
      railEye: '平視',
      railSpecs: '規格',
      railReset: '置中',
      railGridAriaShow: '顯示觀景器九宮格線',
      railGridAriaHide: '隱藏觀景器九宮格線',
      railHeadAria: '前排觀眾身高字幕遮擋模擬',
      railEyeAria: (row) => `一鍵跳至你的黃金平視推薦排 (${row} 排)`,
      railSpecsAria: '查看本影廳放映技術規格',
      railResetAria: '置中視線',
      panCompassReset: (yawDeg) => `偏航 ${yawDeg > 0 ? '+' : ''}${yawDeg}° · 點擊置中`,
      headDrawerTitle: '前排觀眾身高遮擋',
      headDrawerCloseAria: '關閉前排遮擋選單',
      occluderNone: '無人',
      occluderNoneSub: '淨空視線',
      occluderFemale: '港女平均',
      occluderMale: '港男平均',
      occluderTall: '高大觀眾',
      specsDrawerTitle: '影廳技術規格',
      specsDrawerCloseAria: '關閉規格說明',
      specsDefaultDesc: '標準戲院放映規格。',
      specsDims: (w, h, pitch, riser) => `銀幕 ${w}m × ${h}m · 排距 ${pitch}m · 階梯差 ${riser}m`,
      rowScrubberLabel: '選擇觀看排數',
      prevRowAria: '移至前一排',
      nextRowAria: '移至後一排',
      telemetryAria: '3D 視角光學與遮擋實時數據列',
      eyeHeight: '眼高',
      elevation: '仰角',
      distance: '距離',
      fov: '水平視角',
      pannedState: '已偏移',
      dragHint: '拖曳環視',
      tierOptimal: '黃金舒適',
      tierMild: '輕微仰頭',
      tierDanger: '頸痛高危',
      fovImmersive: '巨幕包圍',
      fovBalanced: '均衡觀影',
      fovPanoramic: '全景遠距',
      obstructionClear: '淨空視線（未開啟前排觀眾遮擋）',
      obstructionFrontRow: (row) => `${row} 排為最前排，前方無觀眾遮擋`,
      obstructionUnblocked: (cm) => `前排 ${cm}cm 觀眾未遮擋底部字幕`,
      obstructionPartial: (cm, pct) => `前排 ${cm}cm 頭頂侵入底部字幕區約 ${pct}%`,
      obstructionBlocked: (cm) => `警告：前排 ${cm}cm 觀眾明顯擋住底部 15% 字幕`,
      canvasHeader: (aspect) => `光學參考畫面  ·  畫幅 ${aspect}`,
      canvasSafeZone: '▲ 底部 15% 字幕安全區參考線',
      canvasHeadline: '每一個座位，都有屬於它的銀幕距離',
      canvasSubline: '實時光學仰角與視線模擬',
      arToggleLabel: 'AR 實景',
      arToggleAria: '切換 3D 空間 AR 光學標記',
      arEyeHorizon: '平視基準 0°',
      arScreenTag: (w, h, ratio) => `${w}×${h}m · ${ratio}`,
      arDistanceTag: (dist, deg) => `${dist}m · 仰角 ${deg}°`,
    },
    seatmap: {
      loadingPreview: '載入實時視角...',
      previewCollapsed: (deg, label) => `3D 預覽已收起 · 仰角 ${deg}° (${label})`,
      showPreview: '顯示 3D 預覽',
      hidePreview: '收起',
      expand3d: '放大 3D',
      expand3dAria: '放大至全螢幕 3D 觀景器',
      elevationBadge: (deg) => `仰角 ${deg}°`,
      hallMeta: (chain, pitch, riser) => `${chain} · 排距 ${pitch}m · 階梯差 ${riser}m`,
      seatReadout: (row, num) => `${row} 排 ${num} 號`,
      seatTypeWheelchair: '無障礙輪椅位',
      seatTypeCouple: '雙人情侶座',
      seatType4dx: '4DX 動感座',
      seatTypeMx4d: 'MX4D 動感座',
      seatTypeStandard: '標準高背座',
      eyeLevelBadge: (range) => `黃金平視推薦：${range}`,
      eyeLevelTooltip: (row, deg) => `銀幕中心仰角介乎 -2° 至 +4°（最接近 0° 平視為 ${row} 排：${deg}°）`,
      jumpFront: (row) => `${row} 排前排`,
      jumpMid: (row) => `${row} 排正中`,
      jumpEye: (row) => `${row} 排平視`,
      zoomIn: '1:1 放大',
      fitWidth: '適配全寬',
      legendRegular: '普通座位',
      legendSelected: '已選座位',
      legendCouple: '雙人情侶座',
      legendWheelchair: (rows) => `輪椅位 (${rows} 排)`,
      legendReserved: '保留格',
      numberingRtl: '座號：右 → 左遞增',
      numberingLtr: '座號：左 → 右遞增',
      screenDirection: (w, h) => `銀幕方向 · ${w}m × ${h}m`,
      walkway: '橫向走道',
      walkwayAria: '橫向走道',
      reservedTitle: (row) => `${row} 排保留格（不設選位）`,
      reservedAria: (row) => `${row} 排保留格`,
      seatAria: (row, num, suffix) => `${row} 排 ${num} 號${suffix}`,
      seatSuffixWheelchair: '（輪椅位）',
      seatSuffixCouple: '（雙人情侶座）',
      specDisclaimer: '3D 空間參數按影廳級別及座位表推算，歡迎觀眾入場後提供意見以協助校準',
    },
    studio: {
      sittingEyeLabel: '坐姿眼高推算',
      eyeLevelButton: (range) => `黃金平視 ${range}`,
      chartSectionAria: '各排銀幕中心仰角分佈',
      chartTitle: '各排銀幕中心仰角 (°)',
      chartHint: '點擊柱條選排 · 黃金 -2° 至 +4°',
      chartBarAria: (row, deg) => `${row} 排中心仰角 ${deg} 度`,
      tileAccuracyTitle: '3D 還原度',
      tileAccuracyBuilding: '累積中',
      tileAccuracySub: '滿 10 份顯示',
      tileLegroomTitle: '腳位空間',
      tileSeatWidthTitle: '座位闊度',
      profileSectionAria: '我的身形設定',
      profileTitle: '我的身形設定',
      profileHint: '身高 ±6cm · 即時連動 3D 眼高',
      heightLabel: '身高 (145–195 cm)',
      weightLabel: '體重 (選填，35–150 kg)',
      weightPlaceholder: '留空',
      weightClearAria: '清空體重為不提供',
      weightUnit: 'kg',
      comfortSectionAria: '空間舒適度與實測回報',
      crowdVerifiedBadge: '同身形影迷實測配對',
      physicalEstimateBadge: '物理尺寸推算',
      calibrateAction: '校準 / 回報體感',
      crowdVerifiedBody: (profile, count, pct, matched) =>
        `與你身形相若（${profile}）的影迷中，已有 ${count} 人（${pct}%）同樣選擇「舒適」（共 ${matched} 份同身形回報）。`,
      physicalEstimateBody: (pitch, width, profile, leg, seat) =>
        `配合本廳排距（${pitch}m）與座寬（${width}m），針對 ${profile} 評估為 ${leg}、${seat}。`,
      reportProgressLabel: '本廳真實觀眾回報進度',
      reportCount: (count) => `${count} / 10 份`,
      reportThresholdHint: '達 10 份真實觀眾回報後自動顯示百分比統計',
      envTagsTitle: '觀眾回報環境標籤',
      envTagsCount: (count) => `已累積 ${count} 份`,
      envTagsEmpty: '尚無觀眾環境標籤紀錄，歡迎入場後回報實測體感',
      reportNow: '立即回報',
      legalDisclaimer:
        '聲明：本工具之影廳空間比例、排距及銀幕視角均按院線公開座位表及標準戲院規格模擬估算，僅供購票參考，實際觀影體驗或因現場設計及個人坐姿而異（本工具與各大院線無官方關聯）。',
      legroomWide: (pitch) => `推算寬闊（排距 ${pitch}m）`,
      legroomMedium: (pitch) => `推算適中（排距 ${pitch}m）`,
      legroomTight: (pitch) => `推算偏緊（排距 ${pitch}m）`,
      widthWide: (w) => `推算寬敞（座寬 ${w}m）`,
      widthMedium: (w) => `推算標準（座寬 ${w}m）`,
      widthNarrow: (w) => `推算偏窄（座寬 ${w}m）`,
    },
    directory: {
      coverageSummary: (covered, total, halls, updated) =>
        `已覆蓋 ${covered} / ${total} 間戲院 · ${halls} 影廳 · 更新 ${updated}`,
      heading: '全港戲院',
      formatGroupAria: '按放映制式篩選戲院及影廳',
      formatAllLabel: '全部',
      formatAllShort: '全部',
      formatImaxShort: 'IMAX',
      formatInfinityLabel: 'Infinity Vision',
      formatInfinityShort: '無限視界',
      formatLuxeLabel: 'LUXE · THX',
      formatLuxeShort: 'LUXE',
      formatMotionLabel: '4DX · MX4D',
      formatMotionShort: '動感廳',
      currentBadge: (district) => `目前模擬 · ${district}`,
      rowsSeatsCount: (rows, seats) => `${rows} 排 / ${seats} 座`,
      launchViewfinderAria: '進入 3D 觀景器',
      screenAspectCaption: (w, h, ratio) => `銀幕比例 ${w}m × ${h}m (${ratio}:1)`,
      switchHallTitle: (count) => `切換影廳 (${count} 廳)`,
      searchLabel: '搜尋戲院、地區或院線',
      searchPlaceholder: '搜尋戲院、地區或院線（例：圓方、尖沙咀、百老匯）',
      searchClearAria: '清除搜尋文字',
      filterAll: (n) => `全部 (${n})`,
      filterCovered: (n) => `已覆蓋 (${n})`,
      filterUpcoming: (n) => `即將加入 (${n})`,
      emptyTitle: '找不到符合條件的戲院',
      emptyHint: '請嘗試清除關鍵字或重設放映制式篩選。',
      resetFilters: '重設篩選',
      movieScrollPrevAria: '向左捲動電影清單',
      movieScrollNextAria: '向右捲動電影清單',
      regionCovered: (covered, total) => `已覆蓋 ${covered} / ${total} 間`,
      statusSimulating: '模擬中',
      hallCountBadge: (count) => `${count} 廳`,
      statusUpcoming: '即將加入',
      footerNote: (total) =>
        `點擊「已覆蓋」戲院即可切換 3D 模擬；標示「即將加入」之戲院正排期製作座位表及影廳規格（全港共 ${total} 間戲院持續擴充中）。`,
    },
    quickSwitcher: {
      eyebrow: '快速切換戲院與影廳',
      title: '選擇戲院與影廳',
      closeAria: '關閉快速切換視窗',
      filterByFormat: '按放映制式篩選',
      selectCinemaLabel: '1. 選擇戲院',
      selectHallLabel: '2. 選擇影廳',
      regionGroupLabel: (region, venues, halls) => `${region} (${venues} 間戲院 · ${halls} 廳)`,
      venueOption: (district, name, halls) => `[${district}] ${name}（${halls} 個影廳）`,
      venueUpcomingOption: (district, name) => `[${district}] ${name}（即將加入）`,
      quickPickHalls: '快速點選影廳',
      doneButton: '完成切換',
    },
    calibration: {
      decisionLabel: '校準回報 · 本機暫存',
      cancelAria: '取消並返回',
      confirmAria: '確認儲存實測回報',
      heading: (row, num) => `回報 ${row} 排 ${num} 號 實測體感`,
      errHeight: '身高請輸入 145–195 cm，或清空為「不提供」。',
      errWeight: '體重請輸入 35–150 kg，或清空為「不提供」。',
      bodyTitle: '你的身形資料（選填）',
      prefillBody: '帶入主畫面身形',
      clearBody: '一鍵清空為「不提供」',
      heightLabel: '身高 (145–195 cm)',
      weightLabel: '體重 (35–150 kg，選填)',
      optionalPlaceholder: '不提供',
      accuracyQuestion: '預期 3D 視覺效果是否與現場一致（單選）',
      legroomQuestion: '前後腳位空間（單選）',
      seatWidthQuestion: '座位闊度舒適度（單選）',
      envTagsQuestion: '環境與位置標籤（可多選）',
      otherTagButton: '+ 其他',
      customTagAria: '輸入自訂標籤（最多 15 字）',
      customTagPlaceholder: '輸入自訂標籤（最多 15 字）',
      addTagButton: '加入',
      noteLabel: '補充備註（選填）',
      notePlaceholder: '歡迎補充實際觀影感受（例如銀幕遮擋或音響細節，最多 400 字）',
      disclaimer: '本模擬器之 3D 空間尺寸屬標準比例估算，並非實地量度數據；提交後將暫存於本機瀏覽器以協助計算座位配對。',
      toastSaved: (label) => `✓ 已暫存你對「${label}」的實測體感回報於本機瀏覽器。`,
      accuracyOptions: {
        非常準確: '非常準確',
        大致準確: '大致準確',
        '模擬比實際更斜（個頭無咁辛苦）': '模擬比實際更斜（個頭無咁辛苦）',
        '實際比模擬更斜（昂得更辛苦）': '實際比模擬更斜（昂得更辛苦）',
      },
      legroomOptions: {
        '寬闊（可伸直腳）': '寬闊（可伸直腳）',
        標準適中: '標準適中',
        '偏窄（易頂膝頭）': '偏窄（易頂膝頭）',
      },
      seatWidthOptions: {
        寬敞舒適: '寬敞舒適',
        標準: '標準',
        '偏窄（易撞手肘）': '偏窄（易撞手肘）',
      },
      envTagLabels: {
        '#近出入口人流干擾': '#近出入口人流干擾',
        '#安全出口綠光刺眼': '#安全出口綠光刺眼',
        '#冷氣極凍': '#冷氣極凍',
        '#冷氣唔夠': '#冷氣唔夠',
        '#低音音響震撼': '#低音音響震撼',
        '#扶手可拉起': '#扶手可拉起',
        '#固定扶手': '#固定扶手',
        '#視線完全無遮擋': '#視線完全無遮擋',
        '#前排輕微遮字幕': '#前排輕微遮字幕',
        '#走廊地燈刺眼': '#走廊地燈刺眼',
      },
    },
  },

  en: {
    docTitle: (venues, halls) => `HK Cinema 3D Seat View | ${venues} Venues · ${halls} Houses`,
    langSwitchLabel: '繁',
    langSwitchAria: 'Switch language to Traditional Chinese',
    topChips: {
      venuesCount: (covered, total) => `${covered}/${total}`,
      venuesAria: (covered, total) => `Browse Hong Kong cinema coverage (${covered}/${total})`,
      hallChipAria: (cinema, hall) => `Switch cinema or house: current ${cinema} ${hall}`,
      back: 'Back',
      backAria: 'Cancel and return to simulator',
    },
    topTitles: {
      seat: (row, num) => `Row ${row} · ${num}`,
      height: (cm) => `${cm} cm`,
      halls: (count) => `${count} Houses`,
      calibrate: 'Calibrate',
    },
    straddle: {
      eyeLevelAria: (row) => `Jump to Eye Level row (Row ${row})`,
      eyeLevelTitle: (range) => `Eye Level: ${range}`,
      bookTickets: 'Book Seats',
      bookTicketsAria: (chain) => `Open ${chain} official ticketing site`,
      bookTicketsTitle: (chain, url) => `Book via ${chain} (${url})`,
      calibrateSeat: 'Calibrate',
      calibrateAria: 'Submit real-world seat comfort feedback',
      switchVenueAria: 'Switch cinema and house',
      switchVenueTitle: 'Quick switch cinema and house',
    },
    modePill: {
      navAria: 'Primary View Mode',
      viewfinder: 'View',
      seatmap: 'Seats',
      studio: 'Fit',
      directory: 'Venues',
    },
    desktopTabs: {
      viewfinderSectionAria: '3D Live Seat Viewfinder',
      inspectorSectionAria: 'Interactive Seat Map and Fit Studio',
      tablistAria: 'Inspector Panel Tabs',
      seatmap: 'Seat Map',
      studio: 'Fit Studio',
      directory: 'Venues',
    },
    immersive: {
      enter: 'Pure View',
      exit: 'Show Controls',
      toggleAria: 'Toggle distraction-free pure cinema mode',
    },
    dock: {
      prevSeatAria: 'Move one seat left',
      nextSeatAria: 'Move one seat right',
      tools: 'Tools',
      toolsAria: 'Open optical tools and hall specs',
      toolsTitle: 'Cinema Optical Tools',
      aspectLabel: 'Projection Aspect Ratio',
      guidesToggle: 'Viewfinder Grid & Subtitle Guide',
      guidesOn: 'On',
      guidesOff: 'Off',
      bookShort: 'Book',
      calibrateShort: 'Calibrate',
      sheetExpandAria: 'Expand inspector sheet height',
      sheetHalfAria: 'Collapse sheet to half height for 3D view',
      sheetCloseAria: 'Close panel and return to full 3D view',
      live3dBadge: 'Live 3D Sync',
      hideDetails: 'Hide',
      showDetails: 'Show',
      bodyFitShort: (cm) => `Fit ${cm}cm`,
      lensWhole: 'Whole',
      lensEye: '1× Eye',
      lensToggleAria: 'Toggle between full-hall view and natural 1x eye FOV',
      arMotionOn: 'AR Live',
      arMotionOff: 'AR',
      arMotionAria: 'Toggle spatial AR motion head-tracking',
      pinchHint: 'Pinch zoom · Drag look',
      bookCompact: 'Book',
      backToSeatShort: 'Seat',
    },
    journey: {
      stepCinema: 'Cinema',
      stepSeat: 'Seat',
      stepView: '3D View',
      stepBook: 'Book',
      ctaToSeat: 'Choose Seat',
      ctaToView: 'Enter 3D View',
      ctaToBook: 'Guide to Book',
      promptTitle: 'Pick a movie and cinema',
      promptSub: 'Select a now-showing or upcoming release to match its aspect ratio and format across 51 HK cinemas',
      moviesHeading: 'Now Showing & Upcoming',
      moviesTabNow: 'Now Showing',
      moviesTabUpcoming: 'Upcoming',
      moviesClearSelection: 'Clear Movie Filter',
      moviesSelectedTipPrefix: 'Seating tip: ',
      moviesFilterApplied: (formatLabel) => `Matched format: ${formatLabel}`,
      selectedVenueBarLabel: 'Selected House',
      seatStepHelper: 'Tap any seat on the chart while previewing the live 3D sightline',
      seatStepLive3dHint: 'Drag 3D view to look around',
      watchTrailerQuick: 'Play Trailer on Screen',
      watchTrailerFor: (title) => `Play ${title} Trailer`,
      watchTrailerExternalAria: 'Open official trailer on YouTube',
      trailerSoundOn: 'Sound On',
      trailerSoundMuted: 'Unmute',
      trailerSoundAria: 'Toggle trailer audio mute',
      stopTrailer: 'Back to Optics',
      trailerMoviePickLabel: 'Trailer Film',
    },
    booking: {
      eyebrow: 'STEP 4 · BOOKING HANDOFF',
      title: (cinema) => `${cinema} Booking Guide`,
      movieSelectedLabel: 'Selected Film',
      movieNotChosen: 'Open Simulator (No Film Locked)',
      seatLabel: 'Target Seat',
      aspectLabel: 'Frame Spec',
      verdictLabel: 'Sightline Summary',
      backupTitle: 'Nearby Backup Seats (Tap to Preview)',
      backupHint: 'If your primary pick is taken at checkout, grab one of these next-best seats:',
      checklistTitle: '3-Step Checkout Checklist',
      step1Title: '1. Confirm Circuit & Showtime',
      step1Desc: (chain, movieTitle) =>
        movieTitle
          ? `Open ${chain} ticketing and select "${movieTitle}" at your preferred time.`
          : `Open ${chain} ticketing and pick your film and showtime.`,
      step2Title: '2. Verify the Exact House',
      step2Desc: (hall, formats) => `Make sure the listing specifies "${hall}" (${formats}).`,
      step3Title: '3. Watch Seat Numbering Direction',
      step3DescRtl: (row, num) => `This hall numbers seats Right to Left. Select Row ${row}, Seat ${num} on the circuit map.`,
      step3DescLtr: (row, num) => `This hall numbers seats Left to Right. Select Row ${row}, Seat ${num} on the circuit map.`,
      copySeat: 'Copy Seat Note',
      copiedSeat: 'Copied ✓',
      openOfficial: (chain) => `Open ${chain} Ticketing`,
      noOfficialUrl: 'No direct online ticketing URL is linked for this house. Book via the cinema box office or app.',
      backTo3d: 'Back to 3D View',
      changeSeat: 'Change Seat',
      calibratePrompt: 'Log Real-World Fit',
    },
    viewfinder: {
      webglErrorTitle: '3D Viewfinder Unavailable',
      webglErrorDesc: 'WebGL could not initialize in this browser. You can still use the 2D Seat Map and Fit Studio.',
      webglRetry: 'Reload 3D Viewfinder',
      loading3d: 'Loading 3D Optical Hall...',
      playbackGroupAria: 'Screen Playback Source',
      playbackOptics: 'Optics',
      playbackAntipiracy: 'Anti-Piracy',
      playbackTrailer: 'Trailer',
      playbackAntipiracyTitle: 'Hong Kong IPD Anti-Piracy Cinema Spot',
      playbackTrailerTitle: (title) => `${title} Official Trailer`,
      quickSwitchAria: 'Quick switch cinema or house',
      railGrid: 'GRID',
      railHead: 'HEAD',
      railHeadCm: (cm) => `${cm}CM`,
      railEye: 'EYE',
      railSpecs: 'SPECS',
      railReset: 'RESET',
      railGridAriaShow: 'Show viewfinder grid and focus brackets',
      railGridAriaHide: 'Hide viewfinder grid and focus brackets',
      railHeadAria: 'Front-row viewer height subtitle obstruction check',
      railEyeAria: (row) => `Snap to Eye Level row (Row ${row})`,
      railSpecsAria: 'Inspect auditorium projection specifications',
      railResetAria: 'Recenter camera view',
      panCompassReset: (yawDeg) => `YAW ${yawDeg > 0 ? '+' : ''}${yawDeg}° · RESET`,
      headDrawerTitle: 'FRONT VIEWER HEIGHT',
      headDrawerCloseAria: 'Close front viewer height drawer',
      occluderNone: 'None',
      occluderNoneSub: 'Clear view',
      occluderFemale: 'Avg Female',
      occluderMale: 'Avg Male',
      occluderTall: 'Tall Viewer',
      specsDrawerTitle: 'AUDITORIUM SPECS',
      specsDrawerCloseAria: 'Close specifications drawer',
      specsDefaultDesc: 'Standard cinema projection specification.',
      specsDims: (w, h, pitch, riser) => `Screen ${w}m × ${h}m · Pitch ${pitch}m · Riser ${riser}m`,
      rowScrubberLabel: 'Scrub auditorium row',
      prevRowAria: 'Move to frontward row',
      nextRowAria: 'Move to rearward row',
      telemetryAria: '3D Optical and Sightline Telemetry',
      eyeHeight: 'Eye',
      elevation: 'Tilt',
      distance: 'Dist',
      fov: 'FOV',
      pannedState: 'Panned',
      dragHint: 'Drag to look',
      tierOptimal: 'Optimal',
      tierMild: 'Mild Tilt',
      tierDanger: 'Neck Strain',
      fovImmersive: 'Immersive',
      fovBalanced: 'Balanced',
      fovPanoramic: 'Panoramic',
      obstructionClear: 'Clear sightline (no front viewer enabled)',
      obstructionFrontRow: (row) => `Row ${row} is the front row with zero obstruction`,
      obstructionUnblocked: (cm) => `${cm}cm front viewer clears subtitle safe zone`,
      obstructionPartial: (cm, pct) => `${cm}cm front viewer intrudes ${pct}% into subtitle zone`,
      obstructionBlocked: (cm) => `Warning: ${cm}cm front viewer blocks bottom 15% subtitles`,
      canvasHeader: (aspect) => `OPTICAL REFERENCE  ·  ASPECT ${aspect}`,
      canvasSafeZone: '▲ SUBTITLE SAFE ZONE (BOTTOM 15%)',
      canvasHeadline: 'Every seat frames the story differently',
      canvasSubline: 'Live Optical Sightline Simulation',
      arToggleLabel: 'AR HUD',
      arToggleAria: 'Toggle 3D spatial AR optical overlay',
      arEyeHorizon: 'EYE HORIZON 0°',
      arScreenTag: (w, h, ratio) => `${w}×${h}m · ${ratio}`,
      arDistanceTag: (dist, deg) => `${dist}m · TILT ${deg}°`,
    },
    seatmap: {
      loadingPreview: 'Loading 3D preview...',
      previewCollapsed: (deg, label) => `3D preview collapsed · Tilt ${deg}° (${label})`,
      showPreview: 'Show 3D Preview',
      hidePreview: 'Hide',
      expand3d: 'Full 3D',
      expand3dAria: 'Expand to full-screen 3D viewfinder',
      elevationBadge: (deg) => `Tilt ${deg}°`,
      hallMeta: (chain, pitch, riser) => `${chain} · Pitch ${pitch}m · Riser ${riser}m`,
      seatReadout: (row, num) => `Row ${row} · Seat ${num}`,
      seatTypeWheelchair: 'Wheelchair Bay',
      seatTypeCouple: 'Twin Couple',
      seatType4dx: '4DX Motion',
      seatTypeMx4d: 'MX4D Motion',
      seatTypeStandard: 'Standard Seat',
      eyeLevelBadge: (range) => `Eye Level: ${range}`,
      eyeLevelTooltip: (row, deg) => `Screen center angle -2° to +4° (closest to 0° is Row ${row}: ${deg}°)`,
      jumpFront: (row) => `Row ${row} Front`,
      jumpMid: (row) => `Row ${row} Mid`,
      jumpEye: (row) => `Row ${row} Eye`,
      zoomIn: '1:1 Zoom',
      fitWidth: 'Fit Width',
      legendRegular: 'Standard',
      legendSelected: 'Selected',
      legendCouple: 'Couple Twin',
      legendWheelchair: (rows) => `Wheelchair (Row ${rows})`,
      legendReserved: 'Blocked',
      numberingRtl: 'Seats: Right → Left',
      numberingLtr: 'Seats: Left → Right',
      screenDirection: (w, h) => `SCREEN DIRECTION · ${w}m × ${h}m`,
      walkway: 'CROSS AISLE',
      walkwayAria: 'Cross aisle',
      reservedTitle: (row) => `Row ${row} blocked cell`,
      reservedAria: (row) => `Row ${row} blocked cell`,
      seatAria: (row, num, suffix) => `Row ${row} Seat ${num}${suffix}`,
      seatSuffixWheelchair: ' (Wheelchair Bay)',
      seatSuffixCouple: ' (Twin Couple)',
      specDisclaimer: '3D geometry is modeled from public seating charts and standard hall specs for reference.',
    },
    studio: {
      sittingEyeLabel: 'SITTING EYE HEIGHT',
      eyeLevelButton: (range) => `EYE LEVEL ${range}`,
      chartSectionAria: 'Row Viewing Elevation Angles',
      chartTitle: 'ROW CENTER TILT (°)',
      chartHint: 'Tap bar to jump · Sweet spot -2° to +4°',
      chartBarAria: (row, deg) => `Row ${row} center angle ${deg} degrees`,
      tileAccuracyTitle: '3D MATCH',
      tileAccuracyBuilding: 'Pending',
      tileAccuracySub: 'Unlocks at 10',
      tileLegroomTitle: 'PITCH',
      tileSeatWidthTitle: 'WIDTH',
      profileSectionAria: 'Body Profile Settings',
      profileTitle: 'Body Profile',
      profileHint: 'Height ±6cm · Live 3D eye sync',
      heightLabel: 'Height (145–195 cm)',
      weightLabel: 'Weight (Optional, 35–150 kg)',
      weightPlaceholder: 'Skip',
      weightClearAria: 'Clear weight field',
      weightUnit: 'kg',
      comfortSectionAria: 'Seating Comfort and Crowd Reports',
      crowdVerifiedBadge: 'Crowd Matched Fit',
      physicalEstimateBadge: 'Biomechanical Estimate',
      calibrateAction: 'Calibrate / Report',
      crowdVerifiedBody: (profile, count, pct, matched) =>
        `Among viewers with similar build (${profile}), ${count} (${pct}%) rated this hall comfortable across ${matched} matched reports.`,
      physicalEstimateBody: (pitch, width, profile, leg, seat) =>
        `Based on row pitch (${pitch}m) and seat width (${width}m) for ${profile}: ${leg}, ${seat}.`,
      reportProgressLabel: 'Verified Hall Reports',
      reportCount: (count) => `${count} / 10`,
      reportThresholdHint: 'Percentage stats unlock once 10 verified reports are logged for this hall.',
      envTagsTitle: 'Environment Tags',
      envTagsCount: (count) => `${count} logged`,
      envTagsEmpty: 'No environment tags logged yet. Share your in-hall experience.',
      reportNow: 'Report Now',
      legalDisclaimer:
        'Disclaimer: Hall proportions, row pitch, and screen angles are estimated from public seating plans and cinema standards for ticket reference only (unofficial tool).',
      legroomWide: (pitch) => `Generous legroom (${pitch}m)`,
      legroomMedium: (pitch) => `Standard legroom (${pitch}m)`,
      legroomTight: (pitch) => `Snug legroom (${pitch}m)`,
      widthWide: (w) => `Wide seat (${w}m)`,
      widthMedium: (w) => `Standard width (${w}m)`,
      widthNarrow: (w) => `Narrow seat (${w}m)`,
    },
    directory: {
      coverageSummary: (covered, total, halls, updated) =>
        `${covered} / ${total} Venues · ${halls} Houses · Updated ${updated}`,
      heading: 'HK Cinemas',
      formatGroupAria: 'Filter cinemas by projection format',
      formatAllLabel: 'All',
      formatAllShort: 'ALL',
      formatImaxShort: 'IMAX',
      formatInfinityLabel: 'Infinity Vision',
      formatInfinityShort: 'INFINITY',
      formatLuxeLabel: 'LUXE · THX',
      formatLuxeShort: 'LUXE',
      formatMotionLabel: '4DX · MX4D',
      formatMotionShort: '4DX',
      currentBadge: (district) => `ACTIVE · ${district}`,
      rowsSeatsCount: (rows, seats) => `${rows} Rows / ${seats} Seats`,
      launchViewfinderAria: 'Open 3D Viewfinder',
      screenAspectCaption: (w, h, ratio) => `Screen Aspect ${w}m × ${h}m (${ratio}:1)`,
      switchHallTitle: (count) => `Switch House (${count})`,
      searchLabel: 'Search cinemas, districts, or circuits',
      searchPlaceholder: 'Search venue, district, or circuit (e.g. Tsim Sha Tsui, IMAX)',
      searchClearAria: 'Clear search query',
      filterAll: (n) => `All (${n})`,
      filterCovered: (n) => `Active (${n})`,
      filterUpcoming: (n) => `Upcoming (${n})`,
      emptyTitle: 'No matching cinemas found',
      emptyHint: 'Try clearing your search query or resetting the format filter.',
      resetFilters: 'Reset Filters',
      movieScrollPrevAria: 'Scroll movies left',
      movieScrollNextAria: 'Scroll movies right',
      regionCovered: (covered, total) => `${covered} / ${total} Active`,
      statusSimulating: 'Active',
      hallCountBadge: (count) => `${count} Halls`,
      statusUpcoming: 'Upcoming',
      footerNote: (total) =>
        `Tap any active cinema to load its 3D hall simulator. Upcoming venues (${total} total across HK) are queued for layout calibration.`,
    },
    quickSwitcher: {
      eyebrow: 'QUICK SWITCH',
      title: 'Select Cinema & House',
      closeAria: 'Close quick switcher',
      filterByFormat: 'Filter by Format',
      selectCinemaLabel: '1. Select Cinema',
      selectHallLabel: '2. Select House',
      regionGroupLabel: (region, venues, halls) => `${region} (${venues} Venues · ${halls} Houses)`,
      venueOption: (district, name, halls) => `[${district}] ${name} (${halls} Houses)`,
      venueUpcomingOption: (district, name) => `[${district}] ${name} (Upcoming)`,
      quickPickHalls: 'Quick Select House',
      doneButton: 'Done',
    },
    calibration: {
      decisionLabel: 'CALIBRATE · SAVE LOCAL',
      cancelAria: 'Cancel calibration',
      confirmAria: 'Save seat calibration report',
      heading: (row, num) => `Report Row ${row} · Seat ${num}`,
      errHeight: 'Please enter a height between 145 and 195 cm, or leave blank.',
      errWeight: 'Please enter a weight between 35 and 150 kg, or leave blank.',
      bodyTitle: 'Your Body Profile (Optional)',
      prefillBody: 'Use Studio Profile',
      clearBody: 'Clear to Omit',
      heightLabel: 'Height (145–195 cm)',
      weightLabel: 'Weight (35–150 kg, optional)',
      optionalPlaceholder: 'Omit',
      accuracyQuestion: 'Did the 3D view match your real-world sightline?',
      legroomQuestion: 'Legroom Clearance',
      seatWidthQuestion: 'Seat Width Comfort',
      envTagsQuestion: 'Environment & Position Tags (Multi-select)',
      otherTagButton: '+ Custom',
      customTagAria: 'Enter custom tag (max 15 chars)',
      customTagPlaceholder: 'Custom tag (max 15 chars)',
      addTagButton: 'Add',
      noteLabel: 'Additional Notes (Optional)',
      notePlaceholder: 'Share screen obstruction, acoustic, or comfort details (max 400 chars)',
      disclaimer: '3D room dimensions are modeled estimates. Submitted reports are stored locally in your browser to refine comfort matching.',
      toastSaved: (label) => `✓ Saved local seat report for "${label}".`,
      accuracyOptions: {
        非常準確: 'Spot On',
        大致準確: 'Mostly Accurate',
        '模擬比實際更斜（個頭無咁辛苦）': 'Sim Looked Steeper (Easier in person)',
        '實際比模擬更斜（昂得更辛苦）': 'Actual Was Steeper (More neck tilt)',
      },
      legroomOptions: {
        '寬闊（可伸直腳）': 'Spacious (Stretch out)',
        標準適中: 'Standard Fit',
        '偏窄（易頂膝頭）': 'Tight (Knees touch)',
      },
      seatWidthOptions: {
        寬敞舒適: 'Wide & Comfy',
        標準: 'Standard',
        '偏窄（易撞手肘）': 'Narrow (Elbow rub)',
      },
      envTagLabels: {
        '#近出入口人流干擾': '#NearExitTraffic',
        '#安全出口綠光刺眼': '#BrightExitSign',
        '#冷氣極凍': '#FreezingAC',
        '#冷氣唔夠': '#WarmHall',
        '#低音音響震撼': '#PunchyBass',
        '#扶手可拉起': '#LiftableArmrest',
        '#固定扶手': '#FixedArmrest',
        '#視線完全無遮擋': '#ClearView',
        '#前排輕微遮字幕': '#SlightSubBlock',
        '#走廊地燈刺眼': '#BrightStepLED',
      },
    },
  },
};
