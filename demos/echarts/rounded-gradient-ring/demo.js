import * as echarts from 'echarts';
import css from './legend.css?inline';
import rowBackground from './4-5313.png';
import rowCorner from './4-5314.png';

const categories = [
  ['2千以下', 5, '#ffce50', '#ff690a'],
  ['2–4千', 25, '#f9788e', '#e63672'],
  ['4–6千', 30, '#24c5ed', '#85e0f3'],
  ['6–8千', 20, '#1374c9', '#48a9ec'],
  ['8–10千', 10, '#f4f4aa', '#ffc233'],
  ['10千以上', 10, '#62ebc7', '#23a793'],
];
const data = categories.map(([name, value, start, end]) => ({
  name,
  value,
  itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 1, 1, [
    { offset: 0, color: start }, { offset: 1, color: end },
  ]) },
}));

export default function mount(host) {
  const stage = document.createElement('div');
  stage.className = 'rounded-ring-demo';
  stage.style.setProperty('--row-background', `url("${rowBackground}")`);
  stage.style.setProperty('--row-corner', `url("${rowCorner}")`);
  stage.innerHTML = `<style>${css}</style><div class="ring-plot"><div class="ring-chart"></div><div class="ring-total"><strong></strong><span>总人数</span></div></div><ul class="ring-legend" aria-label="求职数据图例"></ul>`;
  host.append(stage);
  const surface = stage.querySelector('.ring-chart');
  const legend = stage.querySelector('.ring-legend');
  const totalLabel = stage.querySelector('.ring-total strong');
  const chart = echarts.init(surface, null, { renderer: 'svg' });
  const hidden = new Set();
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let visible = data;

  function highlight(name) {
    chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
    const dataIndex = visible.findIndex(item => item.name === name);
    if (dataIndex >= 0) chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex });
  }

  function draw() {
    visible = data.filter(item => !hidden.has(item.name));
    totalLabel.textContent = String(visible.reduce((sum, item) => sum + item.value, 0));
    chart.setOption({
      animation: false,
      tooltip: { trigger: 'item', confine: true, formatter: '{b} · {c} 人' },
      series: [{
        type: 'pie', radius: ['77%', '94%'], padAngle: 4,
        itemStyle: { borderRadius: 10 }, emphasis: { scaleSize: 4.3 },
        label: { show: false }, labelLine: { show: false },
        stillShowZeroSum: false, showEmptyCircle: false, data: visible,
      }],
    });
  }

  for (const [name, value, color] of categories) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'true');
    button.innerHTML = '<span class="ring-dot" aria-hidden="true"></span><span class="ring-name"></span><span></span><span></span>';
    const [dot, label, share, count] = button.children;
    dot.style.backgroundColor = color;
    label.textContent = name;
    label.title = name;
    share.textContent = `${Math.round(value / total * 100)}%`;
    count.textContent = `${value}人`;
    button.addEventListener('mouseenter', () => highlight(name));
    button.addEventListener('mouseleave', () => highlight(button.matches(':focus-visible') ? name : null));
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) highlight(name); });
    button.addEventListener('blur', () => highlight(button.matches(':hover') ? name : null));
    button.addEventListener('click', () => {
      if (hidden.has(name)) hidden.delete(name);
      else hidden.add(name);
      button.setAttribute('aria-pressed', String(!hidden.has(name)));
      draw();
      highlight(name);
    });
    item.append(button);
    legend.append(item);
  }
  draw();
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(surface);
  return () => {
    observer.disconnect();
    chart.dispose();
    stage.remove();
  };
}