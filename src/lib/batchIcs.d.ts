export interface BatchIcsPayloadItem {
  id: string;
  kind: 'lesson' | 'live_class' | 'assignment' | 'exam' | string;
  title: string;
  opens_at: string;
  closes_at?: string | null;
  feed_sequence?: number;
}

export interface BatchIcsPayload {
  batchId: string;
  batchName: string;
  courseTitle: string;
  timezone?: string;
  mode?: string;
  venue?: string | null;
  feedVersion?: number;
  items: BatchIcsPayloadItem[];
  now?: Date;
}

export interface ParsedIcsEvent {
  kind: 'lesson' | 'live_class' | 'assignment' | 'exam';
  title: string;
  opensAtIso: string | null;
  closesAtIso: string | null;
  url: string;
}

export function formatIcsUtcTimestamp(isoOrDate: string | Date): string;
export function escapeIcsText(val: unknown): string;
export function buildBatchIcsString(payload: BatchIcsPayload): string;
export function parseIcsEvents(icsText: string): ParsedIcsEvent[];
