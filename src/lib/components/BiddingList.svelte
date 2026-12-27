<script>
	import { goto } from '$app/navigation';
	import {
		getActiveRfqsByType,
		getLowestOpenBid,
		getMyOpenBiddingLineRank,
		getMyOpenBiddingRank,
		getOpenBiddingLeadingSummary,
		getOpenBiddingLineRanking,
		getRfqVendorStatus,
		getSubmissionForRfq,
		showToast,
		syncWithEprocurement,
		vendorState
	} from '$lib/stores/vendor.svelte.js';
	import { getCountdownText, isClosingSoon } from '$lib/data/eprocRfqBridge.js';
	import { badgeClass, exportCsv, fmtBdtCompact, fmtInt, fmtMoney } from '$lib/utils/format.js';

	let { type = 'open' } = $props(); // 'open' | 'close'

	let tab = $state('all'); // 'all' | 'action' | 'submitted' | 'closing'
	let query = $state('');
	let expandedMap = $state({});

	function toggleExpand(code) {
		expandedMap = { ...expandedMap, [code]: !expandedMap[code] };
	}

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
			const itemsText = (r.items || []).map((i) => `${i.code} ${i.name}`).join(' ');
			return `${r.code} ${r.title} ${r.plant} ${r.category} ${st} ${itemsText}`.toLowerCase().includes(q);
		})
	);

	function getQuotedLineCount(sub, rfq) {
		if (!sub) return 0;
		const total = rfq.items?.length || 1;
		const active = (sub.items || []).filter((x) => x.participating !== false && (Number(x.unitPrice) || 0) > 0).length;
		return Math.min(total, active);
	}

	function handleExport() {
		const header = isOpen
			? ['RFQ No.', 'Title', 'Products', 'Plant', 'Due Date', 'Lowest Bid (L1)', 'Your Rank', 'Status']
			: ['RFQ No.', 'Title', 'Products', 'Plant', 'Due Date', 'Quoted Lines', 'Revisions', 'Status'];
		const rows = filtered.map((r) => {
			const st = getRfqVendorStatus(r);
			const totalLines = r.items?.length || 1;
			if (isOpen) {
				const l1 = getLowestOpenBid(r);
				const rk = getMyOpenBiddingRank(r);
				return [r.code, r.title, totalLines, r.plant, r.dueDisplay, l1 ? l1.grandTotal : '—', rk ? `#${rk}` : '—', st];
			}
			const sub = getSubmissionForRfq(r.code);
			return [r.code, r.title, totalLines, r.plant, r.dueDisplay, `${getQuotedLineCount(sub, r)}/${totalLines}`, sub?.revision || 0, st];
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
				<input class="inline-search" placeholder="Search RFQ No., product, plant..." bind:value={query} />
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
						<th>Title &amp; Products</th>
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
						{@const items = r.items || []}
						{@const isMulti = items.length > 1}
						{@const isExp = Boolean(expandedMap[r.code])}
						{@const l1 = isOpen ? getLowestOpenBid(r) : null}
						{@const myRank = isOpen ? getMyOpenBiddingRank(r) : null}
						{@const leadSum = isOpen && isMulti ? getOpenBiddingLeadingSummary(r) : null}
						{@const quotedCnt = getQuotedLineCount(sub, r)}
						<tr>
							<td>
								<button type="button" class="cell-code" onclick={() => goto(`/vendor/rfqs/${r.code}`)}>
									{r.code}
								</button>
								<div class="cell-sub">{r.plant}</div>
							</td>
							<td style="min-width:210px;max-width:290px">
								<div class="cell-primary">{r.title}</div>
								<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px">
									<span class="cell-sub" style="margin:0">{r.category}</span>
									{#if isMulti}
										<button
											type="button"
											class={['mp-count-pill', isExp && 'open']}
											onclick={() => toggleExpand(r.code)}
										>
											{items.length} products {isExp ? '▴' : '▾'}
										</button>
									{:else}
										<span class="mp-single-tag">1 product</span>
									{/if}
								</div>
							</td>
							<td class="tabular">
								<div class="cell-primary" style="font-size:12px">{r.dueDisplay}</div>
								<span class={['countdown-pill', soon && 'soon']} style="margin-top:3px;font-size:10px;padding:2px 7px">
									{getCountdownText(r)}
								</span>
							</td>
							{#if isOpen}
								<td class="tabular" style="font-weight:700;color:var(--green-text)">
									<div>{l1 ? fmtBdtCompact(l1.grandTotal) : 'No bids'}</div>
									{#if isMulti}
										<div class="cell-sub" style="font-weight:500">Package L1</div>
									{/if}
								</td>
								<td class="tabular" style="font-weight:600">
									<div>{sub ? fmtBdtCompact(sub.grandTotal) : '—'}</div>
									{#if sub && isMulti}
										<div class="cell-sub">{quotedCnt}/{items.length} quoted</div>
									{/if}
								</td>
								<td>
									{#if isMulti && leadSum && leadSum.participatingCount > 0}
										<div style="display:flex;flex-direction:column;gap:3px;align-items:flex-start">
											<span class={['rank-pill', leadSum.leadingCount > 0 ? 'r1' : 'r2']}>
												Leading {leadSum.leadingCount}/{items.length}
											</span>
											{#if myRank}
												<span class="cell-sub" style="margin:0">Pkg #{myRank}</span>
											{/if}
										</div>
									{:else if myRank}
										<span class={['rank-pill', myRank === 1 ? 'r1' : myRank === 2 && 'r2']}>#{myRank}</span>
									{:else}
										<span style="color:var(--text-faint)">—</span>
									{/if}
								</td>
							{:else}
								<td class="tabular" style="font-weight:600">
									<div>{sub ? fmtBdtCompact(sub.grandTotal) : '—'}</div>
									{#if sub && isMulti}
										<div class="cell-sub">{quotedCnt}/{items.length} quoted</div>
									{/if}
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

						{#if isMulti && isExp}
							<tr class="mp-expand-row">
								<td colspan="8" style="padding:0">
									<div class="mp-expand-box">
										<table class="mp-mini-table">
											<thead>
												<tr>
													<th>#</th>
													<th>Product Line</th>
													<th>Qty</th>
													{#if isOpen}
														<th>L1 Rate</th>
														<th>Your Rate</th>
														<th>Line Rank</th>
													{:else}
														<th>My Rate</th>
														<th>Status</th>
													{/if}
													<th style="text-align:right">Action</th>
												</tr>
											</thead>
											<tbody>
												{#each items as it, idx (it.id)}
													{@const myItem = sub?.items?.find((x) => String(x.id) === String(it.id))}
													{@const skipped = myItem && myItem.participating === false}
													{@const lineBoard = isOpen ? getOpenBiddingLineRanking(r, it.id) : []}
													{@const lineL1 = lineBoard[0] || null}
													{@const lineRank = isOpen ? getMyOpenBiddingLineRank(r, it.id) : null}
													<tr>
														<td class="tabular" style="color:var(--text-muted);font-weight:700">{idx + 1}</td>
														<td>
															<div style="font-weight:600;color:var(--text-primary)">{it.name}</div>
															<div style="font-size:10.5px;color:var(--text-muted)">Code {it.code} · Need by {it.needBy}</div>
														</td>
														<td class="tabular">{fmtInt(it.qty)} {it.unit}</td>
														{#if isOpen}
															<td class="tabular" style="font-weight:700;color:var(--green-text)">
																{lineL1 ? `BDT ${fmtMoney(lineL1.unitPrice)}` : '—'}
															</td>
															<td class="tabular" style="font-weight:600">
																{#if skipped}
																	<span class="mp-nobid-tag">No Bid</span>
																{:else if myItem?.unitPrice > 0}
																	BDT {fmtMoney(myItem.unitPrice)}
																{:else}
																	—
																{/if}
															</td>
															<td>
																{#if skipped}
																	<span class="mp-nobid-tag">Skipped</span>
																{:else if lineRank}
																	<span class={['rank-pill', lineRank === 1 ? 'r1' : lineRank === 2 && 'r2']}>#{lineRank}</span>
																{:else}
																	<span style="color:var(--text-faint)">—</span>
																{/if}
															</td>
														{:else}
															<td class="tabular" style="font-weight:600">
																{#if skipped}
																	<span class="mp-nobid-tag">No Bid</span>
																{:else if myItem?.unitPrice > 0}
																	BDT {fmtMoney(myItem.unitPrice)}
																{:else}
																	—
																{/if}
															</td>
															<td>
																{#if skipped}
																	<span class="mp-nobid-tag">No Bid</span>
																{:else if myItem?.unitPrice > 0}
																	<span class="status-badge status-green" style="font-size:10px;padding:2px 7px">Quoted</span>
																{:else}
																	<span class="status-badge status-slate" style="font-size:10px;padding:2px 7px">Pending</span>
																{/if}
															</td>
														{/if}
														<td style="text-align:right">
															<button
																type="button"
																class="btn btn-outline btn-xs"
																onclick={() => goto(`/vendor/rfqs/${r.code}?item=${it.id}`)}
															>
																{isOpen ? 'Bid Line' : 'Quote Line'}
															</button>
														</td>
													</tr>
												{/each}
											</tbody>
										</table>
									</div>
								</td>
							</tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
