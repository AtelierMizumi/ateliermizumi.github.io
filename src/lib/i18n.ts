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
    'submenu.open': 'Mở',
    'submenu.mail': 'Gửi email',
    'portfolio.profile': 'Hồ sơ',
    'about.row.hi': 'Xin chào',
    'about.row.school': 'Trường',
    'about.row.mail': 'Thư',
    'about.row.play': 'Giải trí',
    'about.row.note': 'Ghi chú',
    'journal.read': 'Đọc bài',
    'music.lead': 'Nhạc phát qua Spotify hoặc YouTube. Trình phát nằm ở góc màn hình và vẫn chạy khi bạn đi sang trang khác.',
    'music.open': 'Mở trình phát',
    'player.aria': 'Trình phát nhạc',
    'player.title': 'Nhạc',
    'player.move': 'Chuyển sang góc khác',
    'player.minimize': 'Thu nhỏ',
    'player.paste': 'Dán link Spotify / YouTube',
    'player.load': 'Mở',
    'player.invalid': 'Đây không phải link Spotify hoặc YouTube.',
    'home.countSub': 'journal',
    'home.navAria': 'Menu chính',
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
    'lounge.empty': 'Chưa có bài nào.',
    'lounge.openStudio': 'Mở Walkman Music Studio →',
    'config.langTitle': 'Ngôn ngữ hiển thị (Localization)',
    'config.langDesc': 'Tự động nhận diện theo vùng IP (VN/JP/Quốc tế) hoặc chọn thủ công',
    'config.langAuto': 'Tự động (Geo)',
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
    'submenu.open': 'Open',
    'submenu.mail': 'Send email',
    'portfolio.profile': 'Profile',
    'about.row.hi': 'Hello',
    'about.row.school': 'School',
    'about.row.mail': 'Mail',
    'about.row.play': 'Play',
    'about.row.note': 'Note',
    'journal.read': 'Read post',
    'music.lead': 'Music plays through Spotify or YouTube. The player sits in a corner and keeps going while you move between pages.',
    'music.open': 'Open player',
    'player.aria': 'Music player',
    'player.title': 'Music',
    'player.move': 'Move to next corner',
    'player.minimize': 'Minimize',
    'player.paste': 'Paste a Spotify / YouTube link',
    'player.load': 'Load',
    'player.invalid': 'That is not a Spotify or YouTube link.',
    'home.countSub': 'journal',
    'home.navAria': 'Main menu',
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
    'lounge.empty': 'No lounge tracks yet.',
    'lounge.openStudio': 'Open Walkman Music Studio →',
    'config.langTitle': 'Display Language',
    'config.langDesc': 'Auto-detect by region IP (VN/JP/Global) or pick manually',
    'config.langAuto': 'Auto (Geo)',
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
    'submenu.open': '開く',
    'submenu.mail': 'メールを送る',
    'portfolio.profile': 'プロフィール',
    'about.row.hi': 'こんにちは',
    'about.row.school': '学校',
    'about.row.mail': 'メール',
    'about.row.play': '遊び',
    'about.row.note': 'メモ',
    'journal.read': '記事を読む',
    'music.lead': '音楽は Spotify または YouTube で再生されます。プレイヤーは画面の隅に残り、ページを移動しても再生が続きます。',
    'music.open': 'プレイヤーを開く',
    'player.aria': 'ミュージックプレイヤー',
    'player.title': '音楽',
    'player.move': '次の角へ移動',
    'player.minimize': '最小化',
    'player.paste': 'Spotify / YouTube のリンクを貼り付け',
    'player.load': '開く',
    'player.invalid': 'Spotify か YouTube のリンクではありません。',
    'home.countSub': 'ジャーナル',
    'home.navAria': 'メインメニュー',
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
    'lounge.empty': 'トラックはまだありません。',
    'lounge.openStudio': 'Walkman Music Studio を開く →',
    'config.langTitle': '表示言語 (Localization)',
    'config.langDesc': '地域IP（VN/JP/海外）から自動判定、または手動で切替',
    'config.langAuto': '自動 (地域)',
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
    'p3r-reload-menu': { blurb: 'Dựng lại menu Camp 3D của Persona 3 Reload bằng WebGL2, chạy 60 FPS ngay trong trình duyệt.' },
    'mizu-l2d': { blurb: 'Daemon hình nền Live2D cho Wayland/Niri: nhân vật tương tác như trong game trên wlr-layer-shell và tạm dừng khi rảnh nên gần như không tốn tài nguyên.' },
    'dotfiles': { blurb: 'Rice Wayland cuộn-tiling cho Arch Linux trên niri, có shell Mizu (Quickshell) và Noctalia dự phòng, sống song song với KDE Plasma.' },
    'Atelier6K / Atelier6K HE': { blurb: 'Keypad 6 phím cho osu! từ bản Rev 0 tự học KiCad tới Atelier6K HE cảm biến Hall Effect, kèm bản demo 3D & BOM.' },
    'p3r-linux-rice': { blurb: 'Desktop Linux phong cách Persona 3 Reload dựng từ dữ liệu game: menu boot Limine, màn đăng nhập SDDM Qt6 và overlay Camp bằng Rust + Vulkan trên niri. Không chứa asset game.' },
    'nixos-kde-config': { blurb: 'Cấu hình NixOS + KDE Plasma 6 theo flakes, quản lý bằng Home-Manager và Plasma-Manager.' },
    'osu-farm-downloader': { blurb: 'Lọc và tải beatmap ranked "farm" cho osu! stable trên Linux và ổ ngoài, có GUI PySide6 và xem trước strain.' },
    'clawd-kitchen': { blurb: 'Căn bếp pixel-art nhỏ phía trên prompt của Claude Code: Clawd đội mũ đầu bếp thở, chớp mắt, hơi nước bốc lên từ nồi (24 FPS trong terminal).' },
    'azurlane-daily-tools': { blurb: 'Tự động hoá daily Azur Lane chạy trên Waydroid (Arch Linux + Wayland/niri), dựng trên ALAS (AzurLaneAutoScript).' },
  },
  en: {
    'p3r-reload-menu': { blurb: 'A 60 FPS WebGL2 reconstruction of the Persona 3 Reload 3D Camp menu, running in the browser.' },
    'mizu-l2d': { blurb: 'Ultra-low-overhead Live2D wallpaper daemon for Wayland/Niri: game-like interactive characters on wlr-layer-shell that pause when idle.' },
    'dotfiles': { blurb: 'A scrollable-tiling Wayland rice for Arch Linux built on niri, with the Mizu shell (Quickshell) and a Noctalia fallback, living side by side with KDE Plasma.' },
    'Atelier6K / Atelier6K HE': { blurb: 'Open-hardware osu! keypad evolving from a 2022 Rev 0 board to an 8 kHz Hall-effect rapid-trigger keypad with 3D demo & BOM.' },
    'p3r-linux-rice': { blurb: 'A Persona 3 Reload-inspired Linux desktop built from game data: Limine boot menu, Qt6 SDDM greeter and a Rust + Vulkan Camp overlay on niri. Ships no game assets.' },
    'nixos-kde-config': { blurb: 'NixOS + KDE Plasma 6 flake configuration managed with Home-Manager and Plasma-Manager.' },
    'osu-farm-downloader': { blurb: 'Search, filter and download ranked farm beatmaps for osu! stable on Linux and external drives, with a PySide6 GUI and strain preview.' },
    'clawd-kitchen': { blurb: 'A small pixel-art kitchen above your Claude Code prompt: Clawd in a chef hat breathes and blinks while steam rises from the pot (24 FPS in the terminal).' },
    'azurlane-daily-tools': { blurb: 'One-command daily automation for Azur Lane on Waydroid (Arch Linux + Wayland/niri), built on ALAS (AzurLaneAutoScript).' },
  },
  ja: {
    'p3r-reload-menu': { blurb: 'ペルソナ3 リロードの3Dキャンプメニューを WebGL2 で再現。ブラウザ上で60FPSで動作します。' },
    'mizu-l2d': { blurb: 'Wayland / Niri 向けの超低負荷 Live2D 壁紙デーモン。wlr-layer-shell 上でキャラクターが反応し、アイドル時は停止します。' },
    'dotfiles': { blurb: 'Arch Linux 向け niri ベースのスクロール型タイリング Wayland rice。Mizu シェル（Quickshell）と Noctalia を備え、KDE Plasma と共存します。' },
    'Atelier6K / Atelier6K HE': { blurb: '初代Rev 0から8 kHzホール効果ラピッドトリガー搭載HE版まで進化したオープンハードウェアosu!キーパッド（3Dデモ・BOM公開）。' },
    'p3r-linux-rice': { blurb: 'ペルソナ3 リロードにインスパイアされた Linux デスクトップ。Limine の起動メニュー、Qt6 の SDDM、niri 上の Rust + Vulkan 製キャンプオーバーレイで構成。ゲームアセットは含みません。' },
    'nixos-kde-config': { blurb: 'Home-Manager と Plasma-Manager で管理する、flakes ベースの NixOS + KDE Plasma 6 構成。' },
    'osu-farm-downloader': { blurb: 'Linux と外付けドライブ上の osu! stable 向け、ランク譜面（ファーム）の検索・絞り込み・ダウンロードツール。PySide6 GUI と strain プレビュー付き。' },
    'clawd-kitchen': { blurb: 'Claude Code のプロンプト上に現れる小さなピクセルアートのキッチン。コック帽のClawdが呼吸し瞬きし、鍋から湯気が上がります（ターミナルで24FPS）。' },
    'azurlane-daily-tools': { blurb: 'Waydroid（Arch Linux + Wayland/niri）上で動く、ALAS（AzurLaneAutoScript）ベースのアズールレーン日課自動化ツール。' },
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
