# FoldScope 3.0 · 生命信息科普与结构探索

React 19 + TypeScript + Vite 6 前端；Node.js + Express 5 + better-sqlite3 后端。保留原有三维实验室，新增 3,555 个 UniProt 人类已审校词条、100 个离线 AlphaFold 结构、逐条示意封面与 14 条精选动态。

## 本机查看

双击 `启动FoldScope.cmd`，在 Edge / Chrome 打开 http://127.0.0.1:5180 。保持终端运行，Ctrl+C 停止。已有构建与依赖时不需要再次安装。外部网络不可用时，千级词库、100 个本地模型、科普文章和新闻配图仍可使用。SRC / MB / TP53 原始数据保持不变。

## 目录

- `src/main.tsx`：路由入口；`src/components/Layout.tsx`：全站导航与页脚。
- `src/pages/`：首页、入门文章、蛋白质栏目、探索实验室、动态、用户中心、设置与关于。
- `src/components/useMolecule.ts`：两种入口共用的三维加载、渲染、着色与残基选择引擎。
- `src/components/MoleculeViewer.tsx`：详情页三维视图；`src/pages/Explorer.tsx`：完整实验室。
- `src/lib/`：API 客户端、登录与偏好状态。
- `server/index.mjs`：API、JWT、SQLite、外部服务代理和构建托管。
- `server/.env.example`：配置示例；`server/storage/`：运行时数据库，不入库。
- `content/articles.json`：六篇科普；`content/curated.json`：九个精选蛋白质；`content/news.json`：14 条手工维护的动态与图片来源。
- `content/library/`：真实 UniProt 数据快照、模型清单与采集记录；`content/major-proteins.json`：中文名称与导读。
- `server/library-core.mjs`、`server/library.mjs`：数据归一化、模型校验、SQLite 词库检索；`server/library-models/`：新增 97 个 PDB，另 3 个沿用 public/data。
- `public/data/`：保留原始内置数据；`public/vendor/`：本地 3Dmol 引擎与许可证。
- `public/art/`：轻量示意 SVG；`proteins/` 保存三个内置 AlphaFold 模型的真实飘带渲染封面与来源记录。`library/` 保存 3,555 个独立 SVG：100 个真实 Cα 坐标投影，其余为序列驱动的概念示意，均在图片上标识类型。
- `src/design.css`：全站颜色、字号、布局与动效变量；`src/lux.css`：开场场景、增强光影与知识库布局；`Opening.tsx`：独立全屏开场；`SiteMotion.tsx`：条目波纹、延迟跳转和一次性滚动呈现；`src/lib/i18n.ts`：导航语言资源。
- `deploy/`：systemd 与 Nginx 配置示例；`qa/`：检查结果与截图。
- `backup-v1/`：原版主组件与样式备份；`backup-v2/`：本次升级前的前端、后端与内容备份。

## 本地开发

要求 Node.js 24 LTS（本机已验证 v24.18.0）和 npm。better-sqlite3 为原生依赖，应在目标平台安装，不能将 Windows 的 node_modules 复制到 Linux。

```powershell
npm ci
Copy-Item server/.env.example server/.env
npm run dev:server
```

另开终端在项目根目录：

```powershell
npm run dev
```

Vite 默认 http://127.0.0.1:5173 ，`/api` 转发至 http://127.0.0.1:5180 。后端与前端是独立进程。所有 UniProt、AlphaFold、RCSB 调用经后端，浏览器不直接访问上游 API。

构建与生产模式本机演示：

```powershell
npm run build
npm start
```

生产模式后端同时托管 dist，任意页面刷新通过 SPA 回退处理。脚本 `scripts/serve.mjs` 为早期仅静态模式，不提供账户或代理能力；本版统一用 npm start。

## 验证

```powershell
npm test
npm run test:api
# 以下检查需先 npm start，且本机已安装 Microsoft Edge
npm run test:library
npm run test:browser
node scripts/site-user-check.mjs
node scripts/browser-check.mjs
npm run test:design
npm run test:interaction
```

- 数据测试：三个模型全部残基身份、编号、坐标、置信度和注释区间。
- API 测试：独立 5181 端口与 qa/integration.sqlite；注册、重复邮箱、登录、鉴权、资料、偏好、三类条目、用户隔离，以及进程重启后的数据保留。
- 全站测试：公开路由与刷新、首页内容、嵌入式 WebGL、ID 跳转、表面渲染、主题持久化、移动布局。
- 用户测试：浏览器注册、登录、资料修改、收藏、历史、动态标记、设置同步；测试结束清理其创建的测试账户。
- 原版回归：三模型载入、254 残基选择、输入校验、表面、PNG/JSON 导出、完整导览与手机布局。
- 本次视觉交互：320 / 768 / 1024 / 1440px 的 44 组页面布局、全屏开场与 Escape、单次播放与减少动效、多分类确认、即时搜索、分页与刷新、独立收藏、胰岛素模型与深链接、新闻分类/年份/空态、来源图片与主题持久化。
- 词库数据检查：3,555 个唯一 accession 与来源、已审校人类条目、100 个模型的完整序列一致性、3,555 张封面类型、14 条动态配图文件与来源、SQLite 搜索与分页。
- 补充三维：3D 投影点命中与序列联动、曲线选择、Shift 区间、三种着色、球棍/飘带、实际自动旋转、全屏进出。波纹检查使用程序化 DOM 事件，不向三维画布增加交互层。

