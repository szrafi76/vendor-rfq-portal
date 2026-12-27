<script>
	import '$lib/styles/app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { pullPortalAccountsFromBridge, syncWithEprocurement, vendorState } from '$lib/stores/vendor.svelte.js';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import Topbar from '$lib/components/Topbar.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import ToastContainer from '$lib/components/ToastContainer.svelte';

	let { children } = $props();

	const pathname = $derived(page.url.pathname.replace(/\/+$/, '') || '/');
	const isLogin = $derived(pathname === '/vendor/login' || pathname === '/login');

	$effect(() => {
		if (!isLogin && !vendorState.isAuthenticated) {
			goto('/vendor/login', { replaceState: true });
		}
	});

	onMount(() => {
		pullPortalAccountsFromBridge();
		syncWithEprocurement(true);
	});
</script>

{#if isLogin}
	{@render children()}
{:else if vendorState.isAuthenticated}
	<a href="#mainContent" class="skip-link">Skip to main content</a>
	<div
		class={[
			'app-shell',
			vendorState.sidebarCollapsed && 'sidebar-collapsed',
			vendorState.mobileSidebarOpen && 'mobile-sidebar-open'
		]}
	>
		<button
			type="button"
			class="sidebar-backdrop"
			aria-label="Close sidebar"
			onclick={() => (vendorState.mobileSidebarOpen = false)}
		></button>

		<Sidebar {pathname} />

		<div class="main-area">
			<Topbar {pathname} />
			<main class="workspace" id="mainContent" tabindex="-1">
				{@render children()}
			</main>
		</div>
	</div>
{/if}

<Modal />
<ToastContainer />
