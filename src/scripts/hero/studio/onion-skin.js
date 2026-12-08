export function createOnionSkin(container) {
  const image = container.ownerDocument.createElement('img');
  image.className = 'studio-onion';
  image.alt = '';
  image.hidden = true;
  image.style.opacity = '0.5';
  container.append(image);
  let objectUrl;
  return {
    setImage(source) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = source instanceof Blob ? URL.createObjectURL(source) : null;
      image.hidden = !source;
      if (source) image.src = objectUrl ?? source;
      else image.removeAttribute('src');
    },
    setOpacity(value) { image.style.opacity = String(Math.min(1, Math.max(0, value))); },
    setBlend(mode) { image.style.mixBlendMode = mode === 'difference' ? 'difference' : 'normal'; },
    setWipe(fraction) { image.style.clipPath = `inset(0 ${100 * (1 - Math.min(1, Math.max(0, fraction)))}% 0 0)`; },
    dispose() { if (objectUrl) URL.revokeObjectURL(objectUrl); image.remove(); },
  };
}
