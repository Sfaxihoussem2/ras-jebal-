import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Commerces from "./pages/Commerces";
import Marketplace from "./pages/Marketplace";
import BusinessDetail from "./pages/BusinessDetail";
import ProductDetail from "./pages/ProductDetail";
import AcaciaSite from "./pages/AcaciaSite";
import Pharmacies from "./pages/Pharmacies";
import Buses from "./pages/Buses";
import Prestataires from "./pages/Prestataires";
import Immobilier from "./pages/Immobilier";
import Patrimoine from "./pages/Patrimoine";
import NatureTourisme from "./pages/NatureTourisme";
import Prieres from "./pages/Prieres";

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location]);
  return null;
}

function Router() {
  return (
    <>
      <ScrollToTop />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/commerces" component={Commerces} />
        <Route path="/commerces/:slug/site" component={AcaciaSite} />
        <Route path="/commerces/:slug" component={BusinessDetail} />
        <Route path="/marketplace" component={Marketplace} />
        <Route path="/pharmacies" component={Pharmacies} />
        <Route path="/buses" component={Buses} />
        <Route path="/prestataires" component={Prestataires} />
        <Route path="/immobilier" component={Immobilier} />
        <Route path="/patrimoine" component={Patrimoine} />
        <Route path="/nature-tourisme" component={NatureTourisme} />
        <Route path="/prieres" component={Prieres} />
        <Route path="/produits/:slug" component={ProductDetail} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function App() {
  useEffect(() => { const locale = localStorage.getItem("rj-locale") || "ar"; document.documentElement.lang = locale; document.documentElement.dir = locale === "ar" ? "rtl" : "ltr"; }, []);
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><Toaster/><Router/></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
export default App;
