(function(){
 'use strict';
 const modeNames={normal:'4인 개인전',normal2:'2인 개인전',team:'2 vs 2 팀전',ladder:'래더'};
 const key='sb_publishable_1Flf96eGPQRdLQUNXSvIfA_YON7dPVA',base='https://wgleznigipgtksrefgic.supabase.co';
 const number=v=>Number(v)||0,n=v=>number(v).toLocaleString('ko-KR'),time=v=>v==null?'—':Math.floor(number(v)/60)+'분 '+Math.floor(number(v)%60)+'초',rate=(a,b)=>b?100*number(a)/number(b):null,percent=(a,b)=>rate(a,b)===null?'—':rate(a,b).toFixed(1)+'%';
 const el=(tag,value,cls)=>{const x=document.createElement(tag);if(value!==undefined)x.textContent=value;if(cls)x.className=cls;return x;};
 function rateCell(a,b){const v=rate(a,b),d=el('span',undefined,'rate');d.append(el('span',percent(a,b)));if(v!==null){const bar=el('span',undefined,'bar'),fill=el('i');fill.style.width=Math.max(0,Math.min(100,v))+'%';bar.append(fill);d.append(bar);}return d;}
 function sampleLabel(name,count){const d=el('span',name);if(count>0&&count<10)d.append(el('span','표본 적음','small-sample'));return d;}
 function optionSelect(options){const s=el('select');for(const [value,label] of options){const o=el('option',label);o.value=value;s.append(o);}return s;}
 function labelled(label,control){const x=el('label',label);x.append(control);return x;}
 function section(title,description){const x=el('section',undefined,'stats-section');x.append(el('h2',title));if(description)x.append(el('p',description));return x;}
 function table(target,headers,rows){const wrap=el('div',undefined,'stats-table-wrap');if(!rows.length){wrap.append(el('div','아직 집계된 데이터가 없습니다.','empty-state'));target.append(wrap);return;}const t=el('table'),h=el('thead'),hr=el('tr');for(const header of headers){const th=el('th',header);th.scope='col';hr.append(th);}h.append(hr);t.append(h);const b=el('tbody');for(const row of rows){const tr=el('tr');for(const value of row){const td=el('td');if(value instanceof Node)td.append(value);else td.textContent=value;tr.append(td);}b.append(tr);}t.append(b);wrap.append(t);target.append(wrap);}
 function kpis(d){const x=el('div',undefined,'stats-kpis'),o=d.overview||{};for(const [label,value] of [['집계 경기',n(o.games)+'회'],['참가 기록',n(o.participants)+'건'],['평균 경기 시간',time(o.avg_seconds)],['평균 종료 라운드',o.avg_rounds==null?'—':n(o.avg_rounds)+'R']]){const k=el('div',undefined,'stats-kpi');k.append(el('span',label),el('strong',value));x.append(k);}return x;}
 function draw(target,d,admin){
  target.replaceChildren(kpis(d));
  if(!number(d.overview?.games)){const x=section('통계 수집 중','모든 참가 기록이 확인된 정상 종료 경기만 집계합니다.');x.append(el('div','0.9.1 이후 완료된 경기가 쌓이면 여기에 표시됩니다.','empty-state'));target.append(x);}
  const modes=section('모드별 경기 현황','완료된 경기 기준');table(modes,['게임 모드','경기 수','평균 시간','평균 라운드'],(d.modes||[]).map(r=>[modeNames[r.mode]||r.mode,n(r.games),time(r.avg_seconds),n(r.avg_rounds)]));target.append(modes);
  const augments=section('증강 통계','선택률 = 선택 횟수 ÷ 제시 횟수(새로고침 포함). 승률 = 해당 증강을 선택한 참가자의 승리 비율.');
  const tools=el('div',undefined,'stats-tools'),search=el('input'),sort=optionSelect([['picks','선택 횟수순'],['win','승률순'],['offer','제시 횟수순'],['pickrate','선택률순']]);search.type='search';search.placeholder='증강 검색';search.setAttribute('aria-label','증강 검색');sort.setAttribute('aria-label','증강 정렬');tools.append(search,sort);const body=el('div');augments.append(tools,body);
  const update=()=>{const rows=(d.augments||[]).filter(r=>r.name.includes(search.value.trim())).slice().sort((a,b)=>{const score=r=>sort.value==='win'?(rate(r.wins,r.picks)??-1):sort.value==='offer'?r.offers:sort.value==='pickrate'?(rate(r.picks,r.offers)??-1):r.picks;return score(b)-score(a)||b.picks-a.picks||a.name.localeCompare(b.name,'ko');});body.replaceChildren();table(body,['증강','제시','선택','선택률','승리','승률'],rows.map(r=>[sampleLabel(r.name,r.picks),n(r.offers),n(r.picks),rateCell(r.picks,r.offers),n(r.wins),rateCell(r.wins,r.picks)]));};search.addEventListener('input',update);sort.addEventListener('change',update);update();target.append(augments);
  const synergies=section('시너지 통계','달성한 세트 단계별 참가자 승률입니다.');table(synergies,['시너지','달성 횟수','승리','승률'],(d.synergies||[]).map(r=>[sampleLabel(r.name+' · '+r.tier+'세트',r.picks),n(r.picks),n(r.wins),rateCell(r.wins,r.picks)]));target.append(synergies);
  if(!admin)return;
  const coverage=d.coverage||{},quality=section('집계 품질','미완료·참가자 기록 부족·결과 불일치 경기의 보고서는 집계에서 제외됩니다.');
  table(quality,['수집 보고서','확인된 참가 기록','수집 경기','집계 경기'],[[n(coverage.received),n(coverage.included),n(coverage.rooms_received),n(coverage.rooms_included)]]);target.prepend(quality);
  const p=section('증강 선택 순서별 승률','동일한 증강도 선택 단계에 따라 비교합니다.');table(p,['증강','선택 차례','선택','승리','승률'],(d.byPick||[]).map(r=>[sampleLabel(r.name,r.picks),r.slot+'번째',n(r.picks),n(r.wins),rateCell(r.wins,r.picks)]));target.append(p);
  const seat=section('선공 순서별 승률','모드별 시작 좌석의 승률입니다.');table(seat,['모드','시작 순서','참가','승리','승률'],(d.bySeat||[]).map(r=>[modeNames[r.mode]||r.mode,r.seat+'P',n(r.games),n(r.wins),rateCell(r.wins,r.games)]));target.append(seat);
  const combo=section('증강 조합','함께 선택된 증강 두 개의 조합입니다. 선택 빈도 상위 100개.');table(combo,['증강 조합','참가','승리','승률'],(d.combos||[]).map(r=>[sampleLabel(r.name1+' + '+r.name2,r.picks),n(r.picks),n(r.wins),rateCell(r.wins,r.picks)]));target.append(combo);
  const reasons=section('경기 종료 유형','정상 집계 경기 기준');table(reasons,['종료 유형','경기'],(d.finishes||[]).map(r=>[({wealth:'최종 자산',survival:'생존 승리',monopoly:'독점 계약'})[r.reason]||r.reason,n(r.games)]));target.append(reasons);
  const platforms=section('플랫폼 비중','Steam·STOVE의 참가 기록 기준');table(platforms,['플랫폼','참가','승리','승률'],(d.platforms||[]).map(r=>[r.platform==='steam'?'Steam':'STOVE',n(r.participants),n(r.wins),rateCell(r.wins,r.participants)]));target.append(platforms);
 }
 let adminCancel=null;
 function mount(root,admin,request){
  root.replaceChildren();root.classList.add('rb-stats');
  root.append(el(admin?'h2':'h1',admin?'세부 통계 분석':'게임 통계'),el('p',admin?'관리자 전용 집계 · Steam 및 STOVE':'Steam과 STOVE의 공개 매칭 통계를 함께 확인하세요.','intro'));
  const filters=el('form',undefined,'controls'),days=optionSelect([['7','최근 7일'],['30','최근 30일'],['90','최근 90일']]);days.value='30';const mode=optionSelect([['all','전체 모드'],...Object.entries(modeNames)]),version=optionSelect([['all','전체 버전'],['0.9.1','0.9.1']]),refresh=el('button','조회','button');refresh.type='submit';filters.append(labelled('기간',days),labelled('게임 모드',mode),labelled('게임 버전',version),refresh);root.append(filters);const status=el('p','','status-message');status.setAttribute('role','status');const result=el('div');root.append(status,result);
  let generation=0,closed=false;
  async function load(){const token=++generation;refresh.disabled=true;status.textContent='통계를 불러오는 중…';status.classList.remove('stats-error');result.replaceChildren();try{const d=await request({days:Number(days.value),mode_filter:mode.value,version_filter:version.value});if(closed||token!==generation)return;if(!d||!d.overview)throw Error('응답 오류');const current=version.value,vList=[...new Set(['0.9.1',...(d.versions||[])])].sort().reverse();version.replaceChildren(...optionSelect([['all','전체 버전'],...vList.map(v=>[v,v])]).children);version.value=current;draw(result,d,admin);status.textContent='집계 기준: 정상 종료 경기 · 표본 10건 미만은 해석에 주의하세요.';}catch{if(!closed&&token===generation){status.textContent='통계를 불러오지 못했습니다. 다시 조회해 주세요.';status.classList.add('stats-error');}}finally{if(!closed&&token===generation)refresh.disabled=false;}}
  filters.addEventListener('submit',e=>{e.preventDefault();void load();});for(const select of [days,mode,version])select.addEventListener('change',()=>void load());
  void load();return ()=>{closed=true;generation++;root.replaceChildren();};
 }
 window.RichBoundStats091={mount(sb){const root=document.getElementById('rbAdminStats');if(!root)return;adminCancel?.();adminCancel=mount(root,true,async p=>{const {data,error}=await sb.rpc('rb_analytics_admin_091',p);if(error)throw error;return data;});},hide(){adminCancel?.();adminCancel=null;}};
 const publicRoot=document.getElementById('rbPublicStats');
 if(publicRoot)mount(publicRoot,false,async p=>{const response=await fetch(base+'/rest/v1/rpc/rb_analytics_public_091',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(p),cache:'no-store'});if(!response.ok)throw Error('조회 실패');return response.json();});
})();
