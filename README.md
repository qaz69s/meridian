# 子午 Meridian

> 经纬交汇处，流量各归其路。一个为 mihomo（Clash Meta）打造的优雅控制面板。

## 简介（Vite + React 18 + TypeScript）

一个对接 **mihomo（Clash Meta）RESTful API** 的网页控制面板。标准前端工程结构，使用 Vite
构建、React 18 + TypeScript 开发，状态管理用 Zustand，REST 数据获取用 TanStack Query，
WebSocket 订阅为自带自动重连的原生封装 Hook。视觉风格为磨砂半透明大圆角卡片 + 色块背景
的 Material You 风格。

> ✅ 已在 Node.js 22 环境实际执行 `npm install`、`npm run build`、`npm run lint` 验证通过。
>
> 路由使用 `HashRouter`（地址形如 `/#/proxies`），配合 `base: './'`，构建产物可直接放到 mihomo 的 `external-ui` 目录或任意子路径下，刷新不会 404。

---

## 目录结构

```
mihomo-panel/
├── index.html              入口 HTML
├── package.json
├── tsconfig.json / tsconfig.node.json
├── vite.config.ts          base: './'，构建产物可放入任意子目录
├── .eslintrc.json / .prettierrc.json / .gitignore
├── public/
│   └── favicon.svg
└── src/
    ├── main.tsx             应用入口
    ├── App.tsx              路由、主题应用、全局弹窗挂载
    ├── vite-env.d.ts
    ├── api/
    │   ├── client.ts        REST 客户端封装（Authorization: Bearer <secret>）
    │   └── ws.ts             通用 WebSocket 封装（?token=<secret>，自动重连）
    ├── hooks/
    │   ├── useWsSubscription.ts   通用 WS 订阅 Hook（含演示模式数据源切换）
    │   ├── useTraffic.ts          /traffic 实时速率 + 历史曲线
    │   ├── useMemoryUsage.ts      /memory 实时内存占用
    │   ├── useConnections.ts      /connections 实时连接快照
    │   ├── useConnectionRates.ts  按连接估算瞬时速率（差分计算）
    │   ├── useLogsWs.ts           /logs?level= 实时日志
    │   ├── useMihomoQueries.ts    TanStack Query 封装（/version /configs /proxies /rules /providers/*）
    │   └── useTestConnection.ts   测试连接（调用 /version）
    ├── stores/
    │   ├── serverStore.ts    连接配置（baseUrl/secret）与演示模式，持久化到 localStorage
    │   ├── themeStore.ts     主题模式（自动/明/暗），持久化到 localStorage
    │   └── uiStore.ts        全局 Toast 提示
    ├── components/
    │   ├── AppLayout.tsx      响应式布局：桌面侧边栏 / 移动端底部导航
    │   ├── Sidebar.tsx        桌面侧边导航（含导航项定义）
    │   ├── BottomNav.tsx      移动端 5 项药丸导航（含「更多」弹层）
    │   ├── Segmented.tsx      分段选择器
    │   ├── ApplyButton.tsx    灰色胶囊「应用」按钮（手动提交变更）
    │   ├── Switch.tsx         开关
    │   ├── SearchBox.tsx      搜索框
    │   ├── Sparkline.tsx      迷你速率曲线（渐变填充）
    │   ├── DelayBadge.tsx     延迟分级徽章
    │   ├── ConfirmModal.tsx   二次确认弹窗（危险操作）
    │   ├── ConnectWizard.tsx  首次打开的连接向导
    │   ├── ToastHost.tsx      全局 Toast 容器
    │   └── icons.ts           统一的 lucide-react 图标导出
    ├── pages/
    │   ├── DashboardPage.tsx     仪表盘：出站模式、全局出站、运行状态、流量曲线、内存、连接与流量统计
    │   ├── ProxiesPage.tsx       代理：代理组与节点、单节点/整组测速、代理提供者
    │   ├── ConnectionsPage.tsx   连接：实时连接列表、搜索、关闭单条/全部
    │   ├── RulesPage.tsx         规则：规则列表、规则提供者
    │   ├── LogsPage.tsx          日志：实时日志、级别筛选、暂停、清空、搜索
    │   ├── ConfigPage.tsx        配置：连接设置、主题、演示模式、重载配置、刷新 GeoIP、重启核心、关于
    │   （原 ActivityPage.tsx / MonitorPage.tsx / RoutesPage.tsx 为迁移后留下的空占位文件，
    │    确认未被任何路由或 import 引用后已删除）
    ├── styles/
    │   ├── theme.css        主题变量（明/暗）与色块背景
    │   ├── layout.css       侧边栏 / 底部导航 / 响应式网格
    │   ├── components.css   通用组件样式
    │   └── pages.css        页面级样式
    ├── types/
    │   └── mihomo.ts        mihomo API 相关类型定义（字段均宽松、防御式）
    └── utils/
        ├── safe.ts          防御式字段访问（num/str/bool/arr/obj/pick）
        ├── format.ts        速率/字节/延迟/时间格式化
        └── demoData.ts      演示模式模拟数据生成
```

