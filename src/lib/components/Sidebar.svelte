<script>
	import { goto } from '$app/navigation';
	import {
		getActiveRfqs,
		getActiveVendor,
		getVendorSubmissions,
		logoutVendor,
		showToast,
		vendorState
	} from '$lib/stores/vendor.svelte.js';

	let { pathname = '/vendor/dashboard' } = $props();
	let menuOpen = $state(false);

	const vendor = $derived(getActiveVendor());
	const activeCount = $derived(getActiveRfqs().length);
	const historyCount = $derived(getVendorSubmissions().length);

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

	function isActive(target) {
		if (target === '/vendor/dashboard') return pathname === '/vendor/dashboard';
		if (target === '/vendor/rfqs') return pathname === '/vendor/rfqs' || pathname.startsWith('/vendor/rfqs/');
		if (target === '/vendor/history') return pathname === '/vendor/history';
		return pathname.startsWith(target);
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
			<button type="button" class="nav-item" class:active={isActive('/vendor/dashboard')} onclick={() => go('/vendor/dashboard')}>
				<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
					<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6.5h-5V21H4a1 1 0 01-1-1v-9.5z" />
				</svg>
				<span class="nav-label">Dashboard</span>
			</button>
		</div>

		<div class="nav-group">
			<div class="nav-section-label">RFQs &amp; Quotations</div>
			<button type="button" class="nav-item" class:active={isActive('/vendor/rfqs')} onclick={() => go('/vendor/rfqs')}>
				<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
					<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
					<path d="M14 2v6h6M8 13h8M8 17h5" />
				</svg>
				<span class="nav-label">Open / Invited RFQs</span>
				<span class="nav-badge badge-green">{activeCount}</span>
			</button>
			<button type="button" class="nav-item" class:active={isActive('/vendor/history')} onclick={() => go('/vendor/history')}>
				<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
					<path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" />
					<path d="M3 3v5h5M12 7v5l4 2" />
				</svg>
				<span class="nav-label">Past Quotations</span>
				<span class="nav-badge badge-blue">{historyCount}</span>
			</button>
		</div>

		<div class="nav-group">
			<div class="nav-section-label">Account</div>
			<button type="button" class="nav-item" class:active={isActive('/profile')} onclick={() => go('/profile')}>
				<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
					<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1" />
				</svg>
				<span class="nav-label">Company Profile</span>
			</button>
			<button type="button" class="nav-item" class:active={isActive('/settings')} onclick={() => go('/settings')}>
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
			<div class="logout-popover" class:open={menuOpen} role="menu">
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
