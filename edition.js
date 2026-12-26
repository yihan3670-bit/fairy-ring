(() => {
  // iPadOS also advertises a desktop Mac user agent in Safari.
  const tabletMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const handheld = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    tabletMac || navigator.userAgentData?.mobile === true;
  const choice = new URLSearchParams(location.search).get('edition');
  let edition = handheld ? 'mobile' : 'desktop';
  try {
    if (choice === 'auto') sessionStorage.removeItem('ring-edition');
    if (choice === 'desktop' || choice === 'mobile') sessionStorage.setItem('ring-edition', choice);
    edition = sessionStorage.getItem('ring-edition') || edition;
  } catch {
    if (choice === 'desktop' || choice === 'mobile') edition = choice;
  }
  document.documentElement.dataset.edition = edition;
})();
