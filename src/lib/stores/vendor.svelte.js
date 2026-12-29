import {
	EPROC_AWARDS_SEED,
	EPROC_ORDERS_SEED,
	EPROC_RFQS_SEED,
	SEED_PORTAL_ACCOUNTS,
	buildSeedNotifications,
	buildSeedSubmissionsByEmail,
	enrichRfq,
	generateOtpCode,
	isClosingSoon,
	isDeadlinePassed,
	isPublishedRfq
} from '$lib/data/eprocRfqBridge.js';
import { getNow12Hour, getNowDateTime12 } from '$lib/utils/format.js';

const STORAGE_KEY = 'avl_vendor_portal_frs_v2';
const clone = (v) => JSON.parse(JSON.stringify(v));

function readPersisted() {
	if (typeof localStorage === 'undefined') return null;
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		// Seamless multi-product upgrade: refresh stale <10-line RFQ-1042 seed submission while preserving login/accounts
		const deltaSubs = parsed?.submissionsByEmail?.['sales@deltaagro.example'];
		const old1042 = Array.isArray(deltaSubs) ? deltaSubs.find((s) => s.rfqCode === 'RFQ-1042') : null;
		if (old1042 && (!Array.isArray(old1042.items) || old1042.items.length < 10 || old1042.grandTotal === 26130097)) {
			const freshSeed = buildSeedSubmissionsByEmail()['sales@deltaagro.example'].find((s) => s.rfqCode === 'RFQ-1042');
			const idx = deltaSubs.findIndex((s) => s.rfqCode === 'RFQ-1042');
			if (freshSeed && idx >= 0) deltaSubs[idx] = freshSeed;
		}
		return parsed;
	} catch {
		return null;
	}
}

const persisted = readPersisted();

export const vendorState = $state({
	isAuthenticated: Boolean(persisted?.isAuthenticated),
	activeVendorEmail: persisted?.activeVendorEmail || 'sales@deltaagro.example',
	accounts: persisted?.accounts ? persisted.accounts : clone(SEED_PORTAL_ACCOUNTS),
	rawRfqs: persisted?.rawRfqs ? persisted.rawRfqs : clone(EPROC_RFQS_SEED),
	awards: persisted?.awards ? persisted.awards : clone(EPROC_AWARDS_SEED),
	orders: persisted?.orders ? persisted.orders : clone(EPROC_ORDERS_SEED),
	submissionsByEmail: persisted?.submissionsByEmail
		? persisted.submissionsByEmail
		: buildSeedSubmissionsByEmail(),
	draftsByEmail: persisted?.draftsByEmail ? persisted.draftsByEmail : {},
	notifications: persisted?.notifications ? persisted.notifications : buildSeedNotifications(),
	complianceDocsByEmail: persisted?.complianceDocsByEmail
		? persisted.complianceDocsByEmail
		: {
				'sales@deltaagro.example': [
					{ id: 'cd-1', title: 'Trade License (FY 2026–27)', filename: 'DeltaAgro_TradeLicense_2026.pdf', size: '1.2 MB', status: 'Verified', expiry: '30 Jun 2027', updatedAt: '12 Aug 2026' },
					{ id: 'cd-2', title: 'BIN / VAT Registration Certificate', filename: 'DeltaAgro_BIN_Certificate.pdf', size: '420 KB', status: 'Verified', expiry: 'Permanent', updatedAt: '05 Jan 2026' },
					{ id: 'cd-3', title: 'Halal & ISO 22000 Certificate', filename: 'DeltaAgro_ISO22000_Halal.pdf', size: '1.8 MB', status: 'Verified', expiry: '15 Sep 2027', updatedAt: '14 Sep 2026' }
				],
				'sales@bengaldairy.example': [
					{ id: 'cd-b1', title: 'Trade License (FY 2026–27)', filename: 'BengalDairy_TradeLicense_2026.pdf', size: '980 KB', status: 'Verified', expiry: '30 Jun 2027', updatedAt: '09 Aug 2026' }
				]
			},
	notifPrefs: persisted?.notifPrefs || {
		newRfqEmail: true,
		newRfqInApp: true,
		deadlineReminder24h: true,
		awardAlerts: true
	},
	lastSyncTime: persisted?.lastSyncTime || '8:34 AM',
	syncSource: persisted?.syncSource || 'E-Procurement Shared Bridge',
	syncing: false,
	sidebarCollapsed: false,
	mobileSidebarOpen: false
});

