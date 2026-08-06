'use client';

import { Controller, useFormContext } from 'react-hook-form';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ProfessionCombobox } from '@/components/ui/profession-combobox';
import { SpecialtyCombobox } from '@/components/ui/specialty-combobox';

import type { CompleteProfileSchema } from '@/features/profile/schema/complete-profile.schema';

export function ProfessionalForm() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<CompleteProfileSchema>();

  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="professionalTitle">Professional Title</Label>

          <Input
            id="professionalTitle"
            placeholder="Dr., Prof., Mr., Mrs..."
            className="focus-field"
            {...register('professionalTitle')}
          />

          {errors.professionalTitle && (
            <p className="text-sm text-destructive">{errors.professionalTitle.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="profession">Profession</Label>

          <Controller
            name="profession"
            control={control}
            render={({ field }) => (
              <ProfessionCombobox value={field.value ?? ''} onValueChange={field.onChange} />
            )}
          />

          {errors.profession && (
            <p className="text-sm text-destructive">{errors.profession.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="specialty">Specialty</Label>

        <Controller
          name="specialty"
          control={control}
          render={({ field }) => (
            <SpecialtyCombobox value={field.value ?? ''} onValueChange={field.onChange} />
          )}
        />

        {errors.specialty && <p className="text-sm text-destructive">{errors.specialty.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="licenseNumber">
          License Number <span className="text-muted-foreground">(Optional)</span>
        </Label>

        <Input
          id="licenseNumber"
          placeholder="Enter your license number"
          className="focus-field"
          {...register('licenseNumber')}
        />

        {errors.licenseNumber && (
          <p className="text-sm text-destructive">{errors.licenseNumber.message}</p>
        )}
      </div>
    </div>
  );
}
