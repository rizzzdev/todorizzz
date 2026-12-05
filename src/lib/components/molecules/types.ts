export interface ToastItem {
	id: string;
	message: string;
	type?: 'success' | 'error' | 'info';
	actionText?: string;
	onAction?: () => void;
	durationMs?: number;
}

export interface SelectOption {
	value: string;
	label: string;
	icon?: string;
	badge?: string;
	badgeClass?: string;
}
