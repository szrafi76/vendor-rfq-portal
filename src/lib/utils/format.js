export function fmtMoney(n, dec = 2) {
	return Number(n || 0).toLocaleString('en-US', {
		minimumFractionDigits: dec,
		maximumFractionDigits: dec
	});
}

export function fmtInt(n) {
	return Math.round(Number(n || 0)).toLocaleString('en-US');
}

export function fmtBdtCompact(amount) {
	const v = Number(amount || 0);
	if (v >= 10000000) return `BDT ${(v / 10000000).toFixed(2)} Cr`;
	if (v >= 100000) return `BDT ${(v / 100000).toFixed(2)} L`;
	return `BDT ${fmtInt(v)}`;
}

export function getNow12Hour() {
	const d = new Date();
	const h24 = d.getHours();
	const period = h24 >= 12 ? 'PM' : 'AM';
	const h12 = h24 % 12 || 12;
	const mm = String(d.getMinutes()).padStart(2, '0');
	return `${h12}:${mm} ${period}`;
}

export function getNowDateTime12() {
	const d = new Date();
	const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${getNow12Hour()}`;
}

export function badgeClass(status) {
	const s = String(status || '').toLowerCase();
	if (
		s.includes('cancel') ||
		s.includes('reject') ||
		s.includes('not awarded') ||
		s.includes('non-complied') ||
		s.includes('overdue') ||
		s.includes('expired')
	) {
		return 'status-red';
	}
	if (
		s.includes('award') ||
		s.includes('submitted') ||
		s.includes('complied') ||
		s.includes('verified') ||
		s.includes('live') ||
		s.includes('active') ||
		s.includes('po issued') ||
		s.includes('processed') ||
		s.includes('accepted')
	) {
		return 'status-green';
	}
	if (
		s.includes('closing') ||
		s.includes('pending') ||
		s.includes('evaluation') ||
		s.includes('review') ||
		s.includes('under') ||
		s.includes('in progress') ||
		s.includes('draft')
	) {
		return 'status-amber';
	}
	if (s.includes('auction') || s.includes('bidding') || s.includes('open')) {
		return 'status-blue';
	}
	if (s.includes('closed')) {
		return 'status-slate';
	}
	return 'status-blue';
}

export function formatFileSize(bytes) {
	const b = Number(bytes || 0);
	if (b < 1024) return `${b} B`;
	if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
	return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8;') {
	const blob = new Blob([content], { type: mime });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function exportCsv(filename, rows) {
	const csv = rows
		.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
		.join('\n');
	downloadTextFile(filename, csv, 'text/csv;charset=utf-8;');
}

export const esc = (s) =>
	String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
