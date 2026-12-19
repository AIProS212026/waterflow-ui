export default {
  live: `<h3 class="kit-card__title" id="tag-input-card-title">Tag input</h3>
<p class="kit-card__label" id="tag-label">Reef tags</p>
<div class="wf-tags" id="tide-tags" data-water="tag" role="group" aria-labelledby="tag-label" data-water-name="reef-tags" data-water-max-tags="6" data-water-initial="reef, lagoon" aria-describedby="tag-hint">
  <ul class="wf-tags__list" aria-label="Selected tags"></ul>
  <input class="wf-tags__entry" id="tag-entry" type="text" aria-label="Add a tag" autocomplete="off" placeholder="Add a tag…" />
</div>
<output class="kit-card__readout" id="tag-readout" data-water-ui>2 TAGS · 48%</output>
<p class="kit-card__hint" id="tag-hint" data-water-ui>ENTER OR COMMA ADDS · BACKSPACE REMOVES · MAX 6</p>`,

  what: `<p>A real text input in a rounded water vessel with removable chips. On mount the library clears the authored <code>&lt;ul&gt;</code> and rebuilds it from <code>data-water-initial</code> (comma, semicolon or newline separated): each tag becomes a chip with visible text and a real remove button. Typing a comma, semicolon or newline splits the entry as you type; <kbd>Enter</kbd>, <kbd>,</kbd> or <kbd>;</kbd> commits the typed text; <kbd>Backspace</kbd> on an empty entry removes the last chip; each chip\'s × button removes that tag and returns focus to the entry. Duplicates are ignored case-insensitively and the list stops at <code>data-water-max-tags</code>. Hidden inputs named by <code>data-water-name</code> are appended to the host so a surrounding form posts the tags.</p>`,

  useFor: [
    'Collecting several short free-text labels — topics, tags, skills, filters.',
    'Compact token fields where chips should be removable by pointer and keyboard alike.',
  ],
  notFor: [
    'Picking from a fixed option list — use Combobox (21) or Toggle group (13).',
    'A single free-text value — use Field (07).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="tag" role="group" aria-labelledby="label-id" data-water-name="reef-tags" data-water-max-tags="6" data-water-initial="reef, lagoon"&gt;</code> containing a <code>&lt;ul class="wf-tags__list"&gt;</code> (children are replaced on mount) and an <code>&lt;input class="wf-tags__entry" type="text"&gt;</code> for typing. A missing list is generated; a <code>.wf-tags__status</code> live region is always appended. The host\'s <code>data-water-initial</code> seeds the chips; <code>data-water-max-tags</code> defaults to 6.' },
    { term: 'Chips &amp; hidden inputs', html: 'Each tag renders as <code>li.wf-tags__chip[data-water-tag]</code> with <code>span.wf-tags__text</code> and a real <code>button.wf-tags__remove</code> named <em>Remove &lt;tag&gt;</em> whose × glyph is <code>aria-hidden</code>. One <code>&lt;input type="hidden" class="wf-tags__value" name="…"&gt;</code> per tag is appended to the host. A screen-reader-only <code>role="status"</code> element reports <em>No tags selected</em>, <em>N tag(s)</em> or <em>N tags, maximum reached</em>.' },
    { term: 'Entry, keys &amp; limits', html: 'On <code>input</code>, a value containing <code>,</code>, <code>;</code> or a newline is split, each trimmed token is added and the entry is cleared. <kbd>Enter</kbd> commits the entry; <kbd>,</kbd> and <kbd>;</kbd> do the same and are swallowed. <kbd>Backspace</kbd> in an empty entry removes the last tag. Tokens are trimmed, collapsed and de-duplicated case-insensitively; additions stop at the maximum. <code>--wf-fill = 0.18 + 0.74 × min(count / 5, 1)</code>; <code>data-water-state</code> is <code>empty</code>, <code>filled</code> or <code>invalid</code>.' },
    { term: 'Events &amp; API', html: '<code>waterflow:input { tags, count, percent }</code> bubbles on every change; <code>waterflow:state { state: \'added\' | \'removed\' | \'updated\' | \'cleared\', tags, count, percent, tag, source }</code> says what changed. <code>Waterflow.setState(host, [\'reef\', \'kelp\'])</code> or a comma-separated string replaces the list (trimmed, de-duplicated, capped); <code>null</code> clears; anything else throws. <code>Waterflow.getState(host)</code> returns a copy of the tag array.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<p id="tag-label">Reef tags</p>
<div data-water="tag" role="group" aria-labelledby="tag-label"
     data-water-name="reef-tags" data-water-max-tags="6" data-water-initial="reef, lagoon">
  <ul class="wf-tags__list" aria-label="Selected tags"></ul>
  <input class="wf-tags__entry" type="text" aria-label="Add a tag" autocomplete="off" />
</div>`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const tags = document.getElementById('tide-tags');

tags.addEventListener('waterflow:state', (event) => {
  const { state, tags: list, count, tag, source } = event.detail;
  console.log(state, list, count, tag); // 'added', ['reef', 'lagoon', 'kelp'], 3, 'kelp'
});

wf.setState(tags, ['reef', 'mangrove']); // replaces the chips
wf.getState(tags);                       // ['reef', 'mangrove']
wf.setState(tags, null);                 // clears every tag`,
    },
  ],

  api: [
    ['setState(host, string | string[] | null)', 'Replaces the tags: a comma/semicolon/newline-separated string or an array of strings is trimmed, de-duplicated case-insensitively and capped at <code>data-water-max-tags</code>; <code>null</code> clears. Non-strings throw <code>Waterflow.setState: tag state must be a string, an array of strings, or null</code> (or <code>… tag state array must contain strings</code>).'],
    ['getState(host)', 'A copy of the current tag array.'],
    ['waterflow:input', 'Bubbles on every add, remove or clear with <code>{ tags, count, percent }</code>.'],
    ['waterflow:state', 'Bubbles with <code>{ state: \'added\' | \'removed\' | \'updated\' | \'cleared\', tags, count, percent, tag, source }</code>.'],
  ],

  a11y: [
    'The entry is a real <code>&lt;input type="text"&gt;</code> with its own accessible name (<code>aria-label</code> or a label); the host is a <code>role="group"</code> named by <code>aria-labelledby</code>.',
    'Every chip\'s remove control is a real <code>&lt;button type="button"&gt;</code> named <em>Remove &lt;tag&gt;</em>; its × glyph is <code>aria-hidden</code>, and removing returns focus to the entry so keyboard users can keep typing.',
    'A visually hidden <code>role="status" aria-live="polite"</code> element announces the count in words — <em>No tags selected</em>, <em>2 tags</em>, <em>6 tags, maximum reached</em> — and is also readable as the entry\'s description.',
    'Keyboard-only operation covers everything: <kbd>Enter</kbd>, <kbd>,</kbd> and <kbd>;</kbd> add; <kbd>Backspace</kbd> in an empty entry removes the last tag; <kbd>Tab</kbd> reaches each remove button, and focus rings use 3 px <code>--wf-focus</code> with an ink halo.',
    'The readout shows the count and percent in words; duplicates are ignored case-insensitively and the maximum is enforced in the UI, the event payloads and the API alike.',
    'Without JavaScript the authored list and text entry remain visible and usable as plain markup; destroy restores the original list children, clears generated chips, status and hidden inputs, and restores the entry\'s value and attributes.',
  ],
};
