# ApiStudio

统一 API 调试框架（Vue 3 + Vite + Tailwind CSS），业务与基础框架彻底物理分离。

## 快速开始

```bash
yarn          # 安装依赖
yarn dev      # 本地启动，端口 8002
yarn build    # 生产构建
# 也可以使用 just / just dev 启动开发服务器
```

## 配置管理

运行期配置统一由 `core/engine/configStore.js` 管理，前端可在顶栏 **配置** 面板中修改，保存后立即生效并持久化到当前浏览器的 `localStorage`（键 `apiStudio:config:v1`）：

- **项目管理**：新增、编辑、删除项目；设置项目名称、后端地址、Swagger 地址；设置默认项目。
- **当前项目**：顶栏下拉切换，单独持久化（`apiStudio:activeProject`），不改变默认项目。
- **认证 / SSO**：`auth.enabled`、token 存储键 / 请求头名、`devLogin` / `loginByTicket` / `getSsoAuthUrl` 地址。
- **配置数据**：测试连接、导出配置 JSON、导入 JSON、恢复程序默认。

配置分层：程序默认值（[projects.json](projects.json) / [core/config/default.config.js](core/config/default.config.js)）是首次启动与恢复默认的基线；前端保存的用户配置优先覆盖默认值。

请求目标后端按“端点显式 `target` → 端点所属项目配置 → 当前项目配置 → 程序默认后端”在请求时动态解析，业务端点不再写死后端地址；Swagger 自动导入、WebSocket、认证请求同样跟随配置。Swagger 端点与分组绑定所属项目，修改当前项目后端 / Swagger 地址或切换项目时会先清理该项目旧 Swagger 注册并还原手写端点基线，再重新拉取解析。

- 有手写业务包的项目（demo、hehuan）侧边栏保持“手写包装端点 ∩ Swagger”的交集视图。
- 前端新增的纯 Swagger 项目（无业务包）会自动把 Swagger 分组 / 原始端点直接展示在侧边栏。
- `localStorage` 仅对当前浏览器生效，可用导出 / 导入 JSON 在浏览器间迁移配置。
- 开发环境下 Vite 代理会按 `X-Backend-Target` 请求头转发任意路径（支持自定义 Swagger / SSO 地址）；生产部署需由反向代理实现同样的转发规则。

## 目录结构

```
core/       框架层（严禁 import business 下的内容）
  engine/      无 UI 的纯逻辑：apiLayer（唯一 HTTP 出口）/ orchestrator（编排喂数）/
                runner / cacheStore / registry / validators / history / toast / config
  components/  通用组件：ui/ 原子组件、debug/ 调试组件
  app/         应用壳：TopBar / Sidebar / TabBar / Workspace / 浮动面板
business/   业务层（纯声明式注册，框架零感知）
  demo/        demo 业务包：端点声明 + 编排 + 结果视图
  hehuan/      hehuan 真实业务（后续迁入）
```

## 规范约定

### 图标规范

- 全站图标统一使用 `@heroicons/vue`（20/solid），经 [core/components/ui/Icon.vue](core/components/ui/Icon.vue) 封装后使用。
- 用法：`<Icon name="x-mark" size="sm" />`，size 取值 `xs | sm | md | lg`。
- **禁止**使用 emoji、Unicode 字符图标（如 `✕`、`▸`、`▲`、`●`）或第三方图标库。
- 新图标需求：到 Icon.vue 的 `ICONS` 注册表新增条目，名称使用 kebab-case。

### 动画规范

- 动画统一使用 `@vueuse/motion`（`v-motion` 指令，已在 `core/main.js` 注册 `MotionPlugin`）。
- **禁止**手写 CSS 动画逻辑（`<style>` 中的 `transition` / `animation` / `keyframes`）。
- 常用模式：
  - 面板进入/退出：`:initial="{ opacity: 0, x: 24 }"` + `:enter` + `:leave`
  - 按钮悬浮增强：`v-motion :hover="{ scale: 1.05 }"`
- 毛玻璃效果使用 Tailwind：`bg-panel/80 backdrop-blur-md`，不做手写 blur 样式。

### 分层规范

- `core/` 与 `business/` 物理分离，core 不 import business；业务通过注册表（registry）声明式接入。
- 所有 API 调用必须走 `engine/apiLayer.js` 统一出口，禁止裸 fetch / curl 式调用。
- 编排喂数（preload / pick / depends）统一走 `engine/orchestrator.js`。

### 表单 + 高级（advanced）规范

- **表单**：`def.params` 是原汁原味的请求参数，直接作为发送内容，所见即所得。
- **高级**：`def.advanced` 是「取参便捷器」，提供定制化便捷输入方式，选中后联动回填左侧表单，自身值不进入请求。
- `advanced` 元素 schema（新增声明，可选）：
  ```js
  {
    key: 'namePicker',     // 高级控件 id
    label: '按姓名查找用户', // 高级区显示名
    type: 'search-select', // 便捷形态：带关键字过滤的选项列表
    source: { slot: 'users', label: 'name', value: 'id' }, // 复用缓存槽声明
    target: 'userId',      // 联动目标：选中后回填表单的哪个字段
    desc: '…',             // 可选，说明文字
    placeholder: '…',      // 可选，搜索框占位
  }
  ```
