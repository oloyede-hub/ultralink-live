'use client';

import { Combobox } from './timezone-combobox';
import { SPECIALTIES } from '@/constants/specialties';

interface SpecialtyComboboxProps {
  value?: string;
  onValueChange: (value: string) => void;
}

export function SpecialtyCombobox({ value, onValueChange }: SpecialtyComboboxProps) {
  return (
    <Combobox
      value={value}
      onValueChange={onValueChange}
      options={SPECIALTIES}
      placeholder="Select your specialty"
      searchPlaceholder="Search specialties..."
      emptyMessage="No specialty found."
    />
  );
}
