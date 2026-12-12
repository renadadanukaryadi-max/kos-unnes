/**
 * KosUNNES shared interaction layer. Enhancements are progressive and preserve existing modules.
 */
(function () {
  'use strict';

  function initHeroAutocomplete() {
    var input=document.getElementById('heroQuery');
    var wrap=input&&input.closest('.search-input-wrap');
    if(!input||!wrap||wrap.dataset.autocompleteReady==='true')return;
    wrap.dataset.autocompleteReady='true';

    var clear=document.createElement('button');
    clear.type='button'; clear.className='hero-search-clear';
    clear.setAttribute('aria-label','Hapus kata kunci pencarian');
    clear.innerHTML='<span aria-hidden="true">×</span>';
    wrap.appendChild(clear);

    var list=document.createElement('div');
    list.className='hero-search-suggestions'; list.id='heroSearchSuggestions';
    list.setAttribute('role','listbox'); list.setAttribute('aria-label','Saran kos');
    wrap.appendChild(list);
    input.setAttribute('role','combobox');
    input.setAttribute('aria-autocomplete','list');
    input.setAttribute('aria-controls',list.id);
    input.setAttribute('aria-expanded','false');

    var active=-1, matches=[];
    function norm(v){return String(v||'').toLocaleLowerCase('id-ID').trim();}
    function close(){
      wrap.classList.remove('suggestions-open'); list.innerHTML='';
      input.setAttribute('aria-expanded','false'); input.removeAttribute('aria-activedescendant');
      active=-1; matches=[];
    }
    function choose(i){
      var kos=matches[i]; if(!kos)return;
      input.value=kos.nama||''; clear.hidden=!input.value; close(); input.focus();
    }
    function setActive(i){
      var opts=list.querySelectorAll('[role="option"]'); if(!opts.length)return;
      active=Math.max(0,Math.min(i,opts.length-1));
      opts.forEach(function(el,index){
        var yes=index===active; el.classList.toggle('is-active',yes);
        el.setAttribute('aria-selected',yes?'true':'false');
      });
      input.setAttribute('aria-activedescendant',opts[active].id);
      opts[active].scrollIntoView({block:'nearest'});
    }
    function render(){
      var q=norm(input.value); clear.hidden=!input.value; active=-1;
      if(q.length<2){close();clear.hidden=!input.value;return;}
      var all=typeof AppStorage!=='undefined'?AppStorage.getKosList():[];
      var filtered=all.filter(function(k){
        return norm([k.nama,k.lokasi,k.alamat,k.tipe,(k.fasilitas||[]).join(' ')].join(' ')).indexOf(q)!==-1;
      });
      filtered.sort(function(a,b){
        var an=norm(a.nama),bn=norm(b.nama);
        return (an.indexOf(q)===0?0:1)-(bn.indexOf(q)===0?0:1)||an.localeCompare(bn,'id');
      });
      matches=filtered.slice(0,5);
      list.innerHTML=matches.length?matches.map(function(k,i){
        var name=KosUtils.escapeHTML(k.nama||'Kos');
        var loc=KosUtils.escapeHTML(k.lokasi||'Gunungpati');
        var type=KosUtils.escapeHTML(k.tipe||'Kos');
        var price=KosUtils.formatRupiah(Number(k.harga)||0);
        var status=Number(k.kamarTersedia)>0?'Kamar tersedia':'Kamar penuh';
        return '<button type="button" class="hero-search-option" role="option" aria-selected="false" id="heroSuggestion-'+i+'" data-suggestion-index="'+i+'">'+
          '<span class="hero-search-option-main"><strong>'+name+'</strong><small>'+loc+' · '+type+'</small></span>'+
          '<span class="hero-search-option-meta"><strong>'+price+'</strong><small>'+status+'</small></span></button>';
      }).join(''):'<p class="hero-search-empty">Belum ada kos yang cocok. Coba nama kos atau wilayah lain.</p>';
      wrap.classList.add('suggestions-open'); input.setAttribute('aria-expanded','true');
    }
    input.addEventListener('input',render);
    input.addEventListener('focus',function(){if(input.value.trim().length>=2)render();});
    input.addEventListener('keydown',function(e){
      var opts=list.querySelectorAll('[role="option"]');
      if(e.key==='ArrowDown'&&opts.length){e.preventDefault();setActive(active+1);}
      else if(e.key==='ArrowUp'&&opts.length){e.preventDefault();setActive(active<0?opts.length-1:active-1);}
      else if(e.key==='Enter'&&active>=0){e.preventDefault();choose(active);}
      else if(e.key==='Escape')close();
    });
    list.addEventListener('click',function(e){
      var option=e.target.closest('[data-suggestion-index]');
      if(option)choose(Number(option.dataset.suggestionIndex));
    });
    clear.addEventListener('click',function(){
      input.value='';close();clear.hidden=true;input.focus();
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    document.addEventListener('pointerdown',function(e){if(!wrap.contains(e.target))close();});
    if(input.value.trim().length>=2)render();
    clear.hidden=!input.value;
  }

  function initScrollProgress(){
    if(document.querySelector('.scroll-progress-top'))return;
    var button=document.createElement('button');
    button.type='button';button.className='scroll-progress-top';
    button.setAttribute('aria-label','Kembali ke atas');button.title='Kembali ke atas';
    button.innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle class="scroll-progress-track" cx="20" cy="20" r="16"></circle><circle class="scroll-progress-value" cx="20" cy="20" r="16"></circle></svg><span aria-hidden="true">↑</span>';
    document.body.appendChild(button);
    var pending=false;
    function update(){
      pending=false;
      var root=document.documentElement;
      var max=Math.max(1,root.scrollHeight-window.innerHeight);
      var progress=Math.max(0,Math.min(1,window.scrollY/max));
      button.style.setProperty('--scroll-progress',String(progress));
      button.classList.toggle('is-visible',window.scrollY>420);
    }
    window.addEventListener('scroll',function(){
      if(pending)return;pending=true;window.requestAnimationFrame(update);
    },{passive:true});
    window.addEventListener('resize',update,{passive:true});
    button.addEventListener('click',function(){
      var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({top:0,behavior:reduced?'auto':'smooth'});
    });
    update();
  }
  function init(){initHeroAutocomplete();initScrollProgress();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();