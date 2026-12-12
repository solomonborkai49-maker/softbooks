const featureContent = {
  pos: ['Your counter.<br>Your connected books.', 'Bring products, checkout, and receipts into your SoftBooks workspace.', ['Track products and stock with SKU lookup', 'Record cash or confirmed external payments', 'Print receipts in 58 mm, 80 mm, or full-page layouts'], 'A simpler checkout', ['Cart|Products, discounts, and tax', 'Checkout|Stock and sales saved together', 'Receipts|Print or save as PDF']],
  invoices: ['Keep business moving.<br>One invoice at a time.', 'Create invoices, keep customer balances in view, and record payments from a single place.', ['Create invoices with customer and due date', 'Track sent, overdue, and paid invoices', 'Find invoices with instant search'], 'Your sales, organized', ['Customers|Keep contact details together', 'Invoices|See what is outstanding', 'Payments|Record money received']],
  bills: ['Give every expense<br>a place to belong.', 'Keep vendors, bills, and expense categories organized so you know where your money goes.', ['Create and categorize bills', 'Track due and overdue balances', 'Mark bills paid and refresh your totals'], 'Stay on top of expenses', ['Vendors|Your supplier directory', 'Bills|Due and paid at a glance', 'Categories|A clearer expense picture']],
  reports: ['See the numbers.<br>Find your next move.', 'Turn your recorded activity into a clearer view of income, expenses, and outstanding balances.', ['Generate a profit and loss summary', 'Review accounts receivable and payable', 'View account balances and journal history'], 'Your financial picture', ['Profit & loss|Income and expenses', 'Balance sheet|Assets, liabilities, equity', 'Outstanding balances|Receivables and payables']],
  users: ['Your books.<br>Your workspace.', 'Keep the foundations of your financial workflow together, from accounts and journals to company preferences.', ['Manage your chart of accounts', 'Record and review journal entries', 'Explore administrator and user views'], 'Built around your workflow', ['Accounts|Organize your books', 'Team|Manage demo users', 'Settings|Company and currency']]
};
function selectFeature(key){
  const f=featureContent[key];
  document.querySelectorAll('.feature-tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.id==='tab-'+key)));
  const panel=document.getElementById('featurePanel');panel.setAttribute('aria-labelledby','tab-'+key);
  panel.innerHTML=`<div><h3>${f[0]}</h3><p>${f[1]}</p><ul class="feature-list">${f[2].map(t=>`<li>${t}</li>`).join('')}</ul><button class="site-btn outline" onclick="enterDemo('${key}')">Explore ${key==='users'?'the workspace':key} →</button></div><div class="feature-mini"><h4>${f[3]}</h4>${f[4].map(row=>{const [a,b]=row.split('|');return `<div class="feature-mini-row"><b>${a}</b><span>${b}</span></div>`}).join('')}<p style="font-size:11px;margin-top:20px">Included in your SoftBooks workspace</p></div>`;
}
function showSignIn(){location.href='cloud.html'}
function showWebsite(){document.getElementById('website').hidden=false;document.getElementById('loginScreen').style.display='none';window.scrollTo(0,0)}
function enterDemo(page='dashboard'){document.getElementById('website').hidden=true;doLogin();goPage(page);window.scrollTo(0,0)}
function saveSettings(){
  const tax=Number(setTax.value);
  if(!setCo.value.trim()||!Number.isFinite(tax)||tax<0||tax>100)return toast('Enter a company name and a tax rate from 0 to 100.');
  DB.settings={company:setCo.value.trim(),fiscal:setFY.value,currency:setCur.value,tax};
  store.set('db',DB);toast('Company settings saved');
}
function loadSettings(){const s=DB.settings;if(!s)return;setCo.value=s.company;setFY.value=s.fiscal;setCur.value=s.currency;setTax.value=s.tax}
function resetDemo(){if(confirm('Reset SoftBooks demo data in this browser?')){localStorage.removeItem('fms_db');location.reload()}}
function exportBooks(){const blob=new Blob([JSON.stringify(DB,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='softbooks-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup downloaded')}
window.addEventListener('storage',e=>{if(e.key!=='fms_db'||!e.newValue)return;try{DB=JSON.parse(e.newValue);loadSettings();if(session){renderAll();toast('Books updated from another tab')}}catch{toast('Could not read the updated books')}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();document.querySelector('.sidebar').classList.remove('mobile-open')}});
document.querySelector('.feature-tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const tabs=[...document.querySelectorAll('.feature-tabs button')];const next=(tabs.indexOf(document.activeElement)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[next].focus();tabs[next].click()});
selectFeature('invoices');loadSettings();
if(location.hash==='#demo'){
  document.getElementById('website').hidden=true;
  document.getElementById('loginScreen').style.display='flex';
  document.getElementById('loginRole').focus();
}
