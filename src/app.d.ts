import type { User } from '$lib/modules/auth/types';

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			requestId: string;
			userSessionId?: string;
			userRole?: string;
			user?: Omit<User, 'passwordHash'>;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
