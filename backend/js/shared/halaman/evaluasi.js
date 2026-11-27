/* =====================================================
   EVALUASI & RANDOM FOREST LOKAL
   Berjalan langsung dari file HTML. Data tersimpan pada localStorage
   browser/perangkat yang sama.
   ===================================================== */
(() => {
  const FEATURES = ['jenisProduk', 'bidangUsaha', 'tenagaKerja', 'modalUsaha', 'kegiatanUtama'];
  const MODEL_KEY = 'klasumkm-random-forest-v1';
  const CATS = KU.categories;

  const featureValue = (row, key) => {
    if (key === 'tenagaKerja' || key === 'modalUsaha') return Number(row[key]) || 0;
    return String(row[key] || '').trim().toLowerCase();
  };
  const gini = rows => {
    if (!rows.length) return 0;
    const counts = {};
    rows.forEach(r => counts[r.labelKategori] = (counts[r.labelKategori] || 0) + 1);
    return 1 - Object.values(counts).reduce((s,n) => s + (n/rows.length)**2, 0);
  };
  const majority = rows => {
    const counts = {};
    rows.forEach(r => counts[r.labelKategori] = (counts[r.labelKategori] || 0) + 1);
    return Object.entries(counts).sort((a,b) => b[1]-a[1])[0]?.[0] || CATS[0];
  };
  const shuffle = arr => {
    const a = arr.slice();
    for (let i=a.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  };
  function buildTree(rows, depth=0, maxDepth=6) {
    const fallback = majority(rows);
    if (depth >= maxDepth || rows.length < 4 || gini(rows) === 0) return { leaf: fallback };
    const candidates = shuffle(FEATURES).slice(0, Math.max(2, Math.ceil(Math.sqrt(FEATURES.length))));
    let best = null, bestGain = 0, parent = gini(rows);
    for (const key of candidates) {
      const vals = [...new Set(rows.map(r => featureValue(r,key)))];
      const splits = (key === 'tenagaKerja' || key === 'modalUsaha')
        ? vals.sort((a,b)=>a-b).slice(1).map((v,i,a)=> (v + (a[i-1] ?? v))/2)
        : vals.slice(0, 12);
      for (const split of splits) {
        const left = rows.filter(r => (key === 'tenagaKerja' || key === 'modalUsaha') ? featureValue(r,key) <= split : featureValue(r,key) === split);
        const right = rows.filter(r => !left.includes(r));
        if (!left.length || !right.length) continue;
        const gain = parent - (left.length/rows.length)*gini(left) - (right.length/rows.length)*gini(right);
        if (gain > bestGain) { bestGain=gain; best={key,split,numeric:key==='tenagaKerja'||key==='modalUsaha',left,right}; }
      }
    }
    if (!best) return { leaf:fallback };
    return { key:best.key, split:best.split, numeric:best.numeric, left:buildTree(best.left,depth+1,maxDepth), right:buildTree(best.right,depth+1,maxDepth), fallback };
  }
  function predictTree(tree, row) {
    if (tree.leaf) return tree.leaf;
    const v = featureValue(row, tree.key);
    const goLeft = tree.numeric ? v <= tree.split : v === tree.split;
    return predictTree(goLeft ? tree.left : tree.right, row);
  }
  function predictForest(model, row) {
    const votes = {};
    model.trees.forEach(t => { const c=predictTree(t,row); votes[c]=(votes[c]||0)+1; });
    const total=model.trees.length || 1, scores={};
    CATS.forEach(c=>scores[c]=Math.round(((votes[c]||0)/total)*100));
    const category=Object.entries(votes).sort((a,b)=>b[1]-a[1])[0]?.[0] || CATS[0];
    return {category,scores};
  }
  function train(rows) {
    const shuffled=shuffle(rows), cut=Math.max(1,Math.floor(shuffled.length*.8));
    const train=shuffled.slice(0,cut), test=shuffled.slice(cut);
    const trees=Array.from({length:25},()=>buildTree(Array.from({length:train.length},()=>train[Math.floor(Math.random()*train.length)])));
    const model={trees,trainedAt:new Date().toISOString(),features:FEATURES};
    const evaluated=test.length ? test : train;
    const matrix=CATS.map(()=>CATS.map(()=>0)), idx=c=>CATS.indexOf(c);
    let correct=0;
    evaluated.forEach(r=>{const pred=predictForest(model,r).category; matrix[idx(r.labelKategori)][idx(pred)]++; if(pred===r.labelKategori)correct++;});
    const perClass={};
    CATS.forEach((c,i)=>{
      const tp=matrix[i][i], fp=matrix.reduce((s,row,j)=>s+(j===i?0:row[i]),0), fn=matrix[i].reduce((s,v,j)=>s+(j===i?0:v),0);
      const precision=tp+fp?tp/(tp+fp):0, recall=tp+fn?tp/(tp+fn):0;
      perClass[c]={precision,recall,f1:precision+recall?2*precision*recall/(precision+recall):0};
    });
    model.metrics={accuracy:correct/evaluated.length,perClass,matrix,total:rows.length,train:train.length,test:test.length};
    localStorage.setItem(MODEL_KEY,JSON.stringify(model));
    return model;
  }
  window.KUForest={predict(row){const m=JSON.parse(localStorage.getItem(MODEL_KEY)||'null'); if(!m) return null; return predictForest(m,row);}, train, modelKey:MODEL_KEY};

  window.initEvaluasi = function() {
    const button=document.querySelector('[data-action="latih-ulang"]');
    const render=(m)=>{
      const data=m?.metrics || {};
      document.querySelectorAll('[data-eval="total"]').forEach(e=>e.textContent=data.total ?? 0);
      document.querySelectorAll('[data-eval="latih"]').forEach(e=>e.textContent=data.train ?? 0);
      document.querySelectorAll('[data-eval="uji"]').forEach(e=>e.textContent=data.test ?? 0);
      const accuracy=document.querySelector('.metric-grid > div:first-child strong');
      if(accuracy) accuracy.textContent=data.accuracy==null?'—%':`${(data.accuracy*100).toFixed(2)}%`;
      const rows=document.querySelectorAll('.eval-card .table-scroll table')[0]?.querySelectorAll('tbody tr')||[];
      rows.forEach(row=>{const m=data.perClass?.[row.cells[0]?.textContent.trim()]; if(m)[m.precision,m.recall,m.f1].forEach((v,i)=>row.cells[i+1].textContent=`${(v*100).toFixed(1)}%`);});
      document.querySelectorAll('.matrix tbody tr').forEach((row,i)=>(data.matrix?.[i]||[]).forEach((v,j)=>{if(row.cells[j+1])row.cells[j+1].textContent=v;}));
      const last=document.querySelector('[data-eval="last"]'); if(last)last.textContent=m?.trainedAt?new Date(m.trainedAt).toLocaleString('id-ID'):'—';
    };
    // Ambil ulang data dari penyimpanan setiap kali halaman dibuka dan setiap kali
    // tombol pelatihan ditekan, agar data terbaru dari pengguna tidak tertinggal.
    const getEligible=()=>KU.loadData().filter(r=>r.status==='Sudah diperiksa' && CATS.includes(r.labelKategori));
    const refreshCounts=()=>{
      const all=KU.loadData();
      const eligible=getEligible();
      const trainCount=eligible.length ? Math.max(1,Math.floor(eligible.length*.8)) : 0;
      const testCount=Math.max(0,eligible.length-trainCount);
      document.querySelectorAll('[data-eval="total"]').forEach(e=>e.textContent=all.length);
      document.querySelectorAll('[data-eval="latih"]').forEach(e=>e.textContent=trainCount);
      document.querySelectorAll('[data-eval="uji"]').forEach(e=>e.textContent=testCount);
      return {all,eligible};
    };
    const saved=JSON.parse(localStorage.getItem(MODEL_KEY)||'null');
    render(saved);
    refreshCounts();
    // Perbarui angka jika data ditambahkan dari tab browser lain.
    window.addEventListener('storage',event=>{if(!event.key || event.key===KU.STORAGE?.data) refreshCounts();});
    button.addEventListener('click',()=>{
      const {all,eligible}=refreshCounts();
      const categories=[...new Set(eligible.map(r=>r.labelKategori))];
      if(eligible.length<10||categories.length<2){KU.notify(`Data tersimpan ${all.length}; data siap dilatih ${eligible.length}. Diperlukan minimal 10 data diperiksa dan berlabel dari minimal 2 kategori. Saat ini ${categories.length} kategori.`,'error');return;}
      button.disabled=true; button.textContent='Melatih model...';
      try {const m=train(eligible);render(m);refreshCounts();KU.notify(`Random Forest berhasil dilatih menggunakan ${m.metrics.total} data: ${m.metrics.train} data latih dan ${m.metrics.test} data uji.`);}
      catch(e){KU.notify('Pelatihan gagal: '+e.message,'error');}
      finally{button.disabled=false;button.textContent='Latih Ulang Model';}
    });
  };
})();
