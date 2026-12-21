/**
 * The generated live-demo page (/): the showroom.
 *
 * Single vertical column, one full-width band per idea. Each band opens with
 * its heading and a short introduction, then stacks the real control (and its
 * readout and hint) underneath. Navigation is the shared component-built site
 * index (Waterflow Tabs + Select, real links inside the panels) as a full
 * band after the hero — never a side rail. No code blocks, no card grid.
 *
 * Every component band is lazy: the authored controls stay plain real HTML in
 * the document (so they are visible and usable without JavaScript), while
 * demo.js excludes them from the first Waterflow mount until the band scrolls
 * into view, then refreshes the same instance. The site index and toast dock
 * stay eager so the single instance always has something to boot with.
 */

import { siteIndex, themeDock } from './shell.mjs';
import { HERO_FRAME_INNER, CURRENT_FRAME_INNER } from './demo-parts.mjs';
import { anchorHandle } from './anchor.mjs';

import buttonMod from '../pages/button.mjs';
import sliderMod from '../pages/slider.mjs';
import switchMod from '../pages/switch.mjs';
import tabsMod from '../pages/tabs.mjs';
import progressMod from '../pages/progress.mjs';
import toastMod from '../pages/toast.mjs';
import fieldMod from '../pages/field.mjs';
import radiosMod from '../pages/radios.mjs';
import disclosureMod from '../pages/disclosure.mjs';
import meterMod from '../pages/meter.mjs';
import checkboxMod from '../pages/checkbox.mjs';
import selectMod from '../pages/select.mjs';
import toggleGroupMod from '../pages/toggle-group.mjs';
import textareaMod from '../pages/textarea.mjs';
import menuMod from '../pages/menu.mjs';
import dialogMod from '../pages/dialog.mjs';
import tooltipMod from '../pages/tooltip.mjs';
import badgeMod from '../pages/badge.mjs';
import cardMod from '../pages/card.mjs';
import tableMod from '../pages/table.mjs';
import comboboxMod from '../pages/combobox.mjs';
import numberMod from '../pages/number.mjs';
import oneTimeCodeMod from '../pages/one-time-code.mjs';
import searchMod from '../pages/search.mjs';
import datePickerMod from '../pages/date-picker.mjs';
import timePickerMod from '../pages/time-picker.mjs';
import colourPickerMod from '../pages/colour-picker.mjs';
import fileDropMod from '../pages/file-drop.mjs';
import dualRangeMod from '../pages/dual-range.mjs';
import ratingMod from '../pages/rating.mjs';
import tagInputMod from '../pages/tag-input.mjs';
import passwordFieldMod from '../pages/password-field.mjs';
import calendarMod from '../pages/calendar.mjs';
import breadcrumbMod from '../pages/breadcrumb.mjs';
import paginationMod from '../pages/pagination.mjs';
import stepperMod from '../pages/stepper.mjs';
import treeViewMod from '../pages/tree-view.mjs';
import bottomTabBarMod from '../pages/bottom-tab-bar.mjs';
import commandPaletteMod from '../pages/command-palette.mjs';
import tableOfContentsMod from '../pages/table-of-contents.mjs';
import notificationCentreMod from '../pages/notification-centre.mjs';
import drawerMod from '../pages/drawer.mjs';
import popoverMod from '../pages/popover.mjs';
import alertBannerMod from '../pages/alert-banner.mjs';
import skeletonMod from '../pages/skeleton.mjs';
import spinnerMod from '../pages/spinner.mjs';
import emptyStateMod from '../pages/empty-state.mjs';
import avatarMod from '../pages/avatar.mjs';
import progressRingMod from '../pages/progress-ring.mjs';
import dataGridMod from '../pages/data-grid.mjs';
import accordionMod from '../pages/accordion.mjs';
import listMod from '../pages/list.mjs';
import timelineMod from '../pages/timeline.mjs';
import statTileMod from '../pages/stat-tile.mjs';
import sparklineMod from '../pages/sparkline.mjs';
import codeBlockMod from '../pages/code-block.mjs';
import carouselMod from '../pages/carousel.mjs';
import imageZoomMod from '../pages/image-zoom.mjs';
import dividerMod from '../pages/divider.mjs';
import scrollAreaMod from '../pages/scroll-area.mjs';
import splitPanelsMod from '../pages/split-panels.mjs';
import backToTopMod from '../pages/back-to-top.mjs';
import stickyHeaderMod from '../pages/sticky-header.mjs';
import waveDividerMod from '../pages/wave-divider.mjs';
import waterLevelGaugeMod from '../pages/water-level-gauge.mjs';
import bubbleLoaderMod from '../pages/bubble-loader.mjs';
import dripTooltipMod from '../pages/drip-tooltip.mjs';
import fountainMenuMod from '../pages/fountain-menu.mjs';
import streamListMod from '../pages/stream-list.mjs';
import puddleDialogMod from '../pages/puddle-dialog.mjs';
import frozenStateMod from '../pages/frozen-state.mjs';
import rainLayerMod from '../pages/rain-layer.mjs';
import tideChartMod from '../pages/tide-chart.mjs';

