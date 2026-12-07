'use strict';
const $ = id => document.getElementById(id);
const cfg = window.RICHBOUND_CONFIG || {};
const demo = new URLSearchParams(location.search).get('preview') === '1';
const inferredOwner = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '';
const inferredRepo = inferredOwner ? (location.pathname.split('/').filter(Boolean)[0] || inferredOwner + '.github.io') : '';
const owner = cfg.owner || inferredOwner || 'nyamnyumnyeom', repo = cfg.repo || inferredRepo || 'RichBoundTestPage';
const validRepo = /^[\w.-]+$/.test(owner) && /^[\w.-]+$/.test(repo);
const base = validRepo ? `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}` : '';
let releases = [], problem = '', releaseSource = '';
let assetRegex; try {assetRegex = new RegExp(cfg.assetPattern || '\\.(zip|exe|msi|7z)$','i');} catch {assetRegex = /\.(zip|exe|msi|7z)$/i;}
const node = (tag, text, cls) => {const e=document.createElement(tag); if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
function safeLink(url){try{const u=new URL(url);return u.protocol==='https:'?u.href:'';}catch{return '';}}
function setLink(el,url){const safe=safeLink(url);if(safe){el.href=safe;el.removeAttribute('aria-disabled');el.hidden=false;}else{el.removeAttribute('href');el.setAttribute('aria-disabled','true');}}
function route(){const name=location.hash.slice(1);const current=['home','updates','feedback'].includes(name)?name:'home';document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==current);document.querySelectorAll('[data-nav]').forEach(a=>{const on=a.dataset.nav===current;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});window.scrollTo(0,0);}
window.addEventListener('hashchange',route);route();
function configureFeedback(){const bug=safeLink(cfg.bugFormUrl),idea=safeLink(cfg.suggestionFormUrl);if(!demo){setLink($('bugLink'),bug || (base&&base+'/issues/new?template=bug.yml'));setLink($('ideaLink'),idea || (base&&base+'/issues/new?template=suggestion.yml'));if(base)setLink($('issuesLink'),base+'/issues');}
 $('feedbackNotice').textContent=demo?'미리보기에서는 실제 제보가 전송되지 않습니다.':bug&&idea?'제보 작성 버튼을 누르면 연결된 설문 양식이 열립니다. 로그인 여부는 설문 설정에 따라 다릅니다.':base?(bug||idea?'설문이 연결되지 않은 항목은 공개 GitHub Issues에서 작성하며 GitHub 로그인이 필요합니다.':'GitHub 계정으로 로그인하면 제보를 등록할 수 있습니다. 제보는 공개 게시판에 표시됩니다.'):'아직 제보 경로가 연결되지 않았습니다. 관리자 설정 후 이용할 수 있습니다.';
}
configureFeedback();
function date(s){if(!s)return '날짜 미정';const d=new Date(s);return isNaN(d)?'날짜 미정':new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Seoul'}).format(d);}
function size(n){if(!Number.isFinite(n))return '';return n>=1073741824?(n/1073741824).toFixed(2)+' GB':(n/1048576).toFixed(1)+' MB';}
function assets(r){return (r.assets||[]).filter(a=>a.state==='uploaded'&&assetRegex.test(a.name||'')&&safeLink(a.browser_download_url));}
const countFormat=new Intl.NumberFormat('ko-KR');
function validDownloadCount(a){return Number.isSafeInteger(a.download_count)&&a.download_count>=0;}
function downloadLabel(r){const files=assets(r);if(!files.length)return '';if(demo)return '다운로드 · 미리보기';if(files.some(a=>!validDownloadCount(a)))return '다운로드 횟수 확인 불가';return '다운로드 '+countFormat.format(files.reduce((sum,a)=>sum+a.download_count,0))+'회'+(releaseSource==='backup'?' (저장 당시)':'');}
function assetButtons(r,el){for(const a of assets(r)){const link=node('a','↓ '+a.name+(size(a.size)?' · '+size(a.size):''),'button');if(demo){link.textContent='↓ '+a.name+' · 미리보기';link.setAttribute('aria-disabled','true');}else setLink(link,a.browser_download_url);const item=node('div',undefined,'asset-item');item.append(link);if(assets(r).length>1&&!demo)item.append(node('span',validDownloadCount(a)?'다운로드 '+countFormat.format(a.download_count)+'회':'다운로드 횟수 확인 불가','asset-download-count muted small'));el.append(item);}}
function renderHome(){const r=releases.find(r=>assets(r).length);$('assetList').replaceChildren();$('releaseLink').hidden=true;if(!r){$('latestVersion').textContent=problem?'연결 확인 필요':'배포 준비 중';$('releaseMeta').textContent=problem||'아직 다운로드 가능한 테스트 빌드가 없습니다.';$('releaseBadge').textContent='BUILD';if(base&&!demo)setLink($('releaseLink'),base+'/releases');return;}$('latestVersion').textContent=r.tag_name||r.name;$('releaseBadge').textContent=r.prerelease?'PRE-RELEASE':'LATEST BUILD';$('releaseMeta').textContent=date(r.published_at)+(r!==releases[0]?' · 최신 게시글에는 배포 파일이 없어 이전 빌드를 표시합니다.':' · 테스트 빌드');if(releaseSource==='backup')$('releaseMeta').textContent+=' · 2026-12-07 저장된 목록 (최신 정보 확인 필요)';const downloads=downloadLabel(r);if(downloads)$('assetList').append(node('p',downloads,'build-download-count'));assetButtons(r,$('assetList'));if(!demo)setLink($('releaseLink'),r.html_url);}
function renderUpdates(){const query=$('search').value.trim().toLowerCase();const list=releases.filter(r=>[r.tag_name,r.name,r.body].join(' ').toLowerCase().includes(query));$('count').textContent=list.length+'개 게시글'+(releaseSource==='backup'?' · 백업 목록 (2026-12-07)':'');$('updateList').replaceChildren();if(!list.length){$('updateList').append(node('div',problem||(query?'검색 결과가 없습니다.':'아직 등록된 업데이트가 없습니다.'),'panel empty'));return;}list.forEach((r,i)=>{const details=node('details',undefined,'panel update-card');if(i===0)details.open=true;const summary=node('summary');summary.append(node('span',r.tag_name,'badge'));const info=node('div');info.append(node('h3',r.name||r.tag_name),node('p',date(r.published_at)+(r.prerelease?' · 사전 공개':''),'muted small'));const downloads=downloadLabel(r);if(downloads)info.append(node('p',downloads,'build-download-count'));summary.append(info);const content=node('div',undefined,'update-body');content.append(node('div',r.body||'등록된 변경 내용이 없습니다.','notes'));const buttons=node('div',undefined,'assets');assetButtons(r,buttons);if(buttons.childElementCount)content.append(buttons);if(!demo){const link=node('a','GitHub 원문 보기 ↗','text-link');setLink(link,r.html_url);link.target='_blank';link.rel='noopener noreferrer';content.append(link);}details.append(summary,content);$('updateList').append(details);});}
$('search').addEventListener('input',renderUpdates);
async function load(){if(demo){$('previewNotice').hidden=false;releases=[{tag_name:'v0.50',name:'v0.50 · 테스트 업데이트 예시',published_at:'2026-12-05T00:00:00Z',prerelease:true,body:'[개선 사항]\n• 게임 UI 개선\n• 증강 선택 화면 개선\n\n[버그 수정]\n• 테스트용 예시 문구입니다.',assets:[{name:'RichBound-v0.50-Windows.zip',state:'uploaded',size:120000000,browser_download_url:'https://example.com/preview.zip'}]},{tag_name:'v0.49',name:'v0.49 · 이전 업데이트 예시',published_at:'2026-12-03T00:00:00Z',body:'• 이전 버전의 변경 사항을 이곳에서 확인할 수 있습니다.',assets:[]}];}else if(!base){problem='GitHub 저장소가 아직 연결되지 않았습니다.';}else{
 const api='https://api.github.com/repos/'+encodeURIComponent(owner)+'/'+encodeURIComponent(repo)+'/releases?per_page=100';
 async function read(url,timeout,headers={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const res=await fetch(url,{headers,cache:'no-cache',signal:controller.signal});if(!res.ok)throw Error('HTTP '+res.status);return await res.json();}finally{clearTimeout(timer);}}
 function normalize(data){const items=Array.isArray(data)?data:data?.releases;if(!Array.isArray(items))throw Error('Invalid release data');return items.filter(r=>r&&!r.draft&&typeof r.tag_name==='string').sort((a,b)=>new Date(b.published_at||b.created_at)-new Date(a.published_at||a.created_at));}
 try{
  releases=normalize(await read(api,5000,{Accept:'application/vnd.github+json'}));releaseSource='live';
 }catch(directError){
  try{releases=normalize(await read('https://wgleznigipgtksrefgic.supabase.co/functions/v1/public-releases',18000,{apikey:'sb_publishable_1Flf96eGPQRdLQUNXSvIfA_YON7dPVA'}));releaseSource='server';}
  catch(serverError){
   try{const backup=await read(new URL('releases-backup.json',location.href).href,5000);releases=normalize(backup);releaseSource='backup';}
   catch(backupError){problem='배포 정보를 불러오지 못했습니다. GitHub 릴리스에서 직접 확인해 주세요.';console.warn('Release loading failed',directError,serverError,backupError);}
  }
 }
}
renderHome();renderUpdates();}
load();

