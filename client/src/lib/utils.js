import { formatDistanceToNow, format } from 'date-fns';

export const cn = (...classes) => classes.filter(Boolean).join(' ');

export const timeAgo = (dateStr) => {
  try { return formatDistanceToNow(new Date(dateStr), { addSuffix: true }); }
  catch { return ''; }
};

export const fmtDate = (dateStr, fmt = 'MMM d, yyyy') => {
  try { return format(new Date(dateStr), fmt); }
  catch { return ''; }
};

export const readingTime = (content = '') => {
  const words = content.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 225));
};

export const excerpt = (content = '', len = 160) =>
  content.replace(/[#*`>\-\[\]!]/g, '').substring(0, len).trim() + '…';

export const avatar = (name = '') =>
  name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
