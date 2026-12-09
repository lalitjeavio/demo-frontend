interface FormatOptions {
  locale?: string;
  timeZone?: string;
}

export function formatDateTime(
  isoString: string,
  options: FormatOptions = {},
): string {
  const formatter = new Intl.DateTimeFormat(options.locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: options.timeZone,
  });
  return formatter.format(new Date(isoString));
}
