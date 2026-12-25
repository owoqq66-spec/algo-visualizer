<template>
  <div class="algo-visualizer">
    <!-- 頂部測資輸入區 -->
    <div class="input-card">
      <div class="input-header">
        <span class="card-title">OJ 測資輸入（自動排序陣列）</span>
        <label class="filter-toggle">
          <input type="checkbox" :checked="filterSteps" @change="toggleFilter" />
          <span>僅顯示關鍵步驟</span>
        </label>
      </div>

      <div class="input-body">
        <textarea
          v-model="rawInput"
          rows="3"
          class="testcase-input"
          spellcheck="false"
        ></textarea>
        <div class="input-side">
          <p class="format-hint">
            <strong>測資格式：</strong><br />
            第 1 行：<code>n target</code><br />
            第 2 行：<code>n</code> 個空白分隔的整數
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
        <div class="array-display">
          <div v-for="(val, idx) in parsedArray" :key="idx" class="cell-wrapper">
            <div class="pointer-container">
              <span v-if="currentState.l === idx" class="pointer p-l">L</span>
              <span v-if="currentState.mid === idx" class="pointer p-mid">Mid</span>
              <span v-if="currentState.r === idx" class="pointer p-r">R</span>
            </div>
            <div
              class="cell"
              :class="{
                'out-of-range': currentState.l !== null && (idx < currentState.l || idx > currentState.r),
                'is-mid': idx === currentState.mid && currentState.foundIdx !== idx,
                'is-found': currentState.foundIdx === idx
              }"
            >
              {{ val }}
            </div>
            <div class="index-label">{{ idx }}</div>
          </div>
        </div>
      </div>

      <div class="visual-footer">
        <div class="target-strip">
          <span class="strip-title">搜尋目標 Target：</span>
          <span class="target-chip">{{ parsedTarget }}</span>
          <span class="strip-title" style="margin-left: 12px;">陣列長度 n：</span>
          <span class="meta-chip">{{ parsedArray.length }}</span>
        </div>
        <div class="legend">
          <span><i class="dot p-l"></i>左界 L</span>
          <span><i class="dot p-mid"></i>中點 Mid</span>
          <span><i class="dot p-r"></i>右界 R</span>
          <span><i class="dot found"></i>找到目標</span>
        </div>
      </div>
    </div>

    <!-- 分頁 2：除錯器模式 -->
    <div v-else class="debugger-stage">
      <div class="code-pane">
        <div
          v-for="(line, idx) in codeLines"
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
          <div class="var-title">Variables (變數監看)</div>
          <div class="var-kv-list">
            <div class="var-kv">
              <span class="var-k">n:</span>
              <span class="var-v">{{ parsedArray.length }}</span>
            </div>
            <div class="var-kv">
              <span class="var-k">target:</span>
              <span class="var-v">{{ parsedTarget }}</span>
            </div>
            <div class="var-kv">
              <span class="var-k">l:</span>
              <span class="var-v">{{ currentState.l !== null ? currentState.l : 'N/A' }}</span>
            </div>
            <div class="var-kv">
              <span class="var-k">r:</span>
              <span class="var-v">{{ currentState.r !== null ? currentState.r : 'N/A' }}</span>
            </div>
            <div class="var-kv">
              <span class="var-k">mid:</span>
              <span class="var-v">
                {{ currentState.mid !== null ? currentState.mid : 'N/A' }}
                <span v-if="currentState.mid !== null" class="mid-val">
                  (arr[mid] = {{ parsedArray[currentState.mid] }})
                </span>
              </span>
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

const DEFAULT_INPUT = `7 7\n9 1 7 3 5 12 8`

const rawInput = ref(DEFAULT_INPUT)
const errorMsg = ref('')
const viewMode = ref('visual')
const filterSteps = ref(false)
const stepIdx = ref(0)
const isPlaying = ref(false)

const speedLevels = [
  { label: '1x', ms: 650 },
  { label: '2x', ms: 320 },
  { label: '4x', ms: 140 }
]
const speedIdx = ref(0)
let timer = null

const parsedArray = ref([])
const parsedTarget = ref(0)
const allSteps = ref([])

const codeLines = [
  'int l = 0, r = n - 1;',
  'while (l <= r) {',
  '    int mid = l + (r - l) / 2;',
  '    if (arr[mid] == target) return mid;',
  '    if (arr[mid] < target) l = mid + 1;',
  '    else r = mid - 1;',
  '}',
  'return -1;'
]

const speedLabel = computed(() => speedLevels[speedIdx.value].label)
const activeSteps = computed(() =>
  filterSteps.value ? allSteps.value.filter((s) => s.isKey) : allSteps.value
)
const currentState = computed(() => activeSteps.value[stepIdx.value] || {
  origIdx: 0,
  l: null,
  r: null,
  mid: null,
  foundIdx: -1,
  line: 1,
  msg: '',
  isKey: true
})
const isFinished = computed(() => stepIdx.value >= activeSteps.value.length - 1)

