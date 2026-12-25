<template>
  <div class="algo-visualizer">
    <!-- 頂部測資輸入與模式區 -->
    <div class="input-card">
      <div class="input-header">
        <div class="mode-switch">
          <button
            :class="['mode-btn', { active: mode === 'graph' }]"
            @click="switchMode('graph')"
          >
            節點圖 (Graph)
          </button>
          <button
            :class="['mode-btn', { active: mode === 'grid' }]"
            @click="switchMode('grid')"
          >
            2D 迷宮 (Grid)
          </button>
        </div>

        <label class="filter-toggle">
          <input type="checkbox" :checked="filterSteps" @change="toggleFilter" />
          <span>僅顯示關鍵步驟</span>
        </label>
      </div>

      <div class="input-body">
        <textarea
          v-model="rawInput"
          rows="5"
          class="testcase-input"
          spellcheck="false"
        ></textarea>
        <div class="input-side">
          <p class="format-hint" v-if="mode === 'graph'">
            <strong>測資格式：</strong><br />
            第 1 行：<code>V E 起點</code>（1-based）<br />
            後 E 行：無向邊 <code>u v</code>
          </p>
          <p class="format-hint" v-else>
            <strong>測資格式：</strong><br />
            第 1 行：<code>R C</code><br />
            後 R 行：<code>S</code>起點 <code>E</code>終點(可選) <code>#</code>牆 <code>.</code>路
          </p>
          <button class="apply-btn" @click="applyInput">套用測資</button>
        </div>
      </div>

      <div v-if="errorMsg" class="error-banner">{{ errorMsg }}</div>
    </div>

    <!-- 中間分頁與播放控制列 -->
    <div class="toolbar">
      <div class="view-tabs">
        <button
          :class="['tab-btn', { active: viewMode === 'visual' }]"
          @click="viewMode = 'visual'"
        >
          圖形視覺化
        </button>
        <button
          :class="['tab-btn', { active: viewMode === 'debugger' }]"
          @click="viewMode = 'debugger'"
        >
          除錯器模式 (Debugger)
        </button>
      </div>

      <div class="step-controls">
        <button class="ctrl-btn" @click="reset">重置</button>
        <button class="ctrl-btn" @click="prevStep" :disabled="stepIdx === 0 || isPlaying">
          上一步
        </button>
        <button class="ctrl-btn" @click="cycleSpeed" title="切換自動播放速度">
          {{ speedLabel }}
        </button>
        <button class="ctrl-btn play-btn" @click="togglePlay">
          {{ isPlaying ? '暫停' : '自動播放' }}
        </button>
        <button class="ctrl-btn next-btn" @click="nextStep" :disabled="isFinished || isPlaying">
          下一步
        </button>
      </div>
    </div>

    <!-- 分頁 1：圖形視覺化 -->
    <div v-if="viewMode === 'visual'" class="visual-stage">
      <div class="canvas-area">
        <!-- 節點圖 SVG -->
        <svg
          v-if="mode === 'graph'"
          :width="graphLayout.width"
          :height="graphLayout.height"
          :viewBox="`0 0 ${graphLayout.width} ${graphLayout.height}`"
          class="graph-svg"
        >
          <path
            v-for="(edge, idx) in graphLayout.edges"
            :key="idx"
            :d="edge.d"
            fill="none"
            class="edge-line"
            :class="{ 'edge-active': isEdgeActive(edge.u, edge.v) }"
          />
          <g v-for="node in graphLayout.nodes" :key="node.id">
            <circle
              :cx="node.x"
              :cy="node.y"
              r="22"
              class="node-circle"
              :class="[getNodeStatus(node.id), { checking: currentState.checking === node.id }]"
            />
            <text
              :x="node.x"
              :y="node.y + 5"
              text-anchor="middle"
              class="node-label"
              :class="getNodeStatus(node.id)"
            >
              {{ node.id }}
            </text>
            <g v-if="currentState.dis[node.id] !== undefined && currentState.dis[node.id] !== -1">
              <rect
                :x="node.x - 16"
                :y="node.y + 18"
                width="32"
                height="16"
                rx="4"
                class="dis-badge-bg"
              />
              <text :x="node.x" :y="node.y + 30" text-anchor="middle" class="dis-badge-text">
                d:{{ currentState.dis[node.id] }}
              </text>
            </g>
          </g>
        </svg>

        <!-- 2D 網格迷宮 -->
        <div v-else class="grid-wrapper">
          <div v-for="(row, r) in parsedGrid.cells" :key="r" class="grid-row">
            <div
              v-for="(ch, c) in row"
              :key="c"
              class="grid-cell"
              :class="[getCellStatus(r, c, ch), { checking: currentState.checking === `${r},${c}` }]"
            >
              <span class="cell-coord">({{ r }},{{ c }})</span>
              <span class="cell-symbol">
                {{ ch === '#' ? '🧱' : ch === 'S' ? 'S' : ch === 'E' ? 'E' : '' }}
              </span>
              <span
                v-if="ch !== '#' && currentState.dis[`${r},${c}`] !== undefined && currentState.dis[`${r},${c}`] !== -1"
                class="cell-dis"
              >
                d={{ currentState.dis[`${r},${c}`] }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 視覺化底部 Queue 即時列與圖例 -->
      <div class="visual-footer">
        <div class="queue-strip">
          <span class="strip-title">Queue (Front → Back)：</span>
          <span v-if="!currentState.qReady" class="empty-q">尚未宣告</span>
          <span v-else-if="currentState.queue.length === 0" class="empty-q">空</span>
          <span v-for="(item, i) in currentState.queue" :key="i" class="q-chip">
            {{ item }}
          </span>
        </div>

        <div class="legend">
          <span><i class="dot idle"></i>未造訪</span>
          <span><i class="dot queued"></i>在 Queue 中</span>
          <span><i class="dot current"></i>當前展開</span>
          <span><i class="dot done"></i>已完成</span>
          <span v-if="mode === 'grid'"><i class="dot path"></i>最短路徑</span>
        </div>
      </div>
    </div>

    <!-- 分頁 2：除錯器模式 -->
    <div v-else class="debugger-stage">
      <div class="code-pane">
        <div
          v-for="(line, idx) in activeCode"
          :key="idx"
          class="code-row"
          :class="{ 'line-active': currentState.line === idx + 1 }"
        >
          <span class="line-num">{{ idx + 1 }}</span>
          <span class="line-code">{{ line }}</span>
        </div>
      </div>

      <div class="vars-pane">
        <div class="var-section">
          <div class="var-title">Queue (佇列狀態)</div>
          <div class="dbg-queue">
            <span v-if="!currentState.qReady" class="dbg-muted">(尚未建立)</span>
            <span v-else-if="currentState.queue.length === 0" class="dbg-muted">(empty)</span>
            <span v-for="(item, i) in currentState.queue" :key="i" class="dbg-q-box">
              {{ item }}
            </span>
          </div>
        </div>

        <div class="var-section">
          <div class="var-title">Variables (變數監看)</div>
          <div class="var-kv-list">
            <div v-if="Object.keys(currentState.vars).length === 0" class="dbg-muted">
              (尚無區域變數)
            </div>
            <div v-for="(val, key) in currentState.vars" :key="key" class="var-kv">
              <span class="var-k">{{ key }}:</span>
              <span class="var-v">{{ val }}</span>
            </div>
          </div>
        </div>

        <div class="var-section">
          <div class="var-title">dis 陣列</div>
          <div v-if="!currentState.disReady" class="dbg-muted">(尚未建立)</div>
          <div v-else-if="mode === 'graph'" class="dis-scroll">
            <div class="dis-array">
              <div v-for="id in parsedGraph.V" :key="id" class="dis-cell">
                <span class="dis-idx">{{ id }}</span>
                <span
                  class="dis-val"
                  :class="{ visited: currentState.dis[id] !== -1 }"
                >
                  {{ currentState.dis[id] }}
                </span>
              </div>
            </div>
          </div>
          <div v-else class="dis-scroll">
            <div class="dis-matrix">
              <div v-for="r in parsedGrid.R" :key="r" class="dis-matrix-row">
                <span
                  v-for="c in parsedGrid.C"
                  :key="c"
                  class="dis-m-cell"
                  :class="{
                    wall: parsedGrid.cells[r - 1][c - 1] === '#',
                    visited: currentState.dis[`${r - 1},${c - 1}`] !== -1
                  }"
                >
                  {{ parsedGrid.cells[r - 1][c - 1] === '#' ? '#' : currentState.dis[`${r - 1},${c - 1}`] }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="var-section">
          <div class="var-title">Output (執行結果)</div>
          <div class="dbg-output">{{ currentState.msg }}</div>
        </div>
      </div>
    </div>

    <!-- 底部步驟說明卡片 -->
    <div class="step-card">
      <div class="step-counter">
        步驟：{{ stepIdx }} / {{ Math.max(0, activeSteps.length - 1) }}
        <span class="step-line-tag">（第 {{ currentState.line }} 行）</span>
      </div>
      <div class="step-text">{{ currentState.msg }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'

const DEFAULT_GRAPH = `6 5 2\n1 2\n1 3\n2 4\n2 5\n3 6`
const DEFAULT_GRID = `5 5\nS.#..\n..#..\n#...#\n..#..\n..#.E`

const mode = ref('graph')
const viewMode = ref('visual')
const filterSteps = ref(false)
const rawInput = ref(DEFAULT_GRAPH)
const errorMsg = ref('')
const stepIdx = ref(0)
const isPlaying = ref(false)
const speedLevels = [
  { label: '1x', ms: 600 },
  { label: '2x', ms: 300 },
  { label: '4x', ms: 120 }
]
const speedIdx = ref(0)
let timer = null

const parsedGraph = ref({ V: 6, start: 2, adj: {}, edges: [] })
const parsedGrid = ref({ R: 5, C: 5, cells: [], start: [0, 0], end: [4, 4] })
const allSteps = ref([])

const speedLabel = computed(() => speedLevels[speedIdx.value].label)

const activeSteps = computed(() =>
  filterSteps.value ? allSteps.value.filter((s) => s.isKey) : allSteps.value
)

const activeCode = computed(() => {
  if (mode.value === 'graph') {
    const s = parsedGraph.value.start
    return [
      'queue<int> q;',
      'vector<int> dis(n+1,-1);',
      `dis[${s}] = 0;`,
      `q.push(${s});`,
      'while(q.size()){',
      '    int u = q.front();',
      '    q.pop();',
      '    for(auto v:g[u]){',
      '        if(dis[v]!=-1) continue;',
      '        dis[v] = dis[u] + 1;',
      '        q.push(v);',
      '    }',
      '}'
    ]
  } else {
    const [sr, sc] = parsedGrid.value.start
    return [
      'int dir[4][2] = {{-1,0},{0,1},{1,0},{0,-1}};',
      'queue<pair<int,int>> q;',
      'vector<vector<int>> dis(R,vector<int>(C,-1));',
      `dis[${sr}][${sc}] = 0;`,
      `q.push({${sr},${sc}});`,
      'while(q.size()){',
      '    auto [ux,uy] = q.front();',
      '    q.pop();',
      "    if(g[ux][uy]=='E') break;",
      '    for(int d=0;d<4;d++){',
      '        int vx = ux+dir[d][0], vy = uy+dir[d][1];',
      '        if(vx<0||vx>=R||vy<0||vy>=C) continue;',
      "        if(g[vx][vy]=='#'||dis[vx][vy]!=-1) continue;",
      '        dis[vx][vy] = dis[ux][uy] + 1;',
      '        q.push({vx,vy});',
      '    }',
      '}'
    ]
  }
})

const currentState = computed(() => activeSteps.value[stepIdx.value] || {
  origIdx: 0,
  msg: '',
  line: 1,
  current: null,
  checking: null,
  edge: null,
  queue: [],
  qReady: false,
  dis: {},
  disReady: false,
  done: [],
  path: [],
  vars: {},
  isKey: true
})

const isFinished = computed(() => stepIdx.value >= activeSteps.value.length - 1)

// 根據 BFS 層次動態計算畫布尺寸與節點座標
const graphLayout = computed(() => {
  const { V, start, adj, edges } = parsedGraph.value
  const layer = {}
  const q = [start]
  layer[start] = 0
  let maxLayer = 0

  while (q.length > 0) {
    const u = q.shift()
    for (const v of adj[u] || []) {
      if (layer[v] === undefined) {
        layer[v] = layer[u] + 1
        maxLayer = Math.max(maxLayer, layer[v])
        q.push(v)
      }
    }
  }

  let hasDisconnected = false
  for (let i = 1; i <= V; i++) {
    if (layer[i] === undefined) {
      hasDisconnected = true
      layer[i] = maxLayer + 1
    }
  }

  const totalLayers = maxLayer + (hasDisconnected ? 2 : 1)
  const groups = Array.from({ length: totalLayers }, () => [])
  for (let i = 1; i <= V; i++) groups[layer[i]].push(i)

  const maxPerRow = Math.max(...groups.map((g) => g.length), 1)
  const width = Math.max(520, maxPerRow * 92 + 60)
  const rowGap = 80
  const topPad = 42
  const bottomPad = 56
  const height = Math.max(220, (totalLayers - 1) * rowGap + topPad + bottomPad)

  const pos = {}
  const nodes = []
  groups.forEach((group, lv) => {
    const stepX = width / (group.length + 1)
    group.forEach((id, idx) => {
      const x = Math.round(stepX * (idx + 1))
      const y = topPad + lv * rowGap
      pos[id] = { x, y, layer: lv, col: idx }
      nodes.push({ id, x, y })
    })
  })

  const svgEdges = edges.map(([u, v]) => {
    const p1 = pos[u]
    const p2 = pos[v]
    if (!p1 || !p2) return { u, v, d: '' }
    if (p1.layer === p2.layer && Math.abs(p1.col - p2.col) > 1) {
      const mx = (p1.x + p2.x) / 2
      const my = p1.y - 38
      return { u, v, d: `M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}` }
    }
    return { u, v, d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}` }
  })

  return { width, height, nodes, edges: svgEdges }
})

function buildGraphSteps(V, start, adj) {
  const res = []
  const dis = {}
  let qReady = false
  let disReady = false
  const done = []
  const q = []

  const record = (msg, line, current = null, checking = null, edge = null, vars = {}, isKey = false) => {
    res.push({
      origIdx: res.length,
      msg,
      line,
      current,
      checking,
      edge,
      queue: [...q],
      qReady,
      dis: { ...dis },
      disReady,
      done: [...done],
      path: [],
      vars: { ...vars },
      isKey
    })
  }

  qReady = true
  record('宣告空的佇列 q', 1)

  disReady = true
  for (let i = 1; i <= V; i++) dis[i] = -1
  record(`建立大小為 ${V + 1} 的 dis 陣列，全部設為 -1`, 2)

  dis[start] = 0
  record(`將 dis[${start}] 設為 0`, 3)

  q.push(start)
  record(`將起點 ${start} 放入 q（dis[${start}] = 0，q = {${q.join(', ')}}）`, 4, null, null, null, {}, true)

  while (q.length > 0) {
    record(`檢查 q.size() 為 ${q.length}（非 0），進入迴圈`, 5)

    const u = q[0]
    record(`讀取 q.front()，取得 u = ${u}`, 6, u, null, null, { u, 'dis[u]': dis[u] })

    q.shift()
    record(
      `移除並展開 q 最前端的 ${u}（dis[${u}] = ${dis[u]}），目前 q = {${q.join(', ')}}`,
      7,
      u,
      null,
      null,
      { u, 'dis[u]': dis[u] },
      true
    )

    const neighbors = adj[u] || []
    if (neighbors.length === 0) {
      record(`遍歷 g[${u}]，沒有相鄰節點，跳過迴圈`, 8, u, null, null, { u, 'dis[u]': dis[u] })
    } else {
      for (const v of neighbors) {
        record(`遍歷 g[${u}]，取得鄰居 v = ${v}`, 8, u, v, [u, v], { u, v, 'dis[u]': dis[u], 'dis[v]': dis[v] })

        if (dis[v] !== -1) {
          record(`判斷 dis[${v}] = ${dis[v]} != -1 成立，執行 continue 跳過`, 9, u, v, [u, v], { u, v, 'dis[u]': dis[u], 'dis[v]': dis[v] })
          continue
        } else {
          record(`判斷 dis[${v}] = -1 != -1 不成立，繼續往下執行`, 9, u, v, [u, v], { u, v, 'dis[u]': dis[u], 'dis[v]': dis[v] })
        }

        dis[v] = dis[u] + 1
        record(`更新 dis[${v}] = dis[${u}] + 1 = ${dis[v]}`, 10, u, v, [u, v], { u, v, 'dis[u]': dis[u], 'dis[v]': dis[v] })

        q.push(v)
        record(
          `將新節點 ${v} 放入 q（dis[${v}] = ${dis[v]}，q = {${q.join(', ')}}）`,
          11,
          u,
          v,
          [u, v],
          { u, v, 'dis[u]': dis[u], 'dis[v]': dis[v] },
          true
        )
      }
    }
    done.push(u)
  }

  record('檢查 q.size() 為 0，條件不成立，結束迴圈', 5, null, null, null, {}, true)
  return res
}

function buildGridSteps(R, C, cells, start, end) {
  const res = []
  const dis = {}
  const parent = {}
  let qReady = false
  let disReady = false
  const done = []
  const q = []
  const dx = [-1, 0, 1, 0]
  const dy = [0, 1, 0, -1]
  const dirNames = ['上', '右', '下', '左']

  const fmtQ = () => q.map(([r, c]) => `(${r},${c})`).join(', ')

  const record = (msg, line, current = null, checking = null, vars = {}, path = [], isKey = false) => {
    res.push({
      origIdx: res.length,
      msg,
      line,
      current,
      checking,
      edge: null,
      queue: q.map(([r, c]) => `(${r},${c})`),
      qReady,
      dis: { ...dis },
      disReady,
      done: [...done],
      path: [...path],
      vars: { ...vars },
      isKey
    })
  }

  record('宣告方向陣列 dir（依序為上、右、下、左）', 1)

  qReady = true
  record('宣告空的座標佇列 q', 2)

  disReady = true
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) dis[`${r},${c}`] = -1
  }
  record(`建立 ${R}×${C} 的 dis 陣列，全部設為 -1`, 3)

  const [sr, sc] = start
  dis[`${sr},${sc}`] = 0
  record(`將 dis[${sr}][${sc}] 設為 0`, 4)

  q.push([sr, sc])
  record(`將起點 (${sr},${sc}) 放入 q（dis = 0，q = {${fmtQ()}}）`, 5, null, null, {}, [], true)

  let foundEnd = false

  while (q.length > 0) {
    record(`檢查 q.size() 為 ${q.length}（非 0），進入迴圈`, 6)

    const [ux, uy] = q[0]
    const uKey = `${ux},${uy}`
    record(`讀取 q.front()，取得 ux = ${ux}, uy = ${uy}`, 7, uKey, null, { ux, uy, 'dis[ux][uy]': dis[uKey] })

    q.shift()
    record(
      `移除並展開 q 最前端的 (${ux},${uy})（dis = ${dis[uKey]}），目前 q = {${fmtQ()}}`,
      8,
      uKey,
      null,
      { ux, uy, 'dis[ux][uy]': dis[uKey] },
      [],
      true
    )

    if (cells[ux][uy] === 'E') {
      foundEnd = true
      const shortestPath = []
      let cur = uKey
      while (cur) {
        shortestPath.push(cur)
        cur = parent[cur]
      }
      shortestPath.reverse()
      record(
        `判斷 g[${ux}][${uy}] == 'E' 成立，執行 break 結束搜尋（最短距離 = ${dis[uKey]}）`,
        9,
        uKey,
        null,
        { ux, uy, 'dis[ux][uy]': dis[uKey] },
        shortestPath,
        true
      )
      break
    } else {
      record(
        `判斷 g[${ux}][${uy}]（'${cells[ux][uy]}'）== 'E' 不成立，繼續往下執行`,
        9,
        uKey,
        null,
        { ux, uy, 'dis[ux][uy]': dis[uKey] }
      )
    }

    for (let d = 0; d < 4; d++) {
      record(`方向迴圈 d = ${d}（${dirNames[d]}）`, 10, uKey, null, { ux, uy, d })

      const vx = ux + dx[d]
      const vy = uy + dy[d]
      const vKey = `${vx},${vy}`
      const inBounds = vx >= 0 && vx < R && vy >= 0 && vy < C
      record(
        `計算新座標 vx = ${ux}+(${dx[d]}) = ${vx}, vy = ${uy}+(${dy[d]}) = ${vy}`,
        11,
        uKey,
        inBounds ? vKey : null,
        { ux, uy, d, vx, vy }
      )

      if (!inBounds) {
        record(`判斷 (${vx},${vy}) 超出邊界成立，執行 continue 跳過`, 12, uKey, null, { ux, uy, d, vx, vy })
        continue
      } else {
        record(`判斷 (${vx},${vy}) 越界不成立，繼續往下執行`, 12, uKey, vKey, { ux, uy, d, vx, vy })
      }

      if (cells[vx][vy] === '#') {
        record(`判斷 g[${vx}][${vy}] == '#'（障礙物）成立，執行 continue 跳過`, 13, uKey, vKey, { ux, uy, d, vx, vy })
        continue
      } else if (dis[vKey] !== -1) {
        record(`判斷 dis[${vx}][${vy}] = ${dis[vKey]} != -1（已走過）成立，執行 continue 跳過`, 13, uKey, vKey, { ux, uy, d, vx, vy, 'dis[vx][vy]': dis[vKey] })
        continue
      } else {
        record(`判斷障礙物與已走過皆不成立，繼續往下執行`, 13, uKey, vKey, { ux, uy, d, vx, vy, 'dis[vx][vy]': dis[vKey] })
      }

      dis[vKey] = dis[uKey] + 1
      parent[vKey] = uKey
      record(
        `更新 dis[${vx}][${vy}] = dis[${ux}][${uy}] + 1 = ${dis[vKey]}`,
        14,
        uKey,
        vKey,
        { ux, uy, d, vx, vy, 'dis[vx][vy]': dis[vKey] }
      )

      q.push([vx, vy])
      record(
        `將 (${vx},${vy}) 放入 q（dis = ${dis[vKey]}，q = {${fmtQ()}}）`,
        15,
        uKey,
        vKey,
        { ux, uy, d, vx, vy, 'dis[vx][vy]': dis[vKey] },
        [],
        true
      )
    }
    done.push(uKey)
  }

  if (!foundEnd) {
    const suffix = end ? '（未抵達終點 E）' : ''
    record(`檢查 q.size() 為 0，條件不成立，結束迴圈${suffix}`, 6, null, null, {}, [], true)
  }

  return res
}

function applyInput() {
  stopTimer()
  errorMsg.value = ''
  const lines = rawInput.value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines.length === 0) {
    errorMsg.value = '請輸入測資內容。'
    return
  }

  if (mode.value === 'graph') {
    const header = lines[0].split(/\s+/).map(Number)
    if (header.length < 3 || header.some(Number.isNaN)) {
      errorMsg.value = '第 1 行格式錯誤，請輸入三個整數：V E 起點（例如：6 5 2）。'
      return
    }
    const [V, E, start] = header
    if (V < 1 || E < 0) {
      errorMsg.value = '節點數 V 需至少為 1，邊數 E 不可小於 0。'
      return
    }
    if (start < 1 || start > V) {
      errorMsg.value = `起點必須介於 1 到 ${V} 之間。`
      return
    }
    if (lines.length - 1 < E) {
      errorMsg.value = `邊的數量不足：宣告了 ${E} 條邊，但下方只有 ${lines.length - 1} 行。`
      return
    }

    const adj = {}
    for (let i = 1; i <= V; i++) adj[i] = []
    const edges = []
    const seen = new Set()

    for (let i = 1; i <= E; i++) {
      const parts = lines[i].split(/\s+/).map(Number)
      if (parts.length < 2 || parts.some(Number.isNaN)) {
        errorMsg.value = `第 ${i + 1} 行邊格式錯誤，請輸入兩個節點編號 u v。`
        return
      }
      const [u, v] = parts
      if (u < 1 || u > V || v < 1 || v > V) {
        errorMsg.value = `第 ${i + 1} 行節點超出範圍（需介於 1 ~ ${V}）。`
        return
      }
      if (u === v) continue
      const key = u < v ? `${u}-${v}` : `${v}-${u}`
      if (!seen.has(key)) {
        seen.add(key)
        adj[u].push(v)
        adj[v].push(u)
        edges.push([u, v])
      }
    }

    parsedGraph.value = { V, start, adj, edges }
    allSteps.value = buildGraphSteps(V, start, adj)
    stepIdx.value = 0
  } else {
    const header = lines[0].split(/\s+/).map(Number)
    if (header.length < 2 || header.some(Number.isNaN)) {
      errorMsg.value = '第 1 行格式錯誤，請輸入兩個整數：R C（例如：5 5）。'
      return
    }
    const [R, C] = header
    if (R < 1 || C < 1) {
      errorMsg.value = '列數 R 與行數 C 皆須至少為 1。'
      return
    }
    if (lines.length - 1 < R) {
      errorMsg.value = `地圖列數不足：宣告了 ${R} 列，但下方只有 ${lines.length - 1} 行。`
      return
    }

    const cells = []
    let start = null
    let end = null

    for (let r = 0; r < R; r++) {
      const spaced = lines[r + 1].split(/\s+/)
      const row = spaced.length === C ? spaced : lines[r + 1].replace(/\s+/g, '').split('')
      if (row.length !== C) {
        errorMsg.value = `第 ${r + 2} 行長度為 ${row.length}，與宣告的行數 C=${C} 不符。`
        return
      }
      const normRow = row.map((ch, c) => {
        const up = ch.toUpperCase()
        if (up === 'S') {
          start = [r, c]
          return 'S'
        }
        if (up === 'E') {
          end = [r, c]
          return 'E'
        }
        return up === '#' ? '#' : '.'
      })
      cells.push(normRow)
    }

    if (!start) {
      errorMsg.value = '地圖中找不到起點 S，請標記一個 S 作為起點。'
      return
    }

    parsedGrid.value = { R, C, cells, start, end }
    allSteps.value = buildGridSteps(R, C, cells, start, end)
    stepIdx.value = 0
  }
}

function toggleFilter(e) {
  const curOrig = currentState.value.origIdx ?? 0
  filterSteps.value = e.target.checked
  const list = activeSteps.value
  if (!filterSteps.value) {
    stepIdx.value = Math.min(curOrig, Math.max(0, list.length - 1))
  } else {
    let target = 0
    for (let i = 0; i < list.length; i++) {
      if (list[i].origIdx <= curOrig) target = i
      else break
    }
    stepIdx.value = target
  }
}

function switchMode(newMode) {
  if (mode.value === newMode) return
  mode.value = newMode
  rawInput.value = newMode === 'graph' ? DEFAULT_GRAPH : DEFAULT_GRID
  applyInput()
}

function isEdgeActive(u, v) {
  const e = currentState.value.edge
  return e && ((e[0] === u && e[1] === v) || (e[0] === v && e[1] === u))
}

function getNodeStatus(id) {
  const s = currentState.value
  if (s.current === id) return 'current'
  if (s.done.includes(id)) return 'done'
  if (s.queue.includes(id)) return 'queued'
  return 'idle'
}

function getCellStatus(r, c, ch) {
  if (ch === '#') return 'wall'
  const key = `${r},${c}`
  const s = currentState.value
  if (s.path.includes(key)) return 'path'
  if (s.current === key) return 'current'
  if (s.done.includes(key)) return 'done'
  if (s.queue.includes(`(${r},${c})`)) return 'queued'
  return 'idle'
}

function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  isPlaying.value = false
}

function prevStep() {
  if (stepIdx.value > 0) stepIdx.value--
}

function nextStep() {
  if (!isFinished.value) stepIdx.value++
  else stopTimer()
}

function togglePlay() {
  if (isPlaying.value) return stopTimer()
  if (isFinished.value) stepIdx.value = 0
  isPlaying.value = true
  timer = setInterval(nextStep, speedLevels[speedIdx.value].ms)
}

function cycleSpeed() {
  speedIdx.value = (speedIdx.value + 1) % speedLevels.length
  if (isPlaying.value) {
    clearInterval(timer)
    timer = setInterval(nextStep, speedLevels[speedIdx.value].ms)
  }
}

function reset() {
  stopTimer()
  stepIdx.value = 0
}

applyInput()
onUnmounted(stopTimer)
</script>

<style scoped>
.algo-visualizer {
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  border-radius: 12px;
  padding: 20px;
  margin: 20px 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 頂部測資卡片 */
.input-card {
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.input-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.mode-switch {
  display: flex;
  align-items: center;
  gap: 8px;
}
.mode-btn {
  padding: 6px 14px;
  border-radius: 7px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
}
.mode-btn.active {
  background: var(--vp-c-brand-1);
  color: #fff;
  border-color: var(--vp-c-brand-1);
}
.filter-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  cursor: pointer;
  user-select: none;
}
.filter-toggle input {
  width: 15px;
  height: 15px;
  accent-color: var(--vp-c-brand-1);
  cursor: pointer;
}
.input-body {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 14px;
  align-items: stretch;
}
.testcase-input {
  width: 100%;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.9rem;
  line-height: 1.45;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  resize: vertical;
  box-sizing: border-box;
}
.testcase-input:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
}
.input-side {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
}
.format-hint {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.55;
  color: var(--vp-c-text-2);
}
.apply-btn {
  align-self: flex-start;
  padding: 8px 18px;
  border-radius: 8px;
  border: none;
  background: #4f7df3;
  color: #fff;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
}
.apply-btn:hover {
  background: #3b68e0;
}
.error-banner {
  background: rgba(239, 68, 68, 0.12);
  color: #dc2626;
  border: 1px solid rgba(239, 68, 68, 0.35);
  border-radius: 7px;
  padding: 8px 12px;
  font-size: 0.85rem;
  font-weight: 600;
}

/* 中間控制列 */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.view-tabs, .step-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tab-btn {
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
}
.tab-btn.active {
  background: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
.ctrl-btn {
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
}
.ctrl-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.play-btn {
  border-color: #10b981;
  color: #059669;
}
.next-btn {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: #fff;
}

/* 分頁 1：圖形視覺化 */
.visual-stage {
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.canvas-area {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-height: 230px;
  max-height: 480px;
  overflow: auto;
  padding: 6px;
}
.graph-svg {
  flex-shrink: 0;
}
.edge-line {
  stroke: #cbd5e1;
  stroke-width: 3;
}
.dark .edge-line {
  stroke: #475569;
}
.edge-active {
  stroke: #ef4444;
  stroke-width: 4.5;
}
.node-circle {
  stroke-width: 2.5;
  transition: fill 0.15s, stroke 0.15s;
}
.node-circle.idle { fill: #e2e8f0; stroke: #94a3b8; }
.dark .node-circle.idle { fill: #334155; stroke: #64748b; }
.node-circle.queued { fill: #fbbf24; stroke: #d97706; }
.node-circle.current { fill: #ef4444; stroke: #b91c1c; }
.node-circle.done { fill: #10b981; stroke: #047857; }
.node-circle.checking { stroke: #3b82f6; stroke-width: 4.5; }

.node-label { font-weight: 800; font-size: 15px; pointer-events: none; }
.node-label.idle { fill: #1e293b; }
.dark .node-label.idle { fill: #f8fafc; }
.node-label.queued { fill: #1f2937; }
.node-label.current, .node-label.done { fill: #ffffff; }

.dis-badge-bg { fill: #3b5bdb; }
.dis-badge-text { fill: #ffffff; font-size: 10.5px; font-weight: 700; }

/* 2D 網格 */
.grid-wrapper {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: auto;
}
.grid-row {
  display: flex;
  gap: 6px;
}
.grid-cell {
  width: 58px;
  height: 58px;
  flex-shrink: 0;
  border-radius: 9px;
  border: 2px solid #cbd5e1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  font-weight: 800;
  transition: 0.15s;
}
.grid-cell.idle { background: #f1f5f9; color: #334155; }
.dark .grid-cell.idle { background: #1e293b; border-color: #475569; color: #e2e8f0; }
.grid-cell.wall { background: #334155; border-color: #1e293b; color: #fff; }
.grid-cell.queued { background: #fbbf24; border-color: #d97706; color: #1f2937; }
.grid-cell.current { background: #ef4444; border-color: #b91c1c; color: #fff; }
.grid-cell.done { background: #10b981; border-color: #047857; color: #fff; }
.grid-cell.path { background: #6366f1; border-color: #4338ca; color: #fff; }
.grid-cell.checking { box-shadow: 0 0 0 3px #3b82f6; }

.cell-coord { position: absolute; top: 2px; left: 4px; font-size: 0.6rem; opacity: 0.65; font-weight: 600; }
.cell-symbol { font-size: 1rem; line-height: 1.1; }
.cell-dis { font-size: 0.7rem; margin-top: 2px; }

.visual-footer {
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 12px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.queue-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.strip-title { font-size: 0.84rem; font-weight: 700; color: var(--vp-c-text-2); }
.q-chip { background: #fbbf24; color: #1f2937; font-weight: 800; font-size: 0.82rem; padding: 2px 9px; border-radius: 6px; }
.empty-q { font-size: 0.82rem; color: var(--vp-c-text-3); }

.legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 0.8rem; color: var(--vp-c-text-2); }
.dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 4px; vertical-align: middle; }
.dot.idle { background: #cbd5e1; }
.dot.queued { background: #fbbf24; }
.dot.current { background: #ef4444; }
.dot.done { background: #10b981; }
.dot.path { background: #6366f1; }

/* 分頁 2：深色 Debugger */
.debugger-stage {
  background: #1a1b1e;
  color: #e5e7eb;
  border-radius: 10px;
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  overflow: hidden;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.code-pane {
  padding: 16px 0;
  border-right: 1px solid #2e3036;
  overflow-x: auto;
}
.code-row {
  display: flex;
  padding: 3px 16px;
  font-size: 0.84rem;
  line-height: 1.6;
  white-space: pre;
}
.code-row.line-active {
  background: rgba(16, 185, 129, 0.22);
  border-left: 3px solid #10b981;
  padding-left: 13px;
}
.line-num {
  width: 26px;
  color: #6b7280;
  user-select: none;
  flex-shrink: 0;
}
.vars-pane {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: #202124;
  min-width: 0;
}
.var-title {
  color: #4ade80;
  font-size: 0.84rem;
  font-weight: 700;
  padding-bottom: 6px;
  border-bottom: 1px solid #33363d;
  margin-bottom: 8px;
}
.dbg-queue { display: flex; flex-wrap: wrap; gap: 6px; max-height: 90px; overflow: auto; }
.dbg-q-box { background: #f59e0b; color: #111827; font-weight: 800; padding: 2px 8px; border-radius: 5px; font-size: 0.82rem; }
.dbg-muted { color: #9ca3af; font-size: 0.82rem; }
.var-kv-list { display: flex; flex-direction: column; gap: 4px; font-size: 0.84rem; }
.var-k { color: #60a5fa; margin-right: 6px; }
.var-v { color: #f3f4f6; }

.dis-scroll {
  max-height: 180px;
  overflow: auto;
}
.dis-array { display: flex; flex-wrap: wrap; gap: 5px; }
.dis-cell { display: flex; flex-direction: column; align-items: center; gap: 3px; }
.dis-idx { font-size: 0.72rem; color: #9ca3af; }
.dis-val {
  min-width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #4b5563;
  background: #2b2d31;
  border-radius: 4px;
  font-size: 0.82rem;
}
.dis-val.visited { border-color: #4ade80; color: #4ade80; }

.dis-matrix { display: flex; flex-direction: column; gap: 4px; }
.dis-matrix-row { display: flex; gap: 4px; }
.dis-m-cell {
  width: 28px;
  height: 26px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #4b5563;
  background: #2b2d31;
  border-radius: 4px;
  font-size: 0.76rem;
}
.dis-m-cell.wall { background: #111827; color: #6b7280; }
.dis-m-cell.visited { border-color: #4ade80; color: #4ade80; }

.dbg-output {
  font-style: italic;
  color: #d1d5db;
  font-size: 0.84rem;
  line-height: 1.5;
}

/* 底部步驟條 */
.step-card {
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-left: 4px solid var(--vp-c-brand-1);
  border-radius: 8px;
  padding: 14px 18px;
}
.step-counter {
  font-size: 0.82rem;
  color: var(--vp-c-text-2);
  margin-bottom: 4px;
}
.step-line-tag {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
.step-text {
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

@media (max-width: 820px) {
  .input-body, .debugger-stage {
    grid-template-columns: 1fr;
  }
  .code-pane {
    border-right: none;
    border-bottom: 1px solid #2e3036;
  }
}
</style>