<script>
	import { closeModal, uiState } from '$lib/stores/vendor.svelte.js';

	function onKeydown(e) {
		if (e.key === 'Escape' && uiState.modal) closeModal();
	}
</script>

<svelte:document onkeydown={onKeydown} />

{#if uiState.modal}
	<div
		class="modal-backdrop"
		role="presentation"
		onclick={(e) => {
			if (e.target === e.currentTarget) closeModal();
		}}
	>
		<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
			<div class="modal-header">
				<div>
					<h3 class="modal-title" id="modalTitle">{uiState.modal.title}</h3>
					{#if uiState.modal.subtitle}
						<p class="modal-subtitle">{uiState.modal.subtitle}</p>
					{/if}
				</div>
				<button type="button" class="modal-close" aria-label="Close modal" onclick={closeModal}>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
						<path d="M18 6L6 18M6 6l12 12" />
					</svg>
				</button>
			</div>
			<div class="modal-body">
				{@html uiState.modal.bodyHtml}
			</div>
			<div class="modal-footer">
				{#if uiState.modal.secondaryLabel}
					<button type="button" class="btn btn-outline btn-sm" onclick={closeModal}>
						{uiState.modal.secondaryLabel}
					</button>
				{/if}
				<button
					type="button"
					class="btn btn-primary btn-sm"
					onclick={() => {
						const fn = uiState.modal?.onPrimary;
						closeModal();
						if (fn) fn();
					}}
				>
					{uiState.modal.primaryLabel || 'Done'}
				</button>
			</div>
		</div>
	</div>
{/if}
