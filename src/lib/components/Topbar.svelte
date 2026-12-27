<script>
	import { goto } from '$app/navigation';
	import {
		getInvitedRfqs,
		getVendorNotifications,
		markAllNotificationsRead,
		markNotificationRead,
		syncWithEprocurement,
		vendorState
	} from '$lib/stores/vendor.svelte.js';

	let { pathname = '/vendor/dashboard' } = $props();
	let searchQuery = $state('');
	let searchInputEl = $state(null);
	let notifOpen = $state(false);

	const crumb = $derived.by(() => {
		if (pathname === '/vendor/dashboard') return ['Vendor Portal', 'Dashboard'];
		if (pathname === '/vendor/open-bidding') return ['Open Bidding', 'Live Bids'];
		if (pathname === '/vendor/open-bidding/history') return ['Open Bidding', 'Past Quotations'];
		if (pathname === '/vendor/close-bidding') return ['Close Bidding', 'Sealed RFQs'];
		if (pathname === '/vendor/close-bidding/history') return ['Close Bidding', 'Past Quotations'];
		if (pathname === '/vendor/rfqs') return ['Bidding & Close Bidding', 'All RFQs'];
		if (pathname.startsWith('/vendor/rfqs/')) return ['Bidding', pathname.split('/')[3]?.toUpperCase() || 'Quotation'];
		if (pathname === '/vendor/history') return ['Bidding & Close Bidding', 'Past Quotations'];
		if (pathname === '/notifications') return ['Overview', 'Notifications'];
		if (pathname === '/profile') return ['Account', 'Company Profile'];
		if (pathname === '/settings') return ['Account', 'Settings'];
		return ['Vendor Portal', 'Overview'];
	});

	const vendorNotifs = $derived(getVendorNotifications());
	const unreadCount = $derived(vendorNotifs.filter((n) => n.unread).length);

	const searchHits = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return [];
		return getInvitedRfqs()
			.filter((r) => `${r.code} ${r.title} ${r.plant} ${r.category}`.toLowerCase().includes(q))
			.slice(0, 7);
	});

	function openHit(code) {
		searchQuery = '';
		goto(`/vendor/rfqs/${code}`);
	}

	function openNotif(n) {
		markNotificationRead(n.id);
		notifOpen = false;
		if (n.rfqCode) goto(`/vendor/rfqs/${n.rfqCode}`);
		else goto('/notifications');
	}

	function onKeydown(e) {
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			searchInputEl?.focus();
		}
		if (e.key === 'Escape') {
			notifOpen = false;
			searchQuery = '';
		}
	}

	function onDocClick(e) {
		if (!e.target.closest('.notif-wrap')) notifOpen = false;
		if (!e.target.closest('.search-wrap')) searchQuery = '';
	}
</script>

<svelte:document onclick={onDocClick} onkeydown={onKeydown} />

<header class="topbar">
	<div class="topbar-left">
		<button
			type="button"
			class="mobile-menu-btn"
			aria-label="Open menu"
			onclick={() => (vendorState.mobileSidebarOpen = true)}
		>
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
				<path d="M3 12h18M3 6h18M3 18h18" />
			</svg>
		</button>

		<div class="breadcrumb">
			{#each crumb as c, i}
				{#if i === crumb.length - 1}
					<span class="breadcrumb-current">{c}</span>
				{:else}
					<span class="breadcrumb-parent">{c}</span>
					<span class="breadcrumb-sep">/</span>
				{/if}
			{/each}
		</div>

		<button
			type="button"
			class="erp-pill"
			title="Click to sync latest invited RFQs & portal status from E-Procurement"
			onclick={() => syncWithEprocurement(false)}
		>
			<span class="pulse-dot" class:syncing={vendorState.syncing}></span>
			<span>{vendorState.syncing ? 'Syncing...' : `E-Proc Synced • ${vendorState.lastSyncTime}`}</span>
		</button>
	</div>

	<div class="topbar-right">
		<div class="search-wrap">
			<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
				<circle cx="11" cy="11" r="8" />
				<path d="M21 21l-4.35-4.35" />
			</svg>
			<input
				type="text"
				class="search-input"
				placeholder="Search invited RFQ..."
				autocomplete="off"
				bind:this={searchInputEl}
				bind:value={searchQuery}
			/>
			<span class="search-kbd">Ctrl K</span>
			{#if searchQuery.trim()}
				<div class="search-results">
					{#if searchHits.length > 0}
						{#each searchHits as r (r.code)}
							<button type="button" class="search-result-item" onclick={() => openHit(r.code)}>
								<div>
									<div class="search-result-title">{r.code} · {r.title}</div>
									<div class="search-result-sub">{r.plant} · Due {r.dueDisplay}</div>
								</div>
								<span>›</span>
							</button>
						{/each}
					{:else}
						<div class="search-empty">No matching invited RFQs.</div>
					{/if}
				</div>
			{/if}
		</div>

		<div class="notif-wrap">
			<button
				type="button"
				class="icon-btn"
				aria-label="Notifications"
				onclick={(e) => {
					e.stopPropagation();
					notifOpen = !notifOpen;
				}}
			>
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
					<path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
					<path d="M13.73 21a2 2 0 01-3.46 0" />
				</svg>
				{#if unreadCount > 0}
					<span class="notif-count-badge">{unreadCount}</span>
				{/if}
			</button>

			<div class="dropdown-menu" class:open={notifOpen}>
				<div class="notif-menu-header">
					<span class="notif-menu-title">Notifications</span>
					{#if unreadCount > 0}
						<button type="button" class="text-link" style="font-size:11px" onclick={markAllNotificationsRead}>
							Mark all read
						</button>
					{/if}
				</div>
				{#each vendorNotifs.slice(0, 5) as n (n.id)}
					<button type="button" class="notif-item" onclick={() => openNotif(n)}>
						<span class="notif-item-dot" class:read={!n.unread}></span>
						<div>
							<div class="notif-item-title">{n.title}</div>
							<div class="notif-item-meta">{n.meta}</div>
						</div>
					</button>
				{/each}
				<button
					type="button"
					class="notif-footer-link"
					onclick={() => {
						notifOpen = false;
						goto('/notifications');
					}}
				>
					View all updates →
				</button>
			</div>
		</div>
	</div>
</header>
