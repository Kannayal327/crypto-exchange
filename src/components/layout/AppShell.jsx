import { Outlet } from "react-router-dom";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import "./AppShell.css";

export default function AppShell() {
  return (
    <div className="app-shell">
      <SiteHeader />
      <main className="app-shell__content">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
