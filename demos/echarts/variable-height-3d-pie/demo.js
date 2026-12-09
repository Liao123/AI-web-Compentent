import { init, use } from 'echarts/core';
import { CustomChart } from 'echarts/charts';
import { TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

use([CustomChart, TooltipComponent, SVGRenderer]);

const palette = [
  { name: '招聘中', count: 577, angleShare: 0.39, height: 29, dot: '#52c8ff', topColor: '#009fe8', light: '#a9e5ff', sideLight: '#3289b5', dark: '#105881' },
  { name: '已下架', count: 247, angleShare: 0.22, height: 12, dot: '#ffc400', light: '#ffe27d', dark: '#ad7500' },
  { name: '待审核', count: 176, angleShare: 0.39, height: 12, dot: '#ff5057', light: '#ff9292', dark: '#a9272e' },
];

export default function mount(host) {
  const chart = init(host, null, { renderer: 'svg' });
  function arc(start, end, point) {
    const steps = Math.max(1, Math.ceil((end - start) / (Math.PI / 48)));
    return Array.from({ length: steps + 1 }, (_, i) => point(start + (end - start) * i / steps));
  }

  function opaqueGradient(from, to, horizontal = false) {
    return {
      type: 'linear', x: 0, y: 0, x2: 1, y2: horizontal ? 0 : 1,
      colorStops: [{ offset: 0, color: from }, { offset: 1, color: to }],
    };
  }

  function draw() {
    if (!chart) return;
    const visible = palette.filter(item => item.count > 0);
    const total = visible.reduce((sum, item) => sum + Number(item.count), 0);
    // 设计稿的扇区角度和百分比独立设置，复刻原稿的视觉比例。

    let start = -Math.PI / 2;
    const slices = visible.map(item => {
      const ratio = Number(item.count) / total;
      const sweep = item.angleShare;
      const end = start + sweep * 2 * Math.PI;
      const slice = { ...item, start, end, percent: `${Number((ratio * 100).toFixed(1))}%` };
      start = end;
      return slice;
    });
    const scale = Math.min(chart.getWidth() / 320, chart.getHeight() / 190);
    const rx = 86 * scale;
    const ry = 40 * scale;
    // 以最高扇区和底部前沿为基准，居中整个饼图。
    const baseY = chart.getHeight() / 2 + Math.max(...visible.map(item => item.height)) * scale / 2;
    const cx = chart.getWidth() / 2;
    const point = (angle, y) => [cx + rx * Math.cos(angle), y + ry * Math.sin(angle)];
    chart.dispatchAction({ type: 'hideTip' });
    chart.setOption({
      animation: false,
      tooltip: {
        trigger: 'item', confine: true, renderMode: 'richText', hideDelay: 0,
        backgroundColor: '#071d33', borderColor: '#45c8ff',
        textStyle: { color: '#eaf8ff', fontSize: 14 },
        formatter: ({ dataIndex }) => {
          const item = slices[dataIndex];
          return item ? `${item.name}\n${Number(item.count)}个 · ${item.percent}` : '';
        },
      },
      series: [{
        type: 'custom', coordinateSystem: 'none',
        data: slices.map(item => ({ name: item.name, value: item.count })),
        renderItem: ({ dataIndex }) => {
          const item = slices[dataIndex];
          const topY = baseY - item.height * scale;
          const topPoint = angle => point(angle, topY);
          const basePoint = angle => point(angle, baseY);
          const children = [];
          const sideFill = opaqueGradient(item.dark, item.sideLight ?? item.dot, true);
          // 高扇区与较低相邻扇区之间露出的径向切面。
          const boundaries = [
            [item.start, slices[(dataIndex + slices.length - 1) % slices.length], -1],
            [item.end, slices[(dataIndex + 1) % slices.length], 1],
          ];
          for (const [angle, neighbor, direction] of boundaries) {
            // 视角朝向椭圆的前方，只绘制法线朝向观察者的切面。
            const facesViewer = direction * Math.cos(angle) > 1e-6;
            if (!facesViewer || item.height <= neighbor.height) continue;
            const neighborY = baseY - neighbor.height * scale;
            children.push({
              type: 'polygon',
              z2: 1,
              shape: { points: [[cx, topY], topPoint(angle), point(angle, neighborY), [cx, neighborY]] },
              style: { fill: sideFill, opacity: 1 },
            });
          }
          const frontStart = Math.max(0, item.start);
          const frontEnd = Math.min(Math.PI, item.end);
          if (frontEnd > frontStart) {
            const edge = arc(frontStart, frontEnd, topPoint);
            children.push({
              type: 'polygon',
              shape: { points: [...edge, ...arc(frontStart, frontEnd, basePoint).reverse()] },
              style: { fill: sideFill, opacity: 1 },
            });
          }
          const mid = (item.start + item.end) / 2;
          children.push({
            type: 'polygon',
            z2: 10 + item.height,
            shape: { points: [[cx, topY], ...arc(item.start, item.end, topPoint)] },
            style: { fill: opaqueGradient(item.topColor ?? item.dot, item.light), opacity: 1 },
          }, {
            type: 'text', silent: true, z2: 100,
            style: {
              text: item.percent, x: cx + rx * 0.63 * Math.cos(mid), y: topY + ry * 0.63 * Math.sin(mid),
              align: 'center', verticalAlign: 'middle', fill: '#fff', fontWeight: 700, fontSize: 18 * scale,
            },
          });
          return { type: 'group', children };
        },
      }],
    });
  }
  draw();
  const observer = new ResizeObserver(() => { chart.resize(); draw(); });
  observer.observe(host);
  return () => { observer.disconnect(); chart.dispose(); };
}
