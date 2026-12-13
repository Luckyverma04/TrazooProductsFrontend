import { Component, lazy, Suspense } from "react";

const DashboardCharts = lazy(() => import("./DashboardCharts"));

export class WidgetBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="status" className="rounded-xl bg-stone-50 p-4 text-sm text-gray-700">
        This widget is unavailable.
        <button type="button" className="ml-2 underline" onClick={() => this.setState({ failed: false })}>
          Retry
        </button>
      </div>
    );
  }
}

export default function ChartWidget(props) {
  return (
    <WidgetBoundary>
      <Suspense fallback={<p role="status" className="p-3 text-sm text-gray-600">Loading chart...</p>}>
        <DashboardCharts {...props} />
      </Suspense>
    </WidgetBoundary>
  );
}
