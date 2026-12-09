import css from './gauge.css?inline';
import dial from './ybp.png';
import center from './yb-quan.png';
import needle from './yb-zhen.png';

// Positions and angles follow the original dial artwork on a 273 × 227 canvas.
const ticks = [
  [0, -137, 81, 179], [2, -108, 61, 147], [4, -81, 58, 111],
  [6, -55, 76, 79], [8, -27, 100, 55], [10, 0, 130, 50],
  [20, 27, 164, 61], [40, 55, 188, 83], [60, 81, 201, 115],
  [80, 108, 197, 148], [100, 139, 175, 175],
];
const readings = [97.2, 74, 62, 88];

function angleFor(value) {
  const reading = Math.max(0, Math.min(100, value));
  const index = ticks.findIndex(([tick]) => tick >= reading);
  if (index === 0) return ticks[0][1];
  const [low, start] = ticks[index - 1];
  const [high, end] = ticks[index];
  return start + (end - start) * (reading - low) / (high - low);
}

export default function mount(host) {
  const stage = document.createElement('div');
  stage.className = 'bandwidth-gauge';
  stage.style.setProperty('--dial-image', `url("${dial}")`);
  stage.style.setProperty('--center-image', `url("${center}")`);
  stage.innerHTML = `<style>${css}</style>
    <div class="bandwidth-frame">
      <div class="bandwidth-dial" role="meter" aria-label="园区带宽（Gbps）" aria-valuemin="0" aria-valuemax="100">
        <svg class="bandwidth-arc" viewBox="0 0 273 227" aria-hidden="true">
          <circle cx="136.5" cy="130" r="82" pathLength="360" transform="rotate(133 136.5 130)"/>
        </svg>
        <img class="bandwidth-needle" src="${needle}" alt="">
        <div class="bandwidth-value"><strong></strong><span>Gbps</span></div>
      </div>
    </div>`;
  host.append(stage);
  const dialElement = stage.querySelector('.bandwidth-dial');
  const arc = stage.querySelector('.bandwidth-arc circle');
  const pointer = stage.querySelector('.bandwidth-needle');
  const number = stage.querySelector('.bandwidth-value strong');
  const labels = ticks.map(([value, , x, y]) => {
    const label = document.createElement('span');
    label.className = 'bandwidth-tick';
    label.style.left = `${x / 273 * 100}%`;
    label.style.top = `${y / 227 * 100}%`;
    label.textContent = value;
    dialElement.append(label);
    return label;
  });

  function render(value, start = false) {
    dialElement.setAttribute('aria-valuenow', value);
    number.textContent = value.toFixed(1);
    const angle = start ? ticks[0][1] : angleFor(value);
    pointer.style.transform = `rotate(${angle}deg)`;
    arc.style.strokeDasharray = `${angle - ticks[0][1]} 360`;
    const active = ticks.findLastIndex(([tick]) => tick <= value);
    labels.forEach((label, index) => {
      label.classList.toggle('passed', index < active);
      label.classList.toggle('active', index === active);
    });
  }

  render(readings[0], true);
  const intro = setTimeout(() => render(readings[0]), 100);
  let index = 0;
  const timer = setInterval(() => {
    index = (index + 1) % readings.length;
    render(readings[index]);
  }, 3000);
  return () => {
    clearTimeout(intro);
    clearInterval(timer);
    stage.remove();
  };
}
