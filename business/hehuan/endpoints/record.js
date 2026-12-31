/* hehuan 合环记录接口（对应 Swagger Record 分组） */
const ST = { status: 'test' }

export const recordList = {
  ...ST,
  title: '记录列表',
  desc: '合环操作记录分页列表（deviceIds/stId 两维度过滤）',
  method: 'GET',
  url: '/api/record/list',
  swaggerRef: { method: 'GET', path: '/api/record/list' },
  params: [],
  result: { kind: 'data-table' },
}

export const recordGet = {
  ...ST,
  title: '记录详情',
  desc: '单条合环记录详情（recordId）',
  method: 'GET',
  url: '/api/record/get',
  swaggerRef: { method: 'GET', path: '/api/record/get' },
  params: [],
  result: { kind: 'key-value' },
}

export const recordDropDown = {
  ...ST,
  title: '记录下拉',
  desc: '结线图结构 + 下拉数据（厂站/母线/开关，stId 可选过滤）',
  method: 'GET',
  url: '/api/record/dropDown',
  swaggerRef: { method: 'GET', path: '/api/record/dropDown' },
  params: [
    { key: 'stationId', label: '厂站ID', type: 'text', desc: '可选；只返回该厂站的树' },
    {
      key: 'busIds',
      label: '母线ID',
      type: 'multi-select',
      multi: true,
      source: { slot: 'stationList', parents: ['stationId'], children: { key: 'buses', label: 'name', value: 'id' } },
      desc: '重复传参如 busIds=a&busIds=b；不传返回空数组',
    },
  ],
  advanced: [
    {
      key: 'busIds',
      label: '母线',
      target: 'busIds',
      multi: true,
      parent: { param: 'stationId', label: '厂站', source: { slot: 'stationList', label: 'stName', value: 'stId' } },
      source: { slot: 'stationList', parents: ['stationId'], children: { key: 'buses', label: 'name', value: 'id' } },
      desc: '从缓存厂站列表选择母线，点加号添加，与表单实时联动',
    },
  ],
  result: { kind: 'data-table' },
}

export const recordAdd = {
  ...ST,
  title: '新增记录',
  desc: '新增合环操作记录',
  method: 'POST',
  url: '/api/record/add',
  swaggerRef: { method: 'POST', path: '/api/record/add' },
  params: [],
  result: { kind: 'key-value' },
}

export const recordDelete = {
  ...ST,
  title: '删除记录',
  desc: '删除合环操作记录（recordId）',
  method: 'POST',
  url: '/api/record/delete',
  swaggerRef: { method: 'POST', path: '/api/record/delete' },
  params: [],
  result: { kind: 'key-value' },
}
