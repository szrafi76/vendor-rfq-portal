<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		authenticateVendor,
		completeFirstLoginPasswordChange,
		pullPortalAccountsFromBridge,
		showToast,
		vendorState
	} from '$lib/stores/vendor.svelte.js';

	let mode = $state('login'); // 'login' | 'force-change' | 'forgot' | 'sent'
	let email = $state('');
	let password = $state('');
	let showPass = $state(false);
	let remember = $state(true);
	let errorMsg = $state('');
	let errorBoxEl = $state(null);

	// Security CAPTCHA (FRS §5.1.1)
	let captchaCode = $state('');
	let captchaInput = $state('');

	// First-login forced password change
	let newPass = $state('');
	let confirmPass = $state('');
	let changeError = $state('');

	// Forgot password
	let resetEmail = $state('');
	let resetChannel = $state('both');
	let resetError = $state('');

	function generateCaptcha() {
		const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
		let out = '';
		for (let i = 0; i < 6; i++) {
			out += chars[Math.floor(Math.random() * chars.length)];
		}
		captchaCode = out;
		captchaInput = '';
	}

	function focusError() {
		setTimeout(() => errorBoxEl?.focus(), 20);
	}

	onMount(() => {
		generateCaptcha();
		pullPortalAccountsFromBridge();
	});

	const strength = $derived.by(() => {
		let s = 0;
		if (newPass.length >= 8) s += 1;
		if (/[A-Z]/.test(newPass)) s += 1;
		if (/[0-9]/.test(newPass)) s += 1;
		if (/[^A-Za-z0-9]/.test(newPass)) s += 1;
		return s;
	});

	function handleLogin(e) {
		e.preventDefault();
		errorMsg = '';

		// Temporary quick demo access: clicking Sign in with blank fields logs into default vendor
		if (!email.trim() && !password.trim()) {
			const fallback =
				vendorState.accounts.find((a) => a.portalStatus === 'Active') || vendorState.accounts[0];
			if (fallback) {
				vendorState.activeVendorEmail = fallback.email;
				vendorState.isAuthenticated = true;
				showToast(`Signed in as ${fallback.name}`);
				goto('/vendor/dashboard');
				return;
			}
		}

		if (captchaInput.trim() && captchaInput.trim().toUpperCase() !== captchaCode) {
			errorMsg = 'Invalid security code. Please enter the exact characters shown.';
			generateCaptcha();
			focusError();
			return;
		}

		const res = authenticateVendor(email, password);
		if (!res.ok) {
			errorMsg = res.error;
			generateCaptcha();
			focusError();
			return;
		}

		if (res.requiresPasswordChange) {
			newPass = '';
			confirmPass = '';
			changeError = '';
			mode = 'force-change';
			return;
		}

		showToast(`Signed in as ${res.vendor.name}`);
		goto('/vendor/dashboard');
	}

	function handleForcePasswordChange(e) {
		e.preventDefault();
		changeError = '';
		if (newPass !== confirmPass) {
			changeError = 'Passwords do not match.';
			return;
		}
		if (strength < 2) {
			changeError = 'Use at least 8 characters with letters and numbers.';
			return;
		}
		const res = completeFirstLoginPasswordChange(email, newPass);
		if (!res.ok) {
			changeError = res.error;
			return;
		}
		showToast('Password updated.');
		goto('/vendor/dashboard');
	}

	function handleReset(e) {
		e.preventDefault();
		resetError = '';
		const em = resetEmail.trim().toLowerCase();
		if (!em || !em.includes('@')) {
			resetError = 'Enter a valid email address.';
			return;
		}
		const exists = vendorState.accounts.some((a) => a.email.toLowerCase() === em);
		if (!exists) {
			resetError = 'No account found for this email.';
			return;
		}
		mode = 'sent';
	}
</script>

