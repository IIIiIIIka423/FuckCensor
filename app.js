const DATA_URLS=["https://raw.githubusercontent.com/fcensor-data/FkCensorData/main/list_v2.json","https://raw.githubusercontent.com/fcensor-data/FkCensorData/refs/heads/main/list_v2.json"];
const README_URL="https://raw.githubusercontent.com/fcensor-data/FkCensorData/main/README.md";
const PAGE_SIZE=30;let tracks=[];let filtered=[];let shown=0;let activeFilter="all";
const $=id=>document.getElementById(id);
const normalize=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("ru");
function setStatus(text,state=""){const el=$("status");el.className="status "+state;el.lastChild.textContent=" "+text}
function collect(data){const merged=new Map();for(const source of (data.sources||[])){for(const [id,t] of Object.entries(source.tracks||{})){if(!t||!t.title)continue;const artist=(t.artists||[]).map(a=>a.name).filter(Boolean).join(", ");const item={id,title:t.title,artist,cover:t.coverUri||"",hasArtist:!!artist};if(!merged.has(id))merged.set(id,item);else if(!merged.get(id).artist&&artist)merged.get(id).artist=artist;}}return [...merged.values()].sort((a,b)=>a.title.localeCompare(b.title,"ru"))}
function collectReadme(markdown){
  const map=new Map();
  for(const line of markdown.split(/\r?\n/)){
    if(!line.startsWith("|"))continue;
    const cells=line.split("|").map(x=>x.trim());
    if(cells.length<4)continue;
    const track=cells[2].match(/\[([^\]]+)\]\(https?:\/\/music\.yandex\.ru\/track\/(\d+)\)/i);
    if(!track)continue;
    const artists=[...cells[3].matchAll(/\[([^\]]+)\]\(https?:\/\/music\.yandex\.ru\/artist\/\d+\)/gi)].map(m=>m[1]);
    map.set(track[2],{id:track[2],title:track[1],artist:artists.join(", "),cover:"",hasArtist:artists.length>0});
  }
  return [...map.values()];
}
async function load(){
  const sources=[];
  let errors=[];
  try{
    const responses=await Promise.all(DATA_URLS.map(url=>fetch(url,{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()})));
    for(const data of responses)sources.push(...collect(data));
  }catch(e){errors.push(e)}
  try{
    const res=await fetch(README_URL,{cache:"no-cache"});
    if(!res.ok)throw Error("README HTTP "+res.status);
    sources.push(...collectReadme(await res.text()));
  }catch(e){errors.push(e)}
  const unique=new Map();
  for(const t of sources){
    const old=unique.get(String(t.id));
    if(!old)unique.set(String(t.id),t);
    else unique.set(String(t.id),{...old,...t,artist:t.artist||old.artist,hasArtist:!!(t.artist||old.artist),cover:t.cover||old.cover});
  }
  tracks=[...unique.values()].sort((a,b)=>a.title.localeCompare(b.title,"ru"));
  if(tracks.length){setStatus("Каталог загружен","ready");applySearch();return}
  setStatus("Нет соединения","error");
  $("message").textContent="Не удалось загрузить каталог. Проверь интернет-соединение и попробуй обновить страницу.";
  console.error(errors);
}
function applySearch(){const q=normalize($("search").value.trim());filtered=tracks.filter(t=>(activeFilter==="all"||t.hasArtist)&&(!q||normalize(t.title+" "+t.artist).includes(q)));shown=0;$("list").innerHTML="";$("count").textContent=filtered.length.toLocaleString("ru")+" треков";$("results-title").textContent=q?"Результаты поиска":"Каталог";$("message").textContent=filtered.length?"":"Ничего не найдено. Попробуй изменить запрос.";renderMore()}
function renderMore(){const part=filtered.slice(shown,shown+PAGE_SIZE);for(const t of part){const card=document.createElement("article");card.className="track";const cover=document.createElement("div");cover.className="cover";cover.textContent=(t.title.trim()[0]||"♪").toLocaleUpperCase("ru");const info=document.createElement("div");info.className="track-info";const title=document.createElement("div");title.className="track-title";title.textContent=t.title;const artist=document.createElement("div");artist.className="track-artist";artist.textContent=t.artist||"Исполнитель не указан";info.append(title,artist);const link=document.createElement("a");link.className="open-track";link.href="https://music.yandex.ru/track/"+encodeURIComponent(t.id);link.target="_blank";link.rel="noopener noreferrer";link.textContent="ОТКРЫТЬ ↗";link.setAttribute("aria-label","Открыть "+t.title+" в Яндекс Музыке");card.append(cover,info,link);$("list").append(card)}shown+=part.length;$("more").hidden=shown>=filtered.length}
$("search").addEventListener("input",()=>{$("clear").hidden=!$("search").value;applySearch()});
$("clear").addEventListener("click",()=>{$("search").value="";$("clear").hidden=true;applySearch();$("search").focus()});
document.querySelectorAll(".filter").forEach(btn=>btn.addEventListener("click",()=>{activeFilter=btn.dataset.filter;document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b===btn));applySearch()}));
$("more").addEventListener("click",renderMore);
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
load();