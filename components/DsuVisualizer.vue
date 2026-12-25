<template>
  <div class="algo-visualizer">
    <!-- 頂部測資輸入與優化設定 -->
    <div class="input-card">
      <div class="input-header">
        <div class="opt-group">
          <label class="filter-toggle">
            <input type="checkbox" v-model="usePathCompression" />
            <span>啟用路徑壓縮 (Path Compression)</span>
          </label>
          <label class="filter-toggle">
            <input type="checkbox" v-model="useUnionBySize" />
            <span>啟用按大小合併 (Union by Size)</span>
          </label>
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
          <p class="format-hint">
            <strong>測資格式：</strong><br />
            第 1 行：<code>n q</code>（節點 1 ~ n，共 q 筆操作）<br />
            後 q 行：<code>U a b</code>（合併）或 <code>F a</code>（查詢）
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
          樹狀視覺化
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

    <!-- 分頁 1：樹狀視覺化 -->
    <div v-if="viewMode === 'visual'" class="visual-stage">
      <div class="canvas-area">
        <div
          class="canvas-wrapper"
          :style="{ width: canvasWidth + 'px', height: canvasHeight + 'px' }"
        >
          <svg :width="canvasWidth" :height="canvasHeight" class="dsu-svg">
            <defs>
              <marker
                id="dsu-arrowhead"
                markerWidth="10"
                markerHeight="7"
                refX="22"
                refY="3.5"
                orient="auto"
              >
                <polygon points="0 0, 10 3.5, 0 7" fill="#94a3b8"></polygon>
              </marker>
            </defs>

            <g v-for="i in parsedN" :key="'edge-' + i">
              <path
                v-if="currentState.parent[i] !== i"
                :d="calculatePath(nodes[i], nodes[currentState.parent[i]])"
                marker-end="url(#dsu-arrowhead)"
                fill="transparent"
                stroke-width="2"
                class="smooth-path"
              ></path>
            </g>
          </svg>

          <div class="nodes-container">
            <div
              v-for="i in parsedN"
              :key="'node-' + i"
              class="dsu-node"
              :class="{ 'is-root': currentState.parent[i] === i }"
              :style="{ left: nodes[i]?.x + 'px', top: nodes[i]?.y + 'px' }"
            >
              {{ i }}
              <span
                class="size-badge"
                v-if="currentState.parent[i] === i && useUnionBySize"
              >
                sz:{{ currentState.size[i] }}
              </span>
            </div>

            <div
              v-if="currentState.tracer !== null && nodes[currentState.tracer]"
              class="tracer-ring"
              :style="{
                left: nodes[currentState.tracer].x + 'px',
                top: nodes[currentState.tracer].y + 'px'
              }"
            ></div>
          </div>
        </div>
      </div>

      <div class="visual-footer">
        <div class="op-strip">
          <span class="strip-title">當前操作：</span>
          <span class="op-chip">{{ currentState.opLabel || '初始化' }}</span>
        </div>
        <div class="legend">
          <span><i class="dot root"></i>根節點 (組長)</span>
          <span><i class="dot child"></i>一般節點</span>
          <span><i class="dot tracer"></i>目前追蹤節點</span>
        </div>
      </div>
    </div>

    <!-- 分頁 2：除錯器模式 -->
    <div v-else class="debugger-stage">
      <div class="code-pane">
        <div
          v-for="(line, idx) in dynamicCodeLines"
          :key="line.id"
          class="code-row"
          :class="{ 'line-active': currentState.lineId === line.id }"
        >
          <span class="line-num">{{ idx + 1 }}</span>
          <span class="line-code">{{ line.text }}</span>
        </div>
      </div>

      <div class="vars-pane">
        <div class="var-section">
          <div class="var-title">Variables (變數監看)</div>
          <div class="var-kv-list">
            <div class="var-kv">
              <span class="var-k">操作:</span>
              <span class="var-v">{{ currentState.opLabel || '初始化' }}</span>
            </div>
            <div v-for="(val, key) in currentState.vars" :key="key" class="var-kv">
              <span class="var-k">{{ key }}:</span>
              <span class="var-v">{{ val }}</span>
            </div>
          </div>
        </div>

        <div class="var-section">
          <div class="var-title">記憶中的組長 (par 陣列)</div>
          <div class="dis-scroll">
            <div class="dis-array">
              <div v-for="i in parsedN" :key="'par-' + i" class="dis-cell">
                <span class="dis-idx">{{ i }}</span>
                <span
                  class="dis-val"
                  :class="{ visited: currentState.parent[i] === i }"
                >
                  {{ currentState.parent[i] }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div v-if="useUnionBySize" class="var-section">
          <div class="var-title">群組大小 (sz 陣列，僅根節點有效)</div>
          <div class="dis-scroll">
            <div class="dis-array">
              <div v-for="i in parsedN" :key="'sz-' + i" class="dis-cell">
                <span class="dis-idx">{{ i }}</span>
                <span
                  class="dis-val"
                  :class="{ visited: currentState.parent[i] === i }"
                >
                  {{ currentState.size[i] }}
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
        <span v-if="currentLineNum" class="step-line-tag">（第 {{ currentLineNum }} 行）</span>
      </div>
      <div class="step-text">{{ currentState.msg }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'

const DEFAULT_INPUT = `8 7
U 1 2
U 3 4
U 2 3
U 5 6
U 6 7
U 5 1
F 6`

const rawInput = ref(DEFAULT_INPUT)
const errorMsg = ref('')
const viewMode = ref('visual')
const filterSteps = ref(false)
const usePathCompression = ref(true)
const useUnionBySize = ref(true)

const stepIdx = ref(0)
const isPlaying = ref(false)
const speedLevels = [
  { label: '1x', ms: 650 },
  { label: '2x', ms: 320 },
  { label: '4x', ms: 140 }
]
const speedIdx = ref(0)
let timer = null

const parsedN = ref(8)
const allSteps = ref([])

const speedLabel = computed(() => speedLevels[speedIdx.value].label)
const activeSteps = computed(() =>
  filterSteps.value ? allSteps.value.filter((s) => s.isKey) : allSteps.value
)

const dynamicCodeLines = computed(() => {
  const lines = [
    { id: 'f0', text: 'int finddsu(int a) {' },
    { id: 'f1', text: '    if(par[a] == a) return a;' },
    usePathCompression.value
      ? { id: 'f2', text: '    return par[a] = finddsu(par[a]); // 路徑壓縮' }
      : { id: 'f2', text: '    return finddsu(par[a]);' },
    { id: 'f3', text: '}' },
    { id: 'u0', text: 'void uniondsu(int a, int b) {' },
    { id: 'u1', text: '    int A = finddsu(a), B = finddsu(b);' },
    { id: 'u2', text: '    if(A == B) return;' }
  ]

  if (useUnionBySize.value) {
    lines.push({ id: 'u3', text: '    if(sz[B] > sz[A]) swap(A, B); // 按大小' })
    lines.push({ id: 'u4', text: '    par[B] = A;' })
    lines.push({ id: 'u5', text: '    sz[A] += sz[B];' })
  } else {
    lines.push({ id: 'u4', text: '    par[B] = A;' })
  }
  lines.push({ id: 'u6', text: '}' })
  return lines
})

const lineNumMap = computed(() => {
  const map = {}
  dynamicCodeLines.value.forEach((l, idx) => {
    map[l.id] = idx + 1
  })
  return map
})

const currentState = computed(() => activeSteps.value[stepIdx.value] || {
  origIdx: 0,
  parent: [],
  size: [],
  tracer: null,
  lineId: '',
  opLabel: '初始化',
  vars: {},
  msg: '',
  isKey: true
})

const currentLineNum = computed(() => lineNumMap.value[currentState.value.lineId] || null)
const isFinished = computed(() => stepIdx.value >= activeSteps.value.length - 1)

const maxDepth = computed(() => {
  const p = currentState.value.parent
  const n = parsedN.value
  let max = 0
  for (let i = 1; i <= n; i++) {
    let depth = 0
    let curr = i
    let safe = n + 5
    while (p[curr] !== undefined && p[curr] !== curr && safe > 0) {
      depth++
      curr = p[curr]
      safe--
    }
    if (depth > max) max = depth
  }
  return max
})

const canvasWidth = computed(() => Math.max(560, parsedN.value * 74 + 40))
const canvasHeight = computed(() => Math.max(260, 120 + maxDepth.value * 78))

const nodes = computed(() => {
  const p = currentState.value.parent
  const n = parsedN.value
  const pos = {}
  const spacing = parsedN.value > 1 ? Math.max(70, Math.floor((canvasWidth.value - 90) / (n - 1))) : 0
  const totalSpan = (n - 1) * spacing
  const startX = Math.round((canvasWidth.value - totalSpan) / 2)

  for (let i = 1; i <= n; i++) {
    let depth = 0
    let curr = i
    let safe = n + 5
    while (p[curr] !== undefined && p[curr] !== curr && safe > 0) {
      depth++
      curr = p[curr]
      safe--
    }
    pos[i] = {
      x: startX + (i - 1) * spacing,
      y: 44 + depth * 78
    }
  }
  return pos
})

function calculatePath(child, parent) {
  if (!child || !parent) return ''
  const dx = parent.x - child.x
  const dy = parent.y - child.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  if (dist === 0) return ''
  const r = 22
  const targetX = parent.x - (dx / dist) * r
  const targetY = parent.y - (dy / dist) * r
  return `M ${child.x},${child.y} L ${targetX},${targetY}`
}

function buildSteps(n, ops) {
  const res = []
  const p = Array.from({ length: n + 1 }, (_, i) => i)
  const s = Array(n + 1).fill(1)
  s[0] = 0

  const record = (msg, tracer, lineId, opLabel, vars = {}, isKey = false) => {
    res.push({
      origIdx: res.length,
      parent: [...p],
      size: [...s],
      tracer,
      lineId,
      opLabel,
      vars: { ...vars },
      msg,
      isKey
    })
  }

  record(
    useUnionBySize.value
      ? `初始化 ${n} 個節點，par[i] = i、sz[i] = 1`
      : `初始化 ${n} 個節點，par[i] = i`,
    null,
    '',
    '初始化',
    { n },
    true
  )

  const simulateFind = (x, opLabel, isStandalone) => {
    let curr = x
    const path = []

    while (true) {
      record(`呼叫 finddsu(${curr})`, curr, 'f0', opLabel, { a: curr, 'par[a]': p[curr] })

      if (p[curr] === curr) {
        record(
          `判斷 par[${curr}] == ${curr} 成立，回傳 ${curr}`,
          curr,
          'f1',
          opLabel,
          { a: curr, 'par[a]': p[curr], return: curr },
          isStandalone && path.length === 0
        )
        break
      } else {
        record(
          `判斷 par[${curr}](${p[curr]}) == ${curr} 不成立，繼續往下執行`,
          curr,
          'f1',
          opLabel,
          { a: curr, 'par[a]': p[curr] }
        )
        const nextNode = p[curr]
        record(
          `遞迴呼叫 finddsu(${nextNode})`,
          nextNode,
          'f2',
          opLabel,
          { a: curr, 'par[a]': nextNode }
        )
        path.push(curr)
        curr = nextNode
      }
    }

    const root = curr
    for (let i = path.length - 1; i >= 0; i--) {
      const node = path[i]
      if (usePathCompression.value) {
        p[node] = root
        record(
          `路徑壓縮：執行 par[${node}] = ${root}，回傳 ${root}`,
          node,
          'f2',
          opLabel,
          { a: node, 'par[a]': p[node], return: root },
          true
        )
      } else {
        record(
          `回溯 finddsu(${node})，回傳 ${root}`,
          node,
          'f2',
          opLabel,
          { a: node, return: root },
          isStandalone && i === 0
        )
      }
    }

    return root
  }

  ops.forEach((op, idx) => {
    if (op.type === 'F') {
      const label = `#${idx + 1} Find(${op.a})`
      simulateFind(op.a, label, true)
    } else {
      const { a, b } = op
      const label = `#${idx + 1} Union(${a}, ${b})`

      record(`呼叫 uniondsu(${a}, ${b})`, null, 'u0', label, { a, b })
      record(`執行 finddsu(${a}) 尋找 A`, a, 'u1', label, { a, b })
      const rootA = simulateFind(a, label, false)

      record(`取得 A = ${rootA}，執行 finddsu(${b}) 尋找 B`, b, 'u1', label, { a, b, A: rootA })
      const rootB = simulateFind(b, label, false)

      if (rootA === rootB) {
        record(
          `判斷 A(${rootA}) == B(${rootB}) 成立，直接 return（已在同一組）`,
          rootA,
          'u2',
          label,
          { a, b, A: rootA, B: rootB },
          true
        )
      } else {
        record(
          `判斷 A(${rootA}) == B(${rootB}) 不成立，繼續往下執行`,
          null,
          'u2',
          label,
          { a, b, A: rootA, B: rootB }
        )

        let A = rootA
        let B = rootB

        if (useUnionBySize.value) {
          if (s[B] > s[A]) {
            const oldA = A
            const oldB = B
            A = oldB
            B = oldA
            record(
              `判斷 sz[${oldB}](${s[oldB]}) > sz[${oldA}](${s[oldA]}) 成立，交換後 A = ${A}, B = ${B}`,
              A,
              'u3',
              label,
              { A, B, 'sz[A]': s[A], 'sz[B]': s[B] }
            )
          } else {
            record(
              `判斷 sz[${B}](${s[B]}) > sz[${A}](${s[A]}) 不成立，維持 A = ${A}, B = ${B}`,
              A,
              'u3',
              label,
              { A, B, 'sz[A]': s[A], 'sz[B]': s[B] }
            )
          }
        }

        p[B] = A
        record(
          `執行 par[${B}] = ${A}（將 ${B} 併入 ${A}）`,
          A,
          'u4',
          label,
          useUnionBySize.value
            ? { A, B, 'par[B]': p[B], 'sz[A]': s[A], 'sz[B]': s[B] }
            : { A, B, 'par[B]': p[B] },
          !useUnionBySize.value
        )

        s[A] += s[B]
        if (useUnionBySize.value) {
          record(
            `執行 sz[${A}] += sz[${B}]，結果 sz[${A}] = ${s[A]}（合併 ${B} → ${A} 完成）`,
            A,
            'u5',
            label,
            { A, B, 'par[B]': p[B], 'sz[A]': s[A] },
            true
          )
        }

        record(`結束 uniondsu(${a}, ${b})`, null, 'u6', label, { A, B })
      }
    }
  })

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

  const header = lines[0].split(/\s+/).map(Number)
  if (header.length < 2 || header.some(Number.isNaN)) {
    errorMsg.value = '第 1 行格式錯誤，請輸入兩個整數：n q（例如：8 7）。'
    return
  }
  const [n, q] = header
  if (!Number.isInteger(n) || n < 1 || !Number.isInteger(q) || q < 0) {
    errorMsg.value = '節點數 n 須至少為 1，操作次數 q 不可小於 0。'
    return
  }
  if (lines.length - 1 < q) {
    errorMsg.value = `操作列數不足：宣告了 ${q} 筆操作，但下方只有 ${lines.length - 1} 行。`
    return
  }

  const ops = []
  for (let i = 1; i <= q; i++) {
    const parts = lines[i].split(/\s+/)
    const cmd = parts[0].toUpperCase()
    if (cmd === 'U' || cmd === 'UNION') {
      const a = Number(parts[1])
      const b = Number(parts[2])
      if (parts.length < 3 || Number.isNaN(a) || Number.isNaN(b)) {
        errorMsg.value = `第 ${i + 1} 行格式錯誤，合併請輸入 U a b。`
        return
      }
      if (a < 1 || a > n || b < 1 || b > n) {
        errorMsg.value = `第 ${i + 1} 行節點超出範圍（需介於 1 ~ ${n}）。`
        return
      }
      ops.push({ type: 'U', a, b })
    } else if (cmd === 'F' || cmd === 'FIND') {
      const a = Number(parts[1])
      if (parts.length < 2 || Number.isNaN(a)) {
        errorMsg.value = `第 ${i + 1} 行格式錯誤，查詢請輸入 F a。`
        return
      }
      if (a < 1 || a > n) {
        errorMsg.value = `第 ${i + 1} 行節點超出範圍（需介於 1 ~ ${n}）。`
        return
      }
      ops.push({ type: 'F', a })
    } else {
      errorMsg.value = `第 ${i + 1} 行指令「${parts[0]}」無法辨識，請使用 U 或 F。`
      return
    }
  }

  parsedN.value = n
  allSteps.value = buildSteps(n, ops)
  stepIdx.value = 0
}

function toggleFilter(e) {
  const curOrig = currentState.value.origIdx ?? 0
  filterSteps.value = e.target.checked
  const list = activeSteps.value
  if (!filterSteps.value) {
    stepIdx.value = Math.min(curOrig, Math.max(0, list.length - 1))
  } else {
    let targetIdx = 0
    for (let i = 0; i < list.length; i++) {
      if (list[i].origIdx <= curOrig) targetIdx = i
      else break
    }
    stepIdx.value = targetIdx
  }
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

watch([usePathCompression, useUnionBySize], () => {
  applyInput()
})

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
.opt-group {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}
.filter-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.86rem;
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

/* 樹狀視覺化 */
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
  min-height: 260px;
  max-height: 480px;
  overflow: auto;
  padding: 6px;
}
.canvas-wrapper {
  position: relative;
  margin: 0 auto;
  transition: height 0.45s cubic-bezier(0.4, 0, 0.2, 1);
}
.dsu-svg {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
}
.smooth-path {
  stroke: #94a3b8;
  transition: d 0.45s cubic-bezier(0.4, 0, 0.2, 1);
}
.nodes-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
  pointer-events: none;
}
.dsu-node {
  position: absolute;
  width: 40px;
  height: 40px;
  margin: -20px 0 0 -20px;
  background: #ffffff;
  border: 2px solid #3b82f6;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  color: #1e293b;
  font-size: 14px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  z-index: 3;
  transition: top 0.45s cubic-bezier(0.4, 0, 0.2, 1);
}
.dark .dsu-node {
  background: #1e293b;
  color: #f8fafc;
}
.dsu-node.is-root {
  background: #bfdbfe;
  border-color: #2563eb;
  color: #1e3a8a;
}
.dark .dsu-node.is-root {
  background: #1d4ed8;
  border-color: #60a5fa;
  color: #ffffff;
}
.size-badge {
  position: absolute;
  bottom: -19px;
  font-size: 10.5px;
  font-weight: 700;
  background: #2563eb;
  color: #ffffff;
  padding: 1px 5px;
  border-radius: 4px;
  white-space: nowrap;
}
.tracer-ring {
  position: absolute;
  width: 52px;
  height: 52px;
  margin: -26px 0 0 -26px;
  border: 3px solid #ef4444;
  border-radius: 50%;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.45);
  z-index: 4;
}

