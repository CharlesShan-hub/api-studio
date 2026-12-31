/* 厂站三级树（Demo）：厂站 → 母线 → 遥测点
 * 缓存槽 stationTree 的来源（级联下拉的数据底座），同时作为独立调试入口显示在左侧
 */
export default {
  title: '厂站三级树',
  desc: '厂站 → 母线 → 遥测点 三级树（级联数据来源，缓存槽 stationTree）',
  method: 'GET',
  status: 'prod',
  url: '/api/demo/stationTree',
  swaggerRef: { method: 'GET', path: '/api/demo/stationTree' },
  params: [],
  cache: { slot: 'stationTree' },
  result: {
    kind: 'nested-table',
    tree: [
      { label: '厂站', nameKey: 'name', childrenKey: 'buses' },
      { label: '母线', nameKey: 'name', childrenKey: 'ycs' },
      { label: '遥测点', nameKey: 'ycName' },
    ],
  },
  docs: [
    '## 功能',
    '提供「厂站 → 母线 → 遥测点」三级树形数据，写入缓存槽 `stationTree`，供「遥测点列表」级联下拉使用。',
    '',
    '## 说明',
    '- 本端点同时是 `stationTree` 缓存槽的来源：级联端点的下拉用到该槽且槽为空时，框架自动静默调用本端点喂数。',
  ].join('\n'),
}
