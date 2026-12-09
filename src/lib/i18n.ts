export type SupportedLocale = 'vi' | 'en' | 'ja';
export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['vi', 'en', 'ja'];
export const LANG_STORAGE_KEY = 'atelier.lang.v1';
export const LANG_COOKIE_NAME = 'atelier_lang';

export interface ParsedGeoMeta {
  lang: SupportedLocale;
  country: string;
  source: string;
}

export const TRANSLATIONS: Record<SupportedLocale, Record<string, string>> = {
  vi: {
    'home.countSub': 'journal',
    'home.navAria': 'Menu chính',
    'home.btn.mp3Dock': 'MP3 Dock',
    'home.btn.classic': 'P3R Classic',
    'home.btn.waterPause': 'Dừng nước',
    'home.btn.waterResume': 'Chạy nước',
    'home.btn.sfxOff': 'Âm thanh',
    'home.btn.sfxOn': 'Đang bật',
    'home.btn.replay': 'Xem lại',
    'home.soon': 'Mục này sắp có',
    'home.prompts.nav': 'Chọn',
    'home.prompts.confirm': 'Mở',
    'home.prompts.back': 'Về',
    'stage.fallback': 'WebGL tạm gián đoạn — đang hiển thị nền an toàn.',
    'scene.back': 'Về',
    'scene.journal.question': 'Bạn muốn đọc bài nào?',
    'scene.post.question': 'Đọc xong rồi?',
    'scene.projects.question': 'Dự án nào?',
    'scene.portfolio.question': 'Mình là ai',
    'scene.music.question': 'Bạn muốn nghe gì?',
    'scene.lounge.question': 'Góc dừng chân nhỏ',
    'scene.about.question': 'Hồ sơ & công cụ',
    'scene.archive.question': 'Bạn muốn tìm gì?',
    'scene.contact.question': 'Bạn muốn gửi cho ai?',
    'scene.config.question': 'Giao diện & âm thanh',
    'journal.openDemo': 'Mở 3D Demo & BOM',
    'journal.allPosts': 'Tất cả bài viết',
    'about.ownerLabel': 'Chủ nhân',
    'about.roleLabel': 'Chuyên môn',
    'about.noteLabel': 'Ghi chú',
    'lounge.empty': 'Chưa có bài nào.',
    'lounge.openStudio': 'Mở Walkman Music Studio →',
    'mp3.dockAria': 'Trình phát MP3 nhanh',
    'mp3.openStudio': 'Mở Studio ↗',
    'mp3.prev': 'Trước',
    'mp3.next': 'Tiếp',
    'mp3.play': 'Phát',
    'mp3.pause': 'Tạm dừng',
    'mp3.pickShort': '+ MP3',
    'mp3.pickFull': '+ Chọn file nhạc',
    'mp3.vol': 'Âm lượng',
    'mp3.drop': 'Kéo thả file .mp3 / .ogg / .wav vào đây hoặc chọn từ máy',
    'mp3.propOn': '3D MP3: BẬT',
    'mp3.propOff': '3D MP3: TẮT',
    'mp3.noTrack': 'Chưa có track',
    'config.langTitle': 'Ngôn ngữ hiển thị (Localization)',
    'config.langDesc': 'Tự động nhận diện theo vùng IP (VN/JP/Quốc tế) hoặc chọn thủ công',
    'config.langAuto': 'Tự động (Geo)',
    'config.layoutTitle': 'Chế độ bố cục Menu chính',
    'config.layoutDesc': 'Chuyển đổi P3R Classic thuần túy hoặc gắn thêm MP3 Dock',
    'config.sfxTitle': 'Hiệu ứng âm thanh Menu (SFX)',
    'config.sfxDesc': 'Âm thanh WebAudio sạch (tắt mặc định cho tới khi bật)',
    'config.on': 'BẬT',
    'config.off': 'TẮT',
    'config.sfxVolTitle': 'Âm lượng SFX',
    'config.sfxVolDesc': 'Điều chỉnh độ lớn khi rê và mở mục',
    'config.waterTitle': 'Chất lượng mặt nước & Shader',
    'config.waterDesc': 'Eco giảm DPR và tần suất caustic cho máy pin yếu',
    'config.motionTitle': 'Chế độ chuyển động (Motion Budget)',
    'config.motionDesc': 'Auto theo hệ thống, Full giữ đủ hiệu ứng, Reduced tắt chuyển động nền',
    'config.motionAuto': 'Tự động',
    'config.motionFull': 'Đầy đủ',
    'config.motionReduced': 'Giảm động',
    'config.propTitle': 'Đạo cụ 3D MP3 & Tai nghe',
    'config.propDesc': 'Hiển thị máy MP3 gắn trên tay & đầu nhân vật ở /music/',
    'config.replayTitle': 'Màn hình đồng hồ Dark Hour',
    'config.replayDesc': 'Phát lại hiệu ứng đồng hồ & chuyển cảnh mở màn',
    'config.replayBtn': '[R] Xem lại mở màn',
    'config.statusDefault': 'Đã đồng bộ cấu hình cục bộ.',
    'config.reset': 'Khôi phục mặc định',
    'keyhelp.select': 'Chọn',
    'keyhelp.open': 'Mở',
    'keyhelp.back': 'Về',
    'keyhelp.close': 'Đóng',
    'keyhelp.scroll': 'Cuộn',
    'post.tocTitle': 'Mục lục',
    'post.tocToggle': 'Mục lục bài viết',
    'post.copy': 'Sao chép',
    'post.copied': 'Đã chép ✓',
    'post.closeLightbox': 'Đóng ảnh (Esc / Chuột phải)',
  },
  en: {
    'home.countSub': 'journal',
    'home.navAria': 'Main menu',
    'home.btn.mp3Dock': 'MP3 Dock',
    'home.btn.classic': 'P3R Classic',
    'home.btn.waterPause': 'Pause water',
    'home.btn.waterResume': 'Resume water',
    'home.btn.sfxOff': 'SFX Off',
    'home.btn.sfxOn': 'SFX On',
    'home.btn.replay': 'Replay',
    'home.soon': 'Coming soon',
    'home.prompts.nav': 'Move',
    'home.prompts.confirm': 'Open',
    'home.prompts.back': 'Back',
    'stage.fallback': 'WebGL paused — showing safe backdrop.',
    'scene.back': 'Back',
    'scene.journal.question': 'Which article would you like to read?',
    'scene.post.question': 'Finished reading?',
    'scene.projects.question': 'Which project?',
    'scene.portfolio.question': 'Who am I?',
    'scene.music.question': 'What would you like to listen to?',
    'scene.lounge.question': 'Take a breather',
    'scene.about.question': 'Profile & tools',
    'scene.archive.question': 'What are you looking for?',
    'scene.contact.question': 'Who would you like to reach?',
    'scene.config.question': 'Display, audio & language',
    'journal.openDemo': 'Open 3D Demo & BOM',
    'journal.allPosts': 'All posts',
    'about.ownerLabel': 'Author',
    'about.roleLabel': 'Focus',
    'about.noteLabel': 'Studio',
    'lounge.empty': 'No lounge tracks yet.',
    'lounge.openStudio': 'Open Walkman Music Studio →',
    'mp3.dockAria': 'Quick MP3 dock',
    'mp3.openStudio': 'Open Studio ↗',
    'mp3.prev': 'Prev',
    'mp3.next': 'Next',
    'mp3.play': 'Play',
    'mp3.pause': 'Pause',
    'mp3.pickShort': '+ MP3',
    'mp3.pickFull': '+ Choose audio files',
    'mp3.vol': 'Volume',
    'mp3.drop': 'Drop .mp3 / .ogg / .wav files here or pick from disk',
    'mp3.propOn': '3D MP3: ON',
    'mp3.propOff': '3D MP3: OFF',
    'mp3.noTrack': 'No track',
    'config.langTitle': 'Display Language',
    'config.langDesc': 'Auto-detect by region IP (VN/JP/Global) or pick manually',
    'config.langAuto': 'Auto (Geo)',
    'config.layoutTitle': 'Main Menu Layout Mode',
    'config.layoutDesc': 'Switch between pure P3R Classic or attach the MP3 Dock',
    'config.sfxTitle': 'Menu Sound Effects (SFX)',
    'config.sfxDesc': 'Clean procedural WebAudio cues (muted until enabled)',
    'config.on': 'ON',
    'config.off': 'OFF',
    'config.sfxVolTitle': 'SFX Volume',
    'config.sfxVolDesc': 'Adjust volume for cursor hover and confirm cues',
    'config.waterTitle': 'Water & Shader Quality',
    'config.waterDesc': 'Eco lowers DPR and caustic rate for battery saving',
    'config.motionTitle': 'Motion Budget Mode',
    'config.motionDesc': 'Auto follows OS preference, Full keeps effects, Reduced simplifies background',
    'config.motionAuto': 'Auto',
    'config.motionFull': 'Full',
    'config.motionReduced': 'Reduced',
    'config.propTitle': '3D MP3 Player & Headphones Prop',
    'config.propDesc': 'Show handheld MP3 prop & headphones on character in /music/',
    'config.replayTitle': 'Dark Hour Clock Intro',
    'config.replayDesc': 'Replay the opening Dark Hour clock wipe sequence',
    'config.replayBtn': '[R] Replay Intro',
    'config.statusDefault': 'Local settings synchronized.',
    'config.reset': 'Reset defaults',
    'keyhelp.select': 'Select',
    'keyhelp.open': 'Open',
    'keyhelp.back': 'Back',
    'keyhelp.close': 'Close',
    'keyhelp.scroll': 'Scroll',
    'post.tocTitle': 'On this page',
    'post.tocToggle': 'Table of contents',
    'post.copy': 'Copy',
    'post.copied': 'Copied ✓',
    'post.closeLightbox': 'Close image (Esc / Right-Click)',
  },
  ja: {
    'home.countSub': 'ジャーナル',
    'home.navAria': 'メインメニュー',
    'home.btn.mp3Dock': 'MP3ドック',
    'home.btn.classic': 'P3Rクラシック',
    'home.btn.waterPause': '水面を停止',
    'home.btn.waterResume': '水面を再開',
    'home.btn.sfxOff': 'SEオフ',
    'home.btn.sfxOn': 'SEオン',
    'home.btn.replay': '再生',
    'home.soon': '準備中',
    'home.prompts.nav': '選択',
    'home.prompts.confirm': '決定',
    'home.prompts.back': '戻る',
    'stage.fallback': 'WebGL一時停止中 — セーフ背景を表示しています。',
    'scene.back': '戻る',
    'scene.journal.question': 'どの記事を読みますか？',
    'scene.post.question': '読み終わりましたか？',
    'scene.projects.question': 'どのプロジェクトを見ますか？',
    'scene.portfolio.question': 'プロフィール',
    'scene.music.question': '何を聴きますか？',
    'scene.lounge.question': 'ひと休みしよう',
    'scene.about.question': '経歴と使用ツール',
    'scene.archive.question': '何をお探しですか？',
    'scene.contact.question': '連絡先はこちら',
    'scene.config.question': '表示・音声・言語',
    'journal.openDemo': '3Dデモ・BOMを開く',
    'journal.allPosts': 'すべての記事',
    'about.ownerLabel': '制作者',
    'about.roleLabel': '専門分野',
    'about.noteLabel': '拠点',
    'lounge.empty': 'トラックはまだありません。',
    'lounge.openStudio': 'Walkman Music Studio を開く →',
    'mp3.dockAria': 'MP3ドック',
    'mp3.openStudio': 'スタジオを開く ↗',
    'mp3.prev': '前へ',
    'mp3.next': '次へ',
    'mp3.play': '再生',
    'mp3.pause': '一時停止',
    'mp3.pickShort': '+ MP3',
    'mp3.pickFull': '+ 音楽ファイルを選択',
    'mp3.vol': '音量',
    'mp3.drop': '.mp3 / .ogg / .wav ファイルをここにドロップ、または端末から選択',
    'mp3.propOn': '3D MP3: オン',
    'mp3.propOff': '3D MP3: オフ',
    'mp3.noTrack': 'トラックなし',
    'config.langTitle': '表示言語 (Localization)',
    'config.langDesc': '地域IP（VN/JP/海外）から自動判定、または手動で切替',
    'config.langAuto': '自動 (地域)',
    'config.layoutTitle': 'メインメニューのレイアウト',
    'config.layoutDesc': '純正P3Rクラシック表示とMP3ドック付き表示を切替',
    'config.sfxTitle': 'メニュー効果音 (SFX)',
    'config.sfxDesc': 'クリーンなWebAudio効果音（初期状態はオフ）',
    'config.on': 'オン',
    'config.off': 'オフ',
    'config.sfxVolTitle': 'SFX音量',
    'config.sfxVolDesc': 'カーソル移動・決定時の音量を調整',
    'config.waterTitle': '水面シェーダー品質',
    'config.waterDesc': 'Ecoモードは省電力向けにDPRとコースティクス頻度を下げます',
    'config.motionTitle': 'モーション設定 (Motion Budget)',
    'config.motionDesc': '自動はOS設定に連動、フルは全演出、低モーションは背景を簡素化',
    'config.motionAuto': '自動',
    'config.motionFull': 'フル',
    'config.motionReduced': '低モーション',
    'config.propTitle': '3D MP3プレーヤー＆ヘッドホン',
    'config.propDesc': '/music/ 画面でキャラクターに3D MP3とヘッドホンを表示',
    'config.replayTitle': 'ダークアワー時計演出',
    'config.replayDesc': '起動画面の時計ワイプ演出をもう一度再生します',
    'config.replayBtn': '[R] 演出を再生',
    'config.statusDefault': 'ローカル設定を同期しました。',
    'config.reset': '初期設定に戻す',
    'keyhelp.select': '選択',
    'keyhelp.open': '決定',
    'keyhelp.back': '戻る',
    'keyhelp.close': '閉じる',
    'keyhelp.scroll': 'スクロール',
    'post.tocTitle': '目次',
    'post.tocToggle': '目次を開く',
    'post.copy': 'コピー',
    'post.copied': 'コピー済み ✓',
    'post.closeLightbox': '閉じる (Esc / 右クリック)',
  },
};

