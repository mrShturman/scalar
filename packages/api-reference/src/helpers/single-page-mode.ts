/**
 * Single-page mode keeps one navigation entry in the main content area at a time.
 *
 * It only applies where the sidebar is visible, so on narrow screens the reference keeps scrolling
 * through the whole document as usual.
 */
export const SINGLE_PAGE_MEDIA_QUERY = '(min-width: 1000px)'

/** Introduction blocks keep this class for theming, so it is a stable hook for the whole description */
const INTRODUCTION_SELECTOR = '.introduction-section'

/** The parts of a sidebar entry single-page mode needs */
type SinglePageEntry = {
  id: string
  type: string
  parent?: SinglePageEntry
  children?: SinglePageEntry[]
}

/** The parts of the sidebar state single-page mode needs */
type SinglePageSidebarState<Entry extends SinglePageEntry> = {
  items: { value: Entry[] }
  expandedItems: { value: Record<string, boolean> }
  selectedItem: { value: string | null }
  getEntryById: (id: string) => Entry | undefined
  setExpanded: (id: string, value: boolean) => void
}

/** Whether `ancestorId` is the entry itself or one of its parents */
const isSelfOrAncestor = (entry: SinglePageEntry | undefined, ancestorId: string): boolean => {
  let current = entry
  while (current) {
    if (current.id === ancestorId) {
      return true
    }
    current = current.parent
  }
  return false
}

/**
 * Collapse every expanded entry that is neither a parent nor a child of the entry being expanded,
 * so only one controller is open at a time.
 *
 * Children stay open because opening the document root must not close the tag inside it.
 */
export const collapseUnrelatedEntries = <Entry extends SinglePageEntry>(
  state: SinglePageSidebarState<Entry>,
  id: string,
): void => {
  const target = state.getEntryById(id)
  const expanded = state.expandedItems.value

  Object.keys(expanded).forEach((key) => {
    if (!expanded[key] || isSelfOrAncestor(target, key) || isSelfOrAncestor(state.getEntryById(key), id)) {
      return
    }
    expanded[key] = false
  })
}

/**
 * Wrap the sidebar state so expanding an entry collapses the unrelated ones while single-page mode is active.
 */
export const withSinglePageExpansion = <State extends SinglePageSidebarState<SinglePageEntry>>(
  state: State,
  isActive: () => boolean,
): State => ({
  ...state,
  setExpanded: (id: string, value: boolean) => {
    if (value && isActive()) {
      collapseUnrelatedEntries(state, id)
    }
    state.setExpanded(id, value)
  },
})

/** The first entry of the navigation, below the document entries of a multi-document reference */
export const getFirstEntry = <Entry extends SinglePageEntry>(items: Entry[]): Entry | undefined => {
  let first: SinglePageEntry | undefined = items[0]
  while (first?.type === 'document' && first.children?.length) {
    first = first.children[0]
  }
  return first as Entry | undefined
}

/** Quote an id for a CSS attribute selector */
const toIdSelector = (id: string): string => `[id="${id.replace(/["\\]/g, '\\$&')}"]`

/**
 * The selector of the content block to keep visible.
 *
 * Headings of the description are navigation entries of their own, but the description is one block,
 * so any of them keeps the whole introduction visible and the heading is reached by scrolling.
 */
export const getSinglePageTarget = (entry: SinglePageEntry | undefined): string | undefined => {
  if (!entry) {
    return undefined
  }
  return entry.type === 'text' ? INTRODUCTION_SELECTOR : toIdSelector(entry.id)
}

/**
 * CSS that hides every block of the content area except the target and the elements around it.
 *
 * At each level from the content container down to the target, the siblings that do not contain the
 * target are hidden. A tag then shows its description without its operations, and an operation shows
 * without its tag. The rule sits in a media query, so narrow screens render everything.
 */
export const getSinglePageCss = (target: string | undefined): string => {
  if (!target) {
    return ''
  }
  return [
    `@media ${SINGLE_PAGE_MEDIA_QUERY} {`,
    `  :is(.references-container, .references-container :has(${target})) > :not(${target}):not(:has(${target})) {`,
    '    display: none !important;',
    '  }',
    '}',
  ].join('\n')
}
