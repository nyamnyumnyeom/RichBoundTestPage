'use strict';
(()=>{const account=document.getElementById('accountNav'),admin=document.getElementById('adminNav');if(account){account.textContent='관리자 페이지';account.href='account.html?view=admin';}if(admin){admin.textContent='관리자 페이지';admin.href='account.html?view=admin';admin.hidden=!!account;}})();
