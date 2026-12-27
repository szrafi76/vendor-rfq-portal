<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		getDraftForRfq,
		getOpenBiddingRanking,
		getRfqByCode,
		getSubmissionForRfq,
		openModal,
		saveDraftQuotation,
		showToast,
		submitQuotation
	} from '$lib/stores/vendor.svelte.js';
	import { getCountdownText, isClosingSoon, isDeadlinePassed } from '$lib/data/eprocRfqBridge.js';
	import {
		badgeClass,
		downloadTextFile,
		fmtInt,
		fmtMoney,
		formatFileSize,
		getNowDateTime12
	} from '$lib/utils/format.js';

	const code = $derived(page.params.code);
	const rfq = $derived(getRfqByCode(code));
	const submission = $derived(rfq ? getSubmissionForRfq(rfq.code) : null);
	const isLocked = $derived(!rfq || isDeadlinePassed(rfq));
	const isOpenBidding = $derived(rfq?.biddingType === 'open');
	const rankBoard = $derived(isOpenBidding ? getOpenBiddingRanking(rfq) : []);
	const l1Entry = $derived(rankBoard[0] || null);
	const myRankEntry = $derived(rankBoard.find((e) => e.isMe) || null);
	let quickBidTotal = $state('');

	$effect(() => {
		if (isOpenBidding && !quickBidTotal && l1Entry) {
			quickBidTotal = String(Math.max(1, Math.round(l1Entry.grandTotal - 25000)));
		}
	});

	function handleQuickOpenBid() {
		if (isLocked || !isOpenBidding) return;
		const bidAmt = Number(quickBidTotal);
		if (!Number.isFinite(bidAmt) || bidAmt <= 0) {
			showToast('Enter a valid bid amount.', 'warn');
			return;
		}
		const prevRank = myRankEntry?.rank || null;
		const baseItem = itemQuotes[0];
		if (baseItem && baseItem.qty > 0) {
			// Adjust Line 1 unit price proportionally to match desired bid total
			const taxFactor = (1 - (Number(baseItem.disc) || 0) / 100) * (1 + ((Number(baseItem.vat) || 0) + (Number(baseItem.ait) || 0)) / 100);
			const rawUnit = bidAmt / (baseItem.qty * (taxFactor || 1));
			baseItem.unitPrice = Number(rawUnit.toFixed(2));
		}
		const payload = {
			...buildPayload(),
			subtotal: bidAmt,
			totalDisc: 0,
			totalVat: 0,
			totalAit: 0,
			grandTotal: bidAmt,
			termsAccepted: true
		};
		termsAccepted = true;
		const rec = submitQuotation(rfq, payload);
		const newRank = getOpenBiddingRanking(rfq).find((e) => e.isMe)?.rank || null;
		if (newRank === 1 && prevRank !== 1) {
			showToast(`Bid placed (${totals.currency} ${fmtMoney(bidAmt, 0)}) — You are now Rank #1!`);
		} else {
			showToast(`Bid updated (${rec.id} · Rev ${rec.revision}) — Current Rank #${newRank || '—'}.`, 'info');
		}
	}

	let nowMs = $state(Date.now());
	onMount(() => {
		const timer = setInterval(() => (nowMs = Date.now()), 30000);
		return () => clearInterval(timer);
	});

	// Dynamic template tabs (Monthly Trend & Cost Sheet appear ONLY if enabled on RFQ!)
	const tabs = $derived.by(() => {
		if (!rfq) return [];
		const list = [
			{ id: 'tech', label: 'Technical Specs' },
			{ id: 'comm', label: 'Commercial Specs' }
		];
		if (rfq.enableMonthlyTrend) list.push({ id: 'trend', label: 'Monthly Trend' });
		if (rfq.enableCostSheet && rfq.costSheetHeads?.length) list.push({ id: 'cost', label: 'Cost Sheet' });
		list.push({ id: 'info', label: 'Additional Info' });
		list.push({ id: 'terms', label: 'T&C & Attachments' });
		return list;
	});

	let activeTab = $state('tech');
	let initializedKey = $state('');
	let dragOver = $state(false);
	let fileInputEl = $state(null);

	// Quotation form state (auto-loads last modified draft or latest submission for unlimited resubmission!)
	let techValues = $state({});
	let extraTechLines = $state([]); // max 10 (FRS §9.1)
	let itemQuotes = $state([]);
	let commercialValues = $state({});
	let extraCommLines = $state([]); // max 5 (FRS §9.1)
	let materialTrend = $state({ m1: '', m2: '', m3: '' });
	let ingredientTrends = $state([]); // max 3 ingredients
	let costSheetValues = $state({});
	let additionalInfo = $state({
		preferredLanguage: 'English',
		deliveryTerm: '',
		leadTime: '',
		transportOption: '',
		noOfConsignments: '',
		pointOfDelivery: ''
	});
	let uploadedFiles = $state([]);
	let termsAccepted = $state(false);
	let notes = $state('');

	function initForm(r, sub, draft) {
		const src = draft || sub || {};

		const tv = {};
		(r.techSpecs || []).forEach((s) => {
			tv[s.id] = src.techValues?.[s.id] ?? (s.inputType === 'yesno' ? 'Yes' : '');
		});
		techValues = tv;
		extraTechLines = (src.extraTechLines || []).map((x) => ({ ...x }));

		itemQuotes = (r.items || []).map((it) => {
			const match = src.items?.find((x) => x.id === it.id);
			return {
				id: it.id,
				code: it.code,
				name: it.name,
				qty: it.qty,
				unit: it.unit,
				unitPrice: match?.unitPrice ?? it.defaultUnitPrice ?? 0,
				disc: match?.disc ?? 0,
				vat: match?.vat ?? 0,
				ait: match?.ait ?? 3,
				currency: match?.currency || r.currencyDefault || 'BDT'
			};
		});

		const cv = {};
		(r.commercialHeads || []).forEach((h) => {
			cv[h.id] = src.commercialValues?.[h.id] ?? h.defaultVal ?? '';
		});
		commercialValues = cv;
		extraCommLines = (src.extraCommLines || []).map((x) => ({ ...x }));

		materialTrend = src.materialTrend ? { ...src.materialTrend } : { m1: '', m2: '', m3: '' };
		ingredientTrends = (src.ingredientTrends || []).map((x) => ({ ...x }));

		const csv = {};
		(r.costSheetHeads || []).forEach((h) => {
			csv[h.id] = src.costSheetValues?.[h.id] ?? h.defaultVal ?? 0;
		});
		costSheetValues = csv;

		additionalInfo = {
			...(r.additionalInfoDefaults || {}),
			...(src.additionalInfo || {})
		};
		uploadedFiles = (src.files || []).map((f) => ({ ...f }));
		termsAccepted = Boolean(src.termsAccepted);
		notes = src.notes || '';
	}

	$effect(() => {
		if (!rfq) return;
		const key = `${rfq.code}:${submission?.revision || 0}`;
		if (initializedKey !== key) {
			initForm(rfq, submission, getDraftForRfq(rfq.code));
			initializedKey = key;
		}
	});

	const totals = $derived.by(() => {
		let subtotal = 0,
			totalDisc = 0,
			totalVat = 0,
			totalAit = 0;
		itemQuotes.forEach((it) => {
			const base = (Number(it.unitPrice) || 0) * Number(it.qty || 0);
			const d = base * ((Number(it.disc) || 0) / 100);
			const net = Math.max(0, base - d);
			subtotal += base;
			totalDisc += d;
			totalVat += net * ((Number(it.vat) || 0) / 100);
			totalAit += net * ((Number(it.ait) || 0) / 100);
		});
		return {
			subtotal,
			totalDisc,
			totalVat,
			totalAit,
			grandTotal: Math.max(0, subtotal - totalDisc) + totalVat + totalAit,
			currency: itemQuotes[0]?.currency || 'BDT'
		};
	});

	const costSheetSum = $derived(
		(rfq?.costSheetHeads || []).reduce((s, h) => s + (Number(costSheetValues[h.id]) || 0), 0)
	);

	const activeTabIdx = $derived(Math.max(0, tabs.findIndex((t) => t.id === activeTab)));

	const techReady = $derived(
		(rfq?.techSpecs || []).every((s) => String(techValues[s.id] ?? '').trim() !== '')
	);
	const commReady = $derived(
		itemQuotes.length > 0 && itemQuotes.every((it) => Number(it.unitPrice) > 0)
	);
	const costReady = $derived(
		!rfq?.enableCostSheet || !rfq?.costSheetHeads?.length || costSheetSum > 0
	);
	const infoReady = $derived(
		Boolean(additionalInfo.preferredLanguage && additionalInfo.deliveryTerm && additionalInfo.leadTime && additionalInfo.pointOfDelivery)
	);

	function tabDone(id) {
		if (id === 'tech') return techReady;
		if (id === 'comm') return commReady;
		if (id === 'trend') return Boolean(materialTrend.m1 || materialTrend.m2 || materialTrend.m3);
		if (id === 'cost') return costReady;
		if (id === 'info') return infoReady;
		if (id === 'terms') return termsAccepted;
		return false;
	}

	function goStep(delta) {
		const nextIdx = activeTabIdx + delta;
		if (nextIdx >= 0 && nextIdx < tabs.length) {
			activeTab = tabs[nextIdx].id;
		}
	}

	function syncCostToFirstLine() {
		if (itemQuotes.length > 0 && costSheetSum > 0) {
			itemQuotes[0].unitPrice = Number(costSheetSum.toFixed(2));
			showToast(`Synced Cost Sheet total (${totals.currency} ${fmtMoney(costSheetSum)}) to Line 1 unit price.`, 'info');
		}
	}

	function addExtraTech() {
		if (extraTechLines.length >= 10) return showToast('Maximum 10 extra technical lines allowed.', 'warn');
		extraTechLines = [...extraTechLines, { id: `et-${Date.now()}`, name: '', value: '' }];
	}
	function removeExtraTech(id) {
		extraTechLines = extraTechLines.filter((x) => x.id !== id);
	}

	function addExtraComm() {
		if (extraCommLines.length >= 5) return showToast('Maximum 5 extra commercial lines allowed.', 'warn');
		extraCommLines = [...extraCommLines, { id: `ec-${Date.now()}`, name: '', value: '' }];
	}
	function removeExtraComm(id) {
		extraCommLines = extraCommLines.filter((x) => x.id !== id);
	}

	function addIngredient() {
		if (ingredientTrends.length >= 3) return showToast('Maximum 3 price-differentiating ingredients allowed.', 'warn');
		ingredientTrends = [...ingredientTrends, { id: `ing-${Date.now()}`, name: '', m1: '', m2: '', m3: '' }];
	}
	function removeIngredient(id) {
		ingredientTrends = ingredientTrends.filter((x) => x.id !== id);
	}

	function handleFilesPicked(files) {
		if (!files?.length) return;
		const added = Array.from(files).map((f) => ({
			id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			name: f.name,
			size: formatFileSize(f.size),
			type: (f.name.split('.').pop() || 'FILE').toUpperCase(),
			uploadedAt: getNowDateTime12()
		}));
		uploadedFiles = [...uploadedFiles, ...added];
		showToast(`${added.length} document(s) attached.`, 'info');
	}

	function downloadDoc(name) {
		downloadTextFile(
			name.replace(/\.(pdf|xlsx)$/i, '.txt'),
			`AKIJ VENTURE LTD — E-PROCUREMENT\nDocument: ${name}\nRFQ: ${rfq.code} — ${rfq.title}\nPlant: ${rfq.plant}\nDue: ${rfq.dueDisplay}`
		);
		showToast(`Downloaded ${name}`, 'info');
	}

	function downloadExcelTemplate() {
		downloadTextFile(
			rfq.excelTemplateName.replace(/\.xlsx$/i, '_Protected.csv'),
			`RFQ,${rfq.code}\nNOTE,Password-protected template (password sent to your Email + SMS)\nItem,Qty,Unit,Unit Price,VAT %,AIT %\n` +
				itemQuotes.map((i) => `"${i.name}",${i.qty},${i.unit},${i.unitPrice},${i.vat},${i.ait}`).join('\n')
		);
		showToast(`Excel template downloaded. Password sent to Email + SMS.`, 'info');
	}

	function buildPayload() {
		return {
			currency: totals.currency,
			subtotal: totals.subtotal,
			totalDisc: totals.totalDisc,
			totalVat: totals.totalVat,
			totalAit: totals.totalAit,
			grandTotal: totals.grandTotal,
			termsAccepted,
			notes,
			techValues: { ...techValues },
			extraTechLines: extraTechLines.map((x) => ({ ...x })),
			items: itemQuotes.map((x) => ({ ...x })),
			commercialValues: { ...commercialValues },
			extraCommLines: extraCommLines.map((x) => ({ ...x })),
			materialTrend: { ...materialTrend },
			ingredientTrends: ingredientTrends.map((x) => ({ ...x })),
			costSheetValues: { ...costSheetValues },
			additionalInfo: { ...additionalInfo },
			files: uploadedFiles.map((f) => ({ ...f }))
		};
	}

	function handleSaveDraft() {
		if (isLocked) return;
		saveDraftQuotation(rfq.code, buildPayload());
	}

	function handleSubmit() {
		if (isLocked) {
			showToast('Submission deadline has passed. Editing is locked.', 'warn');
			return;
		}
		if (!termsAccepted) {
			activeTab = 'terms';
			showToast('Please acknowledge the System & Buyer Terms & Conditions first.', 'warn');
			return;
		}
		const payload = buildPayload();
		openModal({
			title: submission ? `Resubmit Quotation (Rev ${submission.revision + 1}) — ${rfq.code}` : `Submit Quotation — ${rfq.code}`,
			subtitle: `Grand Total: ${totals.currency} ${fmtMoney(totals.grandTotal)}`,
			bodyHtml: `<div class="info-banner blue" style="margin-bottom:12px"><span>Your latest submission permanently supersedes any prior revision and remains sealed until bid opening.</span></div>
				<div class="kv-row"><span class="kv-key">Extra Tech Lines</span><span class="kv-val">${extraTechLines.length} / 10</span></div>
				<div class="kv-row"><span class="kv-key">Extra Comm Lines</span><span class="kv-val">${extraCommLines.length} / 5</span></div>
				<div class="kv-row"><span class="kv-key">Attached Docs</span><span class="kv-val">${uploadedFiles.length} file(s)</span></div>
				<div class="kv-row" style="border-bottom:none"><span class="kv-key"><strong>Grand Total</strong></span><span class="kv-val"><strong>${totals.currency} ${fmtMoney(totals.grandTotal)}</strong></span></div>`,
			secondaryLabel: 'Cancel',
			primaryLabel: submission ? 'Confirm Resubmission' : 'Seal & Submit Quote',
			onPrimary: () => {
				const rec = submitQuotation(rfq, payload);
				showToast(`${rec.id} (Rev ${rec.revision}) submitted & sealed for ${rfq.code}!`);
			}
		});
	}
