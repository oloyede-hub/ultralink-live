'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function SearchBar() {
  return (
    <div className="hidden w-80 lg:block">
      <Input placeholder="Search experts, sessions..." leftIcon={<Search className="size-4" />} />
    </div>
  );
}
