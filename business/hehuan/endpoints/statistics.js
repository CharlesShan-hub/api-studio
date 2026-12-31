/* hehuan 统计分析接口（对应 Swagger Statistics 分组） */
const ST = { status: 'test' }

export const statisticsYc = {
  ...ST,
  title: '遥测统计',
  desc: '遥测点统计数据',
  method: 'GET',
  url: '/api/statistics/yc',
  swaggerRef: { method: 'GET', path: '/api/statistics/yc' },
  params: [],
  result: { kind: 'data-table' },
}

export const statisticsCurve = {
  ...ST,
  title: '统计曲线',
  desc: '统计曲线数据',
  method: 'GET',
  url: '/api/statistics/curve',
  swaggerRef: { method: 'GET', path: '/api/statistics/curve' },
  params: [],
  result: { kind: 'data-table' },
}
