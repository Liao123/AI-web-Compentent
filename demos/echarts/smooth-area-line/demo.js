import * as echarts from 'echarts';

const categories = ['2千以下', '2–4千', '4–6千', '6–8千', '8千以上'];
const values = [10, 25, 40, 20, 5];

export default function mount(host) {
  const chart = echarts.init(host);
  chart.setOption({
    tooltip: {
      trigger: 'axis',
      confine: true,
      valueFormatter: value => `${value}%`,
      axisPointer: { type: 'line', lineStyle: { color: '#00c9ff', type: 'dashed' } },
    },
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
      max: 50,
      axisLabel: { color: '#aacbe6', formatter: '{value}%' },
      splitLine: { lineStyle: { color: '#28465b', type: 'dashed' } },
    },
    series: [{
      name: '岗位占比',
      type: 'line',
      smooth: true,
      symbol: 'circle',
      showAllSymbol: true,
      symbolSize: 7,
      lineStyle: { color: '#00c9ff', width: 2 },
      itemStyle: { color: '#fff', borderColor: '#00b9f4', borderWidth: 2 },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#00baff66' },
          { offset: 1, color: '#00baff08' },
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