const MODULES = {
  button: buttonMod,
  slider: sliderMod,
  switch: switchMod,
  tabs: tabsMod,
  progress: progressMod,
  toast: toastMod,
  field: fieldMod,
  radios: radiosMod,
  disclosure: disclosureMod,
  meter: meterMod,
  checkbox: checkboxMod,
  select: selectMod,
  'toggle-group': toggleGroupMod,
  textarea: textareaMod,
  menu: menuMod,
  dialog: dialogMod,
  tooltip: tooltipMod,
  badge: badgeMod,
  card: cardMod,
  table: tableMod,
  combobox: comboboxMod,
  number: numberMod,
  'one-time-code': oneTimeCodeMod,
  search: searchMod,
  'date-picker': datePickerMod,
  'time-picker': timePickerMod,
  'colour-picker': colourPickerMod,
  'file-drop': fileDropMod,
  'dual-range': dualRangeMod,
  rating: ratingMod,
  'tag-input': tagInputMod,
  'password-field': passwordFieldMod,
  calendar: calendarMod,
  breadcrumb: breadcrumbMod,
  pagination: paginationMod,
  stepper: stepperMod,
  'tree-view': treeViewMod,
  'bottom-tab-bar': bottomTabBarMod,
  'command-palette': commandPaletteMod,
  'table-of-contents': tableOfContentsMod,
  'notification-centre': notificationCentreMod,
  drawer: drawerMod,
  popover: popoverMod,
  'alert-banner': alertBannerMod,
  skeleton: skeletonMod,
  spinner: spinnerMod,
  'empty-state': emptyStateMod,
  avatar: avatarMod,
  'progress-ring': progressRingMod,
  'data-grid': dataGridMod,
  accordion: accordionMod,
  list: listMod,
  timeline: timelineMod,
  'stat-tile': statTileMod,
  sparkline: sparklineMod,
  'code-block': codeBlockMod,
  carousel: carouselMod,
  'image-zoom': imageZoomMod,
  divider: dividerMod,
  'scroll-area': scrollAreaMod,
  'split-panels': splitPanelsMod,
  'back-to-top': backToTopMod,
  'sticky-header': stickyHeaderMod,
  'wave-divider': waveDividerMod,
  'water-level-gauge': waterLevelGaugeMod,
  'bubble-loader': bubbleLoaderMod,
  'drip-tooltip': dripTooltipMod,
  'fountain-menu': fountainMenuMod,
  'stream-list': streamListMod,
  'puddle-dialog': puddleDialogMod,
  'frozen-state': frozenStateMod,
  'rain-layer': rainLayerMod,
  'tide-chart': tideChartMod,
};

const CSS_KINDS = {
  'toggle-group': 'toggle',
  'one-time-code': 'code',
  'date-picker': 'date',
  'time-picker': 'time',
  'colour-picker': 'color',
  'file-drop': 'filedrop',
  'dual-range': 'range',
  'tag-input': 'tag',
  'password-field': 'password',
  'tree-view': 'tree',
  'bottom-tab-bar': 'bottomtabs',
  'command-palette': 'commandpalette',
  'table-of-contents': 'toc',
  'notification-centre': 'notifications',
  'alert-banner': 'alert',
  'empty-state': 'empty',
  'progress-ring': 'progressring',
  'data-grid': 'datagrid',
  'stat-tile': 'stat',
  'code-block': 'codeblock',
  'image-zoom': 'imagezoom',
  'scroll-area': 'scrollarea',
  'split-panels': 'split',
  'back-to-top': 'backtotop',
  'sticky-header': 'sticky',
  'wave-divider': 'wave',
  'water-level-gauge': 'gauge',
  'bubble-loader': 'bubbles',
  'drip-tooltip': 'driptooltip',
  'fountain-menu': 'fountainmenu',
  'stream-list': 'streamlist',
  'puddle-dialog': 'puddledialog',
  'frozen-state': 'frozen',
  'rain-layer': 'rain',
  'tide-chart': 'tidechart',
};
const cssKind = (slug) => CSS_KINDS[slug] || slug;

