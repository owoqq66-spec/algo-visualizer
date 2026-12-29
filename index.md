---
sidebar: false
prev: false
next: false
---

<script setup>
import HeroHome from './components/HeroHome.vue'
</script>

<HeroHome />

<style>
.VPDoc {
  padding: 24px 32px !important;
  min-height: calc(100vh - 64px);
  display: flex;
  align-items: center;
}
.VPDoc .container,
.VPDoc .content,
.VPDoc .content-container {
  max-width: 1440px !important;
  width: 100% !important;
  margin: 0 auto !important;
  padding: 0 !important;
}
.VPDoc .aside {
  display: none !important;
}
</style>

---
<div class="home-sections">
  <section class="grid-bento">
    <article class="card">
      <div class="eyebrow">WHY</div>
      <h2 class="card-title">為什麼做這個網站？</h2>
      <div class="card-body">
        <p>要了解演算法，必須知道他在做什麼；要做的是理解演算法，而不是背模板。因此，我覺得能夠直接用看的來了解演算法，是個很有效的方法。</p>
        <p>而其中分成兩種：一種是透過影片，一種是透過網站資源。</p>
        <p>首先是影片。影片其實是種蠻不錯的學習方式，不過有個小缺點，就是他的測資只有影片提供的，也就是沒有辦法自己代入資料。</p>
        <p>而網站資源則可以，但是我發現網路上跟「演算法視覺化」相關的網站幾乎都是英文，沒有看到中文的版本，因此我就決定自己做一個中文版本的演算法視覺化網站。</p>
        <p>並且只有視覺化並不夠，還需要搭配演算法內容才能讓人學會。我不敢保證我寫得比別人好，不過我能確定的是，在我的網站中搭配我的教學文章會是最適配的。</p>
      </div>
    </article>
    <div class="right-stack">
      <article class="card">
        <div class="eyebrow">AUDIENCE</div>
        <h2 class="card-title">這網站給誰看？</h2>
        <div class="card-body">
          <p>這個網站是寫給不認識演算法的初學者看的，不管之前有沒有碰過演算法，都可以來這個網站學習。</p>
        </div>
      </article>
      <article class="card card-grow">
        <div class="eyebrow">CONTENT</div>
        <h2 class="card-title">進來可以學到什麼？</h2>
        <div class="card-body">
          <p>我做的內容會是較初階的基礎概念，用來讓初學者能了解這個演算法是在做什麼。因此，這個網站比較偏向是讓你了解各種演算法的概念與實際執行會長怎樣，並且能讓你自己嘗試不同的測資驗證。</p>
          <p>這個網站比較偏向啟蒙演算法，而非深入題庫、競程等等。</p>
        </div>
        <div class="quick-links">
          <a href="/algo-visualizer/binary-search" class="algo-chip">二分搜尋法</a>
          <a href="/algo-visualizer/dsu" class="algo-chip">並查集 (DSU)</a>
          <a href="/algo-visualizer/bfs" class="algo-chip">廣度優先搜尋 (BFS)</a>
          <a href="/algo-visualizer/algorithms" class="algo-chip primary">演算法大廳 →</a>
        </div>
      </article>
    </div>
  </section>
  <section class="usage-block">
    <div class="block-header">
      <div class="eyebrow">QUICK START</div>
      <h2 class="block-title">怎麼使用？</h2>
      <p class="block-subtitle">至於要怎麼使用，按照這些步驟就好了。</p>
    </div>
    <div class="grid-3">
      <article class="card step-card">
        <div class="step-num">01</div>
        <h3 class="step-title">輸入測資</h3>
        <div class="card-body">
          <p>首先是要如何輸入測資。這邊輸入測資的方法是參考寫題目時的 oj 輸入，這個設計是為了讓人在解類似題目的時候，可以直接將測資代入進來，實際去看看會長成什麼樣子，雖然可能會比較麻煩啦……</p>
        </div>
      </article>
      <article class="card step-card">
        <div class="step-num">02</div>
        <h3 class="step-title">套用與步驟控制</h3>
        <div class="card-body">
          <p>在輸入完成後就可以套用了，你會看到有不同的功能，我就介紹通用的按鈕好了。</p>
          <p>首先是步驟類型，這個就是讓你可以一步一步的看程式會怎麼執行，也有自動播放。</p>
        </div>
      </article>
      <article class="card step-card">
        <div class="step-num">03</div>
        <h3 class="step-title">兩種顯示模式</h3>
        <div class="card-body">
          <p>再來是兩種顯示模式：一種是視覺化，一種是除錯器。</p>
          <p>視覺化，顧名思義，就是把演算法視覺化。</p>
          <p>除錯器則是模擬程式在除錯器上執行，會把當下執行的那一行程式高亮起來。會設計這個模式，是因為希望使用者也能看看實際上的資料是如何變化的，並且這種模式也比較貼近實際實作時的樣子。</p>
        </div>
      </article>
    </div>
  </section>
  <section class="card editorial-card">
    <div class="editorial-side">
      <div class="eyebrow">PHILOSOPHY</div>
      <h2 class="editorial-title">為什麼堅持手寫文案<br>與人機分工？</h2>
    </div>
    <div class="editorial-content card-body">
      <p>至於為什麼要人機分工，原因很簡單，就是因為我沒學過要如何架網站。我認為把時間集中在寫演算法內容與調整網站會比較有用，學怎麼架網站太耗時間了，並且效益不大，使用 AI 做是更合理也更實際的方法。</p>
      <div class="editorial-divider"></div>
      <p class="editorial-lead">而為什麼要堅持我手寫文案呢？</p>
      <ul class="reason-list">
        <li>首先，這個是我的專題，我如果直接全部丟 AI 是很沒意義的，我沒有辦法學到任何東西，也沒有辦法證明自己。</li>
        <li>再來，手寫文案可以讓我對這些基礎的演算法更熟悉，基本功沒練好，學得再多都還是會倒（押韻耶）。</li>
        <li>而且透過自己手寫文案的過程，我可以將我所認識到的演算法用我自己的話重新講一遍，這樣才能真正內化，並且若有錯誤的觀念，也可以透過我在編寫文案的過程中發現。</li>
        <li>最後，我是自學的，我會比較知道哪個地方可能比較難，而且也知道那些東西可能比較重要，所以可以比較精確的分配每篇中各個章節的份量與配比。</li>
      </ul>
    </div>
  </section>
  <section class="roadmap-bar">
    <div class="roadmap-head">
      <div class="eyebrow">ROADMAP</div>
      <h2 class="roadmap-title">預計要做的內容</h2>
    </div>
    <div class="roadmap-items">
      <div class="roadmap-pill">
        <span class="status-dot"></span>
        <span class="roadmap-name">DFS</span>
        <span class="roadmap-tag">規劃中</span>
      </div>
      <div class="roadmap-pill">
        <span class="status-dot"></span>
        <span class="roadmap-name">一維DP</span>
        <span class="roadmap-tag">規劃中</span>
      </div>
    </div>
  </section>
