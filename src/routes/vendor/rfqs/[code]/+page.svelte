<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		computeLineTotals,
		getDraftForRfq,
		getMyOpenBiddingLineRank,
		getOpenBiddingLeadingSummary,
		getOpenBiddingLineRanking,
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
	const isMulti = $derived((rfq?.items?.length || 0) > 1);
	const isLargeMulti = $derived((rfq?.items?.length || 0) >= 4);
	const rankBoard = $derived(isOpenBidding ? getOpenBiddingRanking(rfq) : []);
	const l1Entry = $derived(rankBoard[0] || null);
	const myRankEntry = $derived(rankBoard.find((e) => e.isMe) || null);
	const leadSummary = $derived(isOpenBidding ? getOpenBiddingLeadingSummary(rfq) : null);

	let selectedItemId = $state(1);
	let selectedRankView = $state(1); // number (itemId) | 'package'
	let quickBidUnit = $state('');

	function openRevisionHistoryModal() {
		const list = (submission?.revisionHistory || []).slice().reverse();
		if (!list.length) return;
		const rowsHtml = list
			.map(
				(rh, i) => `<tr>
					<td style="padding:8px 10px;border-bottom:1px solid #EEF2F6;white-space:nowrap">
						<span class="status-badge ${i === 0 ? 'status-green' : 'status-slate'}">Rev ${rh.rev}${i === 0 ? ' · Latest' : ''}</span>
					</td>
					<td class="tabular" style="padding:8px 10px;border-bottom:1px solid #EEF2F6;font-weight:700;text-align:right;white-space:nowrap">${totals.currency} ${fmtMoney(rh.grandTotal, 0)}</td>
					<td style="padding:8px 10px;border-bottom:1px solid #EEF2F6;font-size:12px;color:#475569">${rh.note || '—'}</td>
					<td class="tabular" style="padding:8px 10px;border-bottom:1px solid #EEF2F6;font-size:11.5px;color:#64748B;text-align:right;white-space:nowrap">${rh.at}</td>
				</tr>`
			)
			.join('');
		openModal({
			title: `Revision History — ${rfq.code}`,
			subtitle: `${list.length} revision(s) recorded · Latest: Rev ${submission.revision} (${totals.currency} ${fmtMoney(submission.grandTotal, 0)})`,
			bodyHtml: `<div style="max-height:360px;overflow-y:auto;border:1px solid #E2E8F0;border-radius:10px">
				<table style="width:100%;border-collapse:collapse;font-size:12.5px">
					<thead style="position:sticky;top:0;background:#F8FAFC">
						<tr>
							<th style="padding:8px 10px;text-align:left;font-size:10.5px;text-transform:uppercase;color:#64748B;border-bottom:1px solid #E2E8F0">Revision</th>
							<th style="padding:8px 10px;text-align:right;font-size:10.5px;text-transform:uppercase;color:#64748B;border-bottom:1px solid #E2E8F0">Grand Total</th>
							<th style="padding:8px 10px;text-align:left;font-size:10.5px;text-transform:uppercase;color:#64748B;border-bottom:1px solid #E2E8F0">Note</th>
							<th style="padding:8px 10px;text-align:right;font-size:10.5px;text-transform:uppercase;color:#64748B;border-bottom:1px solid #E2E8F0">Updated</th>
						</tr>
					</thead>
					<tbody>${rowsHtml}</tbody>
				</table>
			</div>`,
			primaryLabel: 'Close',
			onPrimary: () => {}
		});
	}
	let quickBidTotal = $state('');

	// Adaptive dropdown state for 4+ products inside quotation tabs
	let pickerOpen = $state(false);
	let pickerSearch = $state('');
	let pickerFilter = $state('all'); // 'all' | 'pending' | 'done'
	let pickerWrapEl = $state(null);
	let pickerSearchEl = $state(null);

	function togglePicker() {
		pickerOpen = !pickerOpen;
		if (pickerOpen) {
			pickerSearch = '';
			pickerFilter = 'all';
			setTimeout(() => pickerSearchEl?.focus(), 20);
		}
	}

	function pickProductFromDropdown(itemId) {
		selectedItemId = itemId;
		pickerOpen = false;
	}

	function handleWindowClick(e) {
		if (pickerOpen && pickerWrapEl && !pickerWrapEl.contains(e.target)) {
			pickerOpen = false;
		}
	}

	function handleWindowKeydown(e) {
		if (pickerOpen && e.key === 'Escape') {
			pickerOpen = false;
		}
	}

	const selectedItemObj = $derived(
		(rfq?.items || []).find((i) => String(i.id) === String(selectedItemId)) || rfq?.items?.[0] || null
	);
	const selectedQuoteObj = $derived(
		itemQuotes.find((i) => String(i.id) === String(selectedItemId)) || itemQuotes[0] || null
	);
	const selectedRankItem = $derived(
		selectedRankView === 'package'
			? null
			: (rfq?.items || []).find((i) => String(i.id) === String(selectedRankView)) || rfq?.items?.[0] || null
	);
	const activeLineBoard = $derived(
		isOpenBidding && selectedRankItem ? getOpenBiddingLineRanking(rfq, selectedRankItem.id) : []
	);
	const activeLineL1 = $derived(activeLineBoard[0] || null);
	const activeLineMe = $derived(activeLineBoard.find((e) => e.isMe) || null);
	const activeRankIdx = $derived(
		selectedRankItem
			? (rfq?.items || []).findIndex((i) => String(i.id) === String(selectedRankItem.id))
			: -1
	);
	const activeProductIdx = $derived(
		Math.max(0, (rfq?.items || []).findIndex((i) => String(i.id) === String(selectedItemId)))
	);

	$effect(() => {
		if (!isOpenBidding || !rfq) return;
		if (isMulti && selectedRankItem) {
			if (activeLineL1) {
				const sugUnit = Math.max(0.01, Number((activeLineL1.unitPrice - 1).toFixed(2)));
				quickBidUnit = String(sugUnit);
			}
		} else if (!isMulti && l1Entry) {
			quickBidTotal = String(Math.max(1, Math.round(l1Entry.grandTotal - 25000)));
		}
	});

	function selectRankLine(itemId) {
		selectedRankView = itemId;
		if (itemId !== 'package') selectedItemId = itemId;
	}

	function stepRankLine(delta) {
		if (!rfq?.items?.length) return;
		const items = rfq.items;
		if (selectedRankView === 'package') {
			selectRankLine(delta > 0 ? items[0].id : items[items.length - 1].id);
			return;
		}
		const idx = items.findIndex((i) => String(i.id) === String(selectedRankView));
		const nextIdx = (idx + delta + items.length) % items.length;
		selectRankLine(items[nextIdx].id);
	}

	function stepSelectedProduct(delta) {
		if (!rfq?.items?.length) return;
		const items = rfq.items;
		const idx = Math.max(0, items.findIndex((i) => String(i.id) === String(selectedItemId)));
		const nextIdx = (idx + delta + items.length) % items.length;
		selectedItemId = items[nextIdx].id;
	}

	function hasProductTrend(itemId) {
		return Boolean(materialTrends[itemId]?.m1 || materialTrends[itemId]?.m2 || materialTrends[itemId]?.m3);
	}

	function recalcTotalsFromQuotes(quotes) {
		let subtotal = 0,
			totalDisc = 0,
			totalVat = 0,
			totalAit = 0;
		quotes.forEach((it) => {
			if (it.participating === false) return;
			const c = computeLineTotals(it);
			subtotal += c.base;
			totalDisc += c.discAmt;
			totalVat += c.vatAmt;
			totalAit += c.aitAmt;
		});
		return {
			subtotal,
			totalDisc,
			totalVat,
			totalAit,
			grandTotal: Math.max(0, subtotal - totalDisc) + totalVat + totalAit,
			currency: quotes.find((q) => q.participating !== false)?.currency || quotes[0]?.currency || 'BDT'
		};
	}

	function handleQuickOpenBidLine(overrideUnit = null) {
		if (isLocked || !isOpenBidding || !selectedRankItem) return;
		const targetQuote = itemQuotes.find((q) => String(q.id) === String(selectedRankItem.id));
		if (!targetQuote) return;
		const unitVal = overrideUnit !== null ? Number(overrideUnit) : Number(quickBidUnit);
		if (!Number.isFinite(unitVal) || unitVal <= 0) {
			showToast('Enter a valid unit price.', 'warn');
			return;
		}
		const prevRank = activeLineMe?.rank || null;
		targetQuote.participating = true;
		targetQuote.unitPrice = Number(unitVal.toFixed(2));
		termsAccepted = true;
		const calcTotals = recalcTotalsFromQuotes(itemQuotes);
		const rec = submitQuotation(rfq, {
			...buildPayload(),
			...calcTotals,
			termsAccepted: true
		});
		const newRank = getMyOpenBiddingLineRank(rfq, selectedRankItem.id);
		if (newRank === 1 && prevRank !== 1) {
			showToast(`${selectedRankItem.name}: Rate ${targetQuote.currency} ${fmtMoney(unitVal)} — You are now Rank #1!`);
		} else {
			showToast(`${selectedRankItem.name} updated (${rec.id} · Rev ${rec.revision}) — Line Rank #${newRank || '—'}.`, 'info');
		}
	}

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
			baseItem.participating = true;
			const taxFactor = (1 - (Number(baseItem.disc) || 0) / 100) * (1 + ((Number(baseItem.vat) || 0) + (Number(baseItem.ait) || 0)) / 100);
			const rawUnit = bidAmt / (baseItem.qty * (taxFactor || 1));
			baseItem.unitPrice = Number(rawUnit.toFixed(2));
		}
		termsAccepted = true;
		const rec = submitQuotation(rfq, {
			...buildPayload(),
			subtotal: bidAmt,
			totalDisc: 0,
			totalVat: 0,
			totalAit: 0,
			grandTotal: bidAmt,
			termsAccepted: true
		});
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

	let techValues = $state({});
	let extraTechLines = $state([]);
	let itemQuotes = $state([]);
	let commercialValues = $state({});
	let extraCommLines = $state([]);
	let materialTrend = $state({ m1: '', m2: '', m3: '' });
	let materialTrends = $state({});
	let ingredientTrends = $state([]);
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
			const match = src.items?.find((x) => String(x.id) === String(it.id));
			return {
				id: it.id,
				code: it.code,
				name: it.name,
				qty: it.qty,
				unit: it.unit,
				participating: match ? match.participating !== false : true,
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
		const mt = {};
		(r.items || []).forEach((it, idx) => {
			if (src.materialTrends?.[it.id]) {
				mt[it.id] = { ...src.materialTrends[it.id] };
			} else if (idx === 0 && src.materialTrend) {
				mt[it.id] = { ...src.materialTrend };
			} else {
				mt[it.id] = { m1: '', m2: '', m3: '' };
			}
		});
		materialTrends = mt;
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
			const qItem = Number(page.url.searchParams.get('item'));
			const matched = qItem && (rfq.items || []).find((i) => Number(i.id) === qItem);
			if (matched) {
				selectedItemId = matched.id;
				selectedRankView = matched.id;
			} else if (rfq.items?.length) {
				selectedItemId = rfq.items[0].id;
				selectedRankView = rfq.items[0].id;
			}
			initializedKey = key;
		}
	});

	const totals = $derived(recalcTotalsFromQuotes(itemQuotes));
	const participatingItems = $derived(itemQuotes.filter((it) => it.participating !== false));

	const visibleTechSpecs = $derived(
		(rfq?.techSpecs || []).filter((s) => !isMulti || !s.itemId || String(s.itemId) === String(selectedItemId))
	);
	const visibleCostHeads = $derived(
		(rfq?.costSheetHeads || []).filter((h) => !isMulti || !h.itemId || String(h.itemId) === String(selectedItemId))
	);

	const costSheetSum = $derived(
		visibleCostHeads.reduce((s, h) => s + (Number(costSheetValues[h.id]) || 0), 0)
	);

	const activeTabIdx = $derived(Math.max(0, tabs.findIndex((t) => t.id === activeTab)));

	function isProductTechDone(itemId) {
		const req = (rfq?.techSpecs || []).filter((s) => !s.itemId || String(s.itemId) === String(itemId));
		return req.every((s) => String(techValues[s.id] ?? '').trim() !== '');
	}

	function isProductCostDone(itemId) {
		const heads = (rfq?.costSheetHeads || []).filter((h) => !h.itemId || String(h.itemId) === String(itemId));
		if (heads.length === 0) return true;
		return heads.reduce((s, h) => s + (Number(costSheetValues[h.id]) || 0), 0) > 0;
	}

	const techReady = $derived(
		(rfq?.techSpecs || []).every((s) => String(techValues[s.id] ?? '').trim() !== '')
	);
	const commReady = $derived(
		participatingItems.length > 0 && participatingItems.every((it) => Number(it.unitPrice) > 0)
	);
	const costReady = $derived(
		!rfq?.enableCostSheet || !rfq?.costSheetHeads?.length || (rfq.items || []).every((it) => isProductCostDone(it.id))
	);
	const infoReady = $derived(
		Boolean(additionalInfo.preferredLanguage && additionalInfo.deliveryTerm && additionalInfo.leadTime && additionalInfo.pointOfDelivery)
	);

	function tabDone(id) {
		if (id === 'tech') return techReady;
		if (id === 'comm') return commReady;
		if (id === 'trend') return (rfq?.items || []).some((it) => hasProductTrend(it.id)) || Boolean(materialTrend.m1 || materialTrend.m2 || materialTrend.m3);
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

	function syncCostToSelectedLine() {
		const target = selectedQuoteObj || itemQuotes[0];
		if (target && costSheetSum > 0) {
			target.participating = true;
			target.unitPrice = Number(costSheetSum.toFixed(2));
			showToast(`Synced Cost Sheet total (${target.currency} ${fmtMoney(costSheetSum)}) to ${target.name}.`, 'info');
		}
	}

	function addExtraTech() {
		if (extraTechLines.length >= 10) return showToast('Maximum 10 extra technical lines allowed.', 'warn');
		extraTechLines = [...extraTechLines, { id: `et-${Date.now()}`, itemId: isMulti ? selectedItemId : null, name: '', value: '' }];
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
		ingredientTrends = [...ingredientTrends, { id: `ing-${Date.now()}`, itemId: isMulti ? selectedItemId : null, name: '', m1: '', m2: '', m3: '' }];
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
			items: itemQuotes.map((x) => ({ ...x, lineTotal: computeLineTotals(x).lineTotal })),
			commercialValues: { ...commercialValues },
			extraCommLines: extraCommLines.map((x) => ({ ...x })),
			materialTrend: { ...(materialTrends[rfq?.items?.[0]?.id] || materialTrend) },
			materialTrends: Object.fromEntries(Object.entries(materialTrends).map(([k, v]) => [k, { ...v }])),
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
		if (participatingItems.length === 0) {
			activeTab = 'comm';
			showToast('Select at least one product line to bid on before submitting.', 'warn');
			return;
		}
		if (!participatingItems.every((it) => Number(it.unitPrice) > 0)) {
			activeTab = 'comm';
			showToast('Enter a valid unit price for every selected product line.', 'warn');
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
				<div class="kv-row"><span class="kv-key">Products Quoted</span><span class="kv-val">${participatingItems.length} / ${itemQuotes.length} line(s)</span></div>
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

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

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

	{#snippet productSwitcher(isDoneFn, sectionLabel)}
		{@const doneCount = (rfq?.items || []).filter((x) => isDoneFn(x.id)).length}
		{@const totalCount = rfq?.items?.length || 0}
		{@const curItem = selectedItemObj || rfq.items[0]}
		{@const curDone = curItem ? isDoneFn(curItem.id) : false}
		{@const pctDone = totalCount ? Math.round((doneCount / totalCount) * 100) : 0}
		<div class="mp-tab-switcher no-print" role="region" aria-label="Switch product line for {sectionLabel}">
			{#if isLargeMulti}
				{@const pQuery = pickerSearch.trim().toLowerCase()}
				{@const pList = rfq.items
					.map((it, idx) => ({ it, idx, done: isDoneFn(it.id) }))
					.filter(({ it, done }) => {
						if (pQuery && !`${it.name} ${it.code}`.toLowerCase().includes(pQuery)) return false;
						if (pickerFilter === 'done') return done;
						if (pickerFilter === 'pending') return !done;
						return true;
					})}
				<div class="mp-picker-bar" bind:this={pickerWrapEl}>
					<button
						type="button"
						class={['mp-picker-trigger', pickerOpen && 'open']}
						aria-haspopup="listbox"
						aria-expanded={pickerOpen}
						onclick={togglePicker}
					>
						<span class="mp-switch-num tabular mp-picker-num">{String(activeProductIdx + 1).padStart(2, '0')}</span>
						<span class="mp-picker-info">
							<span class="mp-picker-title">
								{curItem?.name}
								<span class={['mp-switch-state', curDone && 'done']}>{curDone ? '✓ Done' : 'Pending'}</span>
							</span>
							<span class="mp-picker-sub tabular">
								Code {curItem?.code} · {fmtInt(curItem?.qty)} {curItem?.unit} · <strong>{doneCount}/{totalCount} completed</strong>
							</span>
						</span>
						<span class="mp-picker-progress-wrap" aria-hidden="true">
							<span class="mp-rail-progress" style="margin:0;width:64px">
								<span class="mp-rail-progress-fill" style="width:{pctDone}%"></span>
							</span>
							<svg class="mp-picker-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="16" height="16">
								<path d="M6 9l6 6 6-6" />
							</svg>
						</span>
					</button>

					<div class="mp-picker-step">
						<button type="button" class="btn btn-outline btn-xs" onclick={() => stepSelectedProduct(-1)} aria-label="Previous product">← Prev</button>
						<span class="mp-picker-counter tabular">{activeProductIdx + 1} / {totalCount}</span>
						<button type="button" class="btn btn-outline btn-xs" onclick={() => stepSelectedProduct(1)} aria-label="Next product">Next →</button>
					</div>

					{#if pickerOpen}
						<div class="mp-picker-menu" role="dialog" aria-label="Choose a product line">
							<div class="mp-picker-menu-top">
								<div class="mp-search-wrap">
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
										<circle cx="11" cy="11" r="7" />
										<path d="M20 20l-3.5-3.5" />
									</svg>
									<input
										bind:this={pickerSearchEl}
										type="text"
										class="mp-search-input"
										placeholder="Search product name or code..."
										bind:value={pickerSearch}
									/>
								</div>
								<div class="mp-filter-chips">
									<button type="button" class={['mp-fchip', pickerFilter === 'all' && 'active']} onclick={() => (pickerFilter = 'all')}>
										All ({totalCount})
									</button>
									<button type="button" class={['mp-fchip', pickerFilter === 'pending' && 'active']} onclick={() => (pickerFilter = 'pending')}>
										Pending ({totalCount - doneCount})
									</button>
									<button type="button" class={['mp-fchip', pickerFilter === 'done' && 'active']} onclick={() => (pickerFilter = 'done')}>
										Done ({doneCount})
									</button>
								</div>
							</div>
							<div class="mp-picker-list" role="listbox" aria-label="{sectionLabel} products">
								{#if pList.length === 0}
									<div class="mp-picker-empty">No matching products found.</div>
								{:else}
									{#each pList as entry (entry.it.id)}
										{@const isActive = String(selectedItemId) === String(entry.it.id)}
										<button
											type="button"
											role="option"
											aria-selected={isActive}
											class={['mp-picker-option', isActive && 'active']}
											onclick={() => pickProductFromDropdown(entry.it.id)}
										>
											<span class="mp-switch-num tabular">{String(entry.idx + 1).padStart(2, '0')}</span>
											<span class="mp-switch-body">
												<span class="mp-switch-name">{entry.it.name}</span>
												<span class="mp-switch-meta tabular">Code {entry.it.code} · {fmtInt(entry.it.qty)} {entry.it.unit}</span>
											</span>
											<span class={['mp-switch-state', entry.done && 'done']}>{entry.done ? '✓ Done' : 'Pending'}</span>
										</button>
									{/each}
								{/if}
							</div>
						</div>
					{/if}
				</div>
			{:else}
				<div class="mp-tab-switcher-head">
					<span class="mp-rail-eyebrow" style="margin:0">
						Select Product Line ({totalCount} products) · Editing {activeProductIdx + 1} of {totalCount}
					</span>
					<div class="mp-stage-nav">
						<button type="button" class="btn btn-outline btn-xs" onclick={() => stepSelectedProduct(-1)}>← Prev</button>
						<button type="button" class="btn btn-outline btn-xs" onclick={() => stepSelectedProduct(1)}>Next →</button>
					</div>
				</div>
				<div class="mp-switch-grid" role="tablist" aria-label="{sectionLabel} product lines">
					{#each rfq.items as it, idx (it.id)}
						{@const done = isDoneFn(it.id)}
						{@const active = String(selectedItemId) === String(it.id)}
						<button
							type="button"
							role="tab"
							aria-selected={active}
							class={['mp-switch-card', active && 'active']}
							onclick={() => (selectedItemId = it.id)}
						>
							<span class="mp-switch-num tabular">{String(idx + 1).padStart(2, '0')}</span>
							<span class="mp-switch-body">
								<span class="mp-switch-name">{it.name}</span>
								<span class="mp-switch-meta tabular">{fmtInt(it.qty)} {it.unit}</span>
							</span>
							<span class={['mp-switch-state', done && 'done']}>{done ? '✓ Done' : 'Pending'}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/snippet}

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
			<div class="rfq-meta-box">
				<div class="rfq-meta-label">Revision Count</div>
				<div class="rfq-meta-val" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
					<span>{submission ? `Rev ${submission.revision} (Unlimited)` : '0 (Not Submitted)'}</span>
					{#if submission?.revisionHistory?.length}
						<button
							type="button"
							class="btn btn-soft-blue btn-xs no-print"
							onclick={openRevisionHistoryModal}
						>
							History ({submission.revisionHistory.length})
						</button>
					{/if}
				</div>
			</div>
			<div class="rfq-meta-box"><div class="rfq-meta-label">Buyer Contact</div><div class="rfq-meta-val">{rfq.buyer.name}</div></div>
		</div>
	</section>

	{#if isOpenBidding}
		<section class="rank-board-card">
			<div class="rank-board-head">
				<div>
					<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
						<h2 class="card-title">Live Open Bidding Ranking</h2>
						{#if isMulti}
							<span class="mp-count-pill open">{rfq.items.length} Products</span>
						{/if}
					</div>
					{#if isMulti}
						<p class="card-subtitle" style="margin:3px 0 0">
							Select any product on the left to view its live competitors and place a bid.
						</p>
					{/if}
				</div>
				<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
					{#if isMulti}
						<button
							type="button"
							class={['btn btn-xs no-print', selectedRankView === 'package' ? 'btn-primary' : 'btn-outline']}
							onclick={() => selectRankLine(selectedRankView === 'package' ? (rfq.items[0]?.id || 1) : 'package')}
						>
							{selectedRankView === 'package' ? '← Back to Line Details' : 'Package Totals'}
						</button>
					{/if}
					<span class="status-badge status-green">Lowest bid = Rank #1</span>
				</div>
			</div>

			{#if isMulti}
				<div class="mp-rank-split">
					<aside class="mp-rank-rail no-print" role="tablist" aria-label="Select product line to view and bid">
						<div class="mp-rail-divider" style="border-top:none;padding-top:2px">
							<span>Product Lines ({rfq.items.length})</span>
							<span class="mp-rail-hint">Tap to switch</span>
						</div>

						<div class="mp-rail-list" style={isLargeMulti ? 'max-height:460px;overflow-y:auto;padding-right:4px' : ''}>
							{#each rfq.items as it, idx (it.id)}
								{@const lBoard = getOpenBiddingLineRanking(rfq, it.id)}
								{@const lL1 = lBoard[0] || null}
								{@const lMe = lBoard.find((e) => e.isMe) || null}
								{@const myQ = itemQuotes.find((q) => String(q.id) === String(it.id))}
								{@const isSkipped = myQ?.participating === false}
								{@const isSelected = String(selectedRankView) === String(it.id)}
								<button
									type="button"
									role="tab"
									aria-selected={isSelected}
									class={['mp-rail-card', isSelected && 'active', isSkipped && 'skipped']}
									onclick={() => selectRankLine(it.id)}
								>
									<span class="mp-rail-idx tabular">{String(idx + 1).padStart(2, '0')}</span>
									<span class="mp-rail-body">
										<span class="mp-rail-title">{it.name}</span>
										<span class="mp-rail-meta tabular">{fmtInt(it.qty)} {it.unit} · {it.code}</span>
										<span class={['mp-rail-status', !isSkipped && lMe?.rank === 1 && 'lead', !isSkipped && lMe && lMe.rank > 1 && 'behind']}>
											{#if isSkipped}
												No Bid (Skipped)
											{:else if lMe?.rank === 1}
												Leading · {totals.currency} {fmtMoney(lMe.unitPrice)}/{it.unit}
											{:else if lMe}
												You: {fmtMoney(lMe.unitPrice)} · +{fmtMoney(lMe.diffUnitFromL1)} vs #1
											{:else if lL1}
												L1: {fmtMoney(lL1.unitPrice)}/{it.unit} · Not quoted
											{:else}
												No bids yet
											{/if}
										</span>
									</span>
									<span class="mp-rail-end">
										{#if isSkipped}
											<span class="mp-nobid-tag">Skip</span>
										{:else if lMe}
											<span class={['rank-pill mp-rail-rank', lMe.rank === 1 ? 'r1' : lMe.rank === 2 && 'r2']}>#{lMe.rank}</span>
										{:else}
											<span class="rank-pill mp-rail-rank">—</span>
										{/if}
										<svg class="mp-rail-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="14" height="14" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
									</span>
								</button>
							{/each}
						</div>
					</aside>

					<div class="mp-rank-stage">
						{#if selectedRankView === 'package'}
							<div class="mp-stage-head">
								<div>
									<div class="mp-stage-eyebrow">Package Summary · {rfq.items.length} Products</div>
									<h3 class="mp-stage-title">Overall Package Comparison</h3>
								</div>
								<button
									type="button"
									class="btn btn-outline btn-xs no-print"
									onclick={() => selectRankLine(rfq.items[0].id)}
								>
									← Back to Line Details
								</button>
							</div>

							<div class="rank-stats-strip">
								<div class="rank-stat-box l1">
									<div class="rank-stat-label">Package Lowest (L1)</div>
									<div class="rank-stat-val">
										{l1Entry ? `${totals.currency} ${fmtMoney(l1Entry.grandTotal, 0)}` : 'No bids yet'}
									</div>
								</div>
								<div class="rank-stat-box">
									<div class="rank-stat-label">Your Package Rank</div>
									<div class="rank-stat-val">
										{myRankEntry ? `#${myRankEntry.rank} of ${rankBoard.length}` : 'Not ranked yet'}
									</div>
								</div>
								<div class="rank-stat-box">
									<div class="rank-stat-label">Lines Leading (#1)</div>
									<div class="rank-stat-val" style="color:{leadSummary?.leadingCount > 0 ? 'var(--green-text)' : 'var(--amber-text)'}">
										{leadSummary ? `${leadSummary.leadingCount} / ${leadSummary.totalLines} lines` : '—'}
									</div>
								</div>
							</div>

							<div class="table-scroll">
								<table class="rank-table">
									<thead>
										<tr>
											<th style="width:74px">Rank</th>
											<th>Bidder</th>
											<th>Lines</th>
											<th>Package Total ({totals.currency})</th>
											<th>vs Rank #1</th>
											<th>Updated</th>
										</tr>
									</thead>
									<tbody>
										{#each rankBoard as row (row.id)}
											<tr class={[row.isMe && 'me-row']}>
												<td><span class={['rank-pill', row.rank === 1 ? 'r1' : row.rank === 2 && 'r2']}>#{row.rank}</span></td>
												<td style="font-weight:{row.isMe ? '700' : '500'}">
													{row.label}
													{#if row.isMe && row.revision}
														<span class="cell-sub" style="display:inline;margin-left:6px;white-space:nowrap">Rev {row.revision}</span>
													{/if}
												</td>
												<td class="tabular" style="font-size:12px">{row.quotedLines || rfq.items.length}/{rfq.items.length}</td>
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
						{:else if selectedRankItem}
							<div class="mp-stage-head">
								<div style="min-width:0">
									<div class="mp-stage-eyebrow">
										Product {activeRankIdx + 1} of {rfq.items.length} · Code {selectedRankItem.code} · {fmtInt(selectedRankItem.qty)} {selectedRankItem.unit}
									</div>
									<h3 class="mp-stage-title">{selectedRankItem.name}</h3>
								</div>
								<div class="mp-stage-nav no-print">
									<button type="button" class="btn btn-outline btn-xs" onclick={() => stepRankLine(-1)} aria-label="Previous product">
										← Prev
									</button>
									<button type="button" class="btn btn-outline btn-xs" onclick={() => stepRankLine(1)} aria-label="Next product">
										Next →
									</button>
								</div>
							</div>

							<div class="rank-stats-strip">
								<div class="rank-stat-box l1">
									<div class="rank-stat-label">Line #1 Rate ({selectedRankItem.unit})</div>
									<div class="rank-stat-val">
										{activeLineL1 ? `${totals.currency} ${fmtMoney(activeLineL1.unitPrice)} / ${selectedRankItem.unit}` : 'No bids yet'}
									</div>
								</div>
								<div class="rank-stat-box">
									<div class="rank-stat-label">Your Line Rank</div>
									<div class="rank-stat-val">
										{activeLineMe ? `#${activeLineMe.rank} of ${activeLineBoard.length}` : 'Not bidding'}
									</div>
								</div>
								<div class="rank-stat-box">
									<div class="rank-stat-label">Gap to Line #1</div>
									<div class="rank-stat-val" style="color:{activeLineMe?.rank === 1 ? 'var(--green-text)' : 'var(--amber-text)'}">
										{activeLineMe
											? activeLineMe.rank === 1
												? 'Leading (#1)'
												: `+${totals.currency} ${fmtMoney(activeLineMe.diffUnitFromL1)} / ${selectedRankItem.unit}`
											: '—'}
									</div>
								</div>
							</div>

							<div class="table-scroll">
								<table class="rank-table">
									<thead>
										<tr>
											<th style="width:74px">Rank</th>
											<th>Bidder</th>
											<th>Unit Rate ({selectedRankItem.unit})</th>
											<th>Line Total ({totals.currency})</th>
											<th>vs #1</th>
											<th>Updated</th>
										</tr>
									</thead>
									<tbody>
										{#each activeLineBoard as row (row.id)}
											<tr class={[row.isMe && 'me-row']}>
												<td><span class={['rank-pill', row.rank === 1 ? 'r1' : row.rank === 2 && 'r2']}>#{row.rank}</span></td>
												<td style="font-weight:{row.isMe ? '700' : '500'}">
													{row.label}
													{#if row.isMe && row.revision}
														<span class="cell-sub" style="display:inline;margin-left:6px;white-space:nowrap">Rev {row.revision}</span>
													{/if}
												</td>
												<td class="tabular" style="font-weight:700;color:{row.rank === 1 ? 'var(--green-text)' : 'var(--text-primary)'}">
													{totals.currency} {fmtMoney(row.unitPrice)}
												</td>
												<td class="tabular">{totals.currency} {fmtMoney(row.lineTotal, 0)}</td>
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
									<label for="qbUnit" style="font-size:12.5px;font-weight:600;color:var(--text-strong);white-space:nowrap">
										Your Unit Price ({totals.currency}/{selectedRankItem.unit}):
									</label>
									<input id="qbUnit" type="number" min="0.01" step="0.5" class="quick-bid-input" style="width:128px" bind:value={quickBidUnit} />
									<button type="button" class="btn btn-primary btn-sm" style="white-space:nowrap" onclick={() => handleQuickOpenBidLine()}>
										{activeLineMe ? 'Update Line & Re-rank' : 'Bid This Line'}
									</button>
									{#if activeLineL1 && activeLineMe?.rank !== 1}
										{@const beatRate = Math.max(0.01, Number((activeLineL1.unitPrice - 1).toFixed(2)))}
										<button
											type="button"
											class="btn btn-soft-blue btn-sm"
											style="white-space:nowrap"
											title="Immediately submit {totals.currency} {fmtMoney(beatRate)}/{selectedRankItem.unit} to become Rank #1"
											onclick={() => {
												quickBidUnit = String(beatRate);
												handleQuickOpenBidLine(beatRate);
											}}
										>
											Set {fmtMoney(beatRate)} (#1)
										</button>
									{/if}
								</div>
							{/if}
						{/if}
					</div>
				</div>
			{:else}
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
									<td><span class={['rank-pill', row.rank === 1 ? 'r1' : row.rank === 2 && 'r2']}>#{row.rank}</span></td>
									<td style="font-weight:{row.isMe ? '700' : '500'}">
										{row.label}
										{#if row.isMe && row.revision}
											<span class="cell-sub" style="display:inline;margin-left:6px;white-space:nowrap">Rev {row.revision}</span>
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
							{@const beatTotal = Math.max(1, Math.round(l1Entry.grandTotal - 10000))}
							<button
								type="button"
								class="btn btn-soft-blue btn-sm"
								style="white-space:nowrap"
								title="Immediately submit {totals.currency} {fmtMoney(beatTotal, 0)} to become Rank #1"
								onclick={() => {
									quickBidTotal = String(beatTotal);
									handleQuickOpenBid();
								}}
							>
								Set {fmtMoney(beatTotal, 0)} (#1)
							</button>
						{/if}
					</div>
				{/if}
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

					{#if isMulti}
						{@render productSwitcher(isProductTechDone, 'Technical Specs')}
					{/if}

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
								{#each visibleTechSpecs as sp (sp.id)}
									<tr>
										<td>
											<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
												<span class="cell-primary">{sp.name}</span>
												{#if isMulti && !sp.itemId}
													<span class="mp-single-tag">Shared</span>
												{/if}
											</div>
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
					<div class="card-header" style="margin-bottom:12px">
						<div>
							<h2 class="card-title">Commercial Specifications &amp; Pricing</h2>
							<p class="card-subtitle">Unit price, discount, VAT/AIT, and currency per product line</p>
						</div>
						{#if isMulti}
							<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
								<span class="status-badge status-blue">{participatingItems.length} / {itemQuotes.length} quoted</span>
								{#if rfq.allowPartialAward}
									<span class="status-badge status-green">Partial Bid Allowed</span>
								{/if}
							</div>
						{/if}
					</div>

					{#each itemQuotes as it, idx (it.id)}
						{@const lineCalc = computeLineTotals(it)}
						{@const isBid = it.participating !== false}
						{@const lineRank = isOpenBidding ? getMyOpenBiddingLineRank(rfq, it.id) : null}
						<div class={['q-item-card', !isBid && 'mp-skipped-card']} style="padding:14px 16px">
							<div class="q-item-head" style="margin-bottom:10px;align-items:flex-start">
								<div style="min-width:0">
									<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
										{#if isMulti}
											<label class="mp-bid-toggle" title="Include or skip this product line">
												<input type="checkbox" bind:checked={it.participating} disabled={isLocked} />
												<span>{isBid ? 'Bid' : 'No Bid'}</span>
											</label>
										{/if}
										<span class="cell-primary">{idx + 1}. {it.name}</span>
										{#if isOpenBidding && isBid && lineRank}
											<span class={['rank-pill', lineRank === 1 ? 'r1' : lineRank === 2 && 'r2']}>#{lineRank}</span>
										{/if}
									</div>
									<div class="cell-sub" style="margin-top:3px">Qty: <strong>{fmtInt(it.qty)} {it.unit}</strong> • Code {it.code}</div>
								</div>
								<div style="text-align:right;flex-shrink:0">
									{#if isBid}
										<div class="cell-primary tabular" style="color:var(--primary)">
											{it.currency} {fmtMoney(lineCalc.lineTotal, 0)}
										</div>
										<div class="cell-sub tabular" style="margin-top:1px">
											Base {fmtMoney(lineCalc.base, 0)}
										</div>
									{:else}
										<span class="mp-nobid-tag">Skipped (No Bid)</span>
									{/if}
								</div>
							</div>
							{#if isBid}
								<div class="q-inputs-grid">
									<div class="form-group">
										<label class="form-label">Unit Price ({it.unit})</label>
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
							{/if}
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
					<p class="card-subtitle" style="margin-bottom:14px">
						Provide 3-month market trend per product plus up to 3 price-differentiating ingredients.
					</p>

					{#if isMulti}
						{@render productSwitcher(hasProductTrend, 'Monthly Trend')}
					{/if}

					{#if selectedItemObj && materialTrends[selectedItemObj.id]}
						<div class="trend-card-box">
							<div class="cell-primary">Product Material: {selectedItemObj.trendName || selectedItemObj.name}</div>
							<div class="trend-months-grid">
								<div class="form-group">
									<label class="form-label">Month 1 (Oct 2026)</label>
									<input type="number" step="0.01" class="form-input tabular" style="height:36px" bind:value={materialTrends[selectedItemObj.id].m1} readonly={isLocked} />
								</div>
								<div class="form-group">
									<label class="form-label">Month 2 (Nov 2026)</label>
									<input type="number" step="0.01" class="form-input tabular" style="height:36px" bind:value={materialTrends[selectedItemObj.id].m2} readonly={isLocked} />
								</div>
								<div class="form-group">
									<label class="form-label">Month 3 (Dec 2026)</label>
									<input type="number" step="0.01" class="form-input tabular" style="height:36px" bind:value={materialTrends[selectedItemObj.id].m3} readonly={isLocked} />
								</div>
							</div>
						</div>
					{/if}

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
							{#if !isLocked && selectedQuoteObj && Math.abs(costSheetSum - (Number(selectedQuoteObj.unitPrice) || 0)) > 0.05}
								<button type="button" class="btn btn-soft-blue btn-xs" onclick={syncCostToSelectedLine}>
									Sync to {isMulti ? `Line ${rfq.items.findIndex((x) => x.id === selectedQuoteObj.id) + 1}` : 'Unit Price'}
								</button>
							{/if}
						</div>
					</div>

					{#if isMulti}
						{@render productSwitcher(isProductCostDone, 'Cost Sheet')}
					{/if}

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
								{#each visibleCostHeads as h (h.id)}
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
					<span>Commercial Pricing ({participatingItems.length}/{itemQuotes.length} quoted)</span>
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

			{#if isMulti}
				<div class="mp-sum-lines">
					<div class="mp-sum-title">Product Lines</div>
					{#each itemQuotes as it, idx (it.id)}
						{@const lc = computeLineTotals(it)}
						{@const lr = isOpenBidding && it.participating !== false ? getMyOpenBiddingLineRank(rfq, it.id) : null}
						<div class="mp-sum-row">
							<span class="mp-sum-name">
								{idx + 1}. {it.name}
								{#if lr}<span class={['rank-pill', lr === 1 ? 'r1' : lr === 2 && 'r2']} style="font-size:9.5px;padding:1px 5px;margin-left:4px">#{lr}</span>{/if}
							</span>
							<span class="tabular mp-sum-val">
								{#if it.participating === false}
									<span class="mp-nobid-tag">No Bid</span>
								{:else}
									{fmtMoney(lc.lineTotal, 0)}
								{/if}
							</span>
						</div>
					{/each}
				</div>
			{/if}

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
		</aside>
	</div>
{/if}