/** One short plain-text introduction per component band (stacked under the title). */
const INTROS = {
  switch:
    'A real checkbox, role-switched into a pill. Turn Night tide on to open the channel; turn it off and the water drains back out.',
  tabs:
    'An ARIA tablist over its own pool. The lens slides under the selected tab, the water follows it, and the matching panel opens below.',
  progress:
    'A native progress element drawn as a vessel. Pour +25% and the water climbs from left to right beneath a moving crest.',
  toast:
    'A polite live region that settles at the bottom edge of the screen. Drop a message and separate drops fall from the top (five by default; count and speed are configurable), run together into one pool, and the pool opens into the text.',
  field:
    'A real text input. Type and the pool rises with the length of the text while a lens of light tracks the caret.',
  radios:
    'Native radios in a group. The water lens sits under the chosen anchorage, and a wake follows the arrow keys.',
  disclosure:
    'A button with aria-expanded and aria-controls. Opening it pours water up the column and reveals the forecast panel.',
  meter:
    'A native meter turned into a gauge. The fill, the threshold tint and the zone word all follow the real value.',
  checkbox:
    'A real checkbox beside a square pool. Off sits shallow, checked raises the water, and mixed holds it halfway.',
  select:
    'A native single-select. The pool level follows the chosen depth band, with a ripple across the water when the choice changes — and its options open in a water listbox below the trigger.',
  'toggle-group':
    'Pressed-state buttons in a group. Any number can be on, and each press raises the pool a step and settles a lens under the button.',
  textarea:
    'A real textarea that counts its wrapped lines. Type a paragraph, press Enter or let it soft-wrap — the pool rises toward the visible rows while the caret lens follows every line.',
  menu:
    'A real trigger button and a real role="menu" list. Open it to pour the water menu below the trigger; arrows, type-ahead and Escape drive real menuitem rows.',
  dialog:
    'A trigger that opens a native modal dialog as a themed water panel. The trigger pool fills while the top-layer dialog holds the page inert.',
  tooltip:
    'A focusable trigger with a short description. Hover, focus or tap to raise the water bubble; Escape, blur or scroll lets it settle away.',
  badge:
    'A level-settled label in a small water pill. Cycle the level through low, mid and high and watch the water find its mark.',
  card:
    'A display-only reading panel floating in a 44% pool. Headings, paragraphs and a link keep their real semantics.',
  table:
    'A real table in a focusable scroller. Press a header button to sort the rows ascending or descending — aria-sort, the arrow glyph and the readout follow.',
  combobox:
    'A text input backed by a datalist. Type to filter the water listbox, arrow through options, Enter to commit — or leave your own free text in the field.',
  number:
    'A real number input between two water step buttons. Tap to step, hold to repeat, type freely — the pool rises with the value and both buttons disable at the bounds.',
  'one-time-code':
    'Six real single-character inputs in one segmented channel. Type to advance, Backspace to step back, paste a full code and watch the cells fill.',
  search:
    'A search input that filters a real list as you type. The water pill carries a clear button and a live result count; Escape clears the query.',
  'date-picker':
    'A real date input with a portalled water calendar. Open the grid, move by day or month, and Enter commits the highlighted day to the native value.',
  'time-picker':
    'A real time input with portalled water columns. Arrow keys adjust hours and minutes, Left/Right switches column, Enter or Done commits.',
  'colour-picker':
    'A native colour swatch, a hex field that applies live and a portalled grid of twelve water swatches. Arrows move across the grid, Enter picks.',
  'file-drop':
    'A file input slid under a water pool. Drag files over it to ripple and release, or tap to browse — the list, meta and level follow the count and size.',
  'dual-range':
    'Two real range inputs in one channel. Drag either lens-shaped handle, or Tab to a thumb and use the arrow keys — the water fills the span between them.',
  rating:
    'Native radios drawn as five water drops. Pick a drop to fill the ones up to it, hover to preview, or click the same drop again to clear.',
  'tag-input':
    'A real text entry that mints removable chips. Type and press Enter or comma to add, Backspace in an empty field to remove the last one — capped at six.',
  'password-field':
    'A real password input that masks each character with a water drop — never dots — and reports strength in words. The value never leaves the input. This sample starts empty, so type into it to see the drops and the meter fill.',
  calendar:
    'A month grid of real buttons built over a static fallback. Arrows move by day, Page Up and Page Down change month, Enter selects — bounded to the low-water window.',
  breadcrumb:
    'A real nav and list with a water lens behind the current page. The trail wraps on narrow screens and its links navigate normally.',
  pagination:
    'A real nav of page links with ellipsis gaps and a sliding lens. Arrows walk the visible pages, Enter follows the link.',
  stepper:
    'A wizard trail over three panels. Completed and current steps stay reachable, upcoming steps stay locked, and the lens slides to the current step.',
  'tree-view':
    'An ARIA tree of reef habitats. Arrows move between visible rows, Left and Right collapse or expand, Enter selects — the lens sits behind the selected row.',
  'bottom-tab-bar':
    'A bottom tab bar fixed in the thumb zone. Arrow keys cycle the destinations, Enter follows the link, and the lens slides under the active tab.',
  'command-palette':
    'A native modal command palette. Press Ctrl or Cmd + K, type to filter real links, move with the arrow keys and press Enter to follow the active option.',
  'table-of-contents':
    'An in-page table of contents over one water pool. Click a link or scroll the sample sections and the lens follows the active anchor.',
  'notification-centre':
    'A bell button with an unread badge and a portalled inbox. Open it to mark alerts read or dismiss them; the source list stays authored in the page.',
  drawer:
    'An edge sheet on a native modal dialog. Open the field notes, then close with Escape, the backdrop or the close button — focus returns to the trigger.',
  popover:
    'A trigger button with an authored panel. Opening moves the panel into a fixed water portal and flips it above the trigger when space is tight.',
  'alert-banner':
    'A live-region advisory over a level-tinted pool. Dismiss it to hide the banner; setState brings it back at any of four levels.',
  skeleton:
    'A 40% pool carrying four shimmering placeholder bars while the list loads. Ready clears the bars and aria-busy; reduced motion keeps them still.',
  spinner:
    'A 56 px circular pool that keeps turning. WebGL draws the arc, CSS fallback rotates the ring, and reduced motion holds it still.',
  'empty-state':
    'A low 24% basin with a headline, one line of copy and a real action link. No illustration — the water is the picture, and hover water rides the basin.',
  avatar:
    'Initials or a photo in a 56 px circular pool. Presence sets the level — 70% online, 48% away, 28% offline — and tints the dot.',
  'progress-ring':
    'A native progress drawn as a 112 px ring. CSS fills a conic gradient, WebGL draws the arc; a ring with no value spins until reduced motion stops it.',
  'data-grid':
    'A real table promoted to an editable grid. Tick rows, sort by a header button, move with the arrow keys, press Space to select and edit a cell in place.',
  accordion:
    'Three headers, each its own pool. Any number can be open at once: open fills to 96%, closed drains to 30%, and the arrow keys walk the headers.',
  list:
    'A semantic list of real links and buttons in one pool. A lens tracks the hovered row, arrows move focus and selecting a row marks it.',
  timeline:
    'Ordered events along a vertical channel. Each event fills as it scrolls into view and the pool climbs with the revealed count — 26% to 88%.',
  'stat-tile':
    'A KPI pool with a big value, a delta and a sparkline. Positive, negative or neutral tints the delta, the line and the fill.',
  sparkline:
    'An SVG line chart inside a water card. The line draws itself once — and under reduced motion it is already drawn — while the note repeats every reading as text.',
  'code-block':
    'A real code sample in a water card. The generated Copy button copies the exact lines, flips to "Copied" for a moment and numbers every line when asked.',
  carousel:
    'A scroll-snap track of real slides. Prev, Next, the dots, the arrow keys and a touch swipe all move the same water; the pool climbs from 26% to 88%.',
  'image-zoom':
    'A real image in a water frame. Open the native modal viewer to zoom from 100% to 300% with the buttons, double-click or the wheel — Escape returns focus.',
  divider:
    'A shallow water pill that acts as a labelled separator. The label reads on a dark tint between two fading highlight lines, and the pool stays still.',
  'scroll-area':
    'A focusable native scroller capped at 230 px. The scrollbar is water-styled, edge sheens mark the top and bottom, and nothing hijacks your wheel or swipe.',
  'split-panels':
    'Two panels and a draggable water seam. Drag it, or focus the separator and use the arrow keys — 2% a step, Shift 10%, Home and End, double-click resets.',
  'back-to-top':
    'A fixed circular button that fades in past the threshold and fills with scroll progress from 12% to 100% — click it to glide back to the top.',
  'sticky-header':
    'A real header that clings to the top of its container. Scroll past the threshold and the pool deepens from an expanded 22% to a condensed 86%.',
  'wave-divider':
    'Three layered CSS waves over a 52% pool. The layers sway out of phase, hold still under reduced motion, and stay purely decorative.',
  'water-level-gauge':
    'A live level between min and max. The zone — low, normal or high — sets the tint, the state and the spoken aria-valuetext; script sets the value.',
  'bubble-loader':
    'A display-only loading pool with generative bubbles rising at staggered sizes and speeds. Reduced motion stops the rise; role=status carries the message.',
  'drip-tooltip':
    'A tooltip trigger with a droplet perched on the bubble. Hover, focus or tap to raise it; the bubble grows from 44% to 66% as it opens.',
  'fountain-menu':
    'A menu trigger whose portalled water panel opens with three fountain jets on its rim — the same keyboard menu engine in fountain dress.',
  'stream-list':
    'An interactive list with a flowing ribbon along its pool edge. A lens tracks the hovered row, arrows move focus and selecting a row marks it.',
  'puddle-dialog':
    'A trigger that opens a native modal dialog as a lobed water panel over a spreading puddle backdrop — Escape, backdrop and close button all dismiss it.',
  'frozen-state':
    'A button locked in an ice pool at 18% fill. Clicks and keys are stopped in the capture phase and aria-disabled is set — thaw it to a live 62% button.',
  'rain-layer':
    'A decorative sheet of rain falling over a 50% pool. The drops pause when the pool scrolls out of view and stop entirely under reduced motion.',
  'tide-chart':
    'An SVG tide curve inside a water figure. The library counts crests and troughs from the polyline itself and the caption repeats the readings.',
};

