'use strict';

// All navigation, product links and inquiries also work without JavaScript.
const status = document.querySelector('#site-status');
const announce = (message) => {
  if (status) status.textContent = message;
};
const contact = document.querySelector('#contact-dialog');
let contactTrigger;
contact?.addEventListener('close', () => {
  const target = contactTrigger?.getClientRects().length
    ? contactTrigger
    : document.querySelector('.mobile-nav > summary');
  target?.focus({preventScroll: true});
});
document.querySelectorAll('[data-contact]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (!contact || typeof contact.showModal !== 'function' || event.metaKey || event.ctrlKey)
      return;
    event.preventDefault();
    contactTrigger = link;
    document.querySelector('#contact-email').href = link.href;
    document.querySelector('[data-contact-context]').textContent = link.dataset.productName
      ? `Du interessierst dich für „${link.dataset.productName}“?`
      : 'Erzähl uns von deinem Wunschprodukt, einem Motiv oder einem besonderen Anlass.';
    document.querySelector('.mobile-nav')?.removeAttribute('open');
    contact.showModal();
  });
});
document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.querySelector('[data-close-dialog]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect();
    if (
      event.target === dialog &&
      (event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom)
    )
      dialog.close();
  });
});

const menus = [...document.querySelectorAll('.category-menu, .mobile-nav')];
document.addEventListener('click', (event) => {
  menus.forEach((menu) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  menus.forEach((menu) => {
    if (menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
});
document.querySelectorAll('.mobile-nav a').forEach((link) => {
  link.addEventListener('click', () => link.closest('.mobile-nav').removeAttribute('open'));
});

document.querySelectorAll('[data-catalog]').forEach((catalog) => {
  const grid = catalog.querySelector('[data-product-grid]');
  const sort = catalog.querySelector('[name="sort"]');
  const counter = catalog.querySelector('[data-result-count]');
  const empty = catalog.querySelector('[data-empty]');
  const sortControl = catalog.querySelector('[data-sort-control]');
  // Leave static links usable when markup is incomplete or from a different build.
  if (!grid || !sort || !counter || !empty || !sortControl) return;
  const items = [...grid.querySelectorAll('[data-product]')].map((element, index) => ({
    element,
    index,
    name: element.dataset.name,
    date: element.dataset.created || '',
    tags: JSON.parse(element.dataset.tags),
  }));
  // Category comes from the generated page path, never from query parameters.
  const selectedTag = catalog.dataset.initialTag || '';
  sortControl.hidden = false;
  const readUrl = () => {
    const url = new URL(location.href);
    if (url.searchParams.has('tag') || url.searchParams.has('q')) {
      url.searchParams.delete('tag');
      url.searchParams.delete('q');
      history.replaceState(null, '', url);
    }
    const requestedSort = url.searchParams.get('sort') || 'default';
    sort.value = [...sort.options].some((option) => option.value === requestedSort)
      ? requestedSort
      : 'default';
  };
  const apply = (updateUrl = true) => {
    let count = 0;
    const ordered = [...items].sort((a, b) => {
      const nameOrder = a.name.localeCompare(b.name, 'de');
      if (sort.value === 'newest') return b.date.localeCompare(a.date) || nameOrder;
      if (sort.value === 'name-desc') return -nameOrder;
      if (sort.value === 'name-asc') return nameOrder;
      return a.index - b.index;
    });
    for (const {element, tags} of ordered) {
      const visible = !selectedTag || tags.includes(selectedTag);
      const wasHidden = element.hidden || element.classList.contains('catalog-hidden');
      element.hidden = !visible;
      element.classList.remove('catalog-hidden');
      if (visible) count++;
      if (visible && wasHidden) {
        element.classList.remove('filter-enter');
        requestAnimationFrame(() => element.classList.add('filter-enter'));
      }
      grid.append(element);
    }
    counter.textContent = `${count} ${count === 1 ? 'Produkt' : 'Produkte'}${
      selectedTag ? ` · ${selectedTag}` : ' · Alle Kategorien'
    }`;
    empty.hidden = count > 0;
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.delete('q');
      url.searchParams.delete('tag');
      if (sort.value === 'default') url.searchParams.delete('sort');
      else url.searchParams.set('sort', sort.value);
      if (url.href !== location.href) history.pushState(null, '', url);
    }
  };
  sort.addEventListener('change', () => apply());
  window.addEventListener('popstate', () => {
    readUrl();
    apply(false);
  });
  readUrl();
  apply(false);
});

document.querySelectorAll('[data-card-images]').forEach((card) => {
  const images = JSON.parse(card.dataset.cardImages);
  const image = card.querySelector('.product-image img');
  const controls = card.querySelector('[data-card-controls]');
  const surface = card.querySelector('[data-card-surface]');
  if (images.length < 2 || !image || !controls || !surface) return;
  const links = [...card.querySelectorAll('[data-card-link]')];
  const base = links[0].getAttribute('href');
  let index = 0;
  const select = (offset) => {
    index = (index + offset + images.length) % images.length;
    const selected = images[index];
    image.src = '/produkt/' + selected.small;
    image.srcset = '/produkt/' + selected.small + ' 400w, /produkt/' + selected.large + ' 1024w';
    image.alt = selected.description || card.dataset.name;
    links.forEach((link) => (link.href = base + '#' + encodeURIComponent(selected.id)));
  };
  controls.querySelector('[data-card-previous]').addEventListener('click', () => select(-1));
  controls.querySelector('[data-card-next]').addEventListener('click', () => select(1));
  let start;
  surface.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length === 1) start = [event.touches[0].clientX, event.touches[0].clientY];
    },
    {passive: true},
  );
  surface.addEventListener(
    'touchend',
    (event) => {
      if (!start || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - start[0];
      const dy = event.changedTouches[0].clientY - start[1];
      start = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) select(dx < 0 ? 1 : -1);
    },
    {passive: true},
  );
  controls.hidden = false;
});