export const uiState = $state({
	toasts: [],
	modal: null
});

export function persistState() {
	if (typeof localStorage === 'undefined') return;
	try {
		localStorage.setItem(
			STORAGE_KEY,
			JSON.stringify({
				isAuthenticated: vendorState.isAuthenticated,
				activeVendorEmail: vendorState.activeVendorEmail,
				accounts: vendorState.accounts,
				rawRfqs: vendorState.rawRfqs,
				awards: vendorState.awards,
				orders: vendorState.orders,
				submissionsByEmail: vendorState.submissionsByEmail,
				draftsByEmail: vendorState.draftsByEmail,
				notifications: vendorState.notifications,
				complianceDocsByEmail: vendorState.complianceDocsByEmail,
				notifPrefs: vendorState.notifPrefs,
				lastSyncTime: vendorState.lastSyncTime,
				syncSource: vendorState.syncSource
			})
		);
	} catch {
		// ignore quota errors
	}
}

async function pushPortalAccountsToBridge() {
	try {
		await fetch('/api/portal-access', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ accounts: vendorState.accounts })
		});
	} catch {
		// offline / static fallback
	}
}

export async function pullPortalAccountsFromBridge() {
	try {
		const res = await fetch('/api/portal-access', { cache: 'no-store' });
		if (!res.ok) return;
		const data = await res.json();
		if (data?.ok && Array.isArray(data.accounts) && data.accounts.length > 0) {
			vendorState.accounts = data.accounts;
			persistState();
		} else {
			await pushPortalAccountsToBridge();
		}
	} catch {
		// offline / static fallback
	}
}

export function getActiveVendor() {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	return vendorState.accounts.find((v) => v.email.toLowerCase() === em) || vendorState.accounts[0];
}

// STRICT PRIVACY ISOLATION: Only RFQs where logged-in vendor's email is invited
export function getInvitedRfqs() {
	const email = String(vendorState.activeVendorEmail || '').toLowerCase();
	return vendorState.rawRfqs
		.filter(isPublishedRfq)
		.map((r) => enrichRfq(r, vendorState.awards))
		.filter((r) => (r.invitedEmails || []).map((x) => x.toLowerCase()).includes(email));
}

export function getActiveRfqs() {
	return getInvitedRfqs().filter((r) => r.bucket === 'active');
}

export function getPastRfqs() {
	return getInvitedRfqs().filter((r) => r.bucket === 'past');
}

export function getRfqByCode(code) {
	return getInvitedRfqs().find((r) => r.code.toLowerCase() === String(code || '').toLowerCase()) || null;
}

export function getVendorSubmissions() {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	return vendorState.submissionsByEmail[em] || [];
}

export function getSubmissionForRfq(rfqCode) {
	return getVendorSubmissions().find((s) => s.rfqCode === rfqCode) || null;
}

export function getDraftForRfq(rfqCode) {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	return vendorState.draftsByEmail[em]?.[rfqCode] || null;
}

export function getVendorNotifications() {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	return vendorState.notifications.filter(
		(n) => !n.vendorEmail || n.vendorEmail.toLowerCase() === em
	);
}

export function getRfqVendorStatus(rfq) {
	const sub = getSubmissionForRfq(rfq.code);
	const draft = getDraftForRfq(rfq.code);
	if (isDeadlinePassed(rfq)) return 'Closed';
	if (sub) return 'Submitted';
	if (draft) return 'Draft';
	return 'Invited';
}

export function getClosingSoonRfqs() {
	return getActiveRfqs().filter((r) => isClosingSoon(r));
}

export function getActiveRfqsByType(type) {
	return getActiveRfqs().filter((r) => (r.biddingType || 'close') === type);
}

export function getSubmissionsByType(type) {
	const subs = getVendorSubmissions();
	return subs.filter((s) => {
		const rfq = getRfqByCode(s.rfqCode);
		return rfq ? (rfq.biddingType || 'close') === type : type === 'close';
	});
}

