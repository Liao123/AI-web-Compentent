import * as echarts from 'echarts';
import 'echarts-gl';
import boundaryUrl from '../../../shared/maps/luxian-demo.geojson?url';
import terrain from './terrain.png';
import labelBackground from './label.png';
import './demo.css';

const mapName = 'lambert-marker-geo';
const sites = [
  { region: '玉蟾街道', name: '智慧物流园', detail: '提供仓储和区域配送服务。', area: '120 亩' },
  { region: '得胜镇', name: '科创产业园', detail: '面向小型研发团队提供办公和试验场地。', area: '80 亩' },
  { region: '云龙镇', name: '智能制造园', detail: '设有标准厂房和共享生产配套。', area: '160 亩' },
];

export default function mount(host, setStatus = () => {}) {
  const controller = new AbortController();
  const stage = document.createElement('div');
  stage.className = 'lambert-map';
  stage.innerHTML = `
    <div class="lambert-map__chart"></div>
    <section class="lambert-map__card" aria-label="标记详情" hidden>
      <button type="button" aria-label="关闭详情">×</button>
      <h3></h3><p></p><small></small>
    </section>
  `;
  host.append(stage);
  const chart = echarts.init(stage.querySelector('.lambert-map__chart'));
  const card = stage.querySelector('.lambert-map__card');
  const close = card.querySelector('button');
  function closeCard() {
    card.hidden = true;
  }

  function placeCard(event) {
    const point = event?.event;
    if (!point || !Number.isFinite(point.offsetX) || !Number.isFinite(point.offsetY)) return;
    card.hidden = false;
    const margin = 12;
    const x = point.offsetX;
    const y = point.offsetY;
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const left = Math.max(width / 2 + margin, Math.min(x, stage.clientWidth - width / 2 - margin));
    const top = y >= height + margin + 10 ? y : Math.min(stage.clientHeight - margin, y + height + margin);
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
    card.dataset.placement = top < y ? 'above' : 'below';
  }

  close.onclick = event => {
    event.stopPropagation();
    closeCard();
  };
  const observer = new ResizeObserver(() => {
    chart.resize();
    closeCard();
  });
  observer.observe(stage);

  chart.on('click', params => {
    if (!params.data?.detail) {
      closeCard();
      return;
    }
    card.querySelector('h3').textContent = params.data.name;
    card.querySelector('p').textContent = params.data.detail;
    card.querySelector('small').textContent = `${params.data.region} · ${params.data.area} · 演示数据`;
    placeCard(params.event);
  });
  chart.on('geo3DChangeCamera', closeCard);
  async function render() {
    const response = await fetch(boundaryUrl, { signal: controller.signal });
    if (!response.ok) throw new Error('Map boundary unavailable');
    const boundary = await response.json();
    if (controller.signal.aborted) return;
    echarts.registerMap(mapName, boundary);
    const centers = new Map(boundary.features.map(({ properties }) => [properties.name, properties.cp]));
    chart.setOption({
      geo3D: {
        map: mapName,
        silent: true,
        shading: 'lambert',
        lambertMaterial: { detailTexture: terrain },
        boxWidth: 125,
        boxHeight: 15,
        regionHeight: 7,
        // Keep the point sprites above the extruded surfaces.
        regions: boundary.features.map(({ properties }) => ({ name: properties.name, height: 4 })),
        itemStyle: { color: '#dbeeff', borderWidth: 1, borderColor: '#61a6ee' },
        emphasis: { label: { show: false }, itemStyle: { color: '#87bdf4' } },
        viewControl: { distance: 158, alpha: 65, beta: 0, minDistance: 85, maxDistance: 270 },
      },
      series: [{
        id: 'sites',
        type: 'scatter3D',
        coordinateSystem: 'geo3D',
        symbolSize: 110,
        itemStyle: { color: 'rgba(255,255,255,0)', borderWidth: 0 },
        label: {
          show: true,
          position: 'top',
          distance: -75,
          formatter: ({ name }) => `{badge|${name}}`,
          rich: {
            badge: {
              width: 126,
              height: 30,
              lineHeight: 30,
              align: 'center',
              verticalAlign: 'middle',
              color: '#fff',
              fontSize: 13,
              fontWeight: 'bold',
              backgroundColor: { image: labelBackground },
              borderColor: '#539efe',
              borderWidth: 1,
              borderRadius: 6,
            },
          },
        },
        symbol: 'circle',
        data: sites.map(site => ({ ...site, value: [...centers.get(site.region), 0] })),
      }],
    });
    setStatus('');
  }

  setStatus('正在加载 3D 地图…');
  render().catch(() => {
    if (!controller.signal.aborted) setStatus('3D 地图加载失败，请重新打开案例并检查浏览器的 WebGL 支持。');
  });

  return () => {
    controller.abort();
    observer.disconnect();
    chart.dispose();
    stage.remove();
  };
}