# FoldScope · 蛋白质序列、结构与功能交互探索平台

**SRC 的 SH2 结构域位于序列的第 151–248 位。这 98 个氨基酸在三维模型中位于哪里，又折成了什么形状？**

FoldScope 是面向生物信息学初学者和教师的课程项目。点一下 SH2 注释，三维视图就会聚焦对应区域，序列与置信度曲线同步标出这段范围。学生可以从一个编号追到具体的折叠位置，教师也可以用同一段结构演示飘带、原子连接和分子表面的区别。

[![FoldScope 深色首页。肌红蛋白悬浮在水面光影里，点击封面获取宣传片](docs/media/home.webp)](https://raw.githubusercontent.com/Carl159159/FoldScope/main/docs/media/foldscope.mp4)

**[观看或下载 100 秒宣传片](https://raw.githubusercontent.com/Carl159159/FoldScope/main/docs/media/foldscope.mp4)** · [中文字幕](docs/media/foldscope.zh.srt) · [本地启动](#本地启动) · [结构实验室](#结构实验室) · [页面导览](#页面导览) · [开发与部署](#开发与部署)

| UniProt 人类已审校条目 | 离线预测结构 | 入门课程 | 精选动态 |
| :---: | :---: | :---: | :---: |
| **3,555** | **100** | **6** | **14** |

## 先看一次完整操作

想跟着视频操作，可以从 **00:34** 看模型旋转与视图切换，从 **00:48** 看 SRC 定位，从 **01:06** 看 p53 置信度，或从 **01:20** 看课程如何进入实验室。

![点击 SH2，三维模型聚焦，序列与曲线高亮。随后切换到蛋白激酶结构域和无序区](docs/media/src-linkage.webp)

1. 在 **蛋白质图鉴** 搜索 `SRC` 或 `P12931`，打开词条，点击结构图进入实验室。
2. 在右侧 **功能注释** 中点 **SH2**。模型自动聚焦，浅杏色标出选区，底部序列滚动到相应字母，曲线标出同一区间。
3. 再点 **Protein kinase** 和 **Disordered**，比较空间位置、选区长度与平均预测置信度。切到 **区域分析** 可以核对下表。

| UniProt 注释 | 序列区间（含两端） | 残基数 | 平均 pLDDT |
| --- | ---: | ---: | ---: |
| SH2 结构域 | 151–248 | 98 | 93.59 |
| Protein kinase · 蛋白激酶结构域 | 270–523 | 254 | 92.97 |
| Disordered · 无序区注释 | 1–53 | 53 | 39.63 |

数据来自仓库中的 [SRC 样本](public/data/P12931.json)。无序区标签取自 UniProt，分值取自 AlphaFold 模型。仅凭低分不能断定一段序列无序。

[查看无标注的实验室原图](docs/media/sh2.webp) · [查看 UniProt 原始注释](https://www.uniprot.org/uniprotkb/P12931/entry) · [查看 AlphaFold 模型](https://alphafold.ebi.ac.uk/entry/P12931)

> 宣传片与动图使用网站实际组件和数据。指针、点击光圈和指引线为后期标注。开场折叠是教学示意，分子特写单独渲染。仓库视频为 720p、30 fps，约 31 MB，含云健合成旁白与画面字幕。若浏览器直接下载，请在本地播放器打开 [MP4 文件](docs/media/foldscope.mp4)。

## 本地启动

需要 **Node.js 24、npm** 和支持 WebGL 的现代浏览器。首次安装依赖需要网络。在终端执行以下命令。

```bash
git clone https://github.com/Carl159159/FoldScope.git
cd FoldScope
npm ci
npm run build
npm start
```

打开 [本地首页](http://127.0.0.1:5180/)，保持终端运行。按 `Ctrl+C` 停止服务。Windows 上完成首次安装和构建后，也可以双击 [启动FoldScope.cmd](启动FoldScope.cmd)。本地演示可使用默认配置，公开部署见下方说明。

启动服务后，无需注册即可打开下表的案例。链接使用默认地址 `127.0.0.1:5180`。如果站点部署在其他主机，请将链接中的主机和端口替换为相应地址。

| 想弄清的问题 | 打开案例 | 试一试 |
| --- | --- | --- |
| 怎样把一个编号映射到模型？ | [肌红蛋白 · His94](http://127.0.0.1:5180/explore?id=P02144&start=94&end=94&color=confidence) | 观察第 94 位组氨酸，核对右侧的结合位点注释。单体预测模型不含血红素。 |
| 一段连续的序列折成什么形状？ | [肌红蛋白 · 第 20–40 位](http://127.0.0.1:5180/explore?id=P02144&start=20&end=40&color=confidence&task=protein) | 把飘带切换为球棍细节，在区域分析中核对 21 个残基、平均 pLDDT 98.14。 |
| 如何复现片中的结构域定位？ | [SRC · SH2](http://127.0.0.1:5180/explore?id=P12931&start=151&end=248&color=domains) | 切换到激酶结构域，再用「完整结构」查看两个区域在模型中的位置。 |
| 模型的哪些部分更有把握？ | [p53 · 第 100–290 位](http://127.0.0.1:5180/explore?id=P04637&start=100&end=290&color=confidence&task=plddt) | 恢复完整结构，比较核心与两端的分值。开启聚焦，把阈值从 70 调到 90。 |

<details>
<summary>给同学分享指定蛋白质和选区</summary>

实验室地址支持 `id`（UniProt ID）、`start` 与 `end`（从 1 起算，包含终点），以及 `color`（`confidence`、`domains` 或 `uniform`）。例如，下面的地址会直接打开 SRC 的激酶结构域，并按功能结构域着色。

```text
/explore?id=P12931&start=270&end=523&color=domains
```

改动选区后，点模型左侧的链环图标或「区域分析」底部的「复制观察链接」。链接根据此刻已确认的选区生成，地址栏保留进入时的地址。浏览器限制自动复制时，可在弹窗里手动复制。

链接还能记录显示方式 `mode`、聚焦阈值 `threshold`（50–95）、分析面板 `tab=analysis` 和对照区间 `refStart`、`refEnd`。重新打开时会自动聚焦选区。手动旋转角度和缩放比例不随链接保存。本机链接要求接收方同样运行 FoldScope，跨设备使用时请换成双方都能访问的站点地址。

</details>

## 结构实验室

### 同一个分子，三种观察尺度

| 飘带 | 球棍细节 | 分子表面 |
| :---: | :---: | :---: |
| ![肌红蛋白的主链折叠与螺旋](docs/media/ribbon.webp) | ![球棍模式中展开的原子连接细节](docs/media/sticks.webp) | ![肌红蛋白的分子表面轮廓](docs/media/surface.webp) |
| 追踪主链，观察螺旋的走向 | 先选区间，再看局部原子连接 | 从外侧观察轮廓和凹凸 |

显示方式与**着色**可以分别调整。选择「预测置信度」查看局部分值，选择「功能结构域」区分注释区域，或用「极光青」统一颜色，专注观察形状。选区以浅杏色突出显示。

### 怎么操作

| 操作 | 做法与反馈 |
| --- | --- |
| 旋转、缩放与复位 | 拖动旋转，滚轮缩放。将焦点移到三维画布后，也可用方向键旋转、`+` / `-` 缩放。左侧工具可自动旋转、暂停或重置视角。 |
| 从模型找序列 | 点击模型中的残基，下方序列和曲线会标出位置，右侧统计随选择更新。 |
| 从序列找模型 | 悬停字母看编号与分值，点击字母定位。先点起点，按住 `Shift` 点击终点可选中整段。也可在「区域分析」输入起止编号并点「定位区间」。 |
| 两点选区 | 点「两点选区」，在序列或置信度曲线上依次点两个端点，顺序不限。点第一下时保留原选区，点第二下才聚焦。按 `Esc` 放弃。手机上可点「查看模型」回到三维视图。 |
| 键盘选区 | 用 `Tab` 进入序列，方向键移动，`Home` 和 `End` 到首尾。`Enter` 定位，`Shift + Enter` 从原起点扩选。序列每行的字母数随可用宽度调整。 |
| 从曲线找残基 | 沿曲线移动指针，预览残基名称、位置和 pLDDT。点击曲线即可聚焦相应残基。 |
| 从注释找结构 | 点击结构域、功能区域、活性位点或结合位点。视角自动聚焦并切换到功能结构域着色。可选项随蛋白质的注释而变。 |
| 沿链漫游 | 从第 1 位开始，按主链 Cα 的顺序逐个追踪残基，查看位置和分值。可以暂停、拖动进度条、继续，或点「定位」停在某一位。 |
| 引导探索 | 按「整体折叠 → 功能区域 → 结构不确定性」三步认识模型。适合第一次使用或课堂讲解。 |
| 扩大观察空间 | 两侧栏可分别收起。「专注模式」同时收起两栏，画布右上角可进入全屏。 |
| 切换样本 | 左侧搜索 SRC、MB、TP53 三个精选样本。点「浏览全部蛋白质」进入完整图鉴。 |

### 从观察到记录

**试一次区域对照**　打开 [SRC 的 SH2 与激酶结构域](http://127.0.0.1:5180/explore?id=P12931&start=151&end=248&color=domains&refStart=270&refEnd=523&tab=analysis)。在「区域分析」中，短条表示两段在全链中的位置。点「交换选区」，让镜头转向另一段。差值取当前区域的平均 pLDDT 减去对照区域的平均 pLDDT，按原始分值计算后再四舍五入。它反映预测置信度的差异，不能用来推断活性强弱。

![结构实验室中同时查看 SRC 的两个区间、平均置信度和差值](docs/media/region-comparison.jpg)

自行比较时，选好第一段，点「将选区设为对照」，再选择第二段，或清除选择与全链比较。切换蛋白质后会清空对照。导出 JSON 时，`comparison` 会附上对照范围、平均分和差值。

| 沿链漫游 | 区域分析 |
| :---: | :---: |
| ![肌红蛋白的主链标记、进度条和序列游标](docs/media/trace.webp) | ![第 20–40 位选区的残基计数、置信度和氨基酸组成](docs/media/analysis.webp) |

- **结构洞察** 显示当前选区的平均 pLDDT 和分值 ≥70 的残基占比。「区域分析」另列出残基数、低于 50 的比例和占比最高的五种氨基酸。
- **导出三维截图** 将当前模型视图保存为 PNG。**导出区域分析 JSON** 保存基因名、UniProt ID、区间、残基数、平均分、低分比例和来源，方便课后复核。JSON 中的 `fractionPLDDTBelow50` 为 0–1 的比例。
- **清除选择** 或 **完整结构** 可返回全链视图。没有选区时，统计和 JSON 报告覆盖整个蛋白质。若要保存某段的报告，先确认右侧显示的「当前区间」。

### 为什么要看预测置信度

| p53 · 完整结构 | p53 · 高置信度区域聚焦 |
| :---: | :---: |
| ![完整 p53 链与下方的逐残基置信度曲线](docs/media/full.webp) | ![阈值设为 90 后，低于阈值的片段被淡化](docs/media/focus.webp) |

在 [p53 样本](public/data/P04637.json) 的 393 个残基中，235 个的 pLDDT ≥70，207 个的 pLDDT ≥90。点击「高置信度区域聚焦」后，滑块可在 **50–95** 之间调整。观察蓝色核心与两侧较低分片段的变化，再沿曲线查看具体数值。

**阈值控制画面，选区控制统计。** 开启聚焦会清除原选区并切回置信度着色。低于阈值的部分淡出，仍保留空间参照。之后手动选中的片段会保持高亮。即使滑块设为 90，右侧「≥70 残基占比」仍按 70 计算。

pLDDT 反映单个残基附近的结构预测置信度。它无法单独说明功能强弱、致病概率或两个结构域的相对位置是否可靠。

## 页面导览

### 首页 · 从一个问题进入实验室

桌面开场时，「折叠之间，生命成形」分成四组文字，围绕中央的肌红蛋白依次出现。上滑后，同一个模型移到右侧，左侧展开第一个问题「肌肉如何储存氧气？」。「如何」竖排在「肌肉」旁，下一行错开排列。手机竖屏时，问题排在模型上方，方便单手点选结构。

| 深海 · 分子故事 | 冰川 · 分子故事 |
| :---: | :---: |
| ![深色首页的肌红蛋白故事和样本切换控件](docs/media/story.webp) | ![浅色首页的横竖排标题与三维肌红蛋白](docs/media/light.webp) |

开场结束后画面定格，向下滚动、在触屏上滑或点「上滑探索」进入分子故事。也可以按 `↓`、`Page Down`、空格、`Enter` 或 `Esc`。在站内返回首页时可直接继续浏览，点「重播」重新观看开场。

- 指针移动时，标题的光泽与水面光影跟随变化。点击标题会触发沿分子链传递的光波，点击三维模型直接进入该蛋白质的实验室。
- 使用左右切换控件在肌红蛋白、p53 和 Src 激酶间切换。首页会标明当前蛋白质编号和展示范围。首页采用艺术配色，进入实验室后可切换为预测置信度着色。
- 开场可以暂停、继续或直接跳过。开启「减少动效」后，标题和模型直接就位，仍可切换样本、进入实验室。
- 向下浏览时，点整块「生信入门」图文即可阅读蛋白质课程，也可以打开全部课程或前沿动态。

**结构初探** 把肌红蛋白第 20–40 位的序列和三维飘带放在一起。悬停预览，点按选定，或用方向键移动。光点跟随对应的 Cα 坐标，左侧给出残基缩写、编号与 pLDDT。点模型进入实验室，直接观察这一位。琥珀色只标记展示片段，不能用来判断置信度。

![肌红蛋白的序列、残基位置和预测置信度联动](docs/media/sequence-preview.jpg)

### 蛋白质图鉴 · 从检索到核对证据

| 图鉴与筛选 | SRC 词条与三维入口 |
| :---: | :---: |
| ![图鉴中的离线筛选、关键词搜索和不同类型的蛋白质封面](docs/media/atlas.webp) | ![SRC 词条的导读、物种、序列长度和可点击的结构投影](docs/media/entry.webp) |

1. 按 `/` 聚焦搜索框，输入中文名、英文名、基因名或 UniProt ID，如 `胰岛素` 或 `P01308`。只有一条结果时按回车直接打开，多条时定位到首条，按 `Esc` 清空关键词。还可从四个示例直接进入词条。
2. 打开「筛选」，勾选多个功能类别后点「确定」。命中任一所选类别即可，再叠加关键词和离线条件。地址栏保留筛选与页码，便于返回或分享。
3. 指针在卡片上移动时，封面会随之转动。点击整张卡片阅读导读、细胞位置、功能注释与关键词释义，展开完整氨基酸序列，对照常见氨基酸组成。点结构预览进入实验室，或点词条中的功能区域直接定位片段。收藏按钮独立操作。
4. 有实验结构索引的条目提供 RCSB PDB 入口，可联网按链查看实验结构并回到原始条目。图鉴下方还可展开「在 UniProt 中继续在线检索」。
5. 切换图鉴与列表，或开启「仅看离线 3D」。可逐个移除筛选条件，无结果时可保留关键词再扩大范围。

**如何读封面？** 有离线模型的条目展示由 Cα 坐标生成的结构投影。其余条目的花瓣图表示氨基酸组成，花瓣越长代表占比越高。花瓣图不包含三维坐标，进入实验室时会尝试在线加载模型。

### 生信入门 · 带着观察任务阅读

目录中的「继续阅读」回到上次停留的小节。读完后可在章节末尾标记已读，也可撤销。六章进度和阅读位置只保存在当前浏览器。手机上可用吸顶目录切换正文、观察任务与术语。

| 章节预览 | 带着选区打开实验室 |
| :---: | :---: |
| ![生信入门的六章目录和当前章节封面](docs/media/learn.webp) | ![课程跳转后，实验室自动高亮肌红蛋白第 20–40 位](docs/media/task.webp) |

悬停章节标题、用键盘聚焦或切换预览箭头，封面会随章节改变。文章内可以用目录跳转，在「术语速查」阅读释义，再点「观察案例」或「开始观察」。实验室自动载入蛋白质、区间和置信度着色，顶部保留「返回课程」。

| 章节 | 动手任务 |
| --- | --- |
| 基因与 DNA | 对照肌红蛋白 1–20 位，区分核酸字母与氨基酸单字母代码。 |
| 蛋白质 | 观察肌红蛋白 20–40 位，用飘带和球棍描述同一段结构。 |
| 测序 | 完成读段流程选择题，再观察肌红蛋白序列。练习聚焦概念，不模拟测序过程。 |
| 序列比对 | 在教学短序列中找出缺口和替换，再到 SRC 270–290 位练习按编号定位。 |
| 生物数据库 | 用肌红蛋白 2–148 位对照 UniProt 注释、AlphaFold 模型与 PDB 实验结构的来源。 |
| 预测置信度 | 从 p53 100–290 位开始，恢复全链，比较核心与末端。配图使用同一模型的 Cα 投影。 |

### 前沿动态与个人空间

| 前沿动态 | 移动端首页 |
| :---: | :---: |
| <img src="docs/media/news.webp" width="630" alt="前沿动态的主题、年份筛选和重点文章"> | <img src="docs/media/mobile.webp" width="163" alt="手机竖屏下的首页布局"> |

- **前沿动态** 支持按主题和年份筛选、分页与重置。进入文章可查看配图署名、原文日期和来源，打开「关联蛋白质」词条或三维模型。关联案例用于延伸教学，未必是原研究对象。
- **图片阅读** 在课程与动态中点「查看大图」。使用 `+` / `-` 在 100% 至 400% 间缩放，按 `0` 恢复适应窗口，按 `Esc` 关闭。
- **个人中心** 登录后可以编辑昵称和简介，管理蛋白质收藏、词条浏览历史与动态标记，移除记录或返回原页面。账户数据由当前部署实例保存。
- **设置** 可切换深海与冰川主题、银海光影与素白网格、青绿 / 蓝色 / 蓝紫强调色、紧凑阅读和减少动效。网格采用浅色，切回深色会恢复光影。偏好保留在当前浏览器，登录后可同步。语言切换覆盖导航与用户菜单，科普正文保留中文。

## 数据来源与科学边界

[词库快照](content/library/manifest.json) 采集于 2026-11-09，包含 195 个中文名称和 36 篇专门整理的中文功能导读。图鉴采用站内阅读分类。前沿动态由人工选编，配图与原文来源见 [动态索引](content/news.json)。

| 数据来源 | 在 FoldScope 中的用途 |
| --- | --- |
| [UniProt / Swiss-Prot](https://www.uniprot.org/) · [CC BY 4.0](https://www.uniprot.org/help/license) | 序列、编号、功能注释与证据入口。 |
| [AlphaFold DB](https://alphafold.ebi.ac.uk/) · [离线模型清单](content/library/models.json) | 单链预测坐标与逐残基 pLDDT。离线 100 个模型已包含三个教学样本。 |
| [RCSB PDB](https://www.rcsb.org/) | 单独查看按链展示的实验结构。实验结构的 B-factor 不能按 AlphaFold 的 pLDDT 解读。 |

完成安装和构建后，即使外网断开，本地服务仍可提供词库、离线模型、课程与动态配图。未缓存的模型、在线检索和实验结构需要相应上游服务。模型载入失败时可以重试，或回到三个内置样本。

结构实验室按序列身份和残基编号校验预测模型。复杂异构体、超长模型分片和成熟链映射尚未覆盖。单链预测可能缺少配体、翻译后修饰和复合体伙伴。平台供课程与科普使用，不能用于个体医疗判断。

## 开发与部署

**字体与显示**　开场优先使用思源宋体，分子故事标题使用阿里妈妈数黑体。界面正文使用 OPPOSans 中等字重，导航和操作项加粗，部分标题使用思源黑体或 HarmonyOS Sans SC。页面从本机读取可用字体，仓库不包含这些字体文件。无需额外安装即可运行，缺少对应字体时，字形和换行可能与截图略有差异。

前端使用 React 19、TypeScript、Vite 6 和 Three.js。实验室使用 [3Dmol.js](https://3dmol.org/)（[BSD-3-Clause 许可](public/vendor/3Dmol-LICENSE.txt)）。后端使用 Node.js 24、Express 5 与 better-sqlite3。UniProt、AlphaFold DB 和 RCSB 的在线数据请求经后端处理。

<details>
<summary><strong>代码与数据目录</strong></summary>

| 路径 | 职责 |
| --- | --- |
| [src/main.tsx](src/main.tsx) · [Layout.tsx](src/components/Layout.tsx) | 页面路由、主导航与页脚 |
| [Opening.tsx](src/components/Opening.tsx) · [SilverTitle.tsx](src/components/SilverTitle.tsx) · [TidalModel.tsx](src/components/TidalModel.tsx) | 开场过渡、分组标题、光波交互和首页三维模型 |
| [molecular-title.css](src/molecular-title.css) · [typography.css](src/typography.css) | 首页横竖排版、移动端适配、全站字重和本地字体回退 |
| [Explorer.tsx](src/pages/Explorer.tsx) · [useMolecule.ts](src/components/useMolecule.ts) | 实验室控件、三维渲染、选择联动与导出 |
| [ProteinLibrary.tsx](src/pages/ProteinLibrary.tsx) · [ProteinKnowledge.tsx](src/components/ProteinKnowledge.tsx) | 图鉴搜索、蛋白质词条内容与结构域入口 |
| [Reading.tsx](src/pages/Reading.tsx) · [LearningTask.tsx](src/components/LearningTask.tsx) · [NewsConnections.tsx](src/components/NewsConnections.tsx) | 课程、观察任务与动态关联案例 |
| [src/lib](src/lib) · [src/pages](src/pages) | API 客户端、会话、语言、个人中心和设置 |
| [server/index.mjs](server/index.mjs) · [server/library.mjs](server/library.mjs) · [server/library-core.mjs](server/library-core.mjs) | API、鉴权、缓存、SQLite 索引、模型校验与构建托管 |
| [content](content) · [content/library](content/library) | 课程、精选词条、中文导读、动态和词库快照 |
| [public/data](public/data) · [server/library-models](server/library-models) | 三个教学样本与其余 97 个 PDB 文件 |
| [public/art](public/art) · [docs/media](docs/media) | 站内插图、图鉴封面、README 截图、宣传片与字幕 |
| [scripts](scripts) · [deploy](deploy) | 数据维护、验证脚本、systemd 与 Nginx 示例 |

</details>

<details>
<summary><strong>本地开发与验证</strong></summary>

项目使用 Node.js 24，已在 v24.18.0 上验证。`better-sqlite3` 含原生依赖，请在目标平台执行 `npm ci`。开发时先停掉占用 5180 端口的演示服务，再在项目根目录启动两个终端。如需自定义端口等参数，按 [环境变量示例](server/.env.example) 新建 `server/.env`，保留已有配置。

```bash
# 终端一，启动后端
npm run dev:server
```

```bash
# 终端二，启动 Vite
npm run dev
```

默认访问 [Vite 开发站](http://127.0.0.1:5173/)，`/api` 转发到 5180。构建后用 `npm start` 启动，后端会托管 `dist` 并支持刷新深链接。旧脚本 `scripts/serve.mjs` 仅提供静态文件，缺少账户与代理服务。

| 命令 | 检查范围与前提 |
| --- | --- |
| `npm test` | 三个内置样本的残基、编号、坐标、置信度、注释区间和 PDB 中的 Cα 数量。 |
| `npm run test:api` | 在 5181 端口启动独立服务，使用 `qa/integration.sqlite` 检查登录、资料、偏好、账户隔离和重启持久化。 |
| `npm run test:library` | 先启动 5180 服务，核对词库、100 个离线模型、封面类型、动态来源、分页、筛选和胰岛素结构。 |
| `npm run test:discovery` | 在本地站点和 Edge 中验证标题阅读顺序、竖排布局、模型点击区域、首页预览到实验室的跳转、快速搜索、移动导航、续读和已读撤销。 |
| `npm run test:observation` | 检查反向选区、取消、区间对照、JSON 导出、观察链接恢复、模拟剪贴板受限及窄屏排版。 |
| `npm run test:browser` · `npm run test:users` | 启动 5180 服务并安装 Microsoft Edge 后，检查页面、登录、收藏、历史和偏好。 |
| `npm run test:3d` · `npm run test:design` · `npm run test:interaction` | 同样需要本地站点与 Edge。覆盖三维选择、着色、表面、导出、交互与不同宽度的布局。 |

浏览器测试在无界面 Edge 中运行。`qa/` 保存本地产物，不随仓库分发。数据校验覆盖全部 100 个模型，浏览器渲染回归只覆盖部分样本，未逐个手动查看全部模型。

如果 Windows 安全软件拦截 esbuild 的临时文件，可在 PowerShell 中临时指定项目内目录。

```powershell
New-Item -ItemType Directory -Force .tmp
$env:TEMP = Join-Path (Get-Location) '.tmp'
$env:TMP = $env:TEMP
npm run build
```

</details>

<details>
<summary><strong>环境变量与缓存</strong></summary>

| 变量 | 默认 | 用途 |
|---|---|---|
| PORT | 5180 | HTTP 端口 |
| HOST | 127.0.0.1 | 监听地址，默认供本机或 Nginx 反向代理访问 |
| NODE_ENV | development | 生产设 production |
| JWT_SECRET | 开发自动生成并保存在本实例数据库 | 生产必须设置至少 32 字符随机值 |
| DATABASE_PATH | server/storage/foldscope.sqlite | 可设绝对路径，相对路径基于启动工作目录 |
| UPSTREAM_TIMEOUT_MS | 12000 | 单次上游请求超时 |
| CACHE_TTL_SECONDS | 86400 | 响应缓存有效期 |

缓存位于 SQLite。有效缓存直接复用，上游失败时可使用过期缓存。相同的并发请求合并处理，最多保留 96 个外部响应条目，单个响应最大 15MB。模型首次载入可能顺序请求多个上游接口。前端模型请求总超时 45 秒。100 个离线模型优先从本地读取，不受外部响应缓存的 96 条上限影响。

</details>

<details>
<summary><strong>API 概览</strong></summary>

| 请求 | 用途 |
| --- | --- |
| `POST /api/auth/register` | email、password（8–128 位）、name |
| `POST /api/auth/login` | 返回 JWT 与公开用户资料。JWT 有效期 7 天 |
| `GET / PATCH /api/me`、`PUT /api/me/preferences` | 查看或修改资料、更新偏好 |
| `GET /api/me/items`、`PUT / DELETE /api/me/items/:kind/:id` | `kind` 可取 `favorite`、`history` 或 `bookmark`。历史最多 100 条 |
| `GET /api/library/stats` | 词库总量、模型数量、分类与采集时间 |
| `GET /api/library` | 用 `q` 搜索、`categories` 多选分类、`modeled=true` 只查离线结构。`page` 指定页码，`size` 最大为 48。多分类取并集，再与其他条件取交集 |
| `GET /api/library/:accession` | 完整快照与科普导读 |
| `GET /api/proteins?q=insulin&category=metabolism` | 人类已审校条目检索 |
| `GET /api/proteins/:accession` | 归一化序列和注释 |
| `GET /api/proteins/:accession/model` | AlphaFold PDB 与逐残基信息。外部模型必须通过 canonical 序列及编号一致性检查 |
| `GET /api/rcsb/:pdbId`、`GET /api/rcsb/:pdbId/structure` | 实验结构元数据与 PDB |
| `GET /api/health` | 进程存活状态 |

本地词库请求示例为 `/api/library?q=胰岛素&categories=metabolism,signal&modeled=true&page=1&size=12`。

鉴权 API 使用 `Authorization: Bearer TOKEN`。密码用 bcrypt 哈希。代理只允许固定数据源与有效 ID，无任意 URL 转发。包含请求体限制、登录限速与基本安全响应头。JWT 保存在浏览器本地，公开部署必须使用 HTTPS。

</details>

<details>
<summary><strong>阿里云 ECS 部署示例 · Ubuntu / Debian</strong></summary>

部署示例见 [systemd 服务](deploy/foldscope.service) 和 [Nginx 配置](deploy/nginx.conf)。请替换域名、证书和 Node.js 路径。

1. 在阿里云安全组开放 80/443。SSH 端口按你的管理方式限制。Node 后端端口 5180 只监听本机，不必对公网开放。
2. 安装 Node.js 24 LTS、npm、Nginx。若 better-sqlite3 无可用预编译包，安装 python3、make、g++ 后再 npm ci。
3. 创建运行账户和目录。

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin foldscope
sudo mkdir -p /opt/foldscope
sudo chown foldscope:foldscope /opt/foldscope
```

4. 将仓库源码上传到 `/opt/foldscope`，包含根目录的构建配置、`content/library`、`public` 和 `server/library-models`。排除 `node_modules`、`server/storage`、`server/.env`、`qa` 与 `.tmp`。
5. 在目标机项目根目录安装依赖并构建。

```bash
cd /opt/foldscope
sudo -u foldscope npm ci
sudo -u foldscope npm run build
sudo -u foldscope cp -n server/.env.example server/.env
openssl rand -hex 48
```

将上条生成的值填入 server/.env 的 JWT_SECRET，并设 NODE_ENV=production、HOST=127.0.0.1、PORT=5180。数据库可保留默认路径。使用 chmod 600 保护 .env，由 foldscope 用户持有。

6. 将 deploy/foldscope.service 放入 /etc/systemd/system/，确认 Node 可执行路径与实际安装一致。

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now foldscope
sudo systemctl status foldscope
curl http://127.0.0.1:5180/api/health
```

7. 将 deploy/nginx.conf 的 server 块放入 Nginx 配置目录，修改 server_name 为实际域名，检查后重载。使用受信任 CA 证书启用 443 TLS，并把 80 跳转到 HTTPS（可使用 certbot 的 Nginx 集成）。默认 CSP 适用于 HTTPS 部署，勿在公开明文 HTTP 下交付登录功能。

```bash
sudo nginx -t
sudo systemctl reload nginx
```

8. 访问首页，刷新 `/learn/dna`，注册登录并收藏一个蛋白质。重启服务后检查收藏是否保留，测试 `/explore` 与在线检索。出站网络须允许 UniProt、alphafold.ebi.ac.uk、data.rcsb.org、files.rcsb.org 的 HTTPS。

更新前先备份数据库，再上传源码，npm ci、npm run build、systemctl restart foldscope。备份 SQLite 时应使用 SQLite backup 命令或停服务后一起备份数据库，勿只复制运行中 WAL 模式的主文件。不要在更新时覆盖 server/storage 或 .env。

</details>

<details>
<summary><strong>课程、词库与配图维护</strong></summary>

修改 [入门课程](content/articles.json)、[精选条目](content/curated.json)、[中文导读](content/major-proteins.json) 或 [前沿动态](content/news.json) 后，运行 `npm run build` 并重启服务。动态的 `date` 是原文发布日期，`editedAt` 为本站编辑日期。部分词条通过 GeneWiki 交叉引用提供百科链接，视频检索入口与原始注释分开展示。

更新词库和配图时按需运行以下命令。数据采集需要网络，本地启动不需要重新下载快照。

```powershell
# 默认取 3,500 个基础条目并补充主要蛋白质，已有快照会续用
npm run data:library
# 补至 100 个通过序列/编号/坐标/置信度检查的模型，生成全部轻量 SVG 封面
npm run data:models
# 对手工维护的 14 个已选原文页面，重新获取元数据与配图
npm run data:news
npm run build
# 重启 npm start，更新 SQLite 词库索引
```

扩大基础快照时可设置 `LIBRARY_LIMIT`（PowerShell 示例为 `$env:LIBRARY_LIMIT='5000'`），然后运行 data:library、data:models。脚本从 UniProt 分页批量获取，带超时、重试和续用。它不会下载同等数量的三维结构。

单独重建三个教学样本的飘带封面时，先启动本地服务并安装 Edge，再运行 `npm run art:covers`。脚本使用内置 PDB 和本地 3Dmol，来源记录见 [sources.json](public/art/proteins/sources.json)。重新构建后即可查看。

</details>
