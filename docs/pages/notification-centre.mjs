export default {
  live: `<h3 class="kit-card__title" id="notification-centre-card-title">Notification centre</h3>
<p class="kit-card__label" id="notifications-label">Tide desk alerts</p>
<div class="wf-notif" id="tide-notifications" data-water="notifications" data-water-empty="You are all caught up.">
  <button type="button" class="wf-notif__bell" id="tide-notif-bell" aria-label="Notifications">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9a6 6 0 0 1 12 0c0 4 1.5 5.5 2.5 6.5H3.5C4.5 14.5 6 13 6 9Z"></path><path d="M10 19a2 2 0 0 0 4 0"></path></svg>
  </button>
  <ul class="wf-notif__source" id="tide-notif-source">
    <li data-water-notification data-water-id="note-tide" data-water-title="Tide table refreshed" data-water-time="09:40" data-water-level="info" data-water-unread>Tide table refreshed</li>
    <li data-water-notification data-water-id="note-wind" data-water-title="Wind advisory for the strait" data-water-time="08:15" data-water-level="warning" data-water-unread>Wind advisory for the strait</li>
    <li data-water-notification data-water-id="note-moon" data-water-title="Moon phase updated" data-water-time="Yesterday" data-water-level="info">Moon phase updated</li>
  </ul>
</div>
<output class="kit-card__readout" id="notifications-readout" data-water-ui>2 UNREAD · 3 NOTIFICATIONS</output>
<p class="kit-card__hint" id="notifications-hint" data-water-ui>OPEN THE BELL · MARK READ OR DISMISS · ESC CLOSES · SOURCE LIST RESTORED ON DESTROY</p>`,

  what: `<p>A bell button over a small water pool with a generated unread-count badge and a portalled notification inbox. The authored list of <code>[data-water-notification]</code> items is the source of truth: each item supplies <code>data-water-id</code>, <code>data-water-title</code>, <code>data-water-time</code>, <code>data-water-level</code> and the <code>data-water-unread</code> flag. On mount the library hides the source list, appends a decorative <code>span.wf-notif__badge</code> to the bell and updates the bell\'s <code>aria-label</code> with the unread count. Opening the bell lazily builds a body portal with a heading, a real <code>role="list"</code>, an empty message and a polite <code>role="status"</code> region, positions it under (or above) the bell within the viewport, and focuses the first enabled row button. Each row carries a real button to mark it read (disabled once read) and a real button to dismiss it. Escape, an outside pointer press and a scroll outside close the panel; focus returns to the bell.</p>`,

  useFor: [
    'App headers with a notification inbox that needs unread counts, mark-read and dismiss controls.',
    'Mobile layouts where the list should float over the page without shifting header layout.',
  ],
  notFor: [
    'Transient single-line feedback — use Toast (06).',
    'A blocking confirmation — use Dialog (16) or Drawer (42).',
  ],

  options: [
    { term: 'Markup', html: '<code>&lt;div data-water="notifications" data-water-empty="You are all caught up."&gt;</code> containing a real <code>&lt;button class="wf-notif__bell"&gt;</code> (bell icon inside) and a source list (for example <code>&lt;ul class="wf-notif__source"&gt;</code>) of items with <code>data-water-notification</code>. Items live in the authored DOM until destroy.' },
    { term: 'Item attributes', html: '<code>data-water-id</code> (stable id, fallback <code>note-N</code>), <code>data-water-title</code> (fallback text content), <code>data-water-time</code>, <code>data-water-level</code> (<code>info</code>, <code>success</code>, <code>warning</code>, <code>error</code>) and the boolean <code>data-water-unread</code>. A row shows a dot, title, time · level meta, a <code>Mark read</code> / <code>Read</code> button and a <code>Dismiss</code> button.' },
    { term: 'Panel &amp; portal', html: 'The panel is created on first open as a fixed portal on <code>&lt;body&gt;</code> with <code>role="dialog"</code> and <code>aria-labelledby</code> pointing at its heading. Its width is <code>min(340px, max(220px, vw − 24px))</code>; it opens below the bell or flips above when there is more room, clamps inside 12 px viewport margins and caps its list with an internal scroll area. The heading, list, empty message and status region are library-owned (<code>data-water-ui</code>); list rows are rebuilt from the source items.' },
    { term: 'Events &amp; API', html: '<code>waterflow:state</code> fires with <code>state: \'open\' | \'closed\' | \'read\' | \'dismissed\'</code>, plus <code>open</code>, <code>unread</code>, <code>total</code> and <code>source</code>; mark-read and dismiss add <code>id</code>. <code>Waterflow.setState(host, true | false)</code> opens or closes; <code>getState</code> returns a boolean.' },
  ],

  code: [
    {
      label: 'Markup',
      code: `<div data-water="notifications" data-water-empty="You are all caught up.">
  <button type="button" class="wf-notif__bell" aria-label="Notifications">
    <svg viewBox="0 0 24 24" aria-hidden="true">…</svg>
  </button>
  <ul class="wf-notif__source">
    <li data-water-notification data-water-id="n1" data-water-title="Tide table refreshed"
        data-water-time="09:40" data-water-level="info" data-water-unread>
      Tide table refreshed
    </li>
    <li data-water-notification data-water-id="n2" data-water-title="Moon phase updated"
        data-water-time="Yesterday" data-water-level="info">
      Moon phase updated
    </li>
  </ul>
</div>`,
    },
    {
      label: 'Read, set &amp; listen',
      code: `const wf = Waterflow.init({ root: '#page' });
const inbox = document.querySelector('[data-water="notifications"]');

inbox.addEventListener('waterflow:state', (event) => {
  const { state, unread, total, id, source } = event.detail;
  console.log(state, unread, total, id, source);
});

wf.setState(inbox, true);  // open
wf.setState(inbox, false); // close
wf.getState(inbox);        // false`,
    },
  ],

  api: [
    ['<code>waterflow:state</code>', '<code>{ state: \'open\' | \'closed\' | \'read\' | \'dismissed\', open, unread, total, id?, source }</code> bubbles from the host. <code>source</code> is <code>trigger</code>, <code>api</code>, <code>escape</code>, <code>outside</code>, <code>resize</code> or <code>button</code>.'],
    ['<code>Waterflow.setState(host, boolean)</code>', '<code>true</code> or <code>\'open\'</code> opens the portal and focuses the first enabled action; <code>false</code> or <code>\'closed\'</code> closes and returns focus to the bell.'],
    ['<code>Waterflow.getState(host)</code>', 'Boolean open state.'],
    ['<code>debug()</code>', 'The control entry carries <code>kind: \'notifications\'</code>, <code>state</code>, <code>open</code>, <code>unread</code>, <code>total</code>, <code>percent</code> and <code>focus</code>.'],
    ['<code>Generated DOM</code>', 'The badge (<code>span.wf-notif__badge</code>) is appended to the bell; the portal panel, heading, list, empty message, status region and row buttons are library-owned (<code>data-water-ui</code>). Dismissing removes the item from the working copy; the authored source list stays untouched and is revealed again on destroy.'],
  ],

  a11y: [
    'The bell is a real <code>&lt;button&gt;</code> with <code>aria-haspopup="dialog"</code>, <code>aria-expanded</code>, <code>aria-controls</code> and an <code>aria-label</code> that includes the unread count; the badge itself is <code>aria-hidden</code> because the label already announces the count.',
    'The portal panel is <code>role="dialog"</code> with <code>aria-labelledby</code> pointing at its heading; every row action is a real button named with its notification title, and a read row\'s mark button is disabled.',
    'Focus moves to the first enabled row button on open, stays inside the panel by ordinary document order, closes on <kbd>Esc</kbd> and returns to the bell; an outside press or scroll closes without stealing focus.',
    'A visually hidden <code>role="status"</code> <code>aria-live="polite"</code> line announces the unread and total counts after each mark-read or dismiss; the empty state is real text when the list is empty.',
    'Focus rings use a 3 px <code>--wf-focus</code> outline with an ink halo. Destroy removes the badge and portal, restores the source list\'s hidden attribute and the bell\'s authored ARIA attributes exactly.',
  ],
};
