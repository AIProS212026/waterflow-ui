/**
 * Site manifest for the Waterflow UI documentation site.
 *
 * One source of truth for page order, slugs, numbers, titles, summaries and
 * the sidebar groups. The generator (scripts/build-docs.mjs) and the page
 * modules in docs/pages/ read from here.
 */

export const SITE = {
  name: 'Waterflow UI',
  url: 'https://waterflow-ui.pages.dev',
  version: '0.2.0',
  tagline: 'Water as interface material',
  credit: { label: 'LiquidGlass', href: 'https://liquidglass.onemorethink.dev/' },
  license: 'MIT',
};

/** The seventy-three controls, in documentation order (numbers 01–73). */
export const COMPONENTS = [
  {
    slug: 'button',
    num: '01',
    name: 'Button',
    summary: 'A real button that fills like a vessel and spills over its rim, bending the page behind it.',
  },
  {
    slug: 'slider',
    num: '02',
    name: 'Slider',
    summary: 'A native range input whose channel keeps a current, pushes a bow wave and leaves a wake.',
  },
  {
    slug: 'switch',
    num: '03',
    name: 'Switch',
    summary: 'A real checkbox dressed as a switch that opens a sluice across its pool and drains it again.',
  },
  {
    slug: 'tabs',
    num: '04',
    name: 'Tabs',
    summary: 'An ARIA tablist over a water pool where a bright lens slides under the selected tab.',
  },
  {
    slug: 'progress',
    num: '05',
    name: 'Progress',
    summary: 'A native progress vessel that fills left to right with a moving crest.',
  },
  {
    slug: 'toast',
    num: '06',
    name: 'Toast',
    summary: 'A polite live region where drops fall, run together and merge into one pool that opens into the message — drop count and speed configurable.',
  },
  {
    slug: 'field',
    num: '07',
    name: 'Field',
    summary: 'A real text field or textarea whose pool rises with its text while a lens tracks the caret.',
  },
  {
    slug: 'radios',
    num: '08',
    name: 'Radios',
    summary: 'Native radio inputs with a water lens under the selected label and a wake across the pool.',
  },
  {
    slug: 'disclosure',
    num: '09',
    name: 'Disclosure',
    summary: 'A real button with aria-expanded that pours water up the column and toggles its panel.',
  },
  {
    slug: 'meter',
    num: '10',
    name: 'Meter',
    summary: 'A native meter drawn as a water gauge whose fill and crest are tinted by zone.',
  },
  {
    slug: 'checkbox',
    num: '11',
    name: 'Checkbox',
    summary: 'A real checkbox in a square pool: shallow off, raised on, half-way mixed.',
  },
  {
    slug: 'select',
    num: '12',
    name: 'Select',
    summary: 'A native single select whose pool level follows the chosen option, with a water-styled option list.',
  },
  {
    slug: 'toggle-group',
    num: '13',
    name: 'Toggle group',
    summary: 'A group of aria-pressed buttons that each raise the pool a step when pressed.',
  },
  {
    slug: 'textarea',
    num: '14',
    name: 'Textarea',
    summary: 'A real textarea whose pool rises with its wrapped lines while a lens tracks the caret across lines and scrolling.',
  },
  {
    slug: 'menu',
    num: '15',
    name: 'Menu',
    summary: 'A real trigger button whose authored menu list opens in a portalled water menu with full keyboard support.',
  },
  {
    slug: 'dialog',
    num: '16',
    name: 'Dialog',
    summary: 'A trigger button that opens a native modal dialog as a themed CSS-water panel, with backdrop, Escape and close-button handling.',
  },
  {
    slug: 'tooltip',
    num: '17',
    name: 'Tooltip',
    summary: 'A focusable trigger whose short description appears in a portalled water bubble on hover, focus or tap.',
  },
  {
    slug: 'badge',
    num: '18',
    name: 'Badge',
    summary: 'A small level-settled label in a water pill — low, mid or high sets the pool between 32% and 84%.',
  },
  {
    slug: 'card',
    num: '19',
    name: 'Card',
    summary: 'A display-only rounded reading panel floating in a 44% pool, keeping real headings, paragraphs and links.',
  },
  {
    slug: 'table',
    num: '20',
    name: 'Table',
    summary: 'A real table in a focusable horizontal scroller whose header buttons sort rows stably with aria-sort and announcements.',
  },
  {
    slug: 'combobox',
    num: '21',
    name: 'Combobox',
    summary: 'A real text input backed by a datalist whose suggestions open in a filterable portalled water listbox, with free text allowed.',
  },
  {
    slug: 'number',
    num: '22',
    name: 'Number stepper',
    summary: 'A real number input flanked by water step buttons — hold to repeat, clamped to min/max/step, with a fill that tracks the value.',
  },
  {
    slug: 'one-time-code',
    num: '23',
    name: 'One-time code',
    summary: 'A row of single-character inputs in one segmented pool — auto-advance, backspace, paste-to-fill and a complete event.',
  },
  {
    slug: 'search',
    num: '24',
    name: 'Search',
    summary: 'A native search field with a water clear button, a live results count and an empty-state hint — Escape clears.',
  },
  {
    slug: 'date-picker',
    num: '25',
    name: 'Date picker',
    summary: 'A real date input enhanced with a portalled water calendar — month navigation, min/max bounds and full grid keyboard support.',
  },
  {
    slug: 'time-picker',
    num: '26',
    name: 'Time picker',
    summary: 'A real time input enhanced with portalled water hour, minute and optional second columns — 24-hour by default or an AM/PM period column with data-water-format="12h"; arrow keys adjust, Done commits.',
  },
  {
    slug: 'colour-picker',
    num: '27',
    name: 'Colour picker',
    summary: 'A native colour input beside a synchronised hex field, with a portalled grid of twelve water swatches.',
  },
  {
    slug: 'file-drop',
    num: '28',
    name: 'File drop',
    summary: 'A real file input inside a rippling drop zone — drag files in, see every name and size, remove any file individually, and flag over-limit drops.',
  },
  {
    slug: 'dual-range',
    num: '29',
    name: 'Dual-thumb range',
    summary: 'Two native range inputs stacked in one channel — a water band between the thumbs, an active-handle lens and a minimum gap.',
  },
  {
    slug: 'rating',
    num: '30',
    name: 'Rating',
    summary: 'A radiogroup of native radios drawn as water drops — picking a drop fills the ones up to it, with hover preview and keyboard arrows.',
  },
  {
    slug: 'tag-input',
    num: '31',
    name: 'Tag input',
    summary: 'Chips rebuilt from a real text input — Enter, comma or semicolon adds a tag, backspace or the chip button removes one, with a max and a polite count.',
  },
  {
    slug: 'password-field',
    num: '32',
    name: 'Password field',
    summary: 'A real password input whose characters are masked as water drops — never dots — with a word-based strength meter and no value ever written to the page.',
  },
  {
    slug: 'calendar',
    num: '33',
    name: 'Calendar',
    summary: 'A month grid of real buttons built over a static fallback — full arrow-key grid navigation, min/max bounds and an ISO value.',
  },
  {
    slug: 'breadcrumb',
    num: '34',
    name: 'Breadcrumb',
    summary: 'A real nav and ordered list trail where a water lens tracks the current page item.',
  },
  {
    slug: 'pagination',
    num: '35',
    name: 'Pagination',
    summary: 'A real nav of page links with a sliding water lens — ellipsis gaps, prev/next arrows and roving focus.',
  },
  {
    slug: 'stepper',
    num: '36',
    name: 'Stepper',
    summary: 'A wizard step trail of buttons over laid-out panels — completed, current and upcoming states with back-only navigation.',
  },
  {
    slug: 'tree-view',
    num: '37',
    name: 'Tree view',
    summary: 'A real ARIA tree with generated toggles, roving tabindex and a water lens on the selected row.',
  },
  {
    slug: 'bottom-tab-bar',
    num: '38',
    name: 'Bottom tab bar',
    summary: 'A fixed thumb-reach tab bar with a sliding water lens and an active indicator under the selected destination.',
  },
  {
    slug: 'command-palette',
    num: '39',
    name: 'Command palette',
    summary: 'A modal command palette on a native dialog: a real search field filters real links, arrows move the active row and Enter follows it.',
  },
  {
    slug: 'table-of-contents',
    num: '40',
    name: 'Table of contents',
    summary: 'An in-page nav of real anchors over one water pool, with a sliding lens and scroll-tracked active section.',
  },
  {
    slug: 'notification-centre',
    num: '41',
    name: 'Notification centre',
    summary: 'A bell button with an unread badge and a portalled inbox of notifications that can be marked read or dismissed.',
  },
  {
    slug: 'drawer',
    num: '42',
    name: 'Drawer',
    summary: 'An edge sheet on a native modal dialog with a themed scrim, focus trap, Escape close and return focus.',
  },
  {
    slug: 'popover',
    num: '43',
    name: 'Popover',
    summary: 'A trigger button paired with an authored panel that opens in a fixed water portal and returns to its original place on close.',
  },
  {
    slug: 'alert-banner',
    num: '44',
    name: 'Alert banner',
    summary: 'A live-region banner over a level-tinted pool with a real dismiss button and four fill levels.',
  },
  {
    slug: 'skeleton',
    num: '45',
    name: 'Skeleton loader',
    summary: 'A 40% pool carrying shimmering placeholder bars while content loads, with aria-busy and reduced-motion support.',
  },
  {
    slug: 'spinner',
    num: '46',
    name: 'Spinner',
    summary: 'An always-turning circular water pool with a rotating accent arc and a labelled progressbar host.',
  },
  {
    slug: 'empty-state',
    num: '47',
    name: 'Empty state',
    summary: 'An illustration-free water basin with a headline, one line of copy and a real action link or button at 24% fill.',
  },
  {
    slug: 'avatar',
    num: '48',
    name: 'Avatar',
    summary: 'Initials or an image inside a circular pool with a presence dot at online, away or offline water level.',
  },
  {
    slug: 'progress-ring',
    num: '49',
    name: 'Progress ring',
    summary: 'A native progress or progressbar drawn as a circular pool — CSS conic ring or WebGL arc — with an indeterminate spin.',
  },
  {
    slug: 'data-grid',
    num: '50',
    name: 'Data grid',
    summary: 'An editable, selectable grid over the Table sort engine with row checkboxes, a sticky header and roving cell focus.',
  },
  {
    slug: 'accordion',
    num: '51',
    name: 'Accordion',
    summary: 'A multi-open disclosure group where each header is its own pool, filling to 96% when open and draining to 30% when closed.',
  },
  {
    slug: 'list',
    num: '52',
    name: 'List',
    summary: 'Interactive rows inside one pool — a water lens tracks hover and focus, trailing meta stays put, and selection is marked.',
  },
  {
    slug: 'timeline',
    num: '53',
    name: 'Timeline',
    summary: 'Ordered events along a vertical water channel with date markers and per-event fill revealed as they scroll into view.',
  },
  {
    slug: 'stat-tile',
    num: '54',
    name: 'Stat tile',
    summary: 'A KPI pool with a big value, a delta and a sparkline, tinted positive, negative or neutral.',
  },
  {
    slug: 'sparkline',
    num: '55',
    name: 'Sparkline',
    summary: 'An accessible SVG line chart inside a water card — a polyline draws once, stays still under reduced motion and carries a text summary for screen readers.',
  },
  {
    slug: 'code-block',
    num: '56',
    name: 'Code block',
    summary: 'A real pre/code sample in a water card with a generated Copy button, optional line numbers and a focusable horizontal scroller on phones.',
  },
  {
    slug: 'carousel',
    num: '57',
    name: 'Carousel',
    summary: 'A scroll-snap track of real slides with prev/next buttons, dots and keyboard arrows — swipe with touch, jump instantly under reduced motion.',
  },
  {
    slug: 'image-zoom',
    num: '58',
    name: 'Image with zoom',
    summary: 'A real image trigger that opens a native modal viewer — zoom in and out, reset, double-click, wheel and Escape with focus returned.',
  },
  {
    slug: 'divider',
    num: '59',
    name: 'Divider',
    summary: 'A labelled separator in a shallow water pill — the pool itself is the rule, carrying role=separator and a readable label.',
  },
  {
    slug: 'scroll-area',
    num: '60',
    name: 'Scroll area',
    summary: 'A focusable native scroller with a styled scrollbar and water sheen at its top and bottom edges — no scroll hijack.',
  },
  {
    slug: 'split-panels',
    num: '61',
    name: 'Resizable split panels',
    summary: 'Two panels divided by a draggable separator handle — pointer drag, arrow keys, Home/End, double-click reset and live aria-valuenow.',
  },
  {
    slug: 'back-to-top',
    num: '62',
    name: 'Back to top',
    summary: 'A fixed circular water button that appears after a scroll threshold, fills with scroll progress and glides back to the top.',
  },
  {
    slug: 'sticky-header',
    num: '63',
    name: 'Sticky header',
    summary: 'A real header that clings to the top of the viewport and condenses past a threshold — the pool deepens from 22% to 86% as it tightens.',
  },
  {
    slug: 'wave-divider',
    num: '64',
    name: 'Wave divider',
    summary: 'A display-only band of three layered CSS water waves with staggered drift and a readable caption over a 52% pool.',
  },
  {
    slug: 'water-level-gauge',
    num: '65',
    name: 'Water-level gauge',
    summary: 'A live readout of a level between min and max — low, normal or high zone sets the state, the tint and the meter’s aria-valuetext.',
  },
  {
    slug: 'bubble-loader',
    num: '66',
    name: 'Bubble loader',
    summary: 'A display-only loading pool where generative bubbles rise at staggered speeds and sizes, with role=status and reduced-motion support.',
  },
  {
    slug: 'drip-tooltip',
    num: '67',
    name: 'Drip tooltip',
    summary: 'A tooltip trigger whose portalled water bubble grows a droplet as it opens — a wetter bubble than the plain tooltip, with the same focus and Escape handling.',
  },
  {
    slug: 'fountain-menu',
    num: '68',
    name: 'Fountain menu',
    summary: 'A menu trigger whose portalled water panel opens with three fountain jets at its rim — the same keyboard menu engine in fountain dress.',
  },
  {
    slug: 'stream-list',
    num: '69',
    name: 'Stream list',
    summary: 'An interactive list over one pool with a flowing ribbon along its edge — the same roving rows, selection and trailing meta as the plain list.',
  },
  {
    slug: 'puddle-dialog',
    num: '70',
    name: 'Puddle dialog',
    summary: 'A modal dialog trigger whose themed panel opens over a spreading puddle backdrop, with Escape, focus trap and return focus.',
  },
  {
    slug: 'frozen-state',
    num: '71',
    name: 'Frozen (disabled) state',
    summary: 'A button locked in an ice pool at 18% fill — input is stopped in the capture phase, aria-disabled is set, and thawing restores it to a live 62% button.',
  },
  {
    slug: 'rain-layer',
    num: '72',
    name: 'Rain layer',
    summary: 'A display-only decorative rain sheet of falling drops over a 50% pool that falls only while on screen and can be paused for reduced motion.',
  },
  {
    slug: 'tide-chart',
    num: '73',
    name: 'Tide chart',
    summary: 'An accessible SVG tide curve inside a water figure — the peak and trough count comes from the polyline itself, with a readable high/low caption.',
  },
];

