/* hehuan 文件接口（对应 Swagger 文件上传/下载） */
const ST = { status: 'test' }

export const fileUploadFiles = {
  ...ST,
  title: '文件上传',
  desc: '上传文件（multipart 表单）',
  method: 'POST',
  url: '/api/file/uploadFiles',
  swaggerRef: { method: 'POST', path: '/api/file/uploadFiles' },
  params: [],
  result: { kind: 'key-value' },
}

export const fileDownloadFile = {
  ...ST,
  title: '文件下载',
  desc: '下载文件（二进制流）',
  method: 'GET',
  url: '/api/file/downloadFile',
  swaggerRef: { method: 'GET', path: '/api/file/downloadFile' },
  params: [],
  result: { kind: 'key-value' },
}
