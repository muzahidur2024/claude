// The email form has no address yet: set action="" in index.html to your mailing list's form address.
const form = document.getElementById('mail');
form.addEventListener('submit', (e) => {
  if (form.getAttribute('action')) return;
  e.preventDefault();
  document.getElementById('note').textContent = "The mailing list isn't open yet. Nothing was sent.";
});

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const video = document.querySelector('video');
if (!calm) new IntersectionObserver(([v]) => { if (v.isIntersecting) video.play().catch(() => {}); else video.pause(); }, { threshold: 0.4 }).observe(video);

// The same cat as in the app. Poke it.
const { Cat, pose, lerpPose, LENGTH } = window.Tokka;
const cat = new Cat(), pet = document.getElementById('pet'), says = document.getElementById('says');
const lines = ["Hey! That's the boss you're poking.", 'Rude. Do it again.', 'I felt that in my title.', 'My belly is a restricted area.', 'Careful. I\'m full of authority.'];
let anim = 'idle', since = 0, last = pose('idle', 0), from = null, seen = false, n = 0;
pet.append(cat.el); cat.draw(last);
const act = (a) => { from = last; anim = a; since = performance.now(); };
function frame(now) {
  const t = (now - since) / 1000;
  if (LENGTH[anim] && t > LENGTH[anim]) act('idle');
  let p = pose(anim, (now - since) / 1000);
  if (from) { const k = (now - since) / 220; if (k >= 1) from = null; else p = lerpPose(from, p, k); }
  last = p; cat.draw(p, now / 1000);
  if (seen) requestAnimationFrame(frame);
}
new IntersectionObserver(([v]) => { const was = seen; seen = v.isIntersecting; if (seen && !was && !calm) requestAnimationFrame(frame); }).observe(pet);
pet.addEventListener('click', () => { says.textContent = lines[n++ % lines.length]; if (!calm) act('poked'); });
