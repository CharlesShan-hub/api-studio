/* hehuan 模拟数据接口（对应 Swagger Mock 分组，仅演示/测试使用） */
const ST = { status: 'test' }

export const mockCopyBusbarDay = {
  ...ST,
  title: '复制母线日数据',
  desc: '将某母线一天的数据复制到另一母线（模拟数据）',
  method: 'POST',
  url: '/api/mock/copyBusbarDay',
  swaggerRef: { method: 'POST', path: '/api/mock/copyBusbarDay' },
  params: [
    { key: 'srcDate', label: '源日', type: 'date', desc: '有数据的历史日，取其整点行复制（yyyy-MM-dd，时分忽略）' },
    { key: 'dstDate', label: '目标日', type: 'date', desc: '要补数据的空缺日（yyyy-MM-dd，时分忽略）；目标日已存在的整点行跳过只补缺，跨月自动落到目标日所在月表' },
  ],
  result: { kind: 'key-value' },
}

export const mockShiftFaultRecordDate = {
  ...ST,
  title: '平移录波记录日期',
  desc: '批量平移故障录波记录日期（模拟数据）',
  method: 'POST',
  url: '/api/mock/shiftFaultRecordDate',
  swaggerRef: { method: 'POST', path: '/api/mock/shiftFaultRecordDate' },
  params: [],
  result: { kind: 'key-value' },
}
