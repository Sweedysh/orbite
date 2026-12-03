declare global {
	namespace App {
		interface Locals {
			/** Apparence choisie sur cet appareil (témoin), jamais enregistrée en base. */
			appearance: { theme: string; avatar: string };
			user: { id: number; username: string; displayName: string; tz: string; role: string; onboarded: boolean } | null;
		}
	}
}
export {};
