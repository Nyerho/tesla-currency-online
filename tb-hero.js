document.addEventListener('DOMContentLoaded', () => {
  const art = document.querySelector('[data-hero-slideshow]');
  const copy = document.querySelector('[data-hero-copy]');
  if (!art || !copy) return;
  const images = [...art.querySelectorAll('.tb-hero-slide')];
  const copySlides = [...copy.querySelectorAll('.tb-hero-copy-slide')];
  const dots = [...art.querySelectorAll('[data-hero-dots] button')];
  const kicker = art.querySelector('[data-hero-kicker]');
  const caption = art.querySelector('[data-hero-caption]');
  const data = [['Intelligent investing','A calmer, sharper view of your opportunity set.'],['Portfolio growth','Build conviction one deliberate step at a time.'],['Electric future','Find the themes reshaping tomorrow.'],['Global markets','Stay connected to the signals that matter.']];
  let active = 0;
  const show = (next) => { active = (next + images.length) % images.length; images.forEach((el,i)=>el.classList.toggle('is-active',i===active)); copySlides.forEach((el,i)=>el.classList.toggle('is-active',i===active)); dots.forEach((el,i)=>{el.classList.toggle('is-active',i===active);el.setAttribute('aria-current',i===active?'true':'false')}); if(kicker) kicker.textContent=data[active][0]; if(caption) caption.textContent=data[active][1]; };
  const reset = () => { clearInterval(art.tbTimer); art.tbTimer = setInterval(() => show(active + 1), 5200); };
  dots.forEach((dot,i)=>dot.addEventListener('click',()=>{show(i);reset()}));
  show(0); reset();
});
