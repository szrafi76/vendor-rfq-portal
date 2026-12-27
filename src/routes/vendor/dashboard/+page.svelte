<script>
	import { goto } from '$app/navigation';
	import {
		getActiveRfqs,
		getActiveVendor,
		getInvitedRfqs,
		getMyOpenBiddingRank,
		getRfqVendorStatus,
		getSubmissionsByType
	} from '$lib/stores/vendor.svelte.js';
	import { getCountdownText, isClosingSoon } from '$lib/data/eprocRfqBridge.js';

	const vendor = $derived(getActiveVendor());
	const invitedAll = $derived(getInvitedRfqs());
	const activeRfqs = $derived(getActiveRfqs());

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

	// 3. Purchase Orders summary (view-only)
	const poSeedByEmail = {
		'sales@deltaagro.example': { total: 6, open: 2, completed: 4 },
		'sales@bengaldairy.example': { total: 4, open: 1, completed: 3 },
		'arif@rupsha.example': { total: 2, open: 1, completed: 1 },
		'bids@hygienechem.example': { total: 5, open: 1, completed: 4 }
	};
	const po = $derived(
		poSeedByEmail[String(vendor?.email || '').toLowerCase()] || {
			total: 0,
			open: 0,
			completed: 0
		}
	);

	// 4. Invoice summary (view-only)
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

	let period = $state('This Month');

	const greeting = $derived.by(() => {
		const h = new Date().getHours();
		if (h < 12) return 'Good morning';
		if (h < 17) return 'Good afternoon';
		return 'Good evening';
	});

	const todayFormatted = $derived(
		new Date().toLocaleDateString('en-GB', {
			weekday: 'long',
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		})
	);

	function pad2(n) {
		return String(n ?? 0).padStart(2, '0');
	}

	// Priority action list sorted by soonest deadline
	const attentionList = $derived(
		[...activeRfqs]
			.sort((a, b) => new Date(a.dueAtIso).getTime() - new Date(b.dueAtIso).getTime())
			.slice(0, 3)
	);

	// Monthly rounded bar trend (interactive peak bar + dark tooltip)
	const trendSeries = $derived([
		{ m: 'Jul', open: 2, close: 1, total: 3 },
		{ m: 'Aug', open: 3, close: 2, total: 5 },
		{ m: 'Sep', open: 2, close: 3, total: 5 },
		{ m: 'Oct', open: 4, close: 2, total: 6 },
		{ m: 'Nov', open: Math.max(4, openOffers + 3), close: Math.max(3, closeOffers), total: Math.max(7, openOffers + closeOffers + 3) },
		{ m: 'Dec', open: openOffers + openSubmitted, close: closeOffers + closeSubmitted, total: Math.max(4, openOffers + closeOffers) }
	]);
	let activeMonthIdx = $state(4);
	const maxTrend = $derived(Math.max(10, ...trendSeries.map((d) => d.total)));
	const activeMonth = $derived(trendSeries[activeMonthIdx] || trendSeries[4]);

	// 7-day strip starting today
	const weekDays = $derived.by(() => {
		const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
		const out = [];
		const base = new Date();
		base.setHours(0, 0, 0, 0);
		for (let i = 0; i < 7; i++) {
			const d = new Date(base.getTime() + i * 86400000);
			const hasDue = activeRfqs.some((r) => {
				const rd = new Date(r.dueAtIso);
				return rd.getFullYear() === d.getFullYear() && rd.getMonth() === d.getMonth() && rd.getDate() === d.getDate();
			});
			out.push({
				day: days[d.getDay()],
				date: d.getDate(),
				isToday: i === 0,
				hasDue
			});
		}
		return out;
	});

	const weekRangeLabel = $derived.by(() => {
		const s = new Date();
		const e = new Date(s.getTime() + 6 * 86400000);
		const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
		return `${fmt(s)} – ${fmt(e)}`;
	});

	// Horizontal breakdown rows (all 4 modules cleanly represented)
	const breakdownRows = $derived([
		{ group: 'Open Bidding', label: 'Open Offers', val: openOffers, max: Math.max(openOffers, closeOffers, 6), color: '#0F766E' },
		{ group: 'Open Bidding', label: 'Open Submitted', val: openSubmitted, max: Math.max(openOffers, 4), color: '#14B8A6' },
		{ group: 'Open Bidding', label: 'Open Awarded', val: openAwarded, max: Math.max(openOffers, 4), color: '#16A34A' },
		{ group: 'Close Bidding', label: 'Close Offers', val: closeOffers, max: Math.max(closeOffers, 6), color: '#4F46E5' },
		{ group: 'Close Bidding', label: 'Close Submitted', val: closeSubmitted, max: Math.max(closeOffers, 4), color: '#6366F1' },
		{ group: 'Close Bidding', label: 'Close Awarded', val: closeAwarded, max: Math.max(closeOffers, 4), color: '#818CF8' },
		{ group: 'Purchase Orders', label: 'PO Open', val: po.open, max: Math.max(po.total, 6), color: '#0284C7' },
		{ group: 'Purchase Orders', label: 'PO Completed', val: po.completed, max: Math.max(po.total, 6), color: '#0EA5E9' },
		{ group: 'Invoice', label: 'Invoice Submitted', val: inv.submitted, max: Math.max(inv.submitted, 12), color: '#0F766E' },
		{ group: 'Invoice', label: 'Invoice Settled', val: inv.settled, max: Math.max(inv.submitted, 12), color: '#16A34A' },
		{ group: 'Invoice', label: 'Invoice Pending', val: inv.pending, max: Math.max(inv.submitted, 12), color: '#D97706' }
	]);

	function barWidth(val, max) {
		if (!val) return 4;
		return Math.max(8, Math.min(100, Math.round((val / Math.max(1, max)) * 100)));
	}

	// Bottom Analytics Row: Big Donut % Ring + Sharp Peak Area Chart + Mini Progress/Bars
	let ringMode = $state('invoice'); // 'invoice' | 'po'
	const ringPct = $derived(
		ringMode === 'invoice'
			? inv.submitted > 0 ? Math.round((inv.settled / inv.submitted) * 100) : 0
			: po.total > 0 ? Math.round((po.completed / po.total) * 100) : 0
	);
	const ringMeta = $derived(
		ringMode === 'invoice'
			? {
					label: 'Invoice Settled',
					aVal: inv.settled,
					aLbl: 'Settled',
					aPct: inv.submitted > 0 ? Math.round((inv.settled / inv.submitted) * 100) : 0,
					bVal: inv.pending,
					bLbl: 'Pending',
					bPct: inv.submitted > 0 ? Math.round((inv.pending / inv.submitted) * 100) : 0,
					color: '#0F766E',
					track: '#E6F4F2'
				}
			: {
					label: 'PO Completed',
					aVal: po.completed,
					aLbl: 'Completed',
					aPct: po.total > 0 ? Math.round((po.completed / po.total) * 100) : 0,
					bVal: po.open,
					bLbl: 'Open',
					bPct: po.total > 0 ? Math.round((po.open / po.total) * 100) : 0,
					color: '#0284C7',
					track: '#E0F2FE'
				}
	);
	const BIG_R = 54;
	const BIG_C = 2 * Math.PI * BIG_R;
	const bigDash = $derived((ringPct / 100) * BIG_C);

	// Sharp angular peak area chart (Jul - Dec)
	const peakSeries = $derived([
		{ lbl: 'Jul', v: 32 },
		{ lbl: 'Aug', v: 74 },
		{ lbl: 'Sep', v: 38 },
		{ lbl: 'Oct', v: 52 },
		{ lbl: 'Nov', v: Math.min(98, 70 + openOffers * 8) },
		{ lbl: 'Dec', v: Math.min(95, 42 + closeOffers * 9) }
	]);
	const PW = 420;
	const PH = 152;
	const PPX = 16;
	const PPY = 14;
	const peakPts = $derived(
		peakSeries.map((d, i) => ({
			...d,
			x: PPX + (i * (PW - PPX * 2)) / (peakSeries.length - 1),
			y: PPY + (1 - d.v / 100) * (PH - PPY - 20)
		}))
	);
	const peakLine = $derived(peakPts.map((p) => `${p.x},${p.y}`).join(' '));
	const peakArea = $derived(
		`${PPX},${PH - 20} ${peakLine} ${PW - PPX},${PH - 20}`
	);
	let activePeakIdx = $state(4);
	const activePeak = $derived(peakPts[activePeakIdx] || peakPts[4]);

	// Mini bottom bar strip
	const miniBars = $derived([
		{ m: 'J', v: 46 },
		{ m: 'A', v: 30 },
		{ m: 'S', v: 64 },
		{ m: 'O', v: 92 },
		{ m: 'N', v: 38 },
		{ m: 'D', v: 68 }
	]);
	const openSubPct = $derived(openOffers > 0 ? Math.min(100, Math.round((openSubmitted / openOffers) * 100)) : 0);
	const poDonePct = $derived(po.total > 0 ? Math.round((po.completed / po.total) * 100) : 0);
	const invDonePct = $derived(inv.submitted > 0 ? Math.round((inv.settled / inv.submitted) * 100) : 0);
