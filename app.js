(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const root = document.documentElement;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (from, to, amount) => from + (to - from) * amount;
  const smoothBehavior = () => (reduceMotion.matches ? 'auto' : 'smooth');

  /* ---------------------------------- slider --------------------------------- */

  const slider = document.querySelector('[data-slider]');
  if (slider) {
    const viewport = slider.querySelector('[data-slider-viewport]');
    const track = slider.querySelector('[data-slider-track]');
    const slides = track ? Array.from(track.children) : [];
    const prevButton = slider.querySelector('[data-slider-prev]');
    const nextButton = slider.querySelector('[data-slider-next]');
    const dots = Array.from(slider.querySelectorAll('[data-slide-to]'));
    const status = slider.querySelector('[data-slider-status]');
    const rail = slider.querySelector('[data-slider-rail]');
    let current = 0;

    const slideLeft = (index) => slides[index].offsetLeft - viewport.offsetLeft;
    const maxScroll = () => Math.max(0, viewport.scrollWidth - viewport.clientWidth);

    const setCurrent = (index, announce) => {
      const next = clamp(index, 0, slides.length - 1);
      const changed = next !== current;
      current = next;
      dots.forEach((dot, i) => {
        const active = i === next;
        dot.classList.toggle('is-current', active);
        if (active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      if (prevButton) prevButton.disabled = next === 0;
      if (nextButton) nextButton.disabled = next === slides.length - 1;
      if (status && (announce || changed)) status.textContent = `Piece ${next + 1} of ${slides.length}`;
    };

    const goTo = (index) => {
      const next = clamp(index, 0, slides.length - 1);
      viewport.scrollTo({ left: Math.min(slideLeft(next), maxScroll()), behavior: smoothBehavior() });
      setCurrent(next, true);
    };

    const paint = () => {
      const scrollable = maxScroll();
      if (rail) rail.style.setProperty('--rail', String(scrollable > 0 ? clamp(viewport.scrollLeft / scrollable, 0.08, 1) : 1));

      const centre = viewport.scrollLeft + viewport.clientWidth / 2;
      let nearest = 0;
      let nearestDistance = Infinity;
      slides.forEach((slide, index) => {
        const slideCentre = slide.offsetLeft - viewport.offsetLeft + slide.offsetWidth / 2;
        if (!reduceMotion.matches) {
          slide.style.setProperty('--d', String(clamp((slideCentre - centre) / Math.max(1, viewport.clientWidth), -1, 1)));
        }
        const distance = Math.abs(slide.offsetLeft - viewport.offsetLeft - viewport.scrollLeft);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = index;
        }
      });
      setCurrent(nearest, false);
    };

    let paintFrame = 0;
    const schedulePaint = () => {
      if (paintFrame) return;
      paintFrame = window.requestAnimationFrame(() => {
        paintFrame = 0;
        paint();
      });
    };

    if (slides.length > 1) {
      viewport.addEventListener('scroll', schedulePaint, { passive: true });
      window.addEventListener('resize', schedulePaint, { passive: true });
      if (prevButton) prevButton.addEventListener('click', () => goTo(current - 1));
      if (nextButton) nextButton.addEventListener('click', () => goTo(current + 1));
      dots.forEach((dot, index) => dot.addEventListener('click', () => goTo(index)));

      slider.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          goTo(current - 1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          goTo(current + 1);
        } else if (event.key === 'Home') {
          event.preventDefault();
          goTo(0);
        } else if (event.key === 'End') {
          event.preventDefault();
          goTo(slides.length - 1);
        }
      });

      /* Mouse drag only: touch already swipes natively, so it keeps snap behaviour. */
      let dragging = false;
      let dragStartX = 0;
      let dragStartScroll = 0;
      let dragMoved = 0;

      viewport.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        dragging = true;
        dragMoved = 0;
        dragStartX = event.clientX;
        dragStartScroll = viewport.scrollLeft;
        viewport.style.scrollSnapType = 'none';
        viewport.style.cursor = 'grabbing';
        viewport.setPointerCapture(event.pointerId);
      });

      viewport.addEventListener('pointermove', (event) => {
        if (!dragging) return;
        const delta = event.clientX - dragStartX;
        dragMoved = Math.max(dragMoved, Math.abs(delta));
        viewport.scrollLeft = dragStartScroll - delta;
      });

      const endDrag = (event) => {
        if (!dragging) return;
        dragging = false;
        viewport.style.scrollSnapType = '';
        viewport.style.cursor = '';
        if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
        if (dragMoved > 8) {
          let nearest = 0;
          let nearestDistance = Infinity;
          slides.forEach((slide, index) => {
            const distance = Math.abs(slideLeft(index) - viewport.scrollLeft);
            if (distance < nearestDistance) {
              nearestDistance = distance;
              nearest = index;
            }
          });
          goTo(nearest);
        }
      };

      viewport.addEventListener('pointerup', endDrag);
      viewport.addEventListener('pointercancel', endDrag);
      viewport.addEventListener('click', (event) => {
        if (dragMoved > 8) {
          event.preventDefault();
          event.stopPropagation();
          dragMoved = 0;
        }
      }, true);

      setCurrent(0, false);
      slider.setAttribute('data-slider-ready', '');
      schedulePaint();
    }
  }

  /* ------------------------- scroll depth and momentum ------------------------ */

  const depthNodes = Array.from(document.querySelectorAll('[data-depth]'));
  depthNodes.forEach((node) => {
    const strength = node.getAttribute('data-depth-strength');
    if (strength) node.style.setProperty('--depth-strength', strength);
  });
  const progressBar = document.querySelector('.scroll-progress span');

  if (!reduceMotion.matches && (depthNodes.length || progressBar)) {
    const active = new Set();
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) active.add(entry.target);
          else active.delete(entry.target);
        });
        kick();
      }, { rootMargin: '15% 0px 15% 0px', threshold: 0 });
      depthNodes.forEach((node) => observer.observe(node));
    } else {
      depthNodes.forEach((node) => active.add(node));
    }

    let frame = 0;
    let lastY = window.scrollY;
    let motion = 0;

    const step = () => {
      frame = 0;
      const y = window.scrollY;
      const viewportHeight = window.innerHeight || 1;

      if (progressBar) {
        const scrollable = document.documentElement.scrollHeight - viewportHeight;
        progressBar.style.setProperty('--scroll-progress', String(scrollable > 0 ? clamp(y / scrollable, 0, 1) : 0));
      }

      /* Smoothed frame-to-frame velocity gives the page its sense of weight. */
      motion = lerp(motion, clamp((y - lastY) / 46, -1, 1), 0.2);
      lastY = y;
      root.style.setProperty('--motion', motion.toFixed(3));

      active.forEach((node) => {
        const box = node.getBoundingClientRect();
        const centre = box.top + box.height / 2;
        const p = clamp((viewportHeight / 2 - centre) / viewportHeight, -1, 1);
        node.style.setProperty('--p', p.toFixed(3));
      });

      if (Math.abs(motion) > 0.004) frame = window.requestAnimationFrame(step);
      else pending = false;
    };

    const kick = () => {
      if (!frame) frame = window.requestAnimationFrame(step);
    };

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });
    kick();
  }

  /* ------------------------------- pointer tilt ------------------------------ */

  const heroPhoto = document.querySelector('[data-tilt]');
  if (heroPhoto && !reduceMotion.matches && finePointer.matches) {
    let targetX = 0;
    let targetY = 0;
    let valueX = 0;
    let valueY = 0;
    let frame = 0;

    const settle = () => {
      frame = 0;
      valueX = lerp(valueX, targetX, 0.22);
      valueY = lerp(valueY, targetY, 0.22);
      heroPhoto.style.setProperty('--tilt-x', `${valueX.toFixed(2)}deg`);
      heroPhoto.style.setProperty('--tilt-y', `${valueY.toFixed(2)}deg`);
      if (Math.abs(valueX - targetX) > 0.02 || Math.abs(valueY - targetY) > 0.02) {
        frame = window.requestAnimationFrame(settle);
      }
    };

    const nudge = () => {
      if (!frame) frame = window.requestAnimationFrame(settle);
    };

    heroPhoto.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const box = heroPhoto.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      targetX = clamp(-y * 7, -3.5, 3.5);
      targetY = clamp(x * 7, -3.5, 3.5);
      nudge();
    }, { passive: true });

    heroPhoto.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      nudge();
    }, { passive: true });
  }

  /* ---------------------------- card entrance reveal ------------------------- */

  const cards = document.querySelectorAll('[data-reveal]');
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-inview');
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -4% 0px' });
    cards.forEach((card, index) => {
      card.style.setProperty('--reveal-delay', `${[0, 45, 75][index] ?? 75}ms`);
      observer.observe(card);
    });
  }
})();
