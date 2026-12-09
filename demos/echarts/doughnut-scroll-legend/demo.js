import * as echarts from 'echarts';

export default function mount(host) {
  const chart = echarts.init(host);
  const data = [
    { name: '县内', value: 30 }, { name: '市内', value: 20 },
    { name: '省内', value: 15 }, { name: '省外', value: 10 },
    { name: '其他', value: 5 }, { name: '待定', value: 5 },
  ];
  const total = data.reduce((sum, item) => sum + item.value, 0);
  chart.setOption({
    color: ['#64e0bb', '#65a6ff', '#f583ad', '#f5c674', '#a995ff', '#4fa3ac'],
    title: { text: String(total), subtext: '可见人数', left: 'center', top: '40%', textStyle: { color: '#eff5fa', fontSize: 36 }, subtextStyle: { color: '#a5b9cb' } },
    tooltip: { trigger: 'item', confine: true, formatter: '{b} · {c} 人 ({d}%)' },
    legend: { type: 'scroll', bottom: 14, left: 'center', width: '38%', textStyle: { color: '#bdcddd' }, pageTextStyle: { color: '#bdcddd' }, pageIconColor: '#64e0bb', pageIconInactiveColor: '#637487', formatter: name => `${name} ${data.find(item => item.name === name).value}人` },
    series: [{ type: 'pie', radius: ['52%', '72%'], center: ['50%', '46%'], label: { show: false }, stillShowZeroSum: false, showEmptyCircle: false, data }],
  });
  chart.on('legendselectchanged', ({ selected }) => {
    const visibleTotal = data.reduce((sum, item) => sum + (selected[item.name] === false ? 0 : item.value), 0);
    chart.setOption({ title: { text: String(visibleTotal) } });
  });
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(host);
  return () => { observer.disconnect(); chart.dispose(); };
}