- `target` 必须指向 `params` 中已声明的字段；`source` 复用现有缓存槽机制（同 `ParamDef.source`，支持 parents 级联）。
- 高级控件选中 → 左侧表单目标字段实时回填 + toast 提示；「清除」则清空回填值。

### 输入输出（response）规范

- 点击任意 API，主内容区固定展示两张表：**输入 · 请求参数表**（渲染 `def.params`，同 Swagger 的 Parameters）与 **输出 · 响应结构表**（渲染 `def.response`，同 Swagger 的 Response Schema）。
- `def.response` 为结构化响应声明（新增，手写端点建议补充，可选）：
  ```js
  response: {
    type: 'object',          // object | array | file | stream
    fields: [                // type 为 file / stream 时仅需 desc
      { key: 'total', type: 'integer', required: true, desc: '总条数' },
      { key: 'list', type: 'array<User>', required: true, desc: '用户列表' },
      { key: 'list[].id', type: 'integer', required: true, desc: '用户ID' }, // 嵌套用 a.b / a[].c 扁平路径
    ],
  }
  ```
- 渲染组件 [core/components/debug/InputOutput.vue](core/components/debug/InputOutput.vue)：字段 key 显示为路径，类型映射中文（integer→整数、array<User>→数组、boolean→布尔…）；`required` 或说明/占位含「必填」时标记必填。
- 未声明 `response` 时输出区显示提示「未声明响应结构 · 点「执行」后查看返回 JSON」，不影响执行。

### 结果展示与缓存规范

- **默认通用展示**：Swagger 自动导入的端点默认使用 `result.kind: 'json-tree'`；未声明结果视图或 kind 未注册时也回退到递归 JSON 树。任意对象 / 数组逐层展开，节点可折叠，悬停可复制 JSON 路径（如 `data.token`、`data.list[0].id`），不依赖后端响应结构。
- **专用视图可选**：`data-table`、`key-value`、`nested-table`、`ws-stream` 仍保留，仅供明确需要表格 / 自定义展示的端点通过 `result.kind` 覆盖；普通接口不需要逐个指定。
- **缓存声明**：缓存本质是扁平的 `key → JSON value` 映射（类似 Redis），key 支持点号命名（如 `token.login`、`token.refresh`）。[runner.js](core/engine/runner.js) 的 `applyCache` 支持：
  - `cache: 'key'`：整个返回值写入该 key；
  - `cache: { slot: 'key', pick: 'data.token' }`：旧写法兼容，按 JSON 路径取任意嵌套字段写入该 key；
  - `cache: { 'token.login': 'data.token', 'token.refresh': 'data.refreshToken' }`：多 key 写入，key 为缓存键，value 为响应 JSON 路径；路径留空表示整个返回值；
  - `cache: [{ key: 'token.login', from: 'data.token' }]`：多行数组写法。
- **路径工具**：[jsonPath.js](core/engine/jsonPath.js) 提供 `parsePath` / `getByPath` / `joinPath`，缓存与后续按路径取值的配置共用，不使用 `eval`。
- **缓存自动注入**：端点声明 `auth: 'slotName'` 时，`apiLayer` 从该缓存槽读取 token 注入请求头；端点也可用 `authPrefix` / 项目级 `auth: { slot, prefix }` 注入 `Bearer ` 等前缀。端点显式 `auth: null` 可禁用继承的项目认证（如登录请求本身）。

### 可视化绑定逻辑

顶栏「逻辑」面板提供不写 JS 的通用绑定配置（独立保存在 `localStorage` 的 `apiStudio:logic:v1`，可导出 / 导入 JSON）：

- **缓存 key 定义**：在界面新增 / 删除缓存 key，配置 TTL（秒，留空为永久）；响应绑定引用的 key 不存在时会自动创建。列表会同时展示逻辑配置中的 key 与运行时缓存（例如 JS 端点 `cache: { 'token.login': 'data.token' }` 写入的 key 也会出现）；删除会同时清理配置绑定和当前缓存值。
- **响应写入缓存**：对每个接口配置 `返回值 JSON 路径 → 缓存 key` 多行绑定；路径留空表示整个返回值。例如 `data.token → token.login`、`data.refreshToken → token.refresh`。
- **请求输入绑定**：来源支持两种——`缓存 key + 可选 JSON 路径/模板`，或`固定值`（直接写入，如登录邮箱、密码）。目标支持表单参数（按参数 key 填入，并可选“覆盖已有值”）和请求头（如 `Bearer {value}` 模板）。
- **项目请求头绑定**：对整个项目的所有请求生效；可从缓存 key 取值（例如 `Authorization ← token.login`，模板 `Bearer {value}`），也可固定写入一个 Header 值。
- **执行时机**：打开表单时先应用一次输入绑定，`runner.execute` 请求前再次应用；接口成功后依次执行 `def.cache` 与可视化响应绑定；`apiLayer` 在每次请求前解析请求头绑定。
- **与 JS 共存**：现有端点的 `cache` / `auth` / `params` / `preload` / `pick` 等 JS 声明保持有效，界面绑定在运行时叠加；通用 JSON 路径和模板不需要为特定后端结构写适配。
- **注意**：缓存值仍是内存态（刷新页面清空，需要时由登录等 startup 端点重新写入）；逻辑绑定配置本身会持久化。

