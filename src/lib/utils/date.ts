/**
 * Format Waktu Baku Indonesia (WIB) sesuai Aturan Arsitektur #6
 */
export function formatToWIB(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Jakarta'
    }).format(new Date(dateInput));
  } catch {
    return String(dateInput);
  }
}

/**
 * Format Tanggal Ringkas Indonesia (misal: "04 Sep 2026")
 */
export function formatDateOnly(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeZone: 'Asia/Jakarta'
    }).format(new Date(dateInput));
  } catch {
    return String(dateInput);
  }
}
