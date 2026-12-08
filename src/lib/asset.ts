/** مسیر فایل‌های عمومی با احترام به base (برای GitHub Pages) */
export function asset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}
