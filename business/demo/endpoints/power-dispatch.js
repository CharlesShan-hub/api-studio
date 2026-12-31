/* 功率下发（Demo）：POST + 声明式校验 + 母线下拉（来自 stationTree 槽）
 * 下发后后端模拟当前值逐步趋近目标，可通过 WebSocket 订阅该母线有功点观察
 */
export default {
  title: '功率下发',
  desc: '向母线发送目标有功功率（模拟当前值逐步趋近目标）',
  method: 'POST',
  status: 'test',
  url: '/api/demo/powerDispatch',
  swaggerRef: { method: 'POST', path: '/api/demo/powerDispatch' },
  params: [
    {
      key: 'busId',
      label: '母线',
      type: 'select',
      source: {
        slot: 'stationTree',
        label: 'name',
        value: 'id',
        children: { key: 'buses', label: 'name', value: 'id' },
      },
      emptyLabel: '请选择母线',
    },
    { key: 'targetPower', label: '目标有功(MW)', type: 'text', placeholder: '0 ~ 100', desc: '校验规则：0 ~ 100' },
    { key: 'operator', label: '操作人', type: 'text', placeholder: '如 调度员张三' },
  ],
  validate: { on: ['targetPower'], rule: 'Number(targetPower) >= 0 && Number(targetPower) <= 100', msg: '目标功率需在 0 ~ 100 MW 之间' },
  result: { kind: 'key-value' },
  docs: [
    '## 功能',
    '演示「写操作」链路：POST + JSON 请求体 + 声明式校验 + 结果回显。',
    '',
    '## 演示点',
    '- **母线下拉**：遍历 `stationTree` 槽全部母线（厂站 → 母线 两级）。',
    '- **声明式校验**：`validate` 限定目标功率 0 ~ 100 MW，不合法不发请求。',
    '- **与 WS 联动**：下发后订阅该母线有功点（ycid 如 `st001_b01_p`），实时值逐步趋近目标。',
  ].join('\n'),
}
