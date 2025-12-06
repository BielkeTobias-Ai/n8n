import { inject, onBeforeMount, ref } from 'vue';
import type { InjectionKey, Plugin } from 'vue';

const chartJsLoaderSymbol: InjectionKey<() => Promise<void>> = Symbol('chart-js-loader');

let chartRegistrationPromise: Promise<void> | null = null;
let isChartRegistered = false;

export const ensureChartJsRegistered = async (): Promise<void> => {
	if (isChartRegistered) {
		return;
	}

	if (!chartRegistrationPromise) {
		chartRegistrationPromise = import('chart.js')
			.then(
				({
					Chart,
					Title,
					Tooltip,
					Legend,
					BarElement,
					LineElement,
					PointElement,
					CategoryScale,
					LinearScale,
					LineController,
				}) => {
					Chart.register(
						CategoryScale,
						LinearScale,
						BarElement,
						LineElement,
						PointElement,
						Title,
						Tooltip,
						Legend,
						LineController,
					);
					isChartRegistered = true;
				},
			)
			.catch((error) => {
				chartRegistrationPromise = null;
				throw error;
			});
	}

	await chartRegistrationPromise;
};

export const ChartJSPlugin: Plugin = {
	install(app) {
		app.provide(chartJsLoaderSymbol, ensureChartJsRegistered);
	},
};

export const useChartJsReady = () => {
	const ensureCharts = inject(chartJsLoaderSymbol, ensureChartJsRegistered);
	const isChartJsReady = ref(false);

	const loadCharts = async () => {
		if (isChartJsReady.value) return;
		await ensureCharts();
		isChartJsReady.value = true;
	};

	onBeforeMount(() => {
		void loadCharts();
	});

	return {
		isChartJsReady,
		ensureChartJsReady: loadCharts,
	};
};
