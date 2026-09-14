'use client';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  caseTabs,
  modalityOptions,
  priorityOptions,
  type CaseFilters,
} from '@/features/clinical-case/case-list.api';
import type { ExpertProfile } from '@/components/request-live-expert/request-live-expert.types';

export function CaseFilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<readonly [string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="min-w-32 space-y-1">
      <Label className="text-xs" htmlFor={`filter-${label}`}>
        {label}
      </Label>
      <Select value={value || 'all'} onValueChange={(next) => onChange(next === 'all' ? '' : next)}>
        <SelectTrigger id={`filter-${label}`} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            All{' '}
            {(
              { Modality: 'modalities', Priority: 'priorities', Status: 'statuses' } as Record<
                string,
                string
              >
            )[label] || label.toLowerCase()}
          </SelectItem>
          {options.map(([id, name]) => (
            <SelectItem key={id} value={id}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function CaseFiltersBar({
  filters,
  experts,
  onChange,
  onClear,
}: {
  filters: CaseFilters;
  experts: ExpertProfile[];
  onChange: (patch: Partial<CaseFilters>) => void;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="min-w-60 flex-1 space-y-1">
        <Label htmlFor="case-search" className="text-xs">
          Search cases
        </Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="case-search"
            className="pl-9"
            value={filters.search}
            placeholder="Search by case title, case ID, patient reference..."
            onChange={(event) => onChange({ search: event.target.value })}
          />
        </div>
      </div>
      <CaseFilterSelect
        label="Modality"
        value={filters.modality}
        options={modalityOptions}
        onChange={(modality) => onChange({ modality })}
      />
      <CaseFilterSelect
        label="Priority"
        value={filters.priority}
        options={priorityOptions}
        onChange={(priority) => onChange({ priority })}
      />
      <CaseFilterSelect
        label="Status"
        value={filters.status}
        options={caseTabs.slice(1, 5)}
        onChange={(status) => onChange({ status })}
      />
      <CaseFilterSelect
        label="Experts"
        value={filters.expertId}
        options={experts.map((expert) => [expert.id, expert.name])}
        onChange={(expertId) => onChange({ expertId })}
      />
      <fieldset className="flex gap-2">
        <legend className="mb-1 text-xs font-medium">Date range (WAT)</legend>
        <Input
          type="date"
          aria-label="Created from"
          value={filters.from}
          max={filters.to || undefined}
          onChange={(event) => onChange({ from: event.target.value })}
          className="w-36"
        />
        <Input
          type="date"
          aria-label="Created through"
          value={filters.to}
          min={filters.from || undefined}
          onChange={(event) => onChange({ to: event.target.value })}
          className="w-36"
        />
      </fieldset>
      <Button variant="link" onClick={onClear} className="px-0">
        Clear filters
      </Button>
    </div>
  );
}
