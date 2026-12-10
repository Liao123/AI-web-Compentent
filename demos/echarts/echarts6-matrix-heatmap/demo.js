import * as echarts from 'echarts';

export default function mount(host) {
  const chart = echarts.init(host);
  chart.setOption({
    animation: false,
    matrix: {
      left: '18%', right: '12%', top: '22%', bottom: '18%',
      x: { data: ['周一', '周二', '周三'], label: { color: '#dce8f2' } },
      y: { data: ['上午', '下午'], label: { color: '#dce8f2' } },
      body: { itemStyle: { borderColor: '#25384b' } },
    },
    tooltip: {},
    visualMap: { show: false, min: 0, max: 10, inRange: { color: ['#183451', '#16b5b0'] } },
    series: [{
      type: 'heatmap', coordinateSystem: 'matrix',
      label: { show: true, color: '#fff' },
      data: [['周一', '上午', 2], ['周二', '上午', 6], ['周三', '上午', 8],
        ['周一', '下午', 9], ['周二', '下午', 4], ['周三', '下午', 7]],
    }],
  });
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(host);
  return () => { observer.disconnect(); chart.dispose(); };
}