export const MENU_I18N: Record<SupportedLocale, Record<string, { command: string; question: string }>> = {
  vi: {
    journal: { command: 'Xem Journal', question: 'Bạn muốn đọc gì?' },
    projects: { command: 'Xem dự án', question: 'Dự án nào?' },
    portfolio: { command: 'Xem Portfolio', question: 'Mình là ai?' },
    music: { command: 'Mở máy MP3', question: 'Bạn muốn nghe gì?' },
    lounge: { command: 'Vào Lounge', question: 'Góc dừng chân nhỏ' },
    about: { command: 'Về mình', question: 'Hồ sơ & công cụ' },
    archive: { command: 'Xem Archive', question: 'Bạn muốn tìm gì?' },
    contact: { command: 'Liên hệ', question: 'Bạn muốn gửi cho ai?' },
    config: { command: 'Tùy chỉnh', question: 'Giao diện & âm thanh' },
  },
  en: {
    journal: { command: 'Read Journal', question: 'What would you like to read?' },
    projects: { command: 'Browse Projects', question: 'Which project?' },
    portfolio: { command: 'Open Portfolio', question: 'Who am I?' },
    music: { command: 'Launch MP3 Player', question: 'What would you like to listen to?' },
    lounge: { command: 'Enter Lounge', question: 'Take a breather' },
    about: { command: 'About Me', question: 'Profile & tools' },
    archive: { command: 'Browse Archive', question: 'What are you looking for?' },
    contact: { command: 'Get in Touch', question: 'Who would you like to reach?' },
    config: { command: 'Settings', question: 'Display, audio & language' },
  },
  ja: {
    journal: { command: 'ジャーナルを見る', question: 'どの記事を読みますか？' },
    projects: { command: 'プロジェクト一覧', question: 'どのプロジェクトを見ますか？' },
    portfolio: { command: 'ポートフォリオ', question: 'プロフィール' },
    music: { command: 'MP3プレーヤーを開く', question: '何を聴きますか？' },
    lounge: { command: 'ラウンジに入る', question: 'ひと休みしよう' },
    about: { command: '自己紹介・環境', question: '経歴と使用ツール' },
    archive: { command: 'アーカイブ一覧', question: '何をお探しですか？' },
    contact: { command: 'お問い合わせ', question: '連絡先はこちら' },
    config: { command: '環境設定', question: '表示・音声・言語' },
  },
};

