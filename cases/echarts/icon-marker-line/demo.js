import * as echarts from 'echarts';
import marker from './marker.png';

const categories = ['周一', '周二', '周三', '周四', '周五'];
const values = [4, 7, 5, 8, 6];
const color = '#00b7ff';

export default function mount(host) {
  const chart = echarts.init(host);
  chart.setOption({
    tooltip: { trigger: 'axis', confine: true },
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
    series: [{
      name: '招聘企业',
      type: 'line',
      symbol: `image://${marker}`,
      showAllSymbol: true,
      symbolSize: 32,
      lineStyle: { color },
      label: { show: true, position: 'top', color },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#00b7ff59' },
          { offset: 1, color: '#00b7ff00' },
        ]),
      },
      data: values,
    }],
  });
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(host);
  return () => {
    observer.disconnect();
    chart.dispose();
  };
}