document.querySelectorAll('[data-gallery]').forEach((gallery) => {
  const thumbnails = [...gallery.querySelectorAll('[data-thumbnail]')];
  const main = gallery.querySelector('[data-main-image]');
  const enlarge = gallery.querySelector('[data-enlarge]');
  const lightbox = gallery.querySelector('[data-lightbox]');
  const lightboxImage = gallery.querySelector('[data-lightbox-image]');
  const controls = gallery.querySelector('[data-gallery-controls]');
  const shareStatus = gallery.querySelector('[data-share-status]');
  if (!thumbnails.length || !main || !enlarge || !lightbox || !lightboxImage) return;
  const canonical = document.querySelector('link[rel="canonical"]');
  // Sharing crawlers see static photo metadata. Visitors keep the normal product deep link.
  if (canonical && gallery.dataset.sharedImageId) {
    const url = new URL(window.location.href);
    url.pathname = new URL(canonical.href).pathname;
    if (!url.hash) url.hash = encodeURIComponent(gallery.dataset.sharedImageId);
    history.replaceState(history.state, '', url);
  }
  const inquiry = document.querySelector('[data-product-inquiry]');
  const inquiryBase = inquiry ? new URL(inquiry.href) : null;
  const inquiryBody = inquiryBase?.searchParams.get('body') || '';
  const updateImageLinks = (thumbnail, updateUrl) => {
    const imageId = thumbnail.dataset.imageId;
    if (!imageId || !canonical) return;
    const productUrl = new URL(canonical.href);
    const selectedUrl = new URL(productUrl);
    selectedUrl.hash = encodeURIComponent(imageId);
    gallery.dataset.shareUrl = thumbnail.dataset.shareUrl
      ? new URL(thumbnail.dataset.shareUrl, canonical.href).href
      : selectedUrl.href;
    if (updateUrl) {
      const url = new URL(window.location.href);
      url.hash = selectedUrl.hash;
      if (url.href !== window.location.href) history.replaceState(history.state, '', url);
    }
    if (!inquiryBase) return;
    const mailto = new URL(inquiryBase);
    mailto.searchParams.set(
      'body',
      inquiryBody.includes(productUrl.href)
        ? inquiryBody.replace(productUrl.href, selectedUrl.href)
        : `${inquiryBody}\nProduktlink: ${selectedUrl.href}\n`,
    );
    // mailto clients need percent-encoded spaces, rather than form-style plus signs.
    mailto.search = [...mailto.searchParams]
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');
    document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
      if (new URL(link.href).pathname.toLowerCase() !== inquiryBase.pathname.toLowerCase()) return;
      link.href = mailto.href;
      if (link.hasAttribute('data-contact')) {
        link.dataset.productName = inquiry.dataset.productName;
        link.dataset.imageId = imageId;
      }
    });
  };
  let index = 0;
  const select = (next, updateUrl = true) => {
    if (shareStatus) shareStatus.textContent = '';
    index = (next + thumbnails.length) % thumbnails.length;
    const thumbnail = thumbnails[index];
    main.src = thumbnail.dataset.large;
    if (thumbnail.dataset.small)
      main.srcset = `${thumbnail.dataset.small} 400w, ${thumbnail.dataset.large} 1024w`;
    else main.removeAttribute('srcset');
    main.alt =
      thumbnail.dataset.description ||
      gallery.getAttribute('aria-label').replace('Bildergalerie: ', '');
    enlarge.href = thumbnail.dataset.large;
    thumbnails.forEach((item, i) => {
      if (i === index) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    if (controls)
      controls.querySelector('[data-image-count]').textContent = `${index + 1} / ${
        thumbnails.length
      }`;
    if (lightbox.open) {
      lightboxImage.src = thumbnail.dataset.large;
      lightboxImage.alt = main.alt;
      lightbox.querySelector('[data-lightbox-count]').textContent = `${index + 1} / ${
        thumbnails.length
      }`;
    }
    updateImageLinks(thumbnail, updateUrl);
  };
  let lightboxTrigger;
  const openLightbox = (next, trigger) => {
    lightboxTrigger = trigger;
    lightbox.showModal();
    select(next);
  };
  lightbox.addEventListener('close', () => {
    const target = lightboxTrigger === enlarge ? enlarge : thumbnails[index];
    target.focus({preventScroll: true});
    if (lightboxTrigger !== enlarge)
      target.scrollIntoView?.({block: 'nearest', behavior: 'instant'});
  });
  if (controls) controls.hidden = false;
  thumbnails.forEach((thumbnail, i) => {
    const description = thumbnail.dataset.description;
    thumbnail.setAttribute(
      'aria-label',
      description ? `Bild ${i + 1} vergrößern: ${description}` : `Bild ${i + 1} vergrößern`,
    );
    thumbnail.addEventListener('click', (event) => {
      if (
        typeof lightbox.showModal !== 'function' ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      event.preventDefault();
      openLightbox(i, thumbnail);
    });
  });
  gallery
    .querySelectorAll('[data-previous]')
    .forEach((button) => button.addEventListener('click', () => select(index - 1)));
  gallery
    .querySelectorAll('[data-next]')
    .forEach((button) => button.addEventListener('click', () => select(index + 1)));
  enlarge.addEventListener('click', (event) => {
    if (
      typeof lightbox.showModal !== 'function' ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    event.preventDefault();
    openLightbox(index, enlarge);
  });
  gallery.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      select(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  let touchStart;
  const touchSurface = (element) => {
    element.addEventListener(
      'touchstart',
      (event) => {
        touchStart = event.touches.length === 1 ? event.touches[0] : undefined;
      },
      {passive: true},
    );
    element.addEventListener(
      'touchend',
      (event) => {
        if (!touchStart) return;
        const dx = event.changedTouches[0].clientX - touchStart.clientX;
        const dy = event.changedTouches[0].clientY - touchStart.clientY;
        touchStart = undefined;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4)
          select(index + (dx < 0 ? 1 : -1));
      },
      {passive: true},
    );
  };
  touchSurface(gallery.querySelector('.gallery-stage'));
  touchSurface(lightboxImage);
  if (thumbnails.length < 2) lightbox.querySelector('.lightbox-controls').hidden = true;
  const readSelection = () => {
    let imageId = '';
    try {
      imageId = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      // Invalid fragments fall back to the first image, without rewriting other page anchors.
    }
    const requested = thumbnails.findIndex((thumbnail) => thumbnail.dataset.imageId === imageId);
    select(requested < 0 ? 0 : requested, false);
  };
  window.addEventListener('hashchange', readSelection);
  window.addEventListener('popstate', readSelection);
  readSelection();
});

document.querySelectorAll('[data-share]').forEach((button) => {
  button.hidden = false;
  button.addEventListener('click', async () => {
    const shareStatus = button.closest('[data-lightbox]')?.querySelector('[data-share-status]');
    const notifyShare = (message) => {
      if (shareStatus) shareStatus.textContent = message;
      else announce(message);
    };
    if (shareStatus) shareStatus.textContent = '';
    const url =
      document.querySelector('[data-gallery]')?.dataset.shareUrl ||
      document.querySelector('link[rel="canonical"]').href;
    try {
      if (navigator.share) await navigator.share({title: button.dataset.title, url});
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        notifyShare('Produktlink kopiert.');
      } else notifyShare(`Produktlink: ${url}`);
    } catch (error) {
      if (error.name !== 'AbortError')
        notifyShare(`Teilen ist hier nicht möglich. Produktlink: ${url}`);
    }
  });
});
// Content stays visible if JavaScript, observers or animation are unavailable.
if (
  'IntersectionObserver' in window &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches
) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal-in');
          observer.unobserve(entry.target);
        }
      });
    },
    {threshold: 0.08},
  );
  document
    .querySelectorAll('.about-layout, .personalization-inner')
    .forEach((section) => observer.observe(section));
}
