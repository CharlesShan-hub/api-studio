/* hehuan 功率调节接口（对应 Swagger Power 分组） */
const ST = { status: 'test' }

export const powerAdjustableDevices = {
  ...ST,
  title: '可调节设备',
  desc: '功率下发可调节设备列表（含额定容量 MVARNOM）',
  method: 'GET',
  url: '/api/power/adjustableDevices',
  swaggerRef: { method: 'GET', path: '/api/power/adjustableDevices' },
  cache: 'devices', // 设备缓存槽：供功率下发设备下拉取用
  params: [],
  result: { kind: 'data-table' },
}

export const powerRegulateRecords = {
  ...ST,
  title: '调节记录',
  desc: '功率调节记录分页（devId/stId 独立维度取交集）',
  method: 'GET',
  url: '/api/power/regulateRecords',
  swaggerRef: { method: 'GET', path: '/api/power/regulateRecords' },
  params: [],
  result: { kind: 'data-table' },
}

export const powerAdjustPower = {
  ...ST,
  title: '功率下发',
  desc: '下发目标功率（deviceId 不存在/超额定容量走错误码拦截）',
  method: 'POST',
  url: '/api/power/adjustPower',
  swaggerRef: { method: 'POST', path: '/api/power/adjustPower' },
  params: [],
  result: { kind: 'key-value' },
}

export const powerRestoreResource = {
  ...ST,
  title: '功率恢复',
  desc: '设备功率恢复至额定（deviceId 不存在走错误码拦截）',
  method: 'POST',
  url: '/api/power/restoreResource',
  swaggerRef: { method: 'POST', path: '/api/power/restoreResource' },
  params: [],
  result: { kind: 'key-value' },
}
