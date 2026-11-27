import type { ReactNode } from 'react'

export interface DynamicColumn<RowT> {
  key: string
  header: string
  render?: (row: RowT) => ReactNode
  className?: string
}

interface Props<RowT> {
  columns: DynamicColumn<RowT>[]
  rows: RowT[]
  rowKey: (row: RowT) => string
  empty?: string
}

export function DynamicTable<RowT>({ columns, rows, rowKey, empty }: Props<RowT>) {
  if (rows.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-navy-200 p-4 text-sm text-navy-500">
        {empty ?? 'Sin datos.'}
      </p>
    )
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-navy-100 text-xs uppercase tracking-wide text-navy-400">
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={`py-2 ${column.className ?? ''}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-navy-50 last:border-0">
              {columns.map((column) => (
                <td key={column.key} className={`py-2 ${column.className ?? ''}`}>
                  {column.render
                    ? column.render(row)
                    : String((row as Record<string, unknown>)[column.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
