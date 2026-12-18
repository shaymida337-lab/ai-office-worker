// Drive both layers from the vertical offset, including in RTL WebKit.
(() => {
  const crossing = document.querySelector('.crossing');
  const hero = crossing.querySelector('.hero');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 510px)');
  let frame;
  function update() {
    frame = null;
    const rect = crossing.getBoundingClientRect();
    if (rect.bottom < 0) return;
    const distance = Math.max(1, rect.height - hero.offsetHeight);
    const t = Math.max(0, Math.min(1, -rect.top / (distance * .9)));
    const ease = t * t * (3 - 2 * t);
    hero.style.setProperty('--progress', ease);
    hero.style.setProperty('--zoom', 1 + .12 * t);
    hero.style.setProperty('--arrival', 1.15 - .15 * t);
    hero.style.setProperty('--lift', -18 * ease + 'px');
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function configure() {
    crossing.classList.toggle('scroll-scene', motion.matches);
    if (motion.matches) {
      addEventListener('scroll', schedule, { passive: true });
      addEventListener('resize', schedule);
      schedule();
    } else {
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      frame = null;
      for (const key of ['progress','zoom','arrival','lift']) hero.style.removeProperty('--' + key);
    }
  }
  motion.addEventListener('change', configure);
  configure();
})();
