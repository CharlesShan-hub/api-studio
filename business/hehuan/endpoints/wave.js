/* hehuan 故障录波接口（对应 Swagger Wave 分组） */
const ST = { status: 'test' }

export const waveFaultList = {
  ...ST,
  title: '录波列表',
  desc: '故障录波列表（summoned 过滤召唤记录，0/1/2）',
  method: 'GET',
  url: '/api/wave/faultList',
  swaggerRef: { method: 'GET', path: '/api/wave/faultList' },
  params: [],
  result: { kind: 'data-table' },
}

export const waveParse = {
  ...ST,
  title: '录波解析',
  desc: '解析故障录波文件（ComTrade 波形）',
  method: 'GET',
  url: '/api/wave/parse',
  swaggerRef: { method: 'GET', path: '/api/wave/parse' },
  params: [],
  result: { kind: 'key-value' },
}

export const waveCompare = {
  ...ST,
  title: '波形对比',
  desc: '两站录波波形对比（幅值/相角差异）',
  method: 'GET',
  url: '/api/wave/compare',
  swaggerRef: { method: 'GET', path: '/api/wave/compare' },
  params: [],
  result: { kind: 'key-value' },
}

export const waveConfirm = {
  ...ST,
  title: '录波确认',
  desc: '录波记录确认签收（CONFIRM_STATUS 置 1）',
  method: 'POST',
  url: '/api/wave/confirm',
  swaggerRef: { method: 'POST', path: '/api/wave/confirm' },
  params: [],
  result: { kind: 'key-value' },
}

export const waveUnconfirm = {
  ...ST,
  title: '录波取消确认',
  desc: '取消录波确认（CONFIRM_STATUS 置 0）',
  method: 'POST',
  url: '/api/wave/unconfirm',
  swaggerRef: { method: 'POST', path: '/api/wave/unconfirm' },
  params: [],
  result: { kind: 'key-value' },
}

export const waveExportReport = {
  ...ST,
  title: '录波导出报告',
  desc: '导出录波分析报告（PDF 字节流下载）',
  method: 'POST',
  url: '/api/wave/exportReport',
  swaggerRef: { method: 'POST', path: '/api/wave/exportReport' },
  params: [],
  result: { kind: 'key-value' },
}
