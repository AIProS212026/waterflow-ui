export default {
  live: `<h3 class="kit-card__title" id="filedrop-card-title">File drop</h3>
<label class="kit-card__label" id="filedrop-label" for="tide-files">Tide logs</label>
<input type="file" id="tide-files" data-water="filedrop" multiple data-water-prompt="Drop tide logs here or tap to browse" data-water-max-files="4" data-water-max-size="5242880" aria-describedby="filedrop-hint" />
<output class="kit-card__readout" id="filedrop-readout" data-water-ui for="tide-files">NO FILES · 0 B · 18%</output>
<p class="kit-card__hint" id="filedrop-hint" data-water-ui>UP TO 4 FILES · 5.0 MB TOTAL · TAP × ON A ROW TO REMOVE IT</p>`,

  what: `<p>A real <code>&lt;input type="file"&gt;</code> laid invisibly over a rectangular pool, so the native picker still opens by tap, click, <kbd>Enter</kbd> or <kbd>Space</kbd> while the water panel shows the prompt, the limits and the selected files. Dragging files over the pool sets <code>data-water-dragover</code>, ripples the water under the pointer and on drop accepts the files, lists each name and size, updates the pool level by the larger of file count and total size against the limits, and flags <code>over</code> when either limit is exceeded. Each listed file carries its own <code>×</code> remove button above the native input, so a single file can be taken back out without clearing the whole selection. Dropping writes the files back onto the native input through a <code>DataTransfer</code> and fires a native <code>change</code>; picking through the native chooser updates everything through the input's own <code>change</code>; removing a row rebuilds the native <code>FileList</code> the same way, fires native <code>input</code> and <code>change</code>, and emits both water events tagged with the removed file.</p>`,

  useFor: [
    'Uploading a handful of small files where the count and size budget should be visible before submitting, and a mistaken pick should be removable one file at a time.',
    'Touch forms that want a large drop-or-tap target but still submit a real file input.',
  ],
  notFor: [
    'Uploading or previewing large media libraries — the pool shows names and sizes only, with no thumbnails or chunked upload.',
    'Picking files the form needs to validate per type — the native input still exposes <code>accept</code>, but the water list shows no type icons.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="file" data-water="filedrop" multiple data-water-max-files="4" data-water-max-size="5242880" data-water-prompt="Drop files here"&gt;</code>. <code>data-water-max-files</code> defaults to 4 and <code>data-water-max-size</code> (bytes, on the total) defaults to 5 MB; <code>data-water-prompt</code> sets the prompt line. Add <code>multiple</code> for several files; without it only the first file is kept. Name the input with <code>&lt;label for&gt;</code>, <code>aria-labelledby</code> or <code>aria-label</code>.' },
    { term: 'Drop zone', html: 'Inside the pool the library adds a <code>.wf-drop__content</code> block with the prompt, a meta line (<em>UP TO 4 FILES · 5.0 MB TOTAL</em> when empty, then <em>2 FILES · 128 KB</em> and <em>· OVER LIMIT</em> when over) and a hidden <code>role="list"</code> of file rows. Each row is <code>.wf-drop__item</code> holding the name, the size and a real <code>&lt;button type="button" class="wf-drop__remove"&gt;</code> labelled <em>Remove &lt;name&gt;</em> (<code>×</code>) — a 44 × 44 px target stacked above the native input so it receives the pointer and the keyboard. The native file input is stretched over the rest of the pool at opacity 0 as the click and keyboard target. <code>dragenter</code>/<code>dragover</code> add <code>data-water-dragover</code> to the pool and stamp a ripple at the pointer (throttled); <code>dragleave</code>, <code>drop</code>, window <code>drop</code> and <code>dragend</code> end the drag state.' },
    { term: 'Limits &amp; fill', html: '<code>over = count &gt; maxFiles || totalSize &gt; maxSize</code>; files are listed but not blocked when over. <code>--wf-fill = 0.18 + 0.74 × clamp(max(count / maxFiles, totalSize / maxSize), 0, 1)</code>, so an empty zone is 18%, a single file within the limits raises it, and reaching either limit is 92%. Sizes are formatted in B, KB, MB, GB or TB (one decimal under 10, whole numbers above). <code>data-water-state</code> is <code>empty</code>, <code>filled</code>, <code>over</code> or <code>invalid</code>.' },
    { term: 'Removing one file', html: 'Clicking a row\'s <code>×</code> button (pointer, touch, <kbd>Enter</kbd> or <kbd>Space</kbd> while focused) removes only that file: the library rebuilds the native <code>FileList</code> through a <code>DataTransfer</code> (falling back to clearing <code>input.value</code> where that is unavailable), re-renders the list, meta line and fill, fires native <code>input</code> and <code>change</code> on the input, and dispatches <code>waterflow:input</code> and <code>waterflow:state</code> with an extra <code>removed: { name, size, type }</code> field. The hidden <code>role="status"</code> region announces <em>Removed &lt;name&gt;. &lt;count&gt; files selected, &lt;size&gt;</em>. Focus moves to the next row\'s remove button (or the previous one at the end of the list), and back to the native input when the last file is removed.' },
    { term: 'Events, list &amp; API', html: 'A drop or native pick fires native <code>change</code> (drop only) plus <code>waterflow:input { files, count, size, percent, over }</code> — <code>files</code> is an array of <code>{ name, size, type }</code> — and <code>waterflow:state { state, count, size, percent, over }</code>; a removal adds <code>removed: { name, size, type }</code> to both and also fires native <code>input</code> and <code>change</code>. A visually hidden polite <code>role="status"</code> region announces the selection (and <em>Removed &lt;name&gt;.</em> before the remaining count on removal) or that it is over the limit. <code>getState(field)</code> returns the selected file names as an array; <code>setState</code> throws <code>Waterflow.setState: filedrop has no state — files are owned by the native input</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="tide-files">Tide logs</label>
<input type="file" id="tide-files" data-water="filedrop" multiple
       data-water-prompt="Drop tide logs here or tap to browse"
       data-water-max-files="4" data-water-max-size="5242880" />`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const field = document.getElementById('tide-files');

field.addEventListener('waterflow:state', (event) => {
  const { state, count, size, over, removed } = event.detail;
  console.log(state, count, size, over); // 'filled', 2, 131072, false
  if (removed) console.log('removed', removed.name); // 'low-tide.csv'
});

field.addEventListener('waterflow:input', (event) => {
  console.log(event.detail.files.map((f) => f.name));
});

// Removals also fire native input + change, so plain form code reacts:
field.addEventListener('change', () => console.log(field.files.length));

wf.getState(field); // ['high-tide.csv', 'low-tide.csv']`,
    },
  ],

  api: [
    ['getState(field)', 'An array of the selected file names (in the order shown), or <code>[]</code> when none are selected.'],
    ['setState(field, …)', 'Unsupported: throws <code>Waterflow.setState: filedrop has no state — files are owned by the native input</code>. Write <code>input.files</code> or drop files instead.'],
    ['waterflow:input', 'Bubbles after a drop, native pick or row removal with <code>{ files, count, size, percent, over, removed? }</code>; <code>removed</code> is <code>{ name, size, type }</code> on a removal.'],
    ['waterflow:state', 'Bubbles with <code>{ state: \'empty\' | \'filled\' | \'over\' | \'invalid\', count, size, percent, over, removed? }</code>; a removal also fires native <code>input</code> and <code>change</code> on the input.'],
  ],

  a11y: [
    'The real <code>&lt;input type="file"&gt;</code> is the focusable control: stretched over the pool at opacity 0, it opens the native picker by tap, click, <kbd>Enter</kbd> or <kbd>Space</kbd> and keeps <code>aria-describedby</code> and label relationships working.',
    'Every listed file has its own real <code>&lt;button type="button"&gt;</code> named <em>Remove &lt;name&gt;</em>, reachable by <kbd>Tab</kbd> and activated by <kbd>Enter</kbd>/<kbd>Space</kbd> or a 44 × 44 px touch target; after a removal focus lands on the next row\'s remove button or back on the input when the list is empty, so focus never drops to the body.',
    'The pool draws a 3 px <code>--wf-focus</code> focus ring plus an ink halo while the native input or a remove button has focus, and the active drag state adds a brighter ring and halo to the surface.',
    'A visually hidden <code>role="status" aria-live="polite"</code> region announces the selection count and size, and on removal reads <em>Removed &lt;name&gt;. &lt;count&gt; files selected, &lt;size&gt;</em>; the visible list is a real <code>role="list"</code> named <em>Selected files</em>.',
    'Nothing relies on colour alone: the meta line states the count, total size and <em>OVER LIMIT</em> in words, and <code>data-water-state="over"</code> mirrors it for styling.',
    'The pool is at least 132 px tall with a full-width target, so it is easy to hit on a phone; the drop area is the whole pool, not just the prompt text.',
    'Without JavaScript the native file input still works and the authored label, hint and prompt remain; with CSS-only fallback the surface and fill render as still water. Destroy removes the injected content and status region.',
  ],
};
