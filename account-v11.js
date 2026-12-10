'use strict';
(() => {
const $=id=>document.getElementById(id), show=(id,value)=>{$(id).hidden=!value;};
const notice=t=>{$('notice').textContent=t;};
if(!window.supabase){notice('계정 서버 라이브러리를 불러오지 못했습니다. 새로고침해 주세요.');return;}
const sb=window.supabase.createClient('https://wgleznigipgtksrefgic.supabase.co','sb_publishable_1Flf96eGPQRdLQUNXSvIfA_YON7dPVA',{auth:{flowType:'implicit',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
const redirect=new URL('account.html',location.href).origin+new URL('account.html',location.href).pathname;
const permissions={can_play:'게임 접속',can_download:'다운로드',can_friend_match:'친구 대전',can_normal_match:'일반전',can_ranked_match:'래더',can_chat:'채팅 / 이모티콘',can_leaderboard:'리더보드',can_dev_build:'개발 빌드'};
const settings={force_update:'필수 업데이트',maintenance:'점검 모드',downloads_enabled:'다운로드',friend_match_enabled:'친구 대전',normal_match_enabled:'일반전',ranked_match_enabled:'래더'};
const states={pending:'승인 대기',approved:'승인 완료',rejected:'승인 거절',suspended:'기간 정지',banned:'영구 정지'};
const MEMBER_PAGE_SIZE=10;
const validNickname=v=>/^(?:[가-힣]{1,6}|[A-Za-z]{1,10})$/.test(v);
const recordFields='normal_wins,normal_losses,ladder_wins,ladder_losses,ladder_points,synced_at';
function tierName(points){const i=Math.max(0,Math.ceil(points/400)-1);return ['브론즈','실버','골드','플래티넘','다이아몬드','마스터','그랜드마스터','챌린저'][i]||'챌린저 '+(i-6);}
function recordText(r){if(!r||!r.synced_at)return '아직 전적이 동기화되지 않았습니다. v0.7.1 게임에 로그인해 주세요.';return '일반전 '+r.normal_wins+'승 '+r.normal_losses+'패 · 래더 '+r.ladder_wins+'승 '+r.ladder_losses+'패 · '+tierName(r.ladder_points)+' '+r.ladder_points.toLocaleString('ko-KR')+' P';}
async function loadOwnRecord(id,tick){const target=$('eosRecord');target.textContent='전적 조회 중…';$('eosRecordTime').textContent='';try{const {data,error}=await sb.from('rb_eos_records').select(recordFields).eq('member_id',id).maybeSingle();if(tick!==epoch||current?.id!==id)return;if(error)throw error;target.textContent=recordText(data);if(data?.synced_at)$('eosRecordTime').textContent='마지막 동기화: '+new Date(data.synced_at).toLocaleString('ko-KR');}catch(e){if(tick===epoch&&current?.id===id)target.textContent='전적을 불러오지 못했습니다. 새로고침해 주세요.';}}
$('refreshRecord').onclick=()=>{if(current?.id)void loadOwnRecord(current.id,epoch);};
let mode='login',current=null,rows=[],page=0,total=0,epoch=0,recovering=false,verificationEmail='';
const adminView=new URLSearchParams(location.search).get('view')==='admin';
const isAdmin=m=>!!(m&&m.role==='admin'&&m.status==='approved'&&m.email_verified);
function verificationDialog(email,requested){verificationEmail=email;$('signupDialogText').textContent=requested?email+' 주소로 인증 메일 발송을 요청했습니다.':email+' 주소의 이메일 인증이 아직 완료되지 않았습니다.';$('signupDialogStatus').textContent='';const dialog=$('signupDialog');if(!dialog.open)dialog.showModal();}
$('closeSignupDialog').onclick=()=>$('signupDialog').close();
const fail=e=>notice('처리 실패: '+(e?.message||String(e)));
function setMode(m){mode=m;document.querySelectorAll('[data-mode]').forEach(b=>{const selected=b.dataset.mode===m;b.classList.toggle('secondary',!selected);b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});const signup=m==='signup',reset=m==='reset';show('nickLabel',signup);show('confirmLabel',signup);show('agreeLabel',signup);show('privacy',signup);show('passLabel',!reset);$('nickname').required=signup;$('confirmPassword').required=signup;$('agree').required=signup;$('password').required=!reset;$('password').autocomplete=signup?'new-password':'current-password';$('password').minLength=signup?8:1;$('password').value='';$('confirmPassword').value='';$('formTitle').textContent=$('submitAuth').textContent={login:'로그인',signup:'회원가입',reset:'비밀번호 재설정 메일 발송'}[m];}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
async function busy(button,fn){button.disabled=true;try{await fn();}catch(e){fail(e);}finally{button.disabled=false;}}
$('authForm').onsubmit=e=>{e.preventDefault();busy($('submitAuth'),async()=>{
const email=$('email').value.trim(),password=$('password').value;
if(mode==='signup'){
if(password!==$('confirmPassword').value)throw Error('비밀번호가 일치하지 않습니다.');
const nickname=$('nickname').value.trim();if(!validNickname(nickname))throw Error('한글 1~6자 또는 영문 1~10자만 입력해 주세요.');
const {error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:redirect,data:{nickname,playtest_terms:'v1',playtest_terms_accepted:true}}});
if(error)throw error;notice('회원가입 요청을 처리했습니다.');setMode('login');verificationDialog(email,true);
}else if(mode==='reset'){const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:redirect});if(error)throw error;notice('비밀번호 재설정 메일을 요청했습니다.');}
else{const {error}=await sb.auth.signInWithPassword({email,password});if(error){if(error.code==='email_not_confirmed'||/email not confirmed/i.test(error.message)){verificationDialog(email,false);return;}throw error;}$('password').value='';await refresh();}
});};
$('resend').onclick=async()=>{const b=$('resend');b.disabled=true;try{if(!verificationEmail)return;const {error}=await sb.auth.resend({type:'signup',email:verificationEmail,options:{emailRedirectTo:redirect}});if(error)throw error;$('signupDialogStatus').textContent='인증 메일 재발송을 요청했습니다.';}catch(e){$('signupDialogStatus').textContent='재발송 실패: '+(e?.message||String(e));}finally{b.disabled=false;}};
$('recoveryForm').onsubmit=e=>{e.preventDefault();busy(e.submitter,async()=>{const {error}=await sb.auth.updateUser({password:$('newPassword').value});if(error)throw error;recovering=false;show('recovery',false);$('newPassword').value='';await sb.auth.signOut();notice('비밀번호를 변경했습니다. 다시 로그인하세요.');});};
function element(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;}
function markLocation(admin){for(const id of ['accountNav','adminNav']){const a=$(id),on=id===(admin?'adminNav':'accountNav');a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}}
function clearAdmin(){window.RichBoundAdmin075?.hide();closeMemberDialog(true);markLocation(false);show('admin',false);show('adminNav',false);$('memberList').replaceChildren();$('auditList').replaceChildren();rows=[];total=0;page=0;}
async function refresh(){const tick=++epoch;current=null;clearAdmin();show('member',false);show('profileEdit',false);show('guest',false);if(recovering){show('recovery',true);return;}show('recovery',false);
try{const {data:{session}}=await sb.auth.getSession();if(tick!==epoch)return;
const nav=$('accountNav'),heading=$('accountHeading');if(nav)nav.textContent=session?.user?'마이페이지':'로그인 / 회원가입';if(heading)heading.textContent=session?.user?'마이페이지':'RichBound 통합 계정';$('accountSubtitle').textContent=session?.user?'계정 정보와 이용 권한을 확인하세요.':'이메일 인증 후 운영자의 승인을 받아 테스트에 참여하세요.';
if(!session){show('guest',true);notice('로그인하거나 회원가입해 주세요.');return;}
const {data:{user},error:authError}=await sb.auth.getUser();if(tick!==epoch)return;if(authError||!user)throw authError||Error('세션이 만료되었습니다.');
const {data,error}=await sb.from('rb_members').select('*').eq('id',user.id).single();if(tick!==epoch)return;if(error)throw error;
current=data;show('adminNav',isAdmin(data));if(adminView){$('accountHeading').textContent='관리자 페이지';$('accountSubtitle').textContent='RichBound 회원 및 게임 운영 관리';if(!isAdmin(data)){notice('관리자 권한이 필요합니다. 마이페이지로 이동해 주세요.');return;}markLocation(true);show('admin',true);notice('관리자 권한을 확인했습니다.');void window.RichBoundAdmin075?.mount(sb);await Promise.all([loadMembers(),loadSettings()]);return;}
show('member',true);show('profileEdit',data.email_verified);$('editNickname').value=data.nickname;$('memberName').textContent=data.nickname;$('memberEmail').textContent=data.email;$('memberStatus').textContent=(data.email_verified?'이메일 인증 완료':'이메일 미인증')+' · '+states[data.status]+(data.role==='admin'?' · 관리자':'');$('memberReason').textContent=data.restriction_reason||'';$('memberPerms').replaceChildren(...Object.entries(permissions).map(([k,v])=>element('p',v+' : '+(data.status==='approved'&&data.email_verified&&data[k]?'허용':'제한'),'small')));
notice(data.status==='approved'?'계정 권한을 확인했습니다.':states[data.status]+' 상태입니다.');void loadOwnRecord(data.id,tick);

}catch(e){if(tick!==epoch)return;if(adminView){show('admin',false);fail(e);return;}show('member',true);$('memberName').textContent='계정 정보 확인 실패';$('memberEmail').textContent='';$('memberStatus').textContent='';$('memberReason').textContent='';$('memberPerms').replaceChildren();fail(e);}}
$('nicknameForm').onsubmit=e=>{e.preventDefault();busy(e.submitter,async()=>{if(!current?.email_verified)throw Error('이메일 인증이 필요합니다.');const nickname=$('editNickname').value.trim();if(!validNickname(nickname))throw Error('한글 1~6자 또는 영문 1~10자만 입력해 주세요.');const {data,error}=await sb.rpc('rb_set_own_nickname',{new_nickname:nickname});if(error)throw error;await refresh();notice('닉네임을 변경했습니다. 게임에도 다음 계정 확인 시 반영됩니다.');});};
$('changePasswordForm').onsubmit=e=>{e.preventDefault();busy(e.submitter,async()=>{if(!current?.email_verified)throw Error('이메일 인증이 필요합니다.');const old=$('currentPassword').value,next=$('changePassword').value,confirmation=$('changeConfirm').value,email=current.email,id=current.id;if(next.length<8||next!==confirmation)throw Error('새 비밀번호는 8자 이상이며 확인 값과 일치해야 합니다.');if(old===next)throw Error('기존 비밀번호와 다른 비밀번호를 입력하세요.');const {data:login,error:loginError}=await sb.auth.signInWithPassword({email,password:old});if(loginError||login.user?.id!==id)throw Error('현재 비밀번호를 확인해 주세요.');const {error}=await sb.auth.updateUser({password:next,current_password:old});if(error)throw error;e.target.reset();const {error:logoutError}=await sb.auth.signOut({scope:'global'});if(logoutError){notice('비밀번호를 변경했습니다. 로그아웃 후 다시 로그인해 주세요.');return;}await refresh();notice('비밀번호를 변경했습니다. 새 비밀번호로 다시 로그인해 주세요.');});};
$('logout').onclick=()=>busy($('logout'),async()=>{const {error}=await sb.auth.signOut();if(error)throw error;await refresh();});$('refresh').onclick=()=>busy($('refresh'),refresh);
function checkbox(key,label,checked){const l=element('label',undefined,'check'),c=element('input');c.type='checkbox';c.name=key;c.checked=!!checked;l.append(c,document.createTextNode(label));return l;}
let memberDialogRequest=0,memberSaving=false;
const memberDialog=$('memberDialog');
function closeMemberDialog(force=false){
 if(!force&&memberSaving)return;
 memberDialogRequest++;
 if(memberDialog.open)memberDialog.close();
 $('memberDialogBody').replaceChildren();
 $('memberDialogNotice').textContent='';
}
$('closeMemberDialog').onclick=()=>closeMemberDialog();
memberDialog.addEventListener('cancel',e=>{e.preventDefault();closeMemberDialog();});
function renderMembers(){
 const search=$('memberSearch').value.trim().toLowerCase(),list=$('memberList');
 list.replaceChildren();
 $('memberCount').textContent='전체 '+total+'명 · '+(page+1)+'/'+Math.max(1,Math.ceil(total/MEMBER_PAGE_SIZE))+'페이지 (현재 페이지 검색)';
 $('previous').disabled=page===0;$('next').disabled=(page+1)*MEMBER_PAGE_SIZE>=total;
 const header=element('div',undefined,'member-table-head');
 header.append(element('span','닉네임'),element('span','이메일'),element('span','관리'));
 list.append(header);
 const matches=rows.filter(x=>[x.email,x.nickname,x.id].some(s=>String(s).toLowerCase().includes(search)));
 if(!matches.length){list.append(element('div','표시할 회원이 없습니다.','panel empty'));return;}
 for(const m of matches){
  const row=element('div',undefined,'member-row');
  const name=element('span',m.nickname,'member-name'),email=element('span',m.email,'member-email');
  name.title=m.nickname;email.title=m.email;
  const manage=element('button','관리','button secondary');manage.type='button';
  manage.setAttribute('aria-label',m.nickname+' 계정 관리');
  manage.onclick=()=>openMemberDialog(m.id);
  row.append(name,email,manage);list.append(row);
 }
}
async function openMemberDialog(id){
 if(!isAdmin(current)||memberSaving)return;
 const request=++memberDialogRequest,tick=epoch,body=$('memberDialogBody'),msg=$('memberDialogNotice');
 body.replaceChildren(element('p','회원 정보를 불러오는 중입니다.','muted'));msg.textContent='';
 if(!memberDialog.open)memberDialog.showModal();
 try{
  const {data:m,error}=await sb.from('rb_members').select('*').eq('id',id).single();
  if(request!==memberDialogRequest||tick!==epoch||!memberDialog.open)return;
  if(error||!m)throw error||Error('회원 정보를 찾을 수 없습니다.');
  body.replaceChildren();
  const detail=element('div',undefined,'member-detail');
  detail.append(element('h3',m.nickname),element('p',m.email,'muted'),element('p','이메일 '+(m.email_verified?'인증 완료':'미인증')+' · '+states[m.status],'small'),element('p','회원 ID: '+m.id,'muted small'));
  body.append(detail);
  const linkBox=element('div',undefined,'member-detail');
  linkBox.append(element('h3','게임 계정 연동'));
  const linkInfo=element('p','연동 정보를 불러오는 중입니다.','small');
  const linkControls=element('div',undefined,'actions');linkBox.append(linkInfo,linkControls);body.append(linkBox);
  const stillOpen=()=>request===memberDialogRequest&&tick===epoch&&memberDialog.open&&isAdmin(current);
  async function loadLink(){
   const {data:link,error:linkError}=await sb.from('rb_eos_records').select('eos_puid,linked_at,link_disabled_at,normal_wins,normal_losses,ladder_wins,ladder_losses,ladder_points,synced_at,account_mode_at').eq('member_id',m.id).maybeSingle();
   if(!stillOpen())return;
   linkControls.replaceChildren();
   if(linkError){linkInfo.textContent='연동 정보를 조회하지 못했습니다.';return;}
   if(!link){linkInfo.textContent='아직 연결된 게임 계정이 없습니다.';return;}
   linkInfo.textContent=(link.link_disabled_at?'온라인 이용 제한':link.account_mode_at?'홈페이지 계정 인증':'기존 계정 연동')+' · 회원 ID: '+m.id;
   linkControls.append(element('p','일반전 '+link.normal_wins+'승 '+link.normal_losses+'패 · 래더 '+link.ladder_wins+'승 '+link.ladder_losses+'패 · '+link.ladder_points+'P','small'));
   if(link.linked_at)linkControls.append(element('p','연동: '+new Date(link.linked_at).toLocaleString('ko-KR'),'muted small'));
   if(link.synced_at)linkControls.append(element('p','마지막 전적 동기화: '+new Date(link.synced_at).toLocaleString('ko-KR'),'muted small'));
   linkControls.append(element('p','온라인 이용 제한은 기존 홈페이지 계정과 전적을 보존하면서 다음 온라인 인증 및 전적 제출을 제한합니다. 진행 중인 게임을 즉시 종료하지는 않습니다.','muted small'));
   const recordForm=element('form',undefined,'member-detail');
   recordForm.append(element('h3','전적 / 경쟁전 점수 수정'));
   if(!link.account_mode_at){
    recordForm.append(element('p','최신 게임에 로그인하여 계정 방식으로 전환한 후 수정할 수 있습니다. 구버전 동기화로 전적이 덮어써지는 것을 방지합니다.','muted small'));
   }else{
    const fields=[['normal_wins','일반전 승리'],['normal_losses','일반전 패배'],['ladder_wins','경쟁전 승리'],['ladder_losses','경쟁전 패배'],['ladder_points','경쟁전 점수 (P)']];
    const original=fields.map(([key])=>link[key]??0);
    const inputs=fields.map(([key,label],i)=>{
     const input=element('input');input.type='number';input.min='0';input.max='1000000000';input.step='1';input.required=true;input.value=String(original[i]);
     const wrapper=element('label',label);wrapper.append(input);return {input,wrapper};
    });
    const recordGrid=element('div',undefined,'split');recordGrid.append(...inputs.map(x=>x.wrapper));
    const tier=element('p','','small');
    const updateTier=()=>{const p=inputs[4].input.valueAsNumber;tier.textContent=Number.isInteger(p)&&p>=0?'예상 티어: '+tierName(p):'점수를 입력하세요.';};
    inputs[4].input.addEventListener('input',updateTier);updateTier();
    const reason=element('textarea');reason.required=true;reason.maxLength=500;reason.placeholder='전적 수정 사유';
    const reasonLabel=element('label','수정 사유 (관리 기록에 저장)');reasonLabel.append(reason);
    const saveRecord=element('button','전적 저장','button');saveRecord.type='submit';
    const resetRecord=element('button','전적 초기화 (0)','button secondary');resetRecord.type='button';
    resetRecord.onclick=()=>{inputs.forEach(x=>x.input.value='0');updateTier();};
    const recordActions=element('div',undefined,'actions');recordActions.append(resetRecord,saveRecord);
    const recordStatus=element('p','진행 중인 경기의 전적 충돌을 피하려면 게임 종료 후 수정하세요.','muted small');recordStatus.setAttribute('role','status');
    recordForm.append(recordGrid,tier,reasonLabel,recordActions,recordStatus);
    recordForm.onsubmit=async e=>{
     e.preventDefault();if(!stillOpen()||memberSaving)return;
     const next=inputs.map(x=>x.input.valueAsNumber);
     if(next.some(v=>!Number.isInteger(v)||v<0||v>1000000000)||!reason.value.trim()){recordStatus.textContent='0 이상 정수와 변경 사유를 입력하세요.';return;}
     if(next.every((v,i)=>v===original[i])){recordStatus.textContent='변경된 전적이 없습니다.';return;}
     if(!confirm(m.nickname+' 회원의 전적을 변경하시겠습니까?'))return;
     memberSaving=true;saveRecord.disabled=true;resetRecord.disabled=true;$('closeMemberDialog').disabled=true;
     try{
      const {data:ok,error}=await sb.rpc('rb_admin_edit_record',{p_member:m.id,p_expected:original,p_expected_at:link.synced_at,p_record:next,p_reason:reason.value.trim()});
      if(error||ok!==true)throw error||Error('전적 저장 실패');
      if(stillOpen()){msg.textContent='전적을 DB에 저장했습니다.';await loadLink();}
     }catch(err){if(stillOpen())recordStatus.textContent='저장 실패: '+(err?.message||String(err));}
     finally{memberSaving=false;saveRecord.disabled=false;resetRecord.disabled=false;$('closeMemberDialog').disabled=false;}
    };
   }
   linkControls.append(recordForm);
   if(m.role==='admin')return;
   const disabled=!link.link_disabled_at;
   const button=element('button',disabled?'온라인 이용 제한':'온라인 이용 복원','button secondary');button.type='button';
   button.onclick=async()=>{
    if(!stillOpen())return;
    if(!confirm(disabled?'기존 전적을 보존한 채 온라인 연동을 일시 해제하시겠습니까?':'기존 온라인 연동을 복원하시겠습니까?'))return;
    const reason=prompt('관리 사유 (최대 500자)');
    if(!reason?.trim()||reason.length>500||!stillOpen())return;
    button.disabled=true;
    try{const {data:ok,error}=await sb.rpc('rb_set_eos_link_state_088',{p_member:m.id,p_disabled:disabled,p_reason:reason.trim()});if(error||ok!==true)throw error||Error('연동 상태 변경 실패');if(stillOpen()){msg.textContent=disabled?'연동을 일시 해제했습니다. 기존 전적은 보존됩니다.':'기존 연동을 복원했습니다.';await loadLink();}}catch(e){if(stillOpen())msg.textContent='연동 상태를 변경하지 못했습니다. 권한과 서버 연결을 확인해 주세요.';}finally{button.disabled=false;}
   };
   linkControls.append(button);
  }
  void loadLink().catch(()=>{if(stillOpen())linkInfo.textContent='연동 정보 조회 실패';});
  if(m.role==='admin'){body.append(element('p','최고 관리자 계정은 홈페이지에서 권한을 변경할 수 없습니다.'));return;}
  const form=element('form');
  const status=element('select');
  for(const [k,v] of Object.entries(states)){const option=element('option',v);option.value=k;status.append(option);}
  status.value=m.status;
  const statusLabel=element('label','계정 상태');statusLabel.append(status);
  const grid=element('div',undefined,'permission-grid');for(const [k,v] of Object.entries(permissions))grid.append(checkbox(k,v,m[k]));
  const until=element('input');until.type='datetime-local';
  if(m.suspension_until){const d=new Date(m.suspension_until);until.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
  const untilLabel=element('label','정지 해제 시각 (현지 시간)');untilLabel.append(until);
  const toggleUntil=()=>{untilLabel.hidden=status.value!=='suspended';until.required=status.value==='suspended';};
  status.onchange=toggleUntil;toggleUntil();
  const reason=element('textarea');reason.maxLength=1000;reason.value=m.restriction_reason||'';
  const reasonLabel=element('label','제한 사유 (회원에게 표시)');reasonLabel.append(reason);
  const approve=element('button','기본 권한으로 승인','button secondary');approve.type='button';approve.disabled=!m.email_verified;
  approve.onclick=()=>{status.value='approved';for(const c of grid.querySelectorAll('input'))c.checked=c.name!=='can_dev_build';until.value='';reason.value='';toggleUntil();msg.textContent='기본 권한을 선택했습니다. 변경사항 저장을 눌러 적용하세요.';};
  const cancel=element('button','취소','button secondary');cancel.type='button';cancel.onclick=()=>closeMemberDialog();
  const save=element('button','변경사항 저장','button');save.type='submit';
  const actions=element('div',undefined,'actions');actions.append(cancel,save);
  form.append(statusLabel,untilLabel,element('h3','게임 이용 권한'),grid,reasonLabel,approve,actions);
  form.onsubmit=async e=>{
   e.preventDefault();
   if(memberSaving||!isAdmin(current)||request!==memberDialogRequest||tick!==epoch)return;
   msg.textContent='';
   try{
    if(status.value==='approved'&&!m.email_verified)throw Error('이메일 인증이 완료된 회원만 승인할 수 있습니다.');
    if(status.value==='suspended'&&(!until.value||new Date(until.value)<=new Date()))throw Error('미래의 정지 해제 시각을 지정하세요.');
    const patch={status:status.value,suspension_until:status.value==='suspended'?new Date(until.value).toISOString():null,restriction_reason:reason.value};
    for(const c of grid.querySelectorAll('input'))patch[c.name]=c.checked;
    memberSaving=true;save.disabled=true;cancel.disabled=true;$('closeMemberDialog').disabled=true;
    const {data,error}=await sb.from('rb_members').update(patch).eq('id',m.id).eq('updated_at',m.updated_at).select('id').maybeSingle();
    if(error)throw error;if(!data)throw Error('회원 정보가 변경되었거나 권한이 없습니다. 창을 닫고 다시 열어 주세요.');
    if(request!==memberDialogRequest||tick!==epoch)return;
    closeMemberDialog(true);notice('회원 권한을 저장했습니다.');
    try{await loadMembers();}catch(err){notice('회원 권한은 저장됐지만 목록을 새로고침하지 못했습니다.');}
   }catch(err){if(request===memberDialogRequest)msg.textContent='저장 실패: '+(err?.message||String(err));}
   finally{memberSaving=false;save.disabled=false;cancel.disabled=false;$('closeMemberDialog').disabled=false;}
  };
  body.append(form);
 }catch(err){if(request===memberDialogRequest){body.replaceChildren();msg.textContent='조회 실패: '+(err?.message||String(err));}}
}
async function loadMembers(){if(current?.role!=='admin')return;const tick=epoch;const {data,error,count}=await sb.from('rb_members').select('*',{count:'exact'}).order('created_at',{ascending:false}).range(page*MEMBER_PAGE_SIZE,(page+1)*MEMBER_PAGE_SIZE-1);if(error)throw error;if(tick!==epoch||current?.role!=='admin')return;rows=data;total=count??0;renderMembers();}
$('memberSearch').oninput=renderMembers;$('reloadMembers').onclick=()=>busy($('reloadMembers'),loadMembers);$('previous').onclick=()=>{if(page>0){page--;busy($('previous'),loadMembers);}};$('next').onclick=()=>{if((page+1)*MEMBER_PAGE_SIZE<total){page++;busy($('next'),loadMembers);}};
async function loadSettings(){const {data,error}=await sb.from('rb_game_settings').select('*').eq('id',1).single();if(error)throw error;$('latest_version').value=data.latest_version;$('minimum_version').value=data.minimum_version;$('message').value=data.message;$('settingChecks').replaceChildren(...Object.entries(settings).map(([k,v])=>checkbox(k,v,data[k])));}
let settingsSaving=false;
function versionStatus(text){$('versionSyncStatus').textContent=text;}
async function syncVersionJson(){
 const {data,error}=await sb.functions.invoke('sync-version-json',{body:{}});
 if(error){let message=error.message;try{const response=error.context;if(response&&typeof response.json==='function'){const payload=await response.json();message=payload.error||message;}}catch{}throw Error(message);}
 if(!data?.ok)throw Error(data?.error||'버전 동기화 실패');
 versionStatus(data.unchanged?'version.json과 DB 설정이 일치합니다.':'version.json 반영 완료 · '+data.version+' · 커밋 '+String(data.commit||'').slice(0,7));
 return data;
}
async function runVersionAction(button,save){
 if(settingsSaving||!isAdmin(current))return;
 settingsSaving=true;const retry=$('syncVersionButton'),submit=$('saveSettingsButton');retry.disabled=true;submit.disabled=true;
 let dbSaved=false;
 try{
  if(save){
   versionStatus('운영 설정 저장 중…');
   const patch={latest_version:$('latest_version').value.trim(),minimum_version:$('minimum_version').value.trim(),message:$('message').value};
   for(const c of $('settingChecks').querySelectorAll('input'))patch[c.name]=c.checked;
   const {data,error}=await sb.from('rb_game_settings').update(patch).eq('id',1).select('id').single();
   if(error||!data)throw error||Error('저장 권한이 없습니다.');
   dbSaved=true;
  }
  versionStatus('GitHub version.json 동기화 중…');
  await syncVersionJson();
  notice(save?'운영 설정 및 version.json 저장 완료. GitHub Pages 배포 후 게임에 반영됩니다.':'version.json 동기화 완료.');
 }catch(e){versionStatus((dbSaved?'DB 저장 완료 · GitHub 동기화 실패: ':'처리 실패: ')+(e?.message||String(e)));notice(dbSaved?'DB에는 저장되었습니다. GitHub 동기화를 다시 시도해 주세요.':'버전 설정 처리 실패. 아래 상태를 확인해 주세요.');}
 finally{settingsSaving=false;retry.disabled=false;submit.disabled=false;}
}
$('settingsForm').onsubmit=e=>{e.preventDefault();runVersionAction(e.submitter,true);};
$('syncVersionButton').onclick=()=>runVersionAction($('syncVersionButton'),false);
$('auditRefresh').onclick=()=>busy($('auditRefresh'),async()=>{const {data,error}=await sb.from('rb_admin_audit').select('actor_id,target_table,target_id,created_at,before_data,after_data').order('created_at',{ascending:false}).limit(30);if(error)throw error;const list=$('auditList');list.replaceChildren();for(const x of data){const d=element('details'),s=element('summary',new Date(x.created_at).toLocaleString()+' · '+x.target_table+' · '+x.target_id);const changes=Object.keys(x.after_data).filter(k=>k!=='updated_at'&&JSON.stringify(x.before_data[k])!==JSON.stringify(x.after_data[k]));d.append(s,element('p','관리자: '+(x.actor_id||'DB 관리자'),'small'));for(const k of changes)d.append(element('p',k+': '+String(x.before_data[k])+' → '+String(x.after_data[k]),'small'));list.append(d);}});
const callbackError=new URLSearchParams(location.hash.slice(1)).get('error_description');sb.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY')recovering=true;if(['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT','PASSWORD_RECOVERY','USER_UPDATED'].includes(event))setTimeout(()=>{refresh().then(()=>{if(callbackError)notice('인증 링크 오류: '+callbackError);});},0);});
setMode('login');
})();