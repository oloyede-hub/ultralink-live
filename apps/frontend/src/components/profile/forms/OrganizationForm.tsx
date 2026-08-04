'use client';

import { useState } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CountryCombobox } from '@/components/ui/country-combobox';
import { TimezoneCombobox } from '@/components/ui/timezone-combobox';

export function OrganizationForm() {
  const [country, setCountry] = useState('');
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

  return (
    <form className="space-y-8">
      <div className="space-y-2">
        <Label htmlFor="hospital">Hospital / Organization</Label>

        <Input id="hospital" placeholder="Usmanu Danfodiyo University Teaching Hospital" />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="department">Department</Label>

          <Input id="department" placeholder="Radiology" />
        </div>

        <div className="space-y-2">
          <Label>Country</Label>

          <CountryCombobox value={country} onValueChange={setCountry} />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Timezone</Label>

        <TimezoneCombobox value={timezone} onValueChange={setTimezone} />
      </div>
    </form>
  );
}
