<script>
	import {
		addOrUpdateComplianceDoc,
		getActiveVendor,
		getVendorComplianceDocs,
		removeComplianceDoc,
		showToast,
		updateVendorProfile
	} from '$lib/stores/vendor.svelte.js';
	import { badgeClass, downloadTextFile, formatFileSize, getNowDateTime12 } from '$lib/utils/format.js';

	const vendor = $derived(getActiveVendor());
	const docs = $derived(getVendorComplianceDocs());

	let form = $state({});
	let docInputEl = $state(null);

	$effect(() => {
		if (vendor) {
			form = {
				name: vendor.name,
				contactName: vendor.contactName,
				email: vendor.email,
				altEmail: vendor.altEmail || '',
				phone: vendor.phone || '',
				tradeLicense: vendor.tradeLicense || '',
				tin: vendor.tin || '',
				bin: vendor.bin || '',
				address: vendor.address || '',
				bankName: vendor.bankName || '',
				bankBranch: vendor.bankBranch || '',
				accountNo: vendor.accountNo || '',
				routingNo: vendor.routingNo || ''
			};
		}
	});

	function handleSave(e) {
		e.preventDefault();
		updateVendorProfile({
			contactName: form.contactName,
			altEmail: form.altEmail,
			phone: form.phone,
			address: form.address,
			bankName: form.bankName,
			bankBranch: form.bankBranch,
			accountNo: form.accountNo,
			routingNo: form.routingNo
		});
	}

	function handleUploadDoc(e) {
		const f = e.target.files?.[0];
		if (!f) return;
		addOrUpdateComplianceDoc({
			id: `cd-${Date.now()}`,
			title: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
			filename: f.name,
			size: formatFileSize(f.size),
			status: 'Pending Review',
			expiry: '31 Dec 2027',
			updatedAt: getNowDateTime12()
		});
		e.target.value = '';
		showToast(`Uploaded ${f.name} to compliance vault.`);
	}

	function downloadDoc(doc) {
		downloadTextFile(
			doc.filename.replace(/\.pdf$/i, '.txt'),
			`VENDOR COMPLIANCE DOCUMENT\nVendor: ${vendor.name} (ERP ${vendor.erpCode})\nDocument: ${doc.title}\nFile: ${doc.filename}\nStatus: ${doc.status}\nExpiry: ${doc.expiry}`
		);
		showToast(`Downloaded ${doc.filename}`, 'info');
	}
</script>

<div class="page-header">
	<div>
		<h1 class="page-title">Company Profile</h1>
	</div>
	<div class="header-actions">
		<span class="status-badge status-green" style="padding:6px 13px;font-size:12px">
			<span class="status-dot"></span>KYC {vendor?.kycStatus} • ERP {vendor?.erpCode}
		</span>
	</div>
</div>

