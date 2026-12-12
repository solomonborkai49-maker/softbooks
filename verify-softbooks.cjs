const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const html=fs.readFileSync('index.html','utf8');
const elements=new Map();
function el(id){if(!elements.has(id))elements.set(id,{id,value:'',style:{},dataset:{},textContent:'',innerHTML:'',classList:{add(){},remove(){},toggle(){}},setAttribute(){},addEventListener(){},focus(){},click(){}});return elements.get(id)}
for(const match of html.matchAll(/id="([^"]+)"/g))el(match[1]);
const persisted=new Map();
const context={console,Intl,Date,Number,JSON,Math,Set,Blob,URL,setTimeout(){},clearTimeout(){},setInterval(){},localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>persisted.set(k,v),removeItem:k=>persisted.delete(k)},document:{getElementById:el,querySelector:el,querySelectorAll:()=>[],addEventListener(){},createElement:()=>el('generated')},location:{reload(){}},confirm:()=>true};
context.crypto=webcrypto;context.document.body=el('body');context.print=()=>{context.printed=(context.printed||0)+1};
context.window=context;context.addEventListener=()=>{};context.scrollTo=()=>{};
for(const [key,value]of elements)context[key]=value;
vm.createContext(context);
for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(match[1].trim())vm.runInContext(match[1],context);
vm.runInContext(fs.readFileSync('softbooks.js','utf8'),context);
assert(persisted.has('fms_db'),'First run seeds data before sign-in without crashing');
el('loginRole').value='super';vm.runInContext('enterDemo()',context);
assert.equal(el('app').style.display,'block');assert.equal(el('website').hidden,true);
vm.runInContext("goPage('invoices')",context);assert.equal(el('pageTitle').textContent,'Invoices');
const count=()=>JSON.parse(persisted.get('fms_db')).invoices.length;
const before=count();el('f_amt').value='125.50';el('f_cust').value='Acme Corp';el('f_due').value='2026-10-30';vm.runInContext('saveInvoice()',context);assert.equal(count(),before+1);
el('f_amt').value='-4';vm.runInContext('saveInvoice()',context);assert.equal(count(),before+1);
vm.runInContext("markPaid('inv',DB.invoices.at(-1).id)",context);assert.equal(JSON.parse(persisted.get('fms_db')).invoices.at(-1).status,'Paid');
for(const kind of ['pl','bs','ar','ap']){vm.runInContext(`genReport('${kind}')`,context);assert(el('reportOut').innerHTML.includes('<table>'))}
el('setCo').value='Example Company';el('setFY').value='Jan – Dec';el('setCur').value='EUR — Euro';el('setTax').value='15';vm.runInContext('saveSettings()',context);assert.equal(JSON.parse(persisted.get('fms_db')).settings.company,'Example Company');assert(vm.runInContext('fmt(10)',context).includes('€'));
for(const key of ['invoices','bills','reports','users']){vm.runInContext(`selectFeature('${key}')`,context);assert(el('featurePanel').innerHTML.includes('Explore'))}
vm.runInContext('showWebsite();showSignIn()',context);assert.equal(context.location.href,'cloud.html');
for(const role of ['admin','user']){el('loginRole').value=role;vm.runInContext('enterDemo()',context);assert(el('userTable').innerHTML.includes('<table>'))}
for(const path of ['softbooks.js','softbooks.css'])assert(fs.existsSync(path));
assert(!/SoftBook FMS|<span>SoftBook<\/span>/.test(html));
console.log('PASS: first-run setup, demo entry, navigation, invoice creation, negative amount validation, payment, four reports, settings persistence/currency, feature tabs, and all three demo roles.');
vm.runInContext(fs.readFileSync('pos.js','utf8'),context);
for(const [id,value]of Object.entries({posDiscount:'10',posTax:'15',posMethod:'cash',posTender:'100',posReference:'',posSearch:''}))el(id).value=value;
el('posName').value='Coffee <special>';el('posSKU').value='COF-01';el('posPrice').value='12.50';el('posCost').value='3.25';el('posCategory').value='Beverages';el('posSupplier').value='Local supplier';el('posReorder').value='4';el('posStock').value='3';vm.runInContext("posSaveProduct('')",context);
let books=JSON.parse(persisted.get('fms_db'));assert.equal(books.pos.products.length,1);
const productId=books.pos.products[0].id;vm.runInContext('posRenderInventory()',context);assert(el('posInventoryTable').innerHTML.includes('Low stock'));assert(el('posInventoryMetrics').innerHTML.includes('Tracked items'));el('posStockFilter').value='low';vm.runInContext('posRenderInventory()',context);assert(el('posInventoryTable').innerHTML.includes('Coffee'));el('posStockFilter').value='all';assert.equal(books.pos.products[0].cost,325);assert.equal(books.pos.products[0].category,'Beverages');assert.equal(books.pos.products[0].supplier,'Local supplier');assert.equal(books.pos.products[0].reorderLevel,4);assert.equal(books.pos.stockMovements[0].reason,'Opening balance');
vm.runInContext("posSaveProduct('')",context);assert.equal(JSON.parse(persisted.get('fms_db')).pos.products.length,1,'Duplicate SKU blocked');
vm.runInContext(`posAdd('${productId}');posAdd('${productId}')`,context);
assert.equal(vm.runInContext('posCalculate().total',context),2588,'Discount before tax, rounded integer cents');
const invoiceCount=books.invoices.length;
vm.runInContext('posCheckout()',context);books=JSON.parse(persisted.get('fms_db'));
assert.equal(books.pos.sales.length,1);assert.equal(books.pos.products[0].stock,1);assert.equal(books.pos.stockMovements.at(-1).delta,-2,'POS sale records the stock movement');assert.equal(books.pos.sales[0].change,7412);assert.equal(books.invoices.length,invoiceCount+1);assert.equal(books.invoices.at(-1).amount,22.5,'Tax excluded from revenue');
vm.runInContext('posCheckout()',context);assert.equal(JSON.parse(persisted.get('fms_db')).pos.sales.length,1,'Empty cart cannot duplicate checkout');
assert(vm.runInContext('posReceiptHTML(DB.pos.sales[0])',context).includes('Coffee &lt;special&gt;'),'Receipt escapes product content');
vm.runInContext(`posPrintReceipt('${books.pos.sales[0].id}');posPrintTest()`,context);assert.equal(context.printed,2);
vm.runInContext(`posAdd('${productId}');posAdd('${productId}')`,context);assert.equal(vm.runInContext('posCart[0].qty',context),1,'Stock cannot be oversold');
el('posMethod').value='cash';el('posTender').value='0';vm.runInContext('posCheckout()',context);assert.equal(JSON.parse(persisted.get('fms_db')).pos.sales.length,1,'Underpayment blocked');
el('posMethod').value='card';vm.runInContext('posCheckout()',context);assert.equal(JSON.parse(persisted.get('fms_db')).pos.sales.length,1,'Unconfirmed external payment blocked');
el('posConfirmed').checked=true;el('posReference').value='TERMINAL-123';vm.runInContext('posCheckout()',context);books=JSON.parse(persisted.get('fms_db'));assert.equal(books.pos.sales.length,2);assert.equal(books.pos.products[0].stock,0);assert.equal(books.pos.sales[1].method,'card');
el('posName').value='Consultation';el('posSKU').value='SERVICE';el('posPrice').value='20';el('posCost').value='';el('posCategory').value='Services';el('posSupplier').value='';el('posReorder').value='5';el('posStock').value='';vm.runInContext("posSaveProduct('')",context);books=JSON.parse(persisted.get('fms_db'));assert.equal(books.pos.products[1].stock,null);
vm.runInContext(`posAdd('${books.pos.products[1].id}')`,context);el('posMethod').value='cash';el('posTender').value='100';
vm.runInContext(`posAdjustStock('${productId}')`,context);el('posAdjustMode').value='receive';el('posAdjustQty').value='5';el('posAdjustReason').value='Supplier delivery';el('posAdjustReference').value='PO-123';vm.runInContext(`posSaveStockAdjustment('${productId}')`,context);books=JSON.parse(persisted.get('fms_db'));assert.equal(books.pos.products[0].stock,5);assert.equal(books.pos.stockMovements.at(-1).reference,'PO-123');el('posAdjustMode').value='remove';el('posAdjustQty').value='9';vm.runInContext(`posSaveStockAdjustment('${productId}')`,context);assert.equal(JSON.parse(persisted.get('fms_db')).pos.products[0].stock,5,'Negative stock adjustment blocked');vm.runInContext('posRenderInventory()',context);assert(el('posInventoryTable').innerHTML.includes('In stock'));assert(el('posStockMovements').innerHTML.includes('Supplier delivery'));
async function testInventoryContinuation(){const csvImport=['Name,SKU / barcode,Category,Supplier,Currency,Selling price (minor units),Unit cost (minor units),Stock on hand,Reorder point,Status','Imported item,IMP-01,"Office, stationery",Vendor,EUR,1234,600,3,2,In stock'].join('\r\n');context.csvEvent={currentTarget:{files:[{size:csvImport.length,text:async()=>csvImport}],value:'selected.csv'}};await vm.runInContext('posImportInventory(csvEvent)',context);books=JSON.parse(persisted.get('fms_db'));const imported=books.pos.products.find(p=>p.sku==='IMP-01');assert(imported);assert.equal(imported.stock,3);assert.equal(imported.cost,600);assert.equal(imported.category,'Office, stationery');assert.equal(vm.runInContext("csvCell('=1+1')",context),"\"'=1+1\"",'CSV formula cells are neutralized');assert.equal(books.pos.stockMovements.at(-1).reason,'Opening balance import');
const originalSet=context.localStorage.setItem;context.localStorage.setItem=()=>{throw Error('quota')};vm.runInContext('posCheckout()',context);assert.equal(vm.runInContext('DB.pos.sales.length',context),2,'Failed save does not mutate books');assert.equal(vm.runInContext('posCart.length',context),1,'Failed save preserves cart');context.localStorage.setItem=originalSet;books.settings.company='Updated elsewhere';persisted.set('fms_db',JSON.stringify(books));vm.runInContext('posCheckout()',context);assert.equal(JSON.parse(persisted.get('fms_db')).pos.sales.length,2,'Stale checkout refreshes without committing');
vm.runInContext('posCheckout()',context);assert.equal(JSON.parse(persisted.get('fms_db')).pos.sales.length,3,'Reviewed checkout succeeds');const legacy=JSON.parse(persisted.get('fms_db'));delete legacy.pos.stockMovements;legacy.pos.products[0].stock=7;persisted.set('fms_db',JSON.stringify(legacy));vm.runInContext("DB=JSON.parse(localStorage.getItem('fms_db'));posInit()",context);assert.equal(vm.runInContext('DB.pos.stockMovements[0].after',context),7,'Legacy stock becomes an opening balance');
console.log('PASS: POS inventory metadata, opening balances, SKU uniqueness, low-stock filters/reorder reporting, CSV import/export, stock adjustment ledger, negative-stock protection, stock sale movements, checkout/payment guards, receipts, services, rollback, stale-tab detection, and legacy-ledger migration.');

}
testInventoryContinuation().catch(e=>{console.error(e);process.exitCode=1});
