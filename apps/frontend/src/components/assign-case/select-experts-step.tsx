'use client';
import { useState } from 'react';
import { ArrowRight, LayoutGrid, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/shared/Card/card';
import { EmptyState } from '@/components/shared/EmptyState/empty-state';
import { CasePagination } from '@/components/clinical-cases/case-pagination';
import { ExpertIdentity, ExpertProfileButton } from './expert-identity';
import { ExpertFiltersPanel, initialExpertFilters } from './expert-filters';
import { AssignmentHelp } from './assignment-summary';
import type { AssignmentExpert, ExpertSelection } from './assignment.api';

export function SelectExpertsStep({
  experts,
  selected,
  onChange,
  onContinue,
  onRefresh,
}: {
  experts: AssignmentExpert[];
  selected: ExpertSelection[];
  onChange: (selected: ExpertSelection[]) => void;
  onContinue: () => void;
  onRefresh: () => void;
}) {
  const [filters, setFilters] = useState(initialExpertFilters);
  const [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(4);
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const filtered = experts.filter(
    (expert) =>
      !expert.assigned &&
      `${expert.name} ${expert.specialty} ${expert.hospital || ''}`
        .toLowerCase()
        .includes(filters.search.toLowerCase()) &&
      (!filters.specialty || expert.specialty === filters.specialty) &&
      (!filters.profession || expert.profession === filters.profession) &&
      (!filters.country || expert.country === filters.country) &&
      (!filters.online || expert.online) &&
      (!filters.available || expert.available),
  );
  const shown = filtered.slice((page - 1) * pageSize, page * pageSize);
  const toggle = (expert: AssignmentExpert) =>
    onChange(
      selected.some((entry) => entry.expert.id === expert.id)
        ? selected.filter((entry) => entry.expert.id !== expert.id)
        : [...selected, { expert, role: 'expert-reviewer', message: '' }],
    );
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)_16rem]">
      <ExpertFiltersPanel
        value={filters}
        experts={experts}
        onChange={(value) => {
          setFilters(value);
          setPage(1);
        }}
      />
      <section className="min-w-0 space-y-3" aria-label="Available experts">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Available Experts</h2>
            <p className="text-xs text-muted-foreground">
              Showing {filtered.length} experts matching your criteria
            </p>
          </div>
          <div className="flex gap-1">
            <Button
              size="sm"
              variant={view === 'cards' ? 'primary' : 'ghost'}
              aria-pressed={view === 'cards'}
              onClick={() => setView('cards')}
              leftIcon={<LayoutGrid />}
            >
              Cards
            </Button>
            <Button
              size="sm"
              variant={view === 'list' ? 'primary' : 'ghost'}
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
              leftIcon={<List />}
            >
              List
            </Button>
          </div>
        </div>
        <div
          className={
            view === 'list' ? 'divide-y divide-border rounded-lg border border-border' : 'space-y-3'
          }
        >
          {shown.map((expert) => {
            const checked = selected.some((entry) => entry.expert.id === expert.id);
            return (
              <Card
                key={expert.id}
                variant={view === 'list' ? 'ghost' : 'outline'}
                className="flex items-start gap-3 p-3"
              >
                <input
                  type="checkbox"
                  aria-label={`Select ${expert.name}`}
                  className="mt-4 size-4 shrink-0 accent-primary"
                  checked={checked}
                  disabled={!checked && selected.length >= 20}
                  onChange={() => toggle(expert)}
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <ExpertIdentity expert={expert} />
                  {view === 'cards' && (
                    <p className="text-xs text-muted-foreground">
                      {[expert.hospital, expert.country].filter(Boolean).join(' · ') ||
                        'Location not provided'}
                    </p>
                  )}
                  <div className="flex justify-end">
                    <ExpertProfileButton expert={expert} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
        {!shown.length && (
          <EmptyState
            title="No matching experts"
            description="Try clearing your filters or refreshing the workspace expert list."
            action={
              <Button variant="outline" onClick={onRefresh}>
                Refresh experts
              </Button>
            }
          />
        )}
        <CasePagination
          page={page}
          pageSize={pageSize}
          pageSizes={[4, 10, 20]}
          itemLabel="experts"
          total={filtered.length}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </section>
      <aside className="space-y-4 lg:border-l lg:border-border lg:pl-4">
        <Card variant="outline" className="space-y-4 p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Selected Experts ({selected.length})</h3>
            <Button variant="link" size="sm" onClick={() => onChange([])}>
              Clear all
            </Button>
          </div>
          {selected.length ? (
            selected.map(({ expert }) => (
              <div key={expert.id} className="space-y-1">
                <ExpertIdentity expert={expert} />
                <Button variant="link" size="sm" onClick={() => toggle(expert)}>
                  Remove
                </Button>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">Select one or more experts to continue.</p>
          )}
          {selected.length >= 20 && (
            <p className="text-xs text-muted-foreground">Up to 20 experts per request.</p>
          )}
        </Card>
        <AssignmentHelp />
        <Button
          className="w-full"
          disabled={!selected.length}
          onClick={onContinue}
          rightIcon={<ArrowRight />}
        >
          Continue
        </Button>
      </aside>
    </div>
  );
}
