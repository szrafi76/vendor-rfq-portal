<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	onMount(() => goto('/vendor/rfqs', { replaceState: true }));
</script>
