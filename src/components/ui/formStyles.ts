import { cn } from '../../lib/utils';

export const FIELD_LABEL_CLASS =
  'block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300';

export const FIELD_ERROR_CLASS =
  'text-xs text-rose-600 dark:text-rose-400 font-medium';

export const FIELD_HELPER_CLASS =
  'text-xs text-slate-500 dark:text-slate-400';

/**
 * Shared input/select/textarea surface & border classes:
 * - Default: neutral slate border on crisp surface
 * - Typing / Focus: crisp 2px green ring + solid #1b6b3a border
 * - Disabled: muted surface with slate border & disabled cursor
 * - Error: rose border + subtle rose tint + rose focus ring (shown only on real errors)
 */
export const FIELD_CONTROL_BASE_CLASS =
  'w-full min-h-[44px] rounded-2xl border border-slate-300 bg-white px-4 text-base lg:text-xs font-semibold text-slate-800 transition-all placeholder:text-slate-400 hover:border-slate-400 focus:outline-none focus:border-[#1b6b3a] focus:ring-2 focus:ring-[#1b6b3a]/25 focus:bg-white disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100/80 disabled:text-slate-400 disabled:opacity-75 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-emerald-500 dark:focus:ring-emerald-500/25 dark:focus:bg-slate-900 dark:disabled:border-slate-700 dark:disabled:bg-slate-800/60 dark:disabled:text-slate-500';

export const FIELD_CONTROL_ERROR_CLASS =
  'border-rose-500 bg-rose-50/40 text-slate-900 hover:border-rose-600 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/25 dark:border-rose-500 dark:bg-rose-950/20 dark:text-slate-100 dark:focus:border-rose-400';

export function getFieldControlClasses(
  hasError?: boolean | string | null,
  extra?: string
): string {
  return cn(
    FIELD_CONTROL_BASE_CLASS,
    hasError ? FIELD_CONTROL_ERROR_CLASS : '',
    extra
  );
}

/**
 * Standardized form / modal button row spacing tokens.
 */
export const FORM_ACTIONS_FOOTER_CLASS =
  'flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 max-sm:[&>button]:w-full max-sm:[&>a]:w-full';

export const FORM_BUTTON_GROUP_CLASS =
  'flex flex-wrap items-center gap-3';