export function computeLineTotals(it) {
	if (!it || it.participating === false) {
		return { base: 0, discAmt: 0, net: 0, vatAmt: 0, aitAmt: 0, lineTotal: 0 };
	}
	const qty = Number(it.qty) || 0;
	const unitPrice = Number(it.unitPrice) || 0;
	const base = unitPrice * qty;
	const discAmt = base * ((Number(it.disc) || 0) / 100);
	const net = Math.max(0, base - discAmt);
	const vatAmt = net * ((Number(it.vat) || 0) / 100);
	const aitAmt = net * ((Number(it.ait) || 0) / 100);
	return { base, discAmt, net, vatAmt, aitAmt, lineTotal: net + vatAmt + aitAmt };
}

/**
 * Per-product Open Bidding leaderboard (lowest lineTotal = Rank #1).
 * For Close Bidding ('close'), strictly returns [] to hide competitors.
 */
export function getOpenBiddingLineRanking(rfq, itemId) {
	if (!rfq || rfq.biddingType !== 'open') return [];
	const item = (rfq.items || []).find((i) => String(i.id) === String(itemId));
	if (!item) return [];
	const myEmail = String(vendorState.activeVendorEmail || '').toLowerCase();
	const mySub = getSubmissionForRfq(rfq.code);
	const me = getActiveVendor();

	const entries = [];
	(item.competitorBids || []).forEach((cb) => {
		if (String(cb.vendorEmail || '').toLowerCase() === myEmail) return;
		const lt = Number(cb.lineTotal) || (Number(cb.unitPrice) || 0) * (Number(item.qty) || 0);
		entries.push({
			id: cb.id,
			label: cb.label,
			unitPrice: Number(cb.unitPrice) || 0,
			lineTotal: lt,
			grandTotal: lt,
			updatedAt: cb.updatedAt,
			isMe: false
		});
	});

	const myItem = mySub?.items?.find((x) => String(x.id) === String(item.id));
	if (mySub && myItem && myItem.participating !== false && (Number(myItem.unitPrice) || 0) > 0) {
		const calc = computeLineTotals(myItem);
		const lt = calc.lineTotal || Number(myItem.lineTotal) || 0;
		entries.push({
			id: `${mySub.id}-L${item.id}`,
			label: `${me?.name || 'You'} (You)`,
			unitPrice: Number(myItem.unitPrice) || 0,
			lineTotal: lt,
			grandTotal: lt,
			updatedAt: mySub.updatedAt,
			revision: mySub.revision || 1,
			isMe: true
		});
	}

	entries.sort((a, b) => a.lineTotal - b.lineTotal);
	const lowest = entries[0]?.lineTotal || 0;
	const lowestUnit = entries[0]?.unitPrice || 0;

	return entries.map((e, idx) => ({
		...e,
		rank: idx + 1,
		diffFromL1: e.lineTotal - lowest,
		diffUnitFromL1: e.unitPrice - lowestUnit
	}));
}

export function getMyOpenBiddingLineRank(rfq, itemId) {
	const board = getOpenBiddingLineRanking(rfq, itemId);
	const mine = board.find((e) => e.isMe);
	return mine ? mine.rank : null;
}

export function getOpenBiddingLeadingSummary(rfq) {
	const items = rfq?.items || [];
	const totalLines = items.length;
	if (!rfq || rfq.biddingType !== 'open' || totalLines === 0) {
		return { leadingCount: 0, participatingCount: 0, totalLines };
	}
	let leadingCount = 0;
	let participatingCount = 0;
	items.forEach((it) => {
		const rk = getMyOpenBiddingLineRank(rfq, it.id);
		if (rk !== null) {
			participatingCount += 1;
			if (rk === 1) leadingCount += 1;
		}
	});
	return { leadingCount, participatingCount, totalLines };
}

/**
 * Computes live Open Bidding package leaderboard (lowest grandTotal = Rank #1).
 * Aggregates per-product competitorBids when present, falling back to RFQ-level competitorBids.
 * For Close Bidding ('close'), returns empty array to enforce strict privacy.
 */