/** Full-width bands 03–38, in document order (one control each). */
const POOLS = [
  { slug: 'switch', kind: 'switch', num: '03', label: 'SWITCH', labelledby: 'switch-label', titleId: 'kit-switch-title', ink: false },
  { slug: 'tabs', kind: 'tabs', num: '04', label: 'TABS', labelledby: 'kit-tabs-title', titleId: 'kit-tabs-title', ink: true },
  { slug: 'progress', kind: 'progress', num: '05', label: 'PROGRESS', labelledby: 'kit-progress-title', titleId: 'kit-progress-title', ink: false },
  { slug: 'toast', kind: 'toast', num: '06', label: 'TOAST', labelledby: 'kit-toast-title', titleId: 'kit-toast-title', ink: true },
  { slug: 'field', kind: 'field', num: '07', label: 'FIELD', labelledby: 'field-label', titleId: 'field-card-title', ink: false },
  { slug: 'radios', kind: 'radios', num: '08', label: 'RADIOS', labelledby: 'radio-card-title', titleId: 'radio-card-title', ink: true },
  { slug: 'disclosure', kind: 'disclosure', num: '09', label: 'DISCLOSURE', labelledby: 'disclosure-card-title', titleId: 'disclosure-card-title', ink: false },
  { slug: 'meter', kind: 'meter', num: '10', label: 'METER', labelledby: 'meter-card-title', titleId: 'meter-card-title', ink: true },
  { slug: 'checkbox', kind: 'checkbox', num: '11', label: 'CHECKBOX', labelledby: 'checkbox-card-title', titleId: 'checkbox-card-title', ink: false },
  { slug: 'select', kind: 'select', num: '12', label: 'SELECT', labelledby: 'select-card-title', titleId: 'select-card-title', ink: true },
  { slug: 'toggle-group', kind: 'toggle', num: '13', label: 'TOGGLE GROUP', labelledby: 'toggle-card-title', titleId: 'toggle-card-title', ink: false },
  { slug: 'textarea', kind: 'textarea', num: '14', label: 'TEXTAREA', labelledby: 'textarea-label', titleId: 'textarea-card-title', ink: true },
  { slug: 'menu', kind: 'menu', num: '15', label: 'MENU', labelledby: 'menu-card-title', titleId: 'menu-card-title', ink: false },
  { slug: 'dialog', kind: 'dialog', num: '16', label: 'DIALOG', labelledby: 'dialog-card-title', titleId: 'dialog-card-title', ink: true },
  { slug: 'tooltip', kind: 'tooltip', num: '17', label: 'TOOLTIP', labelledby: 'tooltip-card-title', titleId: 'tooltip-card-title', ink: false },
  { slug: 'badge', kind: 'badge', num: '18', label: 'BADGE', labelledby: 'badge-card-title', titleId: 'badge-card-title', ink: true },
  { slug: 'card', kind: 'card', num: '19', label: 'CARD', labelledby: 'card-card-title', titleId: 'card-card-title', ink: false },
  { slug: 'table', kind: 'table', num: '20', label: 'TABLE', labelledby: 'table-card-title', titleId: 'table-card-title', ink: true },
  { slug: 'combobox', kind: 'combobox', num: '21', label: 'COMBOBOX', labelledby: 'combobox-label', titleId: 'combobox-card-title', ink: false },
  { slug: 'number', kind: 'number', num: '22', label: 'NUMBER STEPPER', labelledby: 'number-label', titleId: 'number-card-title', ink: true },
  { slug: 'one-time-code', kind: 'code', num: '23', label: 'ONE-TIME CODE', labelledby: 'code-label', titleId: 'code-card-title', ink: true },
  { slug: 'search', kind: 'search', num: '24', label: 'SEARCH', labelledby: 'search-label', titleId: 'search-card-title', ink: true },
  { slug: 'date-picker', kind: 'date', num: '25', label: 'DATE PICKER', labelledby: 'date-label', titleId: 'date-card-title', ink: true },
  { slug: 'time-picker', kind: 'time', num: '26', label: 'TIME PICKER', labelledby: 'time-label', titleId: 'time-card-title', ink: true },
  { slug: 'colour-picker', kind: 'color', num: '27', label: 'COLOUR PICKER', labelledby: 'color-label', titleId: 'color-card-title', ink: true },
  { slug: 'file-drop', kind: 'filedrop', num: '28', label: 'FILE DROP', labelledby: 'filedrop-label', titleId: 'filedrop-card-title', ink: true },
  { slug: 'dual-range', kind: 'range', num: '29', label: 'DUAL-THUMB RANGE', labelledby: 'range-label', titleId: 'range-card-title', ink: true },
  { slug: 'rating', kind: 'rating', num: '30', label: 'RATING', labelledby: 'rating-label', titleId: 'rating-card-title', ink: true },
  { slug: 'tag-input', kind: 'tag', num: '31', label: 'TAG INPUT', labelledby: 'tag-label', titleId: 'tag-input-card-title', ink: true },
  { slug: 'password-field', kind: 'password', num: '32', label: 'PASSWORD FIELD', labelledby: 'password-label', titleId: 'password-field-card-title', ink: true },
  { slug: 'calendar', kind: 'calendar', num: '33', label: 'CALENDAR', labelledby: 'calendar-label', titleId: 'calendar-card-title', ink: true },
  { slug: 'breadcrumb', kind: 'breadcrumb', num: '34', label: 'BREADCRUMB', labelledby: 'breadcrumb-label', titleId: 'breadcrumb-card-title', ink: true },
  { slug: 'pagination', kind: 'pagination', num: '35', label: 'PAGINATION', labelledby: 'pagination-label', titleId: 'pagination-card-title', ink: true },
  { slug: 'stepper', kind: 'stepper', num: '36', label: 'STEPPER', labelledby: 'stepper-label', titleId: 'stepper-card-title', ink: true },
  { slug: 'tree-view', kind: 'tree', num: '37', label: 'TREE VIEW', labelledby: 'tree-label', titleId: 'tree-view-card-title', ink: true },
  { slug: 'bottom-tab-bar', kind: 'bottomtabs', num: '38', label: 'BOTTOM TAB BAR', labelledby: 'bottomtabs-label', titleId: 'bottom-tab-bar-card-title', ink: true },
  { slug: 'command-palette', kind: 'commandpalette', num: '39', label: 'COMMAND PALETTE', labelledby: 'commandpalette-label', titleId: 'command-palette-card-title', ink: true },
  { slug: 'table-of-contents', kind: 'toc', num: '40', label: 'TABLE OF CONTENTS', labelledby: 'toc-label', titleId: 'table-of-contents-card-title', ink: true },
  { slug: 'notification-centre', kind: 'notifications', num: '41', label: 'NOTIFICATION CENTRE', labelledby: 'notifications-label', titleId: 'notification-centre-card-title', ink: true },
  { slug: 'drawer', kind: 'drawer', num: '42', label: 'DRAWER', labelledby: 'drawer-label', titleId: 'drawer-card-title', ink: true },
  { slug: 'popover', kind: 'popover', num: '43', label: 'POPOVER', labelledby: 'popover-label', titleId: 'popover-card-title', ink: true },
  { slug: 'alert-banner', kind: 'alert', num: '44', label: 'ALERT BANNER', labelledby: 'alert-label', titleId: 'alert-banner-card-title', ink: true },
  { slug: 'skeleton', kind: 'skeleton', num: '45', label: 'SKELETON LOADER', labelledby: 'skeleton-label', titleId: 'skeleton-card-title', ink: true },
  { slug: 'spinner', kind: 'spinner', num: '46', label: 'SPINNER', labelledby: 'spinner-label', titleId: 'spinner-card-title', ink: true },
  { slug: 'empty-state', kind: 'empty', num: '47', label: 'EMPTY STATE', labelledby: 'empty-label', titleId: 'empty-card-title', ink: false },
  { slug: 'avatar', kind: 'avatar', num: '48', label: 'AVATAR', labelledby: 'avatar-label', titleId: 'avatar-card-title', ink: false },
  { slug: 'progress-ring', kind: 'progressring', num: '49', label: 'PROGRESS RING', labelledby: 'progressring-label', titleId: 'progress-ring-card-title', ink: true },
  { slug: 'data-grid', kind: 'datagrid', num: '50', label: 'DATA GRID', labelledby: 'datagrid-label', titleId: 'data-grid-card-title', ink: true },
  { slug: 'accordion', kind: 'accordion', num: '51', label: 'ACCORDION', labelledby: 'accordion-label', titleId: 'accordion-card-title', ink: true },
  { slug: 'list', kind: 'list', num: '52', label: 'LIST', labelledby: 'list-label', titleId: 'list-card-title', ink: true },
  { slug: 'timeline', kind: 'timeline', num: '53', label: 'TIMELINE', labelledby: 'timeline-label', titleId: 'timeline-card-title', ink: true },
  { slug: 'stat-tile', kind: 'stat', num: '54', label: 'STAT TILE', labelledby: 'stat-label', titleId: 'stat-tile-card-title', ink: true },
  { slug: 'sparkline', kind: 'sparkline', num: '55', label: 'SPARKLINE', labelledby: 'sparkline-label', titleId: 'sparkline-card-title', ink: false },
  { slug: 'code-block', kind: 'codeblock', num: '56', label: 'CODE BLOCK', labelledby: 'codeblock-label', titleId: 'codeblock-card-title', ink: false },
  { slug: 'carousel', kind: 'carousel', num: '57', label: 'CAROUSEL', labelledby: 'carousel-card-title', titleId: 'carousel-card-title', ink: true },
  { slug: 'image-zoom', kind: 'imagezoom', num: '58', label: 'IMAGE WITH ZOOM', labelledby: 'imagezoom-label', titleId: 'imagezoom-card-title', ink: false },
  { slug: 'divider', kind: 'divider', num: '59', label: 'DIVIDER', labelledby: 'divider-card-title', titleId: 'divider-card-title', ink: false },
  { slug: 'scroll-area', kind: 'scrollarea', num: '60', label: 'SCROLL AREA', labelledby: 'scrollarea-card-title', titleId: 'scrollarea-card-title', ink: false },
  { slug: 'split-panels', kind: 'split', num: '61', label: 'RESIZABLE SPLIT PANELS', labelledby: 'split-card-title', titleId: 'split-card-title', ink: true },
  { slug: 'back-to-top', kind: 'backtotop', num: '62', label: 'BACK TO TOP', labelledby: 'backtotop-card-title', titleId: 'backtotop-card-title', ink: true },
  { slug: 'sticky-header', kind: 'sticky', num: '63', label: 'STICKY HEADER', labelledby: 'sticky-header-card-title', titleId: 'sticky-header-card-title', ink: false },
  { slug: 'wave-divider', kind: 'wave', num: '64', label: 'WAVE DIVIDER', labelledby: 'wave-divider-card-title', titleId: 'wave-divider-card-title', ink: false },
  { slug: 'water-level-gauge', kind: 'gauge', num: '65', label: 'WATER-LEVEL GAUGE', labelledby: 'water-level-gauge-card-title', titleId: 'water-level-gauge-card-title', ink: false },
  { slug: 'bubble-loader', kind: 'bubbles', num: '66', label: 'BUBBLE LOADER', labelledby: 'bubble-loader-card-title', titleId: 'bubble-loader-card-title', ink: false },
  { slug: 'drip-tooltip', kind: 'driptooltip', num: '67', label: 'DRIP TOOLTIP', labelledby: 'drip-tooltip-card-title', titleId: 'drip-tooltip-card-title', ink: false },
  { slug: 'fountain-menu', kind: 'fountainmenu', num: '68', label: 'FOUNTAIN MENU', labelledby: 'fountain-menu-card-title', titleId: 'fountain-menu-card-title', ink: false },
  { slug: 'stream-list', kind: 'streamlist', num: '69', label: 'STREAM LIST', labelledby: 'stream-list-card-title', titleId: 'stream-list-card-title', ink: true },
  { slug: 'puddle-dialog', kind: 'puddledialog', num: '70', label: 'PUDDLE DIALOG', labelledby: 'puddle-dialog-card-title', titleId: 'puddle-dialog-card-title', ink: false },
  { slug: 'frozen-state', kind: 'frozen', num: '71', label: 'FROZEN (DISABLED) STATE', labelledby: 'frozen-state-card-title', titleId: 'frozen-state-card-title', ink: false },
  { slug: 'rain-layer', kind: 'rain', num: '72', label: 'RAIN LAYER', labelledby: 'rain-layer-card-title', titleId: 'rain-layer-card-title', ink: false },
  { slug: 'tide-chart', kind: 'tidechart', num: '73', label: 'TIDE CHART', labelledby: 'tide-chart-card-title', titleId: 'tide-chart-card-title', ink: true },
];

