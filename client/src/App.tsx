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
import ImmobilierListings from "./pages/ImmobilierListings";
import ImmobilierAdd from "./pages/ImmobilierAdd";
import ImmobilierDetail from "./pages/ImmobilierDetail";
import Patrimoine from "./pages/Patrimoine";
import NatureTourisme from "./pages/NatureTourisme";
import Prieres from "./pages/Prieres";
import ServicesPublics from "./pages/ServicesPublics";
import DirectoryPage from "./pages/DirectoryPage";
import OfferDetail from "./pages/OfferDetail";
import MerchantRegistration from "./pages/MerchantRegistration";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import Reservations from "./pages/Reservations";
import ReservationAdmin from "./pages/ReservationAdmin";
import DiscoveryDirectory from "./pages/DiscoveryDirectory";
import News from "./pages/News";
import NewsAdmin from "./pages/NewsAdmin";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import ProjectAdd from "./pages/ProjectAdd";
import MyProjects from "./pages/MyProjects";
import ProjectAdmin from "./pages/ProjectAdmin";
import { CartProvider } from "./lib/cart";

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
        <Route path="/panier" component={Cart} />
        <Route path="/commandes/:reference" component={Orders} />
        <Route path="/commandes" component={Orders} />
        <Route path="/compte/reservations" component={Reservations} />
        <Route path="/admin/reservations" component={ReservationAdmin} />
        <Route path="/admin/actualites" component={NewsAdmin} />
        <Route path="/admin/projets" component={ProjectAdmin} />
        <Route path="/compte/projets" component={MyProjects} />
        <Route path="/pharmacies" component={Pharmacies} />
        <Route path="/buses" component={Buses} />
        <Route path="/prestataires" component={Prestataires} />
        <Route path="/immobilier" component={Immobilier} />
        <Route path="/immobilier/annonces" component={ImmobilierListings} />
        <Route path="/immobilier/ajouter" component={ImmobilierAdd} />
        <Route path="/patrimoine" component={Patrimoine} />
        <Route path="/nature-tourisme" component={NatureTourisme} />
        <Route path="/prieres" component={Prieres} />
        <Route path="/services-publics" component={ServicesPublics} />
        <Route path="/a-proximite" component={DiscoveryDirectory} />
        <Route path="/influenceurs" component={DiscoveryDirectory} />
        <Route path="/actualites" component={News} />
        <Route path="/bons-plans" component={DiscoveryDirectory} />
        <Route path="/projets/ajouter" component={ProjectAdd} />
        <Route path="/projets/:slug" component={ProjectDetail} />
        <Route path="/projets" component={Projects} />
        <Route path="/offres/:slug" component={OfferDetail} />
        <Route path="/pro/inscription" component={MerchantRegistration} />
        <Route path="/contact" component={DirectoryPage} />
        <Route path="/mentions-legales" component={DirectoryPage} />
        <Route path="/a-propos" component={DirectoryPage} />
        <Route path="/offres" component={DirectoryPage} />
        <Route path="/beaute/coiffure" component={DirectoryPage} />
        <Route path="/beaute/barber" component={DirectoryPage} />
        <Route path="/beaute/:slug" component={DirectoryPage} />
        <Route path="/sante/medecins" component={DirectoryPage} />
        <Route path="/sante/:slug" component={DirectoryPage} />
        <Route path="/evenementiel/salles" component={DirectoryPage} />
        <Route path="/evenementiel/prestataires" component={DirectoryPage} />
        <Route path="/evenementiel/devis" component={DirectoryPage} />
        <Route path="/hebergement" component={DirectoryPage} />
        <Route path="/hebergement/:slug" component={DirectoryPage} />
        <Route path="/immobilier/:id" component={ImmobilierDetail} />
        <Route path="/annonces" component={DirectoryPage} />
        <Route path="/emploi" component={DirectoryPage} />
        <Route path="/emploi/publier" component={DirectoryPage} />
        <Route path="/emploi/:id" component={DirectoryPage} />
        <Route path="/location-voitures" component={DirectoryPage} />
        <Route path="/location-voitures/:id" component={DirectoryPage} />
        <Route path="/evenements" component={DirectoryPage} />
        <Route path="/evenements/sport" component={DirectoryPage} />
        <Route path="/ateliers" component={DirectoryPage} />
        <Route path="/culture" component={DirectoryPage} />
        <Route path="/evenements/:id" component={DirectoryPage} />
        <Route path="/pro" component={DirectoryPage} />
        <Route path="/pro/fiche" component={DirectoryPage} />
        <Route path="/pro/premium" component={DirectoryPage} />
        <Route path="/compte" component={DirectoryPage} />
        <Route path="/compte/favoris" component={DirectoryPage} />
        <Route path="/admin" component={DirectoryPage} />
        <Route path="/admin/donnees" component={DirectoryPage} />
        <Route path="/evenementiel/materiel" component={DirectoryPage} />
        <Route path="/evenementiel/photographes" component={DirectoryPage} />
        <Route path="/evenementiel/tenues" component={DirectoryPage} />
        <Route path="/transport/chauffeur" component={DirectoryPage} />
        <Route path="/transport/louages" component={DirectoryPage} />
        <Route path="/transport/alertes" component={DirectoryPage} />
        <Route path="/transport/carte" component={DirectoryPage} />
        <Route path="/produits/:slug" component={ProductDetail} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function App() {
  useEffect(() => { const locale = localStorage.getItem("rj-locale") || "ar"; document.documentElement.lang = locale; document.documentElement.dir = locale === "ar" ? "rtl" : "ltr"; }, []);
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><CartProvider><Toaster/><Router/></CartProvider></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
export default App;
