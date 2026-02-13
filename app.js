
const $ = (id)=>document.getElementById(id);

let BANK = [];
let SESSION = null;

function optText(q, letter){
  if(!letter) return "";
  const map={A:q.a,B:q.b,C:q.c,D:q.d};
  return map[letter]||"";
}


function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function loadWrongSet(){
  const wrong = JSON.parse(localStorage.getItem("cy_wrong_ids")||"[]");
  return new Set(wrong);
}
function saveWrongSet(set){
  localStorage.setItem("cy_wrong_ids", JSON.stringify(Array.from(set)));
}
function clearWrongSet(){
  localStorage.removeItem("cy_wrong_ids");
}

function bankByModule(mod){
  return BANK.filter(q => mod==="ALL" ? true : q.module===mod);
}

function startQuiz(mode){
  const mod = $("module").value;
  const n = Math.max(5, Math.min(40, parseInt($("nq").value || "40",10)));
  let pool = bankByModule(mod);

  if(mode==="WRONG"){
    const wrong = loadWrongSet();
    pool = pool.filter(q => wrong.has(q.id));
  }

  if(pool.length===0){
    alert("No hay preguntas disponibles para esa selección.");
    return;
  }

  const pick = shuffle(pool).slice(0, Math.min(n, pool.length));

  SESSION = {
    mod,
    n: pick.length,
    items: pick,
    idx: 0,
    ans: {} // id -> "A"/"B"/"C"/"D"
  };

  show("quiz");
  render();
}

function render(){
  const q = SESSION.items[SESSION.idx];
  $("progress").textContent = `Pregunta ${SESSION.idx+1} / ${SESSION.n}`;
  $("modLabel").textContent = q.module || "—";

  $("qText").textContent = q.q;

  const selected = SESSION.ans[q.id] || "";
  const opts = [
    ["A", q.a],
    ["B", q.b],
    ["C", q.c],
    ["D", q.d],
  ];

  const box = $("opts");
  box.innerHTML = "";
  for(const [k,txt] of opts){
    const div = document.createElement("div");
    div.className = "opt" + (selected===k ? " sel" : "");
    div.onclick = ()=>{
      SESSION.ans[q.id]=k;
      render();
    };
    div.textContent = `${k}) ${txt}`;
    box.appendChild(div);
  }

  $("prev").disabled = SESSION.idx===0;
  $("next").disabled = SESSION.idx===SESSION.n-1;
}

function finish(){
  const wrongSet = loadWrongSet();

  let ok=0, bad=0;
  const review=[];
  for(const q of SESSION.items){
    const user = SESSION.ans[q.id] || "";
    const good = q.correct;
    const isOk = user && user===good;
    if(isOk){ ok++; wrongSet.delete(q.id); }
    else {
      if(user) bad++;
      if(user && user!==good) wrongSet.add(q.id);
      if(user && user!==good){
        review.push({q, user, good});
      }
    }
  }

  saveWrongSet(wrongSet);

  $("k_ok").textContent = ok;
  $("k_bad").textContent = bad;
  const denom = ok+bad;
  $("k_pct").textContent = denom? Math.round((ok/denom)*100)+"%":"0%";

  const rv=$("review");
  rv.innerHTML = "";
  if(review.length===0){
    rv.innerHTML = `<div class="reviewItem"><span class="ok">Sin fallos</span></div>`;
  } else {
    for(const it of review){
      const div=document.createElement("div");
      div.className="reviewItem";
      div.innerHTML = `
        <div><strong>${escapeHtml(it.q.q)}</strong></div>
        <div class="bad">Tu respuesta: ${it.user} — ${escapeHtml(optText(it.q,it.user))}</div>
        <div class="ok">Correcta: ${it.good} — ${escapeHtml(optText(it.q,it.good))}</div>
      `;
      rv.appendChild(div);
    }
  }

  show("results");
}

function show(which){
  $("setup").classList.add("hidden");
  $("quiz").classList.add("hidden");
  $("results").classList.add("hidden");
  $(which).classList.remove("hidden");
}

function escapeHtml(s){
  return (s||"").replace(/[&<>'"]/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"
  }[c]));
}

async function init(){
  BANK = (window.CY_BANK || []);
  $("bankInfo").textContent = `Banco cargado: ${BANK.length} preguntas.`;

  $("start").onclick = ()=>startQuiz("NORMAL");
  $("startWrong").onclick = ()=>startQuiz("WRONG");

  $("prev").onclick = ()=>{ SESSION.idx--; render(); };
  $("next").onclick = ()=>{ SESSION.idx++; render(); };
  $("finish").onclick = finish;
  $("reset").onclick = ()=>{ SESSION=null; show("setup"); };

  $("again").onclick = ()=>{ SESSION=null; show("setup"); };
  $("againWrong").onclick = ()=>startQuiz("WRONG");
  $("clearWrong").onclick = ()=>{
    clearWrongSet();
    alert("Lista de fallos borrada.");
  };

  show("setup");
}
init();