<div class="gp-page">
	<!-- Soft atmospheric circles matching reference -->
	<div class="gp-orb gp-orb-1" aria-hidden="true"></div>
	<div class="gp-orb gp-orb-2" aria-hidden="true"></div>

	<!-- Top Header -->
	<header class="gp-header">
		<div class="gp-brand">
			<div class="gp-brand-icon" aria-hidden="true">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
					<path d="M12 3L4 7.5l8 4.5 8-4.5L12 3z" />
					<path d="M4 12l8 4.5 8-4.5" />
					<path d="M4 16.5l8 4.5 8-4.5" />
				</svg>
			</div>
			<div class="gp-brand-text">
				<span class="gp-brand-name"><strong>Vendor</strong>Portal</span>
				<span class="gp-brand-sub">Supplier Services</span>
			</div>
		</div>

		<div class="gp-status-pill" aria-label="System operational">
			<span class="gp-status-dot"></span>
			<span>System Operational</span>
		</div>
	</header>

	<!-- Main Hero Stage -->
	<main class="gp-main">
		<!-- Left Column -->
		<section class="gp-hero">
			<div class="gp-badge">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
					<path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z" />
					<path d="M9 12l2 2 4-4" />
				</svg>
				<span>Authorized Supplier Access</span>
			</div>

			<h1 class="gp-headline">
				A secure gateway to<br />
				<span class="gp-accent">supplier bidding.</span>
			</h1>

			<p class="gp-desc">
				Sign in to review invited RFQs, submit sealed quotations, and track procurement awards through a unified portal built for Akij Venture partners.
			</p>

			<div class="gp-trust-grid">
				<div class="gp-trust-card">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z" />
						<path d="M9 12l2 2 4-4" />
					</svg>
					<span>Invited Only</span>
				</div>
				<div class="gp-trust-card">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<rect x="4" y="11" width="16" height="9" rx="2" />
						<path d="M8 11V7a4 4 0 018 0v4" />
					</svg>
					<span>Sealed Bids</span>
				</div>
				<div class="gp-trust-card">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<circle cx="8" cy="15" r="4" />
						<path d="M11 12l9-9M16 7l3 3" />
					</svg>
					<span>256-bit TLS</span>
				</div>
			</div>
		</section>

		<!-- Right Column: Floating Card with Brand Accent Peek -->
		<section class="gp-card-stage">
			<div class="gp-accent-tab" aria-hidden="true"></div>

			<div class="gp-card">
				<div class="gp-card-icon" aria-hidden="true">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M12 3L4 7.5l8 4.5 8-4.5L12 3z" />
						<path d="M4 12l8 4.5 8-4.5" />
						<path d="M4 16.5l8 4.5 8-4.5" />
					</svg>
				</div>

				{#if mode === 'login'}
					<h2 class="gp-card-title">Vendor Portal</h2>
					<p class="gp-card-sub">Secure Supplier Access · RFQ Management</p>

					{#if errorMsg}
						<div class="gp-error" role="alert" tabindex="-1" bind:this={errorBoxEl}>
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
							<span>{errorMsg}</span>
						</div>
					{/if}

					<form class="gp-form" onsubmit={handleLogin}>
						<div class="gp-field">
							<label class="gp-label" for="vpEmail">Email Address</label>
							<div class="gp-input-wrap">
								<svg class="gp-input-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
									<circle cx="12" cy="8" r="4" />
									<path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
								</svg>
								<input
									class="gp-input has-left"
									id="vpEmail"
									type="email"
									bind:value={email}
									placeholder="Enter your email"
									autocomplete="email"
								/>
							</div>
						</div>

						<div class="gp-field">
							<label class="gp-label" for="vpPass">Password</label>
							<div class="gp-input-wrap">
								<svg class="gp-input-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
									<rect x="4" y="11" width="16" height="9" rx="2" />
									<path d="M8 11V7a4 4 0 018 0v4" />
								</svg>
								<input
									class="gp-input has-left has-right"
									id="vpPass"
									type={showPass ? 'text' : 'password'}
									bind:value={password}
									placeholder="Enter your password"
									autocomplete="current-password"
								/>
								<button
									type="button"
									class="gp-eye"
									aria-label={showPass ? 'Hide password' : 'Show password'}
									aria-pressed={showPass}
									onclick={() => (showPass = !showPass)}
								>
									{#if showPass}
										<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
											<path d="M17.9 17.9A10.1 10.1 0 0112 19c-6.5 0-10-7-10-7a18.5 18.5 0 015.1-5.9M9.9 5.2A9.7 9.7 0 0112 5c6.5 0 10 7 10 7a18.5 18.5 0 01-2.2 3.2M14.1 14.1a3 3 0 01-4.2-4.2M3 3l18 18" />
										</svg>
									{:else}
										<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
											<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
											<circle cx="12" cy="12" r="3" />
										</svg>
									{/if}
								</button>
							</div>
						</div>

						<div class="gp-field">
							<label class="gp-label" for="vpCaptcha">Verification</label>
							<div class="gp-ver-row">
								<div class="gp-ver-badge" aria-label="Verification code {captchaCode}">
									<span>{captchaCode.slice(0, 3)}</span>
									<span class="gp-ver-dash">—</span>
									<span>{captchaCode.slice(3)}</span>
								</div>
								<input
									class="gp-input gp-ver-input"
									id="vpCaptcha"
									type="text"
									bind:value={captchaInput}
									placeholder="Enter code"
									maxlength="6"
									autocomplete="off"
								/>
								<button type="button" class="gp-ver-refresh" title="New code" aria-label="Generate new verification code" onclick={generateCaptcha}>
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
										<path d="M23 4v6h-6M1 20v-6h6" />
										<path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
									</svg>
								</button>
							</div>
						</div>

						<div class="gp-row">
							<label class="gp-remember">
								<input type="checkbox" bind:checked={remember} />
								<span>Remember me</span>
							</label>
							<button
								type="button"
								class="gp-forgot"
								onclick={() => {
									resetEmail = email;
									resetError = '';
									mode = 'forgot';
								}}
							>
								Forgot password?
							</button>
						</div>

						<button class="gp-submit" type="submit">Sign in</button>
					</form>
				{:else if mode === 'force-change'}
					<h2 class="gp-card-title">Set New Password</h2>
					<p class="gp-card-sub">Replace your temporary OTP for <strong>{email}</strong></p>

					{#if changeError}
						<div class="gp-error" role="alert"><span>{changeError}</span></div>
					{/if}

					<form class="gp-form" onsubmit={handleForcePasswordChange}>
						<div class="gp-field">
							<label class="gp-label" for="np">New Password</label>
							<input class="gp-input" id="np" type="password" bind:value={newPass} placeholder="Minimum 8 characters" required minlength="8" />
							{#if newPass}
								<div class="auth-strength">
									<div class="auth-strength-track">
										<div class="auth-strength-bar" style="width:{strength * 25}%;background:{strength <= 1 ? '#BE123C' : strength === 2 ? '#D97706' : '#0F766E'}"></div>
									</div>
									<span>{strength <= 1 ? 'Weak' : strength === 2 ? 'Fair' : strength === 3 ? 'Good' : 'Strong'}</span>
								</div>
							{/if}
						</div>
						<div class="gp-field">
							<label class="gp-label" for="cp">Confirm Password</label>
							<input class="gp-input" id="cp" type="password" bind:value={confirmPass} placeholder="Re-enter password" required />
						</div>
						<button class="gp-submit" type="submit">Save &amp; Continue →</button>
						<button type="button" class="btn btn-outline btn-block" style="height:40px" onclick={() => (mode = 'login')}>
							Back to Sign in
						</button>
					</form>
				{:else if mode === 'forgot'}
					<h2 class="gp-card-title">Reset Password</h2>
					<p class="gp-card-sub">Receive a secure link via Email or SMS</p>

					{#if resetError}
						<div class="gp-error" role="alert"><span>{resetError}</span></div>
					{/if}

					<form class="gp-form" onsubmit={handleReset}>
						<div class="gp-field">
							<label class="gp-label" for="resetEmail">Registered Email</label>
							<input class="gp-input" id="resetEmail" type="email" bind:value={resetEmail} placeholder="name@company.com" required />
						</div>
						<div class="gp-field">
							<span class="gp-label">Send via</span>
							<div class="auth-seg">
								{#each [['both', 'Email & SMS'], ['email', 'Email'], ['sms', 'SMS']] as [val, lbl]}
									<button type="button" aria-pressed={resetChannel === val} class={['auth-seg-btn', resetChannel === val && 'active']} onclick={() => (resetChannel = val)}>
										{lbl}
									</button>
								{/each}
							</div>
						</div>
						<button class="gp-submit" type="submit">Send Reset Link →</button>
						<button type="button" class="btn btn-outline btn-block" style="height:40px" onclick={() => (mode = 'login')}>
							Back to Sign in
						</button>
					</form>
				{:else}
					<h2 class="gp-card-title">Check your {resetChannel === 'sms' ? 'messages' : 'inbox'}</h2>
					<p class="gp-card-sub" style="margin-bottom:20px">
						Reset instructions sent to <strong>{resetEmail}</strong>.
					</p>
					<button type="button" class="gp-submit" onclick={() => (mode = 'login')}>Return to Sign in</button>
				{/if}
			</div>

			<p class="gp-legal">
				By signing in you agree to the Portal's <a href="#terms" onclick={(e) => e.preventDefault()}>Terms</a> &amp; <a href="#security" onclick={(e) => e.preventDefault()}>Security Policy</a>.
			</p>
		</section>
	</main>

	<!-- Footer -->
	<footer class="gp-footer">
		<span>© 2026 Akij Venture Ltd. All rights reserved.</span>
		<span>Powered by <strong>E-Procurement Services</strong></span>
	</footer>
</div>
