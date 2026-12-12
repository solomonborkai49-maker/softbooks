const fs=require('node:fs');
for(const file of ['index.html','landing.html']){
  let text=fs.readFileSync(file,'utf8');
  text=text.replace('Your business. Your books. One connected workspace.','Built in Liberia. Built for businesses everywhere.');
  text=text.replace('A little clarity. A lot of possibility.','From Liberia. For your business.');
  text=text.replace('Bring your invoices, expenses, and financial insights together. With SoftBooks, you can spend less time on the books and more time moving forward.','Built by Software Vala Liberia, a Liberian software development company, SoftBooks brings invoices, expenses, point of sale, and financial insights together for businesses in Liberia and around the world.');
  text=text.replace('Financial management, thoughtfully connected. · Browser demo','A product of Software Vala Liberia.<br>Developed in Liberia for businesses worldwide. · Browser demo');
  text=text.replace('© 2026 SoftBooks','© 2026 Software Vala Liberia');
  text=text.replace('<title>SoftBooks — Financial Management System</title>','<title>SoftBooks by Software Vala Liberia — Financial Management & POS</title>');
  text=text.replace('content="SoftBooks brings invoices, expenses, contacts, and financial reports together in one connected workspace."','content="SoftBooks by Software Vala Liberia: financial management and point of sale for Liberian businesses and businesses around the world."');
  text=text.replace('<small>FINANCIAL SUITE</small>','<small>BY SOFTWARE VALA LIBERIA</small>');
  text=text.replace('<p class="sub">Financial Management System</p>','<p class="sub">By Software Vala Liberia</p>');
  text=text.replace('<option>USD — US Dollar</option>','<option>USD — US Dollar</option><option>LRD — Liberian Dollar</option>');
  text=text.replaceAll('Amount ($)','Amount (${DB.settings?.currency?.slice(0,3)||\'USD\'})');
  text=text.replaceAll('Opening Balance ($)','Opening Balance (${DB.settings?.currency?.slice(0,3)||\'USD\'})');
  fs.writeFileSync(file,text);
}
let pos=fs.readFileSync('pos.js','utf8');
pos=pos.replace('Powered by SoftBooks · Local demo','SoftBooks by Software Vala Liberia · Local demo');
fs.writeFileSync('pos.js',pos);
console.log('Updated SoftBooks attribution, audience, currency options, and receipt branding.');
