# Muser Table

**English** · [简体中文](README_CN.md)　 [![Canvas CI](https://github.com/yamiyang/muser-table/actions/workflows/canvas.yml/badge.svg?branch=master)](https://github.com/yamiyang/muser-table/actions/workflows/canvas.yml)

A virtual Canvas 2D grid with fixed columns, sortable headers and custom cells. In a 400 px viewport, 100,000 rows at 50 px each take eight visible rows at a boundary and nine between boundaries.

[Website](https://yamiyang.github.io/muser/?lang=en)　·　[Guides](https://yamiyang.github.io/muser/?lang=en#/docs)　·　[Components](https://yamiyang.github.io/muser/?lang=en#/components)　·　[Playground](https://yamiyang.github.io/muser/?lang=en#/examples)

[![A sortable table of inventory records](docs/table-en.png)](https://yamiyang.github.io/muser/?lang=en#/examples/table)

## Build locally

This is the **2.0.0-dev.0** source preview. Use Node.js 22 and npm 10. Follow the [workspace setup](https://github.com/yamiyang/muser/blob/master/README.md) to build the three repositories as siblings. From a TypeScript app in the same parent directory, run

```sh
npm install ../muser ../muser-table
```

## Sort from the header

Place two canvases with IDs `head` and `rows` in the page. Click Stock three times to cycle through ascending, descending and original order.

```ts
import { TableElement, TableHeader, sortRows, type Columns } from 'muser-table';

const columns: Columns = {
  sku: { label: 'SKU', width: 160, fixed: 'left' },
  stock: { label: 'Stock', width: 120, sortable: true, align: 'right' },
};
const rows = [{ sku: 'A-01', stock: 12 }, { sku: 'C-09', stock: 6 }];
const header = new TableHeader({
  canvas: document.querySelector<HTMLCanvasElement>('#head')!,
  width: 280, height: 40,
});
const body = new TableElement({
  canvas: document.querySelector<HTMLCanvasElement>('#rows')!,
  width: 280, height: 80,
});

body.init({ data: rows, dataConfig: columns });
header.init({
  config: columns,
  onSort: sort => body.init({
    data: sortRows(rows, sort, 'en'),
    dataConfig: columns,
  }),
});
```

## Connect scrolling

1. Give the body canvas the viewport height. Let the host scroll container represent `rows.length * rowHeight` pixels.
2. Pass `scrollTop` and `scrollLeft` to the body on scroll. Pass the same `scrollLeft` to the header. `body.range` reports the half-open interval `[start, end)` and the clamped pixel offset.
3. Keep selection and edits in the data model. A formatter can return a value or `{ element, config, props }`. Custom cell instances are destroyed as they leave the viewport.

## Behavior and limits

| Area | Contract |
| --- | --- |
| Layout | Positive column widths, fixed row height and a single header level. `fixed` accepts `true`, `'left'` or `'right'`. |
| Sorting | `sortRows` sorts a copy, keeps missing values last and returns the original array for direction 0. A third argument selects the text locale, defaulting to `zh-CN`. |
| Theme | Set `colors` on the header and `config.background`, `gridColor`, `foreground` and `activeColor` on the body. |
| Cost | Virtualization limits painting. Sorting still visits the dataset on the main thread. |

[Column types and layout](src/model.ts) · [Rendering](src/table.ts) · [Viewport tests](https://github.com/yamiyang/muser/blob/master/lab/verify.mjs)
