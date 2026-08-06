'use client';

import { Controller, useFormContext } from 'react-hook-form';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CountryCombobox } from '@/components/ui/country-combobox';
import { TimezoneCombobox } from '@/components/ui/timezone-combobox';

import type { CompleteProfileSchema } from '@/features/profile/schema/complete-profile.schema';

export function OrganizationForm() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<CompleteProfileSchema>();

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Label htmlFor="hospital">Hospital / Organization</Label>

        <Input
          id="hospital"
          placeholder="Usmanu Danfodiyo University Teaching Hospital"
          className="focus-field"
          {...register('hospital')}
        />

        {errors.hospital && <p className="text-sm text-destructive">{errors.hospital.message}</p>}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="department">Department</Label>

          <Input
            id="department"
            placeholder="Radiology"
            className="focus-field"
            {...register('department')}
          />

          {errors.department && (
            <p className="text-sm text-destructive">{errors.department.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Country</Label>

          <Controller
            name="country"
            control={control}
            render={({ field }) => (
              <CountryCombobox value={field.value ?? ''} onValueChange={field.onChange} />
            )}
          />

          {errors.country && <p className="text-sm text-destructive">{errors.country.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Timezone</Label>

        <Controller
          name="timezone"
          control={control}
          render={({ field }) => (
            <TimezoneCombobox value={field.value ?? ''} onValueChange={field.onChange} />
          )}
        />

        {errors.timezone && <p className="text-sm text-destructive">{errors.timezone.message}</p>}
      </div>
    </div>
  );
}