### IIA 业务包与自动登录

- [business/iia](business/iia/index.js) 注册 `IIA 登录` / `IIA 当前用户` 包装端点；项目 id 匹配 `iia` 或后端为 `localhost:9425` / `127.0.0.1:9425` 的配置项目，也保留纯 Swagger 分组在侧边栏显示。
- IIA 的响应缓存与 Authorization 请求头绑定通过 `seedProjectLogic` 注入为**默认界面逻辑**，首次加载后保存在 `apiStudio:logic:v1`，可在「逻辑 / 绑定」面板中直接查看和修改；用户修改 / 删除后不会被默认值重新覆盖：
  - 登录接口（`iia/login`）默认输出：`data.token → token.login`、`data.refreshToken → token.refresh`、`data.userId → user.id`；
  - 当前用户接口（`iia/profile`）默认输出：`data → user.profile`；
  - 项目请求头默认绑定：`Authorization ← token.login`（值路径留空），模板 `Bearer {value}`。
- 切换到 IIA 项目时，登录端点位于项目 `startup` 列表，会按输入绑定自动执行；登录邮箱/密码默认作为两条“固定值”输入绑定保存在 `iia/login` 的逻辑配置中，可在顶栏「逻辑」面板直接修改（默认值为本地测试账号 `charles.shht@gmail.com` / `123456`）。
- 常用列表查询也通过默认界面逻辑缓存：`POST /api/reminder/project/get` 的 `data → project.list`、`GET /api/reminder/tag/get-all` 的 `data → tag.list`、`GET /api/reminder/task/get-all` 的 `data → task.list`；在「逻辑」面板可修改。
- 固定值绑定会明文保存在浏览器 `localStorage`；默认测试账号仅适用于本地 iia-test 调试环境，不要使用真实账号或把含敏感值的逻辑配置导出给他人。

### Swagger 适配器规范

- 入口：顶栏 `Swagger` 按钮 → 浮动面板，含「文档」与「接口浏览」两个 tab。
- 当前项目的 **后端地址** 与 **Swagger 地址** 统一在顶栏「配置」面板管理；Swagger 面板只读展示配置，不再提供修改输入框。
- 文档来源：当前项目配置的 Swagger 地址（启动、切换项目、保存配置后自动拉取注册）；或在「文档」页粘贴 Swagger JSON 临时导入（仅作用于当前项目，刷新文档 / 页面后还原为配置中的文档）；保留 `registerSwaggerSource(url, () => doc)` 内置源登记。
- 拉取使用相对路径时带 `X-Backend-Target` 头经 Vite 开发代理转发，http(s) 绝对地址直连；拉取 / 解析失败会清掉该项目旧 Swagger 注册并提示。
- 解析器 [core/engine/swagger.js](core/engine/swagger.js) 为纯逻辑，产物为标准 `EndpointDef`：
  - id 固定 `sw/{METHOD}/{path}`，与手写端点共存；同一时间只加载当前项目的 Swagger，端点 / 分组带 `project` 归属，替换时先清理旧注册并还原手写端点基线。
  - 侧边栏同名去重：`method + title` 重复时保留首个（手写端点永不互相隐藏），仍可在面板「接口浏览」中打开。
  - 参数映射：string→text、integer/number→text（占位「数值」）、boolean→bool、enum→select、array→multi-select/textarea、object→textarea、`format: date-time`→datetime-local。
  - 请求参数来源：query/path/header 参数 + OpenAPI3 `requestBody` / Swagger2 body 的 properties。
  - 响应 200/2xx schema 自动生成 `docs`：请求参数表 + 响应结构表（嵌套字段用 `a.b` / `a[].c` 扁平路径）。
- 手写端点是给 Swagger 接口的包装：声明 `swaggerRef: { method, path }` 指向同项目 Swagger 接口，Swagger 注册后调用 `applySwaggerRefs(projectId)` 自动补全——先从基线还原，再把输出结构（response）覆盖为 Swagger 解析结果（file / stream 形态保留手写），输入参数保留手写表单语义（select / 级联 / pick 等），缺失参数从 Swagger 补充。
- 左侧 API 树：有手写业务包的项目保持交集视图（未解析 Swagger 为空，解析后只显示匹配成功的包装端点；`always` 端点在 Swagger 导入后显示），Swagger 原始端点可经面板「接口浏览」打开；无业务包的纯 Swagger 项目直接展示 Swagger 分组与原始端点。
- 不再内置 mock：所有请求走运行时配置的真实后端（默认 `localhost:7002`）。
- 文档面板 [DocPanel.vue](core/components/debug/DocPanel.vue) 支持 markdown 子集 + 表格（`| 列 | 列 |` + `| --- |` 分隔行）。
