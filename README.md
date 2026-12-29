# muser-table

与 muser 并排放置，先在核心目录执行 `npm ci && npm run build`，再在此目录执行同样命令。Canvas 高度使用可视区域高度，滚动容器负责提供 scrollTop。表头和表体可以分别绑定两个画布。

```ts
import { TableElement, TableHeader, sortRows } from 'muser-table';
const fields = {sku:{label:'SKU',width:140,fixed:true},qty:{label:'库存',width:120,sortable:true}};
const rows = [{sku:'A',qty:12},{sku:'B',qty:6}];
const body = new TableElement({canvas:document.querySelector<HTMLCanvasElement>('#rows')!, width:260,height:120});
const header = new TableHeader({canvas:document.querySelector<HTMLCanvasElement>('#head')!,width:260,height:40});
body.init({data:rows,dataConfig:fields});
header.init({config:fields,onSort:sort=>body.init({data:sortRows(rows,sort),dataConfig:fields})});
```

列配置可使用 fixed、align、sortable、formatter。formatter(row,index) 返回值或含 element、config、props 的自定义组件描述。滚出可视区的自定义组件会被销毁，持久选择状态应保存在数据模型中。表头支持 onSort 与原有 onIncreaseSort、onDecreaseSort、onCancel 回调。滚动时请同步传入表头与表体的 scrollLeft。固定行高，单层表头。

getTableWidth 计算总宽，splitTableDataConfig 将列分成左、中、右三个区域。sortRows 返回排序副本，方向 0 恢复源顺序。可通过 table.range 获得从 start 到 end 的可视范围，end 不包含在内。
