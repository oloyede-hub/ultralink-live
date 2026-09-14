import { ArrowLeft, ArrowRight, Info, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/shared/Card/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
import { assignmentRoles, type AssignmentRole, type ExpertSelection } from './assignment.api';
import { ExpertIdentity } from './expert-identity';
import { AssignmentSummary } from './assignment-summary';

export function RoleMessageStep({
  selected,
  clinicalCase,
  onChange,
  onBack,
  onContinue,
}: {
  selected: ExpertSelection[];
  clinicalCase: ClinicalCaseRecord;
  onChange: (selected: ExpertSelection[]) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const update = (id: string, patch: Partial<ExpertSelection>) =>
    onChange(selected.map((entry) => (entry.expert.id === id ? { ...entry, ...patch } : entry)));
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <section className="space-y-4">
        <div>
          <h2 className="font-semibold">Set Role and Message</h2>
          <p className="text-sm text-muted-foreground">
            Define the role for each expert and include an optional message.
          </p>
        </div>
        {selected.map((entry) => (
          <Card key={entry.expert.id} variant="outline" className="space-y-4 p-4">
            <div className="flex items-start justify-between gap-2">
              <ExpertIdentity expert={entry.expert} />
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Remove ${entry.expert.name}`}
                className="text-destructive"
                onClick={() =>
                  onChange(selected.filter((item) => item.expert.id !== entry.expert.id))
                }
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`role-${entry.expert.id}`}>
                Role in this case <span className="text-destructive">*</span>
              </Label>
              <Select
                value={entry.role}
                onValueChange={(role) => update(entry.expert.id, { role: role as AssignmentRole })}
              >
                <SelectTrigger id={`role-${entry.expert.id}`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(assignmentRoles).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex gap-2 rounded-lg border border-primary/10 bg-primary/5 p-3 text-xs leading-relaxed text-muted-foreground">
                <Info className="size-4 shrink-0 text-primary" />
                <p>
                  {entry.role === 'expert-reviewer'
                    ? 'Expert reviewers review case details and attachments and contribute their expert opinion.'
                    : 'Consulting experts provide guidance and collaborate on case discussions.'}{' '}
                  Both roles can participate in discussions and be invited to collaboration
                  sessions.
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`message-${entry.expert.id}`}>
                Personal message{' '}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id={`message-${entry.expert.id}`}
                value={entry.message}
                maxLength={500}
                placeholder="Add a personal message to this expert..."
                onChange={(event) => update(entry.expert.id, { message: event.target.value })}
                aria-describedby={`count-${entry.expert.id}`}
              />
              <p
                id={`count-${entry.expert.id}`}
                className="text-right text-xs tabular-nums text-muted-foreground"
              >
                {entry.message.length}/500
              </p>
            </div>
          </Card>
        ))}
        {!selected.length && (
          <p className="text-sm text-muted-foreground">Go back to select at least one expert.</p>
        )}
      </section>
      <aside className="space-y-4">
        <AssignmentSummary clinicalCase={clinicalCase} />
        <Card variant="outline" className="space-y-3 p-4">
          <h3 className="text-sm font-semibold">Experts to be assigned</h3>
          {selected.map((entry) => (
            <div key={entry.expert.id}>
              <p className="text-sm font-medium">{entry.expert.name}</p>
              <p className="text-xs text-primary">{assignmentRoles[entry.role]}</p>
            </div>
          ))}
        </Card>
        <div className="flex justify-between gap-3">
          <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft />}>
            Back
          </Button>
          <Button onClick={onContinue} disabled={!selected.length} rightIcon={<ArrowRight />}>
            Continue
          </Button>
        </div>
      </aside>
    </div>
  );
}
