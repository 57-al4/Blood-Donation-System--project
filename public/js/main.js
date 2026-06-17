document.addEventListener('DOMContentLoaded',()=>{
  const langToggle = document.querySelector('[data-lang-toggle]');
  if(!langToggle) return;
  langToggle.addEventListener('click',()=>{
    const isUrdu = document.documentElement.getAttribute('lang') === 'ur';
    const next = isUrdu ? 'en' : 'ur';
    // Persist to cookie so server-side i18n picks it up
    document.cookie = `lang=${next}; path=/; max-age=${60*60*24*365}`;
    location.reload();
  });
});
