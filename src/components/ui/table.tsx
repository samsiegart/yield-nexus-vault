import * as React from 'react';

import { cn } from '@/lib/utils';

type TableVariant = 'default' | 'lined';

const TableVariantContext = React.createContext<TableVariant>('default');

const useTableVariant = () => React.useContext(TableVariantContext);

interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  variant?: TableVariant;
}

const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className, variant = 'default', ...props }, ref) => (
    <TableVariantContext.Provider value={variant}>
      <div className="relative w-full overflow-auto">
        <table
          ref={ref}
          className={cn(
            'w-full caption-bottom text-sm text-table-text',
            variant === 'lined'
              ? 'border-collapse'
              : 'border-separate border-spacing-y-2 border-spacing-x-0',
            className,
          )}
          {...props}
        />
      </div>
    </TableVariantContext.Provider>
  ),
);
Table.displayName = 'Table';

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => {
  const variant = useTableVariant();

  return (
    <thead
      ref={ref}
      className={cn(
        variant === 'lined'
          ? '[&_tr]:border-b [&_tr]:border-divider [&_tr:first-child]:border-t-0'
          : '[&_tr]:border-b',
        className,
      )}
      {...props}
    />
  );
});
TableHeader.displayName = 'TableHeader';

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => {
  const variant = useTableVariant();

  return (
    <tbody
      ref={ref}
      className={cn(
        variant === 'lined' ? undefined : '[&_tr:last-child]:border-0',
        className,
      )}
      {...props}
    />
  );
});
TableBody.displayName = 'TableBody';

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn(
      'border-t bg-muted/50 font-medium [&>tr]:last:border-b-0',
      className,
    )}
    {...props}
  />
));
TableFooter.displayName = 'TableFooter';

interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  selected?: boolean;
}

const TableRow = React.forwardRef<HTMLTableRowElement, TableRowProps>(
  ({ className, selected, ...props }, ref) => {
    const variant = useTableVariant();
    const isLined = variant === 'lined';

    return (
      <tr
        ref={ref}
        className={cn(
          'transition-colors',
          isLined
            ? 'border-t border-divider [&_td]:rounded-none'
            : 'data-[state=selected]:bg-muted [&_td:first-child]:rounded-l-xl [&_td:last-child]:rounded-r-xl',
          selected && !isLined
            ? '[&_td]:bg-table-row-selected-bg [&_td]:border-table-row-selected-border [&_td]:border-t [&_td]:border-b [&_td:first-child]:border-l [&_td:last-child]:border-r [&_td:not(:first-child)]:border-l-0 [&_td:not(:last-child)]:border-r-0'
            : undefined,
          !selected && !isLined ? '[&:nth-child(even)]:bg-page-bg' : undefined,
          selected && isLined ? 'bg-table-row-selected-bg' : undefined,
          className,
        )}
        {...props}
      />
    );
  },
);
TableRow.displayName = 'TableRow';

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => {
  const variant = useTableVariant();
  return (
    <th
      ref={ref}
      className={cn(
        'py-2 px-4 text-left align-middle font-medium text-white [&:has([role=checkbox])]:pr-0',
        variant === 'lined'
          ? 'border-b border-divider first:pl-0'
          : 'border-b-2 border-borderCard',
        className,
      )}
      {...props}
    />
  );
});
TableHead.displayName = 'TableHead';

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => {
  const variant = useTableVariant();
  return (
    <td
      ref={ref}
      className={cn(
        'py-2 px-4 align-middle [&:has([role=checkbox])]:pr-0',
        variant === 'lined' ? 'first:pl-0' : undefined,
        className,
      )}
      {...props}
    />
  );
});
TableCell.displayName = 'TableCell';

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn('mt-4 text-sm text-muted-foreground', className)}
    {...props}
  />
));
TableCaption.displayName = 'TableCaption';

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