## 页面信息架构说明

本面板按 mihomo RESTful API 的能力自主设计了 6 个页面（而非机械照搬常见的“活动/观测/
路由/设置”四段式）：

| 页面   | 路由            | 内容 |
|--------|-----------------|------|
| 仪表盘 | `/dashboard`    | 出站模式三选（规则/直连/全局，`PATCH /configs`）、全局出站选择（`PUT /proxies/GLOBAL`）、运行状态（`GET /version`）、实时下载/上传速率曲线（`WS /traffic`）、内存占用（`WS /memory`）、活动连接数与累计流量（`WS /connections`） |
| 代理   | `/proxies`      | 代理组与节点列表（`GET /proxies`）、点击切换节点（`PUT /proxies/{group}`）、单节点测速（`GET /proxies/{name}/delay`）、整组测速（`GET /group/{name}/delay`）、延迟分级配色；代理提供者列表与更新（`GET/PUT /providers/proxies`） |
| 连接   | `/connections`  | 实时连接列表（`WS /connections`）、主机/规则/链路/速率展示、搜索、关闭单条（`DELETE /connections/{id}`）或关闭全部（`DELETE /connections`） |
| 规则   | `/rules`        | 规则列表与搜索（`GET /rules`）；规则提供者列表与更新（`GET/PUT /providers/rules`） |
| 日志   | `/logs`         | 实时日志（`WS /logs?level=`），级别筛选、暂停/继续、清空、搜索 |
| 配置   | `/config`       | 连接地址与 secret 编辑及测试连接、主题切换（自动/明/暗）、演示模式开关、重载配置（`PUT /configs?force=true`）、刷新 GeoIP 数据库（`POST /configs/geo`）、重启核心（`POST /restart`）、版本信息；危险操作均有二次确认 |

导航布局：
- **桌面端**：左侧栏平铺 6 个入口。
- **移动端**：底部 5 个药丸导航位——仪表盘、代理、连接、规则、**更多**（更多展开为日志、配置的弹层菜单），满足“最多 5 项”的触控习惯。

## 安装与运行

```bash
cd mihomo-panel
npm install
npm run dev      # 开发模式，默认 http://localhost:5173
npm run build    # 生产构建，产物在 dist/
npm run preview  # 本地预览构建产物
npm run lint      # ESLint 检查
npm run format    # Prettier 格式化
```

### 关于 `base: './'`

`vite.config.ts` 中设置了 `base: './'`（相对路径），因此 `npm run build` 产出的
`dist/` 目录可以被放进**任意子目录**提供服务（例如 `http://host/some/sub/path/dist/`），
不要求固定部署在站点根路径。

### 用任意静态服务器托管构建产物

`dist/` 是纯静态文件，可以用任意静态文件服务器托管，例如：

```bash
# 方式一：Python 自带的静态服务器（本机访问用，无需安装额外工具）
cd dist
python3 -m http.server 8080
# 然后浏览器打开 http://localhost:8080

# 方式二：nginx（示例 server 片段）
server {
    listen 80;
    server_name your-domain;
    root /path/to/mihomo-panel/dist;
    index index.html;
    location / {
        try_files $uri $uri/ /index.html;   # React Router 需要这条 fallback
    }
}
```

> 构建产物使用了 React Router 的浏览器路由（`BrowserRouter`），直接以 `file://` 方式
> 双击打开 `dist/index.html` 在刷新/直接访问子路径时会因为没有服务器端 fallback 而出现
> 404 的情况，**建议始终通过 `npm run dev`、`npm run preview`，或上面的静态服务器方式访问**，
> 而不是用浏览器直接打开本地文件。

## 连接到 mihomo（Clash Meta）

打开面板后，首次会弹出“连接到 mihomo”向导，也可以随时在「配置」页修改：

