export const STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];
export const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract', 'Remote'];

export const STATUS_COLORS = {
  Applied: '#5368e8',
  Interview: '#8c59c8',
  Selected: '#26a574',
  Rejected: '#e18b49',
};

export function isSafeExternalUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function filterAndSortApplications(
  applications,
  { search = '', statusFilter = 'All', jobTypeFilter = 'All', sortBy = 'newest' } = {}
) {
  const term = search.trim().toLowerCase();

  const filtered = applications.filter((app) => {
    const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
    const matchesType = jobTypeFilter === 'All' || app.jobType === jobTypeFilter;
    const matchesSearch =
      !term ||
      `${app.company || ''} ${app.position || ''} ${app.location || ''} ${app.notes || ''}`
        .toLowerCase()
        .includes(term);

    return matchesStatus && matchesType && matchesSearch;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'company') {
      return (a.company || '').localeCompare(b.company || '');
    }
    const dateA = new Date(a.appliedDate || a.createdAt || 0).getTime();
    const dateB = new Date(b.appliedDate || b.createdAt || 0).getTime();
    return sortBy === 'oldest' ? dateA - dateB : dateB - dateA;
  });
}

export function getStatusCounts(applications) {
  return STATUSES.map((status) => ({
    status,
    count: applications.filter((app) => app.status === status).length,
  }));
}