</script>

{#if !rfq}
	<div class="card empty-state">
		<div class="empty-state-title">RFQ not accessible</div>
		<p class="empty-state-sub">This RFQ is not available for your account.</p>
		<button type="button" class="btn btn-primary btn-sm" onclick={() => goto('/vendor/rfqs')}>
			Back to Open / Invited RFQs
		</button>
	</div>
{:else}
	<button type="button" class="detail-back no-print" onclick={() => goto(isOpenBidding ? '/vendor/open-bidding' : '/vendor/close-bidding')}>
		← Back to {isOpenBidding ? 'Open Bidding' : 'Close Bidding'}
	</button>

	<section class="rfq-hero-card">
		<div class="rfq-hero-top">
			<div style="min-width:0">
				<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
					<span class="cell-code" style="font-size:13px">{rfq.code}</span>
					<span class={['status-badge', isLocked ? 'status-red' : submission ? 'status-green' : 'status-blue']}>
						<span class="status-dot"></span>{isLocked ? 'Closed (Locked)' : submission ? `Submitted · Rev ${submission.revision}` : 'Invited'}
					</span>
					<span class={['status-badge', isOpenBidding ? 'status-green' : 'status-blue']}>
						{isOpenBidding ? 'Open Bidding' : 'Close Bidding · Sealed'}
					</span>
					<span class={['countdown-pill', isLocked ? 'closed' : isClosingSoon(rfq) && 'soon']}>
						{getCountdownText(rfq, nowMs)}
					</span>
				</div>
				<h1 class="rfq-hero-title">{rfq.title}</h1>
				<p class="page-subtitle" style="margin:0">{rfq.method} • {rfq.plant} • {rfq.category}</p>
			</div>

			<div class="header-actions no-print">
				{#if !isLocked}
					<button type="button" class="btn btn-outline btn-sm" onclick={handleSaveDraft}>Save Draft</button>
					<button type="button" class="btn btn-primary btn-sm" onclick={handleSubmit}>
						{submission ? `Resubmit (Rev ${submission.revision + 1})` : 'Submit Quotation'}
					</button>
				{:else}
					<button type="button" class="btn btn-outline btn-sm" onclick={() => window.print()}>Print / PDF</button>
				{/if}
			</div>
		</div>

		<div class="rfq-meta-grid">
			<div class="rfq-meta-box"><div class="rfq-meta-label">Floated Date</div><div class="rfq-meta-val tabular">{rfq.floatedDate}</div></div>
			<div class="rfq-meta-box"><div class="rfq-meta-label">Due Date &amp; Time</div><div class="rfq-meta-val tabular">{rfq.dueDisplay}</div></div>
			<div class="rfq-meta-box"><div class="rfq-meta-label">Revision Count</div><div class="rfq-meta-val">{submission ? `Rev ${submission.revision} (Unlimited)` : '0 (Not Submitted)'}</div></div>
			<div class="rfq-meta-box"><div class="rfq-meta-label">Buyer Contact</div><div class="rfq-meta-val">{rfq.buyer.name}</div></div>
		</div>
	</section>

	{#if isOpenBidding}
		<section class="rank-board-card">
			<div class="rank-board-head">
				<div>
					<h2 class="card-title">Live Open Bidding Ranking</h2>
				</div>
				<span class="status-badge status-green">Lowest bid = Rank #1</span>
			</div>

			<div class="rank-stats-strip">
				<div class="rank-stat-box l1">
					<div class="rank-stat-label">Rank #1 (Lowest Bid)</div>
					<div class="rank-stat-val">
						{l1Entry ? `${totals.currency} ${fmtMoney(l1Entry.grandTotal, 0)}` : 'No bids yet'}
					</div>
				</div>
				<div class="rank-stat-box">
					<div class="rank-stat-label">Your Current Rank</div>
					<div class="rank-stat-val">
						{myRankEntry ? `#${myRankEntry.rank} of ${rankBoard.length}` : 'Not ranked yet'}
					</div>
				</div>
				<div class="rank-stat-box">
					<div class="rank-stat-label">Gap to Rank #1</div>
					<div class="rank-stat-val" style="color:{myRankEntry?.rank === 1 ? 'var(--green-text)' : 'var(--amber-text)'}">
						{myRankEntry
							? myRankEntry.rank === 1
								? 'Leading (#1)'
								: `+${totals.currency} ${fmtMoney(myRankEntry.diffFromL1, 0)}`
							: '—'}
					</div>
				</div>
			</div>

			<div class="table-scroll">
				<table class="rank-table">
					<thead>
						<tr>
							<th style="width:82px">Rank</th>
							<th>Bidder</th>
							<th>Bid Amount ({totals.currency})</th>
							<th>vs Rank #1</th>
							<th>Updated</th>
						</tr>
					</thead>
					<tbody>
						{#each rankBoard as row (row.id)}
							<tr class={[row.isMe && 'me-row']}>
								<td>
									<span class={['rank-pill', row.rank === 1 ? 'r1' : row.rank === 2 && 'r2']}>#{row.rank}</span>
								</td>
								<td style="font-weight:{row.isMe ? '700' : '500'}">
									{row.label}
									{#if row.isMe && row.revision}
										<span class="cell-sub" style="display:inline;margin-left:6px">Rev {row.revision}</span>
									{/if}
								</td>
								<td class="tabular" style="font-weight:700;color:{row.rank === 1 ? 'var(--green-text)' : 'var(--text-primary)'}">
									{totals.currency} {fmtMoney(row.grandTotal, 0)}
								</td>
								<td class="tabular" style="font-size:12px;color:{row.diffFromL1 === 0 ? 'var(--green-text)' : 'var(--text-secondary)'}">
									{row.diffFromL1 === 0 ? 'Lowest (L1)' : `+${fmtMoney(row.diffFromL1, 0)}`}
								</td>
								<td class="tabular" style="font-size:11.5px;color:var(--text-muted)">{row.updatedAt}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			{#if !isLocked}
				<div class="quick-bid-bar no-print">
					<label for="qbAmt" style="font-size:12.5px;font-weight:600;color:var(--text-strong)">
						Adjust Your Total Bid ({totals.currency}):
					</label>
					<input id="qbAmt" type="number" min="1" step="1000" class="quick-bid-input" bind:value={quickBidTotal} />
					<button type="button" class="btn btn-primary btn-sm" onclick={handleQuickOpenBid}>
						{myRankEntry ? 'Update Bid & Re-rank' : 'Place Bid'}
					</button>
					{#if l1Entry && myRankEntry?.rank !== 1}
						<button
							type="button"
							class="btn btn-soft-blue btn-xs"
							onclick={() => {
								quickBidTotal = String(Math.max(1, Math.round(l1Entry.grandTotal - 10000)));
								handleQuickOpenBid();
							}}
						>
							Beat #1 (−10,000)
						</button>
					{/if}
				</div>
			{/if}
		</section>
	{:else}
		<div class="info-banner blue" style="margin-bottom:12px">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="11" width="16" height="9" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>
			<span><strong>Close Bidding (Sealed):</strong> Other bidders' amounts and rankings are hidden. Only your own quotation is visible.</span>
		</div>
	{/if}

	{#if isLocked}
		<div class="info-banner red">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="9" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>
			<span><strong>Deadline Lock Active:</strong> The submission deadline has passed or this RFQ is closed. This page is in read-only mode.</span>
		</div>
	{:else if submission}
		<div class="info-banner green">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
			<span><strong>Auto-loaded Latest Revision (Rev {submission.revision})</strong> — Last updated {submission.updatedAt}. You may edit and resubmit unlimited times before {rfq.dueDisplay}.</span>
		</div>
	{/if}

	<nav class="stepper-tabs no-print" role="tablist" aria-label="Quotation sections">
		{#each tabs as t, i (t.id)}
			{@const done = tabDone(t.id)}
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === t.id}
				class={['stepper-tab', activeTab === t.id && 'active', done && 'done']}
				onclick={() => (activeTab = t.id)}
			>
				<span class="step-num" aria-hidden="true">{done && activeTab !== t.id ? '✓' : i + 1}</span>
				<span>{t.label}</span>
			</button>
		{/each}
	</nav>

	<div class="q-layout">
		<div>
			{#if activeTab === 'tech'}
				<section class="card">
					<div class="card-header">
						<div>
							<h2 class="card-title">Technical Specifications</h2>
							<p class="card-subtitle">Weightage &amp; Expected Value appear only when SCM enables Visible to Vendor = Yes</p>
						</div>
					</div>

					<div class="table-scroll" style="margin:0 -18px">
						<table class="data-table" style="min-width:620px">
							<thead>
								<tr>
									<th>Parameter</th>
									<th>Expected Value</th>
									<th>Weightage</th>
									<th>Your Response</th>
								</tr>
							</thead>
							<tbody>
								{#each rfq.techSpecs as sp (sp.id)}
									<tr>
										<td>
											<div class="cell-primary">{sp.name}</div>
											<div class="cell-sub">{sp.unit} · {sp.inputType.toUpperCase()}</div>
										</td>
										<td>
											{#if sp.visibleToVendor}
												<strong>{sp.expectedValue}</strong>
											{:else}
												<span class="hidden-meta-pill">Hidden by SCM</span>
											{/if}
										</td>
										<td class="tabular">
											{#if sp.visibleToVendor}
												<strong>{sp.weightage}%</strong>
											{:else}
												<span class="hidden-meta-pill">Hidden</span>
											{/if}
										</td>
										<td style="min-width:200px">
											{#if sp.inputType === 'yesno'}
												<select class="form-select" style="height:36px" bind:value={techValues[sp.id]} disabled={isLocked}>
													<option value="Yes">Yes</option>
													<option value="No">No</option>
												</select>
											{:else if sp.inputType === 'number' || sp.inputType === 'percent'}
												<input type="number" step="0.01" class="form-input tabular" style="height:36px" placeholder={sp.inputType === 'percent' ? 'e.g., 0.08%' : 'Enter value'} bind:value={techValues[sp.id]} readonly={isLocked} />
											{:else}
												<input type="text" class="form-input" style="height:36px" placeholder="Enter technical detail" bind:value={techValues[sp.id]} readonly={isLocked} />
											{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					<div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border-light)">
						<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
							<div>
								<strong style="font-size:13px">Extra Technical Lines</strong>
								<span class="step-counter">{extraTechLines.length} / 10</span>
							</div>
							{#if !isLocked}
								<button type="button" class="btn btn-soft-blue btn-xs" disabled={extraTechLines.length >= 10} onclick={addExtraTech}>
									+ Add Extra Tech Line
								</button>
							{/if}
						</div>

						{#each extraTechLines as row, idx (row.id)}
							<div class="extra-line-card">
								<div class="form-group">
									<label class="form-label" for="et-name-{row.id}"><span class="extra-line-idx">#{idx + 1}</span> Specification Name</label>
									<input id="et-name-{row.id}" class="form-input" style="height:36px" placeholder="e.g., Additional COA parameter" bind:value={row.name} readonly={isLocked} />
								</div>
								<div class="form-group">
									<label class="form-label" for="et-val-{row.id}">Value / Remark</label>
									<input id="et-val-{row.id}" class="form-input" style="height:36px" placeholder="Enter value" bind:value={row.value} readonly={isLocked} />
								</div>
								{#if !isLocked}
									<button type="button" class="btn btn-danger-soft btn-xs" onclick={() => removeExtraTech(row.id)}>Remove</button>
								{/if}
							</div>
						{/each}
					</div>
				</section>
			{:else if activeTab === 'comm'}
				<section class="card">
					<h2 class="card-title" style="margin-bottom:4px">Commercial Specifications &amp; Pricing</h2>
					<p class="card-subtitle" style="margin-bottom:14px">Unit price, discount, VAT/AIT, and currency per requested line item</p>

					{#each itemQuotes as it (it.id)}
						<div class="q-item-card" style="padding:14px 16px">
							<div class="q-item-head" style="margin-bottom:10px">
								<div>
									<div class="cell-primary">{it.id}. {it.name}</div>
									<div class="cell-sub">Qty: <strong>{fmtInt(it.qty)} {it.unit}</strong> • Code {it.code}</div>
								</div>
								<div class="cell-primary tabular" style="color:var(--primary)">
									{it.currency} {fmtMoney((Number(it.unitPrice) || 0) * it.qty)}
								</div>
							</div>
							<div class="q-inputs-grid">
								<div class="form-group">
									<label class="form-label">Unit Price</label>
									<input type="number" step="0.01" class="form-input tabular" style="height:36px" bind:value={it.unitPrice} readonly={isLocked} />
								</div>
								<div class="form-group">
									<label class="form-label">Currency</label>
									<select class="form-select" style="height:36px" bind:value={it.currency} disabled={isLocked}>
										<option value="BDT">BDT</option>
										<option value="USD">USD</option>
										<option value="EUR">EUR</option>
									</select>
								</div>
								<div class="form-group">
									<label class="form-label">Discount (%)</label>
									<input type="number" step="0.1" class="form-input tabular" style="height:36px" bind:value={it.disc} readonly={isLocked} />
								</div>
								<div class="form-group">
									<label class="form-label">VAT (%)</label>
									<input type="number" step="0.5" class="form-input tabular" style="height:36px" bind:value={it.vat} readonly={isLocked} />
								</div>
								<div class="form-group">
									<label class="form-label">AIT (%)</label>
									<input type="number" step="0.5" class="form-input tabular" style="height:36px" bind:value={it.ait} readonly={isLocked} />
								</div>
							</div>
						</div>
					{/each}

					{#if rfq.commercialHeads?.length}
						<h3 class="card-title" style="font-size:14px;margin:18px 0 10px">Commercial Heads</h3>
						<div class="form-grid">
							{#each rfq.commercialHeads as h (h.id)}
								<div class="form-group">
									<label class="form-label">{h.name}</label>
									<input type={h.type === 'number' ? 'number' : 'text'} class="form-input" style="height:36px" bind:value={commercialValues[h.id]} readonly={isLocked} />
									{#if h.note}<span class="form-hint">{h.note}</span>{/if}
								</div>
							{/each}
						</div>
					{/if}

					<div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border-light)">
						<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
							<div>
								<strong style="font-size:13px">Extra Commercial Lines</strong>
								<span class="step-counter">{extraCommLines.length} / 5</span>
							</div>
							{#if !isLocked}
								<button type="button" class="btn btn-soft-blue btn-xs" disabled={extraCommLines.length >= 5} onclick={addExtraComm}>
									+ Add Extra Comm Line
								</button>
							{/if}
						</div>

						{#each extraCommLines as row, idx (row.id)}
							<div class="extra-line-card">
								<div class="form-group">
									<label class="form-label" for="ec-name-{row.id}"><span class="extra-line-idx">#{idx + 1}</span> Commercial Charge / Term</label>
									<input id="ec-name-{row.id}" class="form-input" style="height:36px" placeholder="e.g., Special pallet charge" bind:value={row.name} readonly={isLocked} />
								</div>
								<div class="form-group">
									<label class="form-label" for="ec-val-{row.id}">Amount / Value</label>
									<input id="ec-val-{row.id}" class="form-input" style="height:36px" placeholder="Enter value" bind:value={row.value} readonly={isLocked} />
								</div>
								{#if !isLocked}
									<button type="button" class="btn btn-danger-soft btn-xs" onclick={() => removeExtraComm(row.id)}>Remove</button>
								{/if}
							</div>
						{/each}
					</div>
				</section>
			{:else if activeTab === 'trend' && rfq.enableMonthlyTrend}
				<section class="card">
					<h2 class="card-title" style="margin-bottom:4px">Monthly Trend Value</h2>
					<p class="card-subtitle" style="margin-bottom:16px">
						Provide 3-month market trend for the primary material plus up to 3 price-differentiating ingredients.
					</p>

					<div class="trend-card-box">
						<div class="cell-primary">Primary Material: {rfq.materialTrendName || rfq.title}</div>
						<div class="trend-months-grid">
							<div class="form-group">
								<label class="form-label">Month 1 (Oct 2026)</label>
								<input type="number" step="0.01" class="form-input tabular" style="height:36px" bind:value={materialTrend.m1} readonly={isLocked} />
							</div>
							<div class="form-group">
								<label class="form-label">Month 2 (Nov 2026)</label>
								<input type="number" step="0.01" class="form-input tabular" style="height:36px" bind:value={materialTrend.m2} readonly={isLocked} />
							</div>
							<div class="form-group">
								<label class="form-label">Month 3 (Dec 2026)</label>
								<input type="number" step="0.01" class="form-input tabular" style="height:36px" bind:value={materialTrend.m3} readonly={isLocked} />
							</div>
						</div>
					</div>

					<div style="display:flex;justify-content:space-between;align-items:center;margin:16px 0 10px">
						<div>
							<strong style="font-size:13px">Price-Differentiating Ingredients</strong>
							<span class="step-counter">{ingredientTrends.length} / 3</span>
						</div>
						{#if !isLocked}
							<button type="button" class="btn btn-soft-blue btn-xs" disabled={ingredientTrends.length >= 3} onclick={addIngredient}>
								+ Add Ingredient
							</button>
						{/if}
					</div>

					{#each ingredientTrends as ing (ing.id)}
						<div class="trend-card-box">
							<div style="display:flex;gap:10px;align-items:center;justify-content:space-between">
								<input class="form-input" style="height:36px;max-width:340px" placeholder="Ingredient name (e.g., Crude Palm Oil)" bind:value={ing.name} readonly={isLocked} />
								{#if !isLocked}
									<button type="button" class="btn btn-danger-soft btn-xs" onclick={() => removeIngredient(ing.id)}>Remove</button>
								{/if}
							</div>
							<div class="trend-months-grid">
								<input type="number" step="0.01" class="form-input tabular" style="height:36px" placeholder="Oct 2026" bind:value={ing.m1} readonly={isLocked} />
								<input type="number" step="0.01" class="form-input tabular" style="height:36px" placeholder="Nov 2026" bind:value={ing.m2} readonly={isLocked} />
								<input type="number" step="0.01" class="form-input tabular" style="height:36px" placeholder="Dec 2026" bind:value={ing.m3} readonly={isLocked} />
							</div>
						</div>
					{/each}
				</section>
			{:else if activeTab === 'cost' && rfq.enableCostSheet}
				<section class="card">
					<div class="card-header">
						<div>
							<h2 class="card-title">Cost Sheet / Breakdown</h2>
							<p class="card-subtitle">Numeric or % head breakdown. Expected value displays only when marked Visible by SCM.</p>
						</div>
						<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
							<span class="status-badge status-blue tabular">Sum: {totals.currency} {fmtMoney(costSheetSum)}</span>
							{#if !isLocked && itemQuotes.length > 0 && Math.abs(costSheetSum - (Number(itemQuotes[0].unitPrice) || 0)) > 0.05}
								<button type="button" class="btn btn-soft-blue btn-xs" onclick={syncCostToFirstLine}>
									Sync to Line 1
								</button>
							{/if}
						</div>
					</div>

					<div class="table-scroll" style="margin:0 -18px">
						<table class="data-table" style="min-width:560px">
							<thead>
								<tr>
									<th>Cost Head</th>
									<th>Type</th>
									<th>Expected Value</th>
									<th>Your Breakdown</th>
								</tr>
							</thead>
							<tbody>
								{#each rfq.costSheetHeads as h (h.id)}
									<tr>
										<td class="cell-primary">{h.label}</td>
										<td><span class="status-badge status-slate">{h.mode === 'percent' ? '%' : 'Numeric'}</span></td>
										<td>
											{#if h.expectedVisibleToVendor}
												<strong>{h.expectedValue}</strong>
											{:else}
												<span class="hidden-meta-pill">Hidden by SCM</span>
											{/if}
										</td>
										<td style="width:180px">
											<input type="number" step="0.01" class="form-input tabular" style="height:36px" bind:value={costSheetValues[h.id]} readonly={isLocked} />
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</section>
			{:else if activeTab === 'info'}
				<section class="card">
					<h2 class="card-title" style="margin-bottom:4px">Additional Information</h2>
					<p class="card-subtitle" style="margin-bottom:16px">Fixed 6 logistics &amp; communication heads required for evaluation.</p>

					<div class="form-grid">
						<div class="form-group">
							<label class="form-label">1. Preferred Language</label>
							<select class="form-select" bind:value={additionalInfo.preferredLanguage} disabled={isLocked}>
								<option value="English">English</option>
								<option value="Bangla">Bangla</option>
								<option value="Both">English &amp; Bangla</option>
							</select>
						</div>
						<div class="form-group">
							<label class="form-label">2. Delivery Term</label>
							<input class="form-input" bind:value={additionalInfo.deliveryTerm} readonly={isLocked} placeholder="e.g., DDP Plant" />
						</div>
						<div class="form-group">
							<label class="form-label">3. Lead Time</label>
							<input class="form-input" bind:value={additionalInfo.leadTime} readonly={isLocked} placeholder="e.g., 7 Days" />
						</div>
						<div class="form-group">
							<label class="form-label">4. Transport Option</label>
							<input class="form-input" bind:value={additionalInfo.transportOption} readonly={isLocked} placeholder="e.g., Supplier Covered Van" />
						</div>
						<div class="form-group">
							<label class="form-label">5. No. of Consignments</label>
							<input type="number" min="1" class="form-input tabular" bind:value={additionalInfo.noOfConsignments} readonly={isLocked} />
						</div>
						<div class="form-group">
							<label class="form-label">6. Point of Delivery</label>
							<input class="form-input" bind:value={additionalInfo.pointOfDelivery} readonly={isLocked} />
						</div>
					</div>
				</section>
			{:else if activeTab === 'terms'}
				<section class="card">
					{#if rfq.excelTemplateEnabled}
						<div class="excel-box">
							<div>
								<div class="cell-primary" style="color:var(--green-text)">Password-Protected Excel Bid Template</div>
								<div class="cell-sub">{rfq.excelTemplateName} • Password sent to your Email + SMS</div>
							</div>
							<div style="display:flex;gap:8px;flex-wrap:wrap">
								<button type="button" class="btn btn-outline-green btn-xs" onclick={() => showToast(`Template password resent via Email + SMS (${rfq.excelTemplatePassword}).`, 'info')}>
									Resend Password
								</button>
								<button type="button" class="btn btn-primary btn-xs" onclick={downloadExcelTemplate}>
									Download Excel Template
								</button>
							</div>
						</div>
					{/if}

					<h2 class="card-title" style="margin-bottom:8px">Buyer Drawings &amp; Templates</h2>
					{#each rfq.documents as d (d.id)}
						<div class="doc-row">
							<div class="doc-left">
								<span class="doc-icon">{d.type}</span>
								<div><div class="doc-name">{d.name}</div><div class="doc-meta">{d.type} • {d.size}</div></div>
							</div>
							<button type="button" class="btn btn-outline btn-xs" onclick={() => downloadDoc(d.name)}>Download</button>
						</div>
					{/each}

					<h3 class="card-title" style="font-size:14px;margin:20px 0 8px">Upload PDF / COA / Halal Documents</h3>
					{#if !isLocked}
						<div
							class={['upload-zone', dragOver && 'drag']}
							role="button"
							tabindex="0"
							onclick={() => fileInputEl?.click()}
							onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputEl?.click(); }}
							ondragover={(e) => { e.preventDefault(); dragOver = true; }}
							ondragleave={() => (dragOver = false)}
							ondrop={(e) => { e.preventDefault(); dragOver = false; handleFilesPicked(e.dataTransfer?.files); }}
						>
							<strong style="color:var(--primary)">Click or drag &amp; drop files</strong>
							<div class="cell-sub">PDF, COA, Halal Certificate, XLSX (max 10 MB)</div>
							<input type="file" multiple class="hidden" bind:this={fileInputEl} onchange={(e) => { handleFilesPicked(e.target.files); e.target.value = ''; }} />
						</div>
					{/if}
					{#each uploadedFiles as f (f.id)}
						<div class="doc-row" style="margin-top:8px">
							<div class="doc-left">
								<span class="doc-icon green">{f.type}</span>
								<div><div class="doc-name">{f.name}</div><div class="doc-meta">{f.size} • {f.uploadedAt}</div></div>
							</div>
							{#if !isLocked}
								<button type="button" class="btn btn-danger-soft btn-xs" onclick={() => (uploadedFiles = uploadedFiles.filter((x) => x.id !== f.id))}>Remove</button>
							{/if}
						</div>
					{/each}

					<h3 class="card-title" style="font-size:14px;margin:20px 0 8px">System &amp; Buyer Terms &amp; Conditions (Read-Only)</h3>
					<div class="terms-readonly-box">
						<div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:6px">System Terms</div>
						<ul class="bullet-list" style="font-size:12px;margin-bottom:12px">
							{#each rfq.systemTerms as st}<li>{st}</li>{/each}
						</ul>
						<div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:6px">Buyer Terms</div>
						<ul class="bullet-list" style="font-size:12px">
							{#each rfq.buyerTerms as bt}<li>{bt}</li>{/each}
						</ul>
					</div>

					<label style="display:flex;align-items:flex-start;gap:9px;font-size:12.5px;font-weight:600;cursor:pointer;margin-bottom:12px">
						<input type="checkbox" bind:checked={termsAccepted} disabled={isLocked} style="accent-color:var(--primary);margin-top:3px" />
						<span>I have read and acknowledge all System &amp; Buyer Terms &amp; Conditions above.</span>
					</label>

					<div class="form-group">
						<label class="form-label">Overall Remarks (Optional)</label>
						<textarea class="form-textarea" bind:value={notes} readonly={isLocked} placeholder="Any clarification or note for the buyer evaluation committee..."></textarea>
					</div>
				</section>
			{/if}

			<div class="step-nav-footer no-print">
				<button type="button" class="btn btn-outline btn-sm" disabled={activeTabIdx <= 0} onclick={() => goStep(-1)}>
					← Previous Step
				</button>
				<span style="font-size:12px;color:var(--text-muted);font-weight:600">
					Step {activeTabIdx + 1} of {tabs.length}
				</span>
				{#if activeTabIdx < tabs.length - 1}
					<button type="button" class="btn btn-primary btn-sm" onclick={() => goStep(1)}>
						Next Step: {tabs[activeTabIdx + 1]?.label} →
					</button>
				{:else if !isLocked}
					<button type="button" class="btn btn-primary btn-sm" onclick={handleSubmit}>
						{submission ? `Resubmit (Rev ${submission.revision + 1})` : 'Seal & Submit'}
					</button>
				{:else}
					<button type="button" class="btn btn-outline btn-sm" onclick={() => window.print()}>
						Print / PDF
					</button>
				{/if}
			</div>
		</div>

		<aside class="card summary-sticky">
			<h2 class="card-title">Quotation Summary</h2>
			<p class="card-subtitle" style="margin-bottom:10px">
				{rfq.code} • {submission ? `Rev ${submission.revision}` : 'New Quote'}
			</p>

			<div class="readiness-list" aria-label="Submission readiness checklist">
				<button type="button" class={['readiness-item', techReady && 'ok']} onclick={() => (activeTab = 'tech')}>
					<span class="readiness-dot" aria-hidden="true">✓</span>
					<span>Technical Specs {techReady ? 'complete' : 'incomplete'}</span>
				</button>
				<button type="button" class={['readiness-item', commReady && 'ok']} onclick={() => (activeTab = 'comm')}>
					<span class="readiness-dot" aria-hidden="true">✓</span>
					<span>Commercial Pricing {commReady ? 'entered' : 'missing'}</span>
				</button>
				{#if rfq.enableCostSheet && rfq.costSheetHeads?.length}
					<button type="button" class={['readiness-item', costReady && 'ok']} onclick={() => (activeTab = 'cost')}>
						<span class="readiness-dot" aria-hidden="true">✓</span>
						<span>Cost Sheet {costReady ? 'entered' : 'incomplete'}</span>
					</button>
				{/if}
				<button type="button" class={['readiness-item', infoReady && 'ok']} onclick={() => (activeTab = 'info')}>
					<span class="readiness-dot" aria-hidden="true">✓</span>
					<span>Additional Info (6 heads)</span>
				</button>
				<button type="button" class={['readiness-item', termsAccepted && 'ok']} onclick={() => (activeTab = 'terms')}>
					<span class="readiness-dot" aria-hidden="true">✓</span>
					<span>T&amp;C {termsAccepted ? 'acknowledged' : 'pending check'}</span>
				</button>
			</div>

			<div class="kv-row"><span class="kv-key">Subtotal</span><span class="kv-val tabular">{totals.currency} {fmtMoney(totals.subtotal)}</span></div>
			<div class="kv-row"><span class="kv-key">Discount</span><span class="kv-val tabular">− {fmtMoney(totals.totalDisc)}</span></div>
			<div class="kv-row"><span class="kv-key">VAT + AIT</span><span class="kv-val tabular">{fmtMoney(totals.totalVat + totals.totalAit)}</span></div>
			<div class="kv-row"><span class="kv-key">Extra Tech / Comm</span><span class="kv-val tabular">{extraTechLines.length}/10 · {extraCommLines.length}/5</span></div>
			<div class="kv-row"><span class="kv-key">Attachments</span><span class="kv-val tabular">{uploadedFiles.length} file(s)</span></div>

			<div class="summary-total-box">
				<span class="summary-total-label">Grand Total</span>
				<span class="summary-total-val">{totals.currency} {fmtMoney(totals.grandTotal, 0)}</span>
			</div>

			{#if !isLocked}
				<div style="display:flex;flex-direction:column;gap:8px">
					<button type="button" class="btn btn-primary btn-block" onclick={handleSubmit}>
						{submission ? `Resubmit (Rev ${submission.revision + 1})` : 'Seal & Submit Quotation'}
					</button>
					<button type="button" class="btn btn-outline btn-block" onclick={handleSaveDraft}>Save Draft</button>
				</div>
			{:else}
				<button type="button" class="btn btn-outline btn-block no-print" onclick={() => window.print()}>
					Print / Save PDF
				</button>
			{/if}

			{#if submission?.revisionHistory?.length}
				<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border-light)">
					<div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:8px">Revision History</div>
					{#each submission.revisionHistory.slice().reverse() as rh (rh.rev)}
						<div style="font-size:11.5px;padding:6px 0;border-bottom:1px solid var(--border-light)">
							<strong>Rev {rh.rev}</strong> · {totals.currency} {fmtMoney(rh.grandTotal, 0)}
							<div style="color:var(--text-muted);font-size:10.5px">{rh.at}</div>
						</div>
					{/each}
				</div>
			{/if}
		</aside>
	</div>
{/if}
