'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ProfessionCombobox } from '@/components/ui/profession-combobox';
import { SpecialtyCombobox } from '@/components/ui/specialty-combobox';
import React from 'react';

export function ProfessionalForm() {
  const [profession, setProfession] = React.useState<string | undefined>(undefined);
  const [specialty, setSpecialty] = React.useState<string | undefined>(undefined);
  return (
    <form className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="professionalTitle">Professional Title</Label>

          <Input
            id="professionalTitle"
            placeholder="Dr., Prof., Mr., Mrs..."
            className="focus-field"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="profession">Profession</Label>

          <Input id="profession" placeholder="Radiographer" className="focus-field" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="specialty">Specialty</Label>

        <Input id="specialty" placeholder="Diagnostic Radiography" className="focus-field" />

        <SpecialtyCombobox value={specialty} onValueChange={setSpecialty} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="license">
          License Number <span className="text-muted-foreground">(Optional)</span>
        </Label>

        <ProfessionCombobox value={profession} onValueChange={setProfession} />
      </div>
    </form>
  );
}
