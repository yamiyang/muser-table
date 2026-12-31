import type { Element, ElementConfig } from 'motmot/core';

export type Row = Record<string, string | number | boolean | null | undefined>;
export interface Cell {
  element: new (config: ElementConfig) => Element;
  config: ElementConfig;
  props: Record<string, unknown>;
}
export interface Column {
  label: string;
  width: number;
  fixed?: boolean | 'left' | 'right';
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  /** Plain cells default to ellipsis. Clip keeps the full run under the column mask. */
  overflow?: 'ellipsis' | 'clip';
  formatter?: (row: Row, index: number) => Cell | string | number | boolean | null | undefined;
  childs?: Columns;
}
export type Columns = Record<string, Column>;
export type TableDataConfig = Columns;
export type TableDataItem = Row;
export type TableDataConfigItem = Column;
export type Direction = 1 | -1 | 0;
export interface Sort {
  key: string;
  direction: Direction;
}
export interface TableConfig {
  stripe?: boolean;
  border?: boolean;
  rowHeight?: number;
  font?: string;
  padding?: number;
  background?: string;
  gridColor?: string;
  foreground?: string;
  activeColor?: string;
}

export function getTableWidth(columns: Columns) {
  return Object.values(columns).reduce((sum, col) => sum + col.width, 0);
}
export function splitTableDataConfig(columns: Columns): [Columns, Columns, Columns] {
  const groups: [Columns, Columns, Columns] = [{}, {}, {}];
  for (const [key, col] of Object.entries(columns)) {
    const index = col.fixed === 'right' ? 2 : col.fixed ? 0 : 1;
    groups[index][key] = col;
  }
  return groups;
}

export function visibleRows(count: number, height: number, rowHeight: number, scrollTop: number) {
  if (!Number.isFinite(rowHeight) || rowHeight <= 0) throw new RangeError('rowHeight must be positive');
  const offset = Math.max(0, Math.min(scrollTop, count * rowHeight - height));
  const start = Math.floor(offset / rowHeight);
  const end = Math.min(count, Math.ceil((offset + height) / rowHeight));
  return { start, end, offset };
}

export function layout(columns: Columns, width: number, scrollLeft = 0) {
  const [left, main, right] = splitTableDataConfig(columns);
  const frozen = getTableWidth(left),
    edge = width - getTableWidth(right);
  const offset = Math.max(0, Math.min(scrollLeft, getTableWidth(main) - edge + frozen));
  function group(cols: Columns, x: number, min: number, max: number) {
    return Object.entries(cols)
      .map(([key, col]) => {
        if (!Number.isFinite(col.width) || col.width <= 0) throw new RangeError('Invalid width for ' + key);
        const entry = { key, col, x, start: Math.max(x, min), end: Math.min(x + col.width, max) };
        x += col.width;
        return entry;
      })
      .filter((cell) => cell.start < cell.end);
  }
  return [
    ...group(left, 0, 0, width),
    ...group(main, frozen - offset, frozen, edge),
    ...group(right, edge, frozen, width),
  ];
}

const collator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' });
export function sortRows<T extends Row>(rows: readonly T[], sort: Sort, locale?: string): readonly T[] {
  const { key, direction } = sort;
  if (!direction) return rows;
  const order = locale ? new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }) : collator;
  return [...rows].sort((a, b) => {
    const av = a[key],
      bv = b[key];
    if (av == null || bv == null) return Number(av == null) - Number(bv == null);
    return (
      direction *
      (typeof av === 'number' && typeof bv === 'number' ? av - bv : order.compare(String(av), String(bv)))
    );
  });
}