1. **控制器地址（external-controller）**：mihomo 配置文件中 `external-controller`
   字段的监听地址，例如 `http://127.0.0.1:9090`，如果是远程/容器部署，填写可访问的
   完整地址（含协议、主机、端口），例如 `http://192.168.1.10:9090` 或
   `https://mihomo.example.com`。
2. **密钥（secret）**：对应 mihomo 配置文件中的 `secret` 字段，留空则表示未设置密钥。
   面板会把它放进请求头 `Authorization: Bearer <secret>` 发送（REST 请求），WebSocket
   连接则以查询参数 `?token=<secret>` 附加。

你的 `mihomo` 配置文件（`config.yaml`）大致需要包含：

```yaml
external-controller: 0.0.0.0:9090   # 监听地址与端口，按需调整
secret: "your-strong-secret"         # 建议设置一个强密钥

external-controller-cors:
  allow-origins:
    - "*"                            # 开发阶段可用 *；生产环境建议改为具体来源，例如：
    # - "http://localhost:5173"
    # - "https://your-panel-domain"
  allow-private-network: true        # 如果面板和 mihomo 不在同一局域网/地址段时按需开启
```

> `external-controller-cors.allow-origins` 必须包含面板页面实际运行的来源（协议+主机+端口），
> 否则浏览器会因跨域（CORS）被拦截，面板会提示“无法连接”。用 `npm run dev` 时来源通常是
> `http://localhost:5173`；用其他静态服务器端口访问时请相应调整。

如果暂时没有可连接的 mihomo 实例，可以在连接向导或「配置」页打开**演示模式**，所有页面
会使用本地模拟数据渲染，方便预览界面与交互。

## 主题

- 默认跟随系统 `prefers-color-scheme`（自动）。
- 可在「配置」页手动切换为「明亮」或「暗色」，偏好保存在 `localStorage`，刷新后依然生效。
- 移动端顶部也提供一个明暗快速切换按钮。

## 健壮性说明

- 所有来自 mihomo API 的字段读取都走防御式访问工具（`src/utils/safe.ts`），避免因不同
  内核版本字段缺失导致页面崩溃。
- REST 请求失败会给出包含 HTTP 状态码与可能原因（鉴权失败、网络/CORS）的中文提示。
- WebSocket（`/traffic` `/memory` `/connections` `/logs`）连接封装了指数退避的自动重连逻辑。
- 速率格式化会在 B/s、KB/s、MB/s、GB/s 之间自动换算。
- 全站遵循 `prefers-reduced-motion`，减少动态效果时会关闭过渡与动画。
- 390px 宽度下不出现横向滚动（宽表格/长链路使用独立的横向滚动容器）。
- 所有可点击目标的最小触控尺寸不小于 40×40px（`.tap` 工具类 + 组件内联尺寸）。

## 构建验证与修复记录

已在 Node.js 22 环境实际执行 `npm install`、`npm run build`（`tsc -b && vite build`）与
`npm run lint`，均通过（0 error / 0 warning）。本轮修复：

- 路由由 `BrowserRouter` 改为 `HashRouter`，适配 mihomo `external-ui` 的 `/ui/` 子路径，刷新不再 404。
- `tsconfig.node.json` 增加 `outDir` / `tsBuildInfoFile`，`tsc -b` 不再往根目录输出 `vite.config.js` 等文件；补充 `@types/node`。
- 修正 `useConnections` / `RulesPage` 中 `arr()` 推断为 `unknown[]` 的类型错误。
- 删除 3 处多余的 `eslint-disable-next-line`；`ProxiesPage` 的 `proxiesMap` 用 `useMemo` 包裹。
- 导航常量拆到 `src/components/navItems.ts`，`Sidebar.tsx` 只导出组件（热更新友好）。
- 演示模式改为固定连接池、流量逐帧递增，按连接速率可正常显示。
- 速率曲线初始为空、从右侧逐步绘制；`useTraffic` 改在 `useEffect` 中追加历史，不再在渲染期间 `setState`。
- 窄屏（≤480px）：仪表盘标题与「应用」同行、控件整行铺满；代理节点改为两列紧凑卡片。
- 「全局出站」在非全局模式下显示「仅在「全局」模式下生效」提示并弱化控件。

## v6：动效与缓存