.visual-footer {
  border-top: 1px solid var(--vp-c-divider);
  padding-top: 12px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.op-strip {
  display: flex;
  align-items: center;
  gap: 6px;
}
.strip-title {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--vp-c-text-2);
}
.op-chip {
  background: #3b82f6;
  color: #fff;
  font-weight: 800;
  font-size: 0.82rem;
  padding: 2px 10px;
  border-radius: 6px;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
}
.dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 4px;
  vertical-align: middle;
}
.dot.root { background: #2563eb; }
.dot.child { background: #ffffff; border: 2px solid #3b82f6; box-sizing: border-box; }
.dot.tracer { background: transparent; border: 2px solid #ef4444; box-sizing: border-box; }

/* 深色 Debugger */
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
.var-kv-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.84rem;
}
.var-k { color: #60a5fa; margin-right: 6px; }
.var-v { color: #f3f4f6; }

.dis-scroll {
  max-height: 140px;
  overflow: auto;
}
.dis-array {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.dis-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}
.dis-idx {
  font-size: 0.72rem;
  color: #9ca3af;
}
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
.dis-val.visited {
  border-color: #4ade80;
  color: #4ade80;
}
.dbg-output {
  font-style: italic;
  color: #d1d5db;
  font-size: 0.84rem;
  line-height: 1.5;
}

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