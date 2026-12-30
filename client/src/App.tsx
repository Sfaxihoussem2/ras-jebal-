import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { useAuth } from "@/_core/hooks/useAuth";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import BusinessSiteRouter from "./pages/BusinessSite";
import { MyAlertsPage } from "./pages/Account";
import { AboutPage, ContactPage, FaqPage, PrivacyPage, TermsPage } from "./pages/InfoPages";
import PublishPage from "./pages/directory/PublishPage";
import { NdHubPage as HubPage, NdVerticalDetail as VerticalDetail, NdVerticalList as VerticalList } from "./nd/verticals/Verticals";
import { BookingPage, CandidatePage, QuotePage } from "./pages/directory/FlowPages";
import { NdEvents as EventsPage } from "./nd/verticals/Events";
import { NdProperties, NdPropertyAdd, NdPropertyDetail } from "./nd/verticals/RealEstate";
import { NdDiscover, NdPlaceDetail, NdPlaces } from "./nd/verticals/Tourism";
import { NdBuses } from "./nd/guide/Buses";
import { AdminDelivery } from "./nd/delivery/AdminDelivery";
import { CourierSpace } from "./nd/delivery/Courier";
import { DeliveryCart, DeliveryHome, DeliveryJoin, DeliveryOrders, DeliveryStore, DeliveryTrack } from "./nd/delivery/Customer";
import { PartnerSpace } from "./nd/delivery/Partner";
import { NdPublicServices } from "./nd/guide/CityServices";
import { NdPharmacies } from "./nd/guide/Pharmacies";
import { NdPrayers } from "./nd/guide/Prayers";
import { Adhan } from "./nd/guide/Adhan";
import { BusAlerts } from "./nd/guide/BusAlerts";
import { NdWeather } from "./nd/guide/Weather";
import { NdGuide, NdNews, NdUsefulNumbers } from "./nd/guide/Guide";
import { AlertsPage, DriverPage, LiveMapPage, LouagesPage, TaxiPage } from "./pages/transport/Transport";
import { ProPremium } from "./pages/pro/Pro";
import { AdminData } from "./pages/admin/Admin";
import AdminMerchants from "./pages/admin/Merchants";
import AdminBusinessNames from "./pages/admin/BusinessNames";
import { MyAppointments, ProAppointments, TrackAppointment } from "./pages/booking/Booking";
import { SalonJoin, SalonTicket } from "./pages/salon/SalonClient";
import { SalonTv } from "./pages/salon/SalonTv";
import SalonPro from "./pages/salon/SalonPro";
import { AlertConfirmPage, AlertUnsubscribePage, NotificationsPage } from "./pages/Notifications";
import MyProjects from "./pages/MyProjects";
import { CartProvider } from "./lib/cart";
import { NdLogin, NdRegister } from "./nd/pages/Auth";
import { NdForgotPassword } from "./nd/pages/ForgotPassword";
import { NdAccount, NdFavorites } from "./nd/pages/Account";
import Restaurants from "./nd/services/Restaurants";
import TableBooking from "./nd/services/TableBooking";
import Takeaway from "./nd/services/Takeaway";
import ProServices from "./nd/services/ProServices";
import { NdBusinessDetail, NdBusinesses } from "./nd/pages/Businesses";
import { NdOfferDetail, NdOffers, NdProductDetail, NdProducts } from "./nd/pages/Catalog";
import { NdCategory, NdSearch } from "./nd/pages/Discover";
import { NdProDashboard, NdProOffers, NdProPage, NdProRequests, NdProStats } from "./nd/pro/ProPages";
import { NdLocalPages, NdNearby, NdProviders } from "./nd/pages/Community";
import { NdCart, NdOrders, NdReservations } from "./nd/pages/Shop";
import { NdProjectAdd, NdProjectDetail, NdProjects } from "./nd/pages/Projects";
import { ModuleGate } from "./nd/ModuleGate";
import { NdAdminBusinesses, NdAdminCategories, NdAdminEvents, NdAdminOffers, NdAdminProducts } from "./nd/admin/AdminCatalog";
import { NdAdminAudit, NdAdminRoles, NdAdminSettings, NdAdminStats, NdAdminTeam, NdAdminTowns } from "./nd/admin/AdminPlatform";
import { NdAdminOrders } from "./nd/admin/AdminOrders";
import { NdAdminNews, NdAdminProjects, NdAdminReservations } from "./nd/admin/AdminContent";
import { NdProMenu } from "./nd/pro/ProMenu";
import { NdMerchantRegistration } from "./nd/pro/Registration";
import { NdProInvitation, NdProTeam } from "./nd/pro/ProTeam";
import { NdReviewItem, NdReviewQueue } from "./nd/admin/AdminReview";
import { NdAdminDrivers, NdAdminHome, NdAdminModeration, NdAdminReports, NdAdminRequests, NdAdminUsers } from "./nd/admin/AdminPages";

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location]);
  return null;
}

