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

	// Security CAPTCHA (FRS §5.1.1 — Checkbox + optional text code mode)
	let captchaMode = $state('checkbox'); // 'checkbox' | 'code'
	let captchaChecking = $state(false);
	let captchaVerified = $state(false);
	let captchaCode = $state('');
	let captchaInput = $state('');

	function triggerCheckboxCaptcha() {
		if (captchaVerified || captchaChecking) return;
		captchaChecking = true;
		setTimeout(() => {
			captchaChecking = false;
			captchaVerified = true;
			errorMsg = '';
		}, 420);
	}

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

		if (captchaMode === 'code' && captchaInput.trim() && captchaInput.trim().toUpperCase() !== captchaCode) {
			errorMsg = 'Invalid security code. Please enter the exact characters shown.';
			generateCaptcha();
			focusError();
			return;
		}
		if (captchaMode === 'checkbox' && !captchaVerified) {
			errorMsg = 'Please complete the CAPTCHA verification checkbox.';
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

	const featureItems = [
		{ label: 'Open Bidding', active: true, icon: 'wave' },
		{ label: 'Close Bidding', active: false, icon: 'lock' },
		{ label: 'Multi-Product RFQs', active: false, icon: 'layers' },
		{ label: 'Purchase Orders', active: false, icon: 'doc' },
		{ label: 'Invoice Status', active: false, icon: 'check' },
		{ label: 'Award History', active: false, icon: 'star' }
	];
</script>

<div class="dd-scene">
	<!-- Animated Ambient Orbs & Subtle Geometric Grid -->
	<div class="dd-amb dd-amb-1" aria-hidden="true"></div>
	<div class="dd-amb dd-amb-2" aria-hidden="true"></div>
	<div class="dd-amb dd-amb-3" aria-hidden="true"></div>

	<!-- Top Brand Bar + Live Sync Pill -->
	<header class="dd-topbar">
		<div class="dd-brand">
			<span class="dd-mark" aria-hidden="true">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M12 3L4 7.5l8 4.5 8-4.5L12 3z" />
					<path d="M4 12l8 4.5 8-4.5" />
					<path d="M4 16.5l8 4.5 8-4.5" />
				</svg>
			</span>
			<span class="dd-brand-text"><strong>vendor</strong>portal</span>
			<span class="dd-brand-div" aria-hidden="true"></span>
			<span class="dd-brand-sub">Akij Venture Ltd</span>
		</div>

		<div class="dd-live-beacon" aria-label="Portal live">
			<i aria-hidden="true"></i>
			<span>E-Procurement Live</span>
		</div>
	</header>

	<!-- Two-Column Luminous Showcase Stage -->
	<main class="dd-stage">
		<!-- Left: Studio Hero Portrait + Animated Floating Software UI Cards -->
		<section class="dd-hero" aria-label="Vendor RFQ Portal preview">
			<div class="dd-portrait-wrap">
				<!-- Rotating dashed orbital rings behind portrait -->
				<div class="dd-orbit dd-orbit-1" aria-hidden="true"></div>
				<div class="dd-orbit dd-orbit-2" aria-hidden="true"></div>

				<!-- Subtle geometric accent dots/rings (no AI sparkles) -->
				<span class="dd-geo g1" aria-hidden="true"></span>
				<span class="dd-geo g2" aria-hidden="true"></span>
				<span class="dd-spark s3" aria-hidden="true"></span>
				<span class="dd-spark s4" aria-hidden="true"></span>

				<img
					src="/images/login-hero.jpg"
					alt="Smiling procurement supplier holding a tablet"
					class="dd-portrait"
				/>

				<!-- 1. Floating Top-Left: Live Auction Animated Equalizer Pill -->
				<div class="dd-float-top" aria-hidden="true">
					<span class="dd-ft-dot"></span>
					<span class="dd-ft-lbl">Live Auction</span>
					<div class="dd-eq">
						<i style="--d:0s"></i>
						<i style="--d:0.18s"></i>
						<i style="--d:0.35s"></i>
						<i style="--d:0.12s"></i>
						<i style="--d:0.28s"></i>
					</div>
				</div>

				<!-- 2. Floating Top-Right: Rank #1 L1 Badge with animated mini bars -->
				<div class="dd-float-rank" aria-hidden="true">
					<div class="dd-fr-top">
						<span class="dd-fr-badge">L1 · #1</span>
						<span class="dd-fr-lbl">Best Bid</span>
					</div>
					<div class="dd-fr-bars">
						<i style="height:45%;--d:0s"></i>
						<i style="height:75%;--d:0.2s"></i>
						<i style="height:55%;--d:0.4s"></i>
						<i style="height:100%;--d:0.1s"></i>
						<i style="height:82%;--d:0.3s"></i>
					</div>
				</div>

				<!-- 3. Floating Mid-Left: Active RFQ Chip -->
				<div class="dd-float-rfq" aria-hidden="true">
					<span class="dd-rfq-ico">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6M8 13h8" /></svg>
					</span>
					<div>
						<strong>RFQ-1042</strong>
						<span>3 products · Open Bid</span>
					</div>
				</div>

				<!-- 4. Floating Right Feature Menu Card + Animated Pointer Cursor -->
				<div class="dd-float-menu" aria-hidden="true">
					{#each featureItems as fi}
						<div class={['dd-fm-row', fi.active && 'active']}>
							<span class="dd-fm-ic">
								{#if fi.icon === 'wave'}
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h4l3-7 4 14 3-7h4" /></svg>
								{:else if fi.icon === 'lock'}
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="9" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>
								{:else if fi.icon === 'layers'}
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l8 4.5-8 4.5-8-4.5L12 3z" /><path d="M4 12l8 4.5 8-4.5" /></svg>
								{:else if fi.icon === 'doc'}
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6" /></svg>
								{:else if fi.icon === 'check'}
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
								{:else}
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9" /><path d="M12 8v4l2.5 2.5" /></svg>
								{/if}
							</span>
							<span>{fi.label}</span>
						</div>
					{/each}
					<!-- Animated floating pointer arrow (echoes reference!) -->
					<svg class="dd-cursor" viewBox="0 0 24 24" fill="#0C2321" stroke="#FFFFFF" stroke-width="1.5">
						<path d="M4 3l16 9-7.5 1.8L9 21 4 3z" />
					</svg>
				</div>

				<!-- 5. Floating Bottom-Left Trust Cluster -->
				<div class="dd-float-bottom" aria-hidden="true">
					<div class="dd-fb-top">
						<div class="dd-av-stack">
							<span class="dd-av a">DA</span>
							<span class="dd-av b">BD</span>
							<span class="dd-av c">RT</span>
						</div>
						<div class="dd-stat-chip">
							<strong>AVL</strong>
							<span>Verified</span>
						</div>
					</div>
					<div class="dd-fb-card">
						<div class="dd-fb-line"><i>✓</i> Invited RFQs only</div>
						<div class="dd-fb-line"><i>✓</i> Sealed private bids</div>
						<div class="dd-fb-line"><i>✓</i> Live E-Procurement sync</div>
					</div>
				</div>
			</div>
		</section>

		<!-- Right: Pure White Floating Login Card -->
		<section class="dd-card-col">
			<!-- Floating Right-Side Ambient Elements filling open canvas space -->
			<div class="dd-right-deco" aria-hidden="true">
				<div class="dd-rd-orbit"></div>
				<span class="dd-geo g3" aria-hidden="true"></span>
				<span class="dd-rd-spark r2"></span>

				<div class="dd-rd-card">
					<div class="dd-rd-head">
						<span class="dd-rd-dot"></span>
						<span>PO &amp; Invoice</span>
					</div>
					<div class="dd-rd-bars">
						<i style="height:40%;background:#CCFBF1"></i>
						<i style="height:68%;background:#5EEAD4"></i>
						<i style="height:54%;background:#38BDF8"></i>
						<i style="height:92%;background:#0F766E"></i>
						<i style="height:76%;background:#0284C7"></i>
					</div>
					<span class="dd-rd-sub">Real-time sync</span>
				</div>

				<div class="dd-rd-pill">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
					<span>24/7 Supplier Access</span>
				</div>
			</div>

			<div class="dd-card-deco-ring" aria-hidden="true"></div>
			<div class="dd-card">
				{#if mode === 'login'}
					<h1 class="dd-title" style="margin-bottom:22px">Sign in</h1>

					{#if errorMsg}
						<div class="dd-error" role="alert" tabindex="-1" bind:this={errorBoxEl}>
							<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
							<span>{errorMsg}</span>
						</div>
					{/if}

					<form class="dd-form" onsubmit={handleLogin}>
						<div class="dd-input-box">
							<svg class="dd-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
								<rect x="3" y="5" width="18" height="14" rx="2.5" />
								<path d="M3.5 7l8.5 6 8.5-6" />
							</svg>
							<input
								id="ddEmail"
								class="dd-input has-ic"
								type="email"
								bind:value={email}
								placeholder="Email"
								aria-label="Email address"
								autocomplete="email"
							/>
						</div>

						<div class="dd-input-box">
							<svg class="dd-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
								<rect x="4" y="11" width="16" height="9" rx="2" />
								<path d="M8 11V7a4 4 0 018 0v4" />
							</svg>
							<input
								id="ddPass"
								class="dd-input has-ic has-eye"
								type={showPass ? 'text' : 'password'}
								bind:value={password}
								placeholder="Password"
								aria-label="Password"
								autocomplete="current-password"
							/>
							<button
								type="button"
								class="dd-eye"
								aria-label={showPass ? 'Hide password' : 'Show password'}
								aria-pressed={showPass}
								onclick={() => (showPass = !showPass)}
							>
								{#if showPass}
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
										<path d="M17.9 17.9A10.1 10.1 0 0112 19c-6.5 0-10-7-10-7a18.5 18.5 0 015.1-5.9M9.9 5.2A9.7 9.7 0 0112 5c6.5 0 10 7 10 7a18.5 18.5 0 01-2.2 3.2M14.1 14.1a3 3 0 01-4.2-4.2M3 3l18 18" />
									</svg>
								{:else}
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
										<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
										<circle cx="12" cy="12" r="3" />
									</svg>
								{/if}
							</button>
						</div>

						<!-- Interactive CAPTCHA Verification Box (Checkbox + Optional Code Challenge) -->
						{#if captchaMode === 'checkbox'}
							<div class={['dd-captcha-box', captchaVerified && 'verified']}>
								<button
									type="button"
									class="dd-cap-check-btn"
									role="checkbox"
									aria-checked={captchaVerified}
									onclick={triggerCheckboxCaptcha}
								>
									<span class={['dd-cap-sq', captchaChecking && 'spin', captchaVerified && 'ok']}>
										{#if captchaVerified}
											<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
										{/if}
									</span>
									<span class="dd-cap-lbl">
										{captchaVerified ? 'Verified human' : captchaChecking ? 'Verifying…' : "I'm not a robot"}
									</span>
								</button>

								<div class="dd-cap-meta">
									<span class="dd-cap-shield" aria-hidden="true">
										<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z" /><path d="M9 12l2 2 4-4" /></svg>
									</span>
									<button
										type="button"
										class="dd-cap-switch"
										onclick={() => {
											captchaMode = 'code';
											generateCaptcha();
										}}
									>
										Use code
									</button>
								</div>
							</div>
						{:else}
							<div class="dd-cap-row">
								<div class="dd-input-box" style="flex:1;min-width:0">
									<svg class="dd-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
										<path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z" />
									</svg>
									<input
										id="ddCaptcha"
										class="dd-input has-ic dd-cap-input"
										type="text"
										bind:value={captchaInput}
										placeholder="Enter code"
										aria-label="Security code"
										maxlength="6"
										autocomplete="off"
									/>
								</div>

								<button
									type="button"
									class="dd-code-btn"
									title="Click to refresh code"
									aria-label="Security code {captchaCode}, click to refresh"
									onclick={generateCaptcha}
								>
									<span>{captchaCode.slice(0, 3)}·{captchaCode.slice(3)}</span>
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
										<path d="M23 4v6h-6M1 20v-6h6" />
										<path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
									</svg>
								</button>
							</div>
							<button type="button" class="dd-cap-back" onclick={() => (captchaMode = 'checkbox')}>
								Switch to checkbox verification
							</button>
						{/if}

						<div class="dd-meta-row">
							<label class="dd-remember">
								<input type="checkbox" bind:checked={remember} />
								<span>Remember me</span>
							</label>
							<button
								type="button"
								class="dd-forgot"
								onclick={() => {
									resetEmail = email;
									resetError = '';
									mode = 'forgot';
								}}
							>
								Forgot password?
							</button>
						</div>

						<button class="dd-submit" type="submit">Sign in</button>
					</form>

					<p class="dd-legal">
						A product of <strong>Neoscoder</strong>
					</p>
				{:else if mode === 'force-change'}
					<h1 class="dd-title">Set new password</h1>
					<p class="dd-sub">Replace your temporary OTP for <strong>{email}</strong>.</p>

					{#if changeError}
						<div class="dd-error" role="alert"><span>{changeError}</span></div>
					{/if}

					<form class="dd-form" onsubmit={handleForcePasswordChange}>
						<input class="dd-input" type="password" bind:value={newPass} placeholder="New password (min 8 chars)" required minlength="8" />
						{#if newPass}
							<div class="auth-strength">
								<div class="auth-strength-track">
									<div class="auth-strength-bar" style="width:{strength * 25}%;background:{strength <= 1 ? '#BE123C' : strength === 2 ? '#D97706' : '#0F766E'}"></div>
								</div>
								<span>{strength <= 1 ? 'Weak' : strength === 2 ? 'Fair' : strength === 3 ? 'Good' : 'Strong'}</span>
							</div>
						{/if}
						<input class="dd-input" type="password" bind:value={confirmPass} placeholder="Confirm password" required />
						<button class="dd-submit" type="submit">Save &amp; continue</button>
						<button type="button" class="dd-ghost" onclick={() => (mode = 'login')}>Back to Sign in</button>
					</form>
				{:else if mode === 'forgot'}
					<h1 class="dd-title">Reset password</h1>
					<p class="dd-sub">Receive a secure link via Email or SMS.</p>

					{#if resetError}
						<div class="dd-error" role="alert"><span>{resetError}</span></div>
					{/if}

					<form class="dd-form" onsubmit={handleReset}>
						<input class="dd-input" type="email" bind:value={resetEmail} placeholder="Registered email" required />
						<div class="auth-seg">
							{#each [['both', 'Email & SMS'], ['email', 'Email'], ['sms', 'SMS']] as [val, lbl]}
								<button type="button" aria-pressed={resetChannel === val} class={['auth-seg-btn', resetChannel === val && 'active']} onclick={() => (resetChannel = val)}>
									{lbl}
								</button>
							{/each}
						</div>
						<button class="dd-submit" type="submit">Send reset link</button>
						<button type="button" class="dd-ghost" onclick={() => (mode = 'login')}>Back to Sign in</button>
					</form>
				{:else}
					<h1 class="dd-title">Check your {resetChannel === 'sms' ? 'messages' : 'inbox'}</h1>
					<p class="dd-sub" style="margin-bottom:20px">
						Reset instructions sent to <strong>{resetEmail}</strong>.
					</p>
					<button type="button" class="dd-submit" onclick={() => (mode = 'login')}>Return to Sign in</button>
				{/if}
			</div>
		</section>
	</main>

	<!-- Clean Copyright Footer -->
	<footer class="dd-footer">
		© 2026 <strong>Neoscoder</strong>. All rights reserved.
	</footer>
</div>

<style>
	.dd-scene {
		position: relative;
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		background:
			radial-gradient(circle at 14% 20%, rgba(153, 246, 228, 0.34) 0%, transparent 40%),
			radial-gradient(circle at 86% 80%, rgba(186, 230, 253, 0.42) 0%, transparent 44%),
			linear-gradient(135deg, #f0fbf9 0%, #f5f9fd 52%, #edf4fc 100%);
		padding: 18px 34px 0;
		overflow: hidden;
	}

	/* Ambient Animated Gradient Orbs */
	.dd-amb {
		position: absolute;
		border-radius: 50%;
		filter: blur(54px);
		pointer-events: none;
		z-index: 0;
	}

	.dd-amb-1 {
		width: 360px;
		height: 360px;
		top: -90px;
		left: -60px;
		background: rgba(20, 184, 166, 0.24);
		animation: ddDrift 14s ease-in-out infinite;
	}

	.dd-amb-2 {
		width: 420px;
		height: 420px;
		bottom: -120px;
		right: -80px;
		background: rgba(56, 189, 248, 0.22);
		animation: ddDrift 18s ease-in-out infinite reverse;
	}

	.dd-amb-3 {
		width: 240px;
		height: 240px;
		top: 40%;
		left: 44%;
		background: rgba(99, 102, 241, 0.12);
		animation: ddDrift 12s ease-in-out infinite;
	}

	@keyframes ddDrift {
		0%, 100% { transform: translate(0, 0) scale(1); }
		50% { transform: translate(26px, -22px) scale(1.08); }
	}

	.dd-topbar {
		position: relative;
		z-index: 2;
		width: 100%;
		max-width: 1260px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	.dd-brand {
		display: inline-flex;
		align-items: center;
		gap: 9px;
	}

	.dd-brand-div {
		width: 1px;
		height: 16px;
		background: #c7dcd7;
		margin: 0 2px;
	}

	.dd-brand-sub {
		font-size: 12.5px;
		font-weight: 600;
		color: #4f6b65;
	}

	.dd-live-beacon {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 6px 13px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.88);
		border: 1px solid #d1e6e2;
		font-size: 11.5px;
		font-weight: 700;
		color: #164e48;
		box-shadow: 0 6px 16px rgba(15, 52, 48, 0.06);
	}

	.dd-live-beacon i {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #16a34a;
		animation: ddPulse 2s ease-out infinite;
	}

	@keyframes ddPulse {
		0% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.5); }
		70% { box-shadow: 0 0 0 8px rgba(22, 163, 74, 0); }
		100% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); }
	}

	.dd-mark {
		width: 34px;
		height: 34px;
		border-radius: 10px;
		background: linear-gradient(135deg, #14b8a6 0%, #0f766e 100%);
		color: #ffffff;
		display: grid;
		place-items: center;
		box-shadow: 0 6px 16px rgba(15, 118, 110, 0.24);
	}

	.dd-mark svg {
		width: 18px;
		height: 18px;
	}

	.dd-brand-text {
		font-size: 19px;
		letter-spacing: -0.03em;
		color: #0f766e;
		font-weight: 500;
	}

	.dd-brand-text strong {
		font-weight: 800;
		color: #0c3531;
	}

	.dd-stage {
		position: relative;
		z-index: 2;
		flex: 1;
		width: 100%;
		max-width: 1220px;
		margin: 0 auto;
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(400px, 490px);
		align-items: center;
		gap: 36px;
		padding: 18px 0 14px;
	}

	/* Left Portrait + Floating UI Cards */
	.dd-hero {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.dd-portrait-wrap {
		position: relative;
		width: 100%;
		max-width: 580px;
		aspect-ratio: 1 / 0.94;
		display: grid;
		place-items: center;
	}

	/* Rotating Dashed Orbit Rings */
	.dd-orbit {
		position: absolute;
		border-radius: 50%;
		border: 1.5px dashed rgba(15, 118, 110, 0.16);
		pointer-events: none;
	}

	.dd-orbit-1 {
		width: 82%;
		height: 82%;
		animation: ddSpin 38s linear infinite;
	}

	.dd-orbit-2 {
		width: 98%;
		height: 98%;
		border-color: rgba(2, 132, 199, 0.12);
		animation: ddSpin 52s linear infinite reverse;
	}

	@keyframes ddSpin {
		from { transform: rotate(0deg); }
		to { transform: rotate(360deg); }
	}

	/* Clean Subtle Geometric Accents (replaces AI sparkle stars) */
	.dd-geo {
		position: absolute;
		pointer-events: none;
		z-index: 3;
		border-radius: 50%;
	}

	.dd-geo.g1 {
		top: 10%;
		right: 22%;
		width: 14px;
		height: 14px;
		border: 2.5px solid #14b8a6;
		opacity: 0.55;
		animation: ddFloatA 4.6s ease-in-out infinite;
	}

	.dd-geo.g2 {
		top: 29%;
		left: 8%;
		width: 11px;
		height: 11px;
		background: #0284c7;
		opacity: 0.35;
		animation: ddFloatB 5s ease-in-out infinite 0.5s;
	}

	.dd-geo.g3 {
		top: -2px;
		left: 10px;
		width: 12px;
		height: 12px;
		border: 2.5px solid #0f766e;
		opacity: 0.45;
		animation: ddFloatA 4.8s ease-in-out infinite;
	}

	.dd-spark {
		position: absolute;
		pointer-events: none;
		z-index: 3;
	}

	.dd-spark.s3 {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: #14b8a6;
		opacity: 0.45;
		bottom: 34%;
		right: 8%;
		animation: ddFloatA 4.2s ease-in-out infinite;
	}

	.dd-spark.s4 {
		width: 8px;
		height: 8px;
		border-radius: 3px;
		background: #6366f1;
		opacity: 0.35;
		top: 48%;
		left: 14%;
		transform: rotate(22deg);
		animation: ddFloatB 4.8s ease-in-out infinite;
	}

	@keyframes ddTwinkle {
		0%, 100% { opacity: 0.35; transform: scale(0.85) rotate(0deg); }
		50% { opacity: 1; transform: scale(1.2) rotate(16deg); }
	}

	.dd-portrait {
		position: relative;
		z-index: 1;
		width: 92%;
		height: 92%;
		object-fit: cover;
		object-position: center top;
		border-radius: 40px;
		mix-blend-mode: multiply;
		-webkit-mask-image: radial-gradient(ellipse 76% 80% at 50% 48%, #000 62%, transparent 100%);
		mask-image: radial-gradient(ellipse 76% 80% at 50% 48%, #000 62%, transparent 100%);
		user-select: none;
		pointer-events: none;
	}

	/* 1. Floating Top-Left: Live Auction + Animated Equalizer */
	.dd-float-top {
		position: absolute;
		z-index: 4;
		top: 10%;
		left: -1%;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 9px 14px;
		border-radius: 14px;
		background: rgba(255, 255, 255, 0.96);
		border: 1px solid rgba(204, 232, 227, 0.95);
		box-shadow: 0 14px 30px rgba(15, 52, 48, 0.1);
		backdrop-filter: blur(10px);
		animation: ddFloatA 5.2s ease-in-out infinite;
	}

	.dd-ft-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #0f766e;
		animation: ddPulse 2.2s ease-out infinite;
	}

	.dd-ft-lbl {
		font-size: 11.5px;
		font-weight: 700;
		color: #0e2c28;
		white-space: nowrap;
	}

	.dd-eq {
		display: inline-flex;
		align-items: center;
		gap: 2.5px;
		height: 16px;
	}

	.dd-eq i {
		width: 3px;
		height: 100%;
		border-radius: 999px;
		background: #14b8a6;
		animation: ddEq 1.15s ease-in-out infinite;
		animation-delay: var(--d);
	}

	@keyframes ddEq {
		0%, 100% { transform: scaleY(0.32); opacity: 0.6; }
		50% { transform: scaleY(1); opacity: 1; }
	}

	/* 2. Floating Top-Right: L1 Rank #1 Card */
	.dd-float-rank {
		position: absolute;
		z-index: 4;
		top: 16%;
		right: -2%;
		padding: 10px 13px;
		border-radius: 14px;
		background: rgba(255, 255, 255, 0.96);
		border: 1px solid rgba(204, 232, 227, 0.95);
		box-shadow: 0 16px 32px rgba(15, 52, 48, 0.11);
		display: flex;
		flex-direction: column;
		gap: 7px;
		min-width: 118px;
		animation: ddFloatB 5.8s ease-in-out infinite;
	}

	.dd-fr-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 6px;
	}

	.dd-fr-badge {
		padding: 2px 7px;
		border-radius: 999px;
		background: #dcfce7;
		color: #15803d;
		font-size: 9.5px;
		font-weight: 800;
	}

	.dd-fr-lbl {
		font-size: 10.5px;
		font-weight: 700;
		color: #2f4f4a;
	}

	.dd-fr-bars {
		display: flex;
		align-items: flex-end;
		gap: 4px;
		height: 22px;
	}

	.dd-fr-bars i {
		flex: 1;
		border-radius: 999px;
		background: linear-gradient(180deg, #0f766e 0%, #5eead4 100%);
		transform-origin: bottom;
		animation: ddBarBreath 2.4s ease-in-out infinite;
		animation-delay: var(--d);
	}

	@keyframes ddBarBreath {
		0%, 100% { transform: scaleY(0.76); }
		50% { transform: scaleY(1); }
	}

	/* 3. Floating Mid-Left: RFQ-1042 Chip */
	.dd-float-rfq {
		position: absolute;
		z-index: 4;
		top: 39%;
		left: -5%;
		padding: 9px 13px;
		border-radius: 13px;
		background: rgba(255, 255, 255, 0.96);
		border: 1px solid rgba(204, 232, 227, 0.95);
		box-shadow: 0 14px 30px rgba(15, 52, 48, 0.1);
		display: flex;
		align-items: center;
		gap: 9px;
		animation: ddFloatB 6.1s ease-in-out infinite 0.5s;
	}

	.dd-rfq-ico {
		width: 30px;
		height: 30px;
		border-radius: 9px;
		background: #eef2ff;
		color: #4f46e5;
		display: grid;
		place-items: center;
		flex-shrink: 0;
	}

	.dd-rfq-ico svg {
		width: 15px;
		height: 15px;
	}

	.dd-float-rfq strong {
		display: block;
		font-size: 11.5px;
		font-weight: 800;
		color: #0e2421;
		line-height: 1.2;
	}

	.dd-float-rfq span {
		font-size: 10px;
		font-weight: 600;
		color: #5c706b;
	}

	/* 4. Floating Right Feature Menu + Animated Cursor */
	.dd-float-menu {
		position: absolute;
		z-index: 4;
		right: -4%;
		bottom: 4%;
		width: 184px;
		padding: 8px;
		border-radius: 16px;
		background: rgba(255, 255, 255, 0.97);
		border: 1px solid rgba(212, 232, 228, 0.95);
		box-shadow: 0 20px 44px rgba(15, 52, 48, 0.13);
		display: flex;
		flex-direction: column;
		gap: 2px;
		animation: ddFloatA 6.4s ease-in-out infinite;
	}

	.dd-cursor {
		position: absolute;
		right: -12px;
		top: 22px;
		width: 24px;
		height: 24px;
		filter: drop-shadow(0 4px 8px rgba(12, 35, 33, 0.25));
		animation: ddCursorTap 3.6s ease-in-out infinite;
		pointer-events: none;
	}

	@keyframes ddCursorTap {
		0%, 100% { transform: translate(0, 0) scale(1); }
		40% { transform: translate(-8px, -4px) scale(0.92); }
		55% { transform: translate(-8px, -4px) scale(1); }
	}

	.dd-fm-row {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 7px 10px;
		border-radius: 9px;
		font-size: 11.5px;
		font-weight: 600;
		color: #4b615d;
	}

	.dd-fm-row.active {
		background: linear-gradient(135deg, #0f766e 0%, #14b8a6 100%);
		color: #ffffff;
		font-weight: 700;
		box-shadow: 0 6px 14px rgba(15, 118, 110, 0.28);
	}

	.dd-fm-ic {
		width: 14px;
		height: 14px;
		display: grid;
		place-items: center;
		flex-shrink: 0;
	}

	.dd-fm-ic svg {
		width: 13px;
		height: 13px;
	}

	/* Floating Bottom-Left Trust Cluster */
	.dd-float-bottom {
		position: absolute;
		z-index: 4;
		left: -4%;
		bottom: 2%;
		display: flex;
		flex-direction: column;
		gap: 7px;
		animation: ddFloatA 6.8s ease-in-out infinite reverse;
	}

	.dd-fb-top {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.dd-av-stack {
		display: flex;
		align-items: center;
	}

	.dd-av {
		width: 32px;
		height: 32px;
		border-radius: 50%;
		border: 2px solid #ffffff;
		display: grid;
		place-items: center;
		font-size: 10px;
		font-weight: 800;
		color: #ffffff;
		margin-left: -8px;
		box-shadow: 0 4px 10px rgba(15, 42, 40, 0.14);
	}

	.dd-av:first-child {
		margin-left: 0;
	}

	.dd-av.a { background: #0f766e; }
	.dd-av.b { background: #4f46e5; }
	.dd-av.c { background: #0284c7; }

	.dd-stat-chip {
		background: #0d2b28;
		color: #ffffff;
		border-radius: 10px;
		padding: 4px 10px;
		display: flex;
		flex-direction: column;
		line-height: 1.1;
		box-shadow: 0 8px 18px rgba(13, 43, 40, 0.22);
	}

	.dd-stat-chip strong {
		font-size: 12px;
		font-weight: 800;
		color: #5eead4;
	}

	.dd-stat-chip span {
		font-size: 9px;
		font-weight: 600;
		color: rgba(255, 255, 255, 0.78);
	}

	.dd-fb-card {
		background: rgba(255, 255, 255, 0.94);
		border: 1px solid rgba(212, 232, 228, 0.95);
		border-radius: 14px;
		padding: 10px 13px;
		box-shadow: 0 14px 28px rgba(15, 52, 48, 0.1);
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.dd-fb-line {
		font-size: 11px;
		font-weight: 600;
		color: #364e49;
		display: flex;
		align-items: center;
		gap: 6px;
		white-space: nowrap;
	}

	.dd-fb-line i {
		font-style: normal;
		color: #0f766e;
		font-weight: 800;
	}

	@keyframes ddFloatA {
		0%, 100% { transform: translateY(0); }
		50% { transform: translateY(-6px); }
	}

	@keyframes ddFloatB {
		0%, 100% { transform: translateY(0); }
		50% { transform: translateY(6px); }
	}

	.dd-card-col {
		position: relative;
		display: flex;
		align-items: stretch;
		justify-content: center;
		height: 100%;
		max-height: 560px;
	}

	/* Floating Decorative Elements in Right Open Canvas */
	.dd-right-deco {
		position: absolute;
		top: -12px;
		right: -138px;
		width: 156px;
		height: 220px;
		pointer-events: none;
		z-index: 3;
	}

	.dd-rd-orbit {
		position: absolute;
		top: -26px;
		right: -28px;
		width: 150px;
		height: 150px;
		border-radius: 50%;
		border: 1.5px dashed rgba(15, 118, 110, 0.16);
		animation: ddSpin 34s linear infinite reverse;
	}

	.dd-rd-spark.r2 {
		position: absolute;
		bottom: 42px;
		right: 12px;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: #38bdf8;
		opacity: 0.55;
		animation: ddFloatA 4.4s ease-in-out infinite;
	}

	.dd-rd-card {
		position: relative;
		margin-top: 28px;
		padding: 11px 13px;
		border-radius: 15px;
		background: rgba(255, 255, 255, 0.94);
		border: 1px solid rgba(204, 232, 227, 0.95);
		box-shadow: 0 16px 32px rgba(15, 52, 48, 0.1);
		backdrop-filter: blur(10px);
		display: flex;
		flex-direction: column;
		gap: 7px;
		animation: ddFloatB 5.6s ease-in-out infinite;
	}

	.dd-rd-head {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 11px;
		font-weight: 700;
		color: #0e2421;
	}

	.dd-rd-dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: #0284c7;
	}

	.dd-rd-bars {
		display: flex;
		align-items: flex-end;
		gap: 5px;
		height: 28px;
	}

	.dd-rd-bars i {
		flex: 1;
		border-radius: 999px;
		transform-origin: bottom;
		animation: ddBarBreath 2.6s ease-in-out infinite;
	}

	.dd-rd-sub {
		font-size: 9.5px;
		font-weight: 600;
		color: #5c706b;
	}

	.dd-rd-pill {
		margin-top: 12px;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 7px 11px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.92);
		border: 1px solid rgba(204, 232, 227, 0.9);
		box-shadow: 0 10px 24px rgba(15, 52, 48, 0.08);
		font-size: 10px;
		font-weight: 700;
		color: #0f766e;
		white-space: nowrap;
		animation: ddFloatA 6s ease-in-out infinite;
	}

	.dd-rd-pill svg {
		width: 12px;
		height: 12px;
	}

	.dd-card-deco-ring {
		position: absolute;
		right: -28px;
		bottom: -24px;
		width: 120px;
		height: 120px;
		border-radius: 50%;
		border: 2px dashed rgba(15, 118, 110, 0.18);
		animation: ddSpin 26s linear infinite;
		pointer-events: none;
	}

	.dd-card {
		position: relative;
		z-index: 2;
		width: 100%;
		max-width: 490px;
		min-height: 520px;
		display: flex;
		flex-direction: column;
		justify-content: center;
		background: #ffffff;
		border-radius: 26px;
		padding: 36px 42px 34px;
		box-shadow:
			0 24px 60px -18px rgba(15, 52, 68, 0.14),
			0 4px 16px rgba(15, 52, 68, 0.05);
		border: 1px solid rgba(226, 236, 240, 0.9);
	}

	.dd-title {
		margin: 0;
		font-size: 26px;
		font-weight: 800;
		letter-spacing: -0.025em;
		color: #0f1f24;
		text-align: center;
	}

	.dd-sub {
		margin: -14px 0 18px;
		font-size: 12.5px;
		color: #5c706b;
		text-align: center;
	}

	.dd-error {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		padding: 10px 12px;
		margin-bottom: 14px;
		border-radius: 10px;
		background: #fef2f2;
		border: 1px solid #fecaca;
		color: #b91c1c;
		font-size: 12px;
		font-weight: 500;
		outline: none;
	}

	.dd-error svg {
		width: 15px;
		height: 15px;
		flex-shrink: 0;
		margin-top: 1px;
	}

	.dd-form {
		display: flex;
		flex-direction: column;
		gap: 13px;
	}

	.dd-input-box {
		position: relative;
		display: flex;
		align-items: center;
	}

	.dd-ic {
		position: absolute;
		left: 14px;
		width: 16px;
		height: 16px;
		color: #8b9fa3;
		pointer-events: none;
	}

	.dd-input {
		width: 100%;
		height: 46px;
		padding: 0 14px;
		border-radius: 12px;
		border: 1px solid #e1e9ec;
		background: #f9fbfc;
		font-size: 13.5px;
		color: #0f1f24;
		outline: none;
		transition: border-color 140ms, background-color 140ms, box-shadow 140ms;
	}

	.dd-input::placeholder {
		color: #96a6aa;
	}

	.dd-input.has-ic {
		padding-left: 42px;
	}

	.dd-input.has-eye {
		padding-right: 42px;
	}

	.dd-input:focus {
		background: #ffffff;
		border-color: #0f766e;
		box-shadow: 0 0 0 3.5px rgba(15, 118, 110, 0.12);
	}

	.dd-eye {
		position: absolute;
		right: 11px;
		width: 28px;
		height: 28px;
		display: grid;
		place-items: center;
		border-radius: 7px;
		color: #829599;
	}

	.dd-eye:hover {
		color: #0f766e;
		background: #f0fdfa;
	}

	.dd-eye svg {
		width: 16px;
		height: 16px;
	}

	/* Interactive Checkbox CAPTCHA Box */
	.dd-captcha-box {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		height: 54px;
		padding: 0 13px;
		border-radius: 12px;
		background: #f7faf9;
		border: 1px solid #d5e3df;
		transition: border-color 150ms, background-color 150ms;
	}

	.dd-captcha-box.verified {
		background: #f0fdfa;
		border-color: #8fd6c9;
	}

	.dd-cap-check-btn {
		display: inline-flex;
		align-items: center;
		gap: 11px;
		flex: 1;
		min-width: 0;
		text-align: left;
		cursor: pointer;
	}

	.dd-cap-sq {
		width: 24px;
		height: 24px;
		border-radius: 6px;
		border: 2px solid #9ab4ae;
		background: #ffffff;
		display: grid;
		place-items: center;
		color: #ffffff;
		flex-shrink: 0;
		transition: border-color 140ms, background-color 140ms;
	}

	.dd-cap-check-btn:hover .dd-cap-sq {
		border-color: #0f766e;
	}

	.dd-cap-sq.spin {
		border-radius: 50%;
		border-color: #ccebe6;
		border-top-color: #0f766e;
		animation: ddSpin 0.65s linear infinite;
	}

	.dd-cap-sq.ok {
		background: #0f766e;
		border-color: #0f766e;
	}

	.dd-cap-sq svg {
		width: 14px;
		height: 14px;
	}

	.dd-cap-lbl {
		font-size: 13px;
		font-weight: 600;
		color: #1e3531;
	}

	.dd-cap-meta {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 1px;
		flex-shrink: 0;
	}

	.dd-cap-shield {
		width: 18px;
		height: 18px;
		color: #0f766e;
		opacity: 0.85;
	}

	.dd-cap-shield svg {
		width: 100%;
		height: 100%;
	}

	.dd-cap-switch {
		font-size: 9.5px;
		font-weight: 700;
		color: #0f766e;
		text-decoration: underline;
	}

	.dd-cap-back {
		align-self: flex-start;
		margin-top: -6px;
		font-size: 11px;
		font-weight: 600;
		color: #0f766e;
	}

	.dd-cap-back:hover {
		text-decoration: underline;
	}

	/* Inline Verification Code Row (matches reference Get Code pill) */
	.dd-cap-row {
		display: flex;
		align-items: center;
		gap: 9px;
	}

	.dd-cap-input {
		text-transform: uppercase;
		font-weight: 600;
		letter-spacing: 0.06em;
	}

	.dd-cap-input::placeholder {
		text-transform: none;
		letter-spacing: normal;
		font-weight: 400;
	}

	.dd-code-btn {
		height: 46px;
		padding: 0 14px;
		border-radius: 12px;
		background: #e6f6f3;
		border: 1px solid #b5e4dc;
		color: #0f766e;
		font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 13px;
		font-weight: 800;
		letter-spacing: 0.06em;
		display: inline-flex;
		align-items: center;
		gap: 7px;
		white-space: nowrap;
		flex-shrink: 0;
		transition: background-color 140ms, border-color 140ms;
	}

	.dd-code-btn:hover {
		background: #d2f1eb;
		border-color: #7bd2c4;
	}

	.dd-code-btn svg {
		width: 13.5px;
		height: 13.5px;
	}

	.dd-meta-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 2px 2px 4px;
	}

	.dd-remember {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-size: 12px;
		font-weight: 500;
		color: #526661;
		cursor: pointer;
	}

	.dd-remember input {
		width: 14.5px;
		height: 14.5px;
		accent-color: #0f766e;
		margin: 0;
	}

	.dd-forgot {
		font-size: 12px;
		font-weight: 600;
		color: #0f766e;
	}

	.dd-forgot:hover {
		text-decoration: underline;
	}

	.dd-submit {
		height: 46px;
		width: 100%;
		border-radius: 12px;
		background: #0c2321;
		color: #ffffff;
		font-size: 14px;
		font-weight: 700;
		letter-spacing: 0.01em;
		box-shadow: 0 10px 22px -8px rgba(12, 35, 33, 0.5);
		transition: transform 140ms, background-color 140ms, box-shadow 160ms;
	}

	.dd-submit:hover {
		background: #0f766e;
		transform: translateY(-1px);
		box-shadow: 0 12px 24px -8px rgba(15, 118, 110, 0.45);
	}

	.dd-ghost {
		height: 42px;
		width: 100%;
		border-radius: 11px;
		border: 1px solid #d7e3e0;
		font-size: 13px;
		font-weight: 600;
		color: #364e49;
	}

	.dd-ghost:hover {
		background: #f4f9f8;
	}

	.dd-legal {
		margin: 18px 0 0;
		text-align: center;
		font-size: 11px;
		color: #7d908b;
	}

	/* Clean Bottom Copyright Footer */
	.dd-footer {
		position: relative;
		z-index: 2;
		text-align: center;
		padding: 12px 16px 16px;
		font-size: 12px;
		font-weight: 500;
		color: #526864;
	}

	.dd-footer strong {
		font-weight: 700;
		color: #0f766e;
	}

	@media (max-width: 1440px) {
		.dd-right-deco {
			right: -86px;
			transform: scale(0.88);
			transform-origin: top right;
		}
	}

	@media (max-width: 1260px) {
		.dd-right-deco {
			display: none;
		}
	}

	@media (max-width: 1020px) {
		.dd-stage {
			grid-template-columns: 1fr;
			max-width: 460px;
			gap: 18px;
		}
		.dd-portrait-wrap {
			max-width: 340px;
		}
		.dd-float-menu, .dd-float-top, .dd-float-bottom, .dd-float-rank, .dd-float-rfq, .dd-card-deco-ring, .dd-orbit {
			display: none;
		}
		.dd-card-col {
			max-height: none;
		}
		.dd-card {
			min-height: 0;
			padding: 30px 24px 26px;
		}
	}

	@media (max-width: 520px) {
		.dd-scene {
			padding: 16px 16px 0;
		}
		.dd-hero, .dd-brand-div, .dd-brand-sub {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dd-float-top, .dd-float-menu, .dd-float-bottom, .dd-float-rank, .dd-float-rfq,
		.dd-orbit, .dd-amb, .dd-spark, .dd-eq i, .dd-fr-bars i, .dd-cursor, .dd-live-beacon i {
			animation: none;
		}
	}
</style>
