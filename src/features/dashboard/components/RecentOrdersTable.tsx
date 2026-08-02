import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type ColumnDef,
  type SortingState,
  flexRender,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { type Order } from '@/types';
import { mockOrders } from '@/mocks/orders';
import { Badge } from '@/components/common/Badge';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

export function RecentOrdersTable() {
  const [sorting, setSorting] = useState<SortingState>([]);

  const columns = useMemo<ColumnDef<Order>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Order ID',
        cell: ({ getValue }) => (
          <span className="font-mono text-xs text-slate-500 font-medium">
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: 'customerName',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-700 transition-colors"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Customer
            <ArrowUpDown size={12} />
          </button>
        ),
        cell: ({ getValue }) => (
          <span className="text-sm font-medium text-[#0D3791]">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ getValue }) => (
          <span className="text-sm text-slate-600">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'deliveryDate',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 text-xs font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-700 transition-colors"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Delivery Date
            <ArrowUpDown size={12} />
          </button>
        ),
        cell: ({ getValue }) => (
          <span className="text-sm text-slate-600">{formatDate(getValue<string>())}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ getValue }) => {
          const status = getValue<Order['status']>();
          return <Badge variant={status}>{status}</Badge>;
        },
      },
    ],
    []
  );

  const table = useReactTable({
    data: mockOrders,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    initialState: { pagination: { pageSize: 8 } },
  });

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Recent Orders</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {mockOrders.length} total orders
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-slate-100 bg-slate-50/50">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider"
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row, index) => (
              <motion.tr
                key={row.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: index * 0.03 }}
                className="border-b border-slate-50 hover:bg-slate-50/70 transition-colors"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-5 py-3.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/30">
        <p className="text-xs text-slate-400">
          Page {table.getState().pagination.pageIndex + 1} of{' '}
          {table.getPageCount()}
        </p>
        <div className="flex items-center gap-1">
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className={cn(
              'flex items-center justify-center w-7 h-7 rounded-md transition-colors text-slate-500',
              table.getCanPreviousPage()
                ? 'hover:bg-slate-200 hover:text-slate-700'
                : 'opacity-40 cursor-not-allowed'
            )}
          >
            <ChevronLeft size={14} />
          </button>
          {Array.from({ length: table.getPageCount() }, (_, i) => i).map((page) => (
            <button
              key={page}
              onClick={() => table.setPageIndex(page)}
              className={cn(
                'flex items-center justify-center w-7 h-7 rounded-md text-xs font-medium transition-colors',
                table.getState().pagination.pageIndex === page
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-500 hover:bg-slate-200 hover:text-slate-700'
              )}
            >
              {page + 1}
            </button>
          ))}
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className={cn(
              'flex items-center justify-center w-7 h-7 rounded-md transition-colors text-slate-500',
              table.getCanNextPage()
                ? 'hover:bg-slate-200 hover:text-slate-700'
                : 'opacity-40 cursor-not-allowed'
            )}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
