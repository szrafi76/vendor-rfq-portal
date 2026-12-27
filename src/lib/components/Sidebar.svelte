<script>
	import { goto } from '$app/navigation';
	import {
		getActiveRfqsByType,
		getActiveVendor,
		getSubmissionsByType,
		logoutVendor,
		showToast,
		vendorState
	} from '$lib/stores/vendor.svelte.js';

	let { pathname = '/vendor/dashboard' } = $props();
	let menuOpen = $state(false);
	let openGroups = $state({
		openBidding: true,
		closeBidding: true
	});

	const vendor = $derived(getActiveVendor());
	const openCount = $derived(getActiveRfqsByType('open').length);
	const openHistoryCount = $derived(getSubmissionsByType('open').length);
	const closeCount = $derived(getActiveRfqsByType('close').length);
	const closeHistoryCount = $derived(getSubmissionsByType('close').length);

	const initials = $derived(
		(vendor?.name || 'VP')
			.split(' ')
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase()
	);

	const contactInitials = $derived(
		(vendor?.contactName || 'VN')
			.split(' ')
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase()
	);

	function go(path) {
		vendorState.mobileSidebarOpen = false;
		menuOpen = false;
		goto(path);
	}

	function toggleGroup(key) {
		openGroups[key] = !openGroups[key];
	}

	function handleLogout() {
		menuOpen = false;
		logoutVendor();
		showToast('Signed out from Vendor Portal.', 'info');
		goto('/vendor/login');
	}

	function onDocClick(e) {
		if (!e.target.closest('.user-menu-wrap')) menuOpen = false;
	}
</script>

<svelte:document onclick={onDocClick} />

