export default {
  live: `<h3 class="kit-card__title" id="kit-toast-title">Toast</h3>
<p class="kit-card__copy">A message arrives as water drops that fall from the top of the screen, run together and merge into one pool, and the pool then opens into the message. Five drops is the default; the count (1–12) and arrival speed can be set per page, per toast or per call. It lives in a polite live region, so screen readers hear it on arrival.</p>
<div class="kit-progress-foot">
  <button type="button" class="kit-btn" id="toast-button">Drop a message</button>
  <span class="kit-card__hint" id="toast-status" data-water-ui>READY · TAP TO DROP</span>
</div>`,

  what: `<p>The polite live region is the toast: by default five separate water drops fall from the top of the screen, run together and merge into one pool, and that pool opens into the message, ripples, then settles and is announced to assistive technology. The drop count (1–12) and arrival speed (0.25–3×) are configurable through init options (<code>toastDrops</code>, <code>toastSpeed</code>), per-element attributes (<code>data-water-drops</code>, <code>data-water-speed</code>) and per-call options (<code>showToast(target, message, { drops, speed, duration })</code>). The drops are a decorative pointer-transparent overlay, so they never block a tap on the page while they fall.</p>`,

  useFor: [
    'Brief confirmations that do not need a decision — "Saved", "Copied", "Tide logged".',
    'Status that appears after an action without stealing focus or blocking the page.',
  ],
  notFor: [
    'Errors the user must act on — keep those in the form, next to the field, with <code>aria-invalid</code>.',
    'Anything that needs a button inside the message; a Toast auto-hides.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;output data-water aria-live="polite"&gt;</code> — any element that is a live region (<code>[role="status"]</code>, <code>[role="alert"]</code>, <code>[aria-live="polite"]</code> or <code>"assertive"</code>) is a Toast, and so is any element marked <code>data-water="toast"</code>. A plain <code>&lt;output data-water&gt;</code> readout with no live-region role is ignored. The library guarantees <code>role="status"</code>, <code>aria-live="polite"</code> and <code>aria-atomic="true"</code>. Place the element where the drops should merge and the message should open (a fixed dock at the bottom on phones).' },
    { term: 'Arrival', html: 'One CSS timeline of 500 ms ÷ speed: at the default speed (1) five drops fall from the top of the viewport on staggered lanes, converge and merge at the toast slot, and the pool opens from a small blob into the full pill while the text fades in (fully opaque by 350 ms). Drops fall on lanes centred on the toast; <code>1</code> drop falls straight down the centre, and larger counts spread evenly across the same lane. The drops are a portalled <code>aria-hidden</code> overlay with <code>pointer-events: none</code> that sits just under the pool layer. <code>data-water-arrive</code> is present on the pool while the arrival plays (500 ms ÷ speed) and the pool stays click-through until it finishes.' },
    { term: 'Drops &amp; speed', html: 'Count: <code>toastDrops</code> on <code>init</code> (default 5), <code>data-water-drops</code> per element, or <code>drops</code> in <code>showToast</code> options — rounded and clamped to 1–12. Speed: <code>toastSpeed</code> on <code>init</code> (default 1), <code>data-water-speed</code> per element, or <code>speed</code> in <code>showToast</code> options — a multiplier clamped to 0.25–3 where 2 is twice as fast (250 ms) and 0.5 is half speed (1000 ms). Precedence is call options &gt; element attributes &gt; init options; out-of-range numbers clamp and non-numeric values fall through to the next level.' },
    { term: 'Timing', html: 'Auto-hides after <code>toastMs</code> (default 3200 ms); override per element with <code>data-water-duration="600"</code>, or per call with <code>showToast(target, message, { duration: 600 })</code>. <code>0</code> keeps it open until dismissed.' },
    { term: 'Dismiss &amp; motion', html: 'Click or tap the toast to dismiss it early. Under reduced motion the drops and pool opening are skipped and the message appears in place, whatever count or speed is set. <code>data-water-state</code> is <code>hidden</code> or <code>shown</code>.' },
  ],

  code: [
    {
      label: 'Markup + show',
      code: `<output data-water id="toast" aria-live="polite" aria-atomic="true"></output>
<!-- per-toast overrides: 3 drops, 1.5× speed -->
<output data-water="toast" id="toast-rain" data-water-drops="3" data-water-speed="1.5"></output>
<script type="module">
  document.getElementById('toast').textContent = 'Saved.';
  // or: Waterflow.init(...).showToast('#toast', 'Saved.');
</script>`,
    },
    {
      label: 'Drops, speed, keep open',
      code: `const wf = Waterflow.init({
  root: '#page',
  toastDrops: 5,     // drops per arrival, clamped 1–12 (default 5; 1 = one centred drop)
  toastSpeed: 1,     // arrival speed multiplier, clamped 0.25–3 (default 1 = 500 ms)
});

wf.showToast('#toast', 'Tide logged.');                         // configured defaults, auto-hides
wf.showToast('#toast', 'One drop, quick.', { drops: 1, speed: 2 }); // 1 drop, 250 ms arrival
wf.showToast('#toast', 'Holding this one.', { duration: 0 });   // 0 = stays until dismissed

document.getElementById('toast').addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state, event.detail.message); // 'shown' | 'hidden', text
});`,
    },
  ],

  api: [
    ['showToast(target, message, options?)', 'Sets the text, plays the drop arrival and starts the hide timer. <code>options</code> is <code>{ drops?, speed?, duration? }</code>: <code>drops</code> 1–12 (default 5), <code>speed</code> 0.25–3 (default 1 = 500 ms), <code>duration</code> in ms (<code>0</code> keeps it open). Each overrides <code>data-water-drops</code> / <code>data-water-speed</code> / <code>data-water-duration</code> and the init <code>toastDrops</code> / <code>toastSpeed</code> / <code>toastMs</code> for this show only; out-of-range numbers clamp and non-numeric values fall through. Omitting <code>options</code> keeps the configured defaults.'],
    ['data-water-drops, data-water-speed, data-water-duration', 'Per-toast overrides read on every show: drop count 1–12, arrival speed multiplier 0.25–3, and auto-hide in milliseconds.'],
    ['data-water-arrive', 'Present on the pool while the drops fall and the pool opens (500 ms ÷ speed); removed once the message has settled. Not set under reduced motion.'],
    ['waterflow:state', 'Bubbles from the toast with <code>{ state: \'shown\' | \'hidden\', message }</code>.'],
  ],

  a11y: [
    'A live region, not a dialog: <code>role="status"</code>, <code>aria-live="polite"</code> and <code>aria-atomic="true"</code> are guaranteed so the whole message is read once.',
    'It never takes focus; the drops are decorative (<code>aria-hidden</code> overlay, <code>pointer-events: none</code>) and the text is in the DOM immediately.',
    'Dismissing early is a pointer shortcut only — the auto-hide timer plus the polite announcement remain the accessible path, and <code>data-water-duration="0"</code> is available when a message must persist.',
    'Whatever drop count or speed is configured, the message reaches full opacity when the arrival ends and the drops stay click-through.',
    'Under <code>prefers-reduced-motion: reduce</code> the message appears in place without the falling drops or the pool opening, whatever count or speed is set.',
  ],
};
