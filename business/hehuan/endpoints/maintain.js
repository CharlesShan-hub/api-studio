/* hehuan 厂站台账接口（对应 Swagger StationLedger 分组） */
const ST = { status: 'test' }

export const maintainListStation = {
  ...ST,
  title: '厂站列表',
  desc: '厂站台账列表（结线图厂站节点）',
  method: 'GET',
  url: '/api/maintain/station/listStation',
  swaggerRef: { method: 'GET', path: '/api/maintain/station/listStation' },
  params: [],
  result: { kind: 'data-table' },
}

export const maintainListBusbar = {
  ...ST,
  title: '母线列表',
  desc: '母线台账列表（厂站下母线）',
  method: 'GET',
  url: '/api/maintain/station/listBusbar',
  swaggerRef: { method: 'GET', path: '/api/maintain/station/listBusbar' },
  params: [],
  result: { kind: 'data-table' },
}

export const maintainListBreaker = {
  ...ST,
  title: '开关列表',
  desc: '开关台账列表（母线/厂站下开关）',
  method: 'GET',
  url: '/api/maintain/station/listBreaker',
  swaggerRef: { method: 'GET', path: '/api/maintain/station/listBreaker' },
  params: [],
  result: { kind: 'data-table' },
}

export const maintainSaveStation = {
  ...ST,
  title: '保存厂站',
  desc: '新增/更新厂站台账',
  method: 'POST',
  url: '/api/maintain/station/saveStation',
  swaggerRef: { method: 'POST', path: '/api/maintain/station/saveStation' },
  params: [],
  result: { kind: 'key-value' },
}

export const maintainSaveBusbar = {
  ...ST,
  title: '保存母线',
  desc: '新增/更新母线台账',
  method: 'POST',
  url: '/api/maintain/station/saveBusbar',
  swaggerRef: { method: 'POST', path: '/api/maintain/station/saveBusbar' },
  params: [],
  result: { kind: 'key-value' },
}

export const maintainSaveBreaker = {
  ...ST,
  title: '保存开关',
  desc: '新增/更新开关台账',
  method: 'POST',
  url: '/api/maintain/station/saveBreaker',
  swaggerRef: { method: 'POST', path: '/api/maintain/station/saveBreaker' },
  params: [],
  result: { kind: 'key-value' },
}

export const maintainDeleteStation = {
  ...ST,
  title: '删除厂站',
  desc: '删除厂站台账',
  method: 'POST',
  url: '/api/maintain/station/deleteStation',
  swaggerRef: { method: 'POST', path: '/api/maintain/station/deleteStation' },
  params: [],
  result: { kind: 'key-value' },
}

export const maintainDeleteBusbar = {
  ...ST,
  title: '删除母线',
  desc: '删除母线台账',
  method: 'POST',
  url: '/api/maintain/station/deleteBusbar',
  swaggerRef: { method: 'POST', path: '/api/maintain/station/deleteBusbar' },
  params: [],
  result: { kind: 'key-value' },
}

export const maintainDeleteBreaker = {
  ...ST,
  title: '删除开关',
  desc: '删除开关台账',
  method: 'POST',
  url: '/api/maintain/station/deleteBreaker',
  swaggerRef: { method: 'POST', path: '/api/maintain/station/deleteBreaker' },
  params: [],
  result: { kind: 'key-value' },
}
