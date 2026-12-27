<script>
	import { goto } from '$app/navigation';
	import {
		getActiveRfqsByType,
		getLowestOpenBid,
		getMyOpenBiddingRank,
		getRfqVendorStatus,
		getSubmissionForRfq,
		showToast,
		syncWithEprocurement,
		vendorState
	} from '$lib/stores/vendor.svelte.js';
	import { getCountdownText, isClosingSoon } from '$lib/data/eprocRfqBridge.js';
	import { badgeClass, exportCsv, fmtBdtCompact } from '$lib/utils/format.js';

	let { type = 'open' } = $props(); // 'open' | 'close'

	let tab = $state('all'); // 'all' | 'action' | 'submitted' | 'closing'
	let query = $state('');

	const isOpen = $derived(type === 'open');
	const title = $derived(isOpen ? 'Open Bidding' : 'Close Bidding');
	const rfqs = $derived(getActiveRfqsByType(type));

	const counts = $derived({
		all: rfqs.length,
		action: rfqs.filter((r) => ['Invited', 'Draft'].includes(getRfqVendorStatus(r))).length,
		submitted: rfqs.filter((r) => getRfqVendorStatus(r) === 'Submitted').length,
		closing: rfqs.filter((r) => isClosingSoon(r)).length
	});

	const filtered = $derived(
		rfqs.filter((r) => {
			const st = getRfqVendorStatus(r);
			if (tab === 'action' && !['Invited', 'Draft'].includes(st)) return false;
			if (tab === 'submitted' && st !== 'Submitted') return false;
			if (tab === 'closing' && !isClosingSoon(r)) return false;
			const q = query.trim().toLowerCase();
			if (!q) return true;
			return `${r.code} ${r.title} ${r.plant} ${r.category} ${st}`.toLowerCase().includes(q);
		})
	);

	function handleExport() {
		const header = isOpen
			? ['RFQ No.', 'Title', 'Plant', 'Due Date', 'Lowest Bid (L1)', 'Your Rank', 'Status']
			: ['RFQ No.', 'Title', 'Plant', 'Due Date', 'Revisions', 'Status'];
		const rows = filtered.map((r) => {
			const st = getRfqVendorStatus(r);
			if (isOpen) {
				const l1 = getLowestOpenBid(r);
				const rk = getMyOpenBiddingRank(r);
				return [r.code, r.title, r.plant, r.dueDisplay, l1 ? l1.grandTotal : '—', rk ? `#${rk}` : '—', st];
			}
			const sub = getSubmissionForRfq(r.code);
			return [r.code, r.title, r.plant, r.dueDisplay, sub?.revision || 0, st];
		});
		exportCsv(`${type}-bidding.csv`, [header, ...rows]);
		showToast(`Exported ${type}-bidding.csv`, 'info');
	}
</script>

<div class="page-header">
	<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
		<h1 class="page-title">{title}</h1>
		<span class={['status-badge', isOpen ? 'status-green' : 'status-blue']}>
			<span class="status-dot"></span>{isOpen ? 'Live Ranking Visible' : 'Sealed · Private Bid'}
		</span>
	</div>
	<div class="header-actions">
		<button type="button" class="btn btn-outline btn-sm" onclick={() => goto(`/vendor/${type}-bidding/history`)}>
			Past Quotations
		</button>
		<button type="button" class="btn btn-outline btn-sm" disabled={vendorState.syncing} onclick={() => syncWithEprocurement(false)}>
			{vendorState.syncing ? 'Syncing...' : 'Sync'}
		</button>
		<button type="button" class="btn btn-soft-blue btn-sm" onclick={handleExport}>Export CSV</button>
	</div>
</div>

<div class="tab-row" role="tablist">
	<button type="button" role="tab" aria-selected={tab === 'all'} class={['tab-pill', tab === 'all' && 'active']} onclick={() => (tab = 'all')}>
		All <span class="tab-count">{counts.all}</span>
	</button>
	<button type="button" role="tab" aria-selected={tab === 'action'} class={['tab-pill', tab === 'action' && 'active']} onclick={() => (tab = 'action')}>
		Action Needed <span class="tab-count">{counts.action}</span>
	</button>
	<button type="button" role="tab" aria-selected={tab === 'submitted'} class={['tab-pill', tab === 'submitted' && 'active']} onclick={() => (tab = 'submitted')}>
		Submitted <span class="tab-count">{counts.submitted}</span>
	</button>
	<button type="button" role="tab" aria-selected={tab === 'closing'} class={['tab-pill', tab === 'closing' && 'active']} onclick={() => (tab = 'closing')}>
		Closing Soon <span class="tab-count">{counts.closing}</span>
	</button>
