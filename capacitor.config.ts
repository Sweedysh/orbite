import type { CapacitorConfig } from '@capacitor/cli';

// App Android : une coquille native qui ouvre le site de production.
// L'adresse peut être changée au moment de la compilation : ORBITE_APP_URL=https://... npx cap sync
const url = process.env.ORBITE_APP_URL ?? 'https://orbite.arsenic.codes';

const config: CapacitorConfig = {
	appId: 'codes.arsenic.orbite',
	appName: 'Orbite',
	// Page locale affichée seulement si le serveur est injoignable (pas d'internet, etc.).
	webDir: 'mobile',
	server: {
		url,
		cleartext: false,
		errorPath: 'hors-ligne.html',
		allowNavigation: [new URL(url).host]
	},
	plugins: {
		SystemBars: {
			// Le site gère lui-même les marges (env(safe-area-inset-*)), en plein écran.
			insetsHandling: 'native',
			initialViewportFitValueHint: 'cover',
			style: 'DARK'
		}
	},
	android: {
		backgroundColor: '#0a1230',
		appendUserAgent: 'OrbiteApp/1.0'
	}
};

export default config;
