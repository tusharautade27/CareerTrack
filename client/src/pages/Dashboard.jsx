import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/useAuth';
import { apiRequest } from '../lib/api';
import {
  filterAndSortApplications,
  formatDate,
  getStatusCounts,
  isSafeExternalUrl,
  JOB_TYPES,
  STATUS_COLORS,
  STATUSES,
} from '../lib/applications';

const getEmptyForm = () => ({
  company: '',
  position: '',
  location: '',
  status: 'Applied',
  jobType: 'Full-time',
  appliedDate: new Date().toISOString().slice(0, 10),
  interviewDate: '',
  jobUrl: '',
  notes: '',
});

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [jobTypeFilter, setJobTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(getEmptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = useCallback((message) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadApplications = useCallback(async () => {
    try {
      const data = await apiRequest('/applications');
      setApplications(data.applications || data.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiRequest('/applications')
      .then((data) => {
        if (!cancelled) {
          setApplications(data.applications || data.data || []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen && !deleteTarget) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (deleteTarget && !deleting) setDeleteTarget(null);
        else if (modalOpen && !saving) setModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, deleteTarget, saving, deleting]);

  const filtered = useMemo(
    () => filterAndSortApplications(applications, { search, statusFilter, jobTypeFilter, sortBy }),
    [applications, statusFilter, jobTypeFilter, search, sortBy]
  );

  const counts = useMemo(() => getStatusCounts(applications), [applications]);

  const hasActiveFilters = Boolean(search.trim() || statusFilter !== 'All' || jobTypeFilter !== 'All');

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setJobTypeFilter('All');
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(getEmptyForm());
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (app) => {
    setEditingId(app._id);
    setForm({
      ...getEmptyForm(),
      company: app.company || '',
      position: app.position || '',
      location: app.location || '',
      status: app.status || 'Applied',
      jobType: app.jobType || 'Full-time',
      appliedDate: app.appliedDate ? new Date(app.appliedDate).toISOString().slice(0, 10) : '',
      interviewDate: app.interviewDate ? new Date(app.interviewDate).toISOString().slice(0, 10) : '',
      jobUrl: app.jobUrl || '',
      notes: app.notes || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const saveApplication = async (event) => {
    event.preventDefault();
    setFormError('');

    const company = form.company.trim();
    const position = form.position.trim();
    const jobUrl = form.jobUrl.trim();

    if (!company || !position) {
      setFormError('Company name and job position are required.');
      return;
    }

    if (jobUrl && !isSafeExternalUrl(jobUrl)) {
      setFormError('Job URL must start with http:// or https://.');
      return;
    }

    setSaving(true);
    try {
      await apiRequest(editingId ? `/applications/${editingId}` : '/applications', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...form,
          company,
          position,
          location: form.location.trim(),
          jobUrl,
          notes: form.notes.trim(),
        }),
      });
      setModalOpen(false);
      await loadApplications();
      showToast(editingId ? 'Application updated.' : 'Application added.');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/applications/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadApplications();
      showToast('Application deleted.');
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';
  const interviewCount = counts.find((c) => c.status === 'Interview')?.count || 0;
  const selectedCount = counts.find((c) => c.status === 'Selected')?.count || 0;
  const rejectedCount = counts.find((c) => c.status === 'Rejected')?.count || 0;
  const activeCount = (counts.find((c) => c.status === 'Applied')?.count || 0) + interviewCount;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo"><BriefcaseBusiness size={20} /></div>
          <span>CareerTrack</span>
        </div>
        <div className="sidebar-label">WORKSPACE</div>
        <div className="nav-item active"><LayoutDashboard size={18} /> Dashboard</div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="avatar">{firstName.charAt(0).toUpperCase()}</div>
            <div className="user-info">
              <strong>{user?.name}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
          <button type="button" className="logout-button" onClick={logout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>Dashboard</strong>
          </div>
          <div className="topbar-user">
            <span>Welcome, {firstName}</span>
            <div className="avatar">{firstName.charAt(0).toUpperCase()}</div>
            <button type="button" className="mobile-logout-button" onClick={logout} aria-label="Sign out">
              <LogOut size={16} />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <span className="eyebrow">OVERVIEW</span>
              <h1>Your job search, at a glance.</h1>
              <p>Keep track of every opportunity and make your next move count.</p>
            </div>
            <button type="button" className="primary-button" onClick={openCreate}>
              <Plus size={18} /> Add application
            </button>
          </section>

          {toast && (
            <div className="toast-banner" role="status" aria-live="polite">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast('')} aria-label="Dismiss notification">
                <X size={15} />
              </button>
            </div>
          )}

          {error && (
            <div className="alert-error" role="alert">
              <span>{error}</span>
              <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
                <X size={16} />
              </button>
            </div>
          )}

          <section className="stats-grid">
            <StatCard
              title="Total applications"
              value={applications.length}
              icon={<BriefcaseBusiness />}
              color="blue"
              detail={`${activeCount} active in pipeline`}
            />
            <StatCard
              title="Interviews"
              value={interviewCount}
              icon={<CalendarDays />}
              color="purple"
              detail="Keep preparing"
            />
            <StatCard
              title="Selected"
              value={selectedCount}
              icon={<CheckCircle2 />}
              color="green"
              detail="Offers and successes"
            />
            <StatCard
              title="Rejected"
              value={rejectedCount}
              icon={<XCircle />}
              color="orange"
              detail="Keep moving forward"
            />
          </section>

          <section className="chart-card">
            <div className="section-heading">
              <div>
                <h2>Application activity</h2>
                <p>Your applications by current status</p>
              </div>
              <span className="chart-period">All time</span>
            </div>
            <div className="chart-area">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={counts} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                  <XAxis dataKey="status" axisLine={false} tickLine={false} tick={{ fill: '#7b8497', fontSize: 12 }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#7b8497', fontSize: 12 }} />
                  <Tooltip
                    cursor={{ fill: '#f5f7fb' }}
                    contentStyle={{ borderRadius: '10px', border: '1px solid #e9ecf3', fontSize: '12px' }}
                  />
                  <Bar dataKey="count" name="Applications" radius={[6, 6, 0, 0]} maxBarSize={52}>
                    {counts.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#5368e8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="applications-card">
            <div className="section-heading applications-heading">
              <div>
                <h2>Applications</h2>
                <p>Manage and update your job opportunities</p>
              </div>
              <span className="result-count">
                {hasActiveFilters
                  ? `${filtered.length} of ${applications.length} shown`
                  : `${applications.length} total`}
              </span>
            </div>

            <div className="toolbar">
              <div className="search-box">
                <Search size={17} />
                <input
                  placeholder="Search company, role, location..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search applications"
                />
                {search && (
                  <button
                    type="button"
                    className="clear-search"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="toolbar-filters">
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
                  <option value="All">All statuses</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>

                <select value={jobTypeFilter} onChange={(e) => setJobTypeFilter(e.target.value)} aria-label="Filter by job type">
                  <option value="All">All types</option>
                  {JOB_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>

                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort applications">
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="company">Company (A–Z)</option>
                </select>

                {hasActiveFilters && (
                  <button type="button" className="reset-filter-button" onClick={clearFilters}>
                    Reset
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="empty-state">
                <div className="spinner" />
                <span>Loading your applications...</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <BriefcaseBusiness size={30} />
                <strong>No applications found</strong>
                <span>
                  {applications.length
                    ? 'Try changing your search or filters.'
                    : 'Add your first application to get started.'}
                </span>
                {applications.length ? (
                  <button type="button" className="secondary-button" onClick={clearFilters}>
                    Clear filters
                  </button>
                ) : (
                  <button type="button" className="primary-button" onClick={openCreate}>
                    <Plus size={17} /> Add application
                  </button>
                )}
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>COMPANY &amp; ROLE</th>
                      <th>LOCATION</th>
                      <th>DATES</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((app) => (
                      <tr key={app._id}>
                        <td>
                          <div className="company-cell">
                            <div className="company-avatar">
                              {app.company?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="company-title-row">
                                <strong>{app.company}</strong>
                                {app.jobType && <span className="job-type-tag">{app.jobType}</span>}
                                {isSafeExternalUrl(app.jobUrl) && (
                                  <a
                                    href={app.jobUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="job-link"
                                    title="Open job posting"
                                    aria-label={`Open job posting for ${app.company}`}
                                  >
                                    <ExternalLink size={13} />
                                  </a>
                                )}
                              </div>
                              <span>{app.position}</span>
                              {app.notes && (
                                <span className="notes-preview" title={app.notes}>
                                  <FileText size={11} /> {app.notes}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="location-cell">
                            <MapPin size={14} />
                            {app.location || '—'}
                          </span>
                        </td>
                        <td>
                          <div className="date-cell">
                            <span>{formatDate(app.appliedDate)}</span>
                            {app.interviewDate && (
                              <span className="interview-meta">
                                Interview: {formatDate(app.interviewDate)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className={`status-pill ${app.status?.toLowerCase()}`}>
                            {app.status}
                          </span>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              onClick={() => openEdit(app)}
                              aria-label={`Edit ${app.company} application`}
                              title="Edit"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(app)}
                              aria-label={`Delete ${app.company} application`}
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className="dashboard-footer">
            <span>Made to keep your career moving.</span>
            <span>CareerTrack © 2026</span>
          </footer>
        </div>
      </main>

      {modalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <section className="application-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div>
                <h2 id="modal-title">{editingId ? 'Edit application' : 'Add application'}</h2>
                <p>Enter the details of your job opportunity.</p>
              </div>
              <button type="button" onClick={() => !saving && setModalOpen(false)} aria-label="Close modal">
                <X />
              </button>
            </div>

            <form onSubmit={saveApplication} className="application-form">
              <label>
                Company name
                <input
                  required
                  maxLength={100}
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="e.g. Google"
                />
              </label>
              <label>
                Job position
                <input
                  required
                  maxLength={100}
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  placeholder="e.g. Frontend Developer"
                />
              </label>
              <div className="form-grid">
                <label>
                  Location
                  <input
                    maxLength={100}
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Bengaluru / Remote"
                  />
                </label>
                <label>
                  Job type
                  <select value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })}>
                    {JOB_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="form-grid">
                <label>
                  Status
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Applied date
                  <input
                    type="date"
                    required
                    value={form.appliedDate}
                    onChange={(e) => setForm({ ...form, appliedDate: e.target.value })}
                  />
                </label>
              </div>
              <label>
                Interview date (optional)
                <input
                  type="date"
                  value={form.interviewDate || ''}
                  onChange={(e) => setForm({ ...form, interviewDate: e.target.value })}
                />
              </label>
              <label>
                Job URL (optional)
                <input
                  type="url"
                  maxLength={500}
                  value={form.jobUrl || ''}
                  onChange={(e) => setForm({ ...form, jobUrl: e.target.value })}
                  placeholder="https://careers.example.com/job/123"
                />
              </label>
              <label>
                Notes
                <textarea
                  rows="3"
                  maxLength={2000}
                  value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Add reminders, recruiter contact, or interview notes..."
                />
              </label>

              {formError && <p className="error-message" role="alert">{formError}</p>}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button className="primary-button" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add application'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteTarget(null);
          }}
        >
          <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
            <h2 id="delete-modal-title">Delete application?</h2>
            <p>
              Are you sure you want to delete your <strong>{deleteTarget.position}</strong> application at{' '}
              <strong>{deleteTarget.company}</strong>? This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color, detail }) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <div className={`stat-icon ${color}`}>{icon}</div>
      </div>
      <strong className="stat-value">{value}</strong>
      <span className="stat-detail">{detail}</span>
    </article>
  );
}
