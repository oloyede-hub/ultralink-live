'use client';

import countries from 'world-countries';

import { Combobox } from './combobox';
import type { ComboboxOption } from './combobox';

interface CountryComboboxProps {
  value?: string;
  onValueChange: (value: string) => void;
}

const COUNTRY_OPTIONS: ComboboxOption[] = countries
  .map((country) => ({
    label: country.name.common,
    value: country.cca2,
  }))
  .sort((a, b) => a.label.localeCompare(b.label));

export function CountryCombobox({ value, onValueChange }: CountryComboboxProps) {
  return (
    <Combobox
      value={value}
      onValueChange={onValueChange}
      options={COUNTRY_OPTIONS}
      placeholder="Select your country"
      searchPlaceholder="Search countries..."
      emptyMessage="No country found."
    />
  );
}