export function getOpenBiddingRanking(rfq) {
	if (!rfq || rfq.biddingType !== 'open') return [];
	const myEmail = String(vendorState.activeVendorEmail || '').toLowerCase();
	const mySub = getSubmissionForRfq(rfq.code);
	const me = getActiveVendor();
	const items = rfq.items || [];
	const totalLines = items.length || 1;
	const hasLineBids = items.some((it) => (it.competitorBids || []).length > 0);

	const entries = [];
	if (hasLineBids) {
		const byVendor = new Map();
		items.forEach((it) => {
			(it.competitorBids || []).forEach((cb) => {
				const key = String(cb.vendorEmail || cb.label).toLowerCase();
				if (key === myEmail) return;
				const lt = Number(cb.lineTotal) || (Number(cb.unitPrice) || 0) * (Number(it.qty) || 0);
				if (!byVendor.has(key)) {
					byVendor.set(key, {
						id: `pkg-${key}`,
						label: cb.label,
						grandTotal: 0,
						quotedLines: 0,
						updatedAt: cb.updatedAt,
						isMe: false
					});
				}
				const agg = byVendor.get(key);
				agg.grandTotal += lt;
				agg.quotedLines += 1;
				agg.updatedAt = cb.updatedAt || agg.updatedAt;
			});
		});
		byVendor.forEach((agg) => {
			entries.push({
				...agg,
				unitPrice: totalLines === 1 ? agg.grandTotal / (items[0]?.qty || 1) : 0,
				totalLines,
				complete: agg.quotedLines >= totalLines
			});
		});
	} else {
		(rfq.competitorBids || []).forEach((cb) => {
			if (String(cb.vendorEmail || '').toLowerCase() === myEmail) return;
			entries.push({
				id: cb.id,
				label: cb.label,
				unitPrice: Number(cb.unitPrice) || 0,
				grandTotal: Number(cb.grandTotal) || 0,
				quotedLines: totalLines,
				totalLines,
				complete: true,
				updatedAt: cb.updatedAt,
				isMe: false
			});
		});
	}

	if (mySub) {
		const activeItems = (mySub.items || []).filter((x) => x.participating !== false && (Number(x.unitPrice) || 0) > 0);
		const quotedLines = activeItems.length || (mySub.grandTotal > 0 ? 1 : 0);
		entries.push({
			id: mySub.id,
			label: `${me?.name || 'You'} (You)`,
			unitPrice: Number(mySub.items?.[0]?.unitPrice) || 0,
			grandTotal: Number(mySub.grandTotal) || 0,
			quotedLines,
			totalLines,
			complete: quotedLines >= totalLines,
			updatedAt: mySub.updatedAt,
			revision: mySub.revision || 1,
			isMe: true
		});
	}

	entries.sort((a, b) => a.grandTotal - b.grandTotal);
	const lowest = entries[0]?.grandTotal || 0;

	return entries.map((e, idx) => ({
		...e,
		rank: idx + 1,
		diffFromL1: e.grandTotal - lowest
	}));
}

export function getMyOpenBiddingRank(rfq) {
	const board = getOpenBiddingRanking(rfq);
	const mine = board.find((e) => e.isMe);
	return mine ? mine.rank : null;
}

export function getLowestOpenBid(rfq) {
	const board = getOpenBiddingRanking(rfq);
	return board[0] || null;
}

export function saveDraftQuotation(rfqCode, draft) {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	if (!vendorState.draftsByEmail[em]) vendorState.draftsByEmail[em] = {};
	vendorState.draftsByEmail[em][rfqCode] = {
		...clone(draft),
		savedAt: getNowDateTime12()
	};
	persistState();
	showToast(`Draft quotation saved for ${rfqCode}.`, 'info');
}