export const PROJECTS_I18N: Record<SupportedLocale, Record<string, { blurb: string }>> = {
  vi: {
    'mizu-l2d': { blurb: 'Daemon hình nền Live2D cho Wayland/Niri, tương tác như trong game.' },
    KotobaFlow: { blurb: 'Học tiếng Nhật qua video: nhận dạng giọng nói và phân tích từ vựng.' },
    RiceBoot: { blurb: 'Một desktop Arch Linux đã "rice" chạy ngay trong trình duyệt, cho người chưa dùng Linux.' },
    'Atelier6K / Atelier6K HE': { blurb: 'Keypad 6 phím cho osu! từ bản Rev 0 tự học KiCad tới Atelier6K HE cảm biến Hall Effect, kèm bản demo 3D & BOM.' },
    'mizu-fetch': { blurb: 'Công cụ system fetch trong terminal, bố cục hai màn hình kiểu Nintendo DS.' },
    miraigo: { blurb: 'Lộ trình học JLPT.' },
  },
  en: {
    'mizu-l2d': { blurb: 'Interactive Live2D wallpaper daemon for Wayland/Niri with game-like responsiveness.' },
    KotobaFlow: { blurb: 'Learn Japanese from video with speech recognition and vocabulary breakdown.' },
    RiceBoot: { blurb: 'Browser-based pre-riced Arch Linux desktop experience for people new to Linux.' },
    'Atelier6K / Atelier6K HE': { blurb: 'Open-hardware osu! keypad evolving from a 2022 Rev 0 board to an 8 kHz Hall-effect rapid-trigger keypad with 3D demo & BOM.' },
    'mizu-fetch': { blurb: 'Terminal system fetch tool featuring a Nintendo DS inspired dual-screen layout.' },
    miraigo: { blurb: 'Guided JLPT study roadmap.' },
  },
  ja: {
    'mizu-l2d': { blurb: 'Wayland / Niri 向けのインタラクティブな Live2D 壁紙デーモン。' },
    KotobaFlow: { blurb: '音声認識と語彙解析を活用した動画ベースの日本語学習アプリ。' },
    RiceBoot: { blurb: 'ブラウザ上でそのまま動かせるカスタマイズ済み Arch Linux デスクトップ環境。' },
    'Atelier6K / Atelier6K HE': { blurb: '初代Rev 0から8 kHzホール効果ラピッドトリガー搭載HE版まで進化したオープンハードウェアosu!キーパッド（3Dデモ・BOM公開）。' },
    'mizu-fetch': { blurb: 'ニンテンドーDS風の二画面レイアウトを採用したターミナル向けシステム情報取得ツール。' },
    miraigo: { blurb: 'JLPT 学習ロードマップ。' },
  },
};

