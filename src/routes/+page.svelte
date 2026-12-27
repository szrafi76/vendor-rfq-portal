<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { vendorState } from '$lib/stores/vendor.svelte.js';

	onMount(() => {
		goto(vendorState.isAuthenticated ? '/vendor/dashboard' : '/vendor/login', { replaceState: true });
	});
</script>
