// Image 07: how Merlin answers a question, rebuilt in HTML in one light pane
// (docs/CASE_STUDY_IMAGES.md, "Research or diagram images").
const steps = [
  ['Question', 'Typed by the analyst'],
  ['Plan', 'The model picks the data and components'],
  ['Retrieve', 'Live prices, filings and holdings'],
  ['Analyse', 'A second pass summarises what came back'],
  ['Scene', 'JSON, checked against a schema'],
  ['Screen', 'The registry renders tested components'],
]

const css = `
.dg { position: absolute; inset: 0; padding: 140px 130px; font-family: -apple-system, 'Inter', 'Helvetica Neue', sans-serif; color: #18181b }
.dg h2 { font-size: 112px; font-weight: 600; letter-spacing: -3px; margin: 0 0 32px }
.dg .lede { font-size: 58px; color: #52525b; margin: 0 0 100px; max-width: 2400px; line-height: 1.35 }
.dg .row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 40px }
.dg .step { border: 3px solid #e4e4e7; border-radius: 32px; padding: 48px 40px; min-height: 560px; position: relative; background: #fafafa }
.dg .step.model { border-color: #a5b4fc; background: #eef2ff }
.dg .n { font-size: 42px; color: #71717a; margin-bottom: 30px }
.dg .t { font-size: 66px; font-weight: 600; margin-bottom: 26px }
.dg .d { font-size: 46px; line-height: 1.35; color: #3f3f46 }
.dg .step + .step::before { content: '→'; position: absolute; left: -20px; top: 50%; transform: translate(-50%, -50%); font-size: 48px; color: #a1a1aa }
.dg .trail { margin-top: 64px; border-radius: 28px; background: #f4f4f5; padding: 48px 56px; font-size: 50px; line-height: 1.35; color: #3f3f46 }
.dg .side { margin-top: 40px; display: grid; grid-template-columns: 1fr 1fr; gap: 36px }
.dg .side div { border-radius: 28px; border: 3px dashed #d4d4d8; padding: 48px 56px; font-size: 50px; line-height: 1.35; color: #3f3f46 }
.dg b { color: #18181b }`

export function diagramPane() {
  const cells = steps.map(([t, d], i) => `<div class="step${i === 1 || i === 3 ? ' model' : ''}"><div class="n">0${i + 1}</div><div class="t">${t}</div><div class="d">${d}</div></div>`).join('')
  return `<style>${css}</style>
<div class="pane light" style="left:240px;top:240px;width:2720px;height:1920px"><div class="dg">
  <h2>How Merlin answers a question</h2>
  <p class="lede">The model never writes interface code. It writes a scene, and the scene can only use components the registry already knows.</p>
  <div class="row">${cells}</div>
  <div class="trail"><b>Reasoning trail.</b> Every step above is recorded with its timing and sources, and shown to the analyst while the screen builds.</div>
  <div class="side">
    <div><b>Fails safely.</b> An unknown component or a bad property becomes an error card. The rest of the screen still renders.</div>
    <div><b>Open to other agents.</b> An external agent can push a scene over MCP, and it appears without a reload.</div>
  </div>
</div></div>`
}
