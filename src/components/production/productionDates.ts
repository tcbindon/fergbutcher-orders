import { addDaysLocal, parseDateLocal, todayLocal } from '../../utils/dateUtils';

export const formatDayHeading = (date: string): { title: string; subtitle: string | null } => {
  const long = parseDateLocal(date).toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long' });
  if (date === todayLocal()) return { title: 'Today', subtitle: long };
  if (date === addDaysLocal(1)) return { title: 'Tomorrow', subtitle: long };
  return { title: long, subtitle: null };
};

export const formatShortDate = (date: string): string =>
  parseDateLocal(date).toLocaleDateString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short' });
