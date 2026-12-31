/* IIA 认证包装端点：
 * - 登录响应保留原始 JSON（通用递归树展示）
 * - 登录/用户接口的响应缓存、Authorization 请求头绑定、登录邮箱/密码固定值输入
 *   均由 logicStore 的默认界面逻辑提供
 *   （在「逻辑 / 绑定」面板中可直接查看与修改，不再写死在 JS 端点里）
 */

export const iiaLogin = {
  status: 'test',
  title: 'IIA 登录',
  desc: '邮箱密码登录；按响应路径写入 token.login / token.refresh / user.id 缓存 key',
  method: 'POST',
  url: '/api/auth/login',
  swaggerRef: { method: 'POST', path: '/api/auth/login' },
  auth: null, // 登录请求本身不携带旧 token
  params: [
    {
      key: 'email',
      label: '邮箱',
      type: 'text',
    },
    {
      key: 'password',
      label: '密码',
      type: 'password',
    },
  ],
  result: { kind: 'json-tree' },
}

export const iiaProfile = {
  status: 'test',
  title: 'IIA 当前用户',
  desc: '使用 token.login 缓存中的 Bearer token 获取当前登录用户信息',
  method: 'GET',
  url: '/api/auth/profile',
  swaggerRef: { method: 'GET', path: '/api/auth/profile' },
  params: [],
  result: { kind: 'json-tree' },
}
