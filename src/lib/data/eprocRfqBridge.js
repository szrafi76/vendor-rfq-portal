/* ============================================================================
   E-Procurement RFQ Data Bridge & FRS Vendor Portal Dataset
   Maps directly from ../Test 1/e-procurement-svelte/src/lib/data/eprocData.js
   Enforces strict email-level privacy isolation & FRS §5.1.1 / §5.1.2 specs.
   ============================================================================ */

export const SYSTEM_TERMS = [
	'All submitted quotations are cryptographically sealed until the official bid opening quorum.',
	'Statutory VAT and AIT will be deducted at source per prevailing National Board of Revenue (NBR) regulations.',
	'Late submissions after the closing date and time are automatically rejected by the system clock.',
	'Submitting a revised quotation prior to the deadline permanently supersedes the previous revision.'
];

export const DEFAULT_ADDITIONAL_INFO = {
	preferredLanguage: 'English',
	deliveryTerm: 'DDP Plant Receiving Bay',
	leadTime: '7 Days',
	transportOption: 'Supplier Arranged (Covered Van / Tanker)',
	noOfConsignments: '2',
	pointOfDelivery: 'Gazipur Refinery Plant (P100)'
};

export const EPROC_RFQS_SEED = [
	{ code: 'RFQ-1047', title: 'Untitled', pg: 'RM', pgDesc: 'Raw Material', floating: '—', deadline: '—', opened: '—', fromPr: 'Yes', status: 'Draft', lineStatus: '—', lines: '—' },
	{ code: 'RFQ-1046', title: 'Food-grade lubricant, H1, VG 68', pg: 'RM', pgDesc: 'Raw Material', floating: '—', deadline: '—', opened: '—', fromPr: 'No', status: 'Draft', lineStatus: '—', lines: 1 },
	{ code: 'RFQ-1045', title: 'Food-grade lubricant, H1, VG 68 and 1 more', pg: 'SNIM', pgDesc: 'Service and indirect material', floating: '—', deadline: '—', opened: '—', fromPr: 'Yes', status: 'Draft', lineStatus: '—', lines: 2 },
	{ code: 'RFQ-1044', title: 'Oils and concentrates for January', pg: 'RM', pgDesc: 'Raw Material', floating: '—', deadline: '—', opened: '—', fromPr: 'Yes', status: 'Draft', lineStatus: '—', lines: 2 },
	{ code: 'RFQ-1042', title: 'Palm olein, reverse auction', pg: 'RM', pgDesc: 'Raw Material', floating: '8 Dec 2026', deadline: '14 Dec 2026', opened: '—', fromPr: 'Yes', status: 'Bidding', lineStatus: '—', lines: 1 },
	{ code: 'RFQ-1041', title: 'CIP caustic soda', pg: 'SNIM', pgDesc: 'Service and indirect material', floating: '1 Dec 2026', deadline: '8 Dec 2026', opened: '—', fromPr: 'Yes', status: 'In Progress', lineStatus: '—', lines: 1 },
	{ code: 'RFQ-1040', title: 'Sugar and food-grade CO2', pg: 'RM', pgDesc: 'Raw Material', floating: '4 Dec 2026', deadline: '12 Dec 2026', opened: '—', fromPr: 'Yes', status: 'In Progress', lineStatus: '—', lines: 2 },
	{ code: 'RFQ-1039', title: 'Milk powder, annual contract', pg: 'RM', pgDesc: 'Raw Material', floating: '19 Nov 2026', deadline: '3 Dec 2026', opened: '5 Dec 2026', fromPr: 'No', status: 'Open', lineStatus: 'Technical approval in progress', lines: 1 },
	{ code: 'RFQ-1038', title: 'Cocoa powder', pg: 'RM', pgDesc: 'Raw Material', floating: '28 Nov 2026', deadline: '9 Dec 2026', opened: '—', fromPr: 'Yes', status: 'Canceled', lineStatus: '—', lines: 1 },
	{ code: 'RFQ-1037', title: 'Sugar, edible oil and food ingredient', pg: 'RM', pgDesc: 'Raw Material', floating: '22 Nov 2026', deadline: '1 Dec 2026', opened: '2 Dec 2026', fromPr: 'Yes', status: 'Open', lineStatus: 'Commercial approval in progress · Technical approved · Commercial approved', lines: 3 },
	{ code: 'RFQ-1036', title: 'Safety shoes and hairnets', pg: 'SNIM', pgDesc: 'Service and indirect material', floating: '20 Nov 2026', deadline: '28 Nov 2026', opened: '29 Nov 2026', fromPr: 'Yes', status: 'Open', lineStatus: 'Processed', lines: 1 }
];

export const EPROC_AWARDS_SEED = [
	{ rfq: 'RFQ-1037', line: 'line 3', item: 'Natural vanilla flavour', qty: '200 KG', winner: 'Delta Agro Foods', alloc: '100%', value: 'BDT 4,65,414', erpRfq: '—', status: 'Commercial approved', state: 'ready' },
	{ rfq: 'RFQ-1036', line: 'line 1', item: 'Safety shoes and hairnets', qty: '4,000 SET', winner: 'SafeGuard Facility Services', alloc: '100%', value: 'BDT 57,12,000', erpRfq: '4500012870', status: 'Posted to ERP', state: 'processed' }
];

export const EPROC_ORDERS_SEED = [
	{ po: '4500012871', date: '8 Dec 2026', vendor: 'Hygiene Chem Bangladesh', rfq: 'RFQ-1036', qty: '1,600', value: 'BDT 23,04,000', status: 'GR posted' },
	{ po: '4500012870', date: '8 Dec 2026', vendor: 'SafeGuard Facility Services', rfq: 'RFQ-1036', qty: '2,400', value: 'BDT 34,08,000', status: 'GR posted' }
];

// Shared Portal Access accounts (synced with Admin /vendors → Portal Access tab)
export const SEED_PORTAL_ACCOUNTS = [
	{
		id: 'V-210045',
		name: 'Delta Agro Foods',
		erpCode: '210045',
		contactName: 'Rashed Karim',
		email: 'sales@deltaagro.example',
		password: 'Password@123',
		otpCode: '',
		mustChangePassword: false,
		portalStatus: 'Active', // 'Active' | 'First Login Pending' | 'Locked (5 failed)' | 'Disabled'
		failedAttempts: 0,
		lastLogin: '27 Dec 2026, 8:55 AM',
		phone: '+880 1711-248910',
		altEmail: 'bids@deltaagro.example',
		tradeLicense: 'TRAD/DNCC/048291/2026',
		tin: '482910443219',
		bin: '002418921-0201',
		address: 'House 18, Road 7, Uttara Sector 4, Dhaka 1230, Bangladesh',
		bankName: 'Dutch-Bangla Bank PLC',
		bankBranch: 'Uttara Corporate Branch',
		accountNo: '117-110-0048291',
		routingNo: '090264631',
		categories: ['Sweeteners', 'Oils and fats', 'Flour, grains & flavours', 'Dairy'],
		rating: '4.8',
		enlistedSince: '12 Mar 2023',
		kycStatus: 'Verified'
	},
	{
		id: 'V-210102',
		name: 'Bengal Dairy Ingredients',
		erpCode: '210102',
		contactName: 'Nusrat Chowdhury',
		email: 'sales@bengaldairy.example',
		password: 'OTP-482910',
		otpCode: 'OTP-482910',
		mustChangePassword: true,
		portalStatus: 'First Login Pending',
		failedAttempts: 0,
		lastLogin: 'Never',
		phone: '+880 1712-903421',
		altEmail: 'tenders@bengaldairy.example',
		tradeLicense: 'TRAD/DSCC/091240/2026',
		tin: '391820441128',
		bin: '003190224-0102',
		address: 'Plot 24, Tejgaon I/A, Dhaka 1208, Bangladesh',
		bankName: 'BRAC Bank PLC',
		bankBranch: 'Tejgaon Branch',
		accountNo: '1501-20491820-001',
		routingNo: '060264482',
		categories: ['Dairy', 'Oils and fats', 'Sweeteners', 'Chemicals'],
		rating: '4.7',
		enlistedSince: '08 Aug 2022',
		kycStatus: 'Verified'
	},
	{
		id: 'V-210177',
		name: 'Rupsha Trading',
		erpCode: '210177',
		contactName: 'Arif Chowdhury',
		email: 'arif@rupsha.example',
		password: 'OTP-771204',
		otpCode: 'OTP-771204',
		mustChangePassword: false,
		portalStatus: 'Locked (5 failed)',
		failedAttempts: 5,
		lastLogin: '21 Dec 2026, 4:10 PM',
		phone: '+880 1713-552190',
		altEmail: 'tenders@rupsha.example',
		tradeLicense: 'TRAD/KCC/031120/2026',
		tin: '219480112944',
		bin: '001129400-0109',
		address: '72 Agrabad C/A, Chattogram 4100, Bangladesh',
		bankName: 'City Bank PLC',
		bankBranch: 'Agrabad Branch',
		accountNo: '1402-88120400-001',
		routingNo: '225150091',
		categories: ['Oils and fats', 'Cocoa'],
		rating: '4.1',
		enlistedSince: '19 Jan 2024',
		kycStatus: 'Verified'
	},
	{
		id: 'V-210190',
		name: 'Hygiene Chem Bangladesh',
		erpCode: '210190',
		contactName: 'Kamrul Hasan',
		email: 'bids@hygienechem.example',
		password: 'Password@123',
		otpCode: '',
		mustChangePassword: false,
		portalStatus: 'Disabled',
		failedAttempts: 0,
		lastLogin: '10 Dec 2026, 11:25 AM',
		phone: '+880 1819-448201',
		altEmail: 'sales@hygienechem.example',
		tradeLicense: 'TRAD/DNCC/088192/2026',
		tin: '590123881002',
		bin: '004419288-0205',
		address: 'Tongi BSCIC Industrial Area, Gazipur, Bangladesh',
		bankName: 'EBL PLC',
		bankBranch: 'Gulshan North Branch',
		accountNo: '1041-22019482-001',
		routingNo: '095261724',
		categories: ['Cleaning chemicals', 'PPE & Safety'],
		rating: '4.6',
		enlistedSince: '02 May 2022',
		kycStatus: 'Verified'
	}
];

