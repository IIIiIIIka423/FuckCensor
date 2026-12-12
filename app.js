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
  try{
    const response=await fetch("./catalog.json",{cache:"no-cache"});
    if(!response.ok)throw Error("HTTP "+response.status);
    const data=await response.json();
    tracks=data.filter(t=>t&&t.id&&t.title).map(t=>({...t,hasArtist:!!t.artist}));
    if(!tracks.length)throw Error("Каталог пуст");
    tracks.sort((a,b)=>a.title.localeCompare(b.title,"ru"));
    setStatus("Каталог загружен: "+tracks.length,"ready");
    applySearch();
  }catch(error){
    setStatus("Ошибка загрузки","error");
    $("message").textContent="Не удалось загрузить локальный каталог. Обнови страницу позже.";
    console.error(error);
  }
}
function extractTrackId(input){
  let candidate=String(input||"").trim();
  // Google redirect links can contain a Yandex URL in the q parameter.
  for(let depth=0;depth<5;depth++){
    const direct=candidate.match(/(?:^|\/)track\/(\d+)(?:[/?#&]|$)/i)||candidate.match(/^\s*(\d+)\s*$/);
    if(direct)return direct[1];
    let next="";
    try{
      const parsed=new URL(candidate);
      for(const key of ["q","url","u","target","redirect_url"]){
        const value=parsed.searchParams.get(key);
        if(value && value!==candidate){next=value;break;}
      }
    }catch{}
    if(!next){
      try{next=decodeURIComponent(candidate)}catch{}
    }
    if(!next||next===candidate)break;
    candidate=next;
  }
  const fallback=candidate.match(/\/track\/(\d+)/i);
  return fallback?fallback[1]:"";
}
function applySearch(){const raw=$("search").value.trim();const requestedId=extractTrackId(raw);const q=requestedId?"":normalize(raw);filtered=tracks.filter(t=>(activeFilter==="all"||t.hasArtist)&&(requestedId?requestedId===String(t.id):(!q||normalize(t.title+" "+t.artist).includes(q))));shown=0;$("list").innerHTML="";$("count").textContent=filtered.length.toLocaleString("ru")+" треков";$("results-title").textContent=requestedId||q?"Результаты поиска":"Каталог";$("message").textContent=filtered.length?"":"Ничего не найдено. Попробуй изменить запрос.";renderMore()}
function playTrack(track){
  const panel=$("player");
  const audio=$("audio-player");
  $("player-title").textContent=track.title;
  $("player-artist").textContent=track.artist||"Исполнитель не указан";
  $("open-yandex").href="https://music.yandex.ru/track/"+encodeURIComponent(track.id);
  $("player-note").textContent="Оригинальная версия из аудиокаталога FuckCensor.";
  panel.hidden=false;
  panel.scrollIntoView({behavior:"smooth",block:"start"});
  audio.pause();
  audio.replaceChildren();
  const source=document.createElement("source");
  source.src=track.audioUrl;
  source.type="audio/flac";
  audio.append(source);
  audio.load();
  const playback=audio.play();
  if(playback&&typeof playback.catch==="function"){
    playback.catch(()=>{$("player-note").textContent="Автовоспроизведение не удалось. Нажми ▶ на аудиоплеере."});
  }
}
function renderMore(){const part=filtered.slice(shown,shown+PAGE_SIZE);for(const t of part){const card=document.createElement("article");card.className="track";const cover=document.createElement("div");cover.className="cover";cover.textContent=(t.title.trim()[0]||"♪").toLocaleUpperCase("ru");const info=document.createElement("div");info.className="track-info";const title=document.createElement("div");title.className="track-title";title.textContent=t.title;const artist=document.createElement("div");artist.className="track-artist";artist.textContent=t.artist||"Исполнитель не указан";info.append(title,artist);const play=document.createElement("button");play.type="button";play.className="open-track";play.textContent="ОРИГИНАЛ ▶";play.setAttribute("aria-label","Слушать оригинал "+t.title);play.addEventListener("click",()=>playTrack(t));card.append(cover,info,play);$("list").append(card)}shown+=part.length;$("more").hidden=shown>=filtered.length}
function handleSearchInput(){const value=$("search").value;$("clear").hidden=!value;applySearch()}
$("search-submit").addEventListener("click",handleSearchInput);
$("search").addEventListener("input",handleSearchInput);
$("search").addEventListener("change",handleSearchInput);
$("search").addEventListener("search",handleSearchInput);
$("search").addEventListener("paste",()=>{setTimeout(handleSearchInput,0)});
$("search").addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();handleSearchInput();$("search").blur()}});

$("clear").addEventListener("click",()=>{$("search").value="";$("clear").hidden=true;applySearch();$("search").focus()});
document.querySelectorAll(".filter").forEach(btn=>btn.addEventListener("click",()=>{activeFilter=btn.dataset.filter;document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b===btn));applySearch()}));
$("more").addEventListener("click",renderMore);
$("player-close").addEventListener("click",()=>{$("player").hidden=true;$("audio-player").pause();$("audio-player").replaceChildren();$("audio-player").load()});
$("audio-player").addEventListener("error",()=>{$("player-note").textContent="Не удалось загрузить аудио. Попробуй открыть трек в Яндекс Музыке."});
$("audio-player").addEventListener("canplay",()=>{$("player-note").textContent="Оригинальная версия готова к воспроизведению."});
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
load();