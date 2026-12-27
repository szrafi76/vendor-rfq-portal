<script>
	import { goto } from '$app/navigation';
	import {
		getActiveVendor,
		getVendorSubmissions,
		openModal,
		showToast
	} from '$lib/stores/vendor.svelte.js';
	import { downloadTextFile, exportCsv, fmtBdtCompact, fmtMoney } from '$lib/utils/format.js';

	let filter = $state('All');
	let query = $state('');

	const vendor = $derived(getActiveVendor());
	const allSubs = $derived(getVendorSubmissions());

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
		const linesHtml = (s.items || [])
			.map((i) => `<div class="kv-row"><span class="kv-key">${i.name} (${i.qty} ${i.unit})</span><span class="kv-val">${i.currency || 'BDT'} ${fmtMoney(i.unitPrice)}</span></div>`)
			.join('');
		openModal({
			title: `${s.id} — ${s.rfqCode} (Rev ${s.revision})`,
			subtitle: `${s.rfqTitle} • ${s.resultStatus}`,
			bodyHtml: `
				<div class="info-banner blue" style="margin-bottom:12px"><span>Last submitted quotation captured on ${s.updatedAt} for ${vendor?.email}.</span></div>
				${linesHtml}
				<div class="kv-row"><span class="kv-key">Subtotal</span><span class="kv-val">BDT ${fmtMoney(s.subtotal)}</span></div>
				<div class="kv-row"><span class="kv-key">Discount</span><span class="kv-val">− BDT ${fmtMoney(s.totalDisc)}</span></div>
				<div class="kv-row"><span class="kv-key">VAT + AIT</span><span class="kv-val">BDT ${fmtMoney((s.totalVat || 0) + (s.totalAit || 0))}</span></div>
				<div class="kv-row" style="border-bottom:none"><span class="kv-key"><strong>Grand Total</strong></span><span class="kv-val"><strong>BDT ${fmtMoney(s.grandTotal)}</strong></span></div>
				${s.notes ? `<p style="font-size:12px;color:#4B5E59;margin:10px 0 0"><strong>Remarks:</strong> ${s.notes}</p>` : ''}
			`,
			secondaryLabel: 'Close',
			primaryLabel: 'Download Receipt',
			onPrimary: () => downloadReceipt(s)
		});
	}

	function downloadReceipt(s) {
		const txt = [
			`PAST QUOTATION RECEIPT — AKIJ VENTURE LTD`,
			`Vendor: ${vendor?.name} (${vendor?.email})`,
			`Quote Ref: ${s.id} (Rev ${s.revision})`,
			`RFQ: ${s.rfqCode} — ${s.rfqTitle}`,
			`Result Status: ${s.resultStatus}`,
			`Submitted: ${s.submittedAt} | Last Modified: ${s.updatedAt}`,
			`Grand Total: ${s.currency || 'BDT'} ${fmtMoney(s.grandTotal)}`,
			`Lines:`,
			...(s.items || []).map((i) => `- ${i.name}: ${i.qty} ${i.unit} @ ${i.unitPrice}`)
		].join('\n');
		downloadTextFile(`${s.rfqCode}_${s.id}_Rev${s.revision}.txt`, txt);
		showToast(`Downloaded ${s.id} receipt.`, 'info');
	}

	function handleExport() {
		exportCsv('past-quotations-history.csv', [
			['Quote Ref', 'RFQ No.', 'Title', 'Revision', 'Last Submitted', 'Grand Total', 'Result Status'],
			...filtered.map((s) => [s.id, s.rfqCode, s.rfqTitle, `Rev ${s.revision}`, s.updatedAt, s.grandTotal, s.resultStatus])
		]);
		showToast('Exported past-quotations-history.csv', 'info');
	}
</script>

<div class="page-header">
	<div>
		<h1 class="page-title">Past Quotations</h1>
	</div>
	<div class="header-actions no-print">
		<button type="button" class="btn btn-outline btn-sm" onclick={() => window.print()}>Print / PDF</button>
		<button type="button" class="btn btn-soft-blue btn-sm" onclick={handleExport}>Export CSV</button>
	</div>
</div>

<div class="tab-row no-print" role="tablist" aria-label="Filter quotation history by result status">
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
			<div class="inline-search-wrap" style="min-width:280px">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
				<input class="inline-search" aria-label="Search past quotations" placeholder="Search quote ref, RFQ No., title..." bind:value={query} />
				{#if query}
					<button type="button" class="search-clear-btn" aria-label="Clear search" onclick={() => (query = '')}>×</button>
				{/if}
			</div>
			{#if query || filter !== 'All'}
				<button type="button" class="text-link" onclick={() => { query = ''; filter = 'All'; }}>
					Reset filters
				</button>
			{/if}
		</div>
		<span style="font-size:12px;color:var(--text-muted);font-weight:600">{filtered.length} record(s)</span>
	</div>

	{#if filtered.length === 0}
		<div class="empty-state">
			<div class="empty-state-title">No past quotations found</div>
			<p class="empty-state-sub" style="margin:0">Your previous bids under {vendor?.email} will appear here.</p>
		</div>
	{:else}
		<div class="table-scroll">
			<table class="data-table">
				<thead>
					<tr>
						<th>Quote Ref</th>
						<th>RFQ No. &amp; Title</th>
						<th>Last Submitted</th>
						<th>Grand Total</th>
						<th>Result Status</th>
						<th style="text-align:right" class="no-print">Action</th>
					</tr>
				</thead>
				<tbody>
					{#each filtered as s (s.id)}
						<tr>
							<td>
								<div class="cell-code">{s.id}</div>
								<div class="cell-sub">Rev {s.revision}</div>
							</td>
							<td>
								<div class="cell-primary">{s.rfqTitle}</div>
								<div class="cell-sub">{s.rfqCode}</div>
							</td>
							<td class="tabular">{s.updatedAt}</td>
							<td class="tabular" style="font-weight:700">{fmtBdtCompact(s.grandTotal)}</td>
							<td>
								<span class={['status-badge', resultBadge(s.resultStatus)]}>
									<span class="status-dot"></span>{s.resultStatus}
								</span>
							</td>
							<td style="text-align:right" class="no-print">
								<div class="actions-cell" style="justify-content:flex-end;gap:5px">
									<button type="button" class="btn btn-outline btn-xs" onclick={() => viewLastQuote(s)}>View Quote</button>
									<button type="button" class="btn btn-soft-blue btn-xs" onclick={() => downloadReceipt(s)}>PDF / Receipt</button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