</div>

<div class="table-card">
	<div class="table-toolbar">
		<div class="toolbar-left">
			<div class="inline-search-wrap" style="min-width:260px">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>
				<input class="inline-search" placeholder="Search RFQ No., title, plant..." bind:value={query} />
				{#if query}
					<button type="button" class="search-clear-btn" aria-label="Clear search" onclick={() => (query = '')}>×</button>
				{/if}
			</div>
		</div>
	</div>

	{#if filtered.length === 0}
		<div class="empty-state">
			<div class="empty-state-title">No active {isOpen ? 'open' : 'close'} bidding RFQs</div>
			<p class="empty-state-sub" style="margin-bottom:0">No matching RFQs right now.</p>
		</div>
	{:else}
		<div class="table-scroll">
			<table class="data-table">
				<thead>
					<tr>
						<th>RFQ No.</th>
						<th>Title</th>
						<th>Due Date &amp; Time</th>
						{#if isOpen}
							<th>Lowest Bid (L1)</th>
							<th>Your Bid</th>
							<th>Rank</th>
						{:else}
							<th>My Bid</th>
							<th>Revisions</th>
						{/if}
						<th>Status</th>
						<th style="text-align:right">Action</th>
					</tr>
				</thead>
				<tbody>
					{#each filtered as r (r.code)}
						{@const sub = getSubmissionForRfq(r.code)}
						{@const st = getRfqVendorStatus(r)}
						{@const soon = isClosingSoon(r)}
						{@const l1 = isOpen ? getLowestOpenBid(r) : null}
						{@const myRank = isOpen ? getMyOpenBiddingRank(r) : null}
						<tr>
							<td>
								<button type="button" class="cell-code" onclick={() => goto(`/vendor/rfqs/${r.code}`)}>
									{r.code}
								</button>
								<div class="cell-sub">{r.plant}</div>
							</td>
							<td style="min-width:170px;max-width:250px">
								<div class="cell-primary">{r.title}</div>
								<div class="cell-sub">{r.category}</div>
							</td>
							<td class="tabular">
								<div class="cell-primary" style="font-size:12px">{r.dueDisplay}</div>
								<span class={['countdown-pill', soon && 'soon']} style="margin-top:3px;font-size:10px;padding:2px 7px">
									{getCountdownText(r)}
								</span>
							</td>
							{#if isOpen}
								<td class="tabular" style="font-weight:700;color:var(--green-text)">
									{l1 ? fmtBdtCompact(l1.grandTotal) : 'No bids'}
								</td>
								<td class="tabular" style="font-weight:600">
									{sub ? fmtBdtCompact(sub.grandTotal) : '—'}
								</td>
								<td>
									{#if myRank}
										<span class={['rank-pill', myRank === 1 ? 'r1' : myRank === 2 && 'r2']}>#{myRank}</span>
									{:else}
										<span style="color:var(--text-faint)">—</span>
									{/if}
								</td>
							{:else}
								<td class="tabular" style="font-weight:600">
									{sub ? fmtBdtCompact(sub.grandTotal) : '—'}
								</td>
								<td class="tabular" style="font-weight:700">{sub ? `Rev ${sub.revision}` : '0'}</td>
							{/if}
							<td>
								<span class={['status-badge', st === 'Invited' ? 'status-blue' : badgeClass(st)]}>
									<span class="status-dot"></span>{st}
								</span>
							</td>
							<td style="text-align:right">
								<button
									type="button"
									class={st === 'Submitted' ? 'btn btn-soft-blue btn-xs' : 'btn btn-primary btn-xs'}
									onclick={() => goto(`/vendor/rfqs/${r.code}`)}
								>
									{isOpen ? (sub ? 'Update Bid' : 'Bid Now') : (sub ? 'Edit Quote' : 'Quote Now')}
								</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
