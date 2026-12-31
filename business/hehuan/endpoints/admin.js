/* hehuan 系统配置接口（对应 Swagger SysConfig 分组） */
const ST = { status: 'test' }

export const adminGetSysConfig = {
  ...ST,
  title: '系统配置查询',
  desc: '查询系统配置项',
  method: 'GET',
  url: '/api/admin/sys-config',
  swaggerRef: { method: 'GET', path: '/api/admin/sys-config' },
  params: [],
  result: { kind: 'data-table' },
}

export const adminSaveSysConfig = {
  ...ST,
  title: '系统配置保存',
  desc: '保存系统配置项',
  method: 'POST',
  url: '/api/admin/sys-config',
  swaggerRef: { method: 'POST', path: '/api/admin/sys-config' },
  params: [],
  result: { kind: 'key-value' },
}
