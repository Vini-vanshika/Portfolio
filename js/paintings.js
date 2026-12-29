// The painting in each cottage, also shown on that project's page.
// Put your files in assets/paintings/ as painting-1.png, painting-2.png and painting-3.png.
// If one is missing, the earlier upload in assets/ is used, and if that is gone too, a simple placeholder.
window.Paintings = (() => {
  const PAINTINGS = {
    gaming: { name: 'painting-1', alt: 'Painting of a white farmhouse above rows of vines, with orange hills behind', colours: ['#F2C7A5', '#C9785A', '#6E8B6A'] },
    // `crop` cuts the wall and table out of the uploaded photo: left, top, width and height as parts of the whole.
    fintech: { name: 'painting-2', alt: 'Painting of tall colourful houses climbing a hill among autumn trees', colours: ['#C9DCE8', '#7C95B8', '#D9A25F'], crop: [0.106, 0.143, 0.770, 0.722] },
    ecommerce: { name: 'painting-3', alt: 'Painting of a snowy mountain above a sunlit river, signed Samuel Earp', colours: ['#BFD8E6', '#6C86A8', '#7FA074'] },
  };
  const placeholder = ([sky, hill, near]) => 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100" width="800" height="1000"><path fill="${sky}" d="M0 0h80v100H0z"/><circle cx="54" cy="30" r="9" fill="#FFF3DC"/><path fill="${hill}" d="M0 62 22 40l16 15 14-9 28 24v30H0z"/><path fill="${near}" d="M0 76q22-14 44-3t36-4v31H0z"/></svg>`);

  // Fills `box` with the painting and resolves with its width divided by its height.
  function hang(box, id, base = '') {
    const { name, alt, colours, crop } = PAINTINGS[id], img = new Image();
    const tries = [{ src: `${base}assets/paintings/${name}.png` }, { src: `${base}assets/${name}.jpeg`, crop }, { src: placeholder(colours), alt: '' }];
    img.decoding = 'async';
    return new Promise((done) => {
      let now;
      const next = () => { now = tries.shift(); if (now) img.src = now.src; };
      img.onerror = next;
      img.onload = () => {
        const [x, y, w, h] = now.crop || [0, 0, 1, 1], ratio = (img.naturalWidth * w) / (img.naturalHeight * h);
        img.alt = now.alt ?? alt;
        img.style.cssText = `position:absolute;max-width:none;width:${100 / w}%;height:${100 / h}%;left:${-100 * x / w}%;top:${-100 * y / h}%`;
        box.style.aspectRatio = ratio;
        box.style.setProperty('--ratio', ratio);
        box.style.setProperty('--sharp', `${Math.round(img.naturalWidth * w * 1.35)}px`); // no larger than it can look good
        box.replaceChildren(img);
        done(ratio);
      };
      next();
    });
  }

  for (const box of document.querySelectorAll('[data-painting]')) hang(box, box.dataset.painting, '../');
  return { hang };
})();
