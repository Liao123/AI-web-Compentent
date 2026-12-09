import * as echarts from 'echarts';
import application from './application.png';
import onboard from './onboard.png';

const categories = ['周一', '周二', '周三', '周四', '周五'];
const lines = [
  { name: '求职', values: [6, 9, 7, 10, 8], marker: application, color: '#00b7ff' },
  { name: '入职', values: [2, 4, 3, 6, 5], marker: onboard, color: '#ffc300' },
];

export default function mount(host) {
  const chart = echarts.init(host);
  chart.setOption({
    tooltip: { trigger: 'axis', confine: true },
    legend: { top: 8, textStyle: { color: '#aacbe6' } },
    grid: { top: 48, right: 24, bottom: 24, left: 24, containLabel: true },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: { color: '#aacbe6' },
      axisLine: { lineStyle: { color: '#496272' } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#aacbe6' },
      splitLine: { lineStyle: { color: '#28465b', type: 'dashed' } },
    },
    series: lines.map(({ name, values, marker, color }) => ({
      name,
      type: 'line',
      symbol: `image://${marker}`,
      showAllSymbol: true,
      symbolSize: 32,
      itemStyle: { color },
      lineStyle: { color },
      label: { show: true, position: 'top', color },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: `${color}59` },
          { offset: 1, color: `${color}00` },
        ]),
      },
      data: values,
    })),
  });
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(host);
  return () => {
    observer.disconnect();
    chart.dispose();
  };
}
