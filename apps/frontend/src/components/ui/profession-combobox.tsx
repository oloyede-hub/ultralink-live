'use client';

import { Combobox } from './combobox';
import { PROFESSIONS } from '@/constants/professions';

interface ProfessionComboboxProps {
  value?: string;
  onValueChange: (value: string) => void;
}

export function ProfessionCombobox({ value, onValueChange }: ProfessionComboboxProps) {
  return (
    <Combobox
      value={value}
      onValueChange={onValueChange}
      options={PROFESSIONS}
      placeholder="Select your profession"
      searchPlaceholder="Search professions..."
      emptyMessage="No profession found."
    />
  );
}
