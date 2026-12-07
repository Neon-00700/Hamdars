import type { ReactNode } from 'react';
import { cn } from './cn';
import { EmptyState } from './EmptyState';
import { Inbox } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** نسخه ساده برای برچسب کارت موبایل */
  mobileLabel?: (row: T) => string;
  align?: 'start' | 'end' | 'center';
  width?: string;
  hideOnMobile?: boolean;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  emptyTitle = 'موردی یافت نشد',
  emptyDescription,
  emptyAction,
  stackOnMobile = true,
  className,
  rowClassName,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  stackOnMobile?: boolean;
  className?: string;
  rowClassName?: (row: T) => string | undefined;
}) {
  if (!rows.length) {
    return (
      <EmptyState
        icon={<Inbox size={26} />}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="table-wrap">
      <table className={cn('dt', stackOnMobile && 'dt--stack', className)}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} style={{ width: column.width, textAlign: column.align }}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className={cn(rowClassName?.(row), onRowClick && 'is-clickable')}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              style={onRowClick ? { cursor: 'pointer' } : undefined}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  data-label={column.header}
                  style={{ textAlign: column.align }}
                  className={cn(column.hideOnMobile && 'hide-mobile')}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
