export function formatIstTimestamp(date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return `${formatted} IST`;
  } catch {
    return `${date.toISOString().slice(0, 16).replace('T', ' ')} IST`;
  }
}

export function formatIstShort(date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
    return `Today, ${formatted.toUpperCase()} IST`;
  } catch {
    return 'Today, Just Now IST';
  }
}
