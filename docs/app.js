/* CV610 LiteOS-M Evolve Bring-up Studio — Interactive Telemetry & Circuit Sim */
(function () {
  "use strict";

  const C = {
    blue: "#58C4DD",
    blueE: "#236B8E",
    teal: "#5CD0B3",
    green: "#83C167",
    gold: "#F0AC5F",
    yellow: "#F4D345",
    red: "#FC6255",
    purple: "#9A72AC",
    chalk: "#ECE6E2",
    muted: "#8B9BB4",
  };

  /* ==================== 1. TAB NAVIGATION ==================== */
  const IS_STATIC = Boolean(window.STUDIO_STATIC);
  const charts = {};
  function switchTab(target, pushHash = true) {
    const exists = document.getElementById(`tab-${target}`);
    if (!exists) return;
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === target));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
    if (pushHash && window.location.hash !== `#${target}`) {
      try { history.replaceState(null, "", `#${target}`); } catch (_) {}
    }
    setTimeout(() => Object.values(charts).forEach((ch) => ch && ch.resize()), 35);
  }
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  const jumpBtn = document.getElementById("btn-jump-cs5186");
  if (jumpBtn) {
    jumpBtn.addEventListener("click", () => {
      switchTab("cs5186");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  window.addEventListener("hashchange", () => {
    const h = window.location.hash.replace(/^#/, "");
    if (h) switchTab(h, false);
  });

  /* ==================== 2. INTERACTIVE 27MB MMU MEMORY MAP ==================== */
  const MMU_REGIONS = [
    {
      id: "partA",
      name: "Partition A · OS + 静态段 + TLSF 堆",
      pa: "0x40000000 .. 0x40600000",
      va: "0x40000000 (1:1 等值映射)",
      capMB: 6.0,
      usedMB: 3.88,
      x: 20,
      w: 225,
      color: C.blue,
      attr: "Normal Cached WBWA (Tex=1 C=1 B=1)",
      detail: "静态段 2.84 MB (.text 1483KB + .rodata 655KB + .data 39KB + .bss 658KB + 异常栈 54KB) + 动态堆峰值 1.04 MB；空闲可用堆 2.15 MB。",
    },
    {
      id: "partB",
      name: "Partition B · FEMACv2 DMA 环",
      pa: "0x40600000 .. 0x40700000",
      va: "0x40600000 (1:1 等值映射)",
      capMB: 1.0,
      usedMB: 0.07,
      x: 253,
      w: 95,
      color: C.gold,
      attr: "Non-Cached DMA XN (Tex=1 C=0 B=0)",
      detail: "FEMACv2 收发描述符与缓冲环仅占 72 KB (73,728 B)，零 Cache 同步开销，剩余 952 KB 可供后续 SPI/Audio DMA 复用。",
    },
    {
      id: "partC",
      name: "Partition C · 隔离 MMZ 媒体池 (NC 视图)",
      pa: "0x40700000 .. 0x41B00000",
      va: "0x40700000 (NC) / 0x50700000 (Cached 别名)",
      capMB: 20.0,
      usedMB: 14.82,
      x: 356,
      w: 584,
      color: C.teal,
      attr: "NC 主视图 + VA 0x50700000 Cached 别名 (0 额外 DDR)",
      detail: "实测 24 块合计 15,540,224 B (14.82 MB)：VB 3×1080p (9116 KB) + H.265E rcn/stm/info (4099 KB) + VI BNR (1618 KB) + ISP (487 KB)；空闲 5.18 MB。",
    },
    {
      id: "wall",
      name: "MMU 硬件未映射红线 (27 MB Hard Wall)",
      pa: "0x41B00000 .. 0x47FFFFFF (101 MB 闲置)",
      va: "UNMAPPED (L1 PTE = 0x00000000)",
      capMB: 101.0,
      usedMB: 0,
      x: 948,
      w: 192,
      color: C.red,
      attr: "Section Translation Fault → Data Abort",
      detail: "物理 DDR >= 27.00 MB 在 L1 页表中显式置 0 未映射。任何越界访问都会被 ARMv7 MMU 硬件当场拦截，彻底杜绝静默超预算。",
    },
  ];

  function renderMmuMap(selectedId) {
    const svg = document.getElementById("mmu-map-svg");
    const sel = MMU_REGIONS.find((r) => r.id === selectedId) || MMU_REGIONS[2];
    let html = `
      <defs>
        <pattern id="hatchRed" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="${C.red}" stroke-width="2" stroke-opacity="0.35"/>
        </pattern>
      </defs>
      <text x="20" y="20" fill="${C.muted}" font-family="monospace" font-size="11.5">Physical DDR3L (128 MB) · Active LiteOS-M Envelope: 0x40000000 .. 0x41B00000 (27.00 MB)</text>
    `;

    MMU_REGIONS.forEach((r) => {
      const active = r.id === sel.id;
      const fillRatio = r.id === "wall" ? 1 : Math.min(1, r.usedMB / r.capMB);
      const fillW = Math.max(8, r.w * fillRatio);
      html += `<g class="mmu-seg" data-id="${r.id}" style="cursor:pointer;">`;
      html += `<rect x="${r.x}" y="34" width="${r.w}" height="74" rx="5" fill="${r.id === "wall" ? "url(#hatchRed)" : "rgba(15,22,34,0.9)"}" stroke="${r.color}" stroke-width="${active ? 2.6 : 1.2}"/>`;
      if (r.id !== "wall") {
        html += `<rect x="${r.x + 2}" y="36" width="${fillW - 4}" height="70" rx="3" fill="${r.color}" fill-opacity="${active ? 0.34 : 0.22}"/>`;
      }
      html += `<text x="${r.x + 10}" y="58" fill="#fff" font-family="monospace" font-size="12" font-weight="700">${r.id === "wall" ? "HARD WALL" : r.id.toUpperCase()}</text>`;
      html += `<text x="${r.x + 10}" y="77" fill="${r.color}" font-family="monospace" font-size="12">${r.id === "wall" ? "UNMAPPED" : `${r.usedMB.toFixed(2)} / ${r.capMB.toFixed(0)} MB`}</text>`;
      html += `<text x="${r.x + 10}" y="97" fill="${C.muted}" font-family="monospace" font-size="10.5">${r.pa.split(" ")[0]}</text>`;
      html += `</g>`;
    });

    // Cached Alias callout below Partition C
    html += `
      <path d="M 648 110 L 648 142" stroke="${C.purple}" stroke-width="2" stroke-dasharray="4 3"/>
      <polygon points="643,138 653,138 648,148" fill="${C.purple}"/>
      <rect x="356" y="150" width="584" height="52" rx="6" fill="rgba(154,114,172,0.12)" stroke="${C.purple}" stroke-width="1.4" stroke-dasharray="5 3"/>
      <text x="372" y="172" fill="#d9c0ea" font-family="monospace" font-size="12" font-weight="700">MMU Cached Alias View: VA 0x50700000 .. 0x51B00000  →  PA 0x40700000 .. 0x41B00000</text>
      <text x="372" y="191" fill="${C.muted}" font-family="monospace" font-size="11">零额外 DDR 开销：同一块物理 MMZ 同时支持 NC 直通与 WBWA Cached 高速访问 (ISP 统计/参数 + mmap)</text>
      <line x1="944" y1="26" x2="944" y2="210" stroke="${C.red}" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="954" y="168" fill="${C.red}" font-family="monospace" font-size="11.5" font-weight="700">27.00 MB 红线</text>
      <text x="954" y="186" fill="${C.muted}" font-family="monospace" font-size="10.5">实板总峰值 18.76 MB</text>
      <text x="954" y="201" fill="${C.teal}" font-family="monospace" font-size="10.5">实余 8.24 MB (PASS)</text>
    `;
    svg.innerHTML = html;
    svg.querySelectorAll(".mmu-seg").forEach((g) => {
      g.addEventListener("click", () => renderMmuMap(g.dataset.id));
    });

    document.getElementById("mmu-inspector").innerHTML = `
      <div>
        <b style="color:${sel.color};font-family:var(--font-mono);">${sel.name}</b>
        <span style="margin-left:10px;color:${C.muted};font-family:var(--font-mono);">${sel.pa}</span>
        <div style="margin-top:4px;">${sel.detail}</div>
      </div>
      <div style="font-family:var(--font-mono);font-size:11.5px;color:${C.yellow};">MMU: ${sel.attr}</div>
    `;
  }

  /* ==================== 3. ECHARTS INITIALIZATION ==================== */
  function initCharts() {
    // 3.1 Memory Evolution M1 -> M3 H265
    charts.memEvo = echarts.init(document.getElementById("chart-mem-evolution"));
    charts.memEvo.setOption({
      backgroundColor: "transparent",
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { data: ["Partition A (OS+堆)", "Partition B (DMA)", "Partition C (MMZ)"], textStyle: { color: C.muted }, top: 0 },
      grid: { left: 48, right: 24, top: 40, bottom: 32 },
      xAxis: {
        type: "category",
        data: ["M1\n内核+Shell", "M2-A\nSMP+I2C", "M2-B\nlwIP网测", "M3\nH.264推流", "M3\nH.265热切"],
        axisLabel: { color: C.chalk, fontSize: 11 },
        axisLine: { lineStyle: { color: "rgba(88,196,221,0.3)" } },
      },
      yAxis: {
        type: "value",
        max: 30,
        name: "MB",
        nameTextStyle: { color: C.muted },
        axisLabel: { color: C.muted },
        splitLine: { lineStyle: { color: "rgba(88,196,221,0.1)" } },
      },
      series: [
        { name: "Partition A (OS+堆)", type: "bar", stack: "ram", barWidth: 38, itemStyle: { color: C.blue }, data: [0.15, 0.22, 0.31, 3.80, 3.88] },
        { name: "Partition B (DMA)", type: "bar", stack: "ram", itemStyle: { color: C.gold }, data: [0, 0, 0.07, 0.07, 0.07] },
        {
          name: "Partition C (MMZ)",
          type: "bar",
          stack: "ram",
          itemStyle: { color: C.teal },
          data: [0, 0, 0, 14.67, 14.82],
          markLine: {
            symbol: "none",
            lineStyle: { color: C.red, type: "dashed", width: 2 },
            label: { formatter: "27.00 MB 硬红线 (实测峰值 18.76 MB)", color: C.red, position: "insideEndTop" },
            data: [{ yAxis: 27 }],
          },
        },
      ],
    });

    // 3.2 Real 24 MMZ blocks Treemap from m3_h265_verify_v4.log
    charts.mmzTree = echarts.init(document.getElementById("chart-mmz-treemap"));
    charts.mmzTree.setOption({
      backgroundColor: "transparent",
      tooltip: {
        formatter: (info) => {
          const d = info.data;
          if (!d || !d.phys) return `${info.name}: ${info.value} KB`;
          return `<b>${d.name}</b><br/>Size: ${d.value} KB (${(d.value / 1024).toFixed(2)} MB)<br/>Phys: ${d.phys}<br/>Attr: ${d.attr}`;
        },
      },
      series: [
        {
          type: "treemap",
          roam: false,
          nodeClick: false,
          breadcrumb: { show: false },
          label: { show: true, formatter: "{b}\n{c} KB", fontSize: 11, fontFamily: "monospace" },
          itemStyle: { borderColor: "#080c14", borderWidth: 2, gapWidth: 2 },
          data: [
            { name: "vb_pool (3×1080p NV21)", value: 9116, phys: "0x40726000", attr: "NC", itemStyle: { color: "#1c5b78" } },
            { name: "h265e0_rcn0 (参考重构帧)", value: 2760, phys: "0x41320000", attr: "NC", itemStyle: { color: "#2d7f6f" } },
            { name: "vi(0)_bnr_ref0 (3DNR)", value: 1352, phys: "0x410B9000", attr: "NC", itemStyle: { color: "#7f5b28" } },
            { name: "h265e0_stm0 (码流环)", value: 1024, phys: "0x4120C000", attr: "NC", itemStyle: { color: "#226659" } },
            { name: "vi(0)_bnr_rnt", value: 228, phys: "0x41080000", attr: "NC", itemStyle: { color: "#684a22" } },
            { name: "isp[0].vreg/stat/drc/be (11块)", value: 476, phys: "0x4101B000..", attr: "CACHED+NC", itemStyle: { color: "#5e4570" } },
            { name: "venc_shm+hal+info (6块)", value: 220, phys: "0x40700000..", attr: "CACHED+NC", itemStyle: { color: "#3d5870" } },
            { name: "MMZ 空闲余量 (Free)", value: 5304, phys: "Partition C Free", attr: "Available", itemStyle: { color: "#141d2b" } },
          ],
        },
      ],
    });

    // 3.3 Hardware Media IRQ 1:1 Delivery
    charts.irq = echarts.init(document.getElementById("chart-irq"));
    charts.irq.setOption({
      backgroundColor: "transparent",
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { data: ["Hard GIC ISR", "Core 1 BH (mpp_irq_bh)"], textStyle: { color: C.muted }, top: 0 },
      grid: { left: 60, right: 20, top: 40, bottom: 32 },
      xAxis: {
        type: "category",
        data: ["VICAP_0_0\n(IRQ 97)", "VPSS\n(IRQ 103)", "VIPROC_0\n(IRQ 99)", "VEDU_0\n(IRQ 101)"],
        axisLabel: { color: C.chalk, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        name: "中断次数",
        nameTextStyle: { color: C.muted },
        axisLabel: { color: C.muted },
        splitLine: { lineStyle: { color: "rgba(88,196,221,0.1)" } },
      },
      series: [
        { name: "Hard GIC ISR", type: "bar", data: [2735, 1819, 918, 908], itemStyle: { color: C.blue }, barGap: "12%" },
        { name: "Core 1 BH (mpp_irq_bh)", type: "bar", data: [2735, 1819, 918, 908], itemStyle: { color: C.teal } },
      ],
    });

    // 3.4 FEMACv2 + lwIP Throughput & Ping RTT
    charts.net = echarts.init(document.getElementById("chart-net"));
    charts.net.setOption({
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      legend: { data: ["吞吐 (Mbps)", "Ping RTT (ms)"], textStyle: { color: C.muted }, top: 0 },
      grid: { left: 52, right: 52, top: 40, bottom: 32 },
      xAxis: {
        type: "category",
        data: ["100M 线速上限", "TCP TX 实测", "TCP RX 实测", "Ping Min", "Ping Avg", "Ping Max"],
        axisLabel: { color: C.chalk, fontSize: 11 },
      },
      yAxis: [
        { type: "value", name: "Mbps", max: 105, nameTextStyle: { color: C.blue }, axisLabel: { color: C.muted }, splitLine: { lineStyle: { color: "rgba(88,196,221,0.1)" } } },
        { type: "value", name: "ms", max: 0.7, nameTextStyle: { color: C.gold }, axisLabel: { color: C.muted }, splitLine: { show: false } },
      ],
      series: [
        {
          name: "吞吐 (Mbps)",
          type: "bar",
          barWidth: 32,
          data: [
            { value: 94.9, itemStyle: { color: "rgba(139,155,180,0.35)" } },
            { value: 94.72, itemStyle: { color: C.teal } },
            { value: 78.4, itemStyle: { color: C.blue } },
            null, null, null,
          ],
          label: { show: true, position: "top", color: C.chalk, formatter: "{c} M" },
        },
        {
          name: "Ping RTT (ms)",
          type: "line",
          yAxisIndex: 1,
          symbolSize: 9,
          lineStyle: { color: C.gold, width: 2.5 },
          itemStyle: { color: C.yellow },
          data: [null, null, null, 0.29, 0.446, 0.516],
          label: { show: true, position: "top", color: C.yellow, formatter: "{c} ms" },
        },
      ],
    });

    window.addEventListener("resize", () => Object.values(charts).forEach((ch) => ch && ch.resize()));
  }

  /* ==================== 4. MILESTONE TIMELINE & 6 PITFALLS ==================== */
  const MILESTONES = [
    { tag: "M1", status: "pass", title: "内核+MMU+Shell", desc: "ARMv7-A 1kHz Timer、DCache、VFPv4、UART0 IRQ，峰值 157 KB" },
    { tag: "M2-A", status: "pass", title: "双核 SMP + I2C", desc: "Core 1 1ms 上线，devfs + Hibvt I2C 读出 OS04D10 ID 53 04 44 10" },
    { tag: "M2-B", status: "pass", title: "FEMACv2 + lwIP", desc: "洁净室驱动 + 内部 FEPHY，TCP TX 94.72 Mbps，Ping 0.446 ms" },
    { tag: "M3 v1", status: "fail", title: "首帧 IRQ Abort", desc: "15 个 MPP 模块全加载成功，首帧硬中断触发 0-arg Data Abort" },
    { tag: "M3 v2", status: "warn", title: "首出图 1080p", desc: "拉通全链路出图且仅 18.54 MB；暴露 MUX_PEND_IN_LOCK 与 GPIO7_1=0" },
    { tag: "M3 v3", status: "pass", title: "0 告警 + 30fps", desc: "CRG4570 开钟使 GPIO7_1=1；环形 Retrace 消除花块；满速 30.0 fps" },
    { tag: "M3 v4", status: "pass", title: "H.265 热切 0 错", desc: "补齐 ISP 反注册；H.265 1080p30 0 错误；总峰值 18.76 / 27.00 MB" },
    { tag: "M4", status: "pass", title: "文档+黄区指南", desc: "README 门禁 0 违规，黄区平滑替换边界闭环 + 复盘 Studio" },
  ];

  const PITFALLS = [
    {
      cat: "中断与调度",
      title: "坑 #1：M3 首帧硬件中断触发 Data Abort (PC=0x40016ec6)",
      log: "Data Abort @ PC=0x40016ec6 (Cv610MediaHardIsr), r0=0x00000061 (IRQ 97), Task=m2_bringup",
      cause: "LiteOS-M 未开启 LOSCFG_HWI_WITH_ARG 时，底层 OsIntHandle 以无参方式调用注册钩子，r0 寄存器里存的是中断号 97 而不是注册时传入的 pDevId (IrqSlot *)，导致解引用 [r0, #8] 访存崩溃。",
      fix: "在 ot_irq_liteos.c 中引入 16 路编译期生成的零参静态跳板 IrqTrampoline0..15(VOID)，将 td_int_state_info 移出 IRQ 栈改放每槽静态 isrScratch，并将每核 IRQ 独立栈从 2KB 扩至 4KB。",
      metric: "修复前: 首帧必崩 | 修复后: VICAP/VIPROC/VPSS/VEDU 1:1 交付 2735+ 次，0 异常",
    },
    {
      cat: "中断与调度",
      title: "坑 #2：mpp_irq_bh 刷屏 LOS_ERRNO_MUX_PEND_IN_LOCK，帧率腰斩至 15 fps",
      log: "[ERR][mpp_irq_bh]!!!LOS_ERRNO_MUX_PEND_IN_LOCK!!! (高频刷屏)\n[venc_stat] fps=15.0 (VIPROC=392, VEDU=205 丢一半帧)",
      cause: "LiteOS-M SMP 下 LOS_SpinLockSave 会调用 LOS_TaskLock() 使 taskLockCnt>0；而海思 UMD 中断回调在持 osal_spinlock 期间嵌套调用了 osal_mutex / HibvtI2c (内部调 LOS_MuxPend)。LiteOS-M 即使在锁空闲时也先判 !OsPreemptableInSched() 并同步向 115200 串口打 4.5ms/行的错误日志，严重阻塞实时媒体下半部。",
      fix: "① osal_liteos_core.c 实现自旋锁保护的嵌套安全 OsLiteMux（无竞争 20ns 原子获取，不调 LOS_MuxPend）；② hibvt_i2c.c 改为 ARMv7 ldrex/strex 原子总线锁；③ devfs / mmz / osal_dev / posix_mpp_shim 全面清除路径中的 LOS_MuxPend。",
      metric: "修复前: 刷屏 + 15.0 fps | 修复后: 0 条告警 + 瞬间锁满 30.0 fps",
    },
    {
      cat: "内存与码流",
      title: "坑 #3：1 MB 码流环绕越界导致 H.264 出现 2 帧花块",
      log: "[h264] negative number of zero coeffs at 72 34\n[h264] corrupted macroblock 92 22 (total_coeff=-1)",
      cause: "h264e0_stm0 为 1024 KB 物理环形缓冲 (0x4120C000..0x4130C000)。Linux 下 mmap 可通过虚拟连续映射隐藏回绕，而裸机 RTOS 等值映射下直接线性读 pack.addr + len 会在绕满 1 MB 时越界读进相邻的 h264e0_info0 内存块。",
      fix: "严格对照社区 sample_comm_venc.c 实现 SendVencPackRetrace()：启动 VENC 后调用 ss_mpi_venc_get_stream_buf_info() 获取环起止物理地址，检测到 phys_addr + len > bufEnd 时自动拆分尾部段 + 环首段连续发给 lwIP。",
      metric: "修复前: 119 帧里 2 帧花块 | 修复后: 跨环回抓取 150 帧 H.265，ffmpeg -v error 0 错误",
    },
    {
      cat: "硬件时钟",
      title: "坑 #4：GPIO7_1 写 1 回读为 0（Linux 能拉高而 LiteOS 静默丢写）",
      log: "[board_io] pin45/GPIO7_1 (CS5186_EN) IOCFG[0x17940094]=0x1100 | GPIO7_1=0  <-- 异常!",
      cause: "查阅官方 SoC 用户指南 01-3 系统.md 发现：PERI_CRG4570 (0x11014768) 复位默认值仅为 0x0000_0001——只有 GPIO0 APB 时钟默认开启，GPIO1~10 时钟全关闭！Linux 下 amba-pl061 驱动启动时悄悄开了时钟，而 LiteOS-M 从 U-Boot 直接裸机起，无时钟状态下写 0x11097xxx 被硬件静默忽略。",
      fix: "在 pl061_gpio.c 读写任意 GPIO0..10 前自动置位 PERI_CRG4570 |= BIT(chip)，并在 board_io_cfg.c 保留写后回读自检。",
      metric: "修复前: GPIO7_1=0 (CS5186 必不亮) | 修复后: 实板回读 level=1，一次性根治 GPIO0..10",
    },
    {
      cat: "中断与调度",
      title: "坑 #5：热切换 venc_stop → venc_start h265 报 0xa01c8045",
      log: "[video] FAIL: sns pfn_register_callback=0xa01c8045",
      cause: "Cv610VideoPipelineStop() 仅调用了 ss_mpi_isp_exit()，未逆序反注册上一轮绑定的 AWB/AE 算法库和 Sensor 回调，二次启动注册时 ISP 判定重复注册直接拒绝。",
      fix: "按官方 sample_comm_vi_deregister_sensor_lib 精确逆序补齐 ss_mpi_awb_unregister → ss_mpi_ae_unregister → snsObj->pfn_un_register_callback。",
      metric: "修复前: 热切失败 | 修复后: H.264 ↔ H.265 运行时无缝热切，30.0 fps 零泄漏",
    },
    {
      cat: "编译门禁",
      title: "坑 #6：musl libm.a 为空 & 杜绝任何隐式 Linux SVC 系统调用",
      log: "undefined reference to 'sqrt' / 'pow' / 'exp' / 'log10' (ISP 3A 算法库依赖)",
      cause: "arm-v01c02-linux-musleabi 将数学函数合入 libc.a，而直接链接 libc.a 会拖入大量含 ARM svc #0 的 Linux 系统调用桩，在裸机 LiteOS-M 上一执行就触发未定义 SVC 异常。",
      fix: "编写洁净室 bare_math.c（硬件 VFPv4 vsqrt.f64/f32 + 纯 IEEE-754 级数）与 posix_mpp_shim.c，并在 Makefile 强制加装 objdump Zero-SVC 机械化门禁。",
      metric: "最终 ELF 静态 2.82 MB | SVC 指令计数 = 0 (ZERO_SVC_OK)",
    },
  ];

  function renderTimelineAndPitfalls(activeCat = "全部") {
    document.getElementById("milestone-timeline").innerHTML = MILESTONES.map((m) => `
      <div class="tl-node ${m.status}">
        <div class="tl-tag">${m.tag}</div>
        <div class="tl-title">${m.title}</div>
        <div class="tl-desc">${m.desc}</div>
      </div>
    `).join("");

    const cats = ["全部", ...new Set(PITFALLS.map((p) => p.cat))];
    document.getElementById("pitfall-filters").innerHTML = cats.map((cat) => `
      <button class="btn ${cat === activeCat ? "btn-accent" : ""}" data-cat="${cat}">${cat}</button>
    `).join("");
    document.querySelectorAll("#pitfall-filters button").forEach((b) => {
      b.addEventListener("click", () => renderTimelineAndPitfalls(b.dataset.cat));
    });

    const filtered = activeCat === "全部" ? PITFALLS : PITFALLS.filter((p) => p.cat === activeCat);
    document.getElementById("pitfall-list").innerHTML = filtered.map((p) => `
      <div class="pitfall-card">
        <div class="pf-head">
          <h3 class="pf-title">${p.title}</h3>
          <span class="pf-cat">${p.cat}</span>
        </div>
        <div class="pf-log">${p.log}</div>
        <div class="pf-sec"><b>底层根因：</b>${p.cause}</div>
        <div class="pf-sec fix"><b>根治技巧：</b>${p.fix}</div>
        <div class="pf-metric">实板对比 · ${p.metric}</div>
      </div>
    `).join("");
  }

  /* ==================== 5. INTERACTIVE SW1301 CIRCUIT SIMULATOR ==================== */
  let sw1On = false; // default OFF (40P Display 1)
  let sw2On = true;  // default ON  (Scene 2: 1-OFF, 2-ON)

  function renderDipSimulator() {
    const b1 = document.getElementById("toggle-sw1");
    const b2 = document.getElementById("toggle-sw2");
    b1.className = `dip-btn ${sw1On ? "on" : "off"}`;
    b2.className = `dip-btn ${sw2On ? "on" : "off"}`;
    document.getElementById("sw1-state-txt").textContent = sw1On ? "↓ ON (GND=0 → TF卡)" : "↑ OFF (3.3V=1 → 40P)";
    document.getElementById("sw2-state-txt").textContent = sw2On ? "↓ ON (GND=0 → MIPI)" : "↑ OFF (3.3V=1 → 40P)";

    // Compatibility matrix
    const rows = [
      ["40P 单 SPI 屏 (Display 1)", !sw1On ? ["PASS · 正常显示", "tag-green"] : ["断开 · SPI0 已切去 TF 卡", "tag-red"]],
      ["40P 第二块屏 (Display 2)", (!sw1On && !sw2On) ? ["PASS · 双屏支持", "tag-green"] : ["禁用 · GPIO6_0/1 已切 MIPI", "tag-gold"]],
      ["TF 卡槽 (SDIO0)", sw1On ? ["PASS · TF 卡可用", "tag-green"] : ["断开 · SDIO0 在 40P", "tag-gold"]],
      ["OS04D10 (LiteOS-M 固件)", sw2On ? ["PASS · 经 GXA543U Ch0 自动导通", "tag-green"] : ["PASS · 直连旁路 I2C0", "tag-green"]],
      ["OS04D10 (原版 Linux 示例)", !sw2On ? ["PASS · 直连正常", "tag-green"] : ["需手动写 0x70←0x01 或拨回 OFF", "tag-gold"]],
      ["CS5186 (4-Lane + Pin10高)", sw2On ? ["PASS · D1/D3+GPIO7_1+0x70 全通", "tag-green"] : ["不可用 · 缺 Lane1/3 且 GPIO7_1 断路", "tag-red"]],
    ];
    document.getElementById("dip-compat-matrix").innerHTML = rows.map(([k, [v, cls]]) => `
      <div class="compat-row"><span>${k}</span><span class="${cls}">${v}</span></div>
    `).join("");

    // Dynamic SVG schematic
    const onCol = C.teal;
    const offCol = "rgba(139,155,180,0.25)";
    const altCol = C.blue;
    const wActive = 2.6;
    const wOff = 1.2;

    const svg = document.getElementById("circuit-svg");
    svg.innerHTML = `
      <!-- SoC Block -->
      <rect x="14" y="24" width="170" height="368" rx="8" fill="rgba(35,107,142,0.16)" stroke="${C.blue}" stroke-width="1.8"/>
      <text x="99" y="52" text-anchor="middle" fill="#fff" font-family="monospace" font-size="13" font-weight="700">Hi3516CV610</text>
      <text x="99" y="70" text-anchor="middle" fill="${C.muted}" font-family="monospace" font-size="10.5">QFN-88 SoC</text>

      <!-- SoC Pins -->
      <text x="26" y="108" fill="${C.chalk}" font-family="monospace" font-size="11">SDIO0 (8 pins)</text>
      <text x="26" y="176" fill="${C.chalk}" font-family="monospace" font-size="11">MIPI_D1/D3/CK1</text>
      <text x="26" y="191" fill="${C.muted}" font-family="monospace" font-size="9.5">(复用 GPIO6_0..3)</text>
      <text x="26" y="252" fill="${C.yellow}" font-family="monospace" font-size="11" font-weight="700">Pin45 GPIO7_1</text>
      <text x="26" y="267" fill="${C.muted}" font-family="monospace" font-size="9.5">(PERI_CRG4570[7]=1)</text>
      <text x="26" y="318" fill="${C.chalk}" font-family="monospace" font-size="11">I2C0_SDA / SCL</text>
      <text x="26" y="368" fill="${C.teal}" font-family="monospace" font-size="11">MIPI_D0/D2 + CK0</text>

      <!-- Switch ICs -->
      <rect x="242" y="72" width="136" height="58" rx="6" fill="rgba(11,16,26,0.95)" stroke="${C.gold}" stroke-width="1.4"/>
      <text x="310" y="96" text-anchor="middle" fill="#fff" font-family="monospace" font-size="11.5" font-weight="700">U6811 / U6812</text>
      <text x="310" y="114" text-anchor="middle" fill="${C.gold}" font-family="monospace" font-size="10">SDIO0_SEL = ${sw1On ? "0 (ON)" : "1 (OFF)"}</text>

      <rect x="242" y="150" width="136" height="62" rx="6" fill="rgba(11,16,26,0.95)" stroke="${C.blue}" stroke-width="1.4"/>
      <text x="310" y="175" text-anchor="middle" fill="#fff" font-family="monospace" font-size="11.5" font-weight="700">U6818 BCT652A</text>
      <text x="310" y="193" text-anchor="middle" fill="${C.blue}" font-family="monospace" font-size="10">MIPI_SEL = ${sw2On ? "0→DA" : "1→DB"}</text>

      <rect x="242" y="232" width="136" height="106" rx="6" fill="rgba(11,16,26,0.95)" stroke="${C.purple}" stroke-width="1.4"/>
      <text x="310" y="256" text-anchor="middle" fill="#fff" font-family="monospace" font-size="11.5" font-weight="700">U6819 BCT4899</text>
      <text x="310" y="274" text-anchor="middle" fill="${C.purple}" font-family="monospace" font-size="10">Ch3: GPIO7_1→${sw2On ? "NC3(VS)" : "NO3(40P)"}</text>
      <text x="310" y="294" text-anchor="middle" fill="${C.purple}" font-family="monospace" font-size="10">Ch1/2: I2C0→${sw2On ? "NC(0x70)" : "NO(直连)"}</text>
      <text x="310" y="318" text-anchor="middle" fill="${C.muted}" font-family="monospace" font-size="9.5">联动 SW1301-2</text>

      <!-- U1417 GXA543U -->
      <rect x="430" y="280" width="134" height="62" rx="6" fill="${sw2On ? "rgba(92,208,179,0.14)" : "rgba(11,16,26,0.8)"}" stroke="${sw2On ? C.teal : offCol}" stroke-width="1.5"/>
      <text x="497" y="304" text-anchor="middle" fill="#fff" font-family="monospace" font-size="11.5" font-weight="700">U1417 GXA543U</text>
      <text x="497" y="322" text-anchor="middle" fill="${sw2On ? C.teal : C.muted}" font-family="monospace" font-size="10">7-bit 0x70 (Ch0/Ch1)</text>

      <!-- Right-side Endpoints -->
      <rect x="616" y="24" width="188" height="60" rx="6" fill="rgba(11,16,26,0.92)" stroke="${sw1On ? onCol : offCol}" stroke-width="${sw1On ? 2 : 1.2}"/>
      <text x="710" y="49" text-anchor="middle" fill="${sw1On ? "#fff" : C.muted}" font-family="monospace" font-size="12" font-weight="700">TF 卡槽 (J1211)</text>
      <text x="710" y="68" text-anchor="middle" fill="${sw1On ? onCol : C.muted}" font-family="monospace" font-size="10">${sw1On ? "ACTIVE (SDIO0)" : "未选通"}</text>

      <rect x="616" y="100" width="188" height="92" rx="6" fill="rgba(11,16,26,0.92)" stroke="${!sw1On ? altCol : offCol}" stroke-width="${!sw1On ? 2 : 1.2}"/>
      <text x="710" y="124" text-anchor="middle" fill="#fff" font-family="monospace" font-size="12" font-weight="700">40P 排针 · 单 SPI 屏</text>
      <text x="710" y="143" text-anchor="middle" fill="${!sw1On ? onCol : C.red}" font-family="monospace" font-size="10">Display 1 SPI0: ${!sw1On ? "导通正常" : "断开"}</text>
      <text x="710" y="160" text-anchor="middle" fill="${!sw2On ? altCol : C.muted}" font-family="monospace" font-size="10">Display 2 GPIO6: ${!sw2On ? "导通" : "切给MIPI"}</text>
      <text x="710" y="177" text-anchor="middle" fill="${C.muted}" font-family="monospace" font-size="9.5">Pin21 (GPIO7_1) 屏板 NC 悬空</text>

      <rect x="616" y="212" width="188" height="84" rx="6" fill="rgba(11,16,26,0.92)" stroke="${sw2On ? onCol : offCol}" stroke-width="${sw2On ? 2 : 1.2}"/>
      <text x="710" y="236" text-anchor="middle" fill="${sw2On ? "#fff" : C.muted}" font-family="monospace" font-size="12" font-weight="700">Sensor1 (J6) + 2合1板</text>
      <text x="710" y="255" text-anchor="middle" fill="${sw2On ? onCol : C.red}" font-family="monospace" font-size="10">MIPI D1/D3: ${sw2On ? "已导通 (4-Lane OK)" : "物理断开!"}</text>
      <text x="710" y="272" text-anchor="middle" fill="${sw2On ? C.yellow : C.red}" font-family="monospace" font-size="10">Pin10 VS(GPIO7_1): ${sw2On ? "已达模组" : "断路!"}</text>

      <rect x="616" y="314" width="188" height="82" rx="6" fill="rgba(11,16,26,0.92)" stroke="${onCol}" stroke-width="2"/>
      <text x="710" y="338" text-anchor="middle" fill="#fff" font-family="monospace" font-size="12" font-weight="700">Sensor0 (J4 · 30P)</text>
      <text x="710" y="357" text-anchor="middle" fill="${onCol}" font-family="monospace" font-size="10">D0/D2 + CK0 常通 (OS04D10)</text>
      <text x="710" y="375" text-anchor="middle" fill="${sw2On ? C.yellow : altCol}" font-family="monospace" font-size="10">I2C0: ${sw2On ? "经 GXA543U Ch0 (0x01)" : "U6819 旁路直连"}</text>

      <!-- Wires: SoC -> Switches -->
      <line x1="184" y1="102" x2="242" y2="102" stroke="${C.gold}" stroke-width="2"/>
      <line x1="184" y1="178" x2="242" y2="178" stroke="${C.blue}" stroke-width="2"/>
      <line x1="184" y1="252" x2="242" y2="252" stroke="${C.yellow}" stroke-width="2"/>
      <line x1="184" y1="314" x2="242" y2="314" stroke="${C.purple}" stroke-width="2"/>

      <!-- Wires: U6811/12 -> TF or 40P -->
      <path d="M 378 88 L 440 88 L 440 54 L 616 54" fill="none" stroke="${sw1On ? onCol : offCol}" stroke-width="${sw1On ? wActive : wOff}" stroke-dasharray="${sw1On ? "" : "4 4"}"/>
      <path d="M 378 112 L 450 112 L 450 132 L 616 132" fill="none" stroke="${!sw1On ? altCol : offCol}" stroke-width="${!sw1On ? wActive : wOff}" stroke-dasharray="${!sw1On ? "" : "4 4"}"/>

      <!-- Wires: U6818 -> 40P or J6 -->
      <path d="M 378 168 L 616 168" fill="none" stroke="${!sw2On ? altCol : offCol}" stroke-width="${!sw2On ? wActive : wOff}" stroke-dasharray="${!sw2On ? "" : "4 4"}"/>
      <path d="M 378 196 L 460 196 L 460 238 L 616 238" fill="none" stroke="${sw2On ? onCol : offCol}" stroke-width="${sw2On ? wActive : wOff}" stroke-dasharray="${sw2On ? "" : "4 4"}"/>

      <!-- Wires: U6819 Ch3 (GPIO7_1) -> 40P or Sensor Pin10 -->
      <path d="M 378 248 L 408 248 L 408 182 L 616 182" fill="none" stroke="${!sw2On ? altCol : offCol}" stroke-width="${!sw2On ? wActive : wOff}" stroke-dasharray="${!sw2On ? "" : "4 4"}"/>
      <path d="M 378 262 L 616 262" fill="none" stroke="${sw2On ? C.yellow : offCol}" stroke-width="${sw2On ? wActive : wOff}" stroke-dasharray="${sw2On ? "" : "4 4"}"/>

      <!-- Wires: U6819 Ch1/2 (I2C0) -> GXA543U or direct J4 -->
      <path d="M 378 310 L 430 310" fill="none" stroke="${sw2On ? onCol : offCol}" stroke-width="${sw2On ? wActive : wOff}" stroke-dasharray="${sw2On ? "" : "4 4"}"/>
      <path d="M 564 310 L 590 310 L 590 342 L 616 342" fill="none" stroke="${sw2On ? onCol : offCol}" stroke-width="${sw2On ? wActive : wOff}" stroke-dasharray="${sw2On ? "" : "4 4"}"/>
      <path d="M 378 328 L 412 328 L 412 356 L 616 356" fill="none" stroke="${!sw2On ? altCol : offCol}" stroke-width="${!sw2On ? wActive : wOff}" stroke-dasharray="${!sw2On ? "" : "4 4"}"/>

      <!-- Direct D0/D2 wire -->
      <path d="M 184 374 L 616 374" fill="none" stroke="${onCol}" stroke-width="2.4"/>
    `;
  }

  document.getElementById("toggle-sw1").addEventListener("click", () => { sw1On = !sw1On; renderDipSimulator(); });
  document.getElementById("toggle-sw2").addEventListener("click", () => { sw2On = !sw2On; renderDipSimulator(); });
  document.querySelectorAll(".preset-btns button").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll(".preset-btns button").forEach((x) => x.classList.remove("btn-accent"));
      b.classList.add("btn-accent");
      if (b.dataset.preset === "s1") { sw1On = false; sw2On = false; }
      if (b.dataset.preset === "s2") { sw1On = false; sw2On = true; }
      if (b.dataset.preset === "s3") { sw1On = true;  sw2On = true; }
      renderDipSimulator();
    });
  });

  /* ==================== 6. PRIVACY BLUR TOGGLE ==================== */
  let blurOn = false;
  const blurBtn = document.getElementById("btn-privacy-blur");
  blurBtn.addEventListener("click", () => {
    blurOn = !blurOn;
    blurBtn.textContent = `模糊人脸预览: ${blurOn ? "开" : "关"}`;
    blurBtn.classList.toggle("btn-accent", blurOn);
    document.getElementById("img-h264").classList.toggle("blurred", blurOn);
    document.getElementById("img-h265").classList.toggle("blurred", blurOn);
  });

  /* ==================== 7. YELLOW-ZONE STACK & 8 TECHNIQUES ==================== */
  const ZONE_LAYERS = [
    { name: "应用层 & 实时推流 (video_pipeline.c / board_io_cfg.c / main.c)", path: "device/board/sunniwell/cv610_ev_board/", blue: "keep", yellow: "keep", bTxt: "100% 保留 (标准 ss_mpi_*)", yTxt: "100% 零改动复用" },
    { name: "社区蓝区过渡兼容层 (UDS 零拷贝桥 / UMD IRQ 状态机 / POSIX Shim)", path: "device/soc/hisilicon/hi3516cv610/blue_zone_compat/ (4 files)", blue: "swap", yellow: "removed", bTxt: "蓝区运行中 (物理隔离)", yTxt: "整目录移除 (零残留)" },
    { name: "社区蓝区 UMD 静态库 (libot_*.a / libss_mpi*.a)", path: "third_party/Hi3516CV610/soc/libs/musl/", blue: "swap", yellow: "removed", bTxt: "社区过渡验证件", yTxt: "移除二进制依赖" },
    { name: "海思黄区商业 MPP 原生 C 源码 (VI / ISP / VPSS / VENC / MPI)", path: "third_party/hisilicon_yellow_mpp/ (接入目录)", blue: "removed", yellow: "added", bTxt: "待黄区源码到位", yTxt: "直接编入并对接 ot_osal.h" },
    { name: "洁净室 Apache-2.0 媒体适配层 (OSAL / 20MB 双视图 MMZ / Media BSP)", path: "device/soc/hisilicon/hi3516cv610/mpp_adapt/", blue: "keep", yellow: "keep", bTxt: "100% 洁净室自研", yTxt: "100% 保留复用 (按需微补符号)" },
    { name: "洁净室片上外设驱动 (PL011 UART / PL061 GPIO+CRG / Hibvt I2C / FEMACv2)", path: "device/soc/hisilicon/hi3516cv610/drivers/", blue: "keep", yellow: "keep", bTxt: "实板验收 PASS", yTxt: "100% 零改动复用" },
    { name: "OpenHarmony LiteOS-M Evolve 内核 (仅改 7 个上游文件 + devfs)", path: "kernel/liteos_m/ @ 18efe2e", blue: "keep", yellow: "keep", bTxt: "上游可合入 PR 形态", yTxt: "100% 零改动复用" },
  ];

  function renderZoneStack(mode) {
    document.getElementById("btn-mode-blue").classList.toggle("btn-accent", mode === "blue");
    document.getElementById("btn-mode-yellow").classList.toggle("btn-accent", mode === "yellow");
    document.getElementById("zone-stack").innerHTML = ZONE_LAYERS.map((l) => {
      const cls = mode === "blue" ? l.blue : l.yellow;
      const txt = mode === "blue" ? l.bTxt : l.yTxt;
      return `
        <div class="zlayer ${cls}">
          <div>
            <div class="zlayer-name">${l.name}</div>
            <div class="zlayer-path">${l.path}</div>
          </div>
          <span class="zlayer-badge">${txt}</span>
        </div>
      `;
    }).join("");
  }
  document.getElementById("btn-mode-blue").addEventListener("click", () => renderZoneStack("blue"));
  document.getElementById("btn-mode-yellow").addEventListener("click", () => renderZoneStack("yellow"));

  const TECHNIQUES = [
    { n: "TECH-01", title: "MMU 虚拟别名零额外 DDR 双视图", body: "用 ARMv7 L1 Section 页表把同一段 20 MB 物理 MMZ (0x40700000) 同时映射为 NC 等值视图与 VA 0x50700000 WBWA 缓存别名视图。", roi: "收益：0 MB 额外 DDR 满足 NC DMA 与 Cached ISP 统计双需求" },
    { n: "TECH-02", title: "27 MB MMU 硬件未映射红线", body: "显式将 PA >= 0x41B00000 的 101 MB 物理 DDR 置为未映射，把“内存预算”从口头约定变成硬件强制执行的 Data Abort 门禁。", roi: "收益：任何隐式越界当场暴露，实测总峰值 18.76 MB 稳过" },
    { n: "TECH-03", title: "VI-Online + VPSS-Online + VENC mini_buf", body: "关闭中间 RAW/YUV 落盘缓冲，VB 池压缩至 3×1080p NV21 (8.9 MB)，VENC 开启 mini_buf_mode=1 与参考重构帧共享。", roi: "收益：全套 1080p30 H.265 媒体池仅占 14.82 MB (余 5.18 MB)" },
    { n: "TECH-04", title: "16 路零参静态 GIC 跳板 + Core 1 隔离", body: "绕开 LiteOS-M 无参回调陷阱，用宏生成 16 个静态跳板，硬中断 5us 读清后交由亲和 Core 1 的 prio-2 mpp_irq_bh 处理。", roi: "收益：2735+ 次硬件媒体中断 1:1 交付，coal=0 零丢帧" },
    { n: "TECH-05", title: "零 IPC UDS 直连桥接 (Zero-Copy)", body: "直接覆写 osal_uds_client_* 与 memfd_create syscall(385)，将 Linux 跨进程 Socket IPC 折叠为 RTOS 进程内函数调用。", roi: "收益：延迟从毫秒级降至百纳秒级，零额外 IPC 缓冲内存" },
    { n: "TECH-06", title: "自旋锁嵌套安全 OsLiteMux + 原子 I2C 锁", body: "无竞争走 20ns 自旋快路径，仅在可抢占且真竞争时挂信号量，彻底兼容 Linux UMD 习惯的 spinlock 内嵌 mutex/I2C 模式。", roi: "收益：消除千行串口阻塞告警，帧率由 15 fps 飙升至 30.0 fps" },
    { n: "TECH-07", title: "双路径 GXA543U 自动探测 + CRG4570 时钟", body: "先直探 0x3C/0x03，失败自动向 0x70 写 0x01 开 Ch0 复探；GPIO 驱动自动使能 PERI_CRG4570 门控时钟。", roi: "收益：SW1301-2 ON/OFF 与 OS04D10/CS5186 单镜像全自动兼容" },
    { n: "TECH-08", title: "无损 DDR RAM 引导 + Core 1 TCP:5001 保底复位", body: "全程 U-Boot loady 进 DDR，零 Flash 写入；并在 Core 1 独立监听 TCP:5001 REBOOT 触发 SC_SYSRES。", roi: "收益：永不变砖、随时回原版 Linux，远程迭代免按物理复位键" },
  ];
  document.getElementById("techniques-grid").innerHTML = TECHNIQUES.map((t) => `
    <div class="tech-card">
      <div class="tech-num">${t.n}</div>
      <div class="tech-title">${t.title}</div>
      <p class="tech-body">${t.body}</p>
      <div class="tech-roi">${t.roi}</div>
    </div>
  `).join("");

  /* ==================== 8. LIVE STREAM PLAYER & REAL-TIME TELEMETRY ==================== */
  const liveUrlInput = document.getElementById("live-url-input");
  const liveImg = document.getElementById("live-mjpeg-img");
  const livePh = document.getElementById("live-placeholder");
  const livePill = document.getElementById("live-pill");
  const liveHud = document.getElementById("live-hud");
  const hudText = document.getElementById("hud-text");
  let liveChart = null;
  let liveActive = false;

  function syncStreamAddrBar(url) {
    const u = (url || "tcp://192.168.137.61:5002").trim();
    document.getElementById("addr-tcp-url").textContent = u;
    document.getElementById("addr-ffplay-cmd").textContent = `ffplay -fflags nobuffer ${u}`;
    const origin = window.location.origin || "http://127.0.0.1:8768";
    document.getElementById("addr-mjpeg-url").textContent = `${origin}/api/live/mjpeg?url=${encodeURIComponent(u)}`;
  }

  function startLiveStream() {
    const u = liveUrlInput.value.trim() || "tcp://192.168.137.61:5002";
    syncStreamAddrBar(u);
    liveActive = true;
    livePh.style.display = "none";
    liveImg.style.display = "block";
    liveImg.src = `/api/live/mjpeg?url=${encodeURIComponent(u)}&_t=${Date.now()}`;
    livePill.className = "live-status-pill connecting";
    livePill.textContent = "CONNECTING";
    hudText.textContent = `CONNECTING ${u} ...`;
  }

  async function stopLiveStream() {
    liveActive = false;
    liveImg.src = "";
    liveImg.style.display = "none";
    livePh.style.display = "block";
    livePh.innerHTML = `<div class="live-ph-title">已停止浏览器拉流，板端 <code>5002</code> 端口已释放</div><div class="live-ph-sub">现在可在终端运行 <code>ffplay -fflags nobuffer ${escapeHtml(liveUrlInput.value.trim())}</code>，或点击「▶ 开始实时拉流」</div>`;
    try { await fetch("/api/live/stop", { method: "POST" }); } catch (_) {}
    pollLiveStatus();
  }

  function initLiveChart() {
    liveChart = echarts.init(document.getElementById("chart-live-telemetry"));
    charts.liveTel = liveChart;
    liveChart.setOption({
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      legend: { data: ["FPS", "码率 (kbps)"], textStyle: { color: C.muted, fontSize: 11 }, top: 0, right: 6 },
      grid: { left: 40, right: 48, top: 26, bottom: 22 },
      xAxis: { type: "category", data: [], axisLabel: { color: C.muted, fontSize: 10 }, axisLine: { lineStyle: { color: "rgba(88,196,221,0.25)" } } },
      yAxis: [
        { type: "value", min: 0, max: 35, axisLabel: { color: C.teal, fontSize: 10 }, splitLine: { lineStyle: { color: "rgba(88,196,221,0.08)" } } },
        { type: "value", min: 0, axisLabel: { color: C.gold, fontSize: 10 }, splitLine: { show: false } },
      ],
      series: [
        { name: "FPS", type: "line", smooth: true, showSymbol: false, lineStyle: { color: C.teal, width: 2 }, areaStyle: { color: "rgba(92,208,179,0.12)" }, data: [] },
        { name: "码率 (kbps)", type: "line", yAxisIndex: 1, smooth: true, showSymbol: false, lineStyle: { color: C.gold, width: 2 }, data: [] },
      ],
    });
  }

  async function pollLiveStatus() {
    try {
      const r = await fetch("/api/live/status");
      const st = await r.json();
      const state = st.state || "stopped";
      livePill.className = `live-status-pill ${state === "streaming" ? "streaming" : (state === "connecting" ? "connecting" : (state === "error" ? "error" : "idle"))}`;
      livePill.textContent = state === "streaming" ? "LIVE" : state.toUpperCase();

      liveHud.className = `live-hud ${state === "streaming" ? "active" : (state === "error" ? "error" : "")}`;
      if (state === "streaming") {
        const resStr = st.width ? `${st.width}×${st.height}` : "--";
        hudText.textContent = `LIVE · ${st.fps.toFixed(1)} fps · ${st.kbps.toFixed(0)} kbps · ${st.codec} (${st.profile}) · ${resStr} ${st.pix_fmt}`;
      } else if (state === "error") {
        hudText.textContent = `ERROR · ${st.error}`;
        if (liveActive) {
          liveImg.style.display = "none";
          livePh.style.display = "block";
          livePh.innerHTML = `<div class="live-ph-title" style="color:${C.red};">拉流连接失败</div><div class="live-ph-sub">${escapeHtml(st.error || "请检查开发板 192.168.137.61:5002 是否在线")}</div>`;
        }
      } else if (state === "connecting") {
        hudText.textContent = `CONNECTING · ${st.url} ...`;
      } else {
        hudText.textContent = `STANDBY · -- fps · -- kbps · ${st.url}`;
      }

      document.getElementById("ls-fps").textContent = state === "streaming" ? `${st.fps.toFixed(1)} fps` : "-- fps";
      document.getElementById("ls-interval").textContent = `帧间隔 ${st.frame_interval_ms ? st.frame_interval_ms.toFixed(1) : "--"} ms`;
      document.getElementById("ls-kbps").textContent = state === "streaming" ? `${st.kbps.toFixed(1)} kbps` : "-- kbps";
      document.getElementById("ls-bytes").textContent = `累计 ${(st.bytes_total / 1024).toFixed(0)} KB`;
      document.getElementById("ls-codec").textContent = st.codec || "--";
      document.getElementById("ls-profile").textContent = `Profile: ${st.profile || "--"}`;
      document.getElementById("ls-res").textContent = st.width ? `${st.width}×${st.height}` : "--";
      document.getElementById("ls-pix").textContent = `pix_fmt: ${st.pix_fmt || "--"} (预览 ${st.preview_res})`;
      document.getElementById("ls-frames").textContent = String(st.frames_total || 0);
      document.getElementById("ls-idr").textContent = `IDR: ${st.idr_count || 0} · GOP: ${st.gop_est || "--"}`;
      document.getElementById("ls-first").textContent = st.first_frame_ms != null ? `${st.first_frame_ms.toFixed(0)} ms` : "-- ms";
      document.getElementById("ls-uptime").textContent = `Uptime: ${st.uptime_s.toFixed(0)}s · 观看: ${st.viewers}`;

      if (liveChart && Array.isArray(st.history)) {
        liveChart.setOption({
          xAxis: { data: st.history.map((h) => h.t) },
          series: [
            { data: st.history.map((h) => h.fps) },
            { data: st.history.map((h) => h.kbps) },
          ],
        });
      }
    } catch (_) {}
  }

  document.getElementById("btn-live-start").addEventListener("click", startLiveStream);
  document.getElementById("btn-live-stop").addEventListener("click", stopLiveStream);
  liveUrlInput.addEventListener("input", () => syncStreamAddrBar(liveUrlInput.value));
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const el = document.getElementById(btn.dataset.copyTarget);
      if (!el) return;
      try {
        await navigator.clipboard.writeText(el.textContent);
        const old = btn.textContent;
        btn.textContent = "已复制";
        setTimeout(() => { btn.textContent = old; }, 1200);
      } catch (_) {}
    });
  });

  /* ==================== 9. LIVE SILICON LOG INSPECTOR ==================== */
  let currentLogRaw = "";
  const logSelect = document.getElementById("log-select");
  const logFilter = document.getElementById("log-filter");
  const logViewer = document.getElementById("log-viewer");
  const logMeta = document.getElementById("log-meta");

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function renderLogText() {
    const q = logFilter.value.trim();
    const lines = currentLogRaw.split(/\r?\n/);
    if (!q) {
      logViewer.textContent = currentLogRaw;
      logMeta.textContent = `${lines.length} 行`;
      return;
    }
    const ql = q.toLowerCase();
    const matched = lines
      .map((ln, idx) => ({ ln, idx: idx + 1 }))
      .filter((x) => x.ln.toLowerCase().includes(ql));
    logMeta.textContent = `命中 ${matched.length} / ${lines.length} 行`;
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    logViewer.innerHTML = matched
      .map((x) => `<span style="color:${C.muted};">${String(x.idx).padStart(4, " ")} | </span>${escapeHtml(x.ln).replace(re, (m) => `<span class="hl-match">${m}</span>`)}`)
      .join("\n") || "(无匹配行)";
  }

  async function loadLog(name) {
    logViewer.textContent = `Loading ${name}...`;
    try {
      const url = IS_STATIC
        ? `./data/logs/${encodeURIComponent(name)}.json`
        : `/api/logs/${encodeURIComponent(name)}`;
      const resp = await fetch(url);
      const data = await resp.json();
      currentLogRaw = data.content || data.error || "";
      renderLogText();
    } catch (e) {
      logViewer.textContent = `Failed to load log: ${e}`;
    }
  }

  async function initLogs() {
    try {
      const resp = await fetch(IS_STATIC ? "./data/summary.json" : "/api/summary");
      const data = await resp.json();
      logSelect.innerHTML = (data.logs || []).map((l) => `
        <option value="${l.name}">${l.name} — ${l.title} (${(l.size / 1024).toFixed(1)} KB)</option>
      `).join("");
      if (data.logs && data.logs.length > 0) {
        loadLog(data.logs[0].name);
      }
    } catch (e) {
      logViewer.textContent = `Failed to fetch summary: ${e}`;
    }
  }
  logSelect.addEventListener("change", () => loadLog(logSelect.value));
  logFilter.addEventListener("input", renderLogText);

  function renderStaticLiveFallback() {
    livePill.className = "live-status-pill streaming";
    livePill.textContent = "STATIC ARCHIVE";
    liveHud.className = "live-hud active";
    hudText.textContent = "ARCHIVE · 15.0 fps · 3985 kbps · H.265 / HEVC (Main) · 3840×2160 · CS5186 Full PQ";

    livePh.style.display = "none";
    liveImg.style.display = "block";
    liveImg.src = "./media/cs5186_4k_fm_fullpq.jpg";
    liveImg.classList.add("zoomable-img");
    liveImg.style.cursor = "zoom-in";
    liveImg.dataset.caption = "CS5186 真 4K@15fps H.265 Full PQ 实板抓帧快照（当前为 GitHub Pages 永久静态托管版，无实时内网连接）";

    const btnStart = document.getElementById("btn-live-start");
    const btnStop = document.getElementById("btn-live-stop");
    if (btnStart) { btnStart.disabled = true; btnStart.textContent = "静态公网托管态"; }
    if (btnStop) { btnStop.disabled = true; btnStop.textContent = "实板直连需本机/隧道"; }
    liveUrlInput.readOnly = true;
    document.getElementById("addr-mjpeg-url").textContent = "静态归档版不支持实时拉流（请使用本机 8768 或临时隧道链接）";

    document.getElementById("ls-fps").textContent = "15.0 fps";
    document.getElementById("ls-interval").textContent = "帧间隔 66.7 ms (实板烤机)";
    document.getElementById("ls-kbps").textContent = "3984.9 kbps";
    document.getElementById("ls-bytes").textContent = "烤机累计 18.07 GB";
    document.getElementById("ls-codec").textContent = "H.265 / HEVC";
    document.getElementById("ls-profile").textContent = "Profile: Main (SEG_COMPACT)";
    document.getElementById("ls-res").textContent = "3840×2160";
    document.getElementById("ls-pix").textContent = "pix_fmt: yuvj420p (真 4K)";
    document.getElementById("ls-frames").textContent = "675,673";
    document.getElementById("ls-idr").textContent = "IDR: 45,058 · GOP: 15 (0 丢帧)";
    document.getElementById("ls-first").textContent = "42.5 ms";
    document.getElementById("ls-uptime").textContent = "连续运行 12.5h+ · VI load 67%";

    if (liveChart) {
      const pts = ["00:00", "02:00", "04:00", "06:00", "08:00", "10:00", "12:00", "12:30"];
      liveChart.setOption({
        xAxis: { data: pts },
        series: [
          { data: [15.0, 15.0, 15.0, 15.0, 15.0, 15.0, 15.0, 15.0] },
          { data: [3951, 3970, 3994, 4012, 3985, 4021, 3989, 4021] },
        ],
      });
    }
  }

  /* ==================== 10. CS5186 DUAL-ISO INTERACTIVE DASHBOARD & LIGHTBOX ==================== */
  const CS_KPI_PRESETS = {
    both: [
      { cls: "kpi-purple", label: "暗光 4K 时域压噪 (ISO 3.27M)", val: "43.9×", unit: "↓", sub: "TempMAD Y: 0.615 → <b>0.014</b> (-97.7%) · 亮窗 53.9× ↓" },
      { cls: "kpi-teal", label: "暗光 1080p 码率 & 彩条 (B2)", val: "-35.3", unit: "%", sub: "2039 → <b>1319 kbps</b> · 窗帘 UVstd 8.33 → <b>4.38</b>" },
      { cls: "kpi-gold", label: "亮光 4K 静态噪点抑振 (ISO 100)", val: "-62.2", unit: "%", sub: "墙面 0.889→<b>0.336</b> · 天花板 2.383→<b>0.881</b> (-63.0%)" },
      { cls: "kpi-green", label: "亮光 4K 强边缘锐度 (Sobel P95)", val: "+25.3", unit: "%", sub: "天花板 418→<b>524</b> · 墙面 <b>+17.1%</b> (Spatial -35.3%)" },
      { cls: "kpi-blue", label: "剧烈挥舞鬼影 / 1 帧回清", val: "0", unit: "鬼影", sub: "Wake t+1: <b>0.95</b> &lt; OFF 1.44 · <b>66 ms</b> 净清 · 码率 -7.5%" },
      { cls: "kpi-chalk", label: "真 4K Full PQ 内存 &amp; 连续烤机", val: "55.28", unit: "MB", sub: "适配 64 MB DDR · <b>602,967 帧</b> / 11h+ · <b>0 丢帧</b>" },
    ],
    dark: [
      { cls: "kpi-purple", label: "极暗实测 ISO / 曝光", val: "3.28M", unit: "ISO", sub: "again=16384 · dgain=65535 · ispdg=32768 · <b>66.5 ms</b>" },
      { cls: "kpi-teal", label: "真 4K15 TempMAD Y (4K-C)", val: "0.014", unit: "MAD", sub: "较 4K OFF (0.615) 下降 <b>43.9× (-97.7%)</b>" },
      { cls: "kpi-blue", label: "真 4K15 亮窗 LitTemp Y", val: "0.127", unit: "MAD", sub: "较 4K OFF (6.844) 下降 <b>53.9× (-98.1%)</b>" },
      { cls: "kpi-green", label: "1080p Full PQ (B2) 码率节省", val: "-35.3", unit: "%", sub: "2039.4 → <b>1319.0 kbps</b> · TempMAD Y <b>31.5× ↓</b>" },
      { cls: "kpi-gold", label: "窗帘绿紫彩条消除 (UVstd)", val: "-47.4", unit: "%", sub: "1080p: 8.33 → <b>4.38</b> · 4K: 8.44 → <b>4.45</b>" },
      { cls: "kpi-chalk", label: "SEG_COMPACT 省内存 / 4K 整机", val: "55.28", unit: "MB", sub: "2×4K VB 省 <b>7.88 MB</b> · 4K Bare 43.39 / Full PQ 55.28 MB" },
    ],
    bright: [
      { cls: "kpi-gold", label: "亮光实测 ISO / 快门", val: "100", unit: "ISO", sub: "again=1024 · dgain=1024 · ispdg=1024 · <b>267 µs</b>" },
      { cls: "kpi-teal", label: "静态背景帧间抖动 (墙 / 顶)", val: "-62.2", unit: "%", sub: "墙面 TempMAD Y -62.2% · 天花板 <b>-63.0%</b> · UV <b>-57.1%</b>" },
      { cls: "kpi-green", label: "强边缘锐度提升 (Sobel P95)", val: "+25.3", unit: "%", sub: "天花板 418→<b>523.8</b> · 墙面 <b>+17.1%</b> (Spatial -35.3%)" },
      { cls: "kpi-blue", label: "剧烈挥舞尾迹 1 帧回清", val: "0.95", unit: "ΔY", sub: "移开后 66ms 回清 (<b>&lt; OFF 1.44</b>) · Wake UV <b>4.09</b>" },
      { cls: "kpi-purple", label: "剧烈运动码率 &amp; 运动占比", val: "-7.5", unit: "%", sub: "4306.5 → <b>3984.9 kbps</b> · 10.64% 像素剧烈运动 (P99=111)" },
      { cls: "kpi-chalk", label: "4K15 过夜连续烤机 (REAL)", val: "602.9k", unit: "帧", sub: "<b>11+ 小时 · 15.6 GB</b> · VI 负载 67% · <b>0 丢帧 / 0 错误</b>" },
    ],
  };

  function initCs5186Charts() {
    const noiseEl = document.getElementById("chart-cs5186-iso-compare");
    const ramEl = document.getElementById("chart-cs5186-ram-budget");
    if (!noiseEl || !ramEl) return;

    charts.csNoise = echarts.init(noiseEl);
    charts.csRam = echarts.init(ramEl);

    charts.csRam.setOption({
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params) => {
          const total = params.reduce((s, p) => s + (Number(p.value) || 0), 0);
          const lines = params.filter((p) => p.value > 0).map((p) => `${p.marker} ${p.seriesName}: <b>${p.value.toFixed(2)} MB</b>`);
          return `<b>${params[0].axisValue.replace(/\n/g, " ")}</b><br/>${lines.join("<br/>")}<br/><b>整机 Live RAM: ${total.toFixed(2)} MB</b>`;
        },
      },
      legend: {
        data: ["OS+堆+DMA", "VB 帧池", "VENC 编码池", "BNR-TNR", "VI 3DNR Ref", "VI RAW + ISP"],
        textStyle: { color: C.muted, fontSize: 10.5 },
        top: 0,
      },
      grid: { left: 48, right: 20, top: 46, bottom: 44 },
      xAxis: {
        type: "category",
        data: [
          "OS04D10\n1080p30",
          "CS5186\n1080p Bare",
          "CS5186\n1080p FullPQ",
          "CS5186\n4K Compact",
          "CS5186\n4K Linear",
          "CS5186\n4K FullPQ",
        ],
        axisLabel: { color: C.chalk, fontSize: 10.5 },
        axisLine: { lineStyle: { color: "rgba(88,196,221,0.3)" } },
      },
      yAxis: {
        type: "value",
        max: 68,
        name: "MB",
        nameTextStyle: { color: C.muted },
        axisLabel: { color: C.muted },
        splitLine: { lineStyle: { color: "rgba(88,196,221,0.1)" } },
      },
      series: [
        { name: "OS+堆+DMA", type: "bar", stack: "ram", barWidth: 34, itemStyle: { color: C.blue }, data: [3.95, 3.91, 3.91, 3.92, 3.92, 3.92] },
        { name: "VB 帧池", type: "bar", stack: "ram", itemStyle: { color: "#1c5b78" }, data: [8.90, 5.94, 5.94, 15.86, 23.74, 15.86] },
        { name: "VENC 编码池", type: "bar", stack: "ram", itemStyle: { color: C.teal }, data: [4.00, 3.40, 3.40, 12.20, 12.20, 12.20] },
        { name: "BNR-TNR", type: "bar", stack: "ram", itemStyle: { color: C.gold }, data: [1.54, 0, 3.81, 0, 0, 3.81] },
        { name: "VI 3DNR Ref", type: "bar", stack: "ram", itemStyle: { color: C.purple }, data: [0, 0, 8.08, 0, 0, 8.08] },
        {
          name: "VI RAW + ISP",
          type: "bar",
          stack: "ram",
          itemStyle: { color: "#4e6480" },
          data: [0.37, 11.41, 11.42, 11.41, 11.40, 11.41],
          markLine: {
            symbol: "none",
            data: [
              { yAxis: 27, lineStyle: { color: C.yellow, type: "dashed", width: 1.8 }, label: { formatter: "27 MB 客户红线", color: C.yellow, position: "insideEndTop" } },
              { yAxis: 64, lineStyle: { color: C.red, type: "dashed", width: 1.8 }, label: { formatter: "64 MB DDR 边界 (4K FullPQ 55.28 MB PASS)", color: C.red, position: "insideEndTop" } },
            ],
          },
        },
      ],
    });
  }

  function updateCs5186NoiseChart(mode) {
    if (!charts.csNoise) return;
    const titleEl = document.getElementById("cs-chart-noise-title");
    const hintEl = document.getElementById("cs-chart-noise-hint");

    if (mode === "dark") {
      titleEl.textContent = "暗光 ISO 3,276,750：3DNR 各档噪声残留 & 码率对比 (越低越净)";
      hintEl.textContent = "真 4K15 (TempMAD Y/UV & 窗帘 UVstd) + 1080p15 码率归一百分比 (以 OFF = 100% 为基准)";
      charts.csNoise.setOption({
        backgroundColor: "transparent",
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v) => `${v}%` },
        legend: { data: ["3DNR OFF (基线)", "Spatial V2", "Full PQ (BNR-TNR+Temporal)"], textStyle: { color: C.muted, fontSize: 11 }, top: 0 },
        grid: { left: 48, right: 20, top: 42, bottom: 38 },
        xAxis: {
          type: "category",
          data: ["4K TempMAD Y\n(0.615→0.014)", "4K LitTemp Y\n(6.844→0.127)", "4K TempMAD UV\n(0.500→0.023)", "4K 彩条 UVstd\n(8.44→4.45)", "1080p 码率\n(2039→1319k)"],
          axisLabel: { color: C.chalk, fontSize: 10.5 },
        },
        yAxis: {
          type: "value",
          max: 115,
          name: "% of OFF",
          nameTextStyle: { color: C.muted },
          axisLabel: { color: C.muted, formatter: "{value}%" },
          splitLine: { lineStyle: { color: "rgba(88,196,221,0.1)" } },
        },
        series: [
          { name: "3DNR OFF (基线)", type: "bar", data: [100, 100, 100, 100, 100], itemStyle: { color: "rgba(139,155,180,0.45)" } },
          { name: "Spatial V2", type: "bar", data: [97.2, 96.7, 102.4, 101.2, 100.2], itemStyle: { color: C.gold } },
          {
            name: "Full PQ (BNR-TNR+Temporal)",
            type: "bar",
            data: [2.3, 1.9, 4.6, 52.7, 64.7],
            itemStyle: { color: C.teal },
            label: { show: true, position: "top", color: C.teal, fontSize: 10.5, formatter: "{c}%" },
          },
        ],
      }, true);
    } else if (mode === "bright") {
      titleEl.textContent = "亮光运动 ISO 100：静态降噪、锐度增益 & 剧烈挥舞尾迹对比";
      hintEl.textContent = "相对 3DNR OFF (100%)：噪点/尾迹/码率越低越好，强边缘 Sobel P95 越高越锐利";
      charts.csNoise.setOption({
        backgroundColor: "transparent",
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v) => `${v}%` },
        legend: { data: ["3DNR OFF (100%)", "Spatial V2", "Full PQ (BNR-TNR+Temporal)"], textStyle: { color: C.muted, fontSize: 11 }, top: 0 },
        grid: { left: 48, right: 20, top: 42, bottom: 38 },
        xAxis: {
          type: "category",
          data: ["墙面噪点 ↓\n(TempMAD Y)", "天花板噪点 ↓\n(TempMAD Y)", "墙面锐度 ↑\n(Sobel P95)", "天花板锐度 ↑\n(Sobel P95)", "挥舞 1帧回清 ↓\n(Wake t+1 Y)", "挥舞码率 ↓\n(kbps)"],
          axisLabel: { color: C.chalk, fontSize: 10.2 },
        },
        yAxis: {
          type: "value",
          max: 175,
          name: "% of OFF",
          nameTextStyle: { color: C.muted },
          axisLabel: { color: C.muted, formatter: "{value}%" },
          splitLine: { lineStyle: { color: "rgba(88,196,221,0.1)" } },
        },
        series: [
          { name: "3DNR OFF (100%)", type: "bar", data: [100, 100, 100, 100, 100, 100], itemStyle: { color: "rgba(139,155,180,0.45)" } },
          {
            name: "Spatial V2",
            type: "bar",
            data: [90.2, 163.6, 64.7, 102.2, 98.6, 97.6],
            itemStyle: { color: C.gold },
            label: { show: true, position: "top", color: C.gold, fontSize: 9.5, formatter: "{c}%" },
          },
          {
            name: "Full PQ (BNR-TNR+Temporal)",
            type: "bar",
            data: [37.8, 37.0, 117.1, 125.3, 66.0, 92.5],
            itemStyle: { color: C.teal },
            label: { show: true, position: "top", color: C.teal, fontSize: 10, formatter: "{c}%" },
          },
        ],
      }, true);
    } else {
      titleEl.textContent = "双 ISO 总览：Full PQ 相对 3DNR OFF 的全维改善幅度 (%)";
      hintEl.textContent = "同一套 12 档 Auto-ISO 参数在 ISO 3,276,750 与 ISO 100 两极下的实板表现（负值=噪点/码率/尾迹降低，正值=锐度增强）";
      charts.csNoise.setOption({
        backgroundColor: "transparent",
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v) => `${v > 0 ? "+" : ""}${v}%` },
        legend: { data: ["暗光 ISO 3,276,750 (昨晚)", "亮光运动 ISO 100 (今日)"], textStyle: { color: C.muted, fontSize: 11 }, top: 0 },
        grid: { left: 52, right: 20, top: 42, bottom: 38 },
        xAxis: {
          type: "category",
          data: ["4K 静态噪点\nTempMAD Y", "4K 色度噪点\nTempMAD UV", "1080p/剧烈运动\n码率变化", "4K 彩条/尾迹\nUV 残余", "强边缘锐度\nSobel P95"],
          axisLabel: { color: C.chalk, fontSize: 10.5 },
        },
        yAxis: {
          type: "value",
          min: -105,
          max: 35,
          name: "变化 %",
          nameTextStyle: { color: C.muted },
          axisLabel: { color: C.muted, formatter: "{value}%" },
          splitLine: { lineStyle: { color: "rgba(88,196,221,0.1)" } },
        },
        series: [
          {
            name: "暗光 ISO 3,276,750 (昨晚)",
            type: "bar",
            barGap: "15%",
            itemStyle: { color: C.purple },
            data: [-97.7, -95.4, -35.3, -47.3, null],
            label: { show: true, position: "bottom", color: "#d9c0ea", fontSize: 10, formatter: (p) => (p.value == null ? "" : `${p.value}%`) },
          },
          {
            name: "亮光运动 ISO 100 (今日)",
            type: "bar",
            itemStyle: { color: C.teal },
            data: [-62.2, -57.1, -7.5, -30.1, 25.3],
            label: { show: true, position: "top", color: C.teal, fontSize: 10, formatter: (p) => `${p.value > 0 ? "+" : ""}${p.value}%` },
          },
        ],
      }, true);
    }
  }

  function setIsoView(mode) {
    document.querySelectorAll(".iso-switch-btn").forEach((b) => {
      b.classList.toggle("btn-accent", b.dataset.iso === mode);
    });
    const kpis = CS_KPI_PRESETS[mode] || CS_KPI_PRESETS.both;
    const grid = document.getElementById("cs-kpi-grid");
    if (grid) {
      grid.innerHTML = kpis.map((k) => `
        <div class="kpi-card ${k.cls}">
          <div class="kpi-label">${k.label}</div>
          <div class="kpi-val">${k.val} <span class="kpi-unit">${k.unit}</span></div>
          <div class="kpi-sub">${k.sub}</div>
        </div>
      `).join("");
    }
    const secDark = document.getElementById("cs-sec-dark");
    const secBright = document.getElementById("cs-sec-bright");
    if (secDark) secDark.classList.toggle("hidden", mode === "bright");
    if (secBright) secBright.classList.toggle("hidden", mode === "dark");

    updateCs5186NoiseChart(mode);
    setTimeout(() => {
      if (charts.csNoise) charts.csNoise.resize();
      if (charts.csRam) charts.csRam.resize();
    }, 30);
  }

  document.querySelectorAll(".iso-switch-btn").forEach((b) => {
    b.addEventListener("click", () => setIsoView(b.dataset.iso));
  });

  /* Full-Screen Image Lightbox */
  const lb = document.getElementById("img-lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCap = document.getElementById("lightbox-caption");
  const lbRaw = document.getElementById("lightbox-open-raw");
  const lbClose = document.getElementById("lightbox-close");

  function closeLightbox() {
    if (!lb) return;
    lb.classList.remove("open");
    lb.setAttribute("aria-hidden", "true");
    lbImg.src = "";
  }
  document.querySelectorAll(".zoomable-img").forEach((img) => {
    img.addEventListener("click", () => {
      if (!lb) return;
      lbImg.src = img.src;
      lbCap.textContent = img.dataset.caption || img.alt || "";
      lbRaw.href = img.src;
      lb.classList.add("open");
      lb.setAttribute("aria-hidden", "false");
    });
  });
  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lb) lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLightbox(); });

  /* ==================== BOOT ALL VIEWS ==================== */
  renderMmuMap("partC");
  initCharts();
  initCs5186Charts();
  setIsoView("both");
  initLiveChart();
  syncStreamAddrBar(liveUrlInput.value);
  if (IS_STATIC) {
    renderStaticLiveFallback();
    liveImg.addEventListener("click", () => {
      if (!lb) return;
      lbImg.src = liveImg.src;
      lbCap.textContent = liveImg.dataset.caption || "";
      lbRaw.href = liveImg.src;
      lb.classList.add("open");
      lb.setAttribute("aria-hidden", "false");
    });
  } else {
    startLiveStream();
    setInterval(pollLiveStatus, 600);
  }
  renderTimelineAndPitfalls("全部");
  renderDipSimulator();
  renderZoneStack("blue");
  initLogs();
  const initHash = window.location.hash.replace(/^#/, "");
  if (initHash) switchTab(initHash, false);
})();
