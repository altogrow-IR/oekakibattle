const KEY = 'drawing-battle-arena.draft.v1';
export type DrawingDraft = { name: string; image: string };
export function loadDraft(): DrawingDraft | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (value && typeof value === 'object' && 'name' in value && 'image' in value && typeof value.name === 'string' && typeof value.image === 'string' && value.image.startsWith('data:image/png;base64,')) return { name: value.name.slice(0, 20), image: value.image };
  } catch { /* A damaged draft must not prevent drawing. */ }
  return null;
}
export function saveDraft(draft: DrawingDraft): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(draft)); return true; } catch { return false; }
}
export function clearDraft(): boolean {
  try { localStorage.removeItem(KEY); return true; } catch { return false; }
}
