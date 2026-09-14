import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/shared/Card/card';
import { CaseFilterSelect } from '@/components/clinical-cases/case-filters';
import { specialtyLabel } from './expert-identity';
import type { AssignmentExpert } from './assignment.api';

export const initialExpertFilters = {
  search: '',
  specialty: '',
  profession: '',
  country: '',
  online: false,
  available: false,
};
export type ExpertFilters = typeof initialExpertFilters;
export function ExpertFiltersPanel({
  value,
  experts,
  onChange,
}: {
  value: ExpertFilters;
  experts: AssignmentExpert[];
  onChange: (filters: ExpertFilters) => void;
}) {
  const options = (field: 'specialty' | 'profession' | 'country') =>
    [
      ...new Set(
        experts.map((expert) => expert[field]).filter((item): item is string => Boolean(item)),
      ),
    ]
      .sort()
      .map((item): [string, string] => [
        item,
        field === 'specialty' ? specialtyLabel(item) : item.replaceAll('-', ' '),
      ]);
  return (
    <Card variant="outline" className="space-y-5 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Search & Filters</h3>
        <Button variant="link" size="sm" onClick={() => onChange(initialExpertFilters)}>
          Clear all
        </Button>
      </div>
      <Input
        aria-label="Search experts"
        placeholder="Search by name, specialty, or institution..."
        value={value.search}
        onChange={(event) => onChange({ ...value, search: event.target.value })}
      />
      <CaseFilterSelect
        label="Specialty"
        value={value.specialty}
        options={options('specialty')}
        onChange={(specialty) => onChange({ ...value, specialty })}
      />
      <CaseFilterSelect
        label="Professional role"
        value={value.profession}
        options={options('profession')}
        onChange={(profession) => onChange({ ...value, profession })}
      />
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">Availability</legend>
        <Label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={value.online}
            onChange={(event) => onChange({ ...value, online: event.target.checked })}
          />
          Online now
        </Label>
        <Label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={value.available}
            onChange={(event) => onChange({ ...value, available: event.target.checked })}
          />
          Available for collaboration
        </Label>
      </fieldset>
      <CaseFilterSelect
        label="Location"
        value={value.country}
        options={options('country')}
        onChange={(country) => onChange({ ...value, country })}
      />
    </Card>
  );
}
