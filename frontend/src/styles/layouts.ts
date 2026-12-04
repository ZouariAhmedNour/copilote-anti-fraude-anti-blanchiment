/**
 * Page layout wrapper styles.
 * These are CSS-module-style classes applied via className,
 * but since we're using Tailwind + CSS variables, they live here as
 * helper constants to avoid repeating strings across pages.
 *
 * Usage:
 *   import { pageWrap, grid4, grid3 } from '@/styles/layouts'
 *   <div className={pageWrap}>...</div>
 */

/** Full-page container with responsive padding and max-width */
export const pageWrap = 'page-wrapper space-y-6'

/** Standard 4-col stats grid */
export const grid4 = 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4'

/** 3-col main content grid (2 + 1) */
export const grid3 = 'grid grid-cols-1 lg:grid-cols-3 gap-4'

/** Equal 2-col grid */
export const grid2 = 'grid grid-cols-1 lg:grid-cols-2 gap-4'

/** Single max-width centered column (forms, detail pages) */
export const singleCol = 'max-w-3xl mx-auto'

/** Flex row with gap for actions */
export const actionRow = 'flex items-center gap-2 flex-wrap'

/** Search + filter toolbar */
export const filterRow = 'flex flex-col sm:flex-row gap-3 items-start sm:items-center'