function futureIso(daysFromNow, hour = 17, minute = 0) {
	const d = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
	d.setHours(hour, minute, 0, 0);
	return d.toISOString();
}

function formatDueFromIso(iso) {
	const d = new Date(iso);
	const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const h24 = d.getHours();
	const period = h24 >= 12 ? 'PM' : 'AM';
	const h12 = h24 % 12 || 12;
	const mm = String(d.getMinutes()).padStart(2, '0');
	return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${h12}:${mm} ${period}`;
}

const RFQ_DETAIL_LIBRARY = {
	'RFQ-1042': {
		biddingType: 'open',
		allowPartialAward: true,
		invitedEmails: ['sales@deltaagro.example', 'sales@bengaldairy.example', 'arif@rupsha.example'],
		plant: 'Chattogram Food Plant (P200)',
		category: 'Oils and fats',
		floatedDate: '8 Dec 2026, 9:00 AM',
		dueAtIso: futureIso(4, 17, 0),
		method: 'Open Bidding (Reverse Auction)',
		enableMonthlyTrend: true,
		enableCostSheet: true,
		excelTemplateEnabled: true,
		excelTemplateName: 'RFQ-1042_EdibleOils_Protected_BidSheet.xlsx',
		excelTemplatePassword: 'AVL-1042-PO',
		materialTrendName: 'Palm Olein RBD (BDT / L)',
		currencyDefault: 'BDT',
		competitorBids: [],
		buyer: { name: 'Rafi Zaman', role: 'Procurement Buyer (RM)', email: 'rafi.zaman@akijfood.com' },
		description:
			'Multi-product reverse auction (10 product lines) for food-grade edible oils, specialty fats, and dairy fats for Chattogram Food Plant (P200). Vendors may bid on one or more product lines.',
		techSpecs: [
			{ id: 'ts-1', itemId: 1, name: 'Free Fatty Acid (as palmitic)', unit: '%', inputType: 'percent', weightage: 30, expectedValue: '≤ 0.10', visibleToVendor: true },
			{ id: 'ts-2', itemId: 1, name: 'Peroxide Value at Unloading', unit: 'meq/kg', inputType: 'number', weightage: 25, expectedValue: '≤ 2.0', visibleToVendor: true },
			{ id: 'ts-3', itemId: 2, name: 'Moisture & Volatile Matter', unit: '%', inputType: 'percent', weightage: 30, expectedValue: '≤ 0.05', visibleToVendor: true },
			{ id: 'ts-4', itemId: 2, name: 'Refractive Index @ 40°C', unit: 'RI', inputType: 'number', weightage: 20, expectedValue: '1.466–1.470', visibleToVendor: false },
			{ id: 'ts-5', itemId: 3, name: 'Slip Melting Point', unit: '°C', inputType: 'number', weightage: 30, expectedValue: '22–26', visibleToVendor: true },
			{ id: 'ts-8', itemId: 4, name: 'Cold Test (0°C, 5.5 hrs)', unit: 'Result', inputType: 'yesno', weightage: 25, expectedValue: 'Yes', visibleToVendor: true },
			{ id: 'ts-9', itemId: 5, name: 'Lauric Acid Content', unit: '%', inputType: 'percent', weightage: 25, expectedValue: '45–52', visibleToVendor: true },
			{ id: 'ts-10', itemId: 6, name: 'Smoke Point', unit: '°C', inputType: 'number', weightage: 25, expectedValue: '≥ 230', visibleToVendor: true },
			{ id: 'ts-11', itemId: 7, name: 'Erucic Acid Level', unit: '%', inputType: 'percent', weightage: 30, expectedValue: '≤ 2.0', visibleToVendor: true },
			{ id: 'ts-12', itemId: 8, name: 'Solid Fat Content @ 20°C', unit: '%', inputType: 'percent', weightage: 30, expectedValue: '20–26', visibleToVendor: true },
			{ id: 'ts-13', itemId: 9, name: 'SFC @ 30°C (Sharp Melt)', unit: '%', inputType: 'percent', weightage: 30, expectedValue: '45–55', visibleToVendor: true },
			{ id: 'ts-14', itemId: 10, name: 'Milk Fat Purity (Anhydrous)', unit: '%', inputType: 'percent', weightage: 35, expectedValue: '≥ 99.8', visibleToVendor: true },
			{ id: 'ts-6', name: 'Halal & Batch COA Available', unit: 'Compliance', inputType: 'yesno', weightage: 15, expectedValue: 'Yes', visibleToVendor: true },
			{ id: 'ts-7', name: 'Packaging Type / Drum Liner Note', unit: 'Text', inputType: 'text', weightage: 10, expectedValue: '190 kg epoxy lined drum', visibleToVendor: false }
		],
		commercialHeads: [
			{ id: 'ch-1', name: 'Payment Credit Period (Days)', type: 'number', defaultVal: '30', note: 'Net days from GRN' },
			{ id: 'ch-2', name: 'Price Validity Period (Days)', type: 'number', defaultVal: '30', note: 'Firm quote days' },
			{ id: 'ch-3', name: 'Shelf Life Guarantee on Arrival', type: 'text', defaultVal: 'Min. 80% remaining', note: 'Mandatory policy' }
		],
		items: [
			{
				id: 1,
				code: '100403',
				name: 'Palm olein, RBD (Food Grade)',
				qty: 30000,
				unit: 'L',
				defaultUnitPrice: 175.0,
				needBy: '10 Jan 2027',
				trendName: 'Palm Olein RBD (BDT / L)',
				competitorBids: [
					{ id: 'cb-1042-1-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 164.5, lineTotal: 5762516, updatedAt: '27 Dec 2026, 1:42 PM' },
					{ id: 'cb-1042-1-c', vendorEmail: 'arif@rupsha.example', label: 'Supplier C', unitPrice: 172.0, lineTotal: 6025160, updatedAt: '27 Dec 2026, 11:18 AM' },
					{ id: 'cb-1042-1-d', vendorEmail: 'bids@padmaoil.example', label: 'Supplier D', unitPrice: 176.0, lineTotal: 6165280, updatedAt: '26 Dec 2026, 4:50 PM' }
				]
			},
			{
				id: 2,
				code: '100419',
				name: 'Refined soybean oil (Bulk)',
				qty: 15000,
				unit: 'L',
				defaultUnitPrice: 162.0,
				needBy: '12 Jan 2027',
				trendName: 'Refined Soybean Oil (BDT / L)',
				competitorBids: [
					{ id: 'cb-1042-2-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 161.0, lineTotal: 2849700, updatedAt: '27 Dec 2026, 1:10 PM' },
					{ id: 'cb-1042-2-c', vendorEmail: 'arif@rupsha.example', label: 'Supplier C', unitPrice: 164.5, lineTotal: 2911650, updatedAt: '27 Dec 2026, 10:05 AM' }
				]
			},
			{
				id: 3,
				code: '100427',
				name: 'Palm kernel olein (RBD)',
				qty: 8000,
				unit: 'KG',
				defaultUnitPrice: 214.0,
				needBy: '15 Jan 2027',
				trendName: 'Palm Kernel Olein (BDT / KG)',
				competitorBids: [
					{ id: 'cb-1042-3-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 205.0, lineTotal: 1935200, updatedAt: '27 Dec 2026, 2:01 PM' },
					{ id: 'cb-1042-3-c', vendorEmail: 'arif@rupsha.example', label: 'Supplier C', unitPrice: 209.5, lineTotal: 1977680, updatedAt: '27 Dec 2026, 12:14 PM' }
				]
			},
			{
				id: 4,
				code: '100431',
				name: 'Sunflower oil, refined (Winterized)',
				qty: 12000,
				unit: 'L',
				defaultUnitPrice: 228.0,
				needBy: '16 Jan 2027',
				trendName: 'Refined Sunflower Oil (BDT / L)',
				competitorBids: [
					{ id: 'cb-1042-4-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 224.0, lineTotal: 3171840, updatedAt: '27 Dec 2026, 3:12 PM' },
					{ id: 'cb-1042-4-c', vendorEmail: 'arif@rupsha.example', label: 'Supplier C', unitPrice: 229.5, lineTotal: 3249720, updatedAt: '27 Dec 2026, 11:40 AM' }
				]
			},
			{
				id: 5,
				code: '100438',
				name: 'RBD Coconut oil (Food Grade)',
				qty: 6500,
				unit: 'KG',
				defaultUnitPrice: 268.0,
				needBy: '18 Jan 2027',
				trendName: 'RBD Coconut Oil (BDT / KG)',
				competitorBids: [
					{ id: 'cb-1042-5-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 258.0, lineTotal: 1978860, updatedAt: '28 Dec 2026, 9:45 AM' },
					{ id: 'cb-1042-5-d', vendorEmail: 'bids@padmaoil.example', label: 'Supplier D', unitPrice: 265.0, lineTotal: 2032550, updatedAt: '27 Dec 2026, 5:10 PM' }
				]
			},
			{
				id: 6,
				code: '100442',
				name: 'Corn oil, refined (Bulk)',
				qty: 5000,
				unit: 'L',
				defaultUnitPrice: 245.0,
				needBy: '19 Jan 2027',
				trendName: 'Refined Corn Oil (BDT / L)',
				competitorBids: [
					{ id: 'cb-1042-6-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 241.0, lineTotal: 1421900, updatedAt: '27 Dec 2026, 4:05 PM' },
					{ id: 'cb-1042-6-c', vendorEmail: 'arif@rupsha.example', label: 'Supplier C', unitPrice: 246.0, lineTotal: 1451400, updatedAt: '26 Dec 2026, 3:30 PM' }
				]
			},
			{
				id: 7,
				code: '100449',
				name: 'Canola oil, low-erucic (Food Grade)',
				qty: 9000,
				unit: 'L',
				defaultUnitPrice: 215.0,
				needBy: '20 Jan 2027',
				trendName: 'Canola Oil (BDT / L)',
				competitorBids: [
					{ id: 'cb-1042-7-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 206.5, lineTotal: 2193030, updatedAt: '28 Dec 2026, 10:12 AM' },
					{ id: 'cb-1042-7-c', vendorEmail: 'arif@rupsha.example', label: 'Supplier C', unitPrice: 213.0, lineTotal: 2262060, updatedAt: '27 Dec 2026, 6:02 PM' }
				]
			},
			{
				id: 8,
				code: '100455',
				name: 'Bakery shortening (Hydrogenated)',
				qty: 7500,
				unit: 'KG',
				defaultUnitPrice: 198.0,
				needBy: '22 Jan 2027',
				trendName: 'Bakery Shortening (BDT / KG)',
				competitorBids: [
					{ id: 'cb-1042-8-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 188.0, lineTotal: 1663800, updatedAt: '28 Dec 2026, 8:55 AM' },
					{ id: 'cb-1042-8-d', vendorEmail: 'bids@padmaoil.example', label: 'Supplier D', unitPrice: 192.0, lineTotal: 1699200, updatedAt: '27 Dec 2026, 2:44 PM' }
				]
			},
			{
				id: 9,
				code: '100462',
				name: 'Cocoa butter substitute (CBS)',
				qty: 4000,
				unit: 'KG',
				defaultUnitPrice: 365.0,
				needBy: '24 Jan 2027',
				trendName: 'Cocoa Butter Substitute (BDT / KG)',
				competitorBids: [
					{ id: 'cb-1042-9-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 352.0, lineTotal: 1661440, updatedAt: '28 Dec 2026, 9:20 AM' },
					{ id: 'cb-1042-9-c', vendorEmail: 'arif@rupsha.example', label: 'Supplier C', unitPrice: 360.0, lineTotal: 1699200, updatedAt: '27 Dec 2026, 1:18 PM' }
				]
			},
			{
				id: 10,
				code: '100470',
				name: 'Anhydrous milk fat (AMF)',
				qty: 3200,
				unit: 'KG',
				defaultUnitPrice: 820.0,
				needBy: '25 Jan 2027',
				trendName: 'Anhydrous Milk Fat (BDT / KG)',
				competitorBids: [
					{ id: 'cb-1042-10-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 795.0, lineTotal: 3001920, updatedAt: '28 Dec 2026, 10:02 AM' },
					{ id: 'cb-1042-10-d', vendorEmail: 'bids@padmaoil.example', label: 'Supplier D', unitPrice: 818.0, lineTotal: 3088768, updatedAt: '27 Dec 2026, 4:38 PM' }
				]
			}
		],
		costSheetHeads: [
			{ id: 'cs-1', itemId: 1, label: 'Base refined palm olein', mode: 'number', expectedValue: '150.00', expectedVisibleToVendor: true, defaultVal: 148.0 },
			{ id: 'cs-2', itemId: 1, label: 'Refining & filtration overhead', mode: 'number', expectedValue: '8.00', expectedVisibleToVendor: true, defaultVal: 8.5 },
			{ id: 'cs-3', itemId: 1, label: 'Bulk / drum packaging', mode: 'number', expectedValue: '7.50', expectedVisibleToVendor: false, defaultVal: 7.5 },
			{ id: 'cs-4', itemId: 1, label: 'Freight & unloading', mode: 'number', expectedValue: '5.00', expectedVisibleToVendor: false, defaultVal: 4.5 },
			{ id: 'cs-5', itemId: 2, label: 'Crude soybean oil base', mode: 'number', expectedValue: '142.00', expectedVisibleToVendor: true, defaultVal: 141.0 },
			{ id: 'cs-6', itemId: 2, label: 'Degumming & neutralization', mode: 'number', expectedValue: '9.00', expectedVisibleToVendor: true, defaultVal: 8.5 },
			{ id: 'cs-7', itemId: 2, label: 'Bulk tanker freight', mode: 'number', expectedValue: '7.00', expectedVisibleToVendor: false, defaultVal: 7.0 },
			{ id: 'cs-8', itemId: 3, label: 'Kernel oil ex-refinery', mode: 'number', expectedValue: '188.00', expectedVisibleToVendor: true, defaultVal: 191.0 },
			{ id: 'cs-9', itemId: 3, label: 'Drum packing & COA', mode: 'number', expectedValue: '16.00', expectedVisibleToVendor: false, defaultVal: 16.0 },
			{ id: 'cs-10', itemId: 4, label: 'Refined sunflower oil base', mode: 'number', expectedValue: '202.00', expectedVisibleToVendor: true, defaultVal: 200.0 },
			{ id: 'cs-11', itemId: 4, label: 'Winterization & freight', mode: 'number', expectedValue: '18.00', expectedVisibleToVendor: false, defaultVal: 18.0 },
			{ id: 'cs-12', itemId: 5, label: 'Coconut oil ex-mill', mode: 'number', expectedValue: '240.00', expectedVisibleToVendor: true, defaultVal: 242.0 },
			{ id: 'cs-13', itemId: 5, label: 'Drums & handling', mode: 'number', expectedValue: '19.00', expectedVisibleToVendor: false, defaultVal: 19.0 },
			{ id: 'cs-14', itemId: 6, label: 'Refined corn oil base', mode: 'number', expectedValue: '220.00', expectedVisibleToVendor: true, defaultVal: 218.0 },
			{ id: 'cs-15', itemId: 6, label: 'Logistics & insurance', mode: 'number', expectedValue: '16.00', expectedVisibleToVendor: false, defaultVal: 16.0 },
			{ id: 'cs-16', itemId: 7, label: 'Canola oil base', mode: 'number', expectedValue: '192.00', expectedVisibleToVendor: true, defaultVal: 194.0 },
			{ id: 'cs-17', itemId: 7, label: 'Import handling & freight', mode: 'number', expectedValue: '15.00', expectedVisibleToVendor: false, defaultVal: 15.0 },
			{ id: 'cs-18', itemId: 8, label: 'Hydrogenated fat base', mode: 'number', expectedValue: '175.00', expectedVisibleToVendor: true, defaultVal: 0 },
			{ id: 'cs-19', itemId: 9, label: 'CBS specialty base', mode: 'number', expectedValue: '330.00', expectedVisibleToVendor: true, defaultVal: 0 },
			{ id: 'cs-20', itemId: 10, label: 'Imported AMF base', mode: 'number', expectedValue: '765.00', expectedVisibleToVendor: true, defaultVal: 0 }
		],
		documents: [
			{ id: 'doc-1042-1', name: 'RFQ-1042_Technical_Drawing_TankBay.pdf', type: 'PDF', size: '428 KB' },
			{ id: 'doc-1042-2', name: 'RFQ-1042_Commercial_Terms_DDP.pdf', type: 'PDF', size: '215 KB' }
		],
		buyerTerms: [
			'Partial line-item awards permitted; each edible oil product line is ranked independently.',
			'Quoted prices remain firm for 30 days validity from bid closing timestamp.',
			'Supplier bears transit insurance and unloading charges up to Chattogram Plant (P200).'
		],
		additionalInfoDefaults: {
			...DEFAULT_ADDITIONAL_INFO,
			pointOfDelivery: 'Chattogram Food Plant (P200) — Bulk Intake Gate 2',
			leadTime: '7 Days'
		}
	},
	'RFQ-1041': {
		biddingType: 'close',
		invitedEmails: ['sales@deltaagro.example', 'bids@hygienechem.example'],
		plant: 'Gazipur Refinery Plant (P100)',
		category: 'Cleaning chemicals',
		floatedDate: '1 Dec 2026, 10:15 AM',
		dueAtIso: futureIso(0, 22, 0), // Closing soon (today!)
		method: 'Close Bidding (Sealed)',
		enableMonthlyTrend: false,
		enableCostSheet: true,
		excelTemplateEnabled: false,
		currencyDefault: 'BDT',
		buyer: { name: 'Sadia Afrin', role: 'Indirect Procurement Lead (SNIM)', email: 'sadia.afrin@akijfood.com' },
		description:
			'Procurement of food-plant grade CIP Caustic Soda solution (32% NaOH w/w) for automated Clean-In-Place sanitation cycles at Gazipur Refinery Plant.',
		techSpecs: [
			{ id: 'ts-1', name: 'NaOH Concentration (w/w)', unit: '%', inputType: 'percent', weightage: 35, expectedValue: '31.5–32.5', visibleToVendor: true },
			{ id: 'ts-2', name: 'Heavy Metals (as Pb)', unit: 'ppm', inputType: 'number', weightage: 25, expectedValue: '≤ 2.0', visibleToVendor: true },
			{ id: 'ts-3', name: 'UN-Certified IBC Tote Compliance', unit: 'Compliance', inputType: 'yesno', weightage: 25, expectedValue: 'Yes', visibleToVendor: true },
			{ id: 'ts-4', name: 'SDS Emergency Contact & Notes', unit: 'Text', inputType: 'text', weightage: 15, expectedValue: '24/7 response line', visibleToVendor: false }
		],
		commercialHeads: [
			{ id: 'ch-1', name: 'IBC Tote Deposit / Return Terms', type: 'text', defaultVal: 'Returnable within 15 days', note: 'Mandatory' },
			{ id: 'ch-2', name: 'Payment Terms (Days)', type: 'number', defaultVal: '45', note: 'From GRN' }
		],
		items: [
			{ id: 1, code: '100412', name: 'CIP caustic soda solution (32%)', qty: 10000, unit: 'KG', defaultUnitPrice: 184.0, needBy: '2 Jan 2027' }
		],
		costSheetHeads: [
			{ id: 'cs-1', label: 'Base NaOH solution', mode: 'number', expectedValue: '148.00', expectedVisibleToVendor: true, defaultVal: 150.0 },
			{ id: 'cs-2', label: 'IBC tote & return logistics', mode: 'number', expectedValue: '16.50', expectedVisibleToVendor: false, defaultVal: 17.0 },
			{ id: 'cs-3', label: 'Hazardous freight & handling', mode: 'number', expectedValue: '13.00', expectedVisibleToVendor: true, defaultVal: 13.0 },
			{ id: 'cs-4', label: 'Lab testing & SDS compliance', mode: 'number', expectedValue: '4.00', expectedVisibleToVendor: false, defaultVal: 4.0 }
		],
		documents: [
			{ id: 'doc-1041-1', name: 'RFQ-1041_CIP_Chemical_Specs.pdf', type: 'PDF', size: '312 KB' },
			{ id: 'doc-1041-2', name: 'Plant_P100_Safety_SOP.pdf', type: 'PDF', size: '540 KB' }
		],
		buyerTerms: [
			'Prices must include returnable IBC tote collection handling.',
			'All delivery drivers must wear plant-mandated chemical PPE inside Gazipur P100.'
		],
		additionalInfoDefaults: {
			...DEFAULT_ADDITIONAL_INFO,
			pointOfDelivery: 'Gazipur Refinery Plant (P100) — Chemical Bay',
			leadTime: '4 Days'
		}
	},
	'RFQ-1040': {
		biddingType: 'close',
		allowPartialAward: true,
		invitedEmails: ['sales@deltaagro.example', 'sales@bengaldairy.example'],
		plant: 'Gazipur Refinery Plant (P100)',
		category: 'Sweeteners & Gases',
		floatedDate: '4 Dec 2026, 11:30 AM',
		dueAtIso: futureIso(6, 16, 0),
		method: 'Close Bidding (Sealed)',
		enableMonthlyTrend: true,
		enableCostSheet: true,
		excelTemplateEnabled: true,
		excelTemplateName: 'RFQ-1040_Sugar_CO2_Protected_Sheet.xlsx',
		excelTemplatePassword: 'AVL-1040-SG',
		materialTrendName: 'Refined Sugar ICUMSA 45 (BDT / KG)',
		currencyDefault: 'BDT',
		buyer: { name: 'Rafi Zaman', role: 'Procurement Buyer (RM)', email: 'rafi.zaman@akijfood.com' },
		description:
			'Combined raw material sourcing event covering refined ICUMSA 45 white sugar and beverage-grade liquid Carbon Dioxide (CO2) for carbonated beverage bottling lines at Gazipur Refinery Plant.',
		techSpecs: [
			{ id: 'ts-1', itemId: 1, name: 'Sugar Color (ICUMSA)', unit: 'IU', inputType: 'number', weightage: 30, expectedValue: '≤ 45', visibleToVendor: true },
			{ id: 'ts-2', itemId: 1, name: 'Sugar Moisture Content', unit: '%', inputType: 'percent', weightage: 20, expectedValue: '≤ 0.04', visibleToVendor: true },
			{ id: 'ts-3', itemId: 2, name: 'CO2 Purity (v/v)', unit: '%', inputType: 'percent', weightage: 25, expectedValue: '≥ 99.95', visibleToVendor: false },
			{ id: 'ts-4', itemId: 2, name: 'ISBT Beverage-Grade Certification', unit: 'Compliance', inputType: 'yesno', weightage: 15, expectedValue: 'Yes', visibleToVendor: true },
			{ id: 'ts-5', name: 'Country of Origin / Refinery Name', unit: 'Text', inputType: 'text', weightage: 10, expectedValue: 'Local / Approved Mill', visibleToVendor: false }
		],
		commercialHeads: [
			{ id: 'ch-1', name: 'Credit Period (Days)', type: 'number', defaultVal: '30', note: 'Net days from GRN' },
			{ id: 'ch-2', name: 'Partial Line Award Acceptance', type: 'text', defaultVal: 'Yes', note: 'Line-by-line award allowed' }
		],
		items: [
			{ id: 1, code: '100231', name: 'Refined sugar, ICUMSA 45', qty: 24000, unit: 'KG', defaultUnitPrice: 126.0, needBy: '12 Jan 2027', trendName: 'Refined Sugar ICUMSA 45 (BDT / KG)' },
			{ id: 2, code: '100503', name: 'Food-grade CO2 (Liquid Bulk)', qty: 60000, unit: 'KG', defaultUnitPrice: 21.5, needBy: '12 Jan 2027', trendName: 'Food-grade Liquid CO2 (BDT / KG)' }
		],
		costSheetHeads: [
			{ id: 'cs-1', itemId: 1, label: 'Ex-mill refined sugar', mode: 'number', expectedValue: '114.00', expectedVisibleToVendor: true, defaultVal: 114.5 },
			{ id: 'cs-2', itemId: 1, label: '50kg food-grade bagging', mode: 'number', expectedValue: '4.50', expectedVisibleToVendor: true, defaultVal: 4.5 },
			{ id: 'cs-3', itemId: 1, label: 'Transport & unloading', mode: 'number', expectedValue: '5.50', expectedVisibleToVendor: false, defaultVal: 5.5 },
			{ id: 'cs-4', itemId: 2, label: 'Liquid CO2 ex-plant', mode: 'number', expectedValue: '15.00', expectedVisibleToVendor: true, defaultVal: 15.5 },
			{ id: 'cs-5', itemId: 2, label: 'Cryo tanker freight & filling', mode: 'number', expectedValue: '5.00', expectedVisibleToVendor: false, defaultVal: 5.0 },
			{ id: 'cs-6', itemId: 2, label: 'ISBT lab purity test', mode: 'number', expectedValue: '1.00', expectedVisibleToVendor: true, defaultVal: 1.0 }
		],
		documents: [
			{ id: 'doc-1040-1', name: 'RFQ-1040_Sugar_ICUMSA45_SpecSheet.pdf', type: 'PDF', size: '286 KB' },
			{ id: 'doc-1040-2', name: 'RFQ-1040_CO2_ISBT_Requirements.pdf', type: 'PDF', size: '198 KB' }
		],
		buyerTerms: [
			'Partial line-item award permitted; Buyer may split quantities across suppliers.',
			'Liquid CO2 deliveries must match P100 cryogenic tank pressure ratings.'
		],
		additionalInfoDefaults: {
			...DEFAULT_ADDITIONAL_INFO,
			pointOfDelivery: 'Gazipur Refinery Plant (P100) — Sugar & Cryo Dock',
			leadTime: '5 Days'
		}
	},
	'RFQ-1039': {
		biddingType: 'close',
		invitedEmails: ['sales@deltaagro.example', 'sales@bengaldairy.example'],
		plant: 'Sirajganj Dairy Plant (P110)',
		category: 'Dairy',
		floatedDate: '19 Nov 2026, 9:30 AM',
		dueAtIso: '2026-12-03T17:00:00.000Z',
		method: 'Close Bidding (Sealed)',
		enableMonthlyTrend: false,
		enableCostSheet: true,
		excelTemplateEnabled: false,
		currencyDefault: 'BDT',
		resultByEmail: {
			'sales@deltaagro.example': 'Under Evaluation',
			'sales@bengaldairy.example': 'Under Evaluation'
		},
		buyer: { name: 'Mizanur Rahman', role: 'Head of R&D & QA', email: 'mizanur@akijfood.com' },
		description: 'Annual supply framework contract for Full Cream Milk Powder (26% fat) for dairy beverage and bakery production.',
		techSpecs: [
			{ id: 'ts-1', name: 'Fat Content', unit: '%', inputType: 'percent', weightage: 30, expectedValue: '26–28', visibleToVendor: true },
			{ id: 'ts-2', name: 'Moisture Content', unit: '%', inputType: 'percent', weightage: 25, expectedValue: '≤ 4.0', visibleToVendor: true }
		],
		commercialHeads: [{ id: 'ch-1', name: 'Credit Period (Days)', type: 'number', defaultVal: '45', note: '' }],
		items: [{ id: 1, code: '100245', name: 'Full cream milk powder 26%', qty: 50000, unit: 'KG', defaultUnitPrice: 512.0, needBy: 'Quarterly 2027' }],
		costSheetHeads: [],
		documents: [{ id: 'doc-1039-1', name: 'RFQ-1039_MilkPowder_Annual_Specs.pdf', type: 'PDF', size: '390 KB' }],
		buyerTerms: ['Annual fixed rate framework with quarterly release orders.'],
		additionalInfoDefaults: { ...DEFAULT_ADDITIONAL_INFO, pointOfDelivery: 'Sirajganj Dairy Plant (P110)' }
	},
	'RFQ-1037': {
		biddingType: 'open',
		allowPartialAward: true,
		invitedEmails: ['sales@deltaagro.example', 'sales@bengaldairy.example'],
		plant: 'Gazipur Refinery Plant (P100)',
		category: 'Bulk Commodities',
		floatedDate: '22 Nov 2026, 9:00 AM',
		dueAtIso: '2026-12-01T15:00:00.000Z',
		method: 'Open Bidding (Reverse Auction)',
		competitorBids: [],
		enableMonthlyTrend: false,
		enableCostSheet: true,
		excelTemplateEnabled: false,
		currencyDefault: 'BDT',
		resultByEmail: {
			'sales@deltaagro.example': 'Awarded',
			'sales@bengaldairy.example': 'Not Selected (Regret)'
		},
		buyer: { name: 'Rehana Akter', role: 'Head of Finance', email: 'rehana.akter@akijfood.com' },
		description: 'Multi-line commodity package covering Refined Sugar, RBD Palm Olein, and Natural Vanilla Flavouring.',
		techSpecs: [{ id: 'ts-1', name: 'Food-Grade Batch COA', unit: 'Compliance', inputType: 'yesno', weightage: 100, expectedValue: 'Yes', visibleToVendor: true }],
		commercialHeads: [{ id: 'ch-1', name: 'Credit Period (Days)', type: 'number', defaultVal: '30', note: '' }],
		items: [
			{
				id: 1,
				code: '100231',
				name: 'Refined sugar, ICUMSA 45',
				qty: 25000,
				unit: 'KG',
				defaultUnitPrice: 128.68,
				needBy: '20 Dec 2026',
				competitorBids: [
					{ id: 'cb-1037-1-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 125.43, lineTotal: 3135750, updatedAt: '1 Dec 2026, 2:40 PM' },
					{ id: 'cb-1037-1-c', vendorEmail: 'bids@easternsugar.example', label: 'Supplier C', unitPrice: 129.1, lineTotal: 3227500, updatedAt: '1 Dec 2026, 1:15 PM' }
				]
			},
			{
				id: 2,
				code: '100402',
				name: 'Palm olein, RBD',
				qty: 45000,
				unit: 'L',
				defaultUnitPrice: 166.6,
				needBy: '20 Dec 2026',
				competitorBids: [
					{ id: 'cb-1037-2-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 164.2, lineTotal: 7389000, updatedAt: '1 Dec 2026, 2:40 PM' },
					{ id: 'cb-1037-2-c', vendorEmail: 'bids@easternsugar.example', label: 'Supplier C', unitPrice: 168.0, lineTotal: 7560000, updatedAt: '1 Dec 2026, 1:15 PM' }
				]
			},
			{
				id: 3,
				code: '100517',
				name: 'Natural vanilla flavour',
				qty: 200,
				unit: 'KG',
				defaultUnitPrice: 2327.07,
				needBy: '20 Dec 2026',
				competitorBids: [
					{ id: 'cb-1037-3-b', vendorEmail: 'sales@bengaldairy.example', label: 'Supplier B', unitPrice: 2410.0, lineTotal: 482000, updatedAt: '1 Dec 2026, 2:40 PM' }
				]
			}
		],
		costSheetHeads: [],
		documents: [{ id: 'doc-1037-1', name: 'RFQ-1037_Tender_Package.pdf', type: 'PDF', size: '612 KB' }],
		buyerTerms: ['70/30 split allocation permitted.'],
		additionalInfoDefaults: { ...DEFAULT_ADDITIONAL_INFO }
	},
	'RFQ-1038': {
		biddingType: 'close',
		invitedEmails: ['sales@deltaagro.example', 'arif@rupsha.example'],
		plant: 'Chattogram Food Plant (P200)',
		category: 'Cocoa',
		floatedDate: '28 Nov 2026, 11:00 AM',
		dueAtIso: '2026-12-09T14:00:00.000Z',
		method: 'Close Bidding (Sealed)',
		enableMonthlyTrend: false,
		enableCostSheet: false,
		excelTemplateEnabled: false,
		currencyDefault: 'BDT',
		resultByEmail: {
			'sales@deltaagro.example': 'RFQ Canceled',
			'arif@rupsha.example': 'RFQ Canceled'
		},
		buyer: { name: 'Asif Mahmud', role: 'Raw Material Buyer', email: 'asif@akijfood.com' },
		description: 'Seasonal trial procurement of alkalized cocoa powder (22% fat) — canceled prior to bid opening.',
		techSpecs: [{ id: 'ts-1', name: 'Fat Content', unit: '%', inputType: 'percent', weightage: 100, expectedValue: '20–22', visibleToVendor: true }],
		commercialHeads: [],
		items: [{ id: 1, code: '100291', name: 'Cocoa powder, alkalized', qty: 1600, unit: 'KG', defaultUnitPrice: 512.5, needBy: '9 Dec 2026' }],
		costSheetHeads: [],
		documents: [{ id: 'doc-1038-1', name: 'RFQ-1038_Cancellation_Notice.pdf', type: 'PDF', size: '108 KB' }],
		buyerTerms: ['RFQ canceled prior to bid opening. No vendor obligations apply.'],
		additionalInfoDefaults: { ...DEFAULT_ADDITIONAL_INFO, pointOfDelivery: 'Chattogram Food Plant (P200)' }
	},
	'RFQ-1036': {
		biddingType: 'close',
		invitedEmails: ['bids@hygienechem.example'],
		plant: 'All Plants',
		category: 'PPE & Safety',
		floatedDate: '20 Nov 2026, 10:00 AM',
		dueAtIso: '2026-11-28T17:00:00.000Z',
		method: 'Close Bidding (Sealed)',
		enableMonthlyTrend: false,
		enableCostSheet: false,
		excelTemplateEnabled: false,
		currencyDefault: 'BDT',
		resultByEmail: { 'bids@hygienechem.example': 'Awarded' },
		buyer: { name: 'Faruk Hossain', role: 'Indirect Procurement Officer', email: 'faruk@akijfood.com' },
		description: 'Annual plant safety replenishment for steel-toe safety shoes and disposable hairnets.',
		techSpecs: [{ id: 'ts-1', name: 'EN ISO 20345 S3 Certified', unit: 'Compliance', inputType: 'yesno', weightage: 100, expectedValue: 'Yes', visibleToVendor: true }],
		commercialHeads: [],
		items: [{ id: 1, code: '400308', name: 'Safety shoes and hairnets', qty: 4000, unit: 'SET', defaultUnitPrice: 1428.0, needBy: '8 Dec 2026' }],
		costSheetHeads: [],
		documents: [{ id: 'doc-1036-1', name: 'RFQ-1036_PPE_Size_Matrix.xlsx', type: 'XLSX', size: '124 KB' }],
		buyerTerms: ['6-month warranty against manufacturing defects.'],
		additionalInfoDefaults: { ...DEFAULT_ADDITIONAL_INFO, pointOfDelivery: 'All Plants' }
	}
};

export function isPublishedRfq(raw) {
	return String(raw?.status || '').toLowerCase() !== 'draft';
}

export function isDeadlinePassed(rfq) {
	if (!rfq) return true;
	const st = String(rfq.status || '').toLowerCase();
	if (st === 'canceled' || st === 'cancelled' || st === 'open') return true;
	if (!rfq.dueAtIso) return false;
	return Date.now() > new Date(rfq.dueAtIso).getTime();
}

export function isClosingSoon(rfq) {
	if (!rfq || isDeadlinePassed(rfq)) return false;
	const diff = new Date(rfq.dueAtIso).getTime() - Date.now();
	return diff > 0 && diff <= 48 * 60 * 60 * 1000;
}

export function getCountdownText(rfq, nowMs = Date.now()) {
	if (!rfq?.dueAtIso) return '—';
	const st = String(rfq.status || '').toLowerCase();
	if (st === 'canceled' || st === 'cancelled') return 'Canceled';
	const diff = new Date(rfq.dueAtIso).getTime() - nowMs;
	if (diff <= 0) return 'Closed';
	const days = Math.floor(diff / (24 * 60 * 60 * 1000));
	const hrs = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
	const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
	if (days > 0) return `${days}d ${hrs}h ${mins}m left`;
	if (hrs > 0) return `${hrs}h ${mins}m left`;
	return `${mins}m left`;
}

export function enrichRfq(raw, awards = []) {
	const detail = RFQ_DETAIL_LIBRARY[raw.code];
	const st = String(raw.status || '').toLowerCase();
	const isPast = st === 'canceled' || st === 'cancelled' || st === 'open';
	const dueAtIso = detail?.dueAtIso || futureIso(isPast ? -10 : 5, 17, 0);
	const dueDisplay = formatDueFromIso(dueAtIso);
	const floatedDate = detail?.floatedDate || (raw.floating && raw.floating !== '—' ? `${raw.floating}, 9:00 AM` : 'Recently floated');

	if (detail) {
		return {
			...raw,
			...detail,
			bucket: isPast ? 'past' : 'active',
			dueAtIso,
			dueDisplay,
			floatedDate,
			deadlineDate: dueDisplay.split(',')[0],
			deadlineTime: dueDisplay.split(',')[1]?.trim() || '5:00 PM',
			deadlineFull: dueDisplay,
			systemTerms: SYSTEM_TERMS,
			awardHits: awards.filter((a) => a.rfq === raw.code)
		};
	}

	// Dynamic fallback for newly published RFQs created in E-Procurement
	const inferredType = st === 'bidding' ? 'open' : 'close';
	return {
		...raw,
		biddingType: inferredType,
		invitedEmails: ['sales@deltaagro.example', 'sales@bengaldairy.example'],
		bucket: isPast ? 'past' : 'active',
		plant: 'Northwind Foods & Beverages',
		category: raw.pgDesc || 'General',
		floatedDate,
		dueAtIso,
		dueDisplay,
		deadlineDate: dueDisplay.split(',')[0],
		deadlineTime: dueDisplay.split(',')[1]?.trim() || '5:00 PM',
		deadlineFull: dueDisplay,
		method: inferredType === 'open' ? 'Open Bidding (Reverse Auction)' : 'Close Bidding (Sealed)',
		competitorBids: [],
		enableMonthlyTrend: true,
		enableCostSheet: true,
		excelTemplateEnabled: false,
		currencyDefault: 'BDT',
		buyer: { name: 'Procurement Team', role: `Buyer (${raw.pg || 'RM'})`, email: 'procurement@akijfood.com' },
		description: `Published sourcing requirement for ${raw.title} under Purchase Group ${raw.pg}.`,
		techSpecs: [
			{ id: 'ts-1', name: 'Quality Specification Compliance', unit: 'Compliance', inputType: 'yesno', weightage: 50, expectedValue: 'Yes', visibleToVendor: true },
			{ id: 'ts-2', name: 'Technical Parameter Value', unit: 'Value', inputType: 'text', weightage: 50, expectedValue: 'Per spec sheet', visibleToVendor: false }
		],
		commercialHeads: [
			{ id: 'ch-1', name: 'Credit Period (Days)', type: 'number', defaultVal: '30', note: 'Net days from GRN' }
		],
		items: [{ id: 1, code: 'MAT-100999', name: raw.title, qty: 1000, unit: 'KG', defaultUnitPrice: 150, needBy: dueDisplay.split(',')[0] }],
		costSheetHeads: [
			{ id: 'cs-1', label: 'Base material / service cost', mode: 'number', expectedValue: '130.00', expectedVisibleToVendor: true, defaultVal: 130 },
			{ id: 'cs-2', label: 'Freight & handling', mode: 'number', expectedValue: '20.00', expectedVisibleToVendor: false, defaultVal: 20 }
		],
		documents: [{ id: `doc-${raw.code}-1`, name: `${raw.code}_Specification_Sheet.pdf`, type: 'PDF', size: '240 KB' }],
		buyerTerms: ['Standard food-grade / industrial delivery compliance applies.'],
		systemTerms: SYSTEM_TERMS,
		additionalInfoDefaults: { ...DEFAULT_ADDITIONAL_INFO },
		awardHits: awards.filter((a) => a.rfq === raw.code)
	};
}

export function buildSeedSubmissionsByEmail() {
	return {
		'sales@deltaagro.example': [
			{
				id: 'QT-2026-412',
				vendorEmail: 'sales@deltaagro.example',
				rfqCode: 'RFQ-1042',
				rfqTitle: 'Palm olein, reverse auction',
				status: 'Submitted',
				resultStatus: 'Under Evaluation',
				revision: 2,
				submittedAt: '12 Dec 2026, 2:18 PM',
				updatedAt: '14 Dec 2026, 4:05 PM',
				currency: 'BDT',
				subtotal: 20669000,
				totalDisc: 50850,
				totalVat: 3092722.5,
				totalAit: 618544.5,
				grandTotal: 24329417,
				termsAccepted: true,
				notes: 'Ready for reverse auction across 10 edible oil & specialty fat lines (Line 9 skipped for now).',
				techValues: {
					'ts-1': '0.08',
					'ts-2': '1.6',
					'ts-3': '0.04',
					'ts-4': '1.468',
					'ts-5': '24',
					'ts-6': 'Yes',
					'ts-7': '190 kg lined epoxy food-grade drums',
					'ts-8': 'Yes',
					'ts-9': '48',
					'ts-10': '232',
					'ts-11': '1.2',
					'ts-12': '',
					'ts-13': '',
					'ts-14': ''
				},
				extraTechLines: [{ id: 'et-1', itemId: 1, name: 'Color (Lovibond 5¼")', value: '2.6 R' }],
				commercialValues: { 'ch-1': '30', 'ch-2': '45', 'ch-3': '85% remaining' },
				extraCommLines: [],
				materialTrend: { m1: 168.0, m2: 171.5, m3: 169.5 },
				materialTrends: {
					1: { m1: 168.0, m2: 171.5, m3: 169.5 },
					2: { m1: 158.0, m2: 160.5, m3: 159.0 },
					3: { m1: 205.0, m2: 209.0, m3: 207.5 },
					4: { m1: 218.0, m2: 221.0, m3: 220.0 },
					5: { m1: 256.0, m2: 260.0, m3: 262.0 },
					6: { m1: 235.0, m2: 237.5, m3: 236.0 },
					7: { m1: 206.0, m2: 208.5, m3: 210.0 }
				},
				ingredientTrends: [
					{ id: 'ing-1', itemId: 1, name: 'Crude Palm Oil (CPO)', m1: 138.0, m2: 141.0, m3: 139.5 }
				],
				costSheetValues: {
					'cs-1': 148.0, 'cs-2': 8.5, 'cs-3': 7.5, 'cs-4': 4.5,
					'cs-5': 141.0, 'cs-6': 8.5, 'cs-7': 7.0,
					'cs-8': 191.0, 'cs-9': 16.0,
					'cs-10': 200.0, 'cs-11': 18.0,
					'cs-12': 242.0, 'cs-13': 19.0,
					'cs-14': 218.0, 'cs-15': 16.0,
					'cs-16': 194.0, 'cs-17': 15.0,
					'cs-18': 0, 'cs-19': 0, 'cs-20': 0
				},
				additionalInfo: {
					preferredLanguage: 'English',
					deliveryTerm: 'DDP Chattogram Plant (P200)',
					leadTime: '7 Days',
					transportOption: '190 kg Food-Grade Drums (Covered Van)',
					noOfConsignments: '3',
					pointOfDelivery: 'Chattogram Food Plant (P200) — Gate 2'
				},
				files: [
					{ id: 'f-1042-1', name: 'DeltaAgro_EdibleOils_COA_Dec2026.pdf', size: '384 KB', uploadedAt: '14 Dec 2026, 4:02 PM', type: 'PDF' }
				],
				items: [
					{ id: 1, code: '100403', name: 'Palm olein, RBD (Food Grade)', qty: 30000, unit: 'L', participating: true, unitPrice: 169.5, disc: 1, vat: 15, ait: 3, currency: 'BDT', lineTotal: 5940297 },
					{ id: 2, code: '100419', name: 'Refined soybean oil (Bulk)', qty: 15000, unit: 'L', participating: true, unitPrice: 159.0, disc: 0, vat: 15, ait: 3, currency: 'BDT', lineTotal: 2814300 },
					{ id: 3, code: '100427', name: 'Palm kernel olein (RBD)', qty: 8000, unit: 'KG', participating: true, unitPrice: 212.5, disc: 0, vat: 15, ait: 3, currency: 'BDT', lineTotal: 2006000 },
					{ id: 4, code: '100431', name: 'Sunflower oil, refined (Winterized)', qty: 12000, unit: 'L', participating: true, unitPrice: 221.0, disc: 0, vat: 15, ait: 3, currency: 'BDT', lineTotal: 3129360 },
					{ id: 5, code: '100438', name: 'RBD Coconut oil (Food Grade)', qty: 6500, unit: 'KG', participating: true, unitPrice: 263.0, disc: 0, vat: 15, ait: 3, currency: 'BDT', lineTotal: 2017210 },
					{ id: 6, code: '100442', name: 'Corn oil, refined (Bulk)', qty: 5000, unit: 'L', participating: true, unitPrice: 238.5, disc: 0, vat: 15, ait: 3, currency: 'BDT', lineTotal: 1407150 },
					{ id: 7, code: '100449', name: 'Canola oil, low-erucic (Food Grade)', qty: 9000, unit: 'L', participating: true, unitPrice: 211.0, disc: 0, vat: 15, ait: 3, currency: 'BDT', lineTotal: 2240820 },
					{ id: 8, code: '100455', name: 'Bakery shortening (Hydrogenated)', qty: 7500, unit: 'KG', participating: true, unitPrice: 196.0, disc: 0, vat: 15, ait: 3, currency: 'BDT', lineTotal: 1734600 },
					{ id: 9, code: '100462', name: 'Cocoa butter substitute (CBS)', qty: 4000, unit: 'KG', participating: false, unitPrice: 0, disc: 0, vat: 15, ait: 3, currency: 'BDT', lineTotal: 0 },
					{ id: 10, code: '100470', name: 'Anhydrous milk fat (AMF)', qty: 3200, unit: 'KG', participating: true, unitPrice: 805.0, disc: 0, vat: 15, ait: 3, currency: 'BDT', lineTotal: 3039680 }
				],
				revisionHistory: [
					{ rev: 1, at: '12 Dec 2026, 2:18 PM', grandTotal: 24720000, note: 'Initial 10-line submission' },
					{ rev: 2, at: '14 Dec 2026, 4:05 PM', grandTotal: 24329417, note: 'Revised Line 1–7 unit rates' }
				]
			},
			{
				id: 'QT-2026-389',
				vendorEmail: 'sales@deltaagro.example',
				rfqCode: 'RFQ-1039',
				rfqTitle: 'Milk powder, annual contract',
				status: 'Submitted',
				resultStatus: 'Under Evaluation',
				revision: 1,
				submittedAt: '2 Dec 2026, 4:42 PM',
				updatedAt: '2 Dec 2026, 4:42 PM',
				currency: 'BDT',
				subtotal: 25600000,
				totalDisc: 0,
				totalVat: 0,
				totalAit: 768000,
				grandTotal: 26368000,
				termsAccepted: true,
				notes: '100% technically complied (QA Lab verified).',
				techValues: { 'ts-1': '26.8', 'ts-2': '3.6' },
				extraTechLines: [],
				commercialValues: { 'ch-1': '45' },
				extraCommLines: [],
				materialTrend: { m1: '', m2: '', m3: '' },
				ingredientTrends: [],
				costSheetValues: {},
				additionalInfo: { ...DEFAULT_ADDITIONAL_INFO, pointOfDelivery: 'Sirajganj Dairy Plant (P110)', leadTime: '14 Days' },
				files: [{ id: 'f-1039-1', name: 'DeltaAgro_FCMP26_LabCOA.pdf', size: '620 KB', uploadedAt: '2 Dec 2026, 4:39 PM', type: 'PDF' }],
				items: [{ id: 1, name: 'Full cream milk powder 26%', qty: 50000, unit: 'KG', unitPrice: 512, disc: 0, vat: 0, ait: 3, currency: 'BDT' }],
				revisionHistory: [{ rev: 1, at: '2 Dec 2026, 4:42 PM', grandTotal: 26368000, note: 'Initial submission' }]
			},
			{
				id: 'QT-2026-354',
				vendorEmail: 'sales@deltaagro.example',
				rfqCode: 'RFQ-1037',
				rfqTitle: 'Sugar, edible oil and food ingredient',
				status: 'Submitted',
				resultStatus: 'Awarded',
				revision: 2,
				submittedAt: '29 Nov 2026, 1:12 PM',
				updatedAt: '30 Nov 2026, 10:08 AM',
				currency: 'BDT',
				subtotal: 11179414,
				totalDisc: 0,
				totalVat: 0,
				totalAit: 0,
				grandTotal: 11179414,
				termsAccepted: true,
				notes: 'Awarded Line 3 (100% Natural vanilla flavour) + 30% split on Line 1 Sugar.',
				techValues: { 'ts-1': 'Yes' },
				extraTechLines: [],
				commercialValues: { 'ch-1': '30' },
				extraCommLines: [],
				materialTrend: { m1: '', m2: '', m3: '' },
				ingredientTrends: [],
				costSheetValues: {},
				additionalInfo: { ...DEFAULT_ADDITIONAL_INFO },
				files: [{ id: 'f-1037-1', name: 'DeltaAgro_RFQ1037_Offer_V2.pdf', size: '445 KB', uploadedAt: '30 Nov 2026, 10:08 AM', type: 'PDF' }],
				items: [
					{ id: 1, code: '100231', name: 'Refined sugar, ICUMSA 45', qty: 25000, unit: 'KG', participating: true, unitPrice: 128.68, disc: 0, vat: 0, ait: 0, currency: 'BDT', lineTotal: 3217000, lineAwardStatus: 'Partial (30%)' },
					{ id: 2, code: '100402', name: 'Palm olein, RBD', qty: 45000, unit: 'L', participating: true, unitPrice: 166.6, disc: 0, vat: 0, ait: 0, currency: 'BDT', lineTotal: 7497000, lineAwardStatus: 'Not Selected' },
					{ id: 3, code: '100517', name: 'Natural vanilla flavour', qty: 200, unit: 'KG', participating: true, unitPrice: 2327.07, disc: 0, vat: 0, ait: 0, currency: 'BDT', lineTotal: 465414, lineAwardStatus: 'Awarded (100%)' }
				],
				revisionHistory: [
					{ rev: 1, at: '29 Nov 2026, 1:12 PM', grandTotal: 11284000, note: 'Initial offer' },
					{ rev: 2, at: '30 Nov 2026, 10:08 AM', grandTotal: 11179414, note: 'Negotiated final revision' }
				]
			},
			{
				id: 'QT-2026-360',
				vendorEmail: 'sales@deltaagro.example',
				rfqCode: 'RFQ-1038',
				rfqTitle: 'Cocoa powder',
				status: 'Submitted',
				resultStatus: 'RFQ Canceled',
				revision: 1,
				submittedAt: '1 Dec 2026, 11:20 AM',
				updatedAt: '1 Dec 2026, 11:20 AM',
				currency: 'BDT',
				subtotal: 820000,
				totalDisc: 0,
				totalVat: 0,
				totalAit: 0,
				grandTotal: 820000,
				termsAccepted: true,
				notes: 'Seasonal trial RFQ canceled by buyer prior to opening.',
				techValues: { 'ts-1': '21.5' },
				extraTechLines: [],
				commercialValues: {},
				extraCommLines: [],
				materialTrend: { m1: '', m2: '', m3: '' },
				ingredientTrends: [],
				costSheetValues: {},
				additionalInfo: { ...DEFAULT_ADDITIONAL_INFO, pointOfDelivery: 'Chattogram Food Plant (P200)' },
				files: [],
				items: [{ id: 1, name: 'Cocoa powder, alkalized', qty: 1600, unit: 'KG', unitPrice: 512.5, disc: 0, vat: 0, ait: 0, currency: 'BDT' }],
				revisionHistory: [{ rev: 1, at: '1 Dec 2026, 11:20 AM', grandTotal: 820000, note: 'Initial submission' }]
			}
		],
		'sales@bengaldairy.example': [
			{
				id: 'QT-2026-392',
				vendorEmail: 'sales@bengaldairy.example',
				rfqCode: 'RFQ-1039',
				rfqTitle: 'Milk powder, annual contract',
				status: 'Submitted',
				resultStatus: 'Under Evaluation',
				revision: 1,
				submittedAt: '1 Dec 2026, 3:25 PM',
				updatedAt: '1 Dec 2026, 3:25 PM',
				currency: 'BDT',
				subtotal: 25450000,
				totalDisc: 0,
				totalVat: 0,
				totalAit: 763500,
				grandTotal: 26213500,
				termsAccepted: true,
				notes: '100% compliant across all lab specs.',
				techValues: { 'ts-1': '26.5', 'ts-2': '3.8' },
				extraTechLines: [],
				commercialValues: { 'ch-1': '45' },
				extraCommLines: [],
				materialTrend: { m1: '', m2: '', m3: '' },
				ingredientTrends: [],
				costSheetValues: {},
				additionalInfo: { ...DEFAULT_ADDITIONAL_INFO, pointOfDelivery: 'Sirajganj Dairy Plant (P110)' },
				files: [{ id: 'f-b1', name: 'BengalDairy_COA_2026.pdf', size: '410 KB', uploadedAt: '1 Dec 2026, 3:20 PM', type: 'PDF' }],
				items: [{ id: 1, name: 'Full cream milk powder 26%', qty: 50000, unit: 'KG', unitPrice: 509, disc: 0, vat: 0, ait: 3, currency: 'BDT' }],
				revisionHistory: [{ rev: 1, at: '1 Dec 2026, 3:25 PM', grandTotal: 26213500, note: 'Initial submission' }]
			},
			{
				id: 'QT-2026-358',
				vendorEmail: 'sales@bengaldairy.example',
				rfqCode: 'RFQ-1037',
				rfqTitle: 'Sugar, edible oil and food ingredient',
				status: 'Submitted',
				resultStatus: 'Not Selected (Regret)',
				revision: 1,
				submittedAt: '28 Nov 2026, 4:10 PM',
				updatedAt: '28 Nov 2026, 4:10 PM',
				currency: 'BDT',
				subtotal: 10806882,
				totalDisc: 0,
				totalVat: 0,
				totalAit: 0,
				grandTotal: 10806882,
				termsAccepted: true,
				notes: 'Thank you for participating. Not selected for final award line.',
				techValues: { 'ts-1': 'Yes' },
				extraTechLines: [],
				commercialValues: { 'ch-1': '30' },
				extraCommLines: [],
				materialTrend: { m1: '', m2: '', m3: '' },
				ingredientTrends: [],
				costSheetValues: {},
				additionalInfo: { ...DEFAULT_ADDITIONAL_INFO },
				files: [],
				items: [{ id: 1, name: 'Refined sugar, ICUMSA 45', qty: 25000, unit: 'KG', unitPrice: 125.43, disc: 0, vat: 0, ait: 0, currency: 'BDT' }],
				revisionHistory: [{ rev: 1, at: '28 Nov 2026, 4:10 PM', grandTotal: 10806882, note: 'Initial submission' }]
			}
		]
	};
}

export function buildSeedNotifications() {
	return [
		{ id: 'vn-1', vendorEmail: 'sales@deltaagro.example', category: 'deadline', title: 'Due soon: RFQ-1041 closes today', meta: 'CIP caustic soda • Reminder sent via Email & SMS', time: '1h ago', rfqCode: 'RFQ-1041', unread: true },
		{ id: 'vn-2', vendorEmail: 'sales@deltaagro.example', category: 'rfq', title: 'New RFQ invite: RFQ-1040', meta: 'Sugar and food-grade CO2 • Password-protected Excel sheet ready', time: '5h ago', rfqCode: 'RFQ-1040', unread: true },
		{ id: 'vn-3', vendorEmail: 'sales@deltaagro.example', category: 'due-change', title: 'Due date updated: RFQ-1042', meta: 'Palm olein, reverse auction • Extended by 2 days', time: '1d ago', rfqCode: 'RFQ-1042', unread: true },
		{ id: 'vn-4', vendorEmail: 'sales@deltaagro.example', category: 'award', title: 'Award notification: RFQ-1037', meta: 'Congratulations! Awarded Natural vanilla flavour (100%)', time: '2d ago', rfqCode: 'RFQ-1037', unread: false },
		{ id: 'vn-5', vendorEmail: 'sales@deltaagro.example', category: 'cancel', title: 'RFQ canceled: RFQ-1038', meta: 'Cocoa powder trial canceled prior to bid opening', time: '4d ago', rfqCode: 'RFQ-1038', unread: false },
		{ id: 'vn-b1', vendorEmail: 'sales@bengaldairy.example', category: 'rfq', title: 'New RFQ invite: RFQ-1040', meta: 'Sugar and food-grade CO2 • Submit quote before deadline', time: '5h ago', rfqCode: 'RFQ-1040', unread: true },
		{ id: 'vn-b2', vendorEmail: 'sales@bengaldairy.example', category: 'regret', title: 'Regret notice: RFQ-1037', meta: 'Thank you for bidding. Not selected for final award.', time: '2d ago', rfqCode: 'RFQ-1037', unread: false }
	];
}

export function generateOtpCode() {
	return `OTP-${Math.floor(100000 + Math.random() * 900000)}`;
}