</div>

<style scoped>
.home-sections {
  margin: 4.5rem auto 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 3.75rem;
  font-family: "Inter", "Noto Sans TC", -apple-system, BlinkMacSystemFont, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.eyebrow {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: var(--vp-c-brand-1);
  margin-bottom: 0.6rem;
  text-transform: uppercase;
}
.grid-bento {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 1.5rem;
  align-items: stretch;
}
.right-stack {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.card {
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: 2.1rem 2.2rem;
  display: flex;
  flex-direction: column;
  transition: border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease;
}
.card:hover {
  border-color: var(--vp-c-brand-soft);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.05);
}
.card-grow {
  flex: 1;
}
.card-title,
.block-title,
.editorial-title,
.roadmap-title {
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--vp-c-text-1);
  line-height: 1.38;
}
.card-title {
  font-size: 1.32rem;
  margin-bottom: 1.2rem !important;
}
.card-body p {
  margin: 0 0 1.05rem 0;
  font-size: 1rem;
  line-height: 1.9;
  letter-spacing: 0.02em;
  color: var(--vp-c-text-2);
  color: color-mix(in srgb, var(--vp-c-text-1) 82%, transparent);
}
.card-body p:last-child {
  margin-bottom: 0;
}
.quick-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: auto;
  padding-top: 1.5rem;
}
.algo-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.45rem 0.95rem;
  border-radius: 999px;
  font-size: 0.88rem;
  font-weight: 500;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-1) !important;
  text-decoration: none !important;
  transition: all 0.2s ease;
}
.algo-chip:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1) !important;
  transform: translateY(-1px);
}
.algo-chip.primary {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: #fff !important;
}
.algo-chip.primary:hover {
  opacity: 0.9;
  color: #fff !important;
}
.usage-block {
  display: flex;
  flex-direction: column;
  gap: 1.85rem;
}
.block-header {
  padding: 0 0.25rem;
}
.block-title {
  font-size: 1.6rem;
  margin-bottom: 0.55rem !important;
}
.block-subtitle {
  margin: 0;
  font-size: 1rem;
  color: var(--vp-c-text-2);
  letter-spacing: 0.02em;
}
.grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
}
.step-card {
  background: var(--vp-c-bg-soft);
  border-color: transparent;
}
.step-card:hover {
  background: var(--vp-c-bg);
  border-color: var(--vp-c-divider);
  transform: translateY(-3px);
}
.step-num {
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--vp-c-brand-1);
  margin-bottom: 0.75rem;
  font-variant-numeric: tabular-nums;
}
.step-title {
  margin: 0 0 0.9rem 0 !important;
  padding: 0 !important;
  border: none !important;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
  letter-spacing: -0.01em;
}
.editorial-card {
  display: grid;
  grid-template-columns: 270px 1fr;
  gap: 2.75rem;
  padding: 2.6rem;
  background: var(--vp-c-bg-soft);
  border-color: var(--vp-c-divider);
}
.editorial-title {
  font-size: 1.48rem;
  line-height: 1.45;
}
.editorial-content {
  max-width: 66ch;
}
.editorial-divider {
  height: 1px;
  background: var(--vp-c-divider);
  margin: 1.4rem 0;
}
.editorial-lead {
  font-size: 1.06rem !important;
  font-weight: 700;
  color: var(--vp-c-text-1) !important;
  margin-bottom: 1rem !important;
}
.reason-list {
  list-style: none !important;
  margin: 0 !important;
  padding: 0 !important;
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}
.reason-list li {
  position: relative;
  padding-left: 1.25rem;
  margin: 0 !important;
  font-size: 1rem;
  line-height: 1.9;
  letter-spacing: 0.02em;
  color: var(--vp-c-text-2);
  color: color-mix(in srgb, var(--vp-c-text-1) 82%, transparent);
}
.reason-list li::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0.72rem;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--vp-c-brand-1);
}
.roadmap-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1.5rem;
  padding: 1.6rem 2.2rem;
  border-radius: 16px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
}
.roadmap-title {
  font-size: 1.25rem;
}
.roadmap-items {
  display: flex;
  flex-wrap: wrap;
  gap: 0.9rem;
}
.roadmap-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.65rem 1.1rem;
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
}
.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--vp-c-brand-1);
}
.roadmap-name {
  font-size: 0.96rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}
.roadmap-tag {
  font-size: 0.76rem;
  font-weight: 600;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}
@media (max-width: 860px) {
  .grid-bento,
  .grid-3,
  .editorial-card {
    grid-template-columns: 1fr;
  }
  .card,
  .editorial-card {
    padding: 1.75rem;
  }
  .editorial-card {
    gap: 1.35rem;
  }
}
</style>