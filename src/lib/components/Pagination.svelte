<script>
	let { total = 0, page = 1, pageSize = 10, onPage = () => {}, onPageSize = () => {} } = $props();

	const totalPages = $derived(Math.max(1, Math.ceil(total / pageSize)));
	const startIdx = $derived(total === 0 ? 0 : (page - 1) * pageSize + 1);
	const endIdx = $derived(Math.min(total, page * pageSize));
</script>

<div class="table-footer">
	<span>Showing {startIdx}–{endIdx} of {total}</span>
	<div class="pagination">
		<select
			class="filter-select"
			style="height:28px;font-size:11.5px;padding:0 8px"
			value={pageSize}
			aria-label="Rows per page"
			onchange={(e) => onPageSize(Number(e.target.value))}
		>
			<option value={10}>10</option>
			<option value={20}>20</option>
			<option value={50}>50</option>
		</select>
		<button type="button" class="page-btn" disabled={page <= 1} onclick={() => onPage(page - 1)} aria-label="Previous">‹</button>
		<button type="button" class="page-btn active">{page}</button>
		<button type="button" class="page-btn" disabled={page >= totalPages} onclick={() => onPage(page + 1)} aria-label="Next">›</button>
	</div>
</div>
