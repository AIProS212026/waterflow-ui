export default {
  live: `<h3 class="kit-card__title" id="alert-banner-card-title">Alert banner</h3>
<p class="kit-card__label" id="alert-label">Advisory notice</p>
<div class="wf-alert" id="tide-alert" data-water="alert" data-water-level="warning" role="status" aria-live="polite">
  <span class="wf-alert__icon" aria-hidden="true">!</span>
  <p class="wf-alert__body" id="tide-alert-body">Small craft advisory: gusts to 28 kn off the point until dusk.</p>
  <button type="button" class="wf-alert__dismiss" data-water-dismiss aria-label="Dismiss advisory">Dismiss</button>
</div>
<output class="kit-card__readout" id="alert-readout" data-water-ui>WARNING · 60%</output>
<p class="kit-card__hint" id="alert-hint" data-water-ui>FOUR LEVELS TINT THE POOL · DISMISS HIDES IT · SETSTATE RESTORES IT</p>`,

  what: `<p>A live-region alert banner over a level-tinted water pool with a real dismiss button. The host element carries <code>data-water="alert"</code>, an initial <code>data-water-level</code> of <code>info</code>, <code>success</code>, <code>warning</code> or <code>error</code> (unknown values normalize to <code>info</code>) and a real <code>[data-water-dismiss]</code> button. On mount the library reflects the level into <code>data-water-state</code> on the control and pool, applies the matching fill — 46%, 54%, 60% and 68% — and maps the level to a shader tint zone. Pressing dismiss sets the native <code>hidden</code> attribute, hides the pool wrapper, drops the fill to 0% and dispatches a dismissed event. A MutationObserver watches <code>data-water-level</code> and <code>hidden</code>, so author-side attribute changes re-tint the pool and clearing <code>hidden</code> un-dismisses the banner.</p>`,

  useFor: [
    'Page-level advisories, status notices and form outcome summaries that can be dismissed.',
    'Interfaces that need one component to express info, success, warning and error levels consistently.',
  ],
  notFor: [
    'A transient floating message — use Toast (06).',
    'Inline field validation messages — use the field\'s own invalid state.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="alert" class="wf-alert" data-water-level="warning" role="status"&gt;</code> with a decorative icon marked <code>aria-hidden</code>, the message body, and a real <code>&lt;button data-water-dismiss&gt;</code>. Use <code>role="alert"</code> for urgent errors or <code>role="status"</code> / <code>aria-live="polite"</code> for advisories; the role stays authored.' },
    { term: 'Levels &amp; fills', html: '<code>info</code> 46% (zone 0), <code>success</code> 54% (zone 1), <code>warning</code> 60% (zone 2) and <code>error</code> 68% (zone 3). The level is mirrored to <code>data-water-state</code> on the control and pool; the shader tints the crest by zone while CSS fallback fills use level-matched gradients.' },
    { term: 'Dismiss &amp; restore', html: 'Dismiss sets <code>hidden</code> on the control, sets state <code>dismissed</code> on the control and pool, hides the pool wrapper and applies a 0% fill. A MutationObserver on <code>[data-water-level, hidden]</code> re-applies attribute changes; removing <code>hidden</code> restores the banner and its level. <code>setState(\'dismissed\')</code> does the same programmatically; setting a level after dismissal un-hides and restores it.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state { state, level, dismissed, percent, source }</code> bubbles from the control when a banner is dismissed, re-tinted or restored. <code>Waterflow.setState(alert, \'info\' | \'success\' | \'warning\' | \'error\' | \'dismissed\')</code>; <code>getState</code> returns the current level (or the last level while dismissed). Invalid input throws <code>Waterflow.setState: alert state must be …</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div class="wf-alert" data-water="alert" data-water-level="warning" role="status" aria-live="polite">
  <span class="wf-alert__icon" aria-hidden="true">!</span>
  <p class="wf-alert__body">Small craft advisory until dusk.</p>
  <button type="button" class="wf-alert__dismiss" data-water-dismiss>Dismiss</button>
</div>`,
    },
    {
      label: 'Read, set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const alert = document.querySelector('[data-water="alert"]');

alert.addEventListener('waterflow:state', (event) => {
  const { state, level, dismissed, percent } = event.detail;
  console.log(state, level, dismissed, percent);
});

wf.setState(alert, 'success');   // re-tint and restore if dismissed
wf.setState(alert, 'dismissed'); // hide the banner
wf.getState(alert);              // 'success'`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'info\' | \'success\' | \'warning\' | \'error\' | \'dismissed\', level, dismissed, percent, source }</code> bubbles from the control through <code>setState</code>, the dismiss button (<code>source: \'dismiss\'</code>) or attribute mutations (<code>source: \'attribute\'</code>).'],
    ['<code>Waterflow.setState(alert, state)</code>', 'One of <code>\'info\'</code>, <code>\'success\'</code>, <code>\'warning\'</code>, <code>\'error\'</code> or <code>\'dismissed\'</code>, case-insensitive. Any other value throws <code>Waterflow.setState: alert state must be "info", "success", "warning", "error" or "dismissed"</code>.'],
    ['<code>Waterflow.getState(alert)</code>', 'The current level string; while dismissed it still returns the last level. Use <code>debug()</code>\'s <code>dismissed</code> flag to distinguish.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'alert\'</code>, <code>state</code>, <code>level</code>, <code>dismissed</code>, <code>percent</code>, <code>zone</code> and <code>focus</code>; the pool entry reports the fill, zone and kind.'],
  ],

  a11y: [
    'The banner keeps its authored live-region semantics — <code>role="status"</code> with <code>aria-live="polite"</code> or <code>role="alert"</code> — so message text is announced without the library overriding the author\'s urgency choice.',
    'The dismiss button is a real 44 px button with an accessible name; the icon is decorative <code>aria-hidden</code> and the level is conveyed by words in the copy, not colour alone.',
    'Body text sits over a 66% ink scrim on a 24 px rounded pool surface; all four level fills stay behind that scrim, keeping white copy contrast at or above 4.5:1 in every theme.',
    'Dismiss uses the native <code>hidden</code> attribute on the control and hides the pool wrapper, removing the banner from the accessibility tree and the layout.',
    'The dismiss button takes a 3 px <code>--wf-focus</code> outline with an ink halo on keyboard focus. Destroy restores authored hidden, <code>data-water-level</code> and <code>data-water-state</code> attributes exactly.',
  ],
};
