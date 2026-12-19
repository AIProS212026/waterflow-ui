export default {
  live: `<h3 class="kit-card__title" id="search-card-title">Search</h3>
<label class="kit-card__label" id="search-label" for="tide-search">Search anchorages</label>
<input type="search" id="tide-search" data-water="search" data-water-results="#tide-search-results" placeholder="Type to filter six bays…" autocomplete="off" aria-describedby="search-hint" />
<output class="kit-card__readout" id="search-readout" data-water-ui for="tide-search">EMPTY · 6 RESULTS</output>
<ul class="kit-search-results" id="tide-search-results" role="list" data-water-ui aria-label="Filtered anchorages">
  <li data-water-result>Lagoon Bay</li>
  <li data-water-result>Reef Point</li>
  <li data-water-result>Coral Cove</li>
  <li data-water-result>Anchor Shoal</li>
  <li data-water-result>Driftwood Inlet</li>
  <li data-water-result>Turtle Bank</li>
</ul>
<p class="kit-card__hint" id="search-hint" data-water-ui>ESCAPE CLEARS · LIVE RESULT COUNT · NO MATCHES HINT</p>`,

  what: `<p>A real <code>&lt;input type="search"&gt;</code> in a pill pool with a water clear button and a live results meta. When the input carries <code>data-water-results="#list"</code> (or <code>aria-controls</code> pointing at a list), the library filters that list\'s items by case-insensitive substring as you type, hides non-matches, counts matches and announces the count in a polite <code>role="status"</code> region; an empty query restores every item\'s original <code>hidden</code> state. <kbd>Escape</kbd> clears a non-empty query (and focuses the field), the clear button does the same by pointer or keyboard, and the native <code>search</code> event is forwarded as a state change. The shader lens tracks the caret, so the water follows the insertion point.</p>`,

  useFor: [
    'Filtering a visible list or card set on the same page — anchorages, products, FAQs, log lines.',
    'Site or table search where a clear affordance and a spoken result count matter.',
  ],
  notFor: [
    'Choosing from a closed list with suggestions — use Combobox (21) or Select (12).',
    'Server-side search without a local list — the field still works, but filtering and the count need a list element to read.',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;input type="search" data-water="search" data-water-results="#list-id"&gt;</code>. The results element is any container whose items are <code>[data-water-result]</code> children (or element children when none carry that marker). Name the field with <code>&lt;label for&gt;</code>, <code>aria-labelledby</code> or <code>aria-label</code>.' },
    { term: 'Results filtering', html: 'Filtering is a plain case-insensitive substring match on each item\'s <code>textContent</code>. When the query is empty each item returns to the <code>hidden</code> value it had before mount. While a query is active the pool emits <code>data-water-has-results="true"</code> or <code>"false"</code>; the built-in meta reads <code>N RESULTS</code> / <code>1 RESULT</code> / <code>NO MATCHES</code> and is a <code>role="status" aria-live="polite"</code> element appended to the pool.' },
    { term: 'Clear &amp; Escape', html: 'A <code>&lt;button type="button" class="wf-search__clear" aria-label="Clear search"&gt;</code> is created inside the pool and shown only when the query is non-empty; activating it (pointer, <kbd>Enter</kbd> or <kbd>Space</kbd>) clears the native value, restores the list and returns focus to the input. <kbd>Escape</kbd> while the field is focused and non-empty does the same. Browser-native cancel buttons and decorations are hidden so the water clear button is the single affordance.' },
    { term: 'Fill &amp; events', html: '<code>--wf-fill = 0.24 + 0.72 × clamp(measured text width / content width, 0, 1)</code> with a <code>length / 24</code> fallback, so an empty field is 24%. <code>data-water-state</code> is <code>empty</code>, <code>filled</code> or <code>invalid</code>. <code>waterflow:input</code> carries <code>{ value, length, percent, results }</code>; the native <code>search</code> event dispatches <code>waterflow:state { state: \'searched\' | \'cleared\', value, results, length }</code>. <code>setState(field, text)</code> filters without firing native events; <code>getState(field)</code> returns the query string.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<label for="tide-search">Search anchorages</label>
<input type="search" id="tide-search" data-water="search"
       data-water-results="#tide-search-results" placeholder="Type to filter…" />
<ul id="tide-search-results">
  <li data-water-result>Lagoon Bay</li>
  <li data-water-result>Reef Point</li>
  <li data-water-result>Coral Cove</li>
</ul>`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const field = document.getElementById('tide-search');

field.addEventListener('waterflow:input', (event) => {
  const { value, results, percent } = event.detail;
  console.log(value, results, percent); // 'reef', 1, 0.52
});

field.addEventListener('waterflow:state', (event) => {
  console.log(event.detail.state); // 'searched' or 'cleared'
});

wf.setState(field, 'cove'); // filters the list, announces the count
wf.getState(field);         // 'cove'`,
    },
  ],

  api: [
    ['setState(field, text)', 'Writes the string, filters the results list, refreshes fill/meta and dispatches custom events (no native events); non-strings throw.'],
    ['getState(field)', 'The current query string.'],
    ['waterflow:input', 'Bubbles on edits with <code>{ value, length, percent, results }</code> where <code>results</code> is the visible match count or <code>null</code> when no list is wired.'],
    ['waterflow:state', 'Bubbles on the native <code>search</code> event, clear button, Escape and API with <code>{ state, value, results, length }</code>.'],
  ],

  a11y: [
    'Real <code>&lt;input type="search"&gt;</code> with its native role and semantics; the clear button is a real <code>&lt;button type="button" aria-label="Clear search"&gt;</code> and appears only when there is something to clear.',
    '<code>Escape</code> clears and keeps focus in the field; the clear button returns focus to the field after clearing, so keyboard users are never stranded.',
    'The result count is a polite live region (<code>role="status" aria-live="polite"</code>) and visible as a meta label; filtered items use the native <code>hidden</code> attribute so screen readers skip them.',
    'The field is 54 px tall with a 3 px <code>--wf-focus</code> outline and ink halo; the clear button is 38 px inside the pool with its own focus ring and an ink-backed contrast.',
    'Nothing relies on colour alone: the meta text states the count or <em>NO MATCHES</em>, and <code>data-water-has-results</code> mirrors it for styling.',
    'Without JavaScript the search input still types and the list stays visible; destroy restores each item\'s original <code>hidden</code> state and removes the clear button and meta.',
  ],
};
