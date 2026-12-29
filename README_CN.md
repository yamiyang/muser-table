# Muser Table

[English](README.md) · **简体中文**　 [![Canvas CI](https://github.com/yamiyang/muser-table/actions/workflows/canvas.yml/badge.svg?branch=master)](https://github.com/yamiyang/muser-table/actions/workflows/canvas.yml)

支持固定列、排序和自定义单元格的 Canvas 2D 虚拟表格。给 10 万行数据设置 50 像素行高，在 400 像素视口内，对齐时绘制 8 行，滚动到两行之间时最多绘制 9 行。

[官网](https://yamiyang.github.io/muser/?lang=zh)　·　[开发文档](https://yamiyang.github.io/muser/?lang=zh#/docs)　·　[组件库](https://yamiyang.github.io/muser/?lang=zh#/components)　·　[在线示例](https://yamiyang.github.io/muser/?lang=zh#/examples)

[![可排序的库存表格](docs/table-zh.png)](https://yamiyang.github.io/muser/?lang=zh#/examples/table)

## 本地构建

当前为 **2.0.0-dev.0** 源码预览版。使用 Node.js 22 和 npm 10，先按[工作区说明](https://github.com/yamiyang/muser/blob/master/README_CN.md)构建三个同级仓库。在同级 TypeScript 应用中执行以下命令。

```sh
npm install ../muser ../muser-table
```

## 点击表头排序

在页面放入 ID 为 `head` 和 `rows` 的两个画布。连续点击三次「库存」，依次查看升序、降序和原始顺序。

```ts
import { TableElement, TableHeader, sortRows, type Columns } from 'muser-table';

const columns: Columns = {
  sku: { label: 'SKU', width: 160, fixed: 'left' },
  stock: { label: '库存', width: 120, sortable: true, align: 'right' },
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
    data: sortRows(rows, sort, 'zh-CN'),
    dataConfig: columns,
  }),
});
```

## 接入滚动

1. 表体画布高度设为视口高度。宿主滚动容器的内容高度设为 `rows.length * rowHeight`。
2. 滚动时把 `scrollTop` 和 `scrollLeft` 交给表体，给表头传入相同的 `scrollLeft`。`body.range` 返回左闭右开的可见区间 `[start, end)` 和限制在有效范围内的像素偏移量。
3. 在数据模型中保留勾选和编辑状态。格式化函数可以返回值或 `{ element, config, props }`。自定义单元格离开视口时，组件实例会被销毁。

## 行为与边界

| 模块 | 约定 |
| --- | --- |
| 布局 | 列宽为正数，固定行高，单层表头。`fixed` 可传 `true`、`'left'` 或 `'right'`。 |
| 排序 | `sortRows` 排序时创建副本，空值排在最后，方向 0 返回原数组。第三个参数指定文字排序语言，默认 `zh-CN`。 |
| 主题 | 表头设置 `colors`，表体在 `config` 中设置 `background`、`gridColor`、`foreground` 和 `activeColor`。 |
| 性能 | 虚拟化限制了绘制行数。排序仍在主线程处理数据集。 |

[列类型与布局](src/model.ts) · [绘制逻辑](src/table.ts) · [视口测试](https://github.com/yamiyang/muser/blob/master/lab/verify.mjs)
