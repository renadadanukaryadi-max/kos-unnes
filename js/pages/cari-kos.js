/**
 * Search page controller: all results and controls are driven by the existing kos store.
 */
document.addEventListener('DOMContentLoaded', () => {
  NavbarModule.render('cari');
  const grid=document.getElementById('cariKosGrid');
  const countEl=document.getElementById('resultsCount');
  const keywordInput=document.getElementById('searchKeyword');
  const lokasiSelect=document.getElementById('filterLokasi');
  const tipeSelect=document.getElementById('filterTipe');
  const minHargaInput=document.getElementById('filterMinHarga');
  const maxHargaInput=document.getElementById('filterMaxHarga');
  const priceRange=document.getElementById('filterPriceRange');
  const priceRangeLabel=document.getElementById('filterPriceRangeLabel');
  const jarakSelect=document.getElementById('filterJarak');
  const tersediaCheckbox=document.getElementById('filterTersedia');
  const fasilitasCheckboxes=document.querySelectorAll('#filterFasilitasList input[type="checkbox"]');
  const sortSelect=document.getElementById('sortKos');
  const resetBtn=document.getElementById('resetFilterBtn');
  const filterPanel=document.getElementById('filterPanel');
  const mobileFilterToggle=document.getElementById('mobileFilterToggle');
  const activeFilterBadge=document.getElementById('activeFilterCount');
  const activeFilterChips=document.getElementById('activeFilterChips');
  const locationQuickChips=document.getElementById('locationQuickChips');
  const compareBar=document.getElementById('compareSelectionBar');
  const compareCount=document.getElementById('compareSelectionCount');
  const openCompareBtn=document.getElementById('openCompareBtn');
  const clearCompareBtn=document.getElementById('clearCompareBtn');
  const selectedForCompare=new Set();
  let currentView='grid';

  const urlParams=new URLSearchParams(window.location.search);
  if(urlParams.has('q'))keywordInput.value=urlParams.get('q');
  if(urlParams.has('lokasi'))lokasiSelect.value=urlParams.get('lokasi');
  if(urlParams.has('tipe'))tipeSelect.value=urlParams.get('tipe');
  if(urlParams.has('minHarga'))minHargaInput.value=urlParams.get('minHarga');
  if(urlParams.has('maxHarga'))maxHargaInput.value=urlParams.get('maxHarga');
  if(urlParams.has('jarak'))jarakSelect.value=urlParams.get('jarak');
  if(urlParams.get('tersedia')==='1')tersediaCheckbox.checked=true;
  if(urlParams.has('sort'))sortSelect.value=urlParams.get('sort');
  if(urlParams.has('fasilitas')){
    const picked=urlParams.get('fasilitas').split(',').map((s)=>s.trim());
    fasilitasCheckboxes.forEach((cb)=>{cb.checked=picked.includes(cb.value);});
  }

  function formatPrice(value){return KosUtils.formatRupiah(Number(value)||0);}
  function selectedFacilities(){return Array.from(fasilitasCheckboxes).filter((cb)=>cb.checked).map((cb)=>cb.value);}
  function initializePriceRange(){
    const prices=AppStorage.getKosList().map((k)=>Number(k.harga)||0);
    const ceiling=Math.max(50000,Math.ceil(Math.max(0,...prices)/50000)*50000);
    priceRange.min='0';priceRange.max=String(ceiling);priceRange.step='50000';
    const requested=Number(maxHargaInput.value)||ceiling;
    priceRange.value=String(Math.min(ceiling,requested));
    updatePriceLabel();
  }
  function updatePriceLabel(){
    const ceiling=Number(priceRange.max)||Number(priceRange.value);
    const value=Number(priceRange.value);
    priceRangeLabel.textContent=value>=ceiling?'Semua harga':'Maks. '+formatPrice(value);
  }
  function criteria(){
    return{
      keyword:keywordInput.value,lokasi:lokasiSelect.value,tipe:tipeSelect.value,
      minHarga:Number(minHargaInput.value)||0,maxHarga:Number(maxHargaInput.value)||0,
      maxJarak:Number(jarakSelect.value)||0,hanyaTersedia:tersediaCheckbox.checked,
      fasilitas:selectedFacilities(),sortBy:sortSelect.value
    };
  }
  function syncUrl(c){
    const p=new URLSearchParams();
    if(c.keyword.trim())p.set('q',c.keyword.trim());
    if(c.lokasi)p.set('lokasi',c.lokasi);
    if(c.tipe)p.set('tipe',c.tipe);
    if(c.minHarga>0)p.set('minHarga',String(c.minHarga));
    if(c.maxHarga>0)p.set('maxHarga',String(c.maxHarga));
    if(c.maxJarak>0)p.set('jarak',String(c.maxJarak));
    if(c.hanyaTersedia)p.set('tersedia','1');
    if(c.fasilitas.length)p.set('fasilitas',c.fasilitas.join(','));
    if(c.sortBy!=='default')p.set('sort',c.sortBy);
    const qs=p.toString();
    window.history.replaceState({},'',qs?'cari-kos.html?'+qs:'cari-kos.html');
  }
  function renderLocations(all,selected){
    const values=Array.from(new Set(all.map((k)=>String(k.lokasi||'').trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'id'));
    locationQuickChips.innerHTML=[
      '<button type="button" class="location-chip'+(!selected?' active':'')+'" data-location="" aria-pressed="'+(!selected)+'">Semua wilayah</button>',
      ...values.map((v)=>'<button type="button" class="location-chip'+(selected===v?' active':'')+'" data-location="'+KosUtils.escapeHTML(v)+'" aria-pressed="'+(selected===v)+'">'+KosUtils.escapeHTML(v)+'</button>')
    ].join('');
  }
  function renderActiveFilters(c){
    const chips=[];
    function add(key,label,value){
      chips.push('<button type="button" class="active-filter-chip" data-remove-filter="'+key+'"'+(value?' data-filter-value="'+KosUtils.escapeHTML(value)+'"':'')+'>'+KosUtils.escapeHTML(label)+' <span aria-hidden="true">×</span><span class="sr-only">Hapus filter</span></button>');
    }
    if(c.keyword.trim())add('keyword','Kata: '+c.keyword.trim());
    if(c.lokasi)add('lokasi',c.lokasi);
    if(c.tipe)add('tipe',c.tipe);
    if(c.minHarga>0)add('minHarga','Min '+formatPrice(c.minHarga));
    if(c.maxHarga>0)add('maxHarga','Maks '+formatPrice(c.maxHarga));
    if(c.maxJarak>0)add('jarak','≤ '+c.maxJarak+' km');
    if(c.hanyaTersedia)add('tersedia','Kamar tersedia');
    c.fasilitas.forEach((v)=>add('fasilitas',v,v));
    activeFilterChips.innerHTML=chips.length?'<span class="active-filter-label">Filter aktif</span>'+chips.join('')+'<button type="button" class="active-filter-clear" data-remove-filter="all">Hapus semua</button>':'';
  }
  function updateBadges(c){
    const count=(c.keyword.trim()?1:0)+(c.lokasi?1:0)+(c.tipe?1:0)+((c.minHarga>0||c.maxHarga>0)?1:0)+(c.maxJarak>0?1:0)+(c.hanyaTersedia?1:0)+c.fasilitas.length;
    activeFilterBadge.textContent=count;
    activeFilterBadge.style.display=count?'inline-flex':'none';
  }
  function updateCompareBar(){
    const n=selectedForCompare.size;
    compareBar.hidden=n===0;compareCount.textContent=String(n);openCompareBtn.disabled=n<2;
    grid.querySelectorAll('[data-compare-id]').forEach((button)=>{
      const selected=selectedForCompare.has(button.dataset.compareId);
      button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));
      const span=button.querySelector('span');if(span)span.textContent=selected?'Dipilih':'Bandingkan';
    });
  }
  function render(){
    const all=AppStorage.getKosList();const c=criteria();
    syncUrl(c);updateBadges(c);renderActiveFilters(c);renderLocations(all,c.lokasi);
    const filtered=FilterModule.apply(all,c);
    countEl.innerHTML='Menampilkan <strong>'+filtered.length+'</strong> dari <strong>'+all.length+'</strong> kos';
    grid.classList.toggle('is-list-view',currentView==='list');
    if(!filtered.length){
      grid.innerHTML='<div class="empty-state" style="grid-column:1 / -1;"><div class="empty-state-icon"><i data-lucide="search-x" width="26" height="26" aria-hidden="true"></i></div><h3>Kos tidak ditemukan</h3><p>Tidak ada kos yang sesuai. Hapus satu atau beberapa filter, atau reset pencarian.</p><button type="button" class="btn btn-primary btn-sm" id="emptyResetBtn">Reset Filter</button></div>';
    }else{
      grid.innerHTML=filtered.map((k)=>KosUtils.renderKosCard(k)).join('');
      grid.querySelectorAll('.kos-card').forEach((card,index)=>{
        card.classList.add('kos-card-animate');card.style.animationDelay=Math.min(index,5)*35+'ms';
      });
    }
    KosUtils.refreshIcons();updateCompareBar();
  }
  function reset(){
    keywordInput.value='';lokasiSelect.value='';tipeSelect.value='';
    minHargaInput.value='';maxHargaInput.value='';jarakSelect.value='';
    tersediaCheckbox.checked=false;fasilitasCheckboxes.forEach((cb)=>{cb.checked=false;});
    sortSelect.value='default';priceRange.value=priceRange.max;updatePriceLabel();render();
    KosUtils.showToast('Semua filter pencarian telah direset.',false,'info');
  }
  function removeFilter(key,value){
    if(key==='all'){reset();return;}
    if(key==='keyword')keywordInput.value='';
    if(key==='lokasi')lokasiSelect.value='';
    if(key==='tipe')tipeSelect.value='';
    if(key==='minHarga')minHargaInput.value='';
    if(key==='maxHarga'){maxHargaInput.value='';priceRange.value=priceRange.max;updatePriceLabel();}
    if(key==='jarak')jarakSelect.value='';
    if(key==='tersedia')tersediaCheckbox.checked=false;
    if(key==='fasilitas')fasilitasCheckboxes.forEach((cb)=>{if(cb.value===value)cb.checked=false;});
    render();
  }
  function openCompare(){
    const all=AppStorage.getKosList();
    const selected=Array.from(selectedForCompare).map((id)=>all.find((k)=>k.id===id)).filter(Boolean);
    if(selected.length<2){KosUtils.showToast('Pilih minimal 2 kos untuk membandingkan.',true);return;}
    const rows=[
      ['Harga / bulan',(k)=>formatPrice(k.harga)],['Wilayah',(k)=>k.lokasi||'—'],
      ['Tipe',(k)=>k.tipe||'—'],['Jarak',(k)=>k.jarakText||'—'],
      ['Kamar tersedia',(k)=>(Number(k.kamarTersedia)||0)+' / '+(Number(k.totalKamar)||'—')],
      ['Fasilitas',(k)=>(k.fasilitas||[]).join(', ')||'—']
    ];
    const overlay=document.createElement('div');
    overlay.className='kos-compare-backdrop open';overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','kosCompareTitle');
    overlay.innerHTML='<section class="kos-compare-dialog"><header><div><p>Perbandingan kos</p><h2 id="kosCompareTitle">Bandingkan pilihanmu</h2></div><button type="button" class="kos-dialog-close" aria-label="Tutup perbandingan">×</button></header><div class="kos-compare-scroll"><table><thead><tr><th>Detail</th>'+selected.map((k)=>'<th>'+KosUtils.escapeHTML(k.nama)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((row)=>'<tr><th>'+row[0]+'</th>'+selected.map((k)=>'<td>'+KosUtils.escapeHTML(row[1](k))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></section>';
    document.body.appendChild(overlay);
    const close=()=>{overlay.remove();document.removeEventListener('keydown',onKey);};
    const onKey=(event)=>{if(event.key==='Escape')close();};
    document.addEventListener('keydown',onKey);
    overlay.querySelector('.kos-dialog-close').addEventListener('click',close);
    overlay.addEventListener('click',(event)=>{if(event.target===overlay)close();});
  }

  const closeMobileFilter=document.getElementById('closeMobileFilter');
  function setMobileFilterOpen(open){
    filterPanel.classList.toggle('mobile-open',open);
    document.body.classList.toggle('filter-sheet-open',open);
    mobileFilterToggle.setAttribute('aria-expanded',String(open));
    if(open)closeMobileFilter.focus();
    else mobileFilterToggle.focus();
  }
  mobileFilterToggle.addEventListener('click',()=>setMobileFilterOpen(!filterPanel.classList.contains('mobile-open')));
  closeMobileFilter.addEventListener('click',()=>setMobileFilterOpen(false));
  document.addEventListener('pointerdown',(event)=>{
    if(document.body.classList.contains('filter-sheet-open')&&!filterPanel.contains(event.target)&&!mobileFilterToggle.contains(event.target)){
      setMobileFilterOpen(false);
    }
  });
  document.addEventListener('keydown',(event)=>{
    if(event.key==='Escape'&&document.body.classList.contains('filter-sheet-open'))setMobileFilterOpen(false);
  });
  [keywordInput,lokasiSelect,tipeSelect,minHargaInput,maxHargaInput,jarakSelect,tersediaCheckbox,sortSelect,...fasilitasCheckboxes]
    .forEach((el)=>{
      el.addEventListener('input',()=>{
        if(el===maxHargaInput){
          const max=Number(priceRange.max);const value=Number(maxHargaInput.value)||max;
          priceRange.value=String(Math.min(max,Math.max(0,value)));updatePriceLabel();
        }
        render();
      });
      el.addEventListener('change',render);
    });
  priceRange.addEventListener('input',()=>{
    const max=Number(priceRange.max);const value=Number(priceRange.value);
    maxHargaInput.value=value>=max?'':String(value);updatePriceLabel();render();
  });
  resetBtn.addEventListener('click',reset);
  grid.addEventListener('click',(event)=>{
    if(event.target.closest('#emptyResetBtn')){reset();return;}
    const preview=event.target.closest('[data-quickview-id]');
    if(preview){
      event.stopPropagation();
      const kos=AppStorage.getKosList().find((k)=>k.id===preview.dataset.quickviewId);
      if(kos)KosUtils.openKosQuickView(kos);
      return;
    }
    const compare=event.target.closest('[data-compare-id]');
    if(compare){
      event.stopPropagation();const id=compare.dataset.compareId;
      if(selectedForCompare.has(id))selectedForCompare.delete(id);
      else if(selectedForCompare.size<3)selectedForCompare.add(id);
      else{KosUtils.showToast('Perbandingan dibatasi maksimal 3 kos.',true);return;}
      updateCompareBar();
    }
  });
  locationQuickChips.addEventListener('click',(event)=>{
    const chip=event.target.closest('[data-location]');if(!chip)return;
    lokasiSelect.value=chip.dataset.location;render();
  });
  activeFilterChips.addEventListener('click',(event)=>{
    const chip=event.target.closest('[data-remove-filter]');
    if(chip)removeFilter(chip.dataset.removeFilter,chip.dataset.filterValue||'');
  });
  document.querySelectorAll('[data-view]').forEach((button)=>{
    button.addEventListener('click',()=>{
      currentView=button.dataset.view==='list'?'list':'grid';
      document.querySelectorAll('[data-view]').forEach((item)=>{
        const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));
      });
      grid.classList.toggle('is-list-view',currentView==='list');
    });
  });
  clearCompareBtn.addEventListener('click',()=>{selectedForCompare.clear();updateCompareBar();});
  openCompareBtn.addEventListener('click',openCompare);
  KosUtils.bindFavoriteButtons(grid);
  initializePriceRange();render();
  if(typeof AppSync!=='undefined'){
    AppSync.onDataChange((key)=>{if(key===AppStorage.KEYS.KOS||key===AppStorage.KEYS.FAVORITES)render();});
  }
});