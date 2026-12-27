<script>
	import { goto } from '$app/navigation';
	import {
		computeLineTotals,
		getActiveVendor,
		getMyOpenBiddingLineRank,
		getMyOpenBiddingRank,
		getOpenBiddingLeadingSummary,
		getRfqByCode,
		getSubmissionsByType,
		openModal,
		showToast
	} from '$lib/stores/vendor.svelte.js';
	import { downloadTextFile, exportCsv, fmtBdtCompact, fmtInt, fmtMoney } from '$lib/utils/format.js';

	let { type = 'open' } = $props(); // 'open' | 'close'

	let filter = $state('All');
	let query = $state('');

	const isOpen = $derived(type === 'open');
	const vendor = $derived(getActiveVendor());
	const allSubs = $derived(getSubmissionsByType(type));
	const statuses = ['All', 'Under Evaluation', 'Awarded', 'Not Selected (Regret)', 'RFQ Canceled'];

	const filtered = $derived(
		allSubs.filter((s) => {
			if (filter !== 'All' && s.resultStatus !== filter) return false;
			const q = query.trim().toLowerCase();
			if (!q) return true;
			return `${s.id} ${s.rfqCode} ${s.rfqTitle} ${s.resultStatus}`.toLowerCase().includes(q);
		})
	);

	function resultBadge(st) {
		if (st === 'Awarded') return 'status-green';
		if (st === 'Under Evaluation') return 'status-amber';
		if (st === 'Not Selected (Regret)' || st === 'RFQ Canceled') return 'status-red';
		return 'status-slate';
	}

	function viewLastQuote(s) {
		const rfq = isOpen ? getRfqByCode(s.rfqCode) : null;
		const linesHtml = (s.items || [])
			.map((i, idx) => {
				const skipped = i.participating === false;
				const calc = computeLineTotals(i);
				const rk = isOpen && rfq ? getMyOpenBiddingLineRank(rfq, i.id) : null;
				const rkTag = rk ? `<span class="rank-pill ${rk === 1 ? 'r1' : rk === 2 ? 'r2' : ''}" style="margin-left:5px">#${rk}</span>` : '';
				const awardTag = i.lineAwardStatus
					? `<div style="font-size:10.5px;color:${i.lineAwardStatus.includes('Awarded') ? '#15803D' : i.lineAwardStatus.includes('Partial') ? '#B45309' : '#627570'};font-weight:700">${i.lineAwardStatus}</div>`
					: '';
				return `<div class="kv-row" style="align-items:flex-start">
					<span class="kv-key">
						<strong style="color:#101E1B">${idx + 1}. ${i.name}</strong>${rkTag}
						<div style="font-size:11px;color:#627570">${fmtInt(i.qty)} ${i.unit}${skipped ? ' · No Bid' : ` · ${i.currency || 'BDT'} ${fmtMoney(i.unitPrice)} / ${i.unit}`}</div>
						${awardTag}
					</span>
					<span class="kv-val tabular">${skipped ? 'No Bid' : `${i.currency || 'BDT'} ${fmtMoney(calc.lineTotal || i.lineTotal || i.unitPrice * i.qty)}`}</span>
				</div>`;
			})
			.join('');
		openModal({
			title: `${s.id} — ${s.rfqCode} (Rev ${s.revision})`,
			subtitle: `${s.rfqTitle} • ${s.resultStatus} • ${(s.items || []).length} product(s)`,
			bodyHtml: `
				<div class="info-banner blue" style="margin-bottom:12px"><span>Last submitted quotation captured on ${s.updatedAt}.</span></div>
				${linesHtml}
				<div class="kv-row"><span class="kv-key">Subtotal</span><span class="kv-val">BDT ${fmtMoney(s.subtotal)}</span></div>
				<div class="kv-row"><span class="kv-key">Discount</span><span class="kv-val">− BDT ${fmtMoney(s.totalDisc)}</span></div>
				<div class="kv-row"><span class="kv-key">VAT + AIT</span><span class="kv-val">BDT ${fmtMoney((s.totalVat || 0) + (s.totalAit || 0))}</span></div>
				<div class="kv-row" style="border-bottom:none"><span class="kv-key"><strong>Grand Total</strong></span><span class="kv-val"><strong>BDT ${fmtMoney(s.grandTotal)}</strong></span></div>
				${s.notes ? `<p style="font-size:12px;color:#3E524D;margin:10px 0 0"><strong>Remarks:</strong> ${s.notes}</p>` : ''}
			`,
			secondaryLabel: 'Close',
			primaryLabel: 'Download Receipt',
			onPrimary: () => downloadReceipt(s)
		});
	}

	function downloadReceipt(s) {
		const txt = [
			`${isOpen ? 'OPEN' : 'CLOSE'} BIDDING QUOTATION RECEIPT`,
			`Vendor: ${vendor?.name} (${vendor?.email})`,
			`Quote Ref: ${s.id} (Rev ${s.revision})`,
			`RFQ: ${s.rfqCode} — ${s.rfqTitle}`,
			`Result Status: ${s.resultStatus}`,
			`Submitted: ${s.submittedAt} | Updated: ${s.updatedAt}`,
			`Grand Total: ${s.currency || 'BDT'} ${fmtMoney(s.grandTotal)}`
		].join('\n');
		downloadTextFile(`${s.rfqCode}_${s.id}_Rev${s.revision}.txt`, txt);
		showToast(`Downloaded ${s.id} receipt.`, 'info');
	}

	function handleExport() {
		exportCsv(`${type}-bidding-past-quotations.csv`, [
			['Quote Ref', 'RFQ No.', 'Title', 'Revision', 'Last Submitted', 'Grand Total', 'Result Status'],
			...filtered.map((s) => [s.id, s.rfqCode, s.rfqTitle, `Rev ${s.revision}`, s.updatedAt, s.grandTotal, s.resultStatus])
		]);
		showToast(`Exported ${type}-bidding-past-quotations.csv`, 'info');
	}
