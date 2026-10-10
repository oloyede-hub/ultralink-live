import Link from 'next/link';
import { Button } from '@/components/ui/button';
export function CalendarPreferences() {
  return (
    <Button variant="outline" size="sm" className="w-full" asChild>
      <Link href="/profile?tab=notifications">Notification Settings</Link>
    </Button>
  );
}
