declare global {
	namespace App {
		interface Locals {
			user: { id: number; username: string; displayName: string; tz: string; theme: string; avatar: string; role: string; onboarded: boolean } | null;
		}
	}
}
export {};
