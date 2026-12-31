/* ====== WebSocket 客户端 ======
 * 通用 WS 流管理：连接 / 心跳 / 订阅 / 自动重连（重连后重发最近一次订阅帧）
 * WS 不走 vite 代理，由后端地址（target）拼 ws:// 直连；心跳间隔可配
 * 心跳协议：发送裸字符串 "HeartBeat"，服务端原样回显（回显帧不当作业务帧）
 */
export function wsUrl(target, path) {
  const base = (target || '').trim() || 'localhost:7002'
  const host = base.includes('://') ? base.replace(/^https?:\/\//, '') : base
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${host}${path}`
}

/**
 * 创建 WS 流：立即建连，返回 subscribe / close 控制句柄
 * @param {Object}   opts
 * @param {string}   opts.url          ws:// 完整地址（wsUrl 拼接）
 * @param {number}   opts.heartbeatMs  心跳发送间隔（默认 10 秒）
 * @param {Function} opts.onState      状态回调：connecting | open | reconnecting | closed
 * @param {Function} opts.onFrame      业务帧回调（心跳回显帧已过滤）
 */
export function createWsStream({ url, heartbeatMs = 10000, onState, onFrame }) {
  let ws = null
  let timer = null
  let closed = false
  let subFrame = null // 最近一次订阅帧，重连后自动重发

  const setState = (s) => onState?.(s)

  function send(v) {
    if (ws?.readyState === WebSocket.OPEN) ws.send(v)
  }

  function open() {
    setState('connecting')
    ws = new WebSocket(url)
    ws.onopen = () => {
      setState('open')
      if (subFrame) send(JSON.stringify(subFrame)) // 重连补发订阅
      timer = setInterval(() => send('HeartBeat'), heartbeatMs)
    }
    ws.onmessage = (e) => {
      if (e.data === 'HeartBeat') return // 心跳回显不视为业务帧
      let frame = e.data
      try {
        frame = JSON.parse(e.data)
      } catch {
        /* 非 JSON 帧保留原始文本 */
      }
      onFrame?.(frame)
    }
    ws.onclose = () => {
      clearInterval(timer)
      setState(closed ? 'closed' : 'reconnecting')
      if (!closed) setTimeout(open, 2000) // 断线 2 秒后自动重连
    }
    ws.onerror = () => ws.close()
  }

  /** 订阅：保存帧供重连重发，连接未就绪时静默缓存，onopen 后自动补发 */
  function subscribe(frame) {
    subFrame = frame
    send(JSON.stringify(frame))
  }

  function close() {
    closed = true
    clearInterval(timer)
    ws?.close()
  }

  open()
  return { subscribe, close }
}
