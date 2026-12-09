---
title: "Biến mic laptop thành mic ảo vượt Discord: 3 cái bẫy khi dựng PipeWire DSP giữa phòng ký túc"
date: 2026-12-09
categories: ['linux', 'audio', 'engineering-case-study']
tags: ['pipewire', 'wireplumber', 'deepfilternet', 'dsp', 'arch-linux', 'dotfiles']
description: "Phòng bật quạt, nói thì thầm vẫn rõ chữ mà không làm lag osu! — đọc thẳng file .ttl, mã Rust và Lua của PipeWire/WirePlumber để tránh 3 cái bẫy khi dựng mic ảo."
lang: vi
draft: false
source_revision: 8d3a50b2b822cd73b356aa60e0b5bf8517b3688d
verified_on: 2026-12-09
editorial_status: published
---

:::tldr
Mình dựng một mic ảo `Clean Voice Mic` bằng `filter-chain` của PipeWire: HPF → DeepFilterNet3 → Downward Expander → EQ → Compressor → Limiter. Lúc phòng yên lặng, nền ồn đo được tụt từ `-25.3 dBFS` xuống `-53.4 dBFS`. Ba cái bẫy trên đường đi: plugin LSP dùng linear gain chứ không dùng dB, DeepFilterNet3 cần một vùng đệm tối thiểu thì mới chạy ổn cạnh cấu hình low-latency cho `osu!`, và Smart Filter của WirePlumber nuốt luôn lệnh đo A/B.
:::

Mình nói thì thầm vào mic laptop, ngay cạnh luồng gió quạt trong phòng ký túc. File ghi âm gốc có nền ồn `-25.3 dBFS`. Đi qua chuỗi lọc thuần PipeWire, không cần GPU rời, nền im lặng còn `-53.4 dBFS`. Giọng nói nhỏ vẫn mở mượt, không bị nuốt mất âm đầu câu.

Mình không tìm ra tham số "thần thánh" nào cả. Phần đáng kể là ba cái bẫy rất dễ dính nếu chỉ copy snippet cấu hình trên mạng. Một bẫy khiến bộ lọc **tự kéo tiếng quạt to thêm** lúc bạn im lặng. Một bẫy khác khiến AI lọc ồn **underrun rồi panic hàng nghìn lần**, chỉ vì máy đang chỉnh độ trễ thấp để chơi `osu!`.

