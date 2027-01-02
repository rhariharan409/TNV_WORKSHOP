import { TRANSLATIONS } from '../i18n/translations';
import { LANGUAGE_STORAGE_KEY, normalizeLanguageCode } from './localization';

// CSV Export Utility for Administrative Reports

export function exportToCSV(filename: string, rows: Record<string, any>[]): void {
  if (!rows || !rows.length) {
    let langCode = normalizeLanguageCode('en');
    try {
      if (typeof window !== 'undefined') {
        langCode = normalizeLanguageCode(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
      }
    } catch {
      // fallback to English
    }
    alert(TRANSLATIONS[langCode]['common.noDataToExport'] || 'No data available to export.');
    return;
  }

  const separator = ",";
  const keys = Object.keys(rows[0]);

  const csvContent =
    keys.map((k) => `"${k.replace(/"/g, '""')}"`).join(separator) +
    "\n" +
    rows
      .map((row) => {
        return keys
          .map((k) => {
            let cell = row[k] === null || row[k] === undefined ? "" : row[k];
            if (typeof cell === "object") {
              cell = JSON.stringify(cell);
            }
            cell = cell.toString().replace(/"/g, '""');
            return `"${cell}"`;
          })
          .join(separator);
      })
      .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().split("T")[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