/**
 * Turn the card title into a link to the component's documentation page and
 * insert the band's introduction right under it. The live markup itself stays
 * untouched, so every id, label, readout and ARIA relationship is preserved.
 */
function linkTitle(live, slug) {
  const re = /<h3 class="kit-card__title" id="([^"]+)">([^<]+)<\/h3>/;
  if (!re.test(live)) throw new Error(`demo: component "${slug}" live markup has no kit-card__title heading`);
  const intro = INTROS[slug];
  if (!intro) throw new Error(`demo: component "${slug}" has no introduction`);
  return live.replace(
    re,
    (match, id, title) =>
      `<h2 class="kit-card__title" id="${id}"><a class="kit-card__link" href="/docs/${slug}/" id="card-link-${slug}">${title}</a>${anchorHandle(`pool-${slug}`, title)}</h2>\n<p class="kit-intro">${intro}</p>`
  );
}

function indent(text, spaces) {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line.trim() ? pad + line : line))
    .join('\n');
}

/**
 * The shared live samples link to section anchors on their own docs page
 * (#what-it-does, #api, …). Those ids do not exist on the demo, so each such
 * link is pointed at the demo's own component bands instead — the in-page
 * anchor check requires every href^="#" on the demo to resolve.
 */
const DEMO_LIVE_REWRITES = {
  'command-palette': [
    ['href="#what-it-does"', 'href="#pool-command-palette"'],
    ['href="#usage"', 'href="#pool-table-of-contents"'],
    ['href="#examples"', 'href="#pool-notification-centre"'],
    ['href="#api"', 'href="#pool-drawer"'],
    ['href="#accessibility"', 'href="#pool-popover"'],
  ],
  popover: [['href="#what-it-does"', 'href="#pool-popover"']],
  'empty-state': [['href="#live-sample"', 'href="#pool-empty-state"']],
  list: [['href="#live-sample"', 'href="#pool-list"']],
  timeline: [['href="#live-sample"', 'href="#pool-timeline"']],
  'stream-list': [['href="#live-sample"', 'href="#pool-stream-list"']],
};

