export default {
  live: `<h3 class="kit-card__title" id="tree-view-card-title">Tree view</h3>
<p class="kit-card__label" id="tree-label">Reef habitat</p>
<ul class="wf-tree__root" id="tide-tree" data-water="tree" role="tree" aria-labelledby="tree-label" aria-describedby="tree-hint">
  <li class="wf-tree__item" role="treeitem" id="tree-reef" data-water-value="reef-shelf" aria-expanded="true" aria-selected="false">
    <div class="wf-tree__row">
      <button type="button" class="wf-tree__toggle" aria-label="Collapse Reef shelf"><span aria-hidden="true">▾</span></button>
      <span class="wf-tree__label">Reef shelf</span>
    </div>
    <ul class="wf-tree__group" role="group">
      <li class="wf-tree__item" role="treeitem" id="tree-tide" data-water-value="tide-pool" aria-selected="true">
        <div class="wf-tree__row">
          <span class="wf-tree__spacer" aria-hidden="true"></span>
          <span class="wf-tree__label">Tide pool</span>
        </div>
      </li>
      <li class="wf-tree__item" role="treeitem" id="tree-kelp" data-water-value="kelp-bed" aria-selected="false">
        <div class="wf-tree__row">
          <span class="wf-tree__spacer" aria-hidden="true"></span>
          <span class="wf-tree__label">Kelp bed</span>
        </div>
      </li>
    </ul>
  </li>
  <li class="wf-tree__item" role="treeitem" id="tree-lagoon" data-water-value="lagoon" aria-expanded="true" aria-selected="false">
    <div class="wf-tree__row">
      <button type="button" class="wf-tree__toggle" aria-label="Collapse Lagoon"><span aria-hidden="true">▾</span></button>
      <span class="wf-tree__label">Lagoon</span>
    </div>
    <ul class="wf-tree__group" role="group">
      <li class="wf-tree__item" role="treeitem" id="tree-sandbar" data-water-value="sandbar" aria-selected="false">
        <div class="wf-tree__row">
          <span class="wf-tree__spacer" aria-hidden="true"></span>
          <span class="wf-tree__label">Sandbar</span>
        </div>
      </li>
      <li class="wf-tree__item" role="treeitem" id="tree-mangrove" data-water-value="mangrove" aria-selected="false">
        <div class="wf-tree__row">
          <span class="wf-tree__spacer" aria-hidden="true"></span>
          <span class="wf-tree__label">Mangrove</span>
        </div>
      </li>
    </ul>
  </li>
  <li class="wf-tree__item" role="treeitem" id="tree-deep" data-water-value="deep-channel" aria-expanded="false" aria-selected="false">
    <div class="wf-tree__row">
      <button type="button" class="wf-tree__toggle" aria-label="Expand Deep channel"><span aria-hidden="true">▾</span></button>
      <span class="wf-tree__label">Deep channel</span>
    </div>
    <ul class="wf-tree__group" role="group">
      <li class="wf-tree__item" role="treeitem" id="tree-trench" data-water-value="trench" aria-selected="false">
        <div class="wf-tree__row">
          <span class="wf-tree__spacer" aria-hidden="true"></span>
          <span class="wf-tree__label">Trench</span>
        </div>
      </li>
    </ul>
  </li>
</ul>
<output class="kit-card__readout" id="tree-readout" data-water-ui>SELECTED · TIDE POOL · 42%</output>
<p class="kit-card__hint" id="tree-hint" data-water-ui>ARROWS MOVE · RIGHT / LEFT EXPANDS · ENTER SELECTS</p>`,

  what: `<p>A real ARIA tree that keeps its authored <code>role="tree"</code>, <code>role="treeitem"</code> and <code>role="group"</code> structure. On mount the library finds each item\'s <code>.wf-tree__row</code>, label, toggle and child group, generates a toggle button when a parent item has none, wires <code>aria-expanded</code>, <code>aria-selected</code> and roving <code>tabindex</code>, and hides collapsed groups with the <code>hidden</code> attribute. A decorative water lens sits behind the selected row. Arrow keys move the active item among visible rows, <kbd>ArrowRight</kbd> expands or steps into the first child, <kbd>ArrowLeft</kbd> collapses or steps to the parent, <kbd>Home</kbd>/<kbd>End</kbd> jump to the ends, and <kbd>Enter</kbd>/<kbd>Space</kbd> select. Clicking a row selects it and focuses the item; toggles expand or collapse without changing the selection.</p>`,

  useFor: [
    'Nested navigation, file and folder browsers, categories and taxonomies.',
    'Any hierarchy where parents expand, collapse and selections are reported as a single value.',
  ],
  notFor: [
    'Pick one of a flat list of options — use Select (12) or Radios (08).',
    'A table of sortable rows — use Table (20).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;ul data-water="tree" role="tree" aria-labelledby="label-id"&gt;</code> with nested <code>&lt;li role="treeitem" class="wf-tree__item" data-water-value="…" aria-selected="true|false"&gt;</code> items. Each item holds a <code>&lt;div class="wf-tree__row"&gt;</code> containing a toggle button (<code>.wf-tree__toggle</code>) or a decorative <code>.wf-tree__spacer</code>, and a <code>.wf-tree__label</code>. Child items sit inside a <code>&lt;ul class="wf-tree__group" role="group"&gt;</code>; parent items carry <code>aria-expanded="true"</code> or <code>"false"</code>. A missing row or toggle is generated on mount.' },
    { term: 'Toggles &amp; structure', html: 'For every item with a child group, the toggle gets <code>aria-label</code> <em>Collapse &lt;label&gt;</em> or <em>Expand &lt;label&gt;</em> (reflecting state) and <code>tabindex="-1"</code>. Collapsed groups receive <code>hidden</code>; every item gets <code>aria-selected="true"</code> or <code>"false"</code>. Roving <code>tabindex</code> puts <code>0</code> on the single visible active item and <code>-1</code> on the rest. The <code>data-water-value</code> attribute (falling back to the item id, then a slug of the label) is what events and <code>getState</code> report.' },
    { term: 'Keyboard &amp; pointer', html: '<kbd>ArrowDown</kbd>/<kbd>ArrowUp</kbd> move among visible items; <kbd>Home</kbd>/<kbd>End</kbd> go to the first/last visible item; <kbd>ArrowRight</kbd> expands a collapsed parent or moves to its first child; <kbd>ArrowLeft</kbd> collapses an expanded parent or moves to the parent item; <kbd>Enter</kbd>/<kbd>Space</kbd> select the active item. Clicking a row selects it and focuses the item; clicking the toggle expands or collapses only. The lens is positioned with <code>--wf-tree-x</code>, <code>--wf-tree-y</code>, <code>--wf-tree-w</code>, <code>--wf-tree-h</code> and shown through <code>--wf-tree-op</code>; <code>--wf-fill</code> is a constant <code>0.42</code>.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state</code> bubbles with <code>{ state: \'selected\' | \'cleared\' | \'expanded\' | \'collapsed\', value, id, label, expanded, visible, total, percent, source }</code>, and selection changes also emit <code>waterflow:input { value, id, label, source }</code>. <code>Waterflow.setState(tree, \'tide-pool\')</code> expands any collapsed ancestors, then selects; it accepts an element, a zero-based index, a value, id or label (case-insensitive), or <code>null</code>/<code>&quot;&quot;</code> to clear. Unknown input throws. <code>Waterflow.getState(tree)</code> returns the selected value or <code>null</code>.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<p id="tree-label">Reef habitat</p>
<ul data-water="tree" role="tree" aria-labelledby="tree-label">
  <li class="wf-tree__item" role="treeitem" data-water-value="reef-shelf" aria-expanded="true" aria-selected="false">
    <div class="wf-tree__row">
      <button type="button" class="wf-tree__toggle"><span aria-hidden="true">▾</span></button>
      <span class="wf-tree__label">Reef shelf</span>
    </div>
    <ul class="wf-tree__group" role="group">
      <li class="wf-tree__item" role="treeitem" data-water-value="tide-pool" aria-selected="true">
        <div class="wf-tree__row">
          <span class="wf-tree__spacer" aria-hidden="true"></span>
          <span class="wf-tree__label">Tide pool</span>
        </div>
      </li>
    </ul>
  </li>
</ul>`,
    },
    {
      label: 'Read, set & listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const tree = document.getElementById('tide-tree');

tree.addEventListener('waterflow:state', (event) => {
  const { state, value, label, expanded, visible } = event.detail;
  console.log(state, value, visible); // 'selected', 'kelp-bed', 7
});

wf.setState(tree, 'trench'); // expands Deep channel, then selects Trench
wf.getState(tree);           // 'trench'
wf.setState(tree, null);     // clears the selection`,
    },
  ],

  api: [
    ['setState(tree, value | id | label | index | element | null)', 'Expands ancestors, then selects the matching item (element, zero-based index, value, id or case-insensitive label); <code>null</code> or <code>&quot;&quot;</code> clears. Unknown input throws <code>Waterflow.setState: unknown tree item &quot;…&quot;</code>.'],
    ['getState(tree)', 'The selected item\'s <code>data-water-value</code> (or id/label slug), or <code>null</code> when nothing is selected.'],
    ['waterflow:state', 'Bubbles with <code>{ state, value, id, label, expanded, visible, total, percent, source }</code> for selection, clearing, expansion and collapse.'],
    ['waterflow:input', 'Bubbles on selection changes with <code>{ value, id, label, source }</code>.'],
  ],

  a11y: [
    'The authored <code>role="tree"</code>, <code>role="treeitem"</code> and <code>role="group"</code> structure stays intact, so screen readers announce hierarchy, expanded state and position; parent toggles are real buttons named <em>Collapse &lt;label&gt;</em> / <em>Expand &lt;label&gt;</em> and are removed from the tab order in favour of the treeitem.',
    'Roving <code>tabindex</code> keeps one tab stop inside the tree, on the visible active item; arrow keys, <kbd>Home</kbd>/<kbd>End</kbd> and <kbd>Enter</kbd>/<kbd>Space</kbd> follow the ARIA tree pattern, and collapsed groups are hidden with the native <code>hidden</code> attribute so invisible items cannot be reached or read.',
    'Selection is communicated by <code>aria-selected="true"</code> on the item as well as the lens and heavier label weight; colour is never the only cue. Focus shows a 3 px <code>--wf-focus</code> outline with an ink halo on the treeitem (and on toggle buttons).',
    'Toggles are 28 px with generous row height (36 px rows), rows are clickable across their width, and the lens is <code>aria-hidden</code> and <code>pointer-events: none</code>.',
    'The readout and live events state the selected label and visible count in words; <code>data-water-state="ready"</code> marks the mounted tree.',
    'Without JavaScript every item and group is visible in a nested list and the toggle buttons are real buttons; destroy removes generated toggles, restores <code>aria-expanded</code>, <code>aria-selected</code>, <code>tabindex</code>, toggle labels and group <code>hidden</code> values, and drops the lens.',
  ],
};
