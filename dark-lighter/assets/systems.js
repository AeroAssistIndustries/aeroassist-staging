/* /systems/: the full-screen pictures, and the buttons that turn the 3D stage to a system. The 3D itself is systems3d.js. */
{
  const B = [...document.querySelectorAll('.ns-pic')], d = document.querySelector('.ns-dlg'), tr = d.querySelector('.ns-tr');
  const at = () => Math.round(tr.scrollLeft / tr.clientWidth), go = (i, b = 'smooth') => tr.scrollTo({ left: Math.max(0, Math.min(B.length - 1, i)) * tr.clientWidth, behavior: b });
  B.forEach((b, i) => { b.onclick = () => { if (!tr.children.length) for (const q of B) { const f = document.createElement('figure'), m = new Image(), c = document.createElement('figcaption'); m.loading = 'lazy'; m.width = 2880; m.height = 1920; m.src = q.dataset.full; m.alt = q.querySelector('img').alt; c.textContent = q.dataset.cap; f.append(m, c); tr.append(f); } d.showModal(); go(i, 'instant'); }; });
  d.querySelector('.ns-p').onclick = () => go(at() - 1); d.querySelector('.ns-n').onclick = () => go(at() + 1); d.querySelector('.ns-x').onclick = () => d.close();
  d.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); go(at() + k); } });
  document.querySelectorAll('.ns-turn').forEach((b) => { b.onclick = () => { dispatchEvent(new CustomEvent('ns-show', { detail: b.dataset.to })); document.querySelector('#nsStage').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }; });
}
