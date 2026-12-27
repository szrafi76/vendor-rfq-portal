<script>
	import { goto } from '$app/navigation';
	import {
		getActiveVendor,
		getInvitedRfqs,
		getSubmissionsByType
	} from '$lib/stores/vendor.svelte.js';

	const vendor = $derived(getActiveVendor());
	const invitedAll = $derived(getInvitedRfqs());

	// 1. Open Bidding metrics
	const openOffers = $derived(invitedAll.filter((r) => r.biddingType === 'open').length);
	const openSubs = $derived(getSubmissionsByType('open'));
	const openSubmitted = $derived(openSubs.length);
	const openAwarded = $derived(openSubs.filter((s) => s.resultStatus === 'Awarded').length);

	// 2. Close Bidding metrics
	const closeOffers = $derived(invitedAll.filter((r) => (r.biddingType || 'close') !== 'open').length);
	const closeSubs = $derived(getSubmissionsByType('close'));
	const closeSubmitted = $derived(closeSubs.length);
	const closeAwarded = $derived(closeSubs.filter((s) => s.resultStatus === 'Awarded').length);

	// 3. Invoice summary (view-only)
	const invoiceSeedByEmail = {
		'sales@deltaagro.example': { submitted: 12, settled: 8, pending: 4 },
		'sales@bengaldairy.example': { submitted: 7, settled: 5, pending: 2 },
		'arif@rupsha.example': { submitted: 4, settled: 3, pending: 1 },
		'bids@hygienechem.example': { submitted: 9, settled: 7, pending: 2 }
	};
	const inv = $derived(
		invoiceSeedByEmail[String(vendor?.email || '').toLowerCase()] || {
			submitted: 0,
			settled: 0,
			pending: 0
		}
	);

	const initials = $derived(
		(vendor?.contactName || 'VN')
			.split(' ')
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase()
	);

	// Interactive smooth dual-wave area chart (Open vs Close Bidding activity)
	const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const openSeries = $derived([2, 4, 3, 6, 5, Math.max(openOffers + openSubmitted, 4)]);
	const closeSeries = $derived([1, 2, 4, 3, 5, Math.max(closeOffers + closeSubmitted, 3)]);
	let activeIdx = $state(3);

	const W = 560;
	const H = 190;
	const PAD_X = 28;
	const PAD_T = 22;
	const PAD_B = 18;
	const MAX_Y = $derived(Math.max(8, ...openSeries, ...closeSeries));

	function toPts(arr) {
		const step = (W - PAD_X * 2) / (arr.length - 1);
		return arr.map((v, i) => ({
			x: PAD_X + i * step,
			y: PAD_T + (1 - v / MAX_Y) * (H - PAD_T - PAD_B),
			v
		}));
	}

	function smoothPath(pts) {
		if (!pts.length) return '';
		let d = `M ${pts[0].x},${pts[0].y}`;
		for (let i = 0; i < pts.length - 1; i++) {
			const p0 = pts[i];
			const p1 = pts[i + 1];
			const cx = (p0.x + p1.x) / 2;
			d += ` C ${cx},${p0.y} ${cx},${p1.y} ${p1.x},${p1.y}`;
		}
		return d;
	}

	function areaPath(pts) {
		if (!pts.length) return '';
		const line = smoothPath(pts);
		const last = pts[pts.length - 1];
		const first = pts[0];
		return `${line} L ${last.x},${H - PAD_B} L ${first.x},${H - PAD_B} Z`;
	}

	const openPts = $derived(toPts(openSeries));
	const closePts = $derived(toPts(closeSeries));
	const openLine = $derived(smoothPath(openPts));
	const closeLine = $derived(smoothPath(closePts));
	const openArea = $derived(areaPath(openPts));
	const closeArea = $derived(areaPath(closePts));
	const tipPt = $derived(openPts[activeIdx] || openPts[0]);

	// Donut ring math for Close Bidding card (Offers / Submitted / Awarded)
	const DR = 23;
	const DC = 2 * Math.PI * DR;
	const closeDen = $derived(Math.max(1, closeOffers + closeSubmitted + closeAwarded));
	const segOffer = $derived((closeOffers / closeDen) * DC);
	const segSub = $derived((closeSubmitted / closeDen) * DC);
	const segAward = $derived((closeAwarded / closeDen) * DC);

	// Mini bar heights for Open Bidding & Invoice cards
	const openMini = $derived([32, 58, 42, 76, 54, 92, 68, 84, Math.min(100, openOffers * 25 + 24), 60]);
	const invMini = $derived([
		Math.max(20, Math.round((inv.submitted / Math.max(1, inv.submitted)) * 90)),
		Math.max(18, Math.round((inv.settled / Math.max(1, inv.submitted)) * 90)),
		Math.max(14, Math.round((inv.pending / Math.max(1, inv.submitted)) * 90))
	]);