### 缓存（让切换和打开都“秒出”）
- **实时数据全局缓存**：`/traffic`、`/connections`、`/memory`、`/logs` 由根组件里唯一的 `LiveDataBridge` 订阅，写入 `stores/liveStore.ts`。切页面不再断开重连，速率曲线连续、日志不丢，连接页一打开就有速率（之前首帧为 0）。
- **REST 数据持久化**（`api/queryClient.ts`）：代理、规则、提供者、版本、配置写入 localStorage（24 小时内有效，演示数据和超过 1.5MB 的数据不落盘）。再次打开面板先用缓存秒开，后台静默刷新。查询设置了 `staleTime` / `gcTime`，回到页面不闪「加载中」。
- **测速结果缓存**（`stores/delayStore.ts`）：按服务器分桶保存 15 分钟。
- **乐观更新**：切换节点、全局出站、出站模式时界面立即生效，请求失败自动回滚。演示模式也会记住选择。
- **路由分包 + 空闲预取**（`pages/routes.ts`）：首屏只加载当前页，其余页面在浏览器空闲时预取；导航悬停/按下时提前加载。第三方库拆成 `react` / `data` 两个长期缓存包。

### 流畅度
- 只渲染当前尺寸对应的一套布局（以前桌面、移动两套同时渲染，页面和订阅都翻倍）。
- 节点卡片、连接行、日志行均 `memo`，回调用 `useStableCallback` 保持引用稳定，每秒推送只重绘变化的部分。
- 搜索使用 `useDeferredValue`；规则预建检索串，并分批渲染（每次 300 条）；日志最多渲染最新 200 条。
- 长列表组卡片使用 `content-visibility: auto`。
- 修正节点卡片里 `<button>` 嵌套 `<button>` 的非法结构。

### 动效（`styles/motion.css`，只动 transform / opacity）
- 页面切换淡入，卡片依次上浮进入。
- 分段选择器、标签页下划线、侧栏导航、底部药丸都有滑块，选中项之间平滑滑动。
- 速率、连接数、累计流量、内存数字补间滚动；速率曲线连续向左平滑滚动，纵轴缩放带缓动。
- 主题切换以按钮为圆心圆形扩散（View Transitions API，不支持时直接切换）；侧栏底部新增明暗切换按钮。
- 移动端「更多」改为底部抽屉；弹窗、抽屉、Toast 都有离场动画。
- 按压缩放、卡片悬停浮起、「应用」按钮激活轻弹、节点选中回弹、测速图标旋转与组卡片扫光、延迟徽章弹入、运行状态呼吸光环、新连接/日志行淡入、背景色块缓慢漂移、角标节点光点轻呼吸。
- 系统开启「减少动态效果」时全部关闭。

## 在线版（GitHub Pages）

推送到 `main` 后由 `.github/workflows/deploy.yml` 自动构建并发布到 https://qaz69s.github.io/meridian/ 。

在线版走 HTTPS，连接控制器时请注意：
- `http://127.0.0.1:9090`（本机）在 Chrome / Edge / Firefox 中可直接连接（Chrome 可能弹出「允许访问本地网络」，点允许）；Safari 会拦截。
- 局域网的 `http://192.168.x.x:9090` 会被浏览器当作「混合内容」拦截。可以给控制器配 TLS（mihomo 的 `external-controller-tls`），或者把本面板作为 `external-ui` 由 mihomo 自己托管（同源访问，没有这个限制）。
- 控制器需允许跨域：mihomo 默认允许；如配置了 `external-controller-cors`，请把 `https://qaz69s.github.io` 加进 `allow-origins`。

## v7 / v8：细节打磨

- 主题切换：主题类名同步写到 `<html>`，配合 View Transitions 一次扩散完成；切换期间冻结过渡；首帧前内联脚本应用主题，刷新不再先白后黑。
- 代理组默认折叠（记住展开状态，搜索时自动展开命中组），整组测速为组标题右侧的图标按钮。
- 自定义下拉框替代原生 select（手机端为底部抽屉）。
- 连接页手机端改为卡片列表：主机、规则 → 出站节点、实时速率与流量。
- 断线提示：实时通道断开 1.2 秒后顶部出现「正在重连」提示，可立即重试；回到前台、网络恢复时立即重连；仪表盘状态显示「重连中」。
- 手机返回键/手势先关闭弹窗、抽屉、下拉，不再直接退出页面。
- PWA：可「添加到主屏幕」，以独立窗口打开；Service Worker 缓存界面资源，二次打开更快，断网也能打开界面（不缓存任何内核 API 请求）。