/** Le modérateur commence par sa file de travail, le super administrateur par la vue d'ensemble. */
function AdminStart() {
  return useAuth().user?.role === "moderator" ? <NdReviewQueue /> : <NdAdminHome />;
}

function Router() {
  return (
    <>
      <ScrollToTop />
      <ModuleGate><Switch>
        <Route path="/connexion" component={NdLogin} />
        <Route path="/inscription" component={NdRegister} />
        <Route path="/mot-de-passe-oublie" component={NdForgotPassword} />
        <Route path="/" component={Home} />
        <Route path="/commerces" component={NdBusinesses} />
        <Route path="/recherche" component={NdSearch} />
        <Route path="/commerces/categorie/restauration-et-cafes-a-ras-jebel-gouvernorat-de-bizerte-tunisie-8" component={DeliveryHome} />
        <Route path="/commerces/categorie/:slug" component={NdCategory} />
        <Route path="/commerces/:slug/site" component={BusinessSiteRouter} />
        <Route path="/commerces/:slug/reserver" component={TableBooking} />
        <Route path="/commerces/:slug/emporter" component={Takeaway} />
        <Route path="/commerces/:slug" component={NdBusinessDetail} />
        <Route path="/restaurants" component={Restaurants} />
        <Route path="/pro/services" component={ProServices} />
        <Route path="/marketplace" component={NdProducts} />
        <Route path="/panier" component={NdCart} />
        {/* Canonical restaurant and café module routes. Delivery remains an option inside each restaurant. */}
        <Route path="/restaurants-et-cafes" component={DeliveryHome} />
        <Route path="/restaurants-et-cafes/inscription" component={DeliveryJoin} />
        <Route path="/restaurants-et-cafes/panier" component={DeliveryCart} />
        <Route path="/restaurants-et-cafes/commandes" component={DeliveryOrders} />
        <Route path="/restaurants-et-cafes/suivi/:reference" component={DeliveryTrack} />
        <Route path="/restaurants-et-cafes/livreur" component={CourierSpace} />
        <Route path="/restaurants-et-cafes/etablissement" component={PartnerSpace} />
        <Route path="/restaurants-et-cafes/:slug" component={DeliveryStore} />
        <Route path="/restaurants-cafes" component={DeliveryHome} />
        <Route path="/restaurants-cafes/inscription" component={DeliveryJoin} />
        <Route path="/restaurants-cafes/panier" component={DeliveryCart} />
        <Route path="/restaurants-cafes/commandes" component={DeliveryOrders} />
        <Route path="/restaurants-cafes/suivi/:reference" component={DeliveryTrack} />
        <Route path="/restaurants-cafes/livreur" component={CourierSpace} />
        <Route path="/restaurants-cafes/etablissement" component={PartnerSpace} />
        <Route path="/restaurants-cafes/:slug" component={DeliveryStore} />
        {/* Legacy routes kept working for existing bookmarks and links. */}
        <Route path="/livraison" component={DeliveryHome} />
        <Route path="/livraison/inscription" component={DeliveryJoin} />
        <Route path="/livraison/panier" component={DeliveryCart} />
        <Route path="/livraison/commandes" component={DeliveryOrders} />
        <Route path="/livraison/suivi/:reference" component={DeliveryTrack} />
        <Route path="/livraison/livreur" component={CourierSpace} />
        <Route path="/livraison/etablissement" component={PartnerSpace} />
        <Route path="/livraison/:slug" component={DeliveryStore} />
        <Route path="/admin/restaurants-et-cafes" component={AdminDelivery} />
        <Route path="/admin/livraison" component={AdminDelivery} />
        <Route path="/commandes/:reference" component={NdOrders} />
        <Route path="/commandes" component={NdOrders} />
        <Route path="/compte/reservations" component={NdReservations} />
        <Route path="/admin/commandes" component={NdAdminOrders} />
        <Route path="/admin/reservations" component={NdAdminReservations} />
        <Route path="/admin/actualites" component={NdAdminNews} />
        <Route path="/admin/projets" component={NdAdminProjects} />
        <Route path="/compte/projets" component={MyProjects} />
        <Route path="/guide" component={NdGuide} />
        <Route path="/numeros-utiles" component={NdUsefulNumbers} />
        <Route path="/pharmacies" component={NdPharmacies} />
        <Route path="/buses" component={NdBuses} />
        <Route path="/meteo" component={NdWeather} />
        <Route path="/prestataires" component={NdProviders} />
        <Route path="/immobilier" component={NdProperties} />
        <Route path="/immobilier/annonces" component={NdProperties} />
        <Route path="/immobilier/ajouter" component={NdPropertyAdd} />
        <Route path="/patrimoine"><NdPlaces preset="monument" /></Route>
        <Route path="/nature-tourisme" component={NdDiscover} />
        <Route path="/nature-tourisme/lieux"><NdPlaces /></Route>
        <Route path="/nature-tourisme/:id" component={NdPlaceDetail} />
        <Route path="/prieres/rappels" component={NdPrayers} />
        <Route path="/prieres" component={NdPrayers} />
        <Route path="/services-publics" component={NdPublicServices} />
        <Route path="/a-proximite" component={NdNearby} />
        <Route path="/influenceurs" component={NdLocalPages} />
        <Route path="/actualites" component={NdNews} />
        <Route path="/bons-plans"><NdPlaces preset="cafe" /></Route>
        <Route path="/projets/ajouter" component={NdProjectAdd} />
        <Route path="/projets/:slug" component={NdProjectDetail} />
        <Route path="/projets" component={NdProjects} />
        <Route path="/offres/:slug" component={NdOfferDetail} />
        <Route path="/pro/inscription" component={NdMerchantRegistration} />
        <Route path="/a-propos" component={AboutPage} />
        <Route path="/contact" component={ContactPage} />
        <Route path="/mentions-legales" component={TermsPage} />
        <Route path="/conditions" component={TermsPage} />
        <Route path="/faq" component={FaqPage} />
        <Route path="/confidentialite" component={PrivacyPage} />
        <Route path="/offres" component={NdOffers} />
        <Route path="/immobilier/:id" component={NdPropertyDetail} />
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
        <Route path="/pro" component={NdProDashboard} />
        <Route path="/pro/statistiques" component={NdProStats} />
        <Route path="/pro/offres" component={NdProOffers} />
        <Route path="/pro/fiche" component={NdProPage} />
        <Route path="/pro/demandes" component={NdProRequests} />
        <Route path="/pro/salon/:tab?" component={SalonPro} />
        <Route path="/pro/menu" component={NdProMenu} />
        <Route path="/pro/rendez-vous" component={ProAppointments} />
        <Route path="/compte/rendez-vous" component={MyAppointments} />
        <Route path="/rendez-vous/suivi" component={TrackAppointment} />
        <Route path="/pro/premium" component={ProPremium} />
        <Route path="/pro/publier"><PublishPage /></Route>
        <Route path="/compte" component={NdAccount} />
        <Route path="/compte/favoris" component={NdFavorites} />
        <Route path="/compte/alertes" component={MyAlertsPage} />
        <Route path="/compte/notifications" component={NotificationsPage} />
        <Route path="/alertes/confirmer" component={AlertConfirmPage} />
        <Route path="/alertes/desabonnement" component={AlertUnsubscribePage} />
        <Route path="/pro/equipe" component={NdProTeam} />
        <Route path="/pro/invitation/:token" component={NdProInvitation} />
        <Route path="/admin/revue" component={NdReviewQueue} />
        <Route path="/admin/revue/:kind/:id" component={NdReviewItem} />
        <Route path="/admin" component={AdminStart} />
        <Route path="/admin/professionnels" component={NdAdminBusinesses} />
        <Route path="/admin/categories" component={NdAdminCategories} />
        <Route path="/admin/produits" component={NdAdminProducts} />
        <Route path="/admin/offres" component={NdAdminOffers} />
        <Route path="/admin/evenements" component={NdAdminEvents} />
        <Route path="/admin/statistiques" component={NdAdminStats} />
        <Route path="/admin/villes" component={NdAdminTowns} />
        <Route path="/admin/roles" component={NdAdminRoles} />
        <Route path="/admin/equipe" component={NdAdminTeam} />
        <Route path="/admin/parametres" component={NdAdminSettings} />
        <Route path="/admin/journal" component={NdAdminAudit} />
        <Route path="/admin/moderation" component={NdAdminModeration} />
        <Route path="/admin/signalements" component={NdAdminReports} />
        <Route path="/admin/demandes" component={NdAdminRequests} />
        <Route path="/admin/chauffeurs" component={NdAdminDrivers} />
        <Route path="/admin/donnees" component={AdminData} />
        <Route path="/admin/commercants" component={AdminMerchants} />
        <Route path="/admin/utilisateurs" component={NdAdminUsers} />
        <Route path="/admin/noms-commerces" component={AdminBusinessNames} />
        <Route path="/produits/:slug" component={NdProductDetail} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch></ModuleGate>
    </>
  );
}

function App() {
  useEffect(() => { const locale = localStorage.getItem("rj-locale") || "ar"; document.documentElement.lang = locale; document.documentElement.dir = locale === "ar" ? "rtl" : "ltr"; }, []);
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><CartProvider><Toaster/><Router/><Adhan/><BusAlerts/></CartProvider></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
export default App;
