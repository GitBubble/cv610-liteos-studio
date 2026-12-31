<p align="center">
  <b>Hi3516CV610 LiteOS-M Evolve · 实板交互复盘看板</b>
</p>

<h1 align="center">cv610-liteos-studio</h1>

<p align="center">
  <b>面向 Hi3516CV610 LiteOS-M Evolve 移植项目的 Manim 黑板风实板交互复盘看板</b>
  <br>
  覆盖 OS04D10 27 MB 硬墙 1080p30 推流与 CS5186 真 4K@15fps 双极端 ISO 3DNR 实测全链路证据
</p>

<p align="center">
  <a href="https://gitbubble.github.io/cv610-liteos-studio/"><img src="https://img.shields.io/badge/Live_Studio-GitHub_Pages-5CD0B3?style=flat-square" alt="Live Studio"></a>
  <img src="https://img.shields.io/badge/OS04D10_RAM-18.76%2F27.00_MB-58C4DD?style=flat-square" alt="OS04D10 RAM">
  <img src="https://img.shields.io/badge/CS5186_4K15-55.28_MB-29ABCA?style=flat-square" alt="CS5186 4K15 RAM">
  <img src="https://img.shields.io/badge/Dark_ISO_3.27M-43.9x_Noise_Down-83C167?style=flat-square" alt="Dark Noise Reduction">
  <img src="https://img.shields.io/badge/Bright_ISO_100-0_Ghosting_66ms-F0AC5F?style=flat-square" alt="Bright Motion">
  <img src="https://img.shields.io/badge/Burn_In-675k_Frames_0_Drops-9A72AC?style=flat-square" alt="Burn In">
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

### v1.2.0
- 新增 CS5186 真 4K@15fps 双极端 ISO（暗光 `ISO 3,276,750` 与亮光剧烈运动 `ISO 100`）交互式对比看板与场景切换器。
- 新增 6 档全配置分模块实测内存堆叠图（精确对齐板端 `mem_audit` 字节明细，标出 27 MB 与 64 MB 边界）。
- 新增全屏 1:1 Lightbox 放大镜、URL Hash 直达（`#cs5186` / `#hardware` / `#logs`）及 16 份原始实板串口日志检索。
- 新增纯静态导出模式，兼容 GitHub Pages 永久静态托管与本机 8768 实时 MJPEG 推流双运行态。

### v1.1.0
- 完成 OS04D10 27 MB 硬墙内存显微镜、SW1301 拨码电路交互仿真器、6 大实板踩坑复盘与 94.72 Mbps 网测可视化。

## 实板核心量化对照

| 实测工况（Hi3516CV610 LiteOS-M） | 整机 Live RAM | 帧率 / 码率 | 降噪与锐度表现（相对 3DNR OFF） | 稳定性 / 门禁 |
| --- | --- | --- | --- | --- |
| OS04D10 1080p30 H.265（27 MB 硬墙） | 18.76 / 27.00 MB | 30.0 fps · 1973.9 kbps | 余量 8.24 MB · 0 告警 | Linux SVC 0 · 0 错帧 |
| CS5186 1080p15 暗光 ISO 3,276,750（B2 Full PQ） | 36.56 MB | 15.0 fps · 1319.0 kbps (-35.3%) | TempMAD Y 31.5x 下降 · 彩条 UVstd -47.4% | 2x3 矩阵实板验准 |
| CS5186 真 4K15 暗光 ISO 3,276,750（4K-C Full PQ） | 55.28 / 64.00 MB | 15.0 fps · 3951.0 kbps | TempMAD Y 43.9x 下降 · 亮窗 53.9x 下降 | SEG_COMPACT 省 7.88 MB |
| CS5186 真 4K15 亮光运动 ISO 100（Full PQ） | 55.28 / 64.00 MB | 15.0 fps · 3984.9 kbps (-7.5%) | 墙/顶噪点 -62.2%/-63.0% · 锐度 +17.1%/+25.3% | 0 鬼影 · 66 ms 回清 |
| CS5186 真 4K15 连续烤机（过夜实测） | 55.28 / 64.00 MB | 15.0 fps · 4021 kbps | 累计 675,673 帧（12.5h+ · 18.07 GB） | VI 负载 67% · 0 丢帧 |

## 快速开始

直接在线打开 [GitHub Pages 交互看板](https://gitbubble.github.io/cv610-liteos-studio/)，或本地零依赖预览静态归档：

```bash
git clone https://github.com/GitBubble/cv610-liteos-studio.git
cd cv610-liteos-studio/docs && python3 -m http.server 8768
```

直达子页面：

- [全景与 27 MB 内存显微镜](https://gitbubble.github.io/cv610-liteos-studio/#overview)
- [CS5186 真 4K 与 3DNR 双 ISO 实测](https://gitbubble.github.io/cv610-liteos-studio/#cs5186)
- [SW1301 拨码电路仿真与双摄硬件对照](https://gitbubble.github.io/cv610-liteos-studio/#hardware)
- [原始实板日志浏览器（16 份串口与门禁日志）](https://gitbubble.github.io/cv610-liteos-studio/#logs)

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
  <a href="https://gitbubble.github.io/cv610-liteos-studio/#cs5186">双 ISO 实测</a> ·
  <a href="https://gitbubble.github.io/cv610-liteos-studio/#logs">原始日志</a>
</p>

<p align="center">
  <sub>Apache-2.0 License · 仅包含 Hi3516CV610 LiteOS-M Evolve 复盘展示页面与实测脱敏数据，不含任何芯片私有 SDK 或商业二进制</sub>
</p>