:::callout{type="info"}
Môi trường: Arch/CachyOS trên Acer Nitro 5 AN515-58 (i5-12500H, DMIC `Realtek ALC287`, `api.alsa.period-size = 1024`), `PipeWire 1.6.11`, `WirePlumber 0.5.19`, `deepfilternet-ladspa 0.5.6-1.1`, `lsp-plugins-lv2 1.2.37-1.1`. Toàn bộ cấu hình nằm trong repo `dotfiles` ở commit [`8d3a50b`](https://github.com/AtelierMizumi/dotfiles/tree/8d3a50b2b822cd73b356aa60e0b5bf8517b3688d).
:::

## Vì sao Voice Detection của Discord không hợp với người nói nhỏ

Trong phòng ồn, muốn chặn tiếng quạt thì phải kéo ngưỡng Noise Gate / Voice Activity Detection lên cao. Nhưng khi nói nhỏ tự nhiên, các phụ âm đầu câu (`t`, `th`, `s`, `h`) không đủ năng lượng vượt ngưỡng và bị cắt cụt. Chạy thêm bộ lọc của Zoom hay Meet chồng lên bộ lọc hệ thống thì giọng còn bị méo kiểu "nghẹt dưới nước".

Vậy nên thay vì một cái cổng đóng/mở cứng ở đầu vào, chuỗi xử lý tách ra từng việc theo đúng thứ tự:

```text
Mic vật lý (DMIC / 3.5mm / USB)
   │
   ▼  [1] HPF 85 Hz ──► cắt ù gió quạt & rung mặt bàn trước khi vào AI
   ▼  [2] DeepFilterNet3 (48 kHz) ──► tách nền ồn liên tục, giữ giọng nói nhỏ
   ▼  [3] Downward Expander (-46 dB, lookahead 3 ms) ──► hạ êm nền thay cho Hard Gate
   ▼  [4] EQ (-1.5 dB @ 280 Hz, +2 dB @ 3.2 kHz) ──► bớt đục, rõ phụ âm
   ▼  [5] Compressor (2.8:1, +5 dB makeup) ──► kéo đều giọng thì thầm & giọng thường
   ▼  [6] Limiter (-1 dB, boost=0) ──► chặn đỉnh tiếng cửa sập, tiếng cười to
   │
   ▼
Virtual Source "Clean Voice Mic" ──► Discord / Zoom / Meet (tắt lọc chồng trong app)
```

File example đi kèm gói `deepfilternet-ladspa` ghi rằng giảm ồn vừa phải thì đặt 18–24 dB, còn `100 dB` nghĩa là không giới hạn mức giảm. Mình đặt `Attenuation Limit (dB) = 100.0` để DeepFilterNet3 xóa tối đa tạp âm tĩnh. Expander phía sau chỉ hạ nhẹ phần đuôi yên tĩnh (ratio `2.5:1`, knee `-9 dB`, lookahead `3 ms`, hold `180 ms`, release `220 ms`).

:::callout{type="tip"}
Vì AI đã hạ tiếng ồn trước khi tới Expander, ngưỡng mở có thể đặt rất thấp (`-46 dB`). Nhờ vậy giọng thì thầm đi qua nguyên vẹn, thứ mà một Noise Gate đơn lẻ không làm được.
:::

## Bẫy 1: Plugin LSP dùng linear gain, không dùng dB

Khi dựng `libpipewire-module-filter-chain` headless (không chạy EasyEffects), nhiều hướng dẫn viết thẳng dB âm cho ngưỡng của `lsp-plugins-lv2`, kiểu `"al" = -46.0` hay `"th" = -1.0`. Mình mở file mô tả plugin ngay trên máy, `/usr/lib/lv2/lsp-plugins.lv2/expander_mono.ttl` và `limiter_mono.ttl`, thì thấy ngược lại:

- Các port ngưỡng và gain (`al`, `kn`, `mk`, `th`) khai báo `units:symbol "G"`, tức **linear gain** `G = 10^(dB/20)`. Với `al`, miền hợp lệ là `0.001..1.0`. Truyền `-46` vào thì host kẹp về cận dưới, chứ không ra ngưỡng `-46 dB` (`0.005012`).
- `expander_mono` có `lv2:default 1` ở port `em` (*Expander mode*), tức mặc định là **Upward**. Muốn hạ nền ồn phải ép `em = 0` (**Downward**).
- `limiter_mono` có `lv2:default 1` ở port `boost`. Mặc định nó tự đẩy tín hiệu nhỏ lên sát ngưỡng, tức là **khuếch đại ngược tiếng ồn nền**. Phải ép `boost = 0`.

```hcl
# Trích pipewire/.config/pipewire/filter-chain.conf.d/20-clean-voice-mic.conf
{
    # LSP LV2 gain/threshold ports use linear gain G = 10^(dB/20), not dB.
    # em=0 forces Downward expansion (TTL default is 1=Upward).
    type   = lv2
    name   = expander
    plugin = "http://lsp-plug.in/plugins/lv2/expander_mono"
    control = {
        "enabled" = 1    "em" = 0      "scm" = 1
        "sla"     = 3.0  "scr" = 10.0  "al"  = 0.005012
        "at"      = 4.0  "hold" = 180.0 "rt" = 220.0
        "er"      = 2.5  "kn"  = 0.354813 "mk" = 1.0
    }
}
```

:::callout{type="warning"}
Hai lỗi này không báo gì cả: không warning, không crash. Bộ lọc vẫn chạy, chỉ là chạy ngược ý bạn. Cách duy nhất để biết là đọc file `.ttl` của chính bản plugin trên máy mình.
:::

## Bẫy 2: DeepFilterNet3 cạnh `quantum = 128` của `osu!`

Máy mình khóa cấu hình low-latency cho `osu!` trong `10-osu-lowlatency.conf` với `default.clock.quantum = 128` (`2.67 ms` ở `48 kHz`). Lần thu thử đầu tiên, log PipeWire cảnh báo liên tục:

```text
pipewire[1248341]: WARN | deep_filter_ladspa | Underrun detected (RTF: 3.79). Processing too slow!
pipewire[1248341]: WARN | deep_filter_ladspa | Underrun detected (RTF: 1.52). Processing too slow!
```

DeepFilterNet3 xử lý theo khung `480` mẫu (`10 ms`). Nhét nó vào chu kỳ `128` mẫu (`2.67 ms`) thì mỗi lần đủ một khung, một lượt suy luận lại nổ ngay trong deadline quá ngắn.

Mình không phá `quantum = 128` của cả máy. Trong PipeWire, mic (`alsa_input`) và loa (`alsa_output`) là **hai graph driver độc lập**, nên chỉ cần tách nhịp riêng cho mic:

- `node.latency = "1024/48000"` trong `capture.props` và `playback.props` của `Clean Voice Mic`, khớp với period `1024` của DMIC.
- Một rule WirePlumber, [`53-mic-quantum.conf`](https://github.com/AtelierMizumi/dotfiles/blob/8d3a50b2b822cd73b356aa60e0b5bf8517b3688d/pipewire/.config/wireplumber/wireplumber.conf.d/53-mic-quantum.conf), khóa mic phần cứng ở `1024` (`node.lock-quantum = true`). Nếu không, stream thu của Discord (`480/48000`) kéo nó tụt xuống `256`.
- Filter chạy trong một process `pipewire -c filter-chain.conf` riêng qua [systemd user service](https://github.com/AtelierMizumi/dotfiles/blob/8d3a50b2b822cd73b356aa60e0b5bf8517b3688d/systemd/.config/systemd/user/pipewire-clean-voice-mic.service), với `MemorySwapMax=0` để luồng realtime không phải đợi page-in.

```text
S   ID  QUANT   RATE    WAIT    BUSY   W/Q   B/Q  ERR FORMAT           NAME
R   60    128  48000 104.5us  29.7us  0.04  0.01  662    S32LE 2 48000 alsa_output...hdmi-stereo
R   66   1024  48000  13.9ms   6.2us  0.65  0.00    4    S32LE 2 48000 alsa_input...HiFi__Mic1__source
R   41   1024  48000  15.7us  21.5us  0.00  0.00    0     F32P 1 48000  + capture.clean_voice_mic
R   42   1024  48000   5.1us  10.3ms  0.00  0.48    0     F32P 1 48000  + clean_voice_mic
```

Đó là `pw-top` lúc đang thu âm thật, ngày 25/11: loa vẫn `QUANT = 128`, chuỗi lọc chạy `QUANT = 1024`, `ERR = 0`. Mình tưởng xong rồi.

:::callout{type="warning"}
Một lần `pw-top` sạch chỉ chứng minh được vài giây lúc đo. Plugin AI có trạng thái bên trong thay đổi theo thời gian, nên phải xem lại journal sau vài ngày dùng thật.
:::

### Bốn ngày sau: 1118 lần panic trong một lần boot

Ngày 29/11, journal của process filter có **1118 dòng panic**, dòng nào cũng đứng sau `Underrun detected (RTF: 1–7)`. Đọc `run()` trong `ladspa/src/lib.rs` của `deepfilternet-ladspa 0.5.6` thì thấy cơ chế:

- `run()` đẩy quantum vào hàng đợi, rồi chờ ngay trên luồng realtime của PipeWire cho tới khi worker trả đủ mẫu.
- Plugin bắt đầu với vùng đệm (slack) chỉ 1 khung. Mỗi lần underrun, slack tăng thêm 1 khung (+10 ms độ trễ mic).
- Slack chỉ co lại khi đã qua hơn 1000 lần gọi (~21 s) mà lần gọi hiện tại nhẹ (RTF < 0.5). Khi slack chạm 1 giây, mỗi lần underrun tiếp theo là một `panic!`.

Với slack 1 khung, mỗi chu kỳ `1024` mẫu phải đợi suy luận 2–3 khung vừa tới trong chính chu kỳ đó. Worker dùng khoảng 60% một core, tức khoảng 6 ms CPU cho mỗi khung 10 ms. Con số này mình suy ra từ CPU time chứ không đo trực tiếp. Chỉ cần máy chậm đi một chút là quá hạn. Mình thấy hai nguồn chậm: tranh chấp giữa hai luồng hyperthreading trên P-core và thermal throttling của CPU.

Cách sửa là một dòng:

```hcl
"Min Processing Buffer (frames)" = 4
```

Đây là mức sàn: khi slack đã tăng tới 4 khung thì không co xuống dưới nữa. 4 là số nhỏ nhất thỏa `4 × 480 − 479 ≥ 1024`, nên `run()` luôn thấy sẵn một quantum đầy trong hàng đợi. Cái giá là mic trễ thêm tối đa 40 ms, không đáng kể với cuộc gọi.

:::callout{type="info"}
Sau khi restart: 2 underrun trong 2 giây đầu, rồi 0 underrun trong khoảng 2,5 phút thu Discord thật; `BUSY` của node lọc trong `pw-top` còn 55–212 µs. Test `config_deepfilter_buffer_covers_quantum` trong [`test_mic_filter.sh`](https://github.com/AtelierMizumi/dotfiles/blob/8d3a50b2b822cd73b356aa60e0b5bf8517b3688d/tests/test_mic_filter.sh) tính mức sàn từ `node.latency`, nên đổi quantum mà quên đổi buffer là test đỏ ngay.
:::

## Bẫy 3: Smart Filter của WirePlumber "bắt" luôn lệnh đo A/B

Để không phải nối dây lại mỗi lần cắm/rút tai nghe, `playback.props` dùng Smart Filter của WirePlumber 0.5 (`filter.smart = true`, `filter.smart.targetable = true`) và cố ý **không** đặt `filter.smart.target`. Đọc `/usr/share/wireplumber/scripts/lib/filter-utils.lua` thì thấy khi `target == nil`, filter thành `targetless`: mọi app chọn `Default` tự đi qua `Clean Voice Mic`, và filter tự bám theo mic vật lý đang làm mặc định.

Cái bẫy lộ ra khi mình đo A/B bằng `pw-record --target <mic_phần_cứng>` chạy song song với `pw-record --target clean_voice_mic`. Hai kết quả giống hệt nhau (`-63.2 dBFS` và `-63.5 dBFS`). `pw-link -l` cho thấy WirePlumber đã điều hướng **cả hai** luồng qua `clean_voice_mic`.

Cách đo đúng là bật/tắt filter qua metadata (`pw-metadata -n filters <id> filter.smart.disabled true|false`) theo từng pha, rồi trả lại trạng thái cũ. [`mic-filter.sh`](https://github.com/AtelierMizumi/dotfiles/blob/8d3a50b2b822cd73b356aa60e0b5bf8517b3688d/scripts/mic-filter.sh) làm đúng việc đó trong lệnh `test`:

```text
Recording A/B sample (2s raw, then 2s filtered; hw='alsa_input...HiFi__Mic1__source')...
  [1/2] Recording RAW (2s)...
  [2/2] Recording CLEAN (2s)...
Results:
  raw  : samples=92544 rms=-25.3 dBFS peak=-12.4 dBFS (/tmp/clean-voice-mic-test/raw.wav)
  clean: samples=94208 rms=-53.4 dBFS peak=-16.4 dBFS (/tmp/clean-voice-mic-test/clean.wav)
```

| Pha (đo ngày 25/11, phòng yên lặng, quạt bật) | RMS | Peak |
|---|---|---|
| Mic gốc | -25.3 dBFS | -12.4 dBFS |
| Clean Voice Mic | -53.4 dBFS | -16.4 dBFS |
| Chênh lệch | **28.1 dB** | 4.0 dB |

:::callout{type="tip"}
Mức giảm ồn thật chỉ lộ ra sau khi đổi sang đo tuần tự qua `filter.smart.disabled`. Đo song song với Smart Filter đang bật thì bạn chỉ đang so filter với chính nó.
:::

## Mang kiến trúc này sang máy khác

Dù bạn dùng PipeWire hay Windows/macOS, mấy nguyên tắc sau vẫn đúng:

1. **Đừng dồn hết cho Noise Gate.** Để AI xóa nhiễu tĩnh trước, rồi dùng Downward Expander có lookahead và release mượt thay cho VAD cứng.
2. **Đừng tin mặc định của plugin.** Kiểm tra đơn vị (linear gain hay dB) và công tắc ẩn (`Upward/Downward`, `boost` của Limiter).
3. **Tách nhịp mic nếu máy đang ép buffer thấp cho game,** và cho plugin AI một vùng đệm đủ lớn. Thêm 20–40 ms ở mic không ảnh hưởng cuộc gọi, nhưng cứu cả pipeline khỏi underrun.
4. **Tắt lọc chồng trong app.** Discord: chọn `Default`, tắt *Krisp / Noise Suppression*, tắt *AGC*, kéo *Input Sensitivity* thủ công hết sang trái. Zoom/Meet/Teams: tắt *Noise cancellation* và *Auto-adjust mic volume*.

:::callout{type="info"}
Bài này mô tả cấu hình ở commit `8d3a50b`. Từ commit [`ef42dda`](https://github.com/AtelierMizumi/dotfiles/commit/ef42ddaf7db8845da272187e2ac59ac77e8762cc), mình đã thay DeepFilterNet3 bằng một Personal VAD gate tự viết. Phần đó để dành cho một bài khác.
:::

## Kiểm chứng

- Chạy lại [`test_mic_filter.sh`](https://github.com/AtelierMizumi/dotfiles/blob/8d3a50b2b822cd73b356aa60e0b5bf8517b3688d/tests/test_mic_filter.sh) trên commit `8d3a50b` ngày 09/12: `passed=8 failed=0`. Các test kiểm tra `flags = [ nofail ]`, `node.passive = true`, `node.latency`, Smart Filter, `em = 0`, `boost = 0`, mọi ngưỡng LV2 nằm trong `(0, 1]`, mức sàn buffer của DeepFilterNet, service không dùng swap, và các lệnh `status`/`on`/`off`/`toggle`.
- Số đo A/B và `pw-top` ở trên là đo live trên máy ngày 25/11. Số liệu sau sự cố panic lấy từ ghi chép trong [`docs/research/pipewire-virtual-mic.md`](https://github.com/AtelierMizumi/dotfiles/blob/8d3a50b2b822cd73b356aa60e0b5bf8517b3688d/docs/research/pipewire-virtual-mic.md) ngày 29/11.