</script>

<div class="bx-canvas">
	<!-- Greeting Header -->
	<div class="bx-head">
		<div class="bx-user">
			<span class="bx-avatar" aria-hidden="true">{initials}</span>
			<div>
				<span class="bx-welcome">Welcome,</span>
				<h1 class="bx-name">{vendor?.contactName}</h1>
			</div>
		</div>
	</div>

	<!-- Row 1: 3 Elevated Bento Cards (Open Bidding | Close Bidding | Invoice) -->
	<section class="bx-kpi-row" aria-label="Bidding and invoice summary">
		<!-- 1. Open Bidding -->
		<button type="button" class="bx-card bx-kpi" onclick={() => goto('/vendor/open-bidding')}>
			<div class="bx-card-top">
				<span class="bx-card-title">Open Bidding</span>
				<span class="bx-dots" aria-hidden="true">⋮</span>
			</div>
			<div class="bx-kpi-body">
				<div class="bx-kpi-left">
					<div class="bx-big-row">
						<span class="bx-big tabular">{openOffers}</span>
						<span class="bx-tag green">{openAwarded} Award</span>
					</div>
					<div class="bx-sub-stats tabular">
						<span>Offer <strong>{openOffers}</strong></span>
						<span>Sub <strong>{openSubmitted}</strong></span>
						<span>Won <strong>{openAwarded}</strong></span>
					</div>
				</div>
				<div class="bx-mini-bars" aria-hidden="true">
					{#each openMini as h, i}
						<span class={['bx-mb', i >= 6 ? 'strong' : i % 2 === 0 && 'soft']} style="height:{h}%"></span>
					{/each}
				</div>
			</div>
		</button>

		<!-- 2. Close Bidding -->
		<button type="button" class="bx-card bx-kpi" onclick={() => goto('/vendor/close-bidding')}>
			<div class="bx-card-top">
				<span class="bx-card-title">Close Bidding</span>
				<span class="bx-dots" aria-hidden="true">⋮</span>
			</div>
			<div class="bx-kpi-body">
				<div class="bx-kpi-left">
					<div class="bx-big-row">
						<span class="bx-big tabular">{closeOffers}</span>
						<span class="bx-tag indigo">{closeAwarded} Award</span>
					</div>
					<div class="bx-sub-stats tabular">
						<span>Offer <strong>{closeOffers}</strong></span>
						<span>Sub <strong>{closeSubmitted}</strong></span>
						<span>Won <strong>{closeAwarded}</strong></span>
					</div>
				</div>
				<svg viewBox="0 0 60 60" class="bx-ring" aria-hidden="true">
					<circle cx="30" cy="30" r={DR} fill="none" stroke="#E8F0EE" stroke-width="8" />
					<circle cx="30" cy="30" r={DR} fill="none" stroke="#0F766E" stroke-width="8" stroke-dasharray="{segOffer} {DC}" transform="rotate(-90 30 30)" />
					<circle cx="30" cy="30" r={DR} fill="none" stroke="#6366F1" stroke-width="8" stroke-dasharray="{segSub} {DC}" stroke-dashoffset={-segOffer} transform="rotate(-90 30 30)" />
					{#if closeAwarded > 0}
						<circle cx="30" cy="30" r={DR} fill="none" stroke="#16A34A" stroke-width="8" stroke-dasharray="{segAward} {DC}" stroke-dashoffset={-(segOffer + segSub)} transform="rotate(-90 30 30)" />
					{/if}
				</svg>
			</div>
		</button>

		<!-- 3. Invoice (View Only) -->
		<article class="bx-card bx-kpi readonly">
			<div class="bx-card-top">
				<span class="bx-card-title">Invoice</span>
				<span class="bx-tag slate">View Only</span>
			</div>
			<div class="bx-kpi-body">
				<div class="bx-kpi-left">
					<div class="bx-big-row">
						<span class="bx-big tabular">{inv.submitted}</span>
						<span class="bx-tag amber">{inv.pending} Pending</span>
					</div>
					<div class="bx-sub-stats tabular">
						<span>Sub <strong>{inv.submitted}</strong></span>
						<span>Settle <strong>{inv.settled}</strong></span>
						<span>Pend <strong>{inv.pending}</strong></span>
					</div>
				</div>
				<div class="bx-inv-bars" aria-hidden="true">
					<span class="bx-ib teal" style="height:{invMini[0]}%" title="Submitted"></span>
					<span class="bx-ib green" style="height:{invMini[1]}%" title="Settled"></span>
					<span class="bx-ib amber" style="height:{invMini[2]}%" title="Pending"></span>
				</div>
			</div>
		</article>
	</section>

	<!-- Row 2: Signature Dual Curved Area Graph + Compact Accent Summary Panel -->
	<section class="bx-main-grid">
		<!-- Left: Smooth Dual Curved Area Chart -->
		<article class="bx-card bx-chart-card">
			<div class="bx-chart-head">
				<div>
					<h2 class="bx-section-title">Bidding Overview</h2>
					<div class="bx-leg">
						<span><i style="background:#0F766E"></i>Open Bidding</span>
						<span><i style="background:#6366F1"></i>Close Bidding</span>
					</div>
				</div>
				<div class="bx-chart-stats">
					<div>
						<span class="bx-cs-lbl">Open Award</span>
						<strong class="bx-cs-val tabular">{openAwarded}</strong>
					</div>
					<div>
						<span class="bx-cs-lbl">Close Award</span>
						<strong class="bx-cs-val tabular">{closeAwarded}</strong>
					</div>
					<div>
						<span class="bx-cs-lbl">Invoices</span>
						<strong class="bx-cs-val tabular">{inv.submitted}</strong>
					</div>
				</div>
			</div>

			<div class="bx-wave-wrap">
				<svg viewBox="0 0 {W} {H}" class="bx-wave-svg" role="img" aria-label="Open and Close Bidding trend">
					<defs>
						<linearGradient id="bxTealGrad" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stop-color="#0D9488" stop-opacity="0.34" />
							<stop offset="100%" stop-color="#0D9488" stop-opacity="0.02" />
						</linearGradient>
						<linearGradient id="bxIndigoGrad" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stop-color="#6366F1" stop-opacity="0.28" />
							<stop offset="100%" stop-color="#6366F1" stop-opacity="0.02" />
						</linearGradient>
					</defs>

					<!-- Subtle horizontal gridlines -->
					{#each [0.2, 0.45, 0.7, 0.95] as g}
						<line
							x1={PAD_X}
							x2={W - PAD_X}
							y1={PAD_T + g * (H - PAD_T - PAD_B)}
							y2={PAD_T + g * (H - PAD_T - PAD_B)}
							stroke="rgba(16,30,27,0.06)"
							stroke-width="1"
						/>
					{/each}

					<!-- Area fills -->
					<path d={closeArea} fill="url(#bxIndigoGrad)" />
					<path d={openArea} fill="url(#bxTealGrad)" />

					<!-- Smooth curves -->
					<path d={closeLine} fill="none" stroke="#6366F1" stroke-width="2.5" stroke-linecap="round" />
					<path d={openLine} fill="none" stroke="#0F766E" stroke-width="2.5" stroke-linecap="round" />

					<!-- Active vertical guide -->
					{#if tipPt}
						<line x1={tipPt.x} x2={tipPt.x} y1={PAD_T} y2={H - PAD_B} stroke="rgba(15,118,110,0.22)" stroke-dasharray="3 3" stroke-width="1.2" />
					{/if}

					<!-- Interactive dots -->
					{#each openPts as p, i}
						<circle
							cx={p.x}
							cy={p.y}
							r={i === activeIdx ? 5.5 : 3.5}
							fill="#FFFFFF"
							stroke="#0F766E"
							stroke-width="2.4"
							style="cursor:pointer"
							role="button"
							tabindex="0"
							aria-label="{months[i]}: Open {p.v}, Close {closePts[i]?.v}"
							onmouseenter={() => (activeIdx = i)}
							onclick={() => (activeIdx = i)}
							onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') activeIdx = i; }}
						/>
					{/each}
					{#each closePts as p, i}
						<circle
							cx={p.x}
							cy={p.y}
							r={i === activeIdx ? 5 : 3}
							fill="#FFFFFF"
							stroke="#6366F1"
							stroke-width="2.2"
							style="cursor:pointer"
							onmouseenter={() => (activeIdx = i)}
							onclick={() => (activeIdx = i)}
						/>
					{/each}

					<!-- Floating Tooltip Badge -->
					{#if tipPt}
						<g transform="translate({Math.min(Math.max(tipPt.x - 48, 8), W - 104)}, {Math.max(tipPt.y - 38, 2)})">
							<rect width="96" height="24" rx="12" fill="#FFFFFF" stroke="#D4E8E4" stroke-width="1" />
							<text x="48" y="15.5" text-anchor="middle" font-size="11" font-weight="700" fill="#101E1B">
								{months[activeIdx]}: {openSeries[activeIdx]} / {closeSeries[activeIdx]}
							</text>
						</g>
					{/if}
				</svg>

				<div class="bx-months">
					{#each months as m, i}
						<button type="button" class={['bx-month-btn', i === activeIdx && 'active']} onclick={() => (activeIdx = i)}>
							{m}
						</button>
					{/each}
				</div>
			</div>
		</article>

		<!-- Right: Summary List (exact accent-stripe feel from reference) -->
		<article class="bx-card bx-side-card">
			<div class="bx-card-top" style="margin-bottom:14px">
				<h2 class="bx-section-title">Quick Summary</h2>
				<span class="bx-dots" aria-hidden="true">⋯</span>
			</div>

			<div class="bx-stripe-list">
				<button type="button" class="bx-stripe-item teal" onclick={() => goto('/vendor/open-bidding')}>
					<div>
						<div class="bx-si-title">Open Bidding</div>
						<div class="bx-si-sub tabular">{openOffers} Offer · {openSubmitted} Submitted</div>
					</div>
					<span class="bx-tag green">{openAwarded} Won</span>
				</button>

				<button type="button" class="bx-stripe-item indigo" onclick={() => goto('/vendor/close-bidding')}>
					<div>
						<div class="bx-si-title">Close Bidding</div>
						<div class="bx-si-sub tabular">{closeOffers} Offer · {closeSubmitted} Submitted</div>
					</div>
					<span class="bx-tag indigo">{closeAwarded} Won</span>
				</button>

				<div class="bx-stripe-item amber">
					<div>
						<div class="bx-si-title">Invoice</div>
						<div class="bx-si-sub tabular">{inv.settled} Settled · {inv.pending} Pending</div>
					</div>
					<span class="bx-tag amber">{inv.submitted} Total</span>
				</div>
			</div>

			<button type="button" class="btn btn-primary btn-block" style="margin-top:auto" onclick={() => goto('/vendor/open-bidding')}>
				View Open Bidding
			</button>
		</article>
	</section>
</div>
