/* ====== Demo 包缓存槽声明 ======
 * 槽名 → { source: 来源端点 id, ttl: 过期毫秒 }
 * 表单参数声明 source.slot 用到某槽且槽为空时，框架自动静默调来源端点喂数
 */
export const CACHE_SCHEMA = {
  stationTree: { source: 'demo/station-tree' },
  ycList: { source: 'demo/yc-list', ttl: 60000 },
}