function kitSection(cfg) {
  const mod = MODULES[cfg.slug];
  if (!mod) throw new Error(`demo: missing module for ${cfg.slug}`);
  let live = linkTitle(mod.live, cfg.slug);
  for (const [from, to] of DEMO_LIVE_REWRITES[cfg.slug] || []) live = live.replace(from, to);
  const cls = `stage stage--pool${cfg.ink ? ' stage--ink' : ''}${cfg.slug === 'switch' ? ' stage--kit' : ''}`;
  return `  <!-- ============================================================
       STAGE ${cfg.num} — ${cfg.label} (one full-width band)
       ============================================================ -->
  <section class="${cls}" id="pool-${cfg.slug}" aria-labelledby="${cfg.titleId}" data-water-band="lazy" data-lazy>
    <div class="stage__inner">
      <p class="kit-eyebrow" aria-hidden="true">${cfg.num} / ${cfg.label}</p>
      <div class="kit-card kit-card--${cssKind(cfg.slug)}" aria-labelledby="${cfg.labelledby}">
        <div class="kit-live">
${indent(live, 10)}
        </div>
      </div>
    </div>
  </section>`;
}

export function renderDemo() {
  return `<main class="page" id="page" tabindex="-1" data-water-root>
  <!-- ============================================================
       STAGE 01 — WATER BUTTON (first screen: headline, copy, one pool)
       ============================================================ -->
  <section class="stage stage--hero" id="pool-button" aria-labelledby="hero-title" data-water-band="lazy" data-lazy>
    <div class="hero-frame">
${HERO_FRAME_INNER}    </div>
  </section>

  <!-- ============================================================
       STAGE 02 — THE SITE INDEX
       The shared navigation, built from Waterflow Tabs + Select.
       The tablist and jump select are live [data-water] controls inside
       the #page capture root, so Waterflow mounts them like any other
       control; every destination is a real link inside the tab panels.
       ============================================================ -->
  <section class="stage stage--index" id="site-index" aria-labelledby="site-index-title">
    <div class="stage__inner">
      <p class="kit-eyebrow" aria-hidden="true">SITE INDEX · SEVENTY-NINE PAGES</p>
      <h2 class="kit-title" id="site-index-title">Find your way</h2>
      <p class="kit-intro">Switch the tabs to browse every page as real links, or use the jump list to go straight there. The same index sits in the docs sidebar and phone drawer.</p>
      <nav class="site-index-nav" aria-label="Site index">
${indent(siteIndex({ prefix: 'site', currentHref: '/', live: true, context: 'demo' }), 8)}
      </nav>
    </div>
  </section>

  <!-- ============================================================
       STAGE 03 — A NOTE ON THE MATERIAL
       ============================================================ -->
  <section class="stage stage--intro" id="intro" aria-labelledby="intro-title">
    <div class="stage__inner">
      <p class="intro-eyebrow" aria-hidden="true">DOCUMENTATION · A NOTE ON THE MATERIAL</p>
      <h2 class="intro-title" id="intro-title">The material is water.</h2>
      <p class="intro-lead">A small component library where water is the interface material: seventy-three real, accessible HTML controls sit in shallow pools that bend a live snapshot of the page, and a launch screen drains to reveal it. The site index above is built from the library's own Tabs and Select — with real links inside.</p>
      <ul class="intro-points">
        <li><strong>Real controls.</strong> Native HTML, keys, screen readers.</li>
        <li><strong>Never stuck.</strong> CSS still water without WebGL2.</li>
        <li><strong>Eight themes.</strong> One token set, every surface.</li>
      </ul>
      <p class="intro-credit">With thanks to <a href="https://liquidglass.onemorethink.dev/" target="_blank" rel="noopener noreferrer">LiquidGlass</a> — an early reference for material-led interface components. Here the material is water: it moves, sloshes, spills and settles.</p>
    </div>
  </section>

  <!-- ============================================================
       STAGE 04 — WATER SLIDER
       ============================================================ -->
  <section class="stage stage--current" id="current" aria-labelledby="current-title" data-water-band="lazy" data-lazy>
    <div class="stage__inner">
      <p class="current-eyebrow" aria-hidden="true">02 / SLIDER — A CHANNEL WITH A CURRENT</p>
      <h2 class="current-title" id="current-title" aria-label="Ride the current">
        <span class="current-title__script" aria-hidden="true">ride the</span>
        <span class="current-title__big" aria-hidden="true">CURRENT</span>
        ${anchorHandle('current', 'Slider', 'kit-anchor--headline')}
      </h2>
      <p class="stage__lead">A native range input lying in a shallow channel. Drag the thumb, tap the track or swipe across the water — the readout below follows the tide from slack to rip. <a class="stage__docs-link" href="/docs/slider/">Slider page →</a></p>
      <div class="current-frame">
${CURRENT_FRAME_INNER}      </div>
    </div>
  </section>

${POOLS.map(kitSection).join('\n\n')}

  <!-- ============================================================
       STAGE 74 — THE LAUNCH SCREEN
       The welcome screen is part of the library: Waterflow.launch()
       runs it on load (demo.js) with the library's own Button component
       as its start control, and the button below runs it again.
       ============================================================ -->
  <section class="stage stage--launch" id="launch" aria-labelledby="launch-stage-title">
    <div class="stage__inner">
      <p class="kit-eyebrow" aria-hidden="true">74 / THE LAUNCH SCREEN</p>
      <h2 class="kit-title" id="launch-stage-title">Drain to reveal${anchorHandle('launch', 'Launch')}</h2>
      <p class="kit-intro">The welcome screen you just passed through is part of the library: one call, the library's own Button component over a sheet of water that tears into uneven fingers and falls off the bottom edge.</p>
      <div class="launch-replay-row">
        <button type="button" class="kit-btn" id="replay-launch">Replay launch</button>
        <span class="launch-replay-note" data-water-ui>RUNS THE LIBRARY LAUNCH AGAIN</span>
        <a class="launch-replay-link" href="/docs/launch/">Launch page →</a>
      </div>
    </div>
  </section>

  <footer class="colophon">
    <div class="colophon__brand">Waterflow<sup>°</sup></div>
    <p class="colophon__links colophon__links--project"><a class="colophon__link" href="https://github.com/AIProS212026/waterflow-ui" target="_blank" rel="noopener noreferrer">GitHub repository <span aria-hidden="true">↗</span></a><span class="colophon__links__dot" aria-hidden="true">·</span><a class="colophon__link" href="https://github.com/AIProS212026" target="_blank" rel="noopener noreferrer">Author <span aria-hidden="true">↗</span></a><span class="colophon__links__dot" aria-hidden="true">·</span><a class="colophon__link" href="mailto:Maplemule10001@gmail.com">Email</a></p>
    <p class="colophon__copy">Water is the material: the waterflow-ui library mounts one WebGL2 canvas over a snapshot of this page, a small height-field simulation moves each pool's surface, and plain CSS still water takes over when WebGL2 or motion is unavailable. Every control on this page is live; open a component's title, or the site index near the top, to read its options, code, API and accessibility notes. SEVENTY-SEVEN pools on this page — the seventy-five controls plus the site index's own Tabs and Select — one canvas, one launch.</p>
    <div class="colophon__meta">Live demo<br />waterflow-ui<br />Button · Slider · Switch<br />Tabs · Progress · Toast<br />Field · Radios<br />Disclosure · Meter<br />Checkbox · Select<br />Toggle group · Textarea<br />Menu · Dialog · Tooltip<br />Badge · Card · Table<br />Combobox · Number stepper<br />One-time code · Search<br />Date picker · Time picker<br />Colour picker · File drop<br />Dual-thumb range · Rating<br />Tag input · Password field<br />Calendar · Breadcrumb<br />Pagination · Stepper<br />Tree view · Bottom tab bar<br />Command palette · Table of contents<br />Notification centre · Drawer<br />Popover · Alert banner<br />Skeleton loader · Spinner<br />Empty state · Avatar · Progress ring<br />Data grid · Accordion · List<br />Timeline · Stat tile<br />Sparkline · Code block<br />Carousel · Image with zoom<br />Divider · Scroll area<br />Resizable split panels · Back to top<br />Sticky header · Wave divider<br />Water-level gauge<br />Bubble loader · Drip tooltip<br />Fountain menu · Stream list<br />Puddle dialog · Frozen state<br />Rain layer · Tide chart<br />Launch</div>
    <p class="colophon__links colophon__links--site"><a class="colophon__link" href="/docs/">Documentation</a><span class="colophon__links__dot" aria-hidden="true">·</span><a class="colophon__link" href="/examples/plain.html">Plain example</a><span class="colophon__links__dot" aria-hidden="true">·</span><a class="colophon__link" href="#site-index">Site index</a></p>
  </footer>

  <div class="toast-dock" data-water-ui>
    <output id="demo-toast" data-water aria-live="polite" aria-atomic="true"></output>
  </div>

  ${themeDock()}
</main>`;
}
