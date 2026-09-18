import { useSchedulingFlow } from '@/features/live-collaboration/hooks/use-scheduling-flow';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Card } from '@/components/shared/Card/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CaseSummary } from '@/components/request-live-expert/request-cards';
import type { ClinicalCaseRecord } from '@/features/clinical-case/cases.api';
export function ScheduleChooseStep({
  flow,
  clinicalCase,
  caseId,
}: {
  flow: ReturnType<typeof useSchedulingFlow>;
  clinicalCase: ClinicalCaseRecord;
  caseId: string;
}) {
  const {
    workspaceId,
    step,
    setStep,
    setMode,
    setExpertId,
    setStartsAt,
    resetSubmission,
    experts,
    assigned,
    selectedMode,
    selectedExpert,
  } = flow;
  const caseUrl = `/dashboard/cases/${caseId}?workspace=${workspaceId}`;
  return (
    <>
      {step === 'choose' && (
        <div className="flex min-h-130 flex-col gap-6">
          <CaseSummary clinicalCase={clinicalCase} />
          <fieldset className="mt-2 space-y-3">
            <legend className="sr-only">Choose a collaborator</legend>
            <label className={`block ${assigned.length ? 'cursor-pointer' : 'opacity-60'}`}>
              <Card variant="outline" className="flex items-center gap-4 p-5">
                <input
                  type="radio"
                  name="collaborator"
                  value="assigned"
                  className="size-5 accent-primary"
                  checked={selectedMode === 'assigned'}
                  disabled={!assigned.length}
                  onChange={() => {
                    setMode('assigned');
                    setExpertId('');
                    setStartsAt('');
                    resetSubmission();
                  }}
                />
                <span>
                  <span className="block text-sm font-semibold">Use an assigned expert</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {assigned.length
                      ? `${assigned[0].name} (Assigned)`
                      : 'No expert is assigned to this case yet.'}
                  </span>
                </span>
              </Card>
            </label>
            <label className="block cursor-pointer">
              <Card variant="outline" className="flex items-center gap-4 p-5">
                <input
                  type="radio"
                  name="collaborator"
                  value="other"
                  className="size-5 accent-primary"
                  checked={selectedMode === 'other'}
                  onChange={() => {
                    setMode('other');
                    setExpertId('');
                    setStartsAt('');
                    resetSubmission();
                  }}
                />
                <span>
                  <span className="block text-sm font-semibold">Find another expert</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    Find online experts across the platform
                  </span>
                </span>
              </Card>
            </label>
            {selectedMode === 'assigned' && assigned.length > 1 && (
              <div className="space-y-2">
                <Label htmlFor="assigned-expert">Assigned expert</Label>
                <Select
                  value={selectedExpert?.id}
                  onValueChange={(value) => {
                    setExpertId(value);
                    setStartsAt('');
                    resetSubmission();
                  }}
                >
                  <SelectTrigger id="assigned-expert">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {assigned.map((expert) => (
                      <SelectItem key={expert.id} value={expert.id}>
                        {expert.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </fieldset>
          <div className="mt-auto flex justify-between gap-3 pt-10">
            <Button asChild variant="outline">
              <Link href={caseUrl}>Cancel</Link>
            </Button>
            <Button
              rightIcon={<ArrowRight />}
              disabled={selectedMode === 'assigned' && !selectedExpert}
              onClick={() => setStep(selectedMode === 'assigned' ? 'date' : 'experts')}
            >
              Continue
            </Button>
          </div>
          {!experts.data?.length && (
            <p className="text-sm text-muted-foreground">
              No online experts were found. Open the expert search to check again.
            </p>
          )}
        </div>
      )}
    </>
  );
}
