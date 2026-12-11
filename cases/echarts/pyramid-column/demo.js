import { init, use } from 'echarts/core';
import { CustomChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

use([CustomChart, GridComponent, TooltipComponent, SVGRenderer]);

const labels = ['已招满', '暂停招聘', '其他'];
const reasons = [5, 3, 2].map((count, index) => ({ name: labels[index], count }));

function verticalGradient(top, bottom) {
  return {
    type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
    colorStops: [{ offset: 0, color: top }, { offset: 1, color: bottom }],
  };
}

const faceColors = [
  verticalGradient('#53def8', '#13779e'),
  verticalGradient('#24acd4', '#08486f'),
];

function pyramidFaces(x, tip, base, halfWidth, depth, strokeWidth) {
  const apex = [x, tip];
  const front = [x, base];
  const faces = [
    [apex, [x - halfWidth, base - depth], front],
    [apex, front, [x + halfWidth, base - depth]],
  ];
  return faces.map((points, index) => ({
    type: 'polygon',
    shape: { points },
    style: { fill: faceColors[index], stroke: '#65dfff66', lineWidth: strokeWidth },
  }));
}

export default function mount(host) {
  const chart = init(host, null, { renderer: 'svg' });
  const textStyle = { color: '#aacbe6', fontFamily: 'AlibabaPuHuiTi, sans-serif', fontSize: 14 };
  const maxCount = Math.max(0, ...reasons.map(reason => reason.count));
  const interval = Math.max(1, Math.ceil(maxCount / 5));
  const axisMax = interval * 5;
  const halfWidth = 15;
  const depth = 3.5;
  chart.setOption({
    animation: false,
    grid: { top: '7%', bottom: '14%', left: '8%', right: 0 },
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: '#071d33',
      borderColor: '#45c8ff',
      textStyle: { ...textStyle, color: '#eaf8ff' },
      axisPointer: { type: 'shadow', shadowStyle: { color: '#51d6ff18' } },
      renderMode: 'richText',
      formatter: params => {
        const item = reasons[params[0]?.dataIndex];
        return item ? item.name + '\n' + item.count + ' 次' : '';
      },
    },
    xAxis: {
      type: 'category',
      data: reasons.map(({ name }) => name),
      axisLabel: { ...textStyle, margin: 8, interval: 0 },
      axisLine: { lineStyle: { color: '#496272' } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: axisMax,
      interval,
      axisLabel: textStyle,
      splitLine: { lineStyle: { color: '#28465b', type: 'dashed' } },
    },
    series: [{
      name: '事件次数',
      type: 'custom',
      dimensions: ['原因', '事件次数'],
      encode: { x: 0, y: 1, itemName: 0, tooltip: 1 },
      renderItem: (_, api) => {
        const category = api.value(0);
        const count = api.value(1);
        const [x, baseline] = api.coord([category, 0]);
        const [, top] = api.coord([category, count]);
        return {
          type: 'group',
          children: [
            ...(count > 0 ? pyramidFaces(x, top, baseline, halfWidth, Math.min(depth, baseline - top), 0.5) : []),
            {
              type: 'text',
              silent: true,
              style: {
                ...textStyle, text: String(count), x, y: top - 4,
                fill: '#eaf8ff', align: 'center', verticalAlign: 'bottom',
              },
            },
          ],
        };
      },
      data: reasons.map(({ name, count }) => [name, count]),
    }],
  });
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(host);
  return () => {
    observer.disconnect();
    chart.dispose();
  };
}
