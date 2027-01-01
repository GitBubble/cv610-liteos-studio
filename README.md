<p align="center">
  <b>Hi3516CV610 Multi-OS Bring-up Studio · 实板交互复盘与四平台 HK Benchmark 看板</b>
</p>

<h1 align="center">cv610-liteos-studio</h1>

<p align="center">
  <b>面向 Hi3516CV610 四平台（LiteOS-M / RT-Thread R4 / Linux KMD / Linux UMD）的 Manim 黑板风实板交互看板</b>
  <br>
  覆盖 HK 全并发 DDR/调度四 OS 实测 Benchmark、OS04D10 27 MB 硬墙、CS5186 真 4K15 双 ISO 3DNR 与 37 份原始日志
</p>

<p align="center">
  <a href="https://gitbubble.github.io/cv610-liteos-studio/"><img src="https://img.shields.io/badge/Live_Studio-GitHub_Pages-5CD0B3?style=flat-square" alt="Live Studio"></a>
  <img src="https://img.shields.io/badge/4--OS_HK_DDR-27.67_vs_61.32_MB-brightgreen?style=flat-square" alt="4-OS HK DDR">
  <img src="https://img.shields.io/badge/Non--MMZ_Save-22.88--26.77_MB-58C4DD?style=flat-square" alt="Non-MMZ Save">
  <img src="https://img.shields.io/badge/RTT_R4_Tail-127.4_us_(33x_vs_Linux)-83C167?style=flat-square" alt="Tail Latency">
  <img src="https://img.shields.io/badge/CS5186_4K15-55.28_MB_0_Drops-F0AC5F?style=flat-square" alt="CS5186 4K15">
  <img src="https://img.shields.io/badge/License-Apache_2.0-lightgrey?style=flat-square" alt="License">
</p>

<br>

---

<p align="center">
  <a href="https://gitbubble.github.io/cv610-liteos-studio/#cs5186">
    <img src="docs/media/cs5186_4k_fm_5frame.jpg" width="940" alt="CS5186 4K15 ISO 100 剧烈运动 5 连续帧 Full PQ vs OFF 1:1 对比">
  </a>
</p>

<p align="center">
  <sub>CS5186 真 4K@15fps 亮光 ISO 100 剧烈挥舞 5 连续帧 1:1 实拍（上：Full PQ；下：3DNR OFF）——零黄色鬼影，移开后 1 帧（66 ms）回清。点击图片直达 <a href="https://gitbubble.github.io/cv610-liteos-studio/#cs5186">在线双 ISO 交互看板</a>。</sub>
</p>

<br>

---

## Release Notes

### v1.3.0
- 新增 HK 四平台实板 Benchmark 面板（`#multios`）与 `docs/data/hk_4os_benchmark.json`（LiteOS 27.67 vs Linux KMD 56.82 / UMD 61.32 MB）。
- 实时 Dashboard 升级四 OS 自动识别（Linux KMD/UMD 进程 RSS/PSS 与 `sdk_server` 拆行）并放通 `rtsp://` 视频桥。
- 原始日志浏览器扩容至 37 份实板日志，纳入 Linux KMD / UMD 全并发压测完整记录。

### v1.2.0
- 新增 CS5186 真 4K@15fps 双极端 ISO（暗光 `ISO 3,276,750` 与亮光剧烈运动 `ISO 100`）对比看板与 6 档内存堆叠图。
- 新增全屏 1:1 Lightbox 放大镜、URL Hash 直达及纯静态 GitHub Pages 导出模式。

## 四平台 HK 业务流同芯片实板 Benchmark（`measured`）

| 实测平台（Hi3516CV610 · CS5186 4K · HK 7/7 全并发） | 非 MMZ 实占 | MMZ 实测 | 整机总 DDR（原貌 / 同参归一化） | 满载切换 `p50 / max` | 1ms 定时 `p50 / max` |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **LiteOS-M Evolve** (单镜像 28/28) | **5.66 MB** | 22.01 MB | **27.67 / 27.67 MB** | **1.333 / 922.2 us** | **0.208 / 2.042 us** |
| **RT-Thread 5.2.2 R4** (28/28+DFS+W^X) | **5.96 MB** | 22.01 MB | **27.97 / 27.97 MB** | **1.458 / 127.4 us** | **0.292 / 23.667 us** |
| **Linux 5.10 商业黄区 KMD** (35 `.ko` + 单进程) | 28.54 MB | 28.29 MB | 56.82 / 50.55 MB | 10.916 / 4,222.7 us | 8,994.6 / 11,414.0 us |
| **Linux 5.10 蓝区原厂 UMD** (23 `.ko` + `sdk_server`) | 32.43 MB | 28.89 MB | 61.32 / 54.44 MB | 10.875 / 4,321.4 us | 9,001.1 / 11,711.2 us |

## 快速开始

直接在线打开 [GitHub Pages 交互看板](https://gitbubble.github.io/cv610-liteos-studio/)，或本地零依赖预览静态归档：

```bash
git clone https://github.com/GitBubble/cv610-liteos-studio.git
cd cv610-liteos-studio/docs && python3 -m http.server 8768
```

直达子页面：

- [全景与 27 MB 内存显微镜](https://gitbubble.github.io/cv610-liteos-studio/#overview)
- [四平台 HK Benchmark 与 32 MB 迁移台](https://gitbubble.github.io/cv610-liteos-studio/#multios)
- [CS5186 真 4K 与 3DNR 双 ISO 实测](https://gitbubble.github.io/cv610-liteos-studio/#cs5186)
- [SW1301 拨码电路仿真与双摄硬件对照](https://gitbubble.github.io/cv610-liteos-studio/#hardware)
- [原始实板日志浏览器（37 份串口与门禁日志）](https://gitbubble.github.io/cv610-liteos-studio/#logs)

## 站点架构

```text
Hi3516CV610 LiteOS-M 实板串口 + TCP:5002 码流
  │
  ├──→ studio/server.py (本机/隧道动态模式：实时 MJPEG 桥 + Basic Auth 保护)
  └──→ studio/export_static.py ──→ docs/ (GitHub Pages 永久静态托管)
                                      ├── index.html / styles.css / app.js
                                      ├── vendor/echarts.min.js (离线图表库)
                                      ├── media/*.jpg (15 张实板原图与 1:1 裁切)
                                      └── data/logs/*.json (16 份实板原始日志)
```

<br>

---

<p align="center">
  <a href="https://gitbubble.github.io/cv610-liteos-studio/">在线看板</a> ·
  <a href="https://gitbubble.github.io/cv610-liteos-studio/#multios">四平台 HK Benchmark</a> ·
  <a href="https://gitbubble.github.io/cv610-liteos-studio/#cs5186">双 ISO 实测</a> ·
  <a href="https://gitbubble.github.io/cv610-liteos-studio/#logs">原始日志</a>
</p>

<p align="center">
  <sub>Apache-2.0 License · 仅包含 Hi3516CV610 LiteOS-M Evolve 复盘展示页面与实测脱敏数据，不含任何芯片私有 SDK 或商业二进制</sub>
</p>