export function submitQuotation(rfq, payload) {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	if (!vendorState.submissionsByEmail[em]) vendorState.submissionsByEmail[em] = [];
	const list = vendorState.submissionsByEmail[em];
	const existingIdx = list.findIndex((s) => s.rfqCode === rfq.code);
	const now = getNowDateTime12();
	const prev = existingIdx >= 0 ? list[existingIdx] : null;
	const revision = prev ? (prev.revision || 1) + 1 : 1;

	const record = {
		id: prev ? prev.id : `QT-2026-${420 + Math.floor(Math.random() * 500)}`,
		vendorEmail: em,
		rfqCode: rfq.code,
		rfqTitle: rfq.title,
		status: 'Submitted',
		resultStatus: 'Under Evaluation',
		revision,
		submittedAt: prev ? prev.submittedAt : now,
		updatedAt: now,
		...clone(payload),
		revisionHistory: [
			...(prev?.revisionHistory || []),
			{ rev: revision, at: now, grandTotal: payload.grandTotal, note: revision === 1 ? 'Initial sealed submission' : `Resubmission #${revision} (latest captured)` }
		]
	};

	if (existingIdx >= 0) list[existingIdx] = record;
	else list.unshift(record);

	if (vendorState.draftsByEmail[em]?.[rfq.code]) {
		delete vendorState.draftsByEmail[em][rfq.code];
	}

	vendorState.notifications.unshift({
		id: `vn-${Date.now()}`,
		vendorEmail: em,
		category: 'rfq',
		title: revision > 1 ? `Quote revised: ${rfq.code} (Rev ${revision})` : `Quote submitted: ${rfq.code}`,
		meta: `${record.id} sealed in vault • ${now}`,
		time: 'Just now',
		rfqCode: rfq.code,
		unread: true
	});

	persistState();
	return record;
}

export function getVendorComplianceDocs() {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	return vendorState.complianceDocsByEmail[em] || [];
}

export function addOrUpdateComplianceDoc(doc) {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	if (!vendorState.complianceDocsByEmail[em]) vendorState.complianceDocsByEmail[em] = [];
	const docs = vendorState.complianceDocsByEmail[em];
	const idx = docs.findIndex((d) => d.id === doc.id);
	if (idx >= 0) docs[idx] = { ...docs[idx], ...doc };
	else docs.unshift(doc);
	persistState();
}

export function removeComplianceDoc(docId) {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	vendorState.complianceDocsByEmail[em] = (vendorState.complianceDocsByEmail[em] || []).filter((d) => d.id !== docId);
	persistState();
}

export function updateVendorProfile(updates) {
	const v = getActiveVendor();
	if (!v) return;
	Object.assign(v, updates);
	persistState();
	pushPortalAccountsToBridge();
	showToast('Company profile updated successfully.');
}

// FRS §5.1.1 Authentication, OTP, First-Login Force Change, 5-Fail Auto-Lock
export function authenticateVendor(email, password) {
	const em = String(email || '').trim().toLowerCase();
	const account = vendorState.accounts.find((a) => a.email.toLowerCase() === em);

	if (!account) {
		return { ok: false, error: 'This email is not invited to any RFQ in the E-Procurement system.' };
	}
	if (account.portalStatus === 'Disabled') {
		return { ok: false, error: 'Your vendor portal account has been disabled by Admin. Please contact procurement.' };
	}
	if (account.portalStatus === 'Locked (5 failed)') {
		return { ok: false, error: 'Account locked after 5 consecutive failed attempts. Please ask Admin to unlock it from /vendors → Portal Access.' };
	}

	if (account.password !== password) {
		account.failedAttempts = (account.failedAttempts || 0) + 1;
		if (account.failedAttempts >= 5) {
			account.portalStatus = 'Locked (5 failed)';
			persistState();
			pushPortalAccountsToBridge();
			return { ok: false, error: 'Account auto-locked after 5 consecutive failed attempts. Contact Admin to unlock.' };
		}
		persistState();
		pushPortalAccountsToBridge();
		const rem = 5 - account.failedAttempts;
		return { ok: false, error: `Invalid password. ${rem} attempt(s) remaining before account lock.` };
	}

	// Valid credentials
	account.failedAttempts = 0;
	if (account.mustChangePassword || account.portalStatus === 'First Login Pending') {
		vendorState.activeVendorEmail = account.email;
		persistState();
		pushPortalAccountsToBridge();
		return { ok: true, requiresPasswordChange: true, vendor: account };
	}

	account.lastLogin = getNowDateTime12();
	account.portalStatus = 'Active';
	vendorState.activeVendorEmail = account.email;
	vendorState.isAuthenticated = true;
	persistState();
	pushPortalAccountsToBridge();
	return { ok: true, requiresPasswordChange: false, vendor: account };
}

