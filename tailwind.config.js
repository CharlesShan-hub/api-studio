/** @type {import('tailwindcss').Config} */
// 深色主题 token：语义类（bg-panel / border-edge / text-body / text-muted / accent…）映射到 style.css 的 CSS 变量
export default {
  content: ['./index.html', './core/**/*.{vue,js}', './business/**/*.{vue,js}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['Consolas', '"SF Mono"', 'monospace'],
      },
      colors: {
        bg: 'var(--bg)',          // 主背景
        panel: 'var(--panel)',    // 次级背景（面板）
        'panel-2': 'var(--panel-2)', // 悬浮/高亮背景
        edge: 'var(--edge)',      // 边框
        'edge-soft': 'var(--edge-soft)', // 弱边框（表格行分隔）
        body: 'var(--text)',      // 正文文字
        muted: 'var(--muted)',    // 次要文字
        faint: 'var(--faint)',    // 占位/弱提示
        accent: 'var(--accent)',  // 强调色
        'accent-deep': 'var(--accent-deep)', // 按钮底色
        green: 'var(--green)',    // 成功圆点
        red: 'var(--red)',        // 错误文字
        'red-bg': 'var(--red-bg)',   // 错误块背景
        'red-edge': 'var(--red-edge)', // 错误块边框
        yellow: 'var(--yellow)',  // 高亮常量
        blue: 'var(--blue)',      // JSON key
        'j-key': 'var(--j-key)',  // JSON 高亮：key
        'j-str': 'var(--j-str)',  // JSON 高亮：字符串
        'j-num': 'var(--j-num)',  // JSON 高亮：数字
        'j-lit': 'var(--j-lit)',  // JSON 高亮：布尔/null
      },
    },
  },
  plugins: [],
}
