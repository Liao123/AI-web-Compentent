---
name: chart-example-search
description: Search the shared charts-demo library for implementation techniques for individual ECharts features and CSS dashboard animation effects, especially custom geometry, filtering legends, and orbit effects.
---

读设计稿时，先确定当前需要参考实现的单个特性，直接搜索，例如 `尖锥柱`。候选太多时再增加筛选条件。用 `node "D:/gitlab/东西协作/charts-demo/scripts/search.mjs" --facets` 查看可选值，再组合条件，例如 `--type=柱状图 --shape=尖锥柱 --prefer=渐变填充`。不同维度取交集，同维度以逗号分隔并取并集。`--prefer` 只影响排序，也可直接搜索别名，例如 `三角柱状`。结果为空时可放宽次要条件，保留设计稿明确要求的形状或交互。

用缩略图或预览确认目标特性，定位对应的代码。例如只参考尖锥柱的顶点计算和面绘制。将该方法应用到目标项目，布局、比例、颜色和数据以当前设计稿与项目要求为准。保留图表需要的清理逻辑，例如销毁实例和断开尺寸观察器。

本地没有匹配项时，查询 Apache ECharts 官方案例。特殊效果可以使用已配置的 ISQQW MCP 查找源码。引用实现方法时注明案例来源。
