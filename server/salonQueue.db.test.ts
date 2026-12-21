/** File d'attente sur une vraie base (voir integration.db.test.ts pour TEST_DATABASE_URL). */
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) process.env.DATABASE_URL = url;

run("file d'attente : base de données", () => {
  let db: NonNullable<Awaited<ReturnType<(typeof import("./db"))["getDb"]>>>;
  let s: typeof import("../drizzle/schema");
  let q: typeof import("./salonQueue");
  let booking: typeof import("./booking");
  const tag = Date.now().toString(36);
  const slug = `salon-${tag}`;
  const owner = { id: 0, role: "pro" }; const stranger = { id: 0, role: "user" };
  let entryId = 0; let serviceId = 0; let barbers: number[] = [];
  const settings = { enabled: true, appointments: true, accent: "#004e89", theme: "light" as const, welcome: "", defaultDurationMin: 25, reviewUrl: "", dailyReport: false };
  const person = (name: string, child = false) => ({ name, serviceId, child });
  const join = (name: string, phone: string, barberId: number | null = null) => q.joinQueue(slug, { barberId, phone, people: [person(name)] }, null);

  beforeAll(async () => {
    s = await import("../drizzle/schema"); q = await import("./salonQueue"); booking = await import("./booking");
    db = (await (await import("./db")).getDb())!;
    const user = async (name: string, role: "pro" | "user") => (await db.insert(s.users).values({ openId: `s_${tag}_${name}`, name, email: `${name}.${tag}@test.tn`, role }))[0].insertId;
    owner.id = await user("owner", "pro"); stranger.id = await user("stranger", "user");
    entryId = (await db.insert(s.directoryEntries).values({ vertical: "barbers", slug, title: "Salon Test", ownerId: owner.id, status: "approved" }))[0].insertId;
    // Service sans horaires : la file dépend uniquement des réglages, donc le test passe à toute heure.
    await booking.saveOwnerSetup(owner.id, "pro", entryId, { settings: booking.DEFAULT_SETTINGS, services: [{ name: "Coupe", durationMin: 20, active: true }], hours: [] });
    serviceId = (await booking.getBookingConfig(entryId)).services[0].id;
  });

  it("reste fermée tant que le gérant ne l'a pas activée, et réservée au gérant", async () => {
    expect((await q.salonPage(slug)).state).toBe("disabled");
    await expect(join("Trop tôt", "22000000")).rejects.toThrow(/fermé/);
    await expect(q.salonQueue(stranger, entryId)).rejects.toThrow(/rattaché/);
    for (const name of ["Mehdi", "Sofiane"]) await q.saveBarber(owner, entryId, { name, active: true });
    await q.saveSettings(owner, entryId, settings);
    barbers = (await q.salonQueue(owner, entryId)).barbers.map(b => b.id);
    expect((await q.salonPage(slug)).state).toBe("open");
  });

  it("numérote sans doublon des clients simultanés et refuse un second ticket par numéro", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => join(`Client ${i}`, `2200000${i}`)));
    expect(results.map(r => r.numbers[0]).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    const same = await Promise.allSettled(Array.from({ length: 4 }, () => join("Doublon", "29111222")));
    expect(same.filter(r => r.status === "fulfilled")).toHaveLength(1);
    await expect(join("Doublon", "+216 29 111 222")).rejects.toThrow(/déjà un ticket/);
    const page = await q.salonPage(slug);
    expect(page.barbers.reduce((n, b) => n + b.waiting, 0)).toBe(9);
    expect(Math.abs(page.barbers[0].waiting - page.barbers[1].waiting)).toBe(1);
  });

  it("n'appelle qu'un client à la fois par fauteuil, puis suit le ticket jusqu'à la fin", async () => {
    const calls = await Promise.allSettled(Array.from({ length: 4 }, () => q.callNext(owner, entryId, barbers[0])));
    expect(calls.filter(r => r.status === "fulfilled")).toHaveLength(1);
    const { tickets, settings: saved } = await q.salonQueue(owner, entryId);
    const called = tickets.find(t => t.status === "called")!;
    expect((await q.ticketStatus(called.token))!.tickets[0].status).toBe("called");
    const board = await q.tvBoard(slug, saved.tvToken);
    expect(board.barbers[0].called[0].number).toBe(called.number);
    expect(JSON.stringify(board)).not.toContain(called.phone);
    await expect(q.tvBoard(slug, "faux")).rejects.toThrow(/invalide/);
    await expect(q.actOnTicket(stranger, entryId, called.id, "start")).rejects.toThrow(/rattaché/);
    await q.actOnTicket(owner, entryId, called.id, "start");
    await expect(q.cancelTicket(called.token, called.id)).rejects.toThrow(/plus être annulé/);
    await q.actOnTicket(owner, entryId, called.id, "done");
    expect((await q.salonStats(owner, entryId, 7)).done).toBe(1);
  });

  it("invalide l'ancien lien TV, transfère et libère les clients sans préférence", async () => {
    const before = await q.salonQueue(owner, entryId);
    await q.regenerateTvToken(owner, entryId);
    await expect(q.tvBoard(slug, before.settings.tvToken)).rejects.toThrow(/invalide/);
    const ticket = before.tickets.find(t => t.status === "waiting" && t.barberId === barbers[0])!;
    await q.transferTicket(owner, entryId, ticket.id, barbers[1]);
    await q.saveBarber(owner, entryId, { id: barbers[0], name: "Mehdi", active: false });
    const after = await q.salonQueue(owner, entryId);
    expect(after.tickets.filter(t => t.status === "waiting").every(t => t.barberId === barbers[1])).toBe(true);
    await expect(q.deleteBarber(owner, entryId, barbers[1])).rejects.toThrow(/encore des clients/);
    await q.deleteBarber(owner, entryId, barbers[0]);
  });

  it("gère une famille, l'annulation et le ticket créé au comptoir", async () => {
    const family = await q.joinQueue(slug, { barberId: null, phone: "55123123", people: [person("Papa"), person("Yassine", true)] }, null);
    const status = (await q.ticketStatus(family.token))!;
    expect(status.tickets.map(t => t.child)).toEqual([false, true]);
    expect(status.tickets[1].ahead).toBe(status.tickets[0].ahead + 1);
    await expect(q.cancelTicket("0".repeat(32), status.tickets[0].id)).rejects.toThrow();
    for (const t of status.tickets) await q.cancelTicket(family.token, t.id);
    await q.setPaused(owner, entryId, true);
    await expect(join("En pause", "55999999")).rejects.toThrow(/pause/);
    expect((await q.addWalkIn(owner, entryId, { barberId: null, people: [person("Comptoir")] })).numbers).toHaveLength(1);
    await q.setPaused(owner, entryId, false);
  });

  it("stocke, remplace et supprime les images des contenus TV", async () => {
    const png = "data:image/png;base64,iVBORw0KGgo=";
    const slide = { kind: "offer" as const, title: "Offre", body: "", layout: "split" as const, startDate: "", endDate: "", seconds: 8, active: true };
    await expect(q.saveSlide(owner, entryId, { ...slide, image: "data:image/svg+xml;base64,PHN2Zz4=" })).rejects.toThrow(/Image invalide/);
    await q.saveSlide(owner, entryId, { ...slide, image: png });
    await q.saveSlide(owner, entryId, { ...slide, title: "Passée", endDate: "2020-01-01" });
    const [first] = await q.listSlides(owner, entryId);
    expect((await q.readMedia(first.mediaId!))?.mime).toBe("image/png");
    const token = (await q.salonQueue(owner, entryId)).settings.tvToken;
    expect((await q.tvBoard(slug, token)).slides.map(x => x.title)).toEqual(["Offre"]);
    await q.deleteSlide(owner, entryId, first.id);
    expect(await q.readMedia(first.mediaId!)).toBeNull();
  });

  it("peut fonctionner sans rendez-vous", async () => {
    await booking.saveOwnerSetup(owner.id, "pro", entryId, { settings: booking.DEFAULT_SETTINGS, services: [{ id: serviceId, name: "Coupe", durationMin: 20, active: true }], hours: [{ weekday: 0, open: "09:00", close: "19:00" }] });
    expect((await booking.getBookingConfig(entryId)).bookable).toBe(true);
    await q.saveSettings(owner, entryId, { ...settings, appointments: false });
    expect((await booking.getBookingConfig(entryId)).bookable).toBe(false);
    await expect(booking.createAppointment(null, { entryId, serviceId, date: "2030-01-07", time: "10:00", name: "Client", phone: "22123123" })).rejects.toThrow(/sans rendez-vous/);
  });

  it("ouvre l'espace salon d'un commerce pour son gérant ou l'admin seulement", async () => {
    const mod = await import("./modules");
    const shop = `coiffeur-${tag}`;
    const businessId = (await db.insert(s.businesses).values({ externalId: shop, slug: shop, name: "Coiffeur Barber", category: "Beauté", phone: "Non trouvé" }))[0].insertId;
    const admin = { id: stranger.id, role: "admin" };
    expect(await q.businessQueueInfo(shop, stranger)).toEqual({ linked: false, canManage: false });
    await expect(q.openBusinessSalon(stranger, shop)).rejects.toThrow(/rattaché/);
    const { entryId: opened } = await q.openBusinessSalon(admin, shop);
    expect((await q.salonPage(shop)).state).toBe("disabled");
    await db.insert(s.businessOwners).values({ userId: owner.id, businessId });
    expect(await q.openBusinessSalon(owner, shop)).toEqual({ entryId: opened });
    expect((await q.salonQueue(owner, opened)).title).toBe("Coiffeur Barber");
    await mod.unlinkBusinessOwner(owner.id, businessId);
    await expect(q.salonQueue(owner, opened)).rejects.toThrow(/rattaché/);
  });

  it("n'envoie le rapport du jour qu'une fois", async () => {
    await db.update(s.salonSettings).set({ dailyReport: 1 }).where(eq(s.salonSettings.entryId, entryId));
    await q.sendDailyReports();
    expect(await q.sendDailyReports()).toBe(0);
  });
});
