/* 遥测点列表（Demo）：分页 + 厂站/母线级联过滤，行内携带实时值
 * stId/busId 下拉来自 stationTree 槽（dependsOn 联动），槽为空自动喂数
 */
export default {
  title: '遥测点列表',
  desc: '分页查询遥测点（厂站/母线级联过滤，行内实时值，成功自动写入 ycList 缓存槽）',
  method: 'GET',
  status: 'prod',
  url: '/api/demo/ycList',
  swaggerRef: { method: 'GET', path: '/api/demo/ycList' },
  params: [
    {
      key: 'stId',
      label: '厂站',
      type: 'select',
      source: { slot: 'stationTree', label: 'name', value: 'id' },
      emptyLabel: '全部厂站',
    },
    {
      key: 'busId',
      label: '母线',
      type: 'select',
      source: {
        slot: 'stationTree',
        label: 'name',
        value: 'id',
        children: { key: 'buses', label: 'name', value: 'id' },
        parents: ['stId'],
      },
      dependsOn: 'stId',
      emptyLabel: '全部母线',
    },
    { key: 'keyword', label: '关键字', type: 'text', placeholder: '如 有功' },
    { key: 'pageNum', label: '页码', type: 'text', default: 1 },
    { key: 'pageSize', label: '每页条数', type: 'text', default: 10 },
  ],
  cache: { slot: 'ycList', pick: 'rows' },
  result: { kind: 'data-table' },
  docs: [
    '## 功能',
    '分页查询遥测点，支持关键字 / 厂站 / 母线过滤，行内携带实时值（每次执行数值波动，可与 WebSocket 订阅联动观察）。',
    '',
    '## 演示点',
    '- **两级级联**：厂站下拉取自 `stationTree` 槽顶层，选厂站后母线下拉跟随刷新（`dependsOn: stId`）。',
    '- **自动喂数**：`stationTree` 槽为空时框架自动执行「厂站三级树」填充。',
    '- **实时值**：列表 value 列来自后端模拟器，多次执行数值随机游走。',
  ].join('\n'),
}
