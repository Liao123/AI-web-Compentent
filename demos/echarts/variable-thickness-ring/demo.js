import * as echarts from 'echarts';
import css from './legend.css?inline';
import centerImage from './center.png';

const categories = [
  { name: '县内务工', count: 40, radius: '95%', colors: ['#ffce50', '#ff690a'] },
  { name: '市内县外务工', count: 30, radius: '84%', colors: ['#24c5ed', '#85e0f3'] },
  { name: '省内市外务工', count: 20, radius: '79%', colors: ['#1374c9', '#48a9ec'] },
  { name: '省外务工', count: 10, radius: '74%', colors: ['#62ebc7', '#23a793'] },
];
const total = categories.reduce((sum, item) => sum + item.count, 0);

export default function mount(host) {
  const stage = document.createElement('div');
  stage.className = 'variable-ring-demo';
  stage.innerHTML = `<style>${css}</style><div class="destination-plot"><div class="destination-chart"></div><div class="destination-total"><strong></strong><span>总人数</span></div></div>`;
  const surface = stage.querySelector('.destination-chart');
  const center = stage.querySelector('.destination-total');
  center.style.backgroundImage = `url("${centerImage}")`;
  const totalLabel = center.querySelector('strong');
  host.append(stage);
  const chart = echarts.init(surface, null, { renderer: 'svg' });
  let selected = {};

  function draw() {
    const visible = categories.filter(item => selected[item.name] !== false);
    const visibleTotal = visible.reduce((sum, item) => sum + item.count, 0);
    totalLabel.textContent = String(visibleTotal);
    let angle = 90;
    chart.setOption({
      animation: true,
      tooltip: { trigger: 'item', confine: true, formatter: '{b}<br>{c}%' },
      legend: {
        type: 'scroll', bottom: 4, left: 'center', width: '92%', itemWidth: 8, itemHeight: 8,
        data: categories.map(({ name }) => ({ name, icon: 'circle' })),
        selected, textStyle: { color: '#bdcddd' }, pageTextStyle: { color: '#bdcddd' },
        pageIconColor: '#64e0bb', pageIconInactiveColor: '#637487',
        formatter: name => `${name} ${categories.find(item => item.name === name).count}人`,
      },
      series: categories.map(({ name, count, radius, colors }) => {
        const startAngle = angle;
        if (selected[name] !== false) angle -= count / visibleTotal * 360;
        return {
          id: name, name, type: 'pie', bottom: 34, startAngle, endAngle: visible.length === 1 ? 'auto' : angle,
          radius: ['60%', radius], itemStyle: { color: colors[0] }, emphasis: { scaleSize: 5 },
          label: { formatter: '{c}%', color: '#fff', alignTo: 'edge', edgeDistance: '3%', overflow: 'none' },
          labelLine: { length: 14, length2: 12 },
          labelLayout: ({ labelRect, labelLinePoints }) => {
            const inset = 3;
            const dx = Math.max(inset, Math.min(labelRect.x, chart.getWidth() - inset - labelRect.width)) - labelRect.x;
            const dy = Math.max(inset, Math.min(labelRect.y, chart.getHeight() - inset - labelRect.height)) - labelRect.y;
            if (!dx && !dy) return {};
            return { dx, dy, labelLinePoints: labelLinePoints?.map(([x, y], index) =>
              index === 0 ? [x, y] : [x + (index === 2 ? dx : 0), y + dy]) };
          },
          // Geometry uses visible counts. Labels retain the original share of the total.
          data: [{ name, value: count / total * 100, itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 1, 1, [
              { offset: 0, color: colors[0] }, { offset: 1, color: colors[1] },
            ]),
          } }],
        };
      }),
    }, { replaceMerge: ['series'] });
  }

  chart.on('legendselectchanged', event => {
    selected = event.selected;
    draw();
  });
  draw();
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(surface);
  return () => {
    observer.disconnect();
    chart.dispose();
    stage.remove();
  };
}
