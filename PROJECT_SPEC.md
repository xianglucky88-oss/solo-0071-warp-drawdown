# 经纬图房产品规格

给定经线穿综、每纬提综和纱色，解算实际纱线交错，检查经纬浮长并交付织造图与预览。

浏览器入口为 `web/app.js`，负责绑定交互和更新结果。`loom/` 按各自业务职责组织计算模块。`server/` 只提供构建后的静态文件。`tools/build.js` 将可发布文件写入 `dist/`。用户导入的数据由浏览器处理。

## 工作流

| 操作 | 结果 | 边界行为 | 单独执行的流程检查 |
| --- | --- | --- | --- |
| 读入织稿 | 解析穿综和逐纬提综，统计每综的经纱量 | 重复提综及越界综号无法计算 | `node tools/preview-check.js draft` |
| 查看交织线 | 解算可见纱线，再读回选中格的行列和纱色 | 错误综框会把可见纱线换成另一方向 | `node tools/preview-check.js interlace` |
| 扫描重复织样的浮纱 | 铺开织样再沿经纬查找连续浮段 | 逐砖扫描将漏掉跨重复边界的浮段 | `node tools/preview-check.js floats` |
| 翻面校样 | 按反面坐标与上下纱重算组织 | 只更换底色会错误保留正面的上纱 | `node tools/preview-check.js reverse` |
| 输出图样和织稿 | 导出当前织稿或绘成带浮纱标记的矢量图 | 标记切换改变 SVG，织稿仍可重读 | `node tools/preview-check.js export` |

可运行 `node tools/preview-check.js` 一次检查上表全部操作。数据合同和显示限制见 `README.md`。
