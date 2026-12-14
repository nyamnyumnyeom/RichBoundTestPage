'use strict';
const $ = id => document.getElementById(id);
const cfg = window.RICHBOUND_CONFIG || {};
const demo = false;
const inferredOwner = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '';
const inferredRepo = inferredOwner ? (location.pathname.split('/').filter(Boolean)[0] || inferredOwner + '.github.io') : '';
const owner = cfg.owner || inferredOwner || 'nyamnyumnyeom', repo = cfg.repo || inferredRepo || 'RichBoundTestPage';
const validRepo = /^[\w.-]+$/.test(owner) && /^[\w.-]+$/.test(repo);
const base = validRepo ? `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}` : '';
let releases = [], problem = '', releaseSource = '';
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
const stripLinks=body=>String(body||'').replace(/https?:\/\/[^\s)<>]+\/releases\/download\/[^\s)<>]+/gi,'[배포 종료]');
function normalize(data){const items=Array.isArray(data)?data:data?.releases;if(!Array.isArray(items))throw Error('Invalid patch notes');return items.filter(r=>r&&!r.draft&&typeof r.tag_name==='string').map(r=>({tag_name:r.tag_name,name:String(r.name||r.tag_name),body:stripLinks(r.body),created_at:r.created_at,published_at:r.published_at,prerelease:!!r.prerelease})).sort((a,b)=>new Date(b.published_at||b.created_at)-new Date(a.published_at||a.created_at));}
function renderHome(){const r=releases[0];$('releaseBadge').textContent='PATCH NOTES';$('latestVersion').textContent=r?(r.name||r.tag_name):'업데이트 준비 중';$('releaseMeta').textContent=r?date(r.published_at)+(releaseSource==='backup'?' · 저장된 게시글':''):problem;$('latestNotes').textContent=r?(r.body||'등록된 변경 내용이 없습니다.'):'';
}
function renderUpdates(){const query=$('search').value.trim().toLowerCase();const list=releases.filter(r=>[r.tag_name,r.name,r.body].join(' ').toLowerCase().includes(query));$('count').textContent=list.length+'개 게시글'+(releaseSource==='backup'?' · 저장된 목록':'');$('updateList').replaceChildren();if(!list.length){$('updateList').append(node('div',problem||(query?'검색 결과가 없습니다.':'아직 등록된 업데이트가 없습니다.'),'panel empty'));return;}list.forEach((r,i)=>{const details=node('details',undefined,'panel update-card');if(i===0)details.open=true;const summary=node('summary');summary.append(node('span',r.tag_name,'badge'));const info=node('div');info.append(node('h3',r.name||r.tag_name),node('p',date(r.published_at)+(r.prerelease?' · 사전 공개':''),'muted small'));summary.append(info);const content=node('div',undefined,'update-body');content.append(node('div',r.body||'등록된 변경 내용이 없습니다.','notes'));details.append(summary,content);$('updateList').append(details);});}
$('search').addEventListener('input',renderUpdates);
async function load(){
 async function read(url,timeout,headers={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const res=await fetch(url,{headers,cache:'no-cache',signal:controller.signal});if(!res.ok)throw Error('HTTP '+res.status);return await res.json();}finally{clearTimeout(timer);}}
 try{releases=normalize(await read('https://wgleznigipgtksrefgic.supabase.co/functions/v1/public-releases',15000,{apikey:'sb_publishable_1Flf96eGPQRdLQUNXSvIfA_YON7dPVA'}));releaseSource='server';}
 catch(serverError){try{releases=normalize(await read(new URL('releases-backup.json',location.href).href,5000));releaseSource='backup';}catch(backupError){problem='패치노트를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.';console.warn('Patch note loading failed',serverError,backupError);}}
 renderHome();renderUpdates();
}
load();