export function completeFirstLoginPasswordChange(email, newPassword) {
	const em = String(email || '').trim().toLowerCase();
	const account = vendorState.accounts.find((a) => a.email.toLowerCase() === em);
	if (!account) return { ok: false, error: 'Account not found.' };
	if (!newPassword || newPassword.length < 8) {
		return { ok: false, error: 'New password must be at least 8 characters long.' };
	}
	if (newPassword === account.password) {
		return { ok: false, error: 'New password must be different from your temporary OTP.' };
	}
	account.password = newPassword;
	account.otpCode = '';
	account.mustChangePassword = false;
	account.portalStatus = 'Active';
	account.failedAttempts = 0;
	account.lastLogin = getNowDateTime12();
	vendorState.activeVendorEmail = account.email;
	vendorState.isAuthenticated = true;
	persistState();
	pushPortalAccountsToBridge();
	return { ok: true, vendor: account };
}

export function changeVendorPassword(currentPass, newPass) {
	const v = getActiveVendor();
	if (!v) return { ok: false, error: 'Account not found.' };
	if (v.password !== currentPass) return { ok: false, error: 'Current password does not match.' };
	if (!newPass || newPass.length < 8) return { ok: false, error: 'New password must be at least 8 characters.' };
	v.password = newPass;
	v.mustChangePassword = false;
	persistState();
	pushPortalAccountsToBridge();
	return { ok: true };
}

export function resendVendorOtp(email) {
	const em = String(email || '').trim().toLowerCase();
	const account = vendorState.accounts.find((a) => a.email.toLowerCase() === em);
	if (!account) return null;
	const otp = generateOtpCode();
	account.otpCode = otp;
	account.password = otp;
	account.mustChangePassword = true;
	account.failedAttempts = 0;
	account.portalStatus = 'First Login Pending';
	persistState();
	pushPortalAccountsToBridge();
	return otp;
}

export function logoutVendor() {
	vendorState.isAuthenticated = false;
	persistState();
}

export function markNotificationRead(id) {
	const n = vendorState.notifications.find((x) => x.id === id);
	if (n) {
		n.unread = false;
		persistState();
	}
}

export function markAllNotificationsRead() {
	const em = String(vendorState.activeVendorEmail || '').toLowerCase();
	vendorState.notifications.forEach((n) => {
		if (!n.vendorEmail || n.vendorEmail.toLowerCase() === em) n.unread = false;
	});
	persistState();
	showToast('All notifications marked as read.', 'info');
}

export async function syncWithEprocurement(silent = false) {
	if (vendorState.syncing) return;
	vendorState.syncing = true;
	try {
		await pullPortalAccountsFromBridge();
		const res = await fetch('/api/eproc-sync', { cache: 'no-store' });
		if (res.ok) {
			const data = await res.json();
			if (data?.ok && Array.isArray(data.rfqs)) {
				vendorState.rawRfqs = data.rfqs;
				if (Array.isArray(data.awards)) vendorState.awards = data.awards;
				if (Array.isArray(data.orders)) vendorState.orders = data.orders;
				vendorState.lastSyncTime = getNow12Hour();
				vendorState.syncSource = 'E-Procurement Live Bridge';
				persistState();
				if (!silent) {
					showToast(`Synced with E-Procurement at ${vendorState.lastSyncTime} (${getInvitedRfqs().length} invited RFQs).`);
				}
				return;
			}
		}
		vendorState.lastSyncTime = getNow12Hour();
		persistState();
		if (!silent) showToast('Using latest E-Procurement RFQ snapshot.', 'info');
	} catch {
		if (!silent) showToast('Could not reach dev bridge; using cached RFQ data.', 'warn');
	} finally {
		vendorState.syncing = false;
	}
}

export function showToast(msg, type = 'success') {
	const id = Date.now() + Math.random();
	uiState.toasts.push({ id, msg: String(msg), type });
	setTimeout(() => {
		const idx = uiState.toasts.findIndex((t) => t.id === id);
		if (idx !== -1) uiState.toasts.splice(idx, 1);
	}, 3600);
}

export function openModal(config) {
	uiState.modal = config;
}

export function closeModal() {
	uiState.modal = null;
}
