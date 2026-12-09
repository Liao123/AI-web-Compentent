import css from './orbit.css?inline';

export default function mount(host) {
  const stage = document.createElement('div');
  stage.className = 'orbit-demo';
  stage.innerHTML = `<style>${css}</style><div class="planet">热门工种</div>`;
  const jobs = [['服务员', 30], ['家政', 20], ['普工', 16], ['文员', 22], ['司机', 12]];
  for (const [index, [name, share]] of jobs.entries()) {
    const bubble = document.createElement('div');
    bubble.className = 'orbit-bubble';
    bubble.style.setProperty('--phase', `${index * 72}deg`);
    bubble.style.setProperty('--hue', String(155 + index * 42));
    bubble.textContent = `${name} ${share}%`;
    stage.append(bubble);
  }
  host.append(stage);
  return () => stage.remove();
}
