import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function CasePagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
  disabled = false,
  pageSizes = [10, 20, 50],
  itemLabel = 'cases',
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (pageSize: number) => void;
  disabled?: boolean;
  pageSizes?: number[];
  itemLabel?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pt-4 text-sm text-muted-foreground">
      <p>
        Showing {total ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)} of{' '}
        {total} {itemLabel}
      </p>
      <nav aria-label={`${itemLabel} pages`} className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          aria-label="Previous page"
          disabled={disabled || page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ArrowLeft className="size-4" />
        </Button>
        {Array.from({ length: Math.min(5, pages) }, (_, index) => first + index).map((number) => (
          <Button
            key={number}
            size="sm"
            variant={page === number ? 'primary' : 'ghost'}
            aria-current={page === number ? 'page' : undefined}
            disabled={disabled}
            onClick={() => onPage(number)}
          >
            {number}
          </Button>
        ))}
        <Button
          variant="outline"
          size="sm"
          aria-label="Next page"
          disabled={disabled || page >= pages}
          onClick={() => onPage(page + 1)}
        >
          <ArrowRight className="size-4" />
        </Button>
      </nav>
      <Select value={String(pageSize)} onValueChange={(value) => onPageSize(Number(value))}>
        <SelectTrigger aria-label={`${itemLabel} per page`} className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {pageSizes.map((size) => (
            <SelectItem key={size} value={String(size)}>
              {size} / page
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