<div class="detail-grid">
	<form class="card" onsubmit={handleSave}>
		<h2 class="card-title" style="margin-bottom:4px">Organization &amp; Contact Information</h2>
		<p class="card-subtitle" style="margin-bottom:18px">Statutory fields synced with E-Procurement Vendor Master are read-only.</p>

		<div class="form-grid">
			<div class="form-group">
				<label class="form-label" for="pName">Legal Company Name</label>
				<input id="pName" class="form-input" value={form.name} readonly />
			</div>
			<div class="form-group">
				<label class="form-label" for="pEmail">Primary Login Email</label>
				<input id="pEmail" class="form-input" value={form.email} readonly />
			</div>
			<div class="form-group">
				<label class="form-label" for="pContact">Authorized Contact Person</label>
				<input id="pContact" class="form-input" bind:value={form.contactName} required />
			</div>
			<div class="form-group">
				<label class="form-label" for="pPhone">Phone Number</label>
				<input id="pPhone" class="form-input" bind:value={form.phone} />
			</div>
			<div class="form-group">
				<label class="form-label" for="pAlt">RFQ Notification Email</label>
				<input id="pAlt" type="email" class="form-input" bind:value={form.altEmail} />
			</div>
			<div class="form-group">
				<label class="form-label" for="pTl">Trade License No.</label>
				<input id="pTl" class="form-input tabular" value={form.tradeLicense} readonly />
			</div>
			<div class="form-group">
				<label class="form-label" for="pTin">TIN Number</label>
				<input id="pTin" class="form-input tabular" value={form.tin} readonly />
			</div>
			<div class="form-group">
				<label class="form-label" for="pBin">BIN / VAT Registration</label>
				<input id="pBin" class="form-input tabular" value={form.bin} readonly />
			</div>
			<div class="form-group span-2">
				<label class="form-label" for="pAddr">Registered Office Address</label>
				<textarea id="pAddr" class="form-textarea" style="min-height:66px" bind:value={form.address}></textarea>
			</div>
		</div>

		<h3 class="card-title" style="font-size:14px;margin:20px 0 12px;padding-top:16px;border-top:1px solid var(--border-light)">
			Bank Settlement Details
		</h3>
		<div class="form-grid">
			<div class="form-group">
				<label class="form-label" for="bName">Bank Name</label>
				<input id="bName" class="form-input" bind:value={form.bankName} />
			</div>
			<div class="form-group">
				<label class="form-label" for="bBranch">Branch Name</label>
				<input id="bBranch" class="form-input" bind:value={form.bankBranch} />
			</div>
			<div class="form-group">
				<label class="form-label" for="bAcc">Account Number</label>
				<input id="bAcc" class="form-input tabular" bind:value={form.accountNo} />
			</div>
			<div class="form-group">
				<label class="form-label" for="bRt">Routing Number</label>
				<input id="bRt" class="form-input tabular" bind:value={form.routingNo} />
			</div>
		</div>

		<div style="display:flex;justify-content:flex-end;margin-top:20px">
			<button type="submit" class="btn btn-primary">Save Changes</button>
		</div>
	</form>

	<div class="dash-col">
		<section class="card">
			<h2 class="card-title" style="margin-bottom:10px">Enlisted Categories</h2>
			<div style="display:flex;flex-wrap:wrap;gap:7px">
				{#each vendor?.categories || [] as cat}
					<span class="status-badge status-blue">{cat}</span>
				{/each}
			</div>
			<div class="kv-row" style="margin-top:12px"><span class="kv-key">Enlisted Since</span><span class="kv-val">{vendor?.enlistedSince}</span></div>
			<div class="kv-row"><span class="kv-key">Performance Rating</span><span class="kv-val">{vendor?.rating} ★</span></div>
		</section>

		<section class="card">
			<div class="card-header">
				<div>
					<h2 class="card-title">Compliance Vault</h2>
					<p class="card-subtitle">Reusable KYC &amp; quality certificates</p>
				</div>
				<button type="button" class="btn btn-soft-blue btn-xs" onclick={() => docInputEl?.click()}>
					+ Upload
				</button>
				<input type="file" class="hidden" bind:this={docInputEl} onchange={handleUploadDoc} />
			</div>

			{#each docs as d (d.id)}
				<div class="doc-row">
					<div class="doc-left">
						<span class="doc-icon green">PDF</span>
						<div style="min-width:0">
							<div class="doc-name">{d.title}</div>
							<div class="doc-meta">{d.size} • Exp {d.expiry}</div>
							<span class={['status-badge', badgeClass(d.status)]} style="margin-top:4px;font-size:10px;padding:2px 8px">
								{d.status}
							</span>
						</div>
					</div>
					<div style="display:flex;gap:6px">
						<button type="button" class="btn btn-outline btn-xs" onclick={() => downloadDoc(d)}>Download</button>
						<button
							type="button"
							class="btn btn-danger-soft btn-xs"
							onclick={() => {
								removeComplianceDoc(d.id);
								showToast(`Removed ${d.filename}`, 'info');
							}}
						>
							×
						</button>
					</div>
				</div>
			{/each}
		</section>
	</div>
</div>
