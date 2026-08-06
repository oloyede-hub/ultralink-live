'use client';

import { timeZonesNames } from '@vvo/tzdb';
import { Combobox, ComboboxOption } from './combobox';

interface TimezoneComboboxProps {
  value?: string;
  onValueChange: (value: string) => void;
}

const TIMEZONE_OPTIONS: ComboboxOption[] = timeZonesNames
  .map((timezone) => ({
    label: timezone,
    value: timezone,
  }))
  .sort((a, b) => a.label.localeCompare(b.label));

export function TimezoneCombobox({ value, onValueChange }: TimezoneComboboxProps) {
  return (
    <Combobox
      value={value}
      onValueChange={onValueChange}
      options={TIMEZONE_OPTIONS}
      placeholder="Select your timezone"
      searchPlaceholder="Search timezones..."
      emptyMessage="No timezone found."
    />
  );
}