/** The launch screen — page 74, documented beside the components. */
export const LAUNCH = {
  slug: 'launch',
  num: '74',
  name: 'Launch',
  summary: 'A full-viewport water launch screen — the Button spills for 500 ms before melting — that drains in uneven fingers to reveal the page.',
};

/** Components 01–74 in pager order. */
export const COMPONENT_PAGES = [...COMPONENTS, LAUNCH];

/** The four guide pages (the Introduction is /docs/). */
export const GUIDES = [
  {
    slug: 'getting-started',
    url: '/docs/',
    name: 'Introduction',
    nav: 'Introduction',
    summary: 'What Waterflow UI is, how to add it to a page and how these docs are organised.',
  },
  {
    slug: 'themes',
    url: '/docs/themes/',
    name: 'Themes',
    nav: 'Themes',
    summary: 'Eight water presets, custom colours and the CSS variables every pool reads.',
  },
  {
    slug: 'api',
    url: '/docs/api/',
    name: 'API reference',
    nav: 'API',
    summary: 'Waterflow.init, launch, the instance members, state helpers, events and styling hooks.',
  },
  {
    slug: 'browser-support',
    url: '/docs/browser-support/',
    name: 'Browser support',
    nav: 'Browser support',
    summary: 'Engines, WebGL2 with the CSS still-water fallback, reduced motion and snapshot limits.',
  },
];

