# 生命长河 · River of Life

**有羽毛，就和今天的鸟一样吗？** 旋转始祖鸟化石，核对羽毛、牙齿和长骨尾的资料，再写下你能支持的结论。生命长河是一座面向小学高年级、初中学生与教师的浏览器科普馆。八个纪元、48 个生命档案和 144 道练习题串起约 35 亿年的展览。

[在线体验](https://runner-cpu.github.io/River-of-Life/) · [15 分钟课堂活动](docs/competition/teaching-and-evaluation.md) · [32 页项目介绍](docs/project-introduction.pdf) · [纠错与贡献](CONTRIBUTING.md)

**2026-12-13 已上线** · 免安装、免注册。可直接打开[沧龙只读档案](https://runner-cpu.github.io/River-of-Life/#species/mosasaurus)、[始祖鸟证据探究](https://runner-cpu.github.io/River-of-Life/#inquiry/feathers-and-evidence)或[演化实验室](https://runner-cpu.github.io/River-of-Life/#lab)。[发布工作流](https://github.com/runner-cpu/River-of-Life/actions/runs/49121442466)通过，已[逐文件核对线上站点](evidence/publication-verification-2026-12-13.json)。

![生命长河首页，可从前寒武纪展景点击六个生命名称，也可跨纪元打开三个重点档案](evidence/audit-2026-12-13/journey-1440.png)

## 从一个问题开始

| 想做什么 | 在展馆试一试 | 可以带走什么 |
| --- | --- | --- |
| 找到沧龙 | 在图鉴输入 `白垩纪 海洋 捕食`，打开唯一命中的档案，查看类群和来源 | 指向该展品的只读链接 |
| 讨论始祖鸟 | 首页选「3 分钟证据探究」，记录判断、给证据归类，再解释一个新情境 | 可打印的个人记录和供同主题讨论的 JSON |
| 看一次实验能否重复 | 实验室中预测、运行 30 代对照，再点「比较 10 次结果」 | 一对实验的逐代 CSV，以及十对实验的终点 CSV |

知识挑战会按日期和题号调整选项位置。选错时，144 条复核提示分别说明对应的错误说法该回到哪里查证。题库中正确项唯一最长的题由 120 道降至 29 道，见[前后比较](evidence/audit-2026-12-13/quiz-comparison.json)。题目难度与教学效果还需要实际试测。

## 验证与资料

- [36 维综合审计与改进](docs/audits/2026-12-13-comprehensive-improvement.md)涵盖四个同类项目、取舍依据、复核步骤、界面截图和待验证项。
- [12 月验收摘要](evidence/audit-2026-12-13/validation.json)记录 265 项单元测试及 103 项生产 Chromium 回归通过。[Firefox 和 WebKit](evidence/audit-2026-12-13/browser-smoke.json)各通过 5 项补充抽查。
- [详细介绍](docs/project-introduction.md)与 [PDF](docs/project-introduction.pdf)同步至 2026-12-13，含 24 个章节、课堂案例、实验数据、实际画面和技术架构。两份介绍按部署前的验收快照存档，发布状态以[交付记录](docs/delivery-status.md)为准。
- [始祖鸟教师审读单](docs/competition/archaeopteryx-teacher-review.md)可用于逐个问题核对证据和表述。
- [交付状态](docs/delivery-status.md)列出未完成项。已核验 13 个外部三维模型的许可，另有 35 个原创结构示意。原目标至少 24 个合格外部模型，真机 AR、专业审校、课堂试测和参赛成片仍待完成。

2026-11-25 的 `b97206e` 线上 34 个文件与当时 CI 构建逐字节匹配。已有[发布核验](evidence/publication-verification-2026-11-25.json)、[当日 255 项单元和 90 项浏览器测试](evidence/audit-2026-11-25/validation.json)、[十维复核](docs/audits/2026-11-25-improvement-report.md)和[更早的 30 维复核](evidence/comprehensive-refinement.md)可追溯历史版本。

## 启动

已在 Windows / Node.js 24.19.0 验证，建议使用 Node.js 24 LTS。

```sh
npm ci
npm run dev
```

打开终端打印的本地地址（通常为 `http://localhost:5173`；端口被占用时 Vite 会选择其他端口）。无需账户、API key 或后端。不要直接双击 `index.html`。

```sh
npm test                 # 存档、经济与实验室单元测试
npm run build           # 内容、模型、类型检查及生产构建
npx playwright install chromium
npm run test:e2e         # 使用独立测试浏览器验证生产版交互
npm run verify:build     # 记录当前构建哈希和文件预算
npx playwright install firefox webkit  # 可选的补充抽查
npm run test:smoke       # 独立抽查两个引擎，不替换完整 Chromium 报告
npm run preview         # 预览 dist，通常为 http://localhost:4173
```

首次安装 Playwright 浏览器需要网络。生产内容与模型均随项目提供，运行不依赖 CDN；来源链接、操作系统语音和系统 AR 可另需网络。

## 怎么体验

在展馆地址末尾添加 `#species/mosasaurus` 可只读打开沧龙。添加 `#inquiry/feathers-and-evidence`、`#inquiry/sea-and-family` 或 `#inquiry/fins-and-land` 可以从对应问题开始。档案和探究的复制按钮只分享展览地址，不包含记录、答案或网址原有的查询参数。剪贴板不可用时会选中文本供手动复制。跨设备分享需要对方能访问相同版本的站点，`localhost` 只指向接收者自己的电脑。

- 首页「3 分钟证据探究」：选始祖鸟、沧龙或提塔利克鱼，记录判断、观察查证、四类归类、查看关系反馈、解释新情境，最后导出可打印记录。支持文字路线；记录只在本次窗口保留，不自动评分自由文字，归类和解释不写入个人存档；个人成功导出满足条件时可记录零点行为徽章。
- 「演化实验室」下方「同一个起点，两个环境」：先预测，用相同初始种群与随机种子比较 0% 干旱和上方选定环境，查看 30 代曲线、逐代数据并导出 CSV。改变参数后需要重新运行，既有结果不会被悄悄改写。

15 分钟教学方案、3 分钟展示脚本和答辩材料见 [参赛准备](docs/competition/README.md)。活动时长、目标年龄与教师反馈框架尚待真实教学试测，软件测试不代表教学成效。

个人探索路线：

1. 在「演化之旅」点击生物热点或物种卡，打开可旋转展台。第一次发现会免费加入图鉴。
2. 阅读三张档案、观察三种生命、答对三道本章题，见证纪元事件，然后用 150 演化点开启下一章。
3. 从侧栏进入图鉴、化石挖掘、知识挑战或演化实验室。课堂模式可直接预览任何纪元、播放对应高光并导出学习单。
4. 「探索设置」可切换减少动效、投影大字和画面质量，也可导出／导入 JSON 存档。

同一观察、阅读、题目和挖掘只奖励一次。可选收藏会为尚未开启的下一纪元保留 150 点，避免收藏消费导致主线卡住。演示与课堂预览使用独立临时进度。

场景支持拖动、滚轮或双指缩放；键盘可使用热点按钮，场景画布支持左右方向键及 `+` / `-`。挖掘可刮擦，也有逐区清理按钮。`Esc` 关闭弹窗。

手机导航支持键盘焦点循环与 `Esc` 关闭；知识挑战页签支持方向键、`Home` 和 `End`。展台加载失败时会明确切换为原创结构示意，可以点击「重新加载原模型」重试。重新开始探索前会显示确认页，并提供记录备份入口。

八章均有约 10 秒独立三维高光，包括产氧、生命辐射、海洋缺氧、火山、撞击、草地和冰盖等抽象场景。可暂停、跳到总结和重温；减少动态时显示静态关键帧。声音只在开启环境音后播放。时间与形态为教学压缩，不是真实灾变模拟。

## 离线与存档

离线功能仅在 **生产构建** 中启用：运行 `npm run build`、`npm run preview`，打开「探索设置 → 准备离线展馆」，等待成功提示后再断网。首次成功访问会缓存应用代码与知识，完整准备会补齐模型。开发服务器不注册 Service Worker。

新版等待已有页面关闭后激活，并保留最后完整的离线版本；资源变更重新下载校验。离线准备允许单项90秒无进展、全程10分钟，失败可重试；缓存空间不足仍可读取完整旧版。浏览器清理缓存后需要重新准备，外部参考网页、系统语音和AR不保证离线。

如果断网更新需要回退到旧版，页面会显示“旧版离线预览”并说明操作不保存：可以临时浏览、练习和导出，操作不会写入个人存档。恢复联网后可准备新版，关闭旧页面并重新打开。

存档保存在当前站点的 IndexedDB，并以 localStorage 备份。不同浏览器、地址、协议或端口属于不同存档空间。更换设备或部署地址前请导出记录；导入会验证数据关系和奖励账目。浏览器清理站点数据会同时清除存档与缓存。

同一站点同时打开多个窗口时，取得浏览器锁的窗口负责保存，其余窗口明确显示只读快照，仍可浏览、临时答题和导出。关闭写入窗口后，刷新另一个窗口才能接管；不支持Web Locks的浏览器保持只读。导入读取可取消，过期读取不会覆盖之后的进度；重新开始会保留损坏记录的恢复副本。

## 模型与内容

- 8 章，每章 6 个档案；144 道题与对应卡片字段关联。
- 四个 Quaternius CC0 动画模型：迷惑龙、剑龙、霸王龙、三角龙。
- 三个 Smithsonian CC0 扫描：始祖鸟化石板、猛犸骨架、巨齿鲨牙齿。扫描不会作为活体动物放入生态场景。
- 六个 CC BY 4.0 动画复原：奇虾、欧巴宾海蝎、怪诞虫、异齿龙、沧龙、水龙兽；保留原作者与衍生动画作者署名、许可和处理记录。
- 结构示意不计入开放模型数量，不代表经过专家确认的科学复原。颜色、运动、场景尺寸为艺术表达。
- 档案包含物种、属、较大类群和群落；章节汇集代表生命，不断言它们同地同时共存。
- 知识来源以已核对的 C 级百科为主，部分为 B 级博物馆机构；仍须专业人工复核。
- 当前登记 48 条 C 级百科来源与 8 条 B 级机构来源。三组探究及五个寒武纪档案显示具体核对范围。引用机构资料时请查看其支持的字段。

完整来源、许可和转换记录见 [CREDITS.md](CREDITS.md)，开发与功能中的 AI 使用见 [AI_USAGE.md](AI_USAGE.md)。

`model-viewer` 已接入 AR 能力，但需要兼容设备及 HTTPS。桌面显示成功不能替代 Android / iOS 真机验收，也不保证扫描资产的投放尺寸就是活体尺寸。

## 工程结构

| 路径 | 用途 |
| --- | --- |
| `src/content/` | 章节、生命档案、题库 |
| `src/core/` | 类型、存档与经济、教学实验模型、公共交互 |
| `src/scene/` | Three.js 场景、可交互展台、原创结构示意 |
| `src/modes/` | 图鉴卡片、挖掘、挑战、实验室与本地导览 |
| `public/models/` | 发布模型、许可文本与 manifest |
| `scripts/validate-*.ts` | 内容来源与模型预算门禁 |
| `tests/` | 单元与浏览器测试 |
| `evidence/` | 内容、模型、测试和代码复核记录 |
| `docs/competition/` | 作品介绍、教学方案、展示脚本、提交缺口 |
| `output/competition/` | 忽略入库的独立展示包，含站点、可打印说明与验证材料 |

## 复核文档与展示打包

应用运行无需 Python。重新排版 PDF 使用 Windows 字体 `C:/Windows/Fonts/NotoSansSC-VF.ttf` 和 Python 环境中的 `reportlab`、`Pillow`、`fonttools`、`PyMuPDF`。先完成上面的生产构建、完整回归和 `verify:build`。在 `docs/project-introduction.md` 中核实修订日期、构建摘要、数据和截图后再排版。

```sh
python -X utf8 scripts/build-project-document.py
python -X utf8 scripts/verify-project-document.py
```

核对 `output/pdf/life-museum-project-introduction.pdf` 的分页、文字、图表和书签。确认后用 `python -X utf8 scripts/verify-project-document.py --record-reviewed SHA256` 记录该文件，将 `SHA256` 替换为上一步输出中已目视检查的 PDF 摘要。脚本同步仓库 PDF 并写入核验记录。最后运行 `npm run package:competition`，在新生成的 `output/competition/life-museum-…` 目录执行 `node serve.mjs`。站点默认使用本机 4180 端口，评审说明和项目介绍可直接从目录打开。

## 发布

网站已于2026年10月30日发布到GitHub Pages：[runner-cpu.github.io/River-of-Life/](https://runner-cpu.github.io/River-of-Life/)。部署状态可在仓库的[发布工作流](https://github.com/runner-cpu/River-of-Life/actions/workflows/pages.yml)查看。

推送到`main`会自动执行依赖安装、单元测试、内容/模型/类型检查、生产构建和完整浏览器回归；全部成功后发布`dist/`。也可手动运行`Publish museum`。Pages构建方式需选择GitHub Actions；相对资源路径支持仓库子目录。失败运行的验证材料会保留14天，便于定位。

源代码见 [GitHub 仓库](https://github.com/runner-cpu/River-of-Life)。各历史验收报告和展示包仅对应生成时的版本。

设计依据保存在 [docs/design-spec.md](docs/design-spec.md)。当前实现选择与未完成项在 [docs/delivery-status.md](docs/delivery-status.md)，后续可按该清单继续补齐。

## 2026-11-12 交互增强

本轮增强新增纪元与档案关系、证据四类归类及关系反馈、同主题同伴记录只读比较、逐代种群数量点阵、三组结构观察点和两枚零点行为徽章。关系图按年代组织，不代表完整系统发生关系；结构点为近似教学观察点，未做科学解剖标定。

探究解释、归类、同伴原文和实验备注只在本次窗口保留；请及时导出。独立探究JSON与个人Progress存档用途不同。Progress升级为v2并验证迁移旧记录，只持久化个人进度和徽章；课堂、演示、只读与同伴导入保持隔离。徽章只表示本机操作，不代表科学能力或学习效果。

完整操作、文件协议、存储迁移、来源范围与离线限制见[详细项目介绍](docs/project-introduction.md)；测试与构建身份见[交互增强证据](evidence/interaction-enhancement.md)。本轮增强已于2026-11-12发布，线上32个发布资源与本地构建一致，见[发布核验](evidence/publication-verification.json)。模型补足、真机AR、科学审校、课堂研究及正式参赛材料仍待完成。