export const PORTFOLIO_I18N: Record<SupportedLocale, { facts: string[] }> = {
  vi: {
    facts: [
      'Sinh viên năm hai tại VKU (Đại học Công nghệ Thông tin và Truyền thông Việt - Hàn).',
      'Thích chơi game thư giãn, gacha và osu!.',
    ],
  },
  en: {
    facts: [
      'Sophomore at VKU (Vietnam-Korea University of Information and Communication Technology).',
      'Enjoys cozy games, gacha titles, and osu!.',
    ],
  },
  ja: {
    facts: [
      'ベトナム・韓国情報通信技術大学（VKU）2年生。',
      'カジュアルゲーム、ガチャゲーム、そして osu! が好きです。',
    ],
  },
};

export function normalizeLocale(raw: string | null | undefined): SupportedLocale | null {
  if (!raw) return null;
  const code = raw.trim().toLowerCase().slice(0, 2);
  return code === 'vi' || code === 'en' || code === 'ja' ? code : null;
}

export function parseGeoMeta(content: string | null | undefined): ParsedGeoMeta | null {
  if (!content) return null;
  const parts = content.trim().split(':');
  if (parts.length < 3) return null;
  const lang = normalizeLocale(parts[0]);
  if (!lang) return null;
  return { lang, country: parts[1] ?? '', source: parts[2] ?? 'geo' };
}

export function resolveClientLocale(opts: {
  search?: string;
  storedLang?: string | null;
  geoMeta?: string | null;
  defaultLang?: SupportedLocale;
}): SupportedLocale {
  const fromQuery = opts.search ? normalizeLocale(new URLSearchParams(opts.search).get('lang')) : null;
  if (fromQuery) return fromQuery;

  const fromStored = normalizeLocale(opts.storedLang);
  if (fromStored) return fromStored;

  const fromGeo = parseGeoMeta(opts.geoMeta);
  if (fromGeo) return fromGeo.lang;

  return opts.defaultLang ?? 'vi';
}

export function t(lang: SupportedLocale, key: string): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.vi[key] ?? key;
}

export function formatPostCount(count: number, lang: SupportedLocale): string {
  if (lang === 'en') return `${count} ${count === 1 ? 'post' : 'posts'}`;
  if (lang === 'ja') return `${count}件`;
  return `${count} bài`;
}

export function formatSeriesBanner(display: string, count: number, lang: SupportedLocale): string {
  return `Series: ${display} (${formatPostCount(count, lang)})`;
}
