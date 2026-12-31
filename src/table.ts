import { brushLabel } from 'motmot-text';
import { Brush, Element, useElement } from 'motmot/core';
import { Columns, Row, TableConfig, Sort, Direction, visibleRows, layout } from './model';

type Field = ReturnType<typeof layout>[number];
function clip(b: Brush, field: Field, top: number, height: number, pr: number, draw: () => void) {
  const ctx = b.ctx;
  ctx.save();
  try {
    ctx.beginPath();
    ctx.rect(field.start * pr, top * pr, (field.end - field.start) * pr, height * pr);
    ctx.clip();
    draw();
  } finally {
    ctx.restore();
  }
}
// Anchor to the whole column so horizontal scrolling clips rather than reflows the label.
function labelBox(field: Field, padding: number, y: number, header = false): [number, number, number?] {
  const { x, col } = field;
  const left = x + padding;
  const right = x + col.width - (header && col.sortable ? 25 : padding);
  const anchor = col.align === 'right' ? right : col.align === 'center' ? (left + right) / 2 : left;
  return [anchor, y, !header && col.overflow === 'clip' ? undefined : right - left];
}

export interface HeaderProps {
  colors?: { background?: string; text?: string; accent?: string; line?: string };
  config: Columns;
  scrollLeft?: number;
  sort?: Sort;
  onSort?: (sort: Sort) => void;
  onIncreaseSort?: (key: string) => void;
  onDecreaseSort?: (key: string) => void;
  onCancel?: () => void;
}
export class TableHeader extends Element<HeaderProps> {
  state: { sort: Sort } = { sort: { key: '', direction: 0 } };
  private field(x: number) {
    return layout(this.props.config, this.config.width, this.props.scrollLeft).find(
      (item) => x >= item.start && x < item.end
    );
  }
  created() {
    this.addEventListener('mousemove', ({ x }) =>
      this.changeCursor(this.field(x)?.col.sortable ? 'pointer' : 'default')
    );
    this.addEventListener('click', ({ x }) => {
      const field = this.field(x);
      if (!field?.col.sortable) return;
      const sort = this.props.sort ?? this.state.sort;
      const dir = sort.key === field.key ? sort.direction : 0;
      this.handleSort(field.key, dir === 0 ? 1 : dir === 1 ? -1 : 0);
    });
  }
  handleSort(key: string, direction: Direction) {
    const sort = { key, direction };
    if (!this.props.sort) void this.setState({ sort });
    this.props.onSort?.(sort);
    if (direction === 1) this.props.onIncreaseSort?.(key);
    else if (direction === -1) this.props.onDecreaseSort?.(key);
    else this.props.onCancel?.();
  }
  render() {
    return (b: Brush) => {
      const { width, height } = this.config;
      const { config, scrollLeft, colors = {} } = this.props;
      const sort = this.props.sort ?? this.state.sort;
      b.rect([0, 0, width, height], { fillStyle: colors.background ?? '#f4f7f6' });
      for (const field of layout(config, width, scrollLeft)) {
        const { key, col, x } = field;
        clip(b, field, 0, height, this.PR, () => {
          const mid = height / 2,
            active = key === sort.key ? sort.direction : 0;
          const ink = active ? colors.accent ?? '#096950' : colors.text ?? '#60716c';
          brushLabel(b, this.PR, col.label, labelBox(field, 16, mid, true), {
            textBaseline: 'middle',
            textAlign: col.align ?? 'left',
            font: '600 12pr system-ui, sans-serif',
            fillStyle: ink,
          });
          if (col.sortable) {
            const cx = x + col.width - 15;
            for (const sign of [-1, 1]) {
              b.poly(
                [
                  [cx - 3, mid + sign * 1.5],
                  [cx + 3, mid + sign * 1.5],
                  [cx, mid + sign * 5.5],
                ],
                { fillStyle: active === -sign ? ink : '#adbbb6' }
              );
            }
          }
        });
      }
      b.rect([0, height - 1, width, 1], { fillStyle: colors.line ?? '#dfe6e3' });
    };
  }
}

export interface TableProps {
  data: readonly Row[];
  dataConfig: Columns;
  config?: TableConfig;
  scrollTop?: number;
  scrollLeft?: number;
  activate?: number;
  onActivate?: (index: number) => void;
  onRowClick?: (row: Row, index: number) => void;
}
export class TableElement extends Element<TableProps> {
  state = { hover: -1 };
  get range() {
    return visibleRows(
      this.props.data.length,
      this.config.height,
      this.props.config?.rowHeight ?? 40,
      this.props.scrollTop ?? 0
    );
  }
  private index(y: number) {
    return Math.floor((y + this.range.offset) / (this.props.config?.rowHeight ?? 40));
  }
  created() {
    const leave = () => {
      void this.setState({ hover: -1 });
    };
    this.addEventListener('out', leave);
    this.addEventListener('mouseleave', leave);
    this.addEventListener('mousemove', ({ y }) => {
      const i = this.index(y);
      if (i === this.state.hover) return;
      if (!this.props.data[i]) return leave();
      void this.setState({ hover: i });
      this.props.onActivate?.(i);
    });
    this.addEventListener('click', ({ y }) => {
      const i = this.index(y),
        row = this.props.data[i];
      if (row) this.props.onRowClick?.(row, i);
    });
  }
  render() {
    return (b: Brush) => {
      const { width, height } = this.config;
      const { data, dataConfig, config = {}, scrollLeft, activate } = this.props;
      const { rowHeight: h = 40, padding = 16 } = config;
      const { start, end, offset } = this.range;
      const columns = layout(dataConfig, width, scrollLeft);
      const live = new Set<string>();
      b.rect([0, 0, width, height], { fillStyle: config.background ?? '#fff' });
      for (let i = start; i < end; i++) {
        const top = i * h - offset,
          row = data[i],
          active = activate === i || this.state.hover === i;
        if (active || (config.stripe && i % 2))
          b.rect([0, top, width, h], { fillStyle: active ? config.activeColor ?? '#edf7f2' : '#f8faf9' });
        for (const field of columns) {
          const { key, col } = field;
          const value = col.formatter ? col.formatter(row, i) : row[key];
          clip(b, field, top, h, this.PR, () => {
            if (value && typeof value === 'object') {
              const id = key + ':' + i;
              live.add(id);
              const cell = useElement(value.element, { ...value.config, key: id });
              cell({ activate: active, ...value.props }).paste({
                x: field.x + padding,
                y: top + (h - (value.config.height ?? h)) / 2,
              });
            } else {
              brushLabel(b, this.PR, String(value ?? ''), labelBox(field, padding, top + h / 2), {
                textBaseline: 'middle',
                textAlign: col.align ?? 'left',
                font: config.font ?? '13pr system-ui, sans-serif',
                fillStyle: config.foreground ?? '#24342e',
              });
            }
          });
          if (config.border) b.rect([field.end - 1, top, 1, h], { fillStyle: config.gridColor ?? '#e5ebe8' });
        }
        b.rect([0, top + h - 1, width, 1], { fillStyle: config.gridColor ?? '#e8edea' });
      }
      // Keep custom cell instances bounded by the viewport.
      for (const key of Object.keys(this.childMap))
        if (!live.has(key)) {
          this.childMap[key].destroy();
          delete this.childMap[key];
        }
    };
  }
}
