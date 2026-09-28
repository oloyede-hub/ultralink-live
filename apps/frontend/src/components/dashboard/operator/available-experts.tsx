import { useEffect, useState } from 'react';
import { ExpertCard } from '@/components/request-live-expert/request-cards';
import { Button } from '@/components/ui/button';
import { DashboardSection, SectionState, QuietState } from '../dashboard-section';
import type { OperatorSectionProps } from './operator-dashboard.types';
export function AvailableExperts({
  data,
  loading,
  failed,
  retry,
  onRequest,
}: OperatorSectionProps & { onRequest: (expertId?: string) => void }) {
  const items = data?.availableExperts;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const stale = !data || now - new Date(data.generatedAt).getTime() > 90000;
  return (
    <DashboardSection title="Available Experts">
      <SectionState loading={loading} failed={failed || items === null} retry={retry} rows={3}>
        {stale ? (
          <QuietState>
            Availability needs refreshing.
            <Button variant="outline" onClick={retry}>
              Refresh experts
            </Button>
          </QuietState>
        ) : items?.length ? (
          <div className="space-y-3">
            {items.map((expert) => (
              <ExpertCard key={expert.id} expert={expert} onRequest={() => onRequest(expert.id)} />
            ))}
          </div>
        ) : (
          <QuietState>No experts are currently available.</QuietState>
        )}
        <Button variant="link" className="mt-3 h-auto p-0" onClick={() => onRequest()}>
          Browse experts for a case &rarr;
        </Button>
      </SectionState>
    </DashboardSection>
  );
}
