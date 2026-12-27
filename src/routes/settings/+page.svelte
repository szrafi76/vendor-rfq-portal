<script>
	import {
		changeVendorPassword,
		getActiveVendor,
		persistState,
		showToast,
		vendorState
	} from '$lib/stores/vendor.svelte.js';

	const vendor = $derived(getActiveVendor());

	let currentPass = $state('');
	let newPass = $state('');
	let confirmPass = $state('');
	let passError = $state('');
	let passSuccess = $state('');

	const strength = $derived.by(() => {
		let s = 0;
		if (newPass.length >= 8) s += 1;
		if (/[A-Z]/.test(newPass)) s += 1;
		if (/[0-9]/.test(newPass)) s += 1;
		if (/[^A-Za-z0-9]/.test(newPass)) s += 1;
		return s;
	});

	const strengthLabel = $derived(
		!newPass ? '' : strength <= 1 ? 'Weak' : strength <= 2 ? 'Fair' : strength === 3 ? 'Good' : 'Strong'
	);

	function handlePasswordUpdate(e) {
		e.preventDefault();
		passError = '';
		passSuccess = '';
		if (newPass !== confirmPass) {
			passError = 'New password and confirmation do not match.';
			return;
		}
		const res = changeVendorPassword(currentPass, newPass);
		if (!res.ok) {
			passError = res.error;
			return;
		}
		currentPass = '';
		newPass = '';
		confirmPass = '';
		passSuccess = 'Password updated successfully. Use your new password on next sign-in.';
		showToast('Password changed successfully.');
	}

	function savePrefs() {
		persistState();
		showToast('Notification preferences saved.');
	}
</script>

<div class="page-header">
	<div>
		<h1 class="page-title">Account Settings</h1>
	</div>
</div>

<div class="detail-grid">
	<form class="card" onsubmit={handlePasswordUpdate}>
		<h2 class="card-title" style="margin-bottom:4px">Change Password</h2>
		<p class="card-subtitle" style="margin-bottom:18px">Keep your supplier portal account secure for {vendor?.email}.</p>

		{#if passError}
			<div class="info-banner red" style="padding:10px 13px;font-size:12px">
				<span>{passError}</span>
			</div>
		{/if}
		{#if passSuccess}
			<div class="info-banner green" style="padding:10px 13px;font-size:12px">
				<span>{passSuccess}</span>
			</div>
		{/if}

		<div class="form-group" style="margin-bottom:14px">
			<label class="form-label" for="curPass">Current Password</label>
			<input id="curPass" type="password" class="form-input" bind:value={currentPass} required autocomplete="current-password" />
		</div>
		<div class="form-group" style="margin-bottom:14px">
			<label class="form-label" for="newPass">New Password</label>
			<input id="newPass" type="password" class="form-input" bind:value={newPass} required minlength="8" autocomplete="new-password" />
			{#if newPass}
				<div style="display:flex;align-items:center;gap:8px;margin-top:4px">
					<div style="flex:1;height:5px;background:#DCE4E1;border-radius:999px;overflow:hidden">
						<div
							style="height:100%;width:{strength * 25}%;background:{strength <= 1 ? '#EF4444' : strength === 2 ? '#F59E0B' : '#16A34A'};transition:width .2s"
						></div>
					</div>
					<span class="form-hint" style="font-weight:600">{strengthLabel}</span>
				</div>
			{/if}
		</div>
		<div class="form-group" style="margin-bottom:18px">
			<label class="form-label" for="confPass">Confirm New Password</label>
			<input id="confPass" type="password" class="form-input" bind:value={confirmPass} required autocomplete="new-password" />
		</div>

		<button type="submit" class="btn btn-primary">Update Password</button>
	</form>

	<section class="card">
		<h2 class="card-title" style="margin-bottom:4px">Notification Preferences</h2>
		<p class="card-subtitle" style="margin-bottom:12px">Choose how you receive updates about RFQs and deadlines.</p>

		<div class="switch-row">
			<div>
				<div class="switch-title">New RFQ email alerts</div>
				<div class="switch-desc">Receive email when a matching RFQ is published</div>
			</div>
			<label class="toggle">
				<input type="checkbox" bind:checked={vendorState.notifPrefs.newRfqEmail} onchange={savePrefs} />
				<span class="toggle-slider"></span>
			</label>
		</div>

		<div class="switch-row">
			<div>
				<div class="switch-title">In-app RFQ notifications</div>
				<div class="switch-desc">Show badge alerts in the topbar notification bell</div>
			</div>
			<label class="toggle">
				<input type="checkbox" bind:checked={vendorState.notifPrefs.newRfqInApp} onchange={savePrefs} />
				<span class="toggle-slider"></span>
			</label>
		</div>

		<div class="switch-row">
			<div>
				<div class="switch-title">24-hour deadline reminders</div>
				<div class="switch-desc">Alert when an active RFQ closes within 24 hours</div>
			</div>
			<label class="toggle">
				<input type="checkbox" bind:checked={vendorState.notifPrefs.deadlineReminder24h} onchange={savePrefs} />
				<span class="toggle-slider"></span>
			</label>
		</div>

		<div class="switch-row">
			<div>
				<div class="switch-title">Evaluation &amp; award updates</div>
				<div class="switch-desc">Notify when technical review or PO awards complete</div>
			</div>
			<label class="toggle">
				<input type="checkbox" bind:checked={vendorState.notifPrefs.awardAlerts} onchange={savePrefs} />
				<span class="toggle-slider"></span>
			</label>
		</div>
	</section>
</div>
