// Prototype only. Compare four camera/reflection layouts on the existing artwork.
const degree = Math.PI / 180;
const variants = [
  { key: 'shore', label: '平岸斜影', sourceBank: 0, mirrorBank: 45 * degree, shoreBank: 0 },
  { key: 'level', label: '平视直影', sourceBank: 0, mirrorBank: 0, shoreBank: 0 },
  { key: 'banked', label: '同机位侧倾', sourceBank: 45 * degree, mirrorBank: 45 * degree, shoreBank: 45 * degree },
  { key: 'oblique', label: '斜侧镜面', sourceBank: 26 * degree, mirrorBank: 26 * degree, shoreBank: 26 * degree },
];
const query = new URLSearchParams(globalThis.location?.search).get('variant');
const active = Math.max(0, variants.findIndex(({ key }) => key === query));
export const study = variants[active];

export function addStudySwitcher() {
  const switcher = document.createElement('nav');
  switcher.setAttribute('aria-label', '倒影机位实验');
  Object.assign(switcher.style, {
    position: 'fixed', bottom: 'max(8px, env(safe-area-inset-bottom))', left: '50%', zIndex: 6,
    transform: 'translateX(-50%)', background: '#08151deb', color: '#fff2cc',
    border: '1px solid #c3dfdf76', borderRadius: '2rem', padding: '7px 16px',
    display: 'flex', gap: '14px', alignItems: 'center', font: '13px system-ui', whiteSpace: 'nowrap',
  });
  function href(delta) {
    const url = new URL(location.href);
    url.searchParams.set('variant', variants[(active + delta + variants.length) % variants.length].key);
    return url;
  }
  for (const delta of [-1, 0, 1]) {
    if (delta === 0) {
      const state = document.createElement('span');
      state.textContent = `机位 ${active + 1}/${variants.length} · ${study.label}`;
      switcher.append(state);
      continue;
    }
    const link = document.createElement('a');
    link.href = href(delta);
    link.style.color = 'inherit';
    link.textContent = delta < 0 ? '←' : '→';
    link.setAttribute('aria-label', delta < 0 ? '上一个机位' : '下一个机位');
    switcher.append(link);
  }
  document.body.append(switcher);
  switcher.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      location.href = href(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
}
