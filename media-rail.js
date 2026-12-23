(() => {
  const slides = [
    { image: 'assets/generated-tesla-cybertruck.jpg', label: 'Cybertruck', eyebrow: 'Electric utility', copy: 'Angular design. Uncompromising presence.' },
    { image: 'assets/generated-tesla-model-s.jpg', label: 'Model S', eyebrow: 'Luxury performance', copy: 'A quieter, faster way forward.' },
    { image: 'assets/generated-tesla-roadster.jpg', label: 'Roadster', eyebrow: 'Pure acceleration', copy: 'Performance shaped by the electric era.' },
    { image: 'assets/generated-tesla-energy.jpg', label: 'Energy storage', eyebrow: 'Power your space', copy: 'The home becomes part of the grid.' },
    { image: 'assets/generated-tesla-supercharger.jpg', label: 'Supercharging', eyebrow: 'Built for momentum', copy: 'Keep the future moving.' }
  ];
  document.querySelectorAll('[data-media-rail]').forEach((rail) => {
    const stage = rail.querySelector('[data-media-stage]');
    const dots = rail.querySelector('[data-media-dots]');
    const previous = rail.querySelector('[data-media-prev]');
    const next = rail.querySelector('[data-media-next]');
    let index = 0;
    let timer;
    const render = () => {
      const slide = slides[index];
      stage.innerHTML = `<img src="${slide.image}" alt="${slide.label}" loading="lazy"><div class="media-rail-shade"></div><div class="media-rail-caption"><span>${slide.eyebrow}</span><strong>${slide.label}</strong><p>${slide.copy}</p></div>`;
      dots.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Show slide ${i + 1}" class="${i === index ? 'is-active' : ''}"></button>`).join('');
      dots.querySelectorAll('button').forEach((button, i) => button.addEventListener('click', () => { index = i; render(); restart(); }));
    };
    const move = (amount) => { index = (index + amount + slides.length) % slides.length; render(); restart(); };
    const restart = () => { clearInterval(timer); timer = setInterval(() => move(1), 5200); };
    previous?.addEventListener('click', () => move(-1));
    next?.addEventListener('click', () => move(1));
    rail.addEventListener('mouseenter', () => clearInterval(timer));
    rail.addEventListener('mouseleave', restart);
    render();
    restart();
  });
})();
