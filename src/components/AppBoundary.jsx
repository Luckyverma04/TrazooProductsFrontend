import React from "react";
import { useNavigate } from "react-router-dom";

export class AppBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main role="alert" className="mx-auto max-w-xl p-10">
      <h1 className="text-xl font-bold">This page could not load</h1>
      <button className="mt-4 rounded border p-3" onClick={() => window.location.reload()}>Reload page</button>
      <a className="ml-4 underline" href="/">Return home</a>
    </main>;
  }
}

export function SessionRedirect() {
  const navigate = useNavigate();
  React.useLayoutEffect(() => {
    const redirect = event => navigate(event.detail, { replace: true });
    window.addEventListener("session-ended", redirect);
    return () => window.removeEventListener("session-ended", redirect);
  }, [navigate]);
  return null;
}