所有浏览器交互测试使用无界面 Edge、键盘和程序化 DOM 事件，不接管桌面鼠标。qa 结果保留检查边界，不代表真实手机、显卡驱动、负载或大规模蛋白质性能测试。

## 外观与交互

默认深色蓝青光影；设置页可切换浅色、素白网格、强调色和紧凑阅读。选择素白网格会进入浅色；返回深色会恢复蓝青光影。选择立即存入 localStorage，登录时与账户偏好同步。语言资源当前覆盖主导航与用户菜单，科普正文维持中文。

进入首页前的独立全屏开场约 2.9 秒，每个浏览器标签会话只播放一次，Escape 可跳过；系统或设置中减少动效时关闭。3D 自动旋转初始关闭，与首页动画独立控制。整块条目保留原生链接，收藏/标记使用独立按钮，登录后返回原页面。

封面重新生成：先启动本机服务，再运行 `npm run art:covers`；使用内置 PDB 和本地 3Dmol 渲染，不下载新模型。生成后重新构建。来源存于 `public/art/proteins/sources.json`。

Windows 若 esbuild 临时文件被安全软件阻止，可使用项目内临时目录：

```powershell
New-Item -ItemType Directory -Force .tmp
$env:TEMP = Join-Path (Get-Location) '.tmp'
$env:TMP = $env:TEMP
npm run build
```

## 环境变量

| 变量 | 默认 | 用途 |
|---|---|---|
| PORT | 5180 | HTTP 端口 |
| HOST | 127.0.0.1 | 监听地址；推荐由 Nginx 转发 |
| NODE_ENV | development | 生产设 production |
| JWT_SECRET | 开发自动生成并保存在本实例数据库 | 生产必须设置至少 32 字符随机值 |
| DATABASE_PATH | server/storage/foldscope.sqlite | 可设绝对路径；相对路径基于启动工作目录 |
| UPSTREAM_TIMEOUT_MS | 12000 | 单次上游请求超时 |
| CACHE_TTL_SECONDS | 86400 | 响应缓存有效期 |

缓存位于 SQLite；有效缓存直接复用，上游失败可使用过期缓存；并发相同请求合并；最多保留 96 个外部响应条目，单个响应最大 15MB。模型首次载入可能顺序请求多个上游接口。前端模型请求总超时 45 秒。100 个离线模型优先从本地读取，不受外部响应缓存的 96 条上限影响。

## API 概览

- `POST /api/auth/register`：email、password（8–128 位）、name。
- `POST /api/auth/login`：返回 JWT 与公开用户资料；JWT 有效期 7 天。
- `GET/PATCH /api/me`、`PUT /api/me/preferences`。
- `GET /api/me/items`、`PUT/DELETE /api/me/items/:kind/:id`，kind 为 favorite/history/bookmark；历史最多 100 条。
- `GET /api/library/stats`：词库总量、模型数量、分类与采集时间。
- `GET /api/library?q=胰岛素&categories=metabolism,signal&modeled=true&page=1&size=12`：本地词库分页，size 最大 48；多分类为并集，搜索与其他条件为交集。
- `GET /api/library/:accession`：完整快照与科普导读。
- `GET /api/proteins?q=insulin&category=metabolism`：人类已审校条目检索。
- `GET /api/proteins/:accession`：归一化序列和注释。
- `GET /api/proteins/:accession/model`：AlphaFold PDB 与逐残基信息；外部模型必须通过 canonical 序列及编号一致性检查。
- `GET /api/rcsb/:pdbId`、`GET /api/rcsb/:pdbId/structure`：实验结构元数据与 PDB。
- `GET /api/health`：进程存活状态。

鉴权 API 使用 Authorization: Bearer TOKEN。密码用 bcrypt 哈希。代理只允许固定数据源与有效 ID，无任意 URL 转发。包含请求体限制、登录限速与基本安全响应头。JWT 保存在浏览器本地，公开部署必须使用 HTTPS。

## 阿里云 ECS 部署（Ubuntu / Debian 示例）

此仓库提供部署配置，未连接或操作你的云账户。以下命令在你自己的 ECS 上运行，域名与证书替换为实际值。

