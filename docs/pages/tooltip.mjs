export default {
  live: `<h3 class="kit-card__title" id="tooltip-card-title">Tooltip</h3>
<button type="button" id="tide-tooltip-trigger" data-water="tooltip" aria-describedby="tide-tip-source">Spring depth</button>
<span class="kit-tooltip-source" id="tide-tip-source" role="tooltip">Depth is measured at low tide.</span>
<output class="kit-card__readout" id="tooltip-readout" data-water-ui>HIDDEN · 48%</output>
<p class="kit-card__hint" data-water-ui>HOVER OR FOCUS · ESC HIDES</p>`,

  what: `<p>A focusable trigger — a real button or link — with a short description. The authored tooltip source is hidden while mounted and its text appears in a portalled water bubble (a small <code>.wf-tooltip</code> pool with <code>role="tooltip"</code>) on hover, keyboard focus or tap. The bubble fades in and out in the WebGL2 renderer, flips below the trigger when there is no room above, and stays inside the viewport margins.</p>`,

  useFor: [
    'One short clarification for an icon, a jargon term or a cramped control — a sentence or two at most.',
    'Keyboard and touch users too: focus shows the bubble, tap toggles it and <kbd>Escape</kbd> hides it.',
  ],
  notFor: [
    'Essential instructions, long paragraphs or interactive content — put those in visible text or a Dialog.',
    'Repeating the visible label verbatim; the tooltip should add information.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button type="button" data-water="tooltip" aria-describedby="tip-id"&gt;</code> (or an <code>&lt;a&gt;</code>) with a source element <code>&lt;span id="tip-id" role="tooltip"&gt;…&lt;/span&gt;</code>. The source is found through <code>aria-describedby</code> (preferring <code>role="tooltip"</code>); if none exists, a <code>title</code> attribute is used as the text and removed while mounted. The source is hidden and restored on destroy.' },
    { term: 'Hooks', html: 'Trigger pool <code>--wf-fill</code> is a constant <code>0.48</code>; <code>data-water-state</code> is <code>hidden</code> or <code>shown</code> on the trigger and its pool. The bubble is a body-level <code>.wf-pool--selectmenu.wf-tooltip</code> with <code>role="tooltip"</code>, fill <code>0.62</code>, <code>pointer-events: none</code>, an 18 px radius and a 58% ink scrim behind its text.' },
    { term: 'Show &amp; hide', html: 'Shown on mouse <code>pointerenter</code>, keyboard <code>focus</code> and <code>click</code> (tap). Hidden on mouse <code>pointerleave</code> when the trigger is not focused, <code>blur</code>, <kbd>Escape</kbd>, an outside pointer press, scrolling or resizing. While shown, <code>aria-describedby</code> points at the bubble’s id; hiding and destroying restore the original described-by.' },
    { term: 'Events', html: '<code>waterflow:state</code> bubbles from the trigger with <code>{ state: \'shown\' | \'hidden\', open, source }</code>; <code>source</code> is <code>pointer</code>, <code>pointerleave</code>, <code>focus</code>, <code>blur</code>, <code>click</code>, <code>escape</code>, <code>outside</code>, <code>scroll</code>, <code>resize</code> or <code>api</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" data-water="tooltip" aria-describedby="depth-tip">Spring depth</button>
<span id="depth-tip" role="tooltip">Depth is measured at low tide.</span>`,
    },
    {
      label: 'Control from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const trigger = document.getElementById('tide-tooltip-trigger');

wf.setState(trigger, 'shown');   // or true
wf.getState(trigger);            // 'shown' | 'hidden'
wf.setState(trigger, false);

trigger.addEventListener('waterflow:state', (event) => {
  const { state, open, source } = event.detail;
  console.log(state, open, source); // 'shown', true, 'focus' | 'pointer' | 'api' | ...
});`,
    },
  ],

  api: [
    ['setState(trigger, true | false | \'shown\' | \'hidden\')', 'Shows or hides the bubble; anything else throws <code>Waterflow.setState</code>.'],
    ['getState(trigger)', '<code>\'shown\'</code> or <code>\'hidden\'</code>.'],
    ['waterflow:state', 'Bubbles from the trigger with <code>{ state, open, source }</code>.'],
  ],

  a11y: [
    'The bubble is a real <code>role="tooltip"</code> and is wired to the trigger through <code>aria-describedby</code> while visible; the original source text is restored afterwards.',
    'It shows on keyboard focus as well as hover, never traps focus and never contains interactive content; <kbd>Escape</kbd> dismisses it.',
    'The trigger is a real button or link with a 3 px focus ring and a 54 px minimum height; the bubble is click-through (<code>pointer-events: none</code>) so it cannot block taps.',
    'It is not announced as a live region; it adds a description to the trigger, as the tooltip pattern intends.',
    'Bubble text is light on the dark tinted pool over the shared 66% select-menu portal scrim and the trigger over a 68% ink scrim, measured at or above 4.5:1 in every theme and both renderers; the source is hidden only while mounted and restored on destroy.',
    'Without JavaScript the source text remains visible as plain HTML beside the trigger.',
  ],
};
