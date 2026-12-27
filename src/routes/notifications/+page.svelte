<script>
	import { goto } from '$app/navigation';
	import {
		getVendorNotifications,
		markAllNotificationsRead,
		markNotificationRead
	} from '$lib/stores/vendor.svelte.js';

	let filter = $state('all'); // 'all' | 'unread' | 'rfq' | 'deadline' | 'award'

	const vendorNotifs = $derived(getVendorNotifications());
	const items = $derived(
		vendorNotifs.filter((n) => {
			if (filter === 'unread') return n.unread;
			if (filter === 'all') return true;
			return n.category === filter;
		})
	);

	const unreadCount = $derived(vendorNotifs.filter((n) => n.unread).length);

	function openItem(n) {
		markNotificationRead(n.id);
		if (n.rfqCode) goto(`/vendor/rfqs/${n.rfqCode}`);
	}
</script>

<div class="page-header">
	<div>
		<h1 class="page-title">Notifications</h1>
	</div>
	<div class="header-actions">
		<button type="button" class="btn btn-outline btn-sm" disabled={unreadCount === 0} onclick={markAllNotificationsRead}>
			Mark All as Read ({unreadCount})
		</button>
	</div>
</div>

<div class="tab-row">
	{#each [['all', 'All'], ['unread', 'Unread'], ['rfq', 'New RFQs'], ['deadline', 'Deadlines'], ['award', 'Awards']] as [key, label]}
		<button type="button" class={['tab-pill', filter === key && 'active']} onclick={() => (filter = key)}>
			{label}
		</button>
	{/each}
</div>

<div class="card" style="padding:10px">
	{#if items.length === 0}
		<div class="empty-state">
			<div class="empty-state-title">You're all caught up</div>
			<p class="empty-state-sub" style="margin-bottom:0">No notifications match this filter.</p>
		</div>
	{:else}
		{#each items as n (n.id)}
			<div
				style="display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 16px;border-radius:11px;background:{n.unread ? '#F3FAF9' : '#fff'};border-bottom:1px solid var(--border-light)"
			>
				<div style="display:flex;align-items:flex-start;gap:12px;min-width:0">
					<span class={['notif-item-dot', !n.unread && 'read']} style="margin-top:6px"></span>
					<div style="min-width:0">
						<div class="cell-primary" style="font-size:13.5px">{n.title}</div>
						<div class="cell-sub" style="font-size:12px">{n.meta}</div>
					</div>
				</div>
				<div style="display:flex;align-items:center;gap:10px;flex-shrink:0">
					<span style="font-size:11.5px;color:var(--text-faint)">{n.time}</span>
					{#if n.rfqCode}
						<button type="button" class="btn btn-outline btn-xs" onclick={() => openItem(n)}>
							Open {n.rfqCode}
						</button>
					{/if}
				</div>
			</div>
		{/each}
	{/if}
</div>