<aside class="sidebar" aria-label="Vendor Portal navigation">
	<div class="sidebar-header">
		<a
			href="/vendor/dashboard"
			class="brand"
			onclick={(e) => {
				e.preventDefault();
				go('/vendor/dashboard');
			}}
		>
			<div class="brand-logo" aria-hidden="true">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M12 3L4 7.5l8 4.5 8-4.5L12 3z" />
					<path d="M4 12l8 4.5 8-4.5" />
					<path d="M4 16.5l8 4.5 8-4.5" />
				</svg>
			</div>
			<div class="brand-text">
				<span class="brand-title">Vendor Portal</span>
				<span class="brand-sub">E-Procurement · AVL</span>
			</div>
		</a>
		<button
			type="button"
			class="sidebar-toggle"
			title="Collapse sidebar"
			aria-label="Collapse sidebar"
			onclick={() => (vendorState.sidebarCollapsed = !vendorState.sidebarCollapsed)}
		>
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
				<path d="M15 18l-6-6 6-6" />
			</svg>
		</button>
	</div>

	<div class="vendor-chip-wrap">
		<button type="button" class="vendor-chip-card" onclick={() => go('/profile')}>
			<span class="vendor-avatar">{initials}</span>
			<span class="vendor-meta">
				<span class="vendor-name">{vendor?.name}</span>
				<span class="vendor-code">
					<span class="verified-dot"></span>
					ERP {vendor?.erpCode} · {vendor?.portalStatus}
				</span>
			</span>
		</button>
	</div>

	<nav class="sidebar-nav">
		<div class="nav-group">
			<div class="nav-section-label">Overview</div>
			<button type="button" class={['nav-item', pathname === '/vendor/dashboard' && 'active']} onclick={() => go('/vendor/dashboard')}>
				<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
					<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6.5h-5V21H4a1 1 0 01-1-1v-9.5z" />
				</svg>
				<span class="nav-label">Dashboard</span>
			</button>
		</div>

		<div class="nav-group">
			<div class="nav-section-label">Bidding &amp; Close Bidding</div>

			<!-- 1. Open Bidding Section -->
			<div class={['nav-expandable', openGroups.openBidding && 'open']}>
				<button
					type="button"
					class={['nav-item', pathname.startsWith('/vendor/open-bidding') && 'active']}
					onclick={() => toggleGroup('openBidding')}
				>
					<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
						<path d="M22 12h-4l-3 9L9 3l-3 9H2" />
					</svg>
					<span class="nav-label">Open Bidding</span>
					<span class="nav-badge badge-green">{openCount}</span>
					<svg class="nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
						<path d="M6 9l6 6 6-6" />
					</svg>
				</button>
				<div class="nav-submenu">
					<button
						type="button"
						class={['nav-subitem', pathname === '/vendor/open-bidding' && 'active']}
						onclick={() => go('/vendor/open-bidding')}
					>
						<span>Live Bids</span>
						<span class="sub-count">{openCount}</span>
					</button>
					<button
						type="button"
						class={['nav-subitem', pathname === '/vendor/open-bidding/history' && 'active']}
						onclick={() => go('/vendor/open-bidding/history')}
					>
						<span>Past Quotations</span>
						<span class="sub-count">{openHistoryCount}</span>
					</button>
				</div>
			</div>

			<!-- 2. Close Bidding Section -->
			<div class={['nav-expandable', openGroups.closeBidding && 'open']}>
				<button
					type="button"
					class={['nav-item', pathname.startsWith('/vendor/close-bidding') && 'active']}
					onclick={() => toggleGroup('closeBidding')}
				>
					<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
						<rect x="4" y="11" width="16" height="9" rx="2" />
						<path d="M8 11V7a4 4 0 018 0v4" />
					</svg>
					<span class="nav-label">Close Bidding</span>
					<span class="nav-badge badge-blue">{closeCount}</span>
					<svg class="nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
						<path d="M6 9l6 6 6-6" />
					</svg>
				</button>
				<div class="nav-submenu">
					<button
						type="button"
						class={['nav-subitem', pathname === '/vendor/close-bidding' && 'active']}
						onclick={() => go('/vendor/close-bidding')}
					>
						<span>Sealed Bids</span>
						<span class="sub-count">{closeCount}</span>
					</button>
					<button
						type="button"
						class={['nav-subitem', pathname === '/vendor/close-bidding/history' && 'active']}
						onclick={() => go('/vendor/close-bidding/history')}
					>
						<span>Past Quotations</span>
						<span class="sub-count">{closeHistoryCount}</span>
					</button>
				</div>
			</div>
		</div>

		<div class="nav-group">
			<div class="nav-section-label">Account</div>
			<button type="button" class={['nav-item', pathname.startsWith('/profile') && 'active']} onclick={() => go('/profile')}>
				<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
					<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1" />
				</svg>
				<span class="nav-label">Company Profile</span>
			</button>
			<button type="button" class={['nav-item', pathname.startsWith('/settings') && 'active']} onclick={() => go('/settings')}>
				<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
					<circle cx="12" cy="12" r="3" />
					<path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
				</svg>
				<span class="nav-label">Account Settings</span>
			</button>
		</div>
	</nav>

	<div class="sidebar-footer">
		<div class="user-menu-wrap">
			<button
				type="button"
				class="user-card"
				aria-haspopup="menu"
				aria-expanded={menuOpen}
				onclick={(e) => {
					e.stopPropagation();
					menuOpen = !menuOpen;
				}}
			>
				<span class="user-avatar">
					{contactInitials}
					<span class="status-dot-online"></span>
				</span>
				<span class="user-info">
					<span class="user-name">{vendor?.contactName}</span>
					<span class="user-role">{vendor?.email}</span>
				</span>
				<svg class="user-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M6 9l6 6 6-6" />
				</svg>
			</button>
			<div class={['logout-popover', menuOpen && 'open']} role="menu">
				<button type="button" class="popover-item" role="menuitem" onclick={() => go('/profile')}>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
					<span>Company Profile</span>
				</button>
				<button type="button" class="popover-item" role="menuitem" onclick={() => go('/settings')}>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0110 0v4" /></svg>
					<span>Change Password</span>
				</button>
				<div class="popover-divider"></div>
				<button type="button" class="popover-item danger" role="menuitem" onclick={handleLogout}>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
						<polyline points="16 17 21 12 16 7" />
						<line x1="21" y1="12" x2="9" y2="12" />
					</svg>
					<span>Sign out</span>
				</button>
			</div>
		</div>
	</div>
</aside>