const KIND_SLUGS = {
  toggle: 'toggle-group',
  code: 'one-time-code',
  date: 'date-picker',
  time: 'time-picker',
  color: 'colour-picker',
  filedrop: 'file-drop',
  range: 'dual-range',
  tag: 'tag-input',
  password: 'password-field',
  tree: 'tree-view',
  bottomtabs: 'bottom-tab-bar',
  commandpalette: 'command-palette',
  toc: 'table-of-contents',
  notifications: 'notification-centre',
  alert: 'alert-banner',
  empty: 'empty-state',
  progressring: 'progress-ring',
  datagrid: 'data-grid',
  stat: 'stat-tile',
  codeblock: 'code-block',
  imagezoom: 'image-zoom',
  scrollarea: 'scroll-area',
  split: 'split-panels',
  backtotop: 'back-to-top',
  sticky: 'sticky-header',
  wave: 'wave-divider',
  gauge: 'water-level-gauge',
  bubbles: 'bubble-loader',
  driptooltip: 'drip-tooltip',
  fountainmenu: 'fountain-menu',
  streamlist: 'stream-list',
  puddledialog: 'puddle-dialog',
  frozen: 'frozen-state',
  rain: 'rain-layer',
  tidechart: 'tide-chart',
};
export const slugOfKind = (kind) => KIND_SLUGS[kind] || kind;
export const componentHref = (slug) => `/docs/${slug}/`;
export const pageUrl = (slug) => (slug === 'getting-started' ? '/docs/' : `/docs/${slug}/`);

