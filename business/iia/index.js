/* ====== IIA 业务包 ======
 * 项目 id 优先取前端配置里的 iia 项目；也兼容指向 9425（iia-test）的任意项目 id
 * 登录端点作为 startup：切换/刷新到 IIA 项目时自动执行并缓存 token
 */
import { registerEndpoint, registerProject } from '../../core/engine/registry.js'
import { registerCacheSchema } from '../../core/engine/cacheStore.js'
import { seedProjectLogic } from '../../core/engine/logicStore.js'
import { config } from '../../core/engine/configStore.js'
import { iiaLogin, iiaProfile } from './endpoints/auth.js'

function resolveProjectIds() {
  const ids = new Set()
  for (const p of config.projects) {
    if (p.id === 'iia' || /^(localhost|127\.0\.0\.1):9425$/i.test(p.backend || '')) {
      ids.add(p.id)
    }
  }
  if (!ids.size) ids.add('iia')
  return [...ids]
}

for (const projectId of resolveProjectIds()) {
  registerProject(
    projectId,
    {
      startup: [`${projectId}/login`],
      // 保留纯 Swagger 分组在侧边栏显示，避免加入业务包后丢失 IIA 其他接口入口
      showSwagger: true,
      // 把 IIA Swagger 的认证分组并入中文「认证」，手写登录 / 用户信息端点也通过 override 落在该分组
      groupAliases: { 'Authentication Management': '认证' },
    },
    () => {
      registerEndpoint(`${projectId}/login`, iiaLogin)
      registerEndpoint(`${projectId}/profile`, iiaProfile)
    },
  )
  registerCacheSchema({
    'token.login': { source: `${projectId}/login` },
    'token.refresh': { source: `${projectId}/login` },
    'user.id': { source: `${projectId}/login` },
    'user.profile': { source: `${projectId}/profile` },
  })
  // 把 IIA 的响应缓存与 Authorization 绑定作为默认界面逻辑注入：
  // 逻辑面板里能看到、能编辑；之后用户修改/删除不会被重新覆盖
  seedProjectLogic(projectId, 'iia-auth-v1', {
    slots: [
      { name: 'token.login' },
      { name: 'token.refresh' },
      { name: 'user.id' },
      { name: 'user.profile' },
    ],
    endpoints: {
      [`${projectId}/login`]: {
        outputs: [
          { slot: 'token.login', from: 'data.token' },
          { slot: 'token.refresh', from: 'data.refreshToken' },
          { slot: 'user.id', from: 'data.userId' },
        ],
        inputs: [],
      },
      [`${projectId}/profile`]: {
        outputs: [{ slot: 'user.profile', from: 'data' }],
        inputs: [],
      },
    },
    headers: [
      {
        name: 'Authorization',
        slot: 'token.login',
        path: '',
        template: 'Bearer {value}',
      },
    ],
  })
  // 登录参数默认值也迁移到界面输入绑定：固定值直接写入表单字段，可在逻辑面板中修改
  seedProjectLogic(projectId, 'iia-login-inputs-v1', {
    endpoints: {
      [`${projectId}/login`]: {
        outputs: [],
        inputs: [
          {
            source: 'literal',
            target: 'param',
            key: 'email',
            value: 'charles.shht@gmail.com',
            overwrite: true,
          },
          {
            source: 'literal',
            target: 'param',
            key: 'password',
            value: '123456',
            overwrite: true,
          },
        ],
      },
    },
  })
  registerCacheSchema({
    'project.list': { source: 'sw/POST//api/reminder/project/get' },
    'tag.list': { source: 'sw/GET//api/reminder/tag/get-all' },
    'task.list': { source: 'sw/GET//api/reminder/task/get-all' },
  })
  // 常用列表查询：执行成功后把响应 data 数组写入对应缓存 key
  seedProjectLogic(projectId, 'iia-reminder-lists-v1', {
    slots: [{ name: 'project.list' }, { name: 'tag.list' }, { name: 'task.list' }],
    endpoints: {
      'sw/POST//api/reminder/project/get': {
        outputs: [{ slot: 'project.list', from: 'data' }],
        inputs: [],
      },
      'sw/GET//api/reminder/tag/get-all': {
        outputs: [{ slot: 'tag.list', from: 'data' }],
        inputs: [],
      },
      'sw/GET//api/reminder/task/get-all': {
        outputs: [{ slot: 'task.list', from: 'data' }],
        inputs: [],
      },
    },
  })
}
