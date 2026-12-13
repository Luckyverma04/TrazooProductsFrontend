import { AppBoundary, SessionRedirect } from "./components/AppBoundary";
import ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import './index.css';

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <SessionRedirect />
    <AppBoundary><App /></AppBoundary>
  </BrowserRouter>
);
