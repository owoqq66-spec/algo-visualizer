import { defineConfig } from 'vitepress'

const algoSidebar = [
  {
    text: '🔍 搜尋演算法',
    items: [{ text: '二分搜尋法', link: '/binary-search' }]
  },
  {
    text: '🧱 資料結構',
    items: [{ text: '並查集 (DSU)', link: '/dsu' }]
  },
  {
    text: '🌊 圖論演算法',
    items: [{ text: '廣度優先搜尋 (BFS)', link: '/bfs' }]
  }
]

export default defineConfig({
  base: '/algo-visualizer/',
  title: "演算法視覺化",
  head: [
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;700&display=swap', rel: 'stylesheet' }],
    ['style', {}, ':root { --vp-font-family-base: "Inter", "Noto Sans TC", -apple-system, BlinkMacSystemFont, sans-serif; }']
  ],
  description: "Algo Visualizer",
  themeConfig: {
    // 1. 頂部導航列 (Nav)
    nav: [
      { text: '首頁', link: '/' },
      { text: '演算法大廳', link: '/algorithms' },
      { text: '開發日誌', link: '/dev-log' }
    ],

    // 2. 左側側邊欄 (Sidebar) - 僅在大廳與教學頁顯示
    sidebar: {
      '/algorithms': algoSidebar,
      '/binary-search': algoSidebar,
      '/dsu': algoSidebar,
      '/bfs': algoSidebar
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/owoqq66-spec' }
    ]
  }
})