</script>

<div class="ep-dash">
	<!-- Greeting Row -->
	<div class="ep-greet">
		<div>
			<h1 class="ep-title">{greeting}, {vendor?.contactName?.split(' ')[0] || 'Vendor'}</h1>
			<p class="ep-sub">{todayFormatted}</p>
		</div>
		<select class="ep-period-sel" bind:value={period} aria-label="Dashboard timeframe">
			<option value="This Month">This Month</option>
			<option value="Last 3 Months">Last 3 Months</option>
			<option value="All Time">All Time</option>
		</select>
	</div>

	<!-- Row 1: 4 Sparkline KPI Cards (Open Bidding | Close Bidding | PO | Invoice) -->
	<section class="ep-kpi-grid" aria-label="Procurement summary metrics">
		<!-- 1. Open Bidding -->
		<button type="button" class="ep-kpi-card" onclick={() => goto('/vendor/open-bidding')}>
			<div class="ep-kpi-head">
				<span class="ep-kpi-ico teal" aria-hidden="true">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h4l3-7 4 14 3-7h4" /></svg>
				</span>
				<span class="ep-kpi-name">Open Bidding</span>
			</div>
			<div class="ep-kpi-body">
				<div class="ep-kpi-left">
					<div class="ep-kpi-num-row">
						<span class="ep-kpi-num tabular">{pad2(openOffers)}</span>
						<span class="ep-pill green">{openAwarded} Award</span>
					</div>
					<span class="ep-kpi-foot tabular">{openOffers} offer · {openSubmitted} sub · {openAwarded} won</span>
				</div>
				<svg viewBox="0 0 80 30" class="ep-spark" aria-hidden="true">
					<defs>
						<linearGradient id="spTeal" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stop-color="#0F766E" stop-opacity="0.22" />
							<stop offset="100%" stop-color="#0F766E" stop-opacity="0" />
						</linearGradient>
					</defs>
					<path d="M2,26 L18,22 L34,24 L50,14 L66,16 L78,6 L78,30 L2,30 Z" fill="url(#spTeal)" />
					<path d="M2,26 L18,22 L34,24 L50,14 L66,16 L78,6" fill="none" stroke="#0F766E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			</div>
		</button>

		<!-- 2. Close Bidding -->
		<button type="button" class="ep-kpi-card" onclick={() => goto('/vendor/close-bidding')}>
			<div class="ep-kpi-head">
				<span class="ep-kpi-ico indigo" aria-hidden="true">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="9" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>
				</span>
				<span class="ep-kpi-name">Close Bidding</span>
			</div>
			<div class="ep-kpi-body">
				<div class="ep-kpi-left">
					<div class="ep-kpi-num-row">
						<span class="ep-kpi-num tabular">{pad2(closeOffers)}</span>
						<span class="ep-pill indigo">{closeAwarded} Award</span>
					</div>
					<span class="ep-kpi-foot tabular">{closeOffers} offer · {closeSubmitted} sub · {closeAwarded} won</span>
				</div>
				<svg viewBox="0 0 80 30" class="ep-spark" aria-hidden="true">
					<defs>
						<linearGradient id="spIndigo" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stop-color="#4F46E5" stop-opacity="0.22" />
							<stop offset="100%" stop-color="#4F46E5" stop-opacity="0" />
						</linearGradient>
					</defs>
					<path d="M2,25 L16,22 L30,17 L48,18 L64,10 L78,8 L78,30 L2,30 Z" fill="url(#spIndigo)" />
					<path d="M2,25 L16,22 L30,17 L48,18 L64,10 L78,8" fill="none" stroke="#4F46E5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			</div>
		</button>

		<!-- 3. Purchase Orders (View Only) -->
		<article class="ep-kpi-card readonly">
			<div class="ep-kpi-head">
				<span class="ep-kpi-ico sky" aria-hidden="true">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /></svg>
				</span>
				<span class="ep-kpi-name">Purchase Orders</span>
			</div>
			<div class="ep-kpi-body">
				<div class="ep-kpi-left">
					<div class="ep-kpi-num-row">
						<span class="ep-kpi-num tabular">{pad2(po.total)}</span>
						<span class="ep-pill sky">{po.open} Open</span>
					</div>
					<span class="ep-kpi-foot tabular">{po.total} total · {po.open} open · {po.completed} done</span>
				</div>
				<svg viewBox="0 0 80 30" class="ep-spark" aria-hidden="true">
					<defs>
						<linearGradient id="spSky" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stop-color="#0284C7" stop-opacity="0.22" />
							<stop offset="100%" stop-color="#0284C7" stop-opacity="0" />
						</linearGradient>
					</defs>
					<path d="M2,27 L20,21 L38,16 L56,12 L78,5 L78,30 L2,30 Z" fill="url(#spSky)" />
					<path d="M2,27 L20,21 L38,16 L56,12 L78,5" fill="none" stroke="#0284C7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			</div>
		</article>

		<!-- 4. Invoice (View Only) -->
		<article class="ep-kpi-card readonly">
			<div class="ep-kpi-head">
				<span class="ep-kpi-ico green" aria-hidden="true">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></svg>
				</span>
				<span class="ep-kpi-name">Invoice</span>
			</div>
			<div class="ep-kpi-body">
				<div class="ep-kpi-left">
					<div class="ep-kpi-num-row">
						<span class="ep-kpi-num tabular">{pad2(inv.submitted)}</span>
						<span class="ep-pill amber">{inv.pending} Pending</span>
					</div>
					<span class="ep-kpi-foot tabular">{inv.submitted} sub · {inv.settled} settle · {inv.pending} pend</span>
				</div>
				<svg viewBox="0 0 80 30" class="ep-spark" aria-hidden="true">
					<defs>
						<linearGradient id="spGreen" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stop-color="#16A34A" stop-opacity="0.22" />
							<stop offset="100%" stop-color="#16A34A" stop-opacity="0" />
						</linearGradient>
					</defs>
					<path d="M2,27 L18,23 L36,19 L54,13 L78,5 L78,30 L2,30 Z" fill="url(#spGreen)" />
					<path d="M2,27 L18,23 L36,19 L54,13 L78,5" fill="none" stroke="#16A34A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			</div>
		</article>
	</section>

	<!-- Row 2: Hero Analytics (Big % Donut Ring | Sharp Peak Area Chart | Completion + Mini Bars) -->
	<section class="ep-extra-grid" aria-label="Performance ring and activity chart">
		<!-- Card 1: Big Percentage Donut Ring -->
		<article class="ep-panel ep-donut-card">
			<div class="ep-panel-head">
				<div>
					<h2 class="ep-panel-title">Fulfillment Rate</h2>
					<p class="ep-panel-sub">{ringMeta.label}</p>
				</div>
				<div class="ep-seg-toggle" role="tablist" aria-label="Select rate">
					<button type="button" role="tab" aria-selected={ringMode === 'invoice'} class={['ep-seg-btn', ringMode === 'invoice' && 'active']} onclick={() => (ringMode = 'invoice')}>
						Invoice
					</button>
					<button type="button" role="tab" aria-selected={ringMode === 'po'} class={['ep-seg-btn', ringMode === 'po' && 'active']} onclick={() => (ringMode = 'po')}>
						PO
					</button>
				</div>
			</div>

			<div class="ep-big-ring-wrap">
				<svg viewBox="0 0 132 132" class="ep-big-ring-svg" aria-hidden="true">
					<circle cx="66" cy="66" r={BIG_R} fill="none" stroke={ringMeta.track} stroke-width="9" />
					<circle
						cx="66"
						cy="66"
						r={BIG_R}
						fill="none"
						stroke={ringMeta.color}
						stroke-width="9"
						stroke-linecap="round"
						stroke-dasharray="{bigDash} {BIG_C}"
						transform="rotate(-90 66 66)"
						class="ep-ring-anim"
					/>
				</svg>
				<div class="ep-big-ring-center">
					<strong class="tabular">{ringPct}%</strong>
					<span>{ringMeta.aLbl}</span>
				</div>
			</div>

			<div class="ep-ring-stats">
				<div class="ep-rs-row">
					<strong class="tabular ep-rs-num">{ringMeta.aVal}</strong>
					<span class="ep-rs-lbl">{ringMeta.aLbl}</span>
					<div class="ep-rs-track"><span style="width:{ringMeta.aPct}%;background:{ringMeta.color}"></span></div>
				</div>
				<div class="ep-rs-row">
					<strong class="tabular ep-rs-num">{ringMeta.bVal}</strong>
					<span class="ep-rs-lbl">{ringMeta.bLbl}</span>
					<div class="ep-rs-track"><span style="width:{ringMeta.bPct}%;background:#CBD5E1"></span></div>
				</div>
			</div>
		</article>

		<!-- Card 2: Sharp Peak Area Line Chart -->
		<article class="ep-panel ep-peak-card">
			<div class="ep-panel-head">
				<div>
					<h2 class="ep-panel-title">Bidding Activity Peak</h2>
					<p class="ep-panel-sub">6-month participation index</p>
				</div>
				{#if activePeak}
					<span class="ep-pill teal tabular">{activePeak.lbl}: {activePeak.v}%</span>
				{/if}
			</div>

			<div class="ep-peak-wrap">
				<svg viewBox="0 0 {PW} {PH}" class="ep-peak-svg" role="img" aria-label="Bidding activity peak trend">
					<defs>
						<linearGradient id="epPeakFill" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stop-color="#0D9488" stop-opacity="0.32" />
							<stop offset="100%" stop-color="#0D9488" stop-opacity="0.02" />
						</linearGradient>
					</defs>

					{#each [0, 0.25, 0.5, 0.75, 1] as g}
						<line
							x1={PPX}
							x2={PW - PPX}
							y1={PPY + g * (PH - PPY - 20)}
							y2={PPY + g * (PH - PPY - 20)}
							stroke="#EDF3F2"
							stroke-width="1"
						/>
					{/each}

					<polygon points={peakArea} fill="url(#epPeakFill)" />
					<polyline points={peakLine} fill="none" stroke="#0F766E" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />

					{#each peakPts as p, i (p.lbl)}
						<circle
							cx={p.x}
							cy={p.y}
							r={i === activePeakIdx ? 5 : 3.2}
							fill="#FFFFFF"
							stroke="#0F766E"
							stroke-width="2.2"
							style="cursor:pointer"
							role="button"
							tabindex="0"
							aria-label="{p.lbl}: {p.v}%"
							onmouseenter={() => (activePeakIdx = i)}
							onclick={() => (activePeakIdx = i)}
							onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') activePeakIdx = i; }}
						/>
						<text
							x={p.x}
							y={PH - 3}
							text-anchor="middle"
							font-size="10.5"
							font-weight={i === activePeakIdx ? '700' : '600'}
							fill={i === activePeakIdx ? '#0F766E' : '#7C8E89'}
						>
							{p.lbl}
						</text>
					{/each}
				</svg>
			</div>
		</article>

		<!-- Card 3: Stacked Progress + Mini Vertical Bars -->
		<div class="ep-stack-col">
			<article class="ep-panel ep-mini-panel">
				<div class="ep-panel-head" style="margin-bottom:2px">
					<h2 class="ep-panel-title">Key Completion</h2>
					<span class="ep-date-range tabular">Live</span>
				</div>
				<div class="ep-comp-list">
					<div class="ep-comp-row">
						<span>Open Bids Submitted</span>
						<div class="ep-comp-track"><i style="width:{openSubPct}%;background:#0F766E"></i></div>
						<strong class="tabular">{openSubPct}%</strong>
					</div>
					<div class="ep-comp-row">
						<span>PO Completed</span>
						<div class="ep-comp-track"><i style="width:{poDonePct}%;background:#0284C7"></i></div>
						<strong class="tabular">{poDonePct}%</strong>
					</div>
					<div class="ep-comp-row">
						<span>Invoice Settled</span>
						<div class="ep-comp-track"><i style="width:{invDonePct}%;background:#16A34A"></i></div>
						<strong class="tabular">{invDonePct}%</strong>
					</div>
				</div>
			</article>

			<article class="ep-panel ep-mini-panel">
				<div class="ep-panel-head" style="margin-bottom:2px">
					<h2 class="ep-panel-title">Monthly Activity</h2>
					<span class="ep-pill green">Peak Oct</span>
				</div>
				<div class="ep-mbars-grid" aria-hidden="true">
					{#each miniBars as mb, i}
						<div class="ep-mbar-col">
							<span class={['ep-mbar', i === 3 && 'peak']} style="height:{mb.v}%"></span>
							<span class="ep-mbar-lbl">{mb.m}</span>
						</div>
					{/each}
				</div>
			</article>
		</div>
	</section>

	<!-- Row 3: Action Queue, Monthly Trend + Schedule, Status Breakdown -->
	<section class="ep-main-grid">
		<!-- Column 1: Needs Your Attention -->
		<article class="ep-panel">
			<div class="ep-panel-head">
				<h2 class="ep-panel-title">Needs Your Attention</h2>
				<span class="ep-pill teal">{attentionList.length + (inv.pending > 0 ? 1 : 0)} Items</span>
			</div>

			<div class="ep-att-list">
				{#each attentionList as r (r.code)}
					{@const isOpen = r.biddingType === 'open'}
					{@const soon = isClosingSoon(r)}
					{@const st = getRfqVendorStatus(r)}
					{@const rk = isOpen ? getMyOpenBiddingRank(r) : null}
					{@const lineCnt = r.items?.length || 1}
					<div class="ep-att-card">
						<div class="ep-att-top">
							<span class={['ep-att-tag', isOpen ? 'teal' : 'indigo']}>
								{isOpen ? 'OPEN BIDDING' : 'CLOSE BIDDING'}
							</span>
							<span class={['ep-att-due', soon && 'urgent']}>{getCountdownText(r)}</span>
						</div>
						<div class="ep-att-body">
							<div style="min-width:0">
								<div class="ep-att-title">{r.title} ({r.code})</div>
								<div class="ep-att-sub">
									{lineCnt} {lineCnt > 1 ? 'products' : 'product'}{#if isOpen && rk} · Rank #{rk}{:else} · {st}{/if}
								</div>
							</div>
							<button
								type="button"
								class={st === 'Submitted' ? 'btn btn-outline btn-xs' : 'btn btn-primary btn-xs'}
								onclick={() => goto(`/vendor/rfqs/${r.code}`)}
							>
								{isOpen ? (st === 'Submitted' ? 'Update' : 'Bid Now') : (st === 'Submitted' ? 'Edit' : 'Quote')}
							</button>
						</div>
					</div>
				{/each}

				{#if inv.pending > 0}
					<div class="ep-att-warn">
						<div class="ep-att-warn-title">{inv.pending} Invoices Pending Settlement</div>
						<div class="ep-att-warn-sub">{inv.settled} of {inv.submitted} invoices already settled · View Only</div>
					</div>
				{/if}
			</div>

			<button type="button" class="ep-foot-link" onclick={() => goto('/vendor/open-bidding')}>
				View All Open Bidding →
			</button>
		</article>

		<!-- Column 2: Monthly Trend + This Week's Schedule -->
		<div class="ep-mid-col">
			<article class="ep-panel">
				<div class="ep-panel-head">
					<div>
						<h2 class="ep-panel-title">Monthly Bidding Trend</h2>
						<p class="ep-panel-sub">Open &amp; close bidding volume ({period})</p>
					</div>
					<button type="button" class="btn btn-outline btn-xs" onclick={() => goto('/vendor/open-bidding/history')}>
						See Details
					</button>
				</div>

				<div class="ep-trend-leg">
					<span><i style="background:#D9E6E4"></i>Previous</span>
					<span><i style="background:#0F766E"></i>Selected Peak</span>
				</div>

				<div class="ep-bar-chart">
					<div class="ep-bar-grid">
						{#each trendSeries as d, i (d.m)}
							{@const hPct = Math.max(16, Math.round((d.total / maxTrend) * 100))}
							{@const isAct = i === activeMonthIdx}
							<button
								type="button"
								class={['ep-vbar-btn', isAct && 'active']}
								aria-label="{d.m} 2026: {d.total} RFQs ({d.open} open, {d.close} close)"
								onmouseenter={() => (activeMonthIdx = i)}
								onclick={() => (activeMonthIdx = i)}
							>
								<span class="ep-vbar-track">
									<span class={['ep-vbar', isAct && 'peak']} style="height:{hPct}%"></span>
								</span>
								<span class="ep-vbar-lbl">{d.m}</span>
							</button>
						{/each}

						<!-- Dark Floating Callout Card (matching reference) -->
						{#if activeMonth}
							<div
								class="ep-callout"
								style="left:{Math.min(Math.max(((activeMonthIdx + 0.5) / trendSeries.length) * 100, 22), 78)}%"
							>
								<span class="ep-co-top">{activeMonth.m} 2026 · Volume</span>
								<strong class="ep-co-val tabular">{activeMonth.total} RFQs</strong>
								<span class="ep-co-sub tabular">{activeMonth.open} open · {activeMonth.close} close</span>
							</div>
						{/if}
					</div>
				</div>
			</article>

			<article class="ep-panel">
				<div class="ep-panel-head">
					<h2 class="ep-panel-title">This Week's Schedule</h2>
					<span class="ep-date-range">{weekRangeLabel}</span>
				</div>

				<div class="ep-week-strip">
					{#each weekDays as wd}
						<div class={['ep-wday', wd.isToday && 'today']}>
							<span class="ep-wd-lbl">{wd.day}</span>
							<strong class="ep-wd-num tabular">{wd.date}</strong>
							{#if wd.hasDue}
								<span class="ep-wd-dot"></span>
							{/if}
						</div>
					{/each}
				</div>

				<div class="ep-sched-list">
					{#each attentionList as r (r.code)}
						{@const soon = isClosingSoon(r)}
						<button type="button" class="ep-sched-row" onclick={() => goto(`/vendor/rfqs/${r.code}`)}>
							<div style="min-width:0;text-align:left">
								<div class="ep-sc-title">{r.title}</div>
								<div class="ep-sc-code">{r.code}</div>
							</div>
							<div style="text-align:right;flex-shrink:0">
								<div class="ep-sc-date tabular">{r.deadlineDate}</div>
								<div class={['ep-sc-cnt', soon && 'urgent']}>{getCountdownText(r)}</div>
							</div>
						</button>
					{/each}
				</div>
			</article>
		</div>

		<!-- Column 3: Status Breakdown (Horizontal Progress Bars) -->
		<article class="ep-panel">
			<div class="ep-panel-head">
				<div style="min-width:0">
					<h2 class="ep-panel-title">Status Breakdown</h2>
					<p class="ep-panel-sub">Bidding, PO &amp; Invoice counts</p>
				</div>
				<button type="button" class="ep-link-btn" onclick={() => goto('/vendor/open-bidding')}>
					Open →
				</button>
			</div>

			<div class="ep-brk-list">
				{#each breakdownRows as row (row.label)}
					<div class="ep-brk-row">
						<div class="ep-brk-top">
							<span class="ep-brk-lbl">{row.label}</span>
							<strong class="ep-brk-val tabular">{row.val}</strong>
						</div>
						<div class="ep-brk-track">
							<span class="ep-brk-fill" style="width:{barWidth(row.val, row.max)}%;background:{row.color}"></span>
						</div>
					</div>
				{/each}
			</div>
		</article>
	</section>
</div>
