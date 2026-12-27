// Plays the background videos that are on screen. One button stops them all.
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
const visible = new Set<HTMLVideoElement>();

export const isPaused = () => paused;

const play = (video: HTMLVideoElement) => video.play().then(() => { video.dataset.on = ''; }, () => {}); // autoplay refused: the still stays
const apply = () => {
  for (const button of document.querySelectorAll('[data-pause]')) button.textContent = paused ? 'Play video' : 'Pause video';
  for (const video of visible) if (paused) video.pause(); else play(video);
  dispatchEvent(new CustomEvent('loops', { detail: paused }));
};

export function watchLoops() {
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const video = target as HTMLVideoElement;
      if (isIntersecting) { visible.add(video); if (!paused) play(video); }
      else { visible.delete(video); video.pause(); }
    }
  }, { rootMargin: '200px' });
  document.querySelectorAll<HTMLVideoElement>('[data-loop]').forEach((v) => seen.observe(v));
  document.querySelectorAll('[data-pause]').forEach((b) => b.addEventListener('click', () => { paused = !paused; apply(); }));
  apply();
}
