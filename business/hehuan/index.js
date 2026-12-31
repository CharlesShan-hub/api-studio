/* ====== Hehuan 业务包入口 ======
 * hehuan 真实业务接口测试包：端点声明与 Swagger 保持统一，
 * 输入输出由 Swagger 解析补全，侧边栏展示「手写端点 ∩ Swagger」交集
 */
import { registerEndpoint, registerGroup, registerProject } from '../../core/engine/registry.js'
import * as monitor from './endpoints/monitor.js'
import * as record from './endpoints/record.js'
import * as power from './endpoints/power.js'
import * as wave from './endpoints/wave.js'
import * as statistics from './endpoints/statistics.js'
import * as maintain from './endpoints/maintain.js'
import * as admin from './endpoints/admin.js'
import * as sso from './endpoints/sso.js'
import * as file from './endpoints/file.js'
import * as mock from './endpoints/mock.js'

// 业务包始终注册；项目名称 / 后端 / Swagger 地址由 configStore 的前端配置决定
registerProject('hehuan', { startup: ['hehuan/ssoDevLogin', 'hehuan/monitorStationList'] }, () => {
  // —— 端点注册 ——
  const ALL = { monitor, record, power, wave, statistics, maintain, admin, sso, file, mock }
  for (const [mod, defs] of Object.entries(ALL)) {
    // 除单点登录模块外，其余端点统一声明 auth 槽：自动执行 devLogin 后带 token 访问
    const auth = mod === 'sso' ? null : 'devLogin'
    for (const [name, def] of Object.entries(defs)) {
      registerEndpoint(`hehuan/${name}`, auth ? { ...def, auth } : def)
    }
  }

  // —— 侧边栏分组（对齐 Swagger tag 顺序）——
  registerGroup({
    label: '在线监测',
    items: [
      'hehuan/monitorStationList',
      'hehuan/monitorRealtimeValues',
      'hehuan/monitorWsPoints',
      'hehuan/monitorLimit',
      'hehuan/monitorUpdateLimit',
      'hehuan/monitorHistory',
      'hehuan/monitorBusCompare',
      'hehuan/monitorAmplitudeDiff',
    ],
  })
  registerGroup({
    label: '厂站台账',
    items: [
      'hehuan/maintainListStation',
      'hehuan/maintainListBusbar',
      'hehuan/maintainListBreaker',
      'hehuan/maintainSaveStation',
      'hehuan/maintainSaveBusbar',
      'hehuan/maintainSaveBreaker',
      'hehuan/maintainDeleteStation',
      'hehuan/maintainDeleteBusbar',
      'hehuan/maintainDeleteBreaker',
    ],
  })
  registerGroup({
    label: '合环记录',
    items: ['hehuan/recordList', 'hehuan/recordGet', 'hehuan/recordDropDown', 'hehuan/recordAdd', 'hehuan/recordDelete'],
  })
  registerGroup({
    label: '功率调节',
    items: ['hehuan/powerAdjustableDevices', 'hehuan/powerRegulateRecords', 'hehuan/powerAdjustPower', 'hehuan/powerRestoreResource'],
  })
  registerGroup({
    label: '故障录波',
    items: ['hehuan/waveFaultList', 'hehuan/waveParse', 'hehuan/waveCompare', 'hehuan/waveConfirm', 'hehuan/waveUnconfirm', 'hehuan/waveExportReport'],
  })
  registerGroup({
    label: '统计分析',
    items: ['hehuan/statisticsYc', 'hehuan/statisticsCurve'],
  })
  registerGroup({
    label: '系统配置',
    items: ['hehuan/adminGetSysConfig', 'hehuan/adminSaveSysConfig'],
  })
  registerGroup({
    label: '单点登录',
    items: ['hehuan/ssoGetServerUrl', 'hehuan/ssoGetAuthUrl', 'hehuan/ssoGetUserInfo', 'hehuan/ssoLoginByTicket', 'hehuan/ssoRefreshUserInfo', 'hehuan/ssoLogout', 'hehuan/ssoDevLogin'],
  })
  registerGroup({
    label: '文件',
    items: ['hehuan/fileUploadFiles', 'hehuan/fileDownloadFile'],
  })
  registerGroup({
    label: '模拟数据',
    items: ['hehuan/mockCopyBusbarDay', 'hehuan/mockShiftFaultRecordDate'],
  })
})
