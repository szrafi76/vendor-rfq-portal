<script>
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		getActiveVendor,
		getInvitedRfqs,
		getRfqVendorStatus,
		getSubmissionForRfq,
		showToast,
		syncWithEprocurement,
		vendorState
	} from '$lib/stores/vendor.svelte.js';
	import { getCountdownText, isClosingSoon, isDeadlinePassed } from '$lib/data/eprocRfqBridge.js';
	import { badgeClass, exportCsv } from '$lib/utils/format.js';

	let tab = $state('all'); // 'all' | 'action' | 'submitted' | 'closing'
	let query = $state('');
	let plantFilter = $state('All');

	$effect(() => {
		const t = page.url.searchParams.get('tab');
		if (t && ['all', 'action', 'submitted', 'closing'].includes(t)) tab = t;
	});

	const vendor = $derived(getActiveVendor());
	const invitedAll = $derived(getInvitedRfqs());
	const openRfqs = $derived(invitedAll.filter((r) => !isDeadlinePassed(r) || r.bucket === 'active'));

	const plants = $derived([...new Set(openRfqs.map((r) => r.plant))]);

	const counts = $derived({
		all: openRfqs.length,
		action: openRfqs.filter((r) => ['Invited', 'Draft'].includes(getRfqVendorStatus(r))).length,
		submitted: openRfqs.filter((r) => getRfqVendorStatus(r) === 'Submitted').length,
		closing: openRfqs.filter((r) => isClosingSoon(r)).length
	});

	const filtered = $derived(
		openRfqs.filter((r) => {
			const st = getRfqVendorStatus(r);
			if (tab === 'action' && !['Invited', 'Draft'].includes(st)) return false;
			if (tab === 'submitted' && st !== 'Submitted') return false;
			if (tab === 'closing' && !isClosingSoon(r)) return false;
			if (plantFilter !== 'All' && r.plant !== plantFilter) return false;
			const q = query.trim().toLowerCase();
			if (!q) return true;
			return `${r.code} ${r.title} ${r.plant} ${r.category} ${st}`.toLowerCase().includes(q);
		})
	);

	function actionLabel(st) {
		if (st === 'Closed') return 'View Quote';
		if (st === 'Submitted') return 'Edit Quote';
		if (st === 'Draft') return 'Edit Quote';
		return 'Quote Now';
	}

	function handleExport() {
		exportCsv('invited-rfqs.csv', [
			['RFQ No.', 'Title', 'Plant / Category', 'Floated Date', 'Due Date & Time', 'Revisions', 'Status'],
			...filtered.map((r) => {
				const sub = getSubmissionForRfq(r.code);
				return [r.code, r.title, `${r.plant} / ${r.category}`, r.floatedDate, r.dueDisplay, sub?.revision || 0, getRfqVendorStatus(r)];
			})
		]);
		showToast('Exported invited-rfqs.csv', 'info');
	}
</script>

<div class="page-header">
	<div>
		<h1 class="page-title">Open / Invited RFQs</h1>
	</div>
	<div class="header-actions">
		<button type="button" class="btn btn-outline btn-sm" disabled={vendorState.syncing} onclick={() => syncWithEprocurement(false)}>
			{vendorState.syncing ? 'Syncing...' : 'Sync E-Procurement'}
		</button>
		<button type="button" class="btn btn-soft-blue btn-sm" onclick={handleExport}>Export CSV</button>
	</div>
</div>

<div class="tab-row" role="tablist" aria-label="Filter invited RFQs">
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
				<input class="inline-search" aria-label="Search invited RFQs" placeholder="Search RFQ No., title, plant..." bind:value={query} />
				{#if query}
					<button type="button" class="search-clear-btn" aria-label="Clear search" onclick={() => (query = '')}>×</button>
				{/if}
			</div>
			<select class="filter-select" bind:value={plantFilter} aria-label="Filter by plant">
				<option value="All">All Plants</option>
				{#each plants as p}<option value={p}>{p}</option>{/each}
			</select>
			{#if query || plantFilter !== 'All' || tab !== 'all'}
				<button
					type="button"
					class="text-link"
					onclick={() => {
						query = '';
						plantFilter = 'All';
						tab = 'all';
					}}
				>
					Reset filters
				</button>
			{/if}
		</div>
	</div>

	{#if filtered.length === 0}
		<div class="empty-state">
			<div class="empty-state-title">No RFQs match this view</div>
			<p class="empty-state-sub" style="margin-bottom:0">No matching RFQs found.</p>
		</div>
	{:else}
		<div class="table-scroll">
			<table class="data-table">
				<thead>
					<tr>
						<th>RFQ No.</th>
						<th>Title</th>
						<th>Plant / Category</th>
						<th>Floated Date</th>
						<th>Due Date &amp; Time</th>
						<th>Revisions</th>
						<th>Status</th>
						<th style="text-align:right">Action</th>
					</tr>
				</thead>
				<tbody>
					{#each filtered as r (r.code)}
						{@const sub = getSubmissionForRfq(r.code)}
						{@const st = getRfqVendorStatus(r)}
						{@const soon = isClosingSoon(r)}
						<tr>
							<td>
								<button type="button" class="cell-code" onclick={() => goto(`/vendor/rfqs/${r.code}`)}>
									{r.code}
								</button>
							</td>
							<td style="min-width:170px;max-width:240px">
								<div class="cell-primary">{r.title}</div>
								<div class="cell-sub">{r.method}</div>
							</td>
							<td>
								<div class="cell-primary" style="font-size:12px">{r.plant}</div>
								<div class="cell-sub">{r.category}</div>
							</td>
							<td class="tabular" style="font-size:12px">{r.floatedDate}</td>
							<td class="tabular">
								<div class="cell-primary" style="font-size:12px">{r.dueDisplay}</div>
								<span class={['countdown-pill', soon && 'soon', st === 'Closed' && 'closed']} style="margin-top:3px;font-size:10px;padding:2px 7px">
									{getCountdownText(r)}
								</span>
							</td>
							<td class="tabular" style="font-weight:700;text-align:center">
								{sub ? `Rev ${sub.revision}` : '0'}
							</td>
							<td>
								<span class={['status-badge', st === 'Invited' ? 'status-blue' : badgeClass(st)]}>
									<span class="status-dot"></span>{st}
								</span>
							</td>
							<td style="text-align:right">
								<button
									type="button"
									class={st === 'Closed' ? 'btn btn-outline btn-xs' : st === 'Submitted' ? 'btn btn-soft-blue btn-xs' : 'btn btn-primary btn-xs'}
									onclick={() => goto(`/vendor/rfqs/${r.code}`)}
								>
									{actionLabel(st)}
								</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
