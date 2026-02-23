(function(){

  function initGallery(wrap){
    if(!wrap || wrap.dataset.ssInit === "1") return;
    wrap.dataset.ssInit = "1";

    const track = wrap.querySelector('.ssBranding__track');
    if(!track) return;

    const AUTO_SPEED = parseFloat(wrap.dataset.autoSpeed || "18");
    const RESUME_AFTER = parseInt(wrap.dataset.resumeAfter || "900");

    let setW = 0;
    let lastT = 0;
    let paused = false;
    let resumeTimer = null;

    let down = false;
    let startX = 0;
    let lastX = 0;
    let moved = 0;
    let activeLink = null;

    function ensureThreeSets(){
      if(track.dataset.ssCloned === "1") return;
      track.dataset.ssCloned = "1";
      const html = track.innerHTML;
      track.innerHTML = html + html + html;
    }

    function recalc(){
      setW = track.scrollWidth / 3;
      if(!setW || !isFinite(setW)) setW = 0;
    }

    function jumpToMiddle(){
      if(setW > 0) wrap.scrollLeft = setW;
    }

    let ticking = false;
    function normalize(){
      if(ticking) return;
      ticking = true;
      requestAnimationFrame(()=>{
        if(setW > 0){
          if(wrap.scrollLeft < setW * 0.5) wrap.scrollLeft += setW;
          else if(wrap.scrollLeft > setW * 1.5) wrap.scrollLeft -= setW;
        }
        ticking = false;
      });
    }

    function pauseAuto(ms){
      paused = true;
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(()=> paused = false, ms ?? RESUME_AFTER);
    }

    function startWhenReady(){
      let tries = 0;
      const max = 100;

      const attempt = () => {
        tries++;
        ensureThreeSets();
        recalc();
        if(setW > 0){
          jumpToMiddle();
          normalize();
          return;
        }
        if(tries < max) setTimeout(attempt, 120);
      };

      attempt();
    }

    startWhenReady();
    window.addEventListener('load', startWhenReady);
    window.addEventListener('resize', startWhenReady);

    wrap.addEventListener('scroll', normalize, { passive:true });

    function tick(t){
      requestAnimationFrame(tick);

      if(!lastT) lastT = t;
      const dt = t - lastT;
      lastT = t;

      if(paused || down) return;

      if(setW <= 0){
        recalc();
        return;
      }

      if(AUTO_SPEED > 0){
        wrap.scrollLeft += (AUTO_SPEED * dt) / 1000;
        normalize();
      }
    }
    requestAnimationFrame(tick);

    wrap.addEventListener('wheel', (e)=>{
      if(Math.abs(e.deltaY) > Math.abs(e.deltaX)){
        e.preventDefault();
        pauseAuto();
        wrap.scrollLeft += e.deltaY;
        normalize();
      } else {
        pauseAuto();
      }
    }, { passive:false });

    wrap.addEventListener('mousedown', (e)=>{
      if(e.button !== 0) return;
      down = true;
      moved = 0;
      startX = lastX = e.clientX;
      activeLink = e.target.closest('a');
      wrap.classList.add('is-dragging');
      pauseAuto(1200);
    });

    document.addEventListener('mousemove', (e)=>{
      if(!down) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved = Math.max(moved, Math.abs(e.clientX - startX));
      wrap.scrollLeft -= dx;
      normalize();
    }, { passive:true });

    document.addEventListener('mouseup', ()=>{
      if(!down) return;
      down = false;
      wrap.classList.remove('is-dragging');

      if(activeLink && moved < 10){
        const href = activeLink.getAttribute('href');
        if(href) window.location.href = href;
      }

      activeLink = null;
      pauseAuto(RESUME_AFTER);
    });

    wrap.addEventListener('touchstart', ()=> pauseAuto(1200), { passive:true });
    wrap.addEventListener('touchend', ()=> pauseAuto(RESUME_AFTER), { passive:true });
  }

  function initAll(){
    document.querySelectorAll('.ssBranding').forEach(initGallery);
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }

})();