</script>

<div class="page-header">
	<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
		<h1 class="page-title">{isOpen ? 'Open Bidding' : 'Close Bidding'} — Past Quotations</h1>
		<span class={['status-badge', isOpen ? 'status-green' : 'status-blue']}>
			{isOpen ? 'Open Bidding' : 'Sealed · Private'}
		</span>
	</div>
	<div class="header-actions no-print">
		<button type="button" class="btn btn-outline btn-sm" onclick={() => goto(`/vendor/${type}-bidding`)}>
			← Active {isOpen ? 'Open' : 'Close'} Bidding
		</button>
		<button type="button" class="btn btn-outline btn-sm" onclick={() => window.print()}>Print / PDF</button>
		<button type="button" class="btn btn-soft-blue btn-sm" onclick={handleExport}>Export CSV</button>
	</div>
</div>

<div class="tab-row no-print" role="tablist">
	{#each statuses as st}
		{@const cnt = st === 'All' ? allSubs.length : allSubs.filter((s) => s.resultStatus === st).length}
		<button type="button" role="tab" aria-selected={filter === st} class={['tab-pill', filter === st && 'active']} onclick={() => (filter = st)}>
			{st} <span class="tab-count">{cnt}</span>
		</button>
	{/each}
</div>

<div class="table-card">
	<div class="table-toolbar no-print">
		<div class="toolbar-left">
			<div class="inline-search-wrap" style="min-width:260px">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
				<input class="inline-search" placeholder="Search quote ref, RFQ No., title..." bind:value={query} />
				{#if query}
					<button type="button" class="search-clear-btn" aria-label="Clear search" onclick={() => (query = '')}>×</button>
				{/if}
			</div>
		</div>
		<span style="font-size:12px;color:var(--text-muted);font-weight:600">{filtered.length} record(s)</span>
	</div>

	{#if filtered.length === 0}
		<div class="empty-state">
			<div class="empty-state-title">No past {isOpen ? 'open' : 'close'} bidding quotations</div>
			<p class="empty-state-sub" style="margin:0">No records match this filter.</p>
		</div>
	{:else}
		<div class="table-scroll">
			<table class="data-table">
				<thead>
					<tr>
						<th>Quote Ref</th>
						<th>RFQ No. &amp; Title</th>
						<th>Last Submitted</th>
						{#if isOpen}
							<th>Rank</th>
						{/if}
						<th>Grand Total</th>
						<th>Result Status</th>
						<th style="text-align:right" class="no-print">Action</th>
					</tr>
				</thead>
				<tbody>
					{#each filtered as s (s.id)}
						{@const rfq = isOpen ? getRfqByCode(s.rfqCode) : null}
						{@const rk = isOpen && rfq ? getMyOpenBiddingRank(rfq) : null}
						{@const itemCount = (s.items || []).length || 1}
						{@const quotedCount = (s.items || []).filter((x) => x.participating !== false).length || 1}
						{@const leadSum = isOpen && rfq && itemCount > 1 ? getOpenBiddingLeadingSummary(rfq) : null}
						<tr>
							<td>
								<div class="cell-code">{s.id}</div>
								<div class="cell-sub">Rev {s.revision}</div>
							</td>
							<td>
								<div class="cell-primary">{s.rfqTitle}</div>
								<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px">
									<span class="cell-sub" style="margin:0">{s.rfqCode}</span>
									<span class="mp-single-tag">{itemCount > 1 ? `${quotedCount}/${itemCount} products` : '1 product'}</span>
								</div>
							</td>
							<td class="tabular">{s.updatedAt}</td>
							{#if isOpen}
								<td>
									{#if leadSum && leadSum.participatingCount > 0}
										<div style="display:flex;flex-direction:column;gap:2px;align-items:flex-start">
											<span class={['rank-pill', leadSum.leadingCount > 0 ? 'r1' : 'r2']}>Leading {leadSum.leadingCount}/{itemCount}</span>
											{#if rk}<span class="cell-sub" style="margin:0">Pkg #{rk}</span>{/if}
										</div>
									{:else if rk}
										<span class={['rank-pill', rk === 1 ? 'r1' : rk === 2 && 'r2']}>#{rk}</span>
									{:else}
										<span style="color:var(--text-faint)">—</span>
									{/if}
								</td>
							{/if}
							<td class="tabular" style="font-weight:700">{fmtBdtCompact(s.grandTotal)}</td>
							<td>
								<span class={['status-badge', resultBadge(s.resultStatus)]}>
									<span class="status-dot"></span>{s.resultStatus}
								</span>
							</td>
							<td style="text-align:right" class="no-print">
								<div class="actions-cell" style="justify-content:flex-end;gap:5px">
									<button type="button" class="btn btn-outline btn-xs" onclick={() => viewLastQuote(s)}>View Quote</button>
									<button type="button" class="btn btn-soft-blue btn-xs" onclick={() => downloadReceipt(s)}>PDF</button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
