import { init, use } from 'echarts/core';
import { CustomChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

use([CustomChart, GridComponent, TooltipComponent, SVGRenderer]);

const labels = ['已入职', '暂不求职', '其他'];
const reasons = [5, 3, 2].map((count, index) => ({ name: labels[index], count }));

function verticalGradient(top, bottom) {
  return {
    type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
    colorStops: [{ offset: 0, color: top }, { offset: 1, color: bottom }],
  };
}

const trackColors = ['#a4c8e529', '#7698ba20', '#8eafd326'];
const columnColors = [
  verticalGradient('#39cce5', '#075679'),
  verticalGradient('#2ab5d5', '#0d476e'),
  '#63e9ff',
];

function columnFaces(x, top, base, halfWidth, depth, colors) {
  const left = x - halfWidth;
  const right = x + halfWidth;
  const shoulder = top - depth;
  const foot = base - depth;
  const faces = [
    [[x, top], [left, shoulder], [left, foot], [x, base]],
    [[x, top], [x, base], [right, foot], [right, shoulder]],
    [[x, top], [right, shoulder], [x, top - 2 * depth], [left, shoulder]],
  ];
  return faces.map((points, index) => ({
    type: 'polygon',
    shape: { points },
    style: { fill: colors[index] },
  }));
}

export default function mount(host) {
  const chart = init(host, null, { renderer: 'svg' });
  const textStyle = { color: '#aacbe6', fontFamily: 'AlibabaPuHuiTi, sans-serif', fontSize: 14 };
  const maxCount = Math.max(0, ...reasons.map(reason => reason.count));
  const interval = Math.max(1, Math.ceil(maxCount / 5));
  const axisMax = interval * 5;
  const halfWidth = 13;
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
        const [, trackTop] = api.coord([category, axisMax]);
        return {
          type: 'group',
          children: [
            ...columnFaces(x, trackTop, baseline, halfWidth, depth, trackColors),
            ...(count > 0 ? columnFaces(x, top, baseline, halfWidth, depth, columnColors) : []),
            {
              type: 'text',
              silent: true,
              style: {
                ...textStyle, text: String(count), x, y: top - 2 * depth - 4,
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
