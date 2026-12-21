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
import BusinessSiteRouter from "./pages/BusinessSite";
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
import { AccountPage, FavoritesPage, MyAlertsPage } from "./pages/Account";
import { AboutPage, ContactPage, LegalPage, OffersPage } from "./pages/InfoPages";
import PublishPage from "./pages/directory/PublishPage";
import { VerticalList } from "./pages/directory/VerticalList";
import { VerticalDetail } from "./pages/directory/VerticalDetail";
import { BookingPage, CandidatePage, EventsPage, HubPage, QuotePage } from "./pages/directory/FlowPages";
import { AlertsPage, DriverPage, LiveMapPage, LouagesPage, TaxiPage } from "./pages/transport/Transport";
import { ProDashboard, ProFiche, ProPremium } from "./pages/pro/Pro";
import { AdminData, AdminHome } from "./pages/admin/Admin";
import AdminMerchants from "./pages/admin/Merchants";
import AdminUsers from "./pages/admin/Users";
import AdminBusinessNames from "./pages/admin/BusinessNames";
import { MyAppointments, ProAppointments, TrackAppointment } from "./pages/booking/Booking";
import ProRequests from "./pages/pro/ProRequests";
import ProMenu from "./pages/pro/ProMenu";
import { SalonJoin, SalonTicket } from "./pages/salon/SalonClient";
import { SalonTv } from "./pages/salon/SalonTv";
import SalonPro from "./pages/salon/SalonPro";
import { AlertConfirmPage, AlertUnsubscribePage, NotificationsPage } from "./pages/Notifications";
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
import LoginPage from "./pages/Login";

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
        <Route path="/connexion" component={LoginPage} />
        <Route path="/inscription"><LoginPage /></Route>
        <Route path="/" component={Home} />
        <Route path="/commerces" component={Commerces} />
        <Route path="/commerces/:slug/site" component={BusinessSiteRouter} />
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
        <Route path="/a-propos" component={AboutPage} />
        <Route path="/contact" component={ContactPage} />
        <Route path="/mentions-legales" component={LegalPage} />
        <Route path="/offres" component={OffersPage} />
        <Route path="/immobilier/:id" component={ImmobilierDetail} />
        <Route path="/annonces/publier"><PublishPage preset="classifieds" /></Route>
        <Route path="/annonces"><VerticalList vkey="classifieds" /></Route>
        <Route path="/annonces/:slug"><VerticalDetail vkey="classifieds" pattern="/annonces/:slug" /></Route>
        <Route path="/emploi/publier"><PublishPage preset="jobs" /></Route>
        <Route path="/emploi/cv" component={CandidatePage} />
        <Route path="/emploi"><VerticalList vkey="jobs" /></Route>
        <Route path="/emploi/:slug"><VerticalDetail vkey="jobs" pattern="/emploi/:slug" /></Route>
        <Route path="/location-voitures"><VerticalList vkey="cars" /></Route>
        <Route path="/location-voitures/:slug"><VerticalDetail vkey="cars" pattern="/location-voitures/:slug" /></Route>
        <Route path="/evenementiel"><HubPage route="/evenementiel" /></Route>
        <Route path="/evenementiel/devis" component={QuotePage} />
        <Route path="/evenementiel/salles"><VerticalList vkey="venues" /></Route>
        <Route path="/evenementiel/salles/:slug"><VerticalDetail vkey="venues" pattern="/evenementiel/salles/:slug" /></Route>
        <Route path="/evenementiel/materiel"><VerticalList vkey="equipment" /></Route>
        <Route path="/evenementiel/materiel/:slug"><VerticalDetail vkey="equipment" pattern="/evenementiel/materiel/:slug" /></Route>
        <Route path="/evenementiel/prestataires"><VerticalList vkey="event-pros" /></Route>
        <Route path="/evenementiel/prestataires/:slug"><VerticalDetail vkey="event-pros" pattern="/evenementiel/prestataires/:slug" /></Route>
        <Route path="/evenementiel/photographes"><VerticalList vkey="photographers" /></Route>
        <Route path="/evenementiel/photographes/:slug"><VerticalDetail vkey="photographers" pattern="/evenementiel/photographes/:slug" /></Route>
        <Route path="/evenementiel/tenues"><VerticalList vkey="outfits" /></Route>
        <Route path="/evenementiel/tenues/:slug"><VerticalDetail vkey="outfits" pattern="/evenementiel/tenues/:slug" /></Route>
        <Route path="/hebergement/ete"><VerticalList vkey="summer" /></Route>
        <Route path="/hebergement/ete/:slug"><VerticalDetail vkey="summer" pattern="/hebergement/ete/:slug" /></Route>
        <Route path="/hebergement"><VerticalList vkey="guesthouses" /></Route>
        <Route path="/hebergement/:slug"><VerticalDetail vkey="guesthouses" pattern="/hebergement/:slug" /></Route>
        <Route path="/beaute"><HubPage route="/beaute" /></Route>
        <Route path="/beaute/coiffure"><VerticalList vkey="salons" /></Route>
        <Route path="/beaute/barber"><VerticalList vkey="barbers" /></Route>
        <Route path="/beaute/:slug/file" component={SalonJoin} />
        <Route path="/beaute/:slug/ecran" component={SalonTv} />
        <Route path="/ticket/:token" component={SalonTicket} />
        <Route path="/beaute/:slug/reserver"><BookingPage pattern="/beaute/:slug/reserver" /></Route>
        <Route path="/beaute/:slug"><VerticalDetail vkey="salons" pattern="/beaute/:slug" /></Route>
        <Route path="/sante"><HubPage route="/sante" /></Route>
        <Route path="/sante/medecins"><VerticalList vkey="doctors" /></Route>
        <Route path="/sante/:slug/rdv"><BookingPage pattern="/sante/:slug/rdv" /></Route>
        <Route path="/sante/:slug"><VerticalDetail vkey="doctors" pattern="/sante/:slug" /></Route>
        <Route path="/evenements/sport"><EventsPage category="Sport" /></Route>
        <Route path="/evenements/ateliers"><EventsPage category="Ateliers" /></Route>
        <Route path="/evenements/culture"><EventsPage category="Culture" /></Route>
        <Route path="/evenements/proposer"><PublishPage preset="events" /></Route>
        <Route path="/evenements"><EventsPage /></Route>
        <Route path="/evenements/:slug"><VerticalDetail vkey="events" pattern="/evenements/:slug" /></Route>
        <Route path="/transport"><HubPage route="/transport" /></Route>
        <Route path="/transport/taxi" component={TaxiPage} />
        <Route path="/transport/louages" component={LouagesPage} />
        <Route path="/transport/alertes" component={AlertsPage} />
        <Route path="/transport/carte" component={LiveMapPage} />
        <Route path="/transport/chauffeur" component={DriverPage} />
        <Route path="/pro" component={ProDashboard} />
        <Route path="/pro/fiche" component={ProFiche} />
        <Route path="/pro/demandes" component={ProRequests} />
        <Route path="/pro/salon/:tab?" component={SalonPro} />
        <Route path="/pro/menu" component={ProMenu} />
        <Route path="/pro/rendez-vous" component={ProAppointments} />
        <Route path="/compte/rendez-vous" component={MyAppointments} />
        <Route path="/rendez-vous/suivi" component={TrackAppointment} />
        <Route path="/pro/premium" component={ProPremium} />
        <Route path="/pro/publier"><PublishPage /></Route>
        <Route path="/compte" component={AccountPage} />
        <Route path="/compte/favoris" component={FavoritesPage} />
        <Route path="/compte/alertes" component={MyAlertsPage} />
        <Route path="/compte/notifications" component={NotificationsPage} />
        <Route path="/alertes/confirmer" component={AlertConfirmPage} />
        <Route path="/alertes/desabonnement" component={AlertUnsubscribePage} />
        <Route path="/admin" component={AdminHome} />
        <Route path="/admin/donnees" component={AdminData} />
        <Route path="/admin/commercants" component={AdminMerchants} />
        <Route path="/admin/utilisateurs" component={AdminUsers} />
        <Route path="/admin/noms-commerces" component={AdminBusinessNames} />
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
