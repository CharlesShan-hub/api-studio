/* hehuan 单点登录接口（对应 Swagger DevAuth 分组，走 SSO 统一认证） */
const ST = { status: 'test' }

export const ssoGetServerUrl = {
  ...ST,
  title: 'SSO 服务器地址',
  desc: '获取 SSO 认证中心地址',
  method: 'GET',
  url: '/getSsoServerUrl',
  swaggerRef: { method: 'GET', path: '/getSsoServerUrl' },
  params: [],
  result: { kind: 'key-value' },
}

export const ssoGetAuthUrl = {
  ...ST,
  title: 'SSO 认证地址',
  desc: '获取 SSO 登录认证地址',
  method: 'GET',
  url: '/getSsoAuthUrl',
  swaggerRef: { method: 'GET', path: '/getSsoAuthUrl' },
  params: [],
  result: { kind: 'key-value' },
}

export const ssoGetUserInfo = {
  ...ST,
  title: '当前用户信息',
  desc: '获取当前登录用户信息',
  method: 'GET',
  url: '/getUserInfo',
  swaggerRef: { method: 'GET', path: '/getUserInfo' },
  params: [],
  result: { kind: 'key-value' },
}

export const ssoLoginByTicket = {
  ...ST,
  title: 'ticket 登录',
  desc: '携带 SSO ticket 换取登录态',
  method: 'GET',
  url: '/loginByTicket',
  swaggerRef: { method: 'GET', path: '/loginByTicket' },
  params: [],
  result: { kind: 'key-value' },
}

export const ssoRefreshUserInfo = {
  ...ST,
  title: '刷新用户信息',
  desc: '刷新当前登录用户信息',
  method: 'GET',
  url: '/refreshUserInfo',
  swaggerRef: { method: 'GET', path: '/refreshUserInfo' },
  params: [],
  result: { kind: 'key-value' },
}

export const ssoLogout = {
  ...ST,
  title: '退出登录',
  desc: 'ysh SSO 退出登录',
  method: 'GET',
  url: '/yshLogout',
  swaggerRef: { method: 'GET', path: '/yshLogout' },
  params: [],
  result: { kind: 'key-value' },
}

export const ssoDevLogin = {
  ...ST,
  title: '本地调试登录',
  desc: '开发阶段无感登录桥（mock 开启时存在）',
  method: 'POST',
  url: '/devLogin',
  swaggerRef: { method: 'POST', path: '/devLogin' },
  cache: 'devLogin', // 启动自动执行：返回的 token 写入缓存槽，供后续端点取用
  params: [],
  result: { kind: 'key-value' },
}
