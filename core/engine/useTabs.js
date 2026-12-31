/* ====== 标签页管理 composable ======
 * 打开 / 切换 / 关闭 / 固定标签页；标题查注册表
 */
import { ref, computed } from 'vue'
import { getEndpoint } from './registry.js'

/** 从注册表取端点中文标题 */
export function cmdTitle(viewId) {
  const def = getEndpoint(viewId)
  return def ? def.title : viewId
}

export function useTabs() {
  const tabs = ref([])
  const activeTab = ref('')
  let nextTabId = 1

  /** 当前激活标签的 viewId，用于侧边栏高亮 */
  const activeView = computed(() => {
    const tab = tabs.value.find((t) => t.id === activeTab.value)
    return tab ? tab.viewId : ''
  })

  /** 打开调试页：相同命令已开则激活现有标签，避免重复堆叠 */
  function openTab(viewId) {
    const existing = tabs.value.find((t) => t.viewId === viewId)
    if (existing) {
      activeTab.value = existing.id
      return
    }
    const id = 'tab-' + nextTabId++
    tabs.value.push({ id, viewId, title: cmdTitle(viewId), pinned: false })
    activeTab.value = id
  }

  function switchTab(id) {
    activeTab.value = id
  }

  function closeTab(id) {
    const idx = tabs.value.findIndex((t) => t.id === id)
    if (idx === -1) return
    tabs.value.splice(idx, 1)
    if (tabs.value.length === 0) {
      activeTab.value = ''
      return
    }
    if (activeTab.value === id) {
      activeTab.value = tabs.value[Math.max(0, idx - 1)]?.id || ''
    }
  }

  function togglePin(id) {
    const tab = tabs.value.find((t) => t.id === id)
    if (tab) tab.pinned = !tab.pinned
  }

  /** 关闭全部标签页（项目切换时清空，避免残留其他项目的调试页） */
  function closeAll() {
    tabs.value = []
    activeTab.value = ''
  }

  return {
    tabs,
    activeTab,
    activeView,
    openTab,
    switchTab,
    closeTab,
    togglePin,
    closeAll,
  }
}