/** Resources group: the plain example plus the project's external links. */
export const RESOURCES = [
  { label: 'Plain example', href: '/examples/plain.html' },
  { label: 'GitHub repository', href: 'https://github.com/AIProS212026/waterflow-ui', external: true },
  { label: 'Author', href: 'https://github.com/AIProS212026', external: true },
];

/**
 * The five component groups used by the docs sidebar and the landing index.
 * Every one of the 73 controls and the launch screen (page 74) belongs to
 * exactly one group; the previous/next pager still follows COMPONENT_PAGES
 * order (01–74).
 */
export const COMPONENT_GROUPS = [
  {
    title: 'Forms',
    slugs: [
      'button', 'slider', 'switch', 'field', 'radios', 'checkbox', 'select', 'toggle-group',
      'textarea', 'combobox', 'number', 'one-time-code', 'search', 'date-picker', 'time-picker',
      'colour-picker', 'file-drop', 'dual-range', 'rating', 'tag-input', 'password-field',
      'calendar', 'frozen-state',
    ],
  },
  {
    title: 'Overlays',
    slugs: [
      'menu', 'dialog', 'tooltip', 'command-palette', 'drawer', 'popover', 'image-zoom',
      'drip-tooltip', 'fountain-menu', 'puddle-dialog', 'launch',
    ],
  },
  {
    title: 'Navigation',
    slugs: [
      'tabs', 'disclosure', 'breadcrumb', 'pagination', 'stepper', 'tree-view', 'bottom-tab-bar',
      'table-of-contents', 'scroll-area', 'back-to-top', 'sticky-header',
    ],
  },
  {
    title: 'Feedback',
    slugs: [
      'progress', 'toast', 'meter', 'notification-centre', 'alert-banner', 'skeleton', 'spinner',
      'empty-state', 'progress-ring', 'water-level-gauge', 'bubble-loader',
    ],
  },
  {
    title: 'Display',
    slugs: [
      'badge', 'card', 'table', 'avatar', 'data-grid', 'accordion', 'list', 'timeline', 'stat-tile',
      'sparkline', 'code-block', 'carousel', 'divider', 'split-panels', 'wave-divider', 'stream-list',
      'rain-layer', 'tide-chart',
    ],
  },
];

