/* hehuan 在线监测接口（对应 Swagger MainMonitor / ChannelCompare 分组） */
const ST = { status: 'test' }

export const monitorStationList = {
  ...ST,
  title: '厂站列表',
  desc: '在线监测厂站列表（母线遥测数据源）',
  method: 'GET',
  url: '/api/monitor/stationList',
  swaggerRef: { method: 'GET', path: '/api/monitor/stationList' },
  cache: 'stationList', // 启动自动执行：厂站列表写入缓存槽，供级联下拉取用
  params: [],
  result: { kind: 'data-table' },
}

export const monitorRealtimeValues = {
  ...ST,
  title: '实时遥测值',
  desc: '按遥测点 ID 列表批量读取 Redis 实时值（Redis 不可达自动降级查库）',
  method: 'GET',
  url: '/api/monitor/realtimeValues',
  swaggerRef: { method: 'GET', path: '/api/monitor/realtimeValues' },
  advanced: [
    {
      key: 'busIds',
      label: '母线',
      target: 'busIds',
      rows: true,
      source: { slot: 'stationList', flatten: { key: 'buses', label: 'name', value: 'id' } },
      desc: '每行下拉选一个母线，点「＋ 添加一行」继续；值与表单 busIds 双向联动',
    },
  ],
  params: [],
  result: { kind: 'data-table' },
}

export const monitorWsPoints = {
  ...ST,
  title: 'WebSocket 订阅点',
  desc: 'WebSocket 实时推送可订阅的遥测点（wsPoints）',
  method: 'GET',
  url: '/api/monitor/wsPoints',
  swaggerRef: { method: 'GET', path: '/api/monitor/wsPoints' },
  params: [],
  result: { kind: 'data-table' },
}

export const monitorLimit = {
  ...ST,
  title: '限值查询',
  desc: '查询幅值差 / 相角差限值（按 name 精确匹配两行）',
  method: 'GET',
  url: '/api/monitor/limit',
  swaggerRef: { method: 'GET', path: '/api/monitor/limit' },
  cache: 'limit', // 限值缓存槽：供 updateLimit 下拉选项与现值回填取用
  params: [],
  result: { kind: 'data-table' },
}

export const monitorUpdateLimit = {
  ...ST,
  title: '限值更新',
  desc: '更新幅值差 / 相角差限值（name 白名单校验）',
  method: 'POST',
  url: '/api/monitor/updateLimit',
  swaggerRef: { method: 'POST', path: '/api/monitor/updateLimit' },
  preload: [{ cmd: 'hehuan/monitorLimit' }], // 执行前自动刷新限值缓存
  params: [
    {
      key: 'name',
      label: '限值行名',
      type: 'select',
      source: { slot: 'limit', label: 'name', value: 'name' },
      fillFrom: { slot: 'limit', match: 'name', fields: { min: 'min', max: 'max' } },
      desc: '幅值差 / 相角差（白名单）；选中后自动带入当前限值',
    },
    { key: 'min', label: '最小值（%）', type: 'number', desc: '百分比阈值，如 -10' },
    { key: 'max', label: '最大值（%）', type: 'number', desc: '百分比阈值，如 10' },
  ],
  result: { kind: 'key-value' },
}

export const monitorHistory = {
  ...ST,
  title: '历史遥测曲线',
  desc: '母线遥测历史数据（按时间区间查月表，用于曲线绘制）',
  method: 'POST',
  url: '/api/monitor/history',
  swaggerRef: { method: 'POST', path: '/api/monitor/history' },
  params: [],
  result: { kind: 'data-table' },
}

export const monitorBusCompare = {
  ...ST,
  title: '母线对比',
  desc: '两母线实时对比（差值与偏差卡片数据源）',
  method: 'GET',
  url: '/api/monitor/busCompare',
  swaggerRef: { method: 'GET', path: '/api/monitor/busCompare' },
  params: [],
  result: { kind: 'key-value' },
}

export const monitorAmplitudeDiff = {
  ...ST,
  title: '幅值差历史曲线',
  desc: '差值历史曲线（filterGlitch 开关毛刺过滤）',
  method: 'GET',
  url: '/api/monitor/amplitudeDiff',
  swaggerRef: { method: 'GET', path: '/api/monitor/amplitudeDiff' },
  params: [],
  result: { kind: 'data-table' },
}
