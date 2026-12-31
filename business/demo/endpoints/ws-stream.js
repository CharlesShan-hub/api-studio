/* WS 实时推送（Demo）：mode 'ws' —— 不发 HTTP，参数透传给通用 WS 视图（ws-stream）
 * 视图按 def.url + 后端地址拼 ws:// 直连，自动心跳 / 订阅 / 断线重连
 * 协议（与 demo 后端 /ws/demo 对齐）：裸串 HeartBeat 心跳；订阅帧 {ID, type:'yc', data:[ycid]}
 */
export default {
  title: 'WS 实时推送',
  desc: '连接 demo 后端 /ws/demo，订阅遥测点实时接收推送帧（自动心跳 / 重连，与 ycList 同一模拟器）',
  method: 'GET',
  status: 'test',
  url: '/ws/demo',
  mode: 'ws',
  always: true, // 无 HTTP Swagger 对应（WebSocket 不进 OpenAPI），业务声明常驻显示
  params: [
    {
      key: 'ycIds',
      label: '遥测点',
      type: 'text',
      multi: true,
      placeholder: '逗号分隔，如 st001_b01_p,st001_b01_f',
      desc: '订阅的遥测点 ID 列表（多值，见「遥测点列表」的 ycid）',
    },
    { key: 'interval', label: '心跳间隔(秒)', type: 'text', default: 10, desc: '客户端心跳发送周期' },
  ],
  result: { kind: 'ws-stream' },
  response: {
    type: 'stream',
    fields: [
      { key: 'type', type: 'string', required: true, desc: '帧类型（yc 实时值推送）' },
      { key: 'data', type: 'array<{ycid,value,time}>', required: true, desc: '订阅的遥测点最新值' },
    ],
  },
  docs: [
    '## 功能',
    '演示框架级 WebSocket 能力（`mode: "ws"` + 通用结果视图 `ws-stream`）：执行不发 HTTP 请求，表单参数透传给视图，视图自动建连、心跳、订阅、断线重连。',
    '',
    '## 演示点',
    '- **自动心跳**：按表单「心跳间隔」周期发送 `HeartBeat`，服务端回显帧自动过滤。',
    '- **自动重连**：断线 2 秒后重连，重连后自动重发订阅帧，无需手动操作。',
    '- **订阅协议**：`{ID, type:"yc", data:[ycid...]}`，与服务端约定一致。',
    '',
    '## 注意事项',
    '- WebSocket 不走 vite 代理，直连后端端口（浏览器需可访问该端口）。',
  ].join('\n'),
}
