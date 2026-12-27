<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		getActiveRfqs,
		getActiveVendor,
		getClosingSoonRfqs,
		getDraftForRfq,
		getRfqVendorStatus,
		getSubmissionForRfq,
		getVendorNotifications,
		getVendorSubmissions,
		markNotificationRead,
		syncWithEprocurement,
		vendorState
	} from '$lib/stores/vendor.svelte.js';
	import { getCountdownText, isClosingSoon } from '$lib/data/eprocRfqBridge.js';
	import { badgeClass } from '$lib/utils/format.js';

	let nowMs = $state(Date.now());

	onMount(() => {
		const timer = setInterval(() => (nowMs = Date.now()), 30000);
		return () => clearInterval(timer);
	});

	const vendor = $derived(getActiveVendor());
	const activeRfqs = $derived(
		[...getActiveRfqs()].sort(
			(a, b) => new Date(a.dueAtIso).getTime() - new Date(b.dueAtIso).getTime()
		)
	);
	const closingSoon = $derived(getClosingSoonRfqs());
	const submissions = $derived(getVendorSubmissions());
	const notifs = $derived(getVendorNotifications());
	const nowDate = $derived(new Date(nowMs));
	const greeting = $derived(
		nowDate.getHours() < 12 ? 'Good morning' : nowDate.getHours() < 17 ? 'Good afternoon' : 'Good evening'
	);
	const dateLabel = $derived(
		nowDate.toLocaleDateString('en-GB', {
			weekday: 'short',
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		})
	);
	const draftCount = $derived(
		activeRfqs.filter((r) => !getSubmissionForRfq(r.code) && Boolean(getDraftForRfq(r.code))).length
	);
	const submittedActiveCount = $derived(
		activeRfqs.filter((r) => Boolean(getSubmissionForRfq(r.code))).length
	);

	const kpis = $derived([
		{
			label: 'Active RFQ Invites',
			value: String(activeRfqs.length).padStart(2, '0'),
			pill: 'Open',
			pillTone: 'blue',
			tone: 'blue',
			foot: 'Invited RFQs',
			href: '/vendor/rfqs'
		},
		{
			label: 'Draft Saved',
			value: String(draftCount).padStart(2, '0'),
			pill: 'Not Submitted',
			pillTone: 'amber',
			tone: 'amber',
			foot: 'Resume before deadline',
			href: '/vendor/rfqs?tab=action'
		},
		{
			label: 'Submitted Quotes',
			value: String(submittedActiveCount).padStart(2, '0'),
			pill: `${submissions.length} Total`,
			pillTone: 'green',
			tone: 'green',
			foot: 'Unlimited edits until closing',
			href: '/vendor/rfqs?tab=submitted'
		},
		{
			label: 'Closing Soon',
			value: String(closingSoon.length).padStart(2, '0'),
			pill: 'Next 48 Hours',
			pillTone: closingSoon.length ? 'amber' : 'green',
			tone: 'cyan',
			foot: closingSoon.length ? `Urgent: ${closingSoon[0].code}` : 'No urgent closings',
			href: '/vendor/rfqs?tab=closing'
		}
	]);

	function notifTag(cat) {
		if (cat === 'award') return ['Award', 'status-green'];
		if (cat === 'regret') return ['Regret', 'status-red'];
		if (cat === 'cancel') return ['Canceled', 'status-red'];
		if (cat === 'due-change') return ['Due Changed', 'status-amber'];
		if (cat === 'deadline') return ['Reminder', 'status-amber'];
		return ['New Invite', 'status-blue'];
	}
</script>

<div class="page-header">
	<div>
		<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
			<h1 class="page-title">{greeting}, {vendor?.contactName?.split(' ')[0]}</h1>
			<span class="date-chip">{dateLabel}</span>
		</div>
	</div>
	<div class="header-actions">
		<button type="button" class="btn btn-outline btn-sm" onclick={() => goto('/vendor/history')}>
			Past Quotations
		</button>
		<button type="button" class="btn btn-primary btn-sm" onclick={() => goto('/vendor/rfqs')}>
			Open / Invited RFQs ({activeRfqs.length})
		</button>
	</div>
</div>

