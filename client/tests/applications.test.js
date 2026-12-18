import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortApplications,
  getStatusCounts,
  isSafeExternalUrl,
} from '../src/lib/applications.js';

const sampleApps = [
  {
    _id: '1',
    company: 'Stripe',
    position: 'Backend Engineer',
    location: 'Remote',
    status: 'Interview',
    jobType: 'Remote',
    appliedDate: '2026-12-10T00:00:00.000Z',
    notes: 'System design round',
  },
  {
    _id: '2',
    company: 'Acme Corp',
    position: 'Frontend Developer',
    location: 'Bengaluru',
    status: 'Applied',
    jobType: 'Full-time',
    appliedDate: '2026-12-15T00:00:00.000Z',
    notes: '',
  },
  {
    _id: '3',
    company: 'Linear',
    position: 'Product Engineer',
    location: 'San Francisco',
    status: 'Selected',
    jobType: 'Full-time',
    appliedDate: '2026-12-01T00:00:00.000Z',
    notes: 'Offer accepted',
  },
];

describe('Client application helpers', () => {
  it('computes accurate status counts', () => {
    const counts = getStatusCounts(sampleApps);
    assert.deepEqual(counts, [
      { status: 'Applied', count: 1 },
      { status: 'Interview', count: 1 },
      { status: 'Selected', count: 1 },
      { status: 'Rejected', count: 0 },
    ]);
  });

  it('filters by status, jobType, and search term and sorts correctly', () => {
    const bySearch = filterAndSortApplications(sampleApps, { search: 'bengaluru' });
    assert.equal(bySearch.length, 1);
    assert.equal(bySearch[0].company, 'Acme Corp');

    const byStatusAndType = filterAndSortApplications(sampleApps, {
      statusFilter: 'Selected',
      jobTypeFilter: 'Full-time',
    });
    assert.equal(byStatusAndType.length, 1);
    assert.equal(byStatusAndType[0].company, 'Linear');

    const sortedByCompany = filterAndSortApplications(sampleApps, { sortBy: 'company' });
    assert.deepEqual(
      sortedByCompany.map((a) => a.company),
      ['Acme Corp', 'Linear', 'Stripe']
    );

    const sortedOldest = filterAndSortApplications(sampleApps, { sortBy: 'oldest' });
    assert.deepEqual(
      sortedOldest.map((a) => a.company),
      ['Linear', 'Stripe', 'Acme Corp']
    );
  });

  it('validates safe http/https URLs only', () => {
    assert.equal(isSafeExternalUrl('https://jobs.example.com/123'), true);
    assert.equal(isSafeExternalUrl('http://localhost:3000/job'), true);
    assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
    assert.equal(isSafeExternalUrl(''), false);
  });
});
