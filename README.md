# SoftBooks

## PostgreSQL accounts and cloud accounting

The website sign-in opens `cloud.html`, backed by the PostgreSQL API in `server.cjs`. It supports username/email and password accounts, Google OAuth, email confirmation, password recovery, Super Admin account creation, protected accounting data, and real-time PostgreSQL notifications. Login logo and gradient branding can be managed from Company settings. Configure the server using `.env.example` and follow [CLOUD-SETUP.md](CLOUD-SETUP.md). The local FMS/POS demo remains separate and retains its browser-only sample data.

## Point of Sale

Enter the demo and choose **Point of Sale**. The Point of Sale and Inventory Management tabs share the same product catalog. Add products with a unique SKU/barcode, category, supplier, selling price, optional unit cost, stock, and reorder point (leave stock blank for services). The inventory view shows stock valuation, low/out-of-stock alerts, suggested replenishment, movement history, and CSV export/import in the SoftBooks CSV format; imports skip existing SKUs and mismatched currencies. Receive stock, remove damaged stock, or set a physical count from Adjust stock; opening balances, corrections, adjustments, and POS sales are written to a movement ledger. Click products to add them to the cart, or focus the search box and scan with a keyboard-emulating barcode scanner configured to send Enter. Set discount and tax, enter cash received, and complete the sale. Card and transfer payments must already have succeeded externally; enter a reference and confirm before recording them. SoftBooks does not charge cards or connect to a payment processor.

Checkout persists the sale, stock reduction, a paid invoice for net revenue excluding tax, and a journal summary in one local-storage write. Receipts keep company name, currency, line prices, tax, and footer as they were at checkout. Reprint from Sales history. This extends the existing demo bookkeeping; it does not add a complete double-entry inventory/tax ledger or refunds. Use one checkout tab at a time. Stale-tab detection reduces accidental overwrites but is not a multi-register concurrency guarantee.

Choose 58 mm, 80 mm, or A4/Letter receipt layout, save the footer, then print a test. Browser printing is brand-neutral: it works with printers exposed by the operating system/browser print service, subject to drivers, paper support, and device configuration. Select matching paper in the printer dialog, 100% scaling, small margins, and no browser headers/footers. Print to PDF is available where the browser supports it. Company branding comes from Company Settings and the receipt footer.

The responsive browser UI is intended for desktop and mobile browsers on Windows, macOS, Linux, ChromeOS, Android, and iOS; these platforms and physical printers have not been hardware-tested. No universal brand/model compatibility is claimed. Direct USB/Bluetooth/LAN ESC/POS, silent printing, cash drawers, cutters, and integrated card terminals are not connected. Those require supported vendor SDKs, native print bridges, and payment-provider configuration. A browser application cannot guarantee every proprietary terminal or operating system.

Run `npm install`, copy `.env.example` to `.env`, configure PostgreSQL/SMTP and the initial Super Admin, then run `npm start` and visit http://127.0.0.1:4173. `node serve.cjs` starts the same PostgreSQL-backed server. See [CLOUD-SETUP.md](CLOUD-SETUP.md) before deployment.

The public website leads to an explicitly labeled demo entry and the existing financial workspace. Features include accounts, invoices, bills, customers, vendors, journals, reports, users, settings, and a JSON backup download. Charts use Chart.js from a CDN and need internet access. Settings and financial data persist under the existing `fms_db` browser storage key, preserving earlier SoftBook data. Tabs on the same origin receive updates through storage events.

Run `node verify-softbooks.cjs` for logic checks. These checks use a lightweight DOM fixture; they do not verify browser rendering. No connected browser was available during implementation.

The cloud login and records now use the PostgreSQL server. The local demo remains a browser-storage demonstration; its role selector is not a security boundary and its data is not synchronized to PostgreSQL. The accounting workspace is not a complete double-entry ledger: currency settings format values without converting them, and tax preferences do not automatically calculate invoice tax. Bank feeds and payment processing are not connected.

The public QuickBooks site informed the page structure. Intuit authentication was not accessible for inspection. No Intuit credentials or services are used. The supplied TJ document informed the review of navigation and workflow; its separate inventory, workforce, loans, and cloud modules have not been imported into this workspace.

Files: `index.html` is the assembled entry point, `softbooks.css` styles the website and workspace, and `softbooks.js` connects the new flow. `landing.html` retains the landing-page source. `index.original.html` is the pre-change backup. `build-softbooks.cjs` was a one-time migration script; do not rerun it against the assembled page.
