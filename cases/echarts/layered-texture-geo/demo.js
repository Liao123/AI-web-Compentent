import { init, registerMap, use } from 'echarts/core';
import { GeoComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import boundary from '../../../shared/maps/luxian-demo.geojson?url';
import textureUrl from './qp.png';
import labelBackground from './selectBg.png';

use([GeoComponent, CanvasRenderer]);

const map = 'layered-texture-geo-luxian';
async function loadBoundary(signal, onProgress) {
  const response = await fetch(boundary, { signal });
  if (!response.ok) throw new Error('GeoJSON unavailable');
  if (!response.body) return response.json();

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const parts = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    parts.push(decoder.decode(value, { stream: true }));
    onProgress(Math.min(99, Math.floor(received / __MAP_BOUNDARY_BYTES__ * 100)));
  }
  parts.push(decoder.decode());
  return JSON.parse(parts.join(''));
}

function getMapAspect(geojson) {
  let west = Infinity;
  let east = -Infinity;
  let south = Infinity;
  let north = -Infinity;
  for (const { geometry } of geojson.features) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    for (const ring of polygons.flat()) {
      for (const [longitude, latitude] of ring) {
        west = Math.min(west, longitude);
        east = Math.max(east, longitude);
        south = Math.min(south, latitude);
        north = Math.max(north, latitude);
      }
    }
  }
  return (east - west) / (north - south);
}

const layers = [
  { areaColor: '#0e3873', borderColor: '#447ef2', shadowColor: '#0e3873', shadowBlur: 12, shadowOffsetY: 4 },
  { areaColor: '#0a8fd1', borderColor: '#50c5ff' },
  { areaColor: '#14659f', borderColor: '#91d0fc' },
];

export default function mount(host, setStatus = () => {}) {
  const controller = new AbortController();
  setStatus('正在下载地图边界… 0%');
  const boundaryData = loadBoundary(controller.signal, percent => {
    setStatus(`正在下载地图边界… ${percent}%`);
  }).then(geojson => {
    setStatus('正在准备地图纹理…');
    return geojson;
  });
  const panel = document.createElement('div');
  panel.style.cssText = 'width: 100%; height: 100%';
  host.append(panel);
  const chart = init(panel);
  const texture = new Image();
  const textureReady = new Promise(resolve => {
    texture.onload = resolve;
    texture.onerror = resolve;
    texture.src = textureUrl;
  });
  let mapAspect;

  function render() {
    chart.resize();
    if (!mapAspect) return;
    const width = chart.getWidth();
    const height = chart.getHeight();
    const mapWidth = Math.min(width * 0.94, height * 0.90 * mapAspect);
    const mapHeight = mapWidth / mapAspect;
    const layout = { map, aspectScale: 1, layoutSize: Math.max(mapWidth, mapHeight), roam: false };
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const surfaceCenterY = 0.492;
    if (texture.naturalWidth) {
      canvas.getContext('2d').drawImage(texture, (width - mapWidth) / 2, height * surfaceCenterY - mapHeight / 2, mapWidth, mapHeight);
    }
    chart.setOption({
      geo: [
        ...layers.map((style, index) => ({
          ...layout,
          z: index,
          silent: true,
          layoutCenter: ['50%', `${51.3 - index * 0.7}%`],
          itemStyle: { ...style, borderWidth: 1.5 },
          emphasis: { disabled: true },
        })),
        {
          ...layout,
          z: 4,
          layoutCenter: ["50%", `${surfaceCenterY * 100}%`],
          itemStyle: {
            areaColor: texture.naturalWidth ? { image: canvas, repeat: 'no-repeat', global: true } : '#14659f',
            borderColor: '#c7ffff', borderWidth: 0.65, shadowColor: '#ccf2ff70', shadowBlur: 3,
          },
          label: { show: true, color: '#fff', fontWeight: 600, fontSize: Math.max(9, Math.min(14, layout.layoutSize / 39)) },
          emphasis: {
            itemStyle: { areaColor: '#288bc0', borderColor: '#c7ffff', borderWidth: 1.4 },
            label: { color: '#fff', backgroundColor: { image: labelBackground }, padding: [5, 12] },
          },
        },
      ],
    }, { notMerge: true });
  }

  const observer = new ResizeObserver(render);
  observer.observe(panel);
  Promise.all([boundaryData, textureReady]).then(async ([geojson]) => {
    if (chart.isDisposed()) return;
    setStatus('正在绘制地图…');
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (chart.isDisposed()) return;
    registerMap(map, geojson);
    mapAspect = getMapAspect(geojson);
    render();
    setStatus('');
  }).catch(() => {
    if (!chart.isDisposed()) setStatus('地图加载失败，请重新打开案例重试。');
  });

  return () => {
    controller.abort();
    observer.disconnect();
    chart.dispose();
    panel.remove();
  };
}
