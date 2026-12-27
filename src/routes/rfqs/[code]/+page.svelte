<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	onMount(() => goto(`/vendor/rfqs/${page.params.code}`, { replaceState: true }));
</script>
