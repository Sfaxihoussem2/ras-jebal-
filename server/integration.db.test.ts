/**
 * Tests d'intégration sur une vraie base MySQL/MariaDB (migrations appliquées).
 * Ils ne s'exécutent que si TEST_DATABASE_URL est défini :
 *   TEST_DATABASE_URL=mysql://user:pass@127.0.0.1:3306/rj pnpm vitest run server/integration.db.test.ts
 */
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (url) process.env.DATABASE_URL = url;

run("intégration base de données", () => {
  let db: NonNullable<Awaited<ReturnType<(typeof import("./db"))["getDb"]>>>;
  let s: typeof import("../drizzle/schema");
  let booking: typeof import("./booking");
  let roles: typeof import("./roles");
  let notify: typeof import("./notify");
  let mod: typeof import("./modules");
  let community: typeof import("./community");
  const ids = { owner: 0, customer: 0, admin: 0, admin2: 0, entry: 0, service: 0 };
  let date = "";
  const tag = Date.now().toString(36);

  beforeAll(async () => {
    s = await import("../drizzle/schema"); booking = await import("./booking"); roles = await import("./roles"); notify = await import("./notify"); mod = await import("./modules"); community = await import("./community");
    db = (await (await import("./db")).getDb())!;
    const mk = async (name: string, role: "user" | "pro" | "admin") => { await db.insert(s.users).values({ openId: `t_${tag}_${name}`, name, email: `${name}.${tag}@test.tn`, role }); return (await db.select().from(s.users).where((await import("drizzle-orm")).eq(s.users.openId, `t_${tag}_${name}`)))[0].id; };
    ids.owner = await mk("owner", "pro"); ids.customer = await mk("customer", "user"); ids.admin = await mk("admin", "admin"); ids.admin2 = await mk("admin2", "admin");
    await db.insert(s.directoryEntries).values({ vertical: "barbers", slug: `barber-${tag}`, title: "Barber Test", contactPhone: "22123456", ownerId: ids.owner, status: "approved" });
    ids.entry = (await db.select().from(s.directoryEntries).where((await import("drizzle-orm")).eq(s.directoryEntries.slug, `barber-${tag}`)))[0].id;
    // date : le premier jour ouvré (lundi–samedi) à au moins 2 jours d'ici
    let d = booking.addDays(booking.tunisNow().date, 2); while (booking.weekdayOf(d) === 6) d = booking.addDays(d, 1); date = d;
  });

  it("configure services et horaires (propriétaire uniquement)", async () => {
    await expect(booking.saveOwnerSetup(ids.customer, "user", ids.entry, { settings: booking.DEFAULT_SETTINGS, services: [], hours: [] })).rejects.toThrow(/rattachée/);
    await booking.saveOwnerSetup(ids.owner, "pro", ids.entry, {
      settings: { ...booking.DEFAULT_SETTINGS, autoConfirm: false },
      services: [{ name: "Coupe", durationMin: 30, priceLabel: "15 TND", active: true }],
      hours: [0, 1, 2, 3, 4, 5].map(weekday => ({ weekday, open: "09:00", close: "12:00" })),
    });
    const cfg = await booking.getBookingConfig(ids.entry);
    expect(cfg.bookable).toBe(true);
    ids.service = cfg.services[0].id;
    await expect(booking.saveOwnerSetup(ids.owner, "pro", ids.entry, { settings: booking.DEFAULT_SETTINGS, services: [{ name: "x", durationMin: 30, active: true }], hours: [{ weekday: 0, open: "10:00", close: "09:00" }] })).rejects.toThrow(/Horaires invalides/);
  });

  it("propose des créneaux, puis refuse le double-booking", async () => {
    const before = await booking.getSlots(ids.entry, ids.service, date);
    expect(before.slots).toContain("10:00");
    const first = await booking.createAppointment(ids.customer, { entryId: ids.entry, serviceId: ids.service, date, time: "10:00", name: "Client", phone: "22 111 222" });
    expect(first.status).toBe("pending");
    const after = await booking.getSlots(ids.entry, ids.service, date);
    expect(after.slots).not.toContain("10:00");
    expect(after.slots).not.toContain("09:45"); // 09:45–10:15 chevauche
    await expect(booking.createAppointment(null, { entryId: ids.entry, serviceId: ids.service, date, time: "10:00", name: "Autre", phone: "22 333 444" })).rejects.toThrow(/déjà été pris|vient d'être pris/);
  });

  it("une seule des réservations simultanées du même créneau réussit", async () => {
    const attempts = await Promise.allSettled(Array.from({ length: 6 }, (_, i) => booking.createAppointment(null, { entryId: ids.entry, serviceId: ids.service, date, time: "11:00", name: `Course ${i}`, phone: `2200000${i}0` })));
    expect(attempts.filter(a => a.status === "fulfilled")).toHaveLength(1);
    expect(attempts.filter(a => a.status === "rejected")).toHaveLength(5);
  });

  it("limite à 3 rendez-vous à venir par téléphone", async () => {
    const phone = "29 000 000";
    for (const time of ["09:00", "09:30", "10:30"]) await booking.createAppointment(null, { entryId: ids.entry, serviceId: ids.service, date, time, name: "Gros client", phone });
    await expect(booking.createAppointment(null, { entryId: ids.entry, serviceId: ids.service, date, time: "11:30", name: "Gros client", phone })).rejects.toThrow(/3 rendez-vous/);
  });

  it("confirmation par le propriétaire, annulation par le client, notifications", async () => {
    const agenda = await booking.ownerAgenda(ids.owner, "pro", ids.entry, date);
    const mine = agenda.find(a => a.userId === ids.customer)!;
    await expect(booking.setAppointmentStatus(ids.customer, "user", mine.id, "confirmed")).rejects.toThrow(/rattachée/);
    await booking.setAppointmentStatus(ids.owner, "pro", mine.id, "confirmed");
    await new Promise(r => setTimeout(r, 300));
    const inbox = await notify.listInbox(ids.customer);
    expect(inbox.items.some(n => n.kind === "appointment")).toBe(true);
    const ownerInbox = await notify.listInbox(ids.owner);
    expect(ownerInbox.items.some(n => n.kind === "appointment" && /Client/.test(n.message))).toBe(true);
    await expect(booking.cancelAppointment(mine.reference, { phone: "00000000" })).rejects.toThrow();
    await booking.cancelAppointment(mine.reference, { userId: ids.customer });
    expect((await booking.getSlots(ids.entry, ids.service, date)).slots).toContain("10:00"); // le créneau est libéré
    expect(await booking.lookupAppointment(mine.reference, "22111222")).toMatchObject({ status: "cancelled" });
  });

  it("ne retire jamais le dernier super administrateur et refuse l'auto-modification", async () => {
    await expect(roles.setUserRole(ids.admin, ids.admin, "user")).rejects.toThrow(/propre rôle/);
    // Il existe au moins 2 admins de test (+ éventuels autres) : on rétrograde ids.admin2, puis on vérifie la garde quand il ne reste qu'un admin.
    await roles.setUserRole(ids.admin, ids.admin2, "moderator");
    const { eq, ne, count } = await import("drizzle-orm");
    const others = (await db.select({ n: count() }).from(s.users).where(eq(s.users.role, "admin")))[0].n;
    if (others === 1) await expect(roles.setUserRole(ids.admin2, ids.admin, "user")).rejects.toThrow(/dernier super administrateur/);
    await roles.setUserRole(ids.admin, ids.customer, "pro");
    expect((await db.select().from(s.users).where(eq(s.users.id, ids.customer)))[0].role).toBe("pro");
    void ne;
  });

  it("approuve une inscription commerçant : fiche créée, rattachée, rôle pro, tout ou rien", async () => {
    const { eq } = await import("drizzle-orm");
    await db.insert(s.merchantRegistrations).values({ businessName: `Boulangerie ${tag}`, category: "Alimentation", contactName: "Ali", phone: "22123456", address: "Ras Jebel", userId: null as unknown as number, status: "pending" });
    const reg = (await db.select().from(s.merchantRegistrations).where(eq(s.merchantRegistrations.businessName, `Boulangerie ${tag}`)))[0];
    await expect(mod.approveMerchantRegistration(reg.id, {})).rejects.toThrow(/Aucun compte/);
    await expect(mod.approveMerchantRegistration(reg.id, { userId: 99999999 })).rejects.toThrow(/introuvable/);
    expect((await db.select().from(s.businesses).where(eq(s.businesses.externalId, `reg-${reg.id}`)))).toHaveLength(0); // rien créé après les échecs
    const target = await db.insert(s.users).values({ openId: `t_${tag}_merchant`, name: "Marchand", email: `m.${tag}@test.tn` });
    void target;
    const merchant = (await db.select().from(s.users).where(eq(s.users.openId, `t_${tag}_merchant`)))[0];
    const res = await mod.approveMerchantRegistration(reg.id, { userId: merchant.id });
    expect((await db.select().from(s.users).where(eq(s.users.id, merchant.id)))[0].role).toBe("pro");
    expect((await db.select().from(s.businessOwners).where(eq(s.businessOwners.businessId, res.businessId)))).toHaveLength(1);
    await expect(mod.approveMerchantRegistration(reg.id, { userId: merchant.id })).rejects.toThrow(/déjà été traitée/);
  });

  it("alerte emploi : abonnement in-app confirmé, notification reçue à la publication", async () => {
    const result = await notify.subscribeToAlert({ id: ids.customer, email: null }, { topic: "emploi" });
    expect(result.status).toBe("confirmed");
    await db.insert(s.directoryEntries).values({ vertical: "jobs", slug: `job-${tag}`, title: "Serveur test", contactPhone: "22123456", ownerId: ids.owner, status: "pending", attributes: JSON.stringify({ company: "Café Test" }) });
    const { eq } = await import("drizzle-orm");
    const job = (await db.select().from(s.directoryEntries).where(eq(s.directoryEntries.slug, `job-${tag}`)))[0];
    await mod.moderateDirectoryEntry(job.id, "approved");
    await new Promise(r => setTimeout(r, 400));
    const inbox = await notify.listInbox(ids.customer);
    expect(inbox.items.some(n => n.kind === "job" && /Serveur test/.test(n.title))).toBe(true);
    const ownerInbox = await notify.listInbox(ids.owner);
    expect(ownerInbox.items.some(n => n.kind === "moderation")).toBe(true);
  });

  it("carte et photos du commerce : réservées au propriétaire, articles masqués invisibles au public", async () => {
    const { eq } = await import("drizzle-orm");
    await db.insert(s.businesses).values({ externalId: `t-${tag}`, slug: `biz-${tag}`, name: `Café ${tag}`, category: "Café" });
    const biz = (await db.select().from(s.businesses).where(eq(s.businesses.externalId, `t-${tag}`)))[0];
    await db.insert(s.businessOwners).values({ userId: ids.owner, businessId: biz.id });
    await expect(community.upsertBusinessItem(ids.customer, "user", biz.id, { category: "Boissons", name: "Thé", available: true })).rejects.toThrow(/rattachée/);
    await community.upsertBusinessItem(ids.owner, "pro", biz.id, { category: "Boissons", name: "Thé à la menthe", priceLabel: "2 TND", available: true });
    await community.upsertBusinessItem(ids.owner, "pro", biz.id, { category: "Boissons", name: "Secret", available: false });
    expect((await community.getBusinessMenu(biz.id)).items.map(i => i.name)).toEqual(["Thé à la menthe"]);
    expect((await community.getBusinessMenu(biz.id, true)).items).toHaveLength(2);
    for (let i = 0; i < 12; i += 1) await community.addBusinessPhoto(ids.owner, "pro", biz.id, `https://img.test/${tag}-${i}.jpg`);
    await expect(community.addBusinessPhoto(ids.owner, "pro", biz.id, "https://img.test/13.jpg")).rejects.toThrow(/12 photos/);
    const item = (await community.getBusinessMenu(biz.id, true)).items[0];
    await expect(community.deleteBusinessItem(ids.customer, "user", item.id)).rejects.toThrow(/rattachée/);
    await community.deleteBusinessItem(ids.owner, "pro", item.id);
  });

  it("avis clients : modérés, un seul par compte, jamais sur sa propre fiche", async () => {
    await expect(community.submitReview({ id: ids.owner, name: "owner" }, ids.entry, 5, "Top")).rejects.toThrow(/propre fiche/);
    await community.submitReview({ id: ids.customer, name: "Customer" }, ids.entry, 4, "Très bien");
    expect((await community.listReviews(ids.entry)).count).toBe(0); // pas encore validé
    const pending = (await community.pendingReviews()).items.find(x => x.review.userId === ids.customer)!;
    await community.moderateReview(pending.review.id, "approved");
    let list = await community.listReviews(ids.entry);
    expect(list.count).toBe(1); expect(list.average).toBe(4);
    await community.submitReview({ id: ids.customer, name: "Customer" }, ids.entry, 2, "Finalement moyen"); // modification
    list = await community.listReviews(ids.entry);
    expect(list.count).toBe(0); // repasse en modération, une seule ligne par compte
    const { eq, and } = await import("drizzle-orm");
    expect((await db.select().from(s.entryReviews).where(and(eq(s.entryReviews.entryId, ids.entry), eq(s.entryReviews.userId, ids.customer))))).toHaveLength(1);
  });

  it("modifier sa fiche la renvoie en modération ; supprimer garde l'historique si besoin", async () => {
    const { eq } = await import("drizzle-orm");
    await expect(community.updateOwnEntry(ids.customer, "user", ids.entry, { title: "Piraté", contactPhone: "22000000" })).rejects.toThrow(/ne vous appartient pas/);
    const res = await community.updateOwnEntry(ids.owner, "pro", ids.entry, { title: "Barber Test v2", contactPhone: "22123456", images: [], attributes: {} });
    expect(res.status).toBe("pending");
    expect((await db.select().from(s.directoryEntries).where(eq(s.directoryEntries.id, ids.entry)))[0].title).toBe("Barber Test v2");
    await mod.moderateDirectoryEntry(ids.entry, "approved");
    // fiche avec rendez-vous : retirée mais conservée
    expect(await community.removeOwnEntry(ids.owner, "pro", ids.entry)).toEqual({ deleted: false });
    expect((await db.select().from(s.directoryEntries).where(eq(s.directoryEntries.id, ids.entry)))[0].status).toBe("unavailable");
    // fiche sans historique : vraiment supprimée
    await db.insert(s.directoryEntries).values({ vertical: "classifieds", slug: `ad-${tag}`, title: "Vélo", contactPhone: "22123456", ownerId: ids.owner, status: "approved" });
    const ad = (await db.select().from(s.directoryEntries).where(eq(s.directoryEntries.slug, `ad-${tag}`)))[0];
    expect(await community.removeOwnEntry(ids.owner, "pro", ad.id)).toEqual({ deleted: true });
    expect(await db.select().from(s.directoryEntries).where(eq(s.directoryEntries.id, ad.id))).toHaveLength(0);
  });

  it("la mise en avant premium expire automatiquement ; l'API publique n'expose pas ownerId", async () => {
    const { eq } = await import("drizzle-orm");
    await db.insert(s.directoryEntries).values({ vertical: "salons", slug: `prem-${tag}`, title: "Salon Premium", contactPhone: "22123456", ownerId: ids.owner, status: "approved", featured: 1, premiumUntil: new Date(Date.now() - 86_400_000) });
    await mod.expireOldEntries();
    const row = (await db.select().from(s.directoryEntries).where(eq(s.directoryEntries.slug, `prem-${tag}`)))[0];
    expect(row.featured).toBe(0);
    const pub = await mod.getDirectoryEntry(`prem-${tag}`);
    expect(pub).toBeTruthy();
    expect(pub).not.toHaveProperty("ownerId");
    expect(pub).not.toHaveProperty("rejectionReason");
    const listed = await mod.listDirectory({ vertical: "salons", page: 1, pageSize: 50 });
    expect(listed.items.every((i: any) => !("ownerId" in i))).toBe(true);
  });
});
