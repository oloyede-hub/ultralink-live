import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { useUpdatePreferences } from '@/features/profile/hooks/useUpdatePreferences';

export function CalendarPreferences() {
  const profile = useProfile(),
    update = useUpdatePreferences();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full">
          Notification Settings
        </Button>
      </PopoverTrigger>
      <PopoverContent className="space-y-3" align="end">
        <h3 className="text-sm font-semibold">Your notification preferences</h3>
        {profile.isPending ? (
          <p className="text-sm">Loading preferences...</p>
        ) : profile.isError ? (
          <Button variant="link" onClick={() => void profile.refetch()}>
            Retry loading preferences
          </Button>
        ) : (
          <>
            {(['emailNotifications', 'desktopNotifications'] as const).map((key) => (
              <label key={key} className="flex items-center justify-between gap-3 text-sm">
                {key === 'emailNotifications' ? 'Email notifications' : 'Desktop notifications'}
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={profile.data[key]}
                  disabled={update.isPending}
                  onChange={(e) => update.mutate({ [key]: e.target.checked })}
                />
              </label>
            ))}
            {update.isError && (
              <p role="alert" className="text-xs text-destructive">
                Unable to save preferences. Please try again.
              </p>
            )}
            {update.isSuccess && (
              <p role="status" className="text-xs text-success">
                Preferences saved.
              </p>
            )}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