1. 在阿里云安全组开放 80/443；SSH 端口按你的管理方式限制。Node 后端端口 5180 只监听本机，不必对公网开放。
2. 安装 Node.js 24 LTS、npm、Nginx。若 better-sqlite3 无可用预编译包，安装 python3、make、g++ 后再 npm ci。
3. 创建运行账户和目录：

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin foldscope
sudo mkdir -p /opt/foldscope
sudo chown foldscope:foldscope /opt/foldscope
```

4. 上传源码、content（包括 library）、public（包括 art/library 与 media/news）、package.json、package-lock.json、server（包括 library-models）和部署配置到 /opt/foldscope，排除 node_modules、server/storage、server/.env、qa、.tmp。不要上传本机的用户数据库或开发 JWT 秘钥。
5. 在目标机项目根目录安装与构建：

```bash
cd /opt/foldscope
sudo -u foldscope npm ci
sudo -u foldscope npm run build
sudo -u foldscope cp server/.env.example server/.env
openssl rand -hex 48
```

将上条生成的值填入 server/.env 的 JWT_SECRET，并设 NODE_ENV=production、HOST=127.0.0.1、PORT=5180。数据库可保留默认路径。使用 chmod 600 保护 .env，由 foldscope 用户持有。

6. 将 deploy/foldscope.service 放入 /etc/systemd/system/，确认 Node 可执行路径与实际安装一致：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now foldscope
sudo systemctl status foldscope
curl http://127.0.0.1:5180/api/health
```

7. 将 deploy/nginx.conf 的 server 块放入 Nginx 配置目录，修改 server_name 为实际域名，检查并 reload。使用受信任 CA 证书启用 443 TLS，并把 80 跳转到 HTTPS（可使用 certbot 的 Nginx 集成）。默认 CSP 适用于 HTTPS 部署，勿在公开明文 HTTP 下交付登录功能。

```bash
sudo nginx -t
sudo systemctl reload nginx
```

8. 验收：访问首页；刷新 /learn/dna；注册登录；收藏一个蛋白质；重启 foldscope 后检查收藏；测试 /explore 与在线检索。出站网络须允许 UniProt、alphafold.ebi.ac.uk、data.rcsb.org、files.rcsb.org 的 HTTPS。

更新：先备份数据库，再上传源码，npm ci、npm run build、systemctl restart foldscope。备份 SQLite 时应使用 SQLite backup 命令或停服务后一起备份数据库，勿只复制运行中 WAL 模式的主文件。不要在更新时覆盖 server/storage 或 .env。

## 内容维护与科学边界

直接编辑 content 下 JSON，然后重新 npm run build；前沿动态不调用实时文献 API。date 是原文发布日期，editedAt 是本站编辑日期；数据库导读一项明确使用编辑日期。科学资料保留来源链接，科普解读与上游英文注释分别展示。没有真实团队成员信息时不编造姓名或机构。

三维预测结构不等于实验真值。pLDDT 不是功能活性或致病概率；AlphaFold B-factor 字段与实验结构 B-factor 不同。RCSB 页面按结构链显示，不将其温度因子当作 pLDDT。单体预测不保证展示成熟复合体、配体或全部生物学状态。本站用于课程与科普，不提供个体医疗建议。

蛋白质详情与完整实验室复用同一渲染引擎；只对通过完整序列身份与编号校验的 AlphaFold 模型启用精确联动。复杂异构体、超长模型分片与成熟链映射尚未扩展；失败时显示状态并保留内置样本入口。

外部致谢：UniProt、AlphaFold DB（EMBL-EBI / DeepMind）、RCSB PDB、3Dmol.js（BSD-3-Clause）、React、Vite、Lucide。3Dmol 许可证随 public/vendor 保留，其他依赖许可证随各包提供。

## 千级词库与配图维护

当前快照采集于 2026-11-09：3,555 个唯一 UniProt accession，195 个中文名称词条，其中 36 个有专门整理的中文功能导读。其余条目保留 UniProt 英文功能、定位、疾病和区域注释，并提供类别解释、关键词小词典与百科/视频入口。分类是站点阅读分类，不是 UniProt 的官方分类。

维基百科入口通过已核对的标题或 UniProt 的 GeneWiki 交叉引用建立。本版没有把无法获取的维基正文当作已采集内容；B 站的逐蛋白入口明确标为搜索，另附已核对的 EMBL-EBI 结构讲座中文字幕转载链接。

维护命令（项目根目录，需联网）：

```powershell
# 默认 3500 基础条目，再补主要蛋白质；已有快照会续用
npm run data:library
# 补至 100 个通过序列/编号/坐标/置信度检查的模型，生成全部轻量 SVG 封面
npm run data:models
# 对手工维护的 14 个已选原文页面，重新获取元数据与配图
npm run data:news
npm run build
# 重启 npm start，更新 SQLite 词库索引
```

扩大基础快照时可设置 `LIBRARY_LIMIT`（如 PowerShell：`$env:LIBRARY_LIMIT='5000'`），然后运行 data:library、data:models；从 UniProt 分页批量获取，带超时、重试和续用。它不会下载同等数量的三维结构。

前沿动态仍为本地 JSON 编辑精选，不接实时文献 API。图片本地保存，并逐项记录原图 URL、来源页、获取时间和署名；数据库导读配图取自明确记录的 EMBL-EBI 来源页。新图片与条目更新后需重新构建。

100 个结构均为 AlphaFold 单链预测，不表示已验证的实验结构或成熟加工产物。未缓存条目的三维查看沿用原后端代理；上游不可用时给出重试与内置样本入口。覆盖全部 100 个模型的数据校验已经自动化，浏览器实际渲染回归覆盖原 3 个模型和新增胰岛素；未逐个手动查看所有模型。