/** Sidebar: Get started, the five component groups (74 pages), Resources. */
export const SIDEBAR = [
  {
    title: 'Get started',
    items: GUIDES.map((g) => ({ label: g.nav, href: g.url })),
  },
  ...COMPONENT_GROUPS.map((group) => ({
    title: group.title,
    items: COMPONENT_PAGES.filter((c) => group.slugs.includes(c.slug)).map((c) => ({ label: c.name, num: c.num, href: componentHref(c.slug) })),
  })),
  {
    title: 'Resources',
    items: RESOURCES,
  },
];

/** Every docs destination (guides + the 74 component pages), in pager order. */
export const DOC_PAGES = [
  ...GUIDES.map((g) => ({ label: g.nav, href: g.url, name: g.name, summary: g.summary })),
  ...COMPONENT_PAGES.map((c) => ({ label: c.name, href: componentHref(c.slug), num: c.num, summary: c.summary })),
];

/**
 * Every generated HTML page. `/` is the library-first landing page: the
 * launch screen drains into the five-pool gallery (button, slider, switch,
 * field, date picker), with Documentation (/docs/) as the primary next step.
 */
export const ALL_PAGES = [
  { kind: 'launch', slug: 'home', url: '/', out: 'index.html', title: 'Waterflow UI — water as interface material', nav: '/' },
  ...COMPONENT_PAGES.map((c) => ({ kind: 'component', ...c, url: componentHref(c.slug), out: `docs/${c.slug}/index.html`, nav: componentHref(c.slug) })),
  ...GUIDES.map((g) => ({ kind: 'guide', ...g, out: g.slug === 'getting-started' ? 'docs/index.html' : `docs/${g.slug}/index.html` })),
];