<section class="kpi-grid" aria-label="Vendor Dashboard KPIs">
	{#each kpis as k (k.label)}
		<button type="button" class="kpi-card" onclick={() => goto(k.href)}>
			<div class="kpi-top">
				<span class="kpi-icon {k.tone}">
					{#if k.tone === 'blue'}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6M8 13h8" /></svg>
					{:else if k.tone === 'amber'}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4L16.5 3.5z" /></svg>
					{:else if k.tone === 'green'}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg>
					{:else}
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
					{/if}
				</span>
				<span class="kpi-label">{k.label}</span>
			</div>
			<div class="kpi-metrics">
				<div class="kpi-value-row">
					<span class="kpi-value">{k.value}</span>
					<span class="kpi-pill {k.pillTone}">{k.pill}</span>
				</div>
				<span class="kpi-foot">{k.foot}</span>
			</div>
		</button>
	{/each}
</section>

<div class="dash-grid">
	<div class="dash-col">
		<section class="card">
			<div class="card-header">
				<div>
					<h2 class="card-title">Upcoming Deadlines</h2>
				</div>
				<button type="button" class="text-link" onclick={() => goto('/vendor/rfqs')}>View all →</button>
			</div>

			{#if activeRfqs.length === 0}
				<div class="empty-state" style="padding:28px 16px">
					<div class="empty-state-title">No open RFQ invites</div>
					<p class="empty-state-sub" style="margin:0">New RFQs floated to {vendor?.email} will appear here automatically.</p>
				</div>
			{:else}
				<div class="deadline-list">
					{#each activeRfqs as r (r.code)}
						{@const st = getRfqVendorStatus(r)}
						{@const sub = getSubmissionForRfq(r.code)}
						{@const soon = isClosingSoon(r)}
						<div class={['deadline-item', soon && 'urgent']}>
							<div style="min-width:0">
								<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
									<span class="cell-code">{r.code}</span>
									<span class={['status-badge', badgeClass(st)]}>{st}{sub ? ` · Rev ${sub.revision}` : ''}</span>
									<span class={['countdown-pill', soon && 'soon']}>{getCountdownText(r, nowMs)}</span>
								</div>
								<div class="deadline-title">{r.title}</div>
								<p class="deadline-sub">
									{r.plant} • {r.category} • Due <strong>{r.dueDisplay}</strong>
								</p>
							</div>
							<button
								type="button"
								class={st === 'Submitted' ? 'btn btn-soft-blue btn-xs' : 'btn btn-primary btn-xs'}
								onclick={() => goto(`/vendor/rfqs/${r.code}`)}
							>
								{st === 'Submitted' ? 'Edit Quote' : st === 'Draft' ? 'Continue Draft' : 'Quote Now'}
							</button>
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</div>

	<div class="dash-col">
		<section class="card">
			<div class="card-header">
				<div>
					<h2 class="card-title">Recent Notifications</h2>
					<p class="card-subtitle">Invites, due-date changes, reminders &amp; awards</p>
				</div>
				<div style="display:flex;align-items:center;gap:8px">
					<span class="pill-count">{notifs.filter((n) => n.unread).length} unread</span>
					<button type="button" class="text-link" onclick={() => goto('/notifications')}>View all →</button>
				</div>
			</div>

			<div style="display:flex;flex-direction:column;gap:8px">
				{#each notifs.slice(0, 5) as n (n.id)}
					{@const [lbl, cls] = notifTag(n.category)}
					<button
						type="button"
						class="notif-item"
						style="border:1px solid var(--border-light);background:{n.unread ? '#F3FAF9' : '#fff'};padding:10px 12px"
						onclick={() => {
							markNotificationRead(n.id);
							goto(n.rfqCode ? `/vendor/rfqs/${n.rfqCode}` : '/notifications');
						}}
					>
						<div style="width:100%">
							<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:3px">
								<span class={['status-badge', cls]} style="font-size:10px;padding:2px 8px">{lbl}</span>
								<span style="font-size:10.5px;color:var(--text-faint)">{n.time}</span>
							</div>
							<div class="notif-item-title">{n.title}</div>
							<div class="notif-item-meta">{n.meta}</div>
						</div>
					</button>
				{/each}
			</div>
		</section>

		<section class="card sync-card">
			<div class="sync-main">
				<div>
					<div class="sync-status-row">
						<span class={['pulse-dot', vendorState.syncing && 'syncing']}></span>
						<span class="sync-title">E-Procurement Sync</span>
					</div>
					<p class="sync-sub">Last synced {vendorState.lastSyncTime}</p>
				</div>
				<button type="button" class="btn btn-outline btn-xs" onclick={() => syncWithEprocurement(false)}>
					Sync
				</button>
			</div>
		</section>
	</div>
</div>