function buildSteps(arr, t) {
  const res = []
  let l = 0
  let r = arr.length - 1
  let found = -1

  const record = (msg, line, mid = null, foundIdx = -1, isKey = false) => {
    res.push({
      origIdx: res.length,
      l,
      r,
      mid,
      foundIdx,
      line,
      msg,
      isKey
    })
  }

  record(`宣告邊界 l = 0, r = ${r}`, 1, null, -1, true)

  while (true) {
    if (l <= r) {
      record(`判斷 l(${l}) <= r(${r}) 成立，進入迴圈`, 2)
    } else {
      record(`判斷 l(${l}) <= r(${r}) 不成立，結束迴圈`, 2)
      break
    }

    const mid = Math.floor(l + (r - l) / 2)
    const midVal = arr[mid]
    record(`計算中點 mid = ${l} + (${r} - ${l}) / 2 = ${mid}（arr[${mid}] = ${midVal}）`, 3, mid, -1, true)

    if (midVal === t) {
      found = mid
      record(`判斷 arr[${mid}](${midVal}) == ${t} 成立，回傳索引 ${mid}`, 4, mid, mid, true)
      break
    } else {
      record(`判斷 arr[${mid}](${midVal}) == ${t} 不成立，繼續往下執行`, 4, mid)
    }

    if (midVal < t) {
      l = mid + 1
      record(`判斷 arr[${mid}](${midVal}) < ${t} 成立，更新左界 l = ${mid} + 1 = ${l}`, 5, mid, -1, true)
    } else {
      record(`判斷 arr[${mid}](${midVal}) < ${t} 不成立，進入 else`, 5, mid)
      r = mid - 1
      record(`執行 else，更新右界 r = ${mid} - 1 = ${r}`, 6, mid, -1, true)
    }
  }

  if (found === -1) {
    record(`未找到目標值 ${t}，回傳 -1`, 8, null, -1, true)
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

  if (lines.length < 2) {
    errorMsg.value = '請至少輸入兩行：第 1 行為 n target，第 2 行為陣列元素。'
    return
  }

  const header = lines[0].split(/[\s,]+/).filter(Boolean).map(Number)
  if (header.length < 2 || header.some(Number.isNaN)) {
    errorMsg.value = '第 1 行格式錯誤，請輸入兩個整數：n target（例如：7 7）。'
    return
  }
  const [n, t] = header
  if (!Number.isInteger(n) || n < 1) {
    errorMsg.value = '陣列長度 n 須為至少 1 的整數。'
    return
  }

  const bodyTokens = lines
    .slice(1)
    .join(' ')
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number)

  if (bodyTokens.some(Number.isNaN)) {
    errorMsg.value = '陣列中包含非數字字元，請檢查輸入。'
    return
  }
  if (bodyTokens.length < n) {
    errorMsg.value = `元素數量不足：宣告 n = ${n}，但下方只提供了 ${bodyTokens.length} 個數字。`
    return
  }

  const arr = bodyTokens.slice(0, n).sort((a, b) => a - b)
  parsedArray.value = arr
  parsedTarget.value = t
  allSteps.value = buildSteps(arr, t)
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
.card-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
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
  align-items: center;
  min-height: 170px;
  overflow-x: auto;
  padding: 12px 6px;
}
.array-display {
  display: flex;
  gap: 8px;
  margin: 0 auto;
  padding: 6px 4px;
}
.cell-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 48px;
  flex-shrink: 0;
}
.pointer-container {
  height: 24px;
  display: flex;
  align-items: center;
  gap: 2px;
  margin-bottom: 4px;
}
.pointer {
  font-size: 10px;
  font-weight: 800;
  padding: 1px 5px;
  border-radius: 4px;
  color: #fff;
}
.p-l { background-color: #3b82f6; }
.p-mid { background-color: #ef4444; }
.p-r { background-color: #10b981; }

.cell {
  min-width: 46px;
  height: 46px;
  padding: 0 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--vp-c-brand-1);
  border-radius: 8px;
  font-weight: 800;
  font-size: 1rem;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  transition: all 0.2s;
  box-sizing: border-box;
}
.cell.out-of-range {
  opacity: 0.22;
  border-color: #94a3b8;
}
.cell.is-mid {
  background: #fee2e2;
  border-color: #ef4444;
  color: #b91c1c;
}
.dark .cell.is-mid {
  background: rgba(239, 68, 68, 0.25);
  color: #fca5a5;
}
.cell.is-found {
  background: #dcfce7;
  border-color: #16a34a;
  color: #15803d;
  box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.25);
}
.dark .cell.is-found {
  background: rgba(16, 185, 129, 0.25);
  color: #6ee7b7;
}
.index-label {
  font-size: 12px;
  color: var(--vp-c-text-2);
  margin-top: 5px;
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
.target-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.strip-title {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--vp-c-text-2);
}
.target-chip {
  background: #3b82f6;
  color: #fff;
  font-weight: 800;
  font-size: 0.84rem;
  padding: 2px 10px;
  border-radius: 6px;
}
.meta-chip {
  background: var(--vp-c-bg-mute);
  color: var(--vp-c-text-1);
  font-weight: 700;
  font-size: 0.84rem;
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
.dot.found { background: #16a34a; }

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
  gap: 16px;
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
  gap: 5px;
  font-size: 0.85rem;
}
.var-k { color: #60a5fa; margin-right: 6px; }
.var-v { color: #f3f4f6; }
.mid-val { color: #fbbf24; margin-left: 6px; font-size: 0.82rem; }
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