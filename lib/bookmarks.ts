export const BOOKMARKS_STORAGE_KEY = "thinklylab-bookmarks";

export type BookmarkedQuestion = {
  id: string;
  content: string;
  savedAt: string;
};

export function loadBookmarksFromStorage(): BookmarkedQuestion[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is BookmarkedQuestion =>
        typeof x === "object" &&
        x !== null &&
        typeof (x as BookmarkedQuestion).id === "string" &&
        typeof (x as BookmarkedQuestion).content === "string"
    );
  } catch {
    return [];
  }
}

export function saveBookmarksToStorage(items: BookmarkedQuestion[]): void {
  try {
    localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* ignore quota */
  }
}
