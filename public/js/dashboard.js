document.addEventListener("DOMContentLoaded", () => {
  console.log("🚀 FastShip Phase 6 + 7 loaded");

  // ===== Persistence Keys =====
  const LS_ORDERS = "fastship_orders_v1";
  const LS_STORES = "fastship_stores_v1";
  const LS_CUSTOMERS = "fastship_customers_v1";
  const THEME_KEY = "fastship_theme_v1";

  // ===== Load State =====
  const orders = loadJson(LS_ORDERS, seedOrders());
  const stores = loadJson(LS_STORES, seedStores());
  const customers = loadJson(LS_CUSTOMERS, seedCustomers());

  function loadJson(key, fallback){
    const raw = localStorage.getItem(key);
    if (!raw) { localStorage.setItem(key, JSON.stringify(fallback)); return fallback; }
    try { return JSON.parse(raw); } catch { localStorage.setItem(key, JSON.stringify(fallback)); return fallback; }
  }
  function saveAll(){ localStorage.setItem(LS_ORDERS, JSON.stringify(orders)); localStorage.setItem(LS_STORES, JSON.stringify(stores)); localStorage.setItem(LS_CUSTOMERS, JSON.stringify(customers)); }

  function seedOrders(){
    const s = ["TikTokShop","AliExpress","Temu","Amazon","eBay"];
    const p = ["LED Lamp","Phone Case","Keyboard","Laptop Stand","Hub Adapter"];
    const arr=[];
    for(let i=0;i<18;i++){
      const days = Math.floor(Math.random()*9)+1;
      const ord = new Date(); ord.setDate(ord.getDate()-i*2);
      const arrv = new Date(ord); arrv.setDate(ord.getDate()+days);
      arr.push({id:id(), store:pick(s), product:pick(p), order:dstr(ord), arrival:dstr(arrv), days, status: days<=3?"Delivered":days<=6?"In Transit":"Processing"});
    }
    return arr;
  }
  function seedStores(){
    return [
      { id:id(), name:"TikTokShop #1", platform:"TikTokShop", url:"", sync:true, notes:"Primary channel" },
      { id:id(), name:"AliExpress USA", platform:"AliExpress", url:"https://aliexpress.com", sync:false, notes:"Main supplier" }
    ];
  }
  function seedCustomers(){
    return [
      { id:id(), name:"Jane Doe", tiktok:"@janed", region:"USA", notes:"VIP" },
      { id:id(), name:"Carlos M", tiktok:"@carlosm", region:"EU", notes:"—" }
    ];
  }

  // ===== Helpers =====
  const dstr = d => new Date(d).toISOString().slice(0,10);
  const id = () => Math.random().toString(36).slice(2)+Date.now().toString(36);
  const esc = s => String(s||"").replace(/[&<>"']/g, m=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
  const avg = a => a.length? a.reduce((s,x)=>s+x,0)/a.length : 0;

  // ===== Tabs =====
  const tabs = document.querySelectorAll(".tab");
  const views = document.querySelectorAll(".view");
  tabs.forEach(t=>t.addEventListener("click",()=>showView(t.dataset.target)));
  function showView(id){ tabs.forEach(t=>t.classList.toggle("active",t.dataset.target===id)); views.forEach(v=>v.classList.toggle("active",v.id===id)); }
  showView("view-dashboard");

  // ===== Grab Elements (Dashboard) =====
  const storeFilter = document.getElementById("filterStore");
  const productFilter = document.getElementById("filterProduct");
  const statusFilter = document.getElementById("filterStatus");
  const startFilter = document.getElementById("filterStart");
  const endFilter   = document.getElementById("filterEnd");
  const applyBtn    = document.getElementById("filterApply");
  const clearBtn    = document.getElementById("filterClear");
  const nlpQueryInp = document.getElementById("nlpQuery");
  const nlpApplyBtn = document.getElementById("nlpApply");

  const addStoreInp   = document.getElementById("addStore");
  const addProductInp = document.getElementById("addProduct");
  const addOrderInp   = document.getElementById("addOrderDate");
  const addArrivalInp = document.getElementById("addArrivalDate");
  const addStatusInp  = document.getElementById("addStatus");
  const addBtn        = document.getElementById("addBtn");

  const insightsBox = document.getElementById("insightsBox");
  const totalOrdersEl = document.getElementById("totalOrders");
  const avgDaysEl = document.getElementById("avgDays");
  const bestStoreEl = document.getElementById("bestStore");
  const ordersTable = document.getElementById("ordersTable");

  const refreshBtn = document.getElementById("refreshBtn");
  const exportCsv = document.getElementById("exportCsv");
  const exportPdf = document.getElementById("exportPdf");
  const exportJson = document.getElementById("exportJson");

  const aiSummary = document.getElementById("aiSummary");
  const themeToggle = document.getElementById("themeToggle");
  const resetData = document.getElementById("resetData");

  const alertsBar = document.getElementById("alertsBar");
  const alertsList = document.getElementById("alertsList");
  const alertsRefresh = document.getElementById("alertsRefresh");

  // ===== Charts =====
  const trendChart = new Chart(document.getElementById("trendChart"), {
    type:"line", data:{labels:[],datasets:[]},
    options:{ plugins:{legend:{labels:{color:"#e5e7eb"}}}, scales:{x:{ticks:{color:"#9ca3af"}}, y:{ticks:{color:"#9ca3af"}}}, animation:{duration:700, easing:"easeInOutQuart"} }
  });
  const compareChart = new Chart(document.getElementById("compareChart"), {
    type:"bar", data:{labels:[],datasets:[{label:"Avg Days",data:[],backgroundColor:[]}]},
    options:{ plugins:{legend:{labels:{color:"#e5e7eb"}}}, scales:{x:{ticks:{color:"#9ca3af"}}, y:{ticks:{color:"#9ca3af"}}} }
  });
  const heatmapChart = new Chart(document.getElementById("heatmapChart"), {
    type:"bar", data:{labels:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],datasets:[{label:"Avg Days",data:[],backgroundColor:[]}]},
    options:{ plugins:{legend:{labels:{color:"#e5e7eb"}}}, scales:{x:{ticks:{color:"#9ca3af"}}, y:{ticks:{color:"#9ca3af"}}} }
  });

  // ===== Populate store dropdown =====
  refreshStoreDropdown();
  function refreshStoreDropdown(){
    const seen = new Set();
    storeFilter.innerHTML = `<option>All</option>`;
    orders.forEach(o => { if(!seen.has(o.store)){ seen.add(o.store); const opt=document.createElement("option"); opt.textContent=o.store; storeFilter.appendChild(opt);} });
  }

  // ===== Rendering (Dashboard) =====
  let filtered = [...orders];
  function renderAll(){
    renderKpis(filtered);
    renderInsights(filtered);
    renderTable(filtered);
    renderTrend(filtered);
    renderCompare(filtered);
    renderHeatmap(filtered);
    renderReliability(filtered);
    renderAlerts(filtered);
    saveAll();
  }
  function renderKpis(list){
    totalOrdersEl.textContent = String(list.length);
    const a = list.length ? list.reduce((s,o)=>s+o.days,0)/list.length : 0;
    avgDaysEl.textContent = a.toFixed(1);
    bestStoreEl.textContent = bestStore(list) || "—";
  }
  function bestStore(list){
    if(!list.length) return "";
    const by={}; list.forEach(o => (by[o.store]=(by[o.store]||[]).concat(o.days)));
    const arr = Object.entries(by).map(([k,v])=>[k, avg(v)]).sort((a,b)=>a[1]-b[1]);
    return arr[0]?.[0] || "";
  }
  function glowClass(x){ if(x===0) return "neutral-glow"; if(x<=3) return "green-glow"; if(x<=6) return "yellow-glow"; if(x<=8) return "orange-glow"; return "red-glow"; }
  function renderInsights(list){
    const a = list.length ? list.reduce((s,o)=>s+o.days,0)/list.length : 0;
    const cls = glowClass(a);
    const best = bestStore(list) || "—";
    const text = a===0 ? "No data yet" : a<=3 ? "🚀 Excellent performance" : a<=6 ? "⚡ Stable, can improve" : a<=8 ? "📉 Noticeable slowdown" : "❌ Critical delays";
    insightsBox.innerHTML = `
      <div class="insight ${cls}">Overall avg: <b>${a.toFixed(1)}</b> days</div>
      <div class="insight ${cls}">Best store: <b>${best}</b></div>
      <div class="insight ${cls}">${text}</div>
    `;
  }
  function statusBadge(status){
    const s=(status||"").toLowerCase();
    if(s.includes("deliver")) return "status-badge status-delivered";
    if(s.includes("transit")) return "status-badge status-in-transit";
    return "status-badge status-processing";
  }
  function renderTable(list){
    const today = dstr(new Date());
    ordersTable.innerHTML = list.map(o=>{
      const overdue = (o.status!=="Delivered" && o.arrival < today) ? ' class="overdue"' : "";
      return `<tr${overdue}>
        <td>${esc(o.store)}</td>
        <td>${esc(o.product)}</td>
        <td>${o.order}</td>
        <td>${o.arrival}</td>
        <td>${o.days}</td>
        <td><span class="${statusBadge(o.status)}">${o.status}</span></td>
        <td><button data-id="${o.id}" class="btn small js-del">Delete</button></td>
      </tr>`;
    }).join("");
    document.querySelectorAll(".js-del").forEach(btn=>{
      btn.addEventListener("click",()=>{
        const id=btn.getAttribute("data-id");
        const idx=orders.findIndex(x=>x.id===id);
        if(idx>=0){ orders.splice(idx,1); filtered=applyCurrentFilters(); renderAll(); refreshStoreDropdown(); }
      });
    });
  }
  function renderTrend(list){
    const groups={}; list.forEach(o=>{ const k=o.order.slice(0,7); (groups[k]=groups[k]||[]).push(o.days); });
    const labels=Object.keys(groups).sort(); const values=labels.map(k=>avg(groups[k]));
    const last=values.at(-1)??0, prev=values.at(-2)??last, slope=last-prev;
    const forecast=[Math.max(0,last+slope*0.5), Math.max(0,last+slope)];
    const perfColor = last<=3?"#22c55e": last<=6?"#eab308": last<=8?"#f97316":"#ef4444";
    trendChart.data={
      labels:[...labels,"Next","In 2"],
      datasets:[
        {label:"Avg Days / Week", data:[...values,null,null], borderWidth:2, fill:true, borderColor:perfColor, backgroundColor:"rgba(90,140,255,.12)", tension:.35},
        {label:"AI Forecast", data:[...Array(values.length).fill(null), ...forecast], borderWidth:2, borderDash:[6,4], borderColor:"#22c55e", tension:.35, fill:false}
      ]
    };
    trendChart.update();
    aiSummary.innerHTML = `<p><b>Prediction:</b> ${
      forecast[1]<last?"📈 Faster deliveries expected":forecast[1]>last?"📉 Slower trend forecasted":"⚖️ Stable"
    } (avg ${last.toFixed(1)}d)</p>`;
  }
  function renderCompare(list){
    const map={}; list.forEach(o => (map[o.store]=(map[o.store]||[]).concat(o.days)));
    const labels=Object.keys(map).sort(); const values=labels.map(k=>avg(map[k]));
    const colors=values.map(v => v<=3?"rgba(34,197,94,.7)": v<=6?"rgba(234,179,8,.8)": v<=8?"rgba(249,115,22,.85)":"rgba(239,68,68,.9)");
    compareChart.data={labels, datasets:[{label:"Avg Days", data:values, backgroundColor:colors}]};
    compareChart.update();
  }
  function renderHeatmap(list){
    const buckets=Array.from({length:7},()=>[]);
    list.forEach(o => buckets[new Date(o.order).getDay()].push(o.days));
    const vals=buckets.map(a=>a.length?avg(a):0);
    const colors=vals.map(v => v<=3?"rgba(34,197,94,.7)": v<=6?"rgba(234,179,8,.8)": v<=8?"rgba(249,115,22,.85)":"rgba(239,68,68,.9)");
    heatmapChart.data.datasets[0].data=vals; heatmapChart.data.datasets[0].backgroundColor=colors; heatmapChart.update();
  }
  function renderReliability(list){
    const by={}; list.forEach(o => (by[o.store]=(by[o.store]||[]).concat(o)));
    const rows=Object.entries(by).map(([store,arr])=>{
      const a=avg(arr.map(x=>x.days));
      const onTime = arr.filter(x => (new Date(x.arrival)-new Date(x.order))/86400000 <= 7).length;
      const onTimeRate = arr.length? onTime/arr.length : 0;
      const norm=Math.min(1,a/10); const score=Math.max(0, onTimeRate*(1-norm));
      return {store, avgDays:a, onTimeRate, score};
    }).sort((x,y)=>y.score-x.score);
    document.getElementById("reliabilityTable").innerHTML = rows.map(r=>`
      <tr><td>${esc(r.store)}</td><td>${r.avgDays.toFixed(1)}</td><td>${(r.onTimeRate*100).toFixed(0)}%</td><td>${(r.score*100).toFixed(0)}</td></tr>
    `).join("");
  }
  function renderAlerts(list){
    const alerts=[];
    const wmap={}; list.forEach(o=>{ const k=o.order.slice(0,7); (wmap[k]=wmap[k]||[]).push(o.days); });
    const labels=Object.keys(wmap).sort(); const vals=labels.map(k=>avg(wmap[k]));
    if(vals.length>=2){
      const last=vals.at(-1), prev=vals.at(-2), pct=prev?((last-prev)/prev)*100:0;
      if(pct>=20) alerts.push({type:"bad", icon:"🚨", msg:`Average delivery time spiked ${pct.toFixed(0)}% WoW.`});
      else if(pct<=-15) alerts.push({type:"ok", icon:"✅", msg:`Average delivery time improved ${Math.abs(pct).toFixed(0)}% vs last week.`});
    }
    const today=dstr(new Date());
    const overdue=list.filter(o=>o.status!=="Delivered" && o.arrival<today).length;
    if(overdue>=3) alerts.push({type:"bad", icon:"⏰", msg:`${overdue} shipments overdue.`});
    else if(overdue>0) alerts.push({type:"warn", icon:"⏰", msg:`${overdue} shipment(s) overdue — monitor.`});
    const by={}; list.forEach(o => (by[o.store]=(by[o.store]||[]).concat(o.days)));
    const arr=Object.entries(by).map(([k,v])=>({store:k,avg:avg(v),n:v.length})).filter(x=>x.n>=3).sort((a,b)=>a.avg-b.avg);
    if(arr.length>=2){ alerts.push({type:"ok", icon:"🏆", msg:`Best: ${arr[0].store} (${arr[0].avg.toFixed(1)}d)`}); alerts.push({type:"warn", icon:"⚠️", msg:`Slowest: ${arr.at(-1).store} (${arr.at(-1).avg.toFixed(1)}d)`}); }
    if(vals.length>=2){ const slope=vals.at(-1)-vals.at(-2); if(slope>0.6) alerts.push({type:"warn", icon:"🔮", msg:`AI expects slower next period (+${slope.toFixed(1)}d).`}); if(slope<-0.6) alerts.push({type:"ok", icon:"🔮", msg:`AI expects faster next period (${slope.toFixed(1)}d).`}); }
    alertsList.innerHTML = alerts.map(a=>`<div class="alert ${a.type}"><div class="icon">${a.icon}</div><p class="msg">${esc(a.msg)}</p></div>`).join("");
    alertsBar.classList.toggle("hidden", alerts.length===0);
  }

  // ===== Filters (Dashboard) =====
  function applyCurrentFilters(){
    let list=[...orders];
    const s=(storeFilter.value||"All").toLowerCase();
    const p=(productFilter.value||"").toLowerCase();
    const st=(statusFilter.value||"All").toLowerCase();
    const from=startFilter.value? new Date(startFilter.value):null;
    const to=endFilter.value? new Date(endFilter.value):null;
    if(s!=="all") list=list.filter(o=>o.store.toLowerCase()===s);
    if(p) list=list.filter(o=>o.product.toLowerCase().includes(p) || o.store.toLowerCase().includes(p));
    if(st!=="all") list=list.filter(o=>o.status.toLowerCase()===st.toLowerCase());
    if(from) list=list.filter(o=>new Date(o.order)>=from);
    if(to) list=list.filter(o=>new Date(o.order)<=to);
    return list;
  }
  document.getElementById("filterApply")?.addEventListener("click",()=>{ filtered=applyCurrentFilters(); renderAll(); });
  document.getElementById("filterClear")?.addEventListener("click",()=>{ [productFilter,startFilter,endFilter].forEach(i=>i.value=""); storeFilter.value="All"; statusFilter.value="All"; filtered=[...orders]; renderAll(); });
  document.getElementById("nlpApply")?.addEventListener("click",()=>{
    const q=(nlpQueryInp.value||"").toLowerCase(); if(!q.trim()) return;
    const time=parseTimeWindow(q); const store=pickStoreFromQuery(q);
    const status=/deliver/.test(q)?"Delivered":/transit/.test(q)?"In Transit":/process/.test(q)?"Processing":null;
    storeFilter.value = store ? titleCase(store) : "All"; statusFilter.value = status ? titleCase(status) : "All";
    if(time.from) startFilter.value=dstr(time.from); if(time.to) endFilter.value=dstr(time.to);
    filtered=applyCurrentFilters(); renderAll();
  });
  function titleCase(s){ return s.split(" ").map(x=>x[0]?.toUpperCase()+x.slice(1)).join(" "); }
  function pickStoreFromQuery(q){ const names=[...new Set(orders.map(o=>o.store.toLowerCase()))]; return names.find(n=>q.includes(n.replace(/\s+/g,'').toLowerCase())) || names.find(n=>q.includes(n.toLowerCase())); }
  function parseTimeWindow(q){ const now=new Date(); const res={from:null,to:null};
    if(/today/.test(q)){ res.from=new Date(now); res.to=new Date(now); }
    else if(/yesterday/.test(q)){ const d=new Date(now); d.setDate(d.getDate()-1); res.from=d; res.to=d; }
    else if(/last\s+week/.test(q)){ const d=new Date(now); const end=new Date(d); end.setDate(d.getDate()-d.getDay()); const start=new Date(end); start.setDate(end.getDate()-6); res.from=start; res.to=end; }
    else if(/last\s+month/.test(q)){ const start=new Date(now.getFullYear(), now.getMonth()-1,1); const end=new Date(now.getFullYear(), now.getMonth(),0); res.from=start; res.to=end; }
    else if(/past\s+(\d+)\s+days?/.test(q)){ const n=+q.match(/past\s+(\d+)\s+days?/)[1]; const start=new Date(now); start.setDate(now.getDate()-n); res.from=start; res.to=now; }
    return res;
  }

  // ===== Add order (ETA if arrival empty) =====
  addBtn?.addEventListener("click", ()=>{
    const store=(addStoreInp.value||"TikTokShop").trim();
    const product=(addProductInp.value||"Sample Product").trim();
    const orderDate=addOrderInp.value? new Date(addOrderInp.value):new Date();
    let arrivalDate=addArrivalInp.value? new Date(addArrivalInp.value):null;
    const status=addStatusInp.value;
    if(!arrivalDate){
      const last10=[...orders].slice(-10);
      const ad=last10.length? Math.round(last10.reduce((s,o)=>s+o.days,0)/last10.length):5;
      arrivalDate=new Date(orderDate); arrivalDate.setDate(orderDate.getDate()+Math.max(1,ad));
    }
    const days=Math.max(1, Math.round((arrivalDate-orderDate)/86400000));
    orders.push({id:id(), store, product, order:dstr(orderDate), arrival:dstr(arrivalDate), days, status});
    filtered=applyCurrentFilters(); renderAll(); refreshStoreDropdown(); alert("✅ Order added");
  });

  // ===== Tracking sync (simulation) =====
  setInterval(()=>{
    const today=new Date(); let changed=false;
    orders.forEach(o=>{
      if(o.status!=="Delivered"){
        const arr=new Date(o.arrival);
        if(today-arr>86400000){ o.status="Delivered"; changed=true; }
        const ord=new Date(o.order); const half=new Date(ord); half.setDate(ord.getDate()+Math.floor(o.days/2));
        if(o.status==="Processing" && today>=half){ o.status="In Transit"; changed=true; }
      }
    });
    if(changed){ filtered=applyCurrentFilters(); renderAll(); }
  }, 20000);

  // ===== Exports =====
  exportCsv?.addEventListener("click", ()=>downloadBlob(csvFrom(filtered), `fastship_${Date.now()}.csv`, "text/csv"));
  exportJson?.addEventListener("click", ()=>downloadBlob(new Blob([JSON.stringify(filtered,null,2)],{type:"application/json"}), `fastship_${Date.now()}.json`));
  exportPdf?.addEventListener("click", ()=>{ const w=window.open("", "_blank"); w.document.write(`<html><head><title>FastShip Export</title></head><body><h2>FastShip Orders</h2>${document.querySelector(".table-wrap").innerHTML}<script>window.onload=()=>{window.print(); setTimeout(()=>window.close(),300);}<\/script></body></html>`); w.document.close(); });
  function csvFrom(list){ const rows=[["Store","Product","Order","Arrival","Days","Status"]]; list.forEach(o=>rows.push([o.store,o.product,o.order,o.arrival,o.days,o.status])); const csv=rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(",")).join("\n"); return new Blob([csv],{type:"text/csv"}); }
  function downloadBlob(blob, filename, type){ const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=filename; a.click(); URL.revokeObjectURL(a.href); }

  // ===== Theme & reset =====
  const savedTheme=localStorage.getItem(THEME_KEY);
  if(savedTheme==="light"){ document.body.classList.add("light"); const t=document.getElementById("themeToggle"); if(t) t.checked=true; }
  document.getElementById("themeToggle")?.addEventListener("change",(e)=>{ if(e.target.checked){ document.body.classList.add("light"); localStorage.setItem(THEME_KEY,"light"); } else { document.body.classList.remove("light"); localStorage.setItem(THEME_KEY,"dark"); }});
  resetData?.addEventListener("click", ()=>{ localStorage.removeItem(LS_ORDERS); localStorage.removeItem(LS_STORES); localStorage.removeItem(LS_CUSTOMERS); location.reload(); });

  // ===== Alerts refresh =====
  alertsRefresh?.addEventListener("click", ()=>renderAlerts(filtered));

  // ===== STORES (Phase 7) =====
  const storeSearch = document.getElementById("storeSearch");
  const storeAddBtn = document.getElementById("storeAddBtn");
  const storesGrid = document.getElementById("storesGrid");
  const storeForm = document.getElementById("storeForm");
  const sfName = document.getElementById("sfName");
  const sfPlatform = document.getElementById("sfPlatform");
  const sfUrl = document.getElementById("sfUrl");
  const sfSync = document.getElementById("sfSync");
  const sfNotes = document.getElementById("sfNotes");
  const sfSave = document.getElementById("sfSave");

  let editingStoreId = null;

  storeAddBtn?.addEventListener("click", ()=>{
    storeForm.classList.remove("hidden"); editingStoreId=null;
    sfName.value=""; sfPlatform.value="TikTokShop"; sfUrl.value=""; sfSync.checked=true; sfNotes.value="";
  });

  sfSave?.addEventListener("click", ()=>{
    const payload = {
      id: editingStoreId || id(),
      name: sfName.value.trim() || "Untitled Store",
      platform: sfPlatform.value,
      url: sfUrl.value.trim(),
      sync: !!sfSync.checked,
      notes: sfNotes.value.trim()
    };
    if(editingStoreId){
      const idx = stores.findIndex(s=>s.id===editingStoreId);
      if(idx>=0) stores[idx]=payload;
    } else {
      stores.push(payload);
    }
    storeForm.classList.add("hidden"); renderStores(); saveAll();
  });

  function storeReliabilityScore(name){
    const related = orders.filter(o => o.store.toLowerCase() === String(name||"").toLowerCase());
    if(!related.length) return {avgDays:0,onTimeRate:0,score:0};
    const a=avg(related.map(x=>x.days));
    const onTime = related.filter(x => (new Date(x.arrival)-new Date(x.order))/86400000 <= 7).length;
    const rate = onTime/related.length;
    const score = Math.max(0, rate * (1-Math.min(1,a/10)));
    return {avgDays:a, onTimeRate:rate, score};
  }

  function renderStores(){
    const term = (storeSearch?.value||"").toLowerCase();
    const list = stores.filter(s => [s.name,s.platform,s.notes].join(" ").toLowerCase().includes(term));
    storesGrid.innerHTML = list.map(s=>{
      const init = (s.name||"?").trim()[0]?.toUpperCase()||"?";
      const r = storeReliabilityScore(s.name);
      const score = Math.round(r.score*100);
      const badgeClass = score>=75?"badge-green": score>=45?"badge-yellow":"badge-red";
      return `
        <div class="store-card">
          <div class="card-headline">
            <div style="display:flex;align-items:center;gap:10px">
              <div class="avatar">${esc(init)}</div>
              <div>
                <div style="font-weight:800">${esc(s.name)}</div>
                <div class="store-meta">
                  <span>${esc(s.platform)}</span>
                  ${s.url ? `<a href="${esc(s.url)}" target="_blank">Supplier</a>` : ``}
                </div>
              </div>
            </div>
            <span class="badge-pill ${badgeClass}">Score ${score}</span>
          </div>
          <div class="store-meta">
            <span>Avg: ${r.avgDays.toFixed(1)}d</span>
            <span>On-time: ${(r.onTimeRate*100).toFixed(0)}%</span>
            <span>${s.sync ? "Auto-sync: ON" : "Auto-sync: OFF"}</span>
          </div>
          <div class="muted">Notes: ${esc(s.notes||"—")}</div>
          <div class="store-actions">
            <button class="btn small" data-act="edit" data-id="${s.id}">Edit</button>
            <button class="btn small" data-act="toggle" data-id="${s.id}">${s.sync?"Disable":"Enable"} Sync</button>
            <button class="btn small" data-act="del" data-id="${s.id}">Delete</button>
          </div>
        </div>
      `;
    }).join("");

    storesGrid.querySelectorAll("button[data-id]").forEach(btn=>{
      const id = btn.getAttribute("data-id");
      const act = btn.getAttribute("data-act");
      btn.addEventListener("click", ()=>{
        const idx = stores.findIndex(x=>x.id===id);
        if(idx<0) return;
        if(act==="edit"){
          editingStoreId=id; storeForm.classList.remove("hidden");
          sfName.value=stores[idx].name; sfPlatform.value=stores[idx].platform;
          sfUrl.value=stores[idx].url; sfSync.checked=!!stores[idx].sync; sfNotes.value=stores[idx].notes||"";
        } else if(act==="toggle"){
          stores[idx].sync=!stores[idx].sync; renderStores(); saveAll();
        } else if(act==="del"){
          stores.splice(idx,1); renderStores(); saveAll();
        }
      });
    });
  }
  storeSearch?.addEventListener("input", renderStores);

  // ===== CUSTOMERS (Phase 7) =====
  const custSearch = document.getElementById("custSearch");
  const custAddBtn = document.getElementById("custAddBtn");
  const customersGrid = document.getElementById("customersGrid");
  const custForm = document.getElementById("custForm");
  const cfName = document.getElementById("cfName");
  const cfTikTok = document.getElementById("cfTikTok");
  const cfRegion = document.getElementById("cfRegion");
  const cfNotes = document.getElementById("cfNotes");
  const cfSave = document.getElementById("cfSave");
  let editingCustId = null;

  custAddBtn?.addEventListener("click", ()=>{
    custForm.classList.remove("hidden"); editingCustId=null;
    cfName.value=""; cfTikTok.value=""; cfRegion.value=""; cfNotes.value="";
  });
  cfSave?.addEventListener("click", ()=>{
    const payload = {
      id: editingCustId || id(),
      name: cfName.value.trim() || "Unnamed",
      tiktok: cfTikTok.value.trim(),
      region: cfRegion.value.trim(),
      notes: cfNotes.value.trim()
    };
    if(editingCustId){
      const idx = customers.findIndex(c=>c.id===editingCustId);
      if(idx>=0) customers[idx]=payload;
    } else {
      customers.push(payload);
    }
    custForm.classList.add("hidden"); renderCustomers(); saveAll();
  });

  function customerOrderCount(nameOrHandle){
    const term = String(nameOrHandle||"").toLowerCase().replace(/^@/,"");
    // In a real system we'd link orders to customers; for demo, randomish estimate by handle hash:
    return orders.filter(o => o.product.toLowerCase().includes(term)).length; // lightweight proxy
  }

  function renderCustomers(){
    const term = (custSearch?.value||"").toLowerCase();
    const list = customers.filter(c => [c.name,c.tiktok,c.region,c.notes].join(" ").toLowerCase().includes(term));
    customersGrid.innerHTML = list.map(c=>{
      const init = (c.name||"?").trim()[0]?.toUpperCase() || "?";
      const lo = customerOrderCount(c.tiktok || c.name);
      return `
        <div class="cust-card">
          <div class="card-headline">
            <div style="display:flex;align-items:center;gap:10px">
              <div class="avatar">${esc(init)}</div>
              <div>
                <div style="font-weight:800">${esc(c.name)}</div>
                <div class="cust-meta">
                  <span>${esc(c.tiktok||"@unknown")}</span>
                  <span>${esc(c.region||"—")}</span>
                </div>
              </div>
            </div>
            <span class="badge-pill">Orders ~ ${lo}</span>
          </div>
          <div class="muted">Notes: ${esc(c.notes||"—")}</div>
          <div class="cust-actions">
            <button class="btn small" data-cact="edit" data-id="${c.id}">Edit</button>
            <button class="btn small" data-cact="del" data-id="${c.id}">Delete</button>
          </div>
        </div>
      `;
    }).join("");

    customersGrid.querySelectorAll("button[data-id]").forEach(btn=>{
      const id = btn.getAttribute("data-id");
      const act = btn.getAttribute("data-cact");
      btn.addEventListener("click", ()=>{
        const idx = customers.findIndex(x=>x.id===id);
        if(idx<0) return;
        if(act==="edit"){
          editingCustId=id; custForm.classList.remove("hidden");
          cfName.value=customers[idx].name; cfTikTok.value=customers[idx].tiktok||"";
          cfRegion.value=customers[idx].region||""; cfNotes.value=customers[idx].notes||"";
        } else if(act==="del"){
          customers.splice(idx,1); renderCustomers(); saveAll();
        }
      });
    });
  }

  // ===== Initialize =====
  filtered=[...orders];
  renderAll();
  renderStores();
  renderCustomers();

  // ===== Misc Buttons =====
  refreshBtn?.addEventListener("click", ()=>renderAll());
});
