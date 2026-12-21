export default {
  live: `<h3 class="kit-card__title" id="drip-tooltip-card-title">Drip tooltip</h3>
<button type="button" id="tide-drip-trigger" data-water="driptooltip" aria-describedby="tide-drip-source">Drip rate</button>
<span class="kit-tooltip-source" id="tide-drip-source" role="tooltip">One drop every four seconds.</span>
<output class="kit-card__readout" id="drip-tooltip-readout" data-water-ui>HIDDEN · TRIGGER 44% · BUBBLE 66%</output>
<p class="kit-card__hint" id="drip-tooltip-hint" data-water-ui>HOVER OR FOCUS · DROP GROWS ON THE BUBBLE · ESC HIDES</p>`,

  what: `<p>A tooltip trigger — a real button or link — with a short description, in a wetter dress than the plain Tooltip (17). The host is <code>data-water="driptooltip"</code>; the authored source is hidden while mounted and its text appears in a portalled water bubble carrying <code>role="tooltip"</code>, the <code>wf-tooltip--drip</code> class, a 20 px radius and a generated <code>.wf-tooltip__drop</code> droplet perched on its top edge. The trigger pool holds a 44% fill; the bubble grows from a 44% trigger fill to a 66% bubble fill as it opens. Hover, keyboard focus or tap shows it; <kbd>Escape</kbd>, blur, an outside press, scroll or resize hides it. It shares the tooltip engine's placement, viewport clamping, flip-below behaviour and <code>aria-describedby</code> wiring.</p>`,

  useFor: [
    'The same short clarifications as Tooltip — an icon, a jargon term, a cramped control — where a slightly richer, droplet-topped bubble fits the surrounding water UI.',
    'Keyboard and touch users too: focus shows the bubble, tap toggles it and <kbd>Escape</kbd> hides it.',
  ],
  notFor: [
    'Essential instructions, long paragraphs or interactive content — put those in visible text or a Puddle dialog (70) or Dialog (16).',
    'Repeating the visible label verbatim; the tooltip should add information.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;button type="button" data-water="driptooltip" aria-describedby="tip-id"&gt;</code> (or an <code>&lt;a&gt;</code>) with a source element <code>&lt;span id="tip-id" role="tooltip"&gt;…&lt;/span&gt;</code>. The source is found through <code>aria-describedby</code> (preferring <code>role="tooltip"</code>); if none exists, a <code>title</code> attribute is used and removed while mounted. The source is hidden and restored on destroy.' },
    { term: 'Hooks', html: 'Trigger pool <code>--wf-fill</code> is a constant <code>0.44</code> (while opening, the bubble grows from 44% to 66%); <code>data-water-state</code> is <code>hidden</code> or <code>shown</code> on the trigger and its pool. The bubble is a body-level <code>.wf-pool--selectmenu.wf-menu.wf-tooltip.wf-tooltip--drip</code> with <code>role="tooltip"</code>, fill <code>0.66</code>, <code>pointer-events: none</code>, a 20 px radius, a 66% ink scrim and the generated <code>.wf-tooltip__drop</code> droplet.' },
    { term: 'Show &amp; hide', html: 'Shown on mouse <code>pointerenter</code>, keyboard <code>focus</code> and <code>click</code> (tap). Hidden on mouse <code>pointerleave</code> when the trigger is not focused, <code>blur</code>, <kbd>Escape</kbd>, an outside pointer press, scrolling or resizing. While shown, <code>aria-describedby</code> points at the bubble’s id; hiding and destroying restore the original described-by.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state</code> bubbles from the trigger with <code>{ state: \'shown\' | \'hidden\', open, source }</code>; <code>source</code> is the id of the source element the bubble shows (here <code>tide-drip-source</code>), or <code>title</code> when the text came from a <code>title</code> attribute. <code>setState(trigger, true | false | \'shown\' | \'hidden\')</code>; <code>getState</code> returns <code>\'shown\'</code> or <code>\'hidden\'</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<button type="button" data-water="driptooltip" aria-describedby="drip-tip">Drip rate</button>
<span id="drip-tip" role="tooltip">One drop every four seconds.</span>`,
    },
    {
      label: 'Control from script',
      code: `const wf = Waterflow.init({ root: '#page' });
const trigger = document.getElementById('tide-drip-trigger');

wf.setState(trigger, 'shown');   // or true
wf.getState(trigger);            // 'shown' | 'hidden'
wf.setState(trigger, false);

trigger.addEventListener('waterflow:state', (event) => {
  const { state, open, source } = event.detail;
  console.log(state, open, source); // 'shown', true, 'tide-drip-source'
});`,
    },
  ],

  api: [
    ['setState(trigger, true | false | \'shown\' | \'hidden\')', 'Shows or hides the bubble; anything else throws <code>Waterflow.setState: drip tooltip state must be true, false, "shown" or "hidden"</code>.'],
    ['getState(trigger)', '<code>\'shown\'</code> or <code>\'hidden\'</code>.'],
    ['waterflow:state', 'Bubbles from the trigger with <code>{ state, open, source }</code>.'],
    ['debug()', 'The control entry carries <code>kind: \'driptooltip\'</code>, <code>state</code>, <code>open</code>, <code>source</code>, <code>bubbleId</code> and <code>percent: 0.44</code>.'],
  ],

  a11y: [
    'The bubble is a real <code>role="tooltip"</code> and is wired to the trigger through <code>aria-describedby</code> while visible; the original source text is restored afterwards.',
    'It shows on keyboard focus as well as hover, never traps focus and never contains interactive content; <kbd>Escape</kbd> dismisses it.',
    'The trigger is a real button or link with a 3 px focus ring and a 54 px minimum height; the bubble is click-through (<code>pointer-events: none</code>) so it cannot block taps, and the droplet is decorative (<code>aria-hidden</code>).',
    'It is not announced as a live region; it adds a description to the trigger, as the tooltip pattern intends.',
    'Bubble text is light on the dark tinted pool over the shared 66% select-menu portal scrim and the trigger over a 66% ink scrim, measured at or above 4.5:1 in every theme and both renderers; the source is hidden only while mounted and restored on destroy.',
    'Without JavaScript the source text remains visible as plain HTML beside the trigger.',
  ],
};
