/* Peach CRM prototype: fictitious demo data.
   Every person, company, contact, amount and date here is invented for the preview.
   The team is shown by role only (the roles mirror Peach's, the names do not).
   "Today" is pinned so the screens read the same on any day you open them. */
window.PEACH = (function () {
  "use strict";

  const TODAY = "2027-01-12"; // Tuesday

  const TEAM = [
    { id: "marc",    name: "Marc Leblanc",      first: "Marc",      role: "partner", title: "President and partner",  email: "marc@peach-demo.example" },
    { id: "sophie",  name: "Sophie Cormier",    first: "Sophie",    role: "partner", title: "Partner",                email: "sophie@peach-demo.example" },
    { id: "brianna", name: "Brianna Doucet",    first: "Brianna",   role: "am",      title: "Accounts lead",          email: "brianna@peach-demo.example" },
    { id: "vero",    name: "Véronique Richard", first: "Véronique", role: "coord",   title: "Account coordinator",    email: "veronique@peach-demo.example" },
    { id: "jules",   name: "Jules Melanson",    first: "Jules",     role: "coord",   title: "Account coordinator",    email: "jules@peach-demo.example" },
    { id: "kaitlyn", name: "Kaitlyn Gallant",   first: "Kaitlyn",   role: "coord",   title: "Account coordinator",    email: "kaitlyn@peach-demo.example" },
    { id: "elise",   name: "Élise Bourque",     first: "Élise",     role: "books",   title: "Bookkeeper",             email: "elise@peach-demo.example" },
    { id: "arjun",   name: "Arjun Mehta",       first: "Arjun",     role: "ops",     title: "Ops",                    email: "arjun@peach-demo.example" }
  ];

  /* The four views you can switch between in the prototype bar. */
  const ROLES = {
    partner: { id: "partner", label: "Partner",         who: "marc",    money: true,  scope: "all",  blurb: "Sees everything, including fees. Clears the follow-up queue." },
    am:      { id: "am",      label: "Account manager", who: "brianna", money: true,  scope: "all",  blurb: "Sees every account and the fees on them. Approves quotes." },
    coord:   { id: "coord",   label: "Coordinator",     who: "vero",    money: false, scope: "mine", blurb: "Works her own clients. Fees stay with partners and accounts." },
    ops:     { id: "ops",     label: "Ops",             who: "arjun",   money: false, scope: "all",  blurb: "Keeps the connections healthy. No fees, no client email." }
  };

  const SERVICES = ["Website", "Branding", "Advertising", "Social media", "Graphic design", "Video production", "Strategy", "Retainer"];

  const SOURCES = ["Website form", "Email to info@", "Referral", "Existing client", "RFP or tender", "MeetPeach booking", "Phone", "Event"];

  const STAGES = [
    { id: "inbound",   label: "Inbound",          help: "Landed on its own from the website form, info@ or a booking. Nobody has replied yet." },
    { id: "qualified", label: "Qualified",        help: "A person replied and it is worth a call." },
    { id: "discovery", label: "Discovery booked", help: "A meeting is on the calendar." },
    { id: "quoted",    label: "Quoted",           help: "A quote or proposal is in the client's hands." },
    { id: "won",       label: "Signed",           help: "The client accepted. It becomes a project and a billing item." },
    { id: "lost",      label: "Lost",             help: "They said no, or we chose not to bid." },
    { id: "no_answer", label: "No answer",        help: "The quote expired without a reply. Never counted as a loss." }
  ];

  /* Companies. status: prospect | active | retainer | past. owner = the account's person at Peach.
     orchard = the shared client id that Harvest, monday.com, QuickBooks and the ad platforms already agree on. */
  const COMPANIES = [
    { id: "cotedazur",   name: "Boulangerie Côte d'Azur",       city: "Dieppe",        prov: "NB", lang: "fr", status: "retainer", owner: "vero",    industry: "Food and retail",     site: "cotedazur-demo.example",   orchard: "ORC-1007", since: "2024-03-01",
      retainer: { monthly: 2400, hours: 20, renews: "2027-03-05", services: ["Social media", "Advertising"] },
      hours: { used: 14.5, budget: 20 }, ads: { spent: 1860, plan: 1900 } },
    { id: "harbourview", name: "Harbourview Dental",            city: "Moncton",       prov: "NB", lang: "en", status: "active",   owner: "brianna", industry: "Health",              site: "harbourviewdental-demo.example", orchard: "ORC-1031", since: "2026-12-15",
      hours: { used: 22, budget: 140 } },
    { id: "acadianseafood", name: "Fruits de mer Acadiens",     city: "Shediac",       prov: "NB", lang: "bi", status: "prospect", owner: "brianna", industry: "Food and export",     site: "acadianseafood-demo.example", orchard: "ORC-1058", since: null },
    { id: "riverstone",  name: "Riverstone Realty",             city: "Fredericton",   prov: "NB", lang: "en", status: "prospect", owner: "marc",    industry: "Real estate",         site: "riverstonerealty-demo.example", orchard: "ORC-1063", since: null },
    { id: "festivalbaie", name: "Festival de la Baie",          city: "Caraquet",      prov: "NB", lang: "fr", status: "active",   owner: "jules",   industry: "Events and culture",  site: "festivaldelabaie-demo.example", orchard: "ORC-1012", since: "2024-02-01" },
    { id: "maritimecu",  name: "Maritime Credit Union",         city: "Halifax",       prov: "NS", lang: "en", status: "prospect", owner: "sophie",  industry: "Finance",             site: "maritimecu-demo.example",  orchard: "ORC-1060", since: null },
    { id: "greenfield",  name: "Greenfield Landscaping",        city: "Riverview",     prov: "NB", lang: "en", status: "prospect", owner: "brianna", industry: "Home services",       site: "greenfieldlandscaping-demo.example", orchard: "ORC-1056", since: null },
    { id: "visionplus",  name: "Clinique Vision Plus",          city: "Dieppe",        prov: "NB", lang: "fr", status: "retainer", owner: "kaitlyn", industry: "Health",              site: "visionplus-demo.example",  orchard: "ORC-1019", since: "2025-03-01",
      retainer: { monthly: 1800, hours: 15, renews: "2027-02-28", services: ["Social media", "Graphic design"] },
      hours: { used: 16.5, budget: 15 } },
    { id: "northshore",  name: "Northshore Brewing",            city: "Bathurst",      prov: "NB", lang: "en", status: "prospect", owner: "marc",    industry: "Food and beverage",   site: "northshorebrewing-demo.example", orchard: "ORC-1062", since: null },
    { id: "coastalphysio", name: "Coastal Physio",              city: "Charlottetown", prov: "PE", lang: "en", status: "prospect", owner: "marc",    industry: "Health",              site: "coastalphysio-demo.example", orchard: "ORC-1055", since: null },
    { id: "jardins",     name: "Les Jardins Melanson",          city: "Memramcook",    prov: "NB", lang: "fr", status: "past",     owner: "jules",   industry: "Agriculture and retail", site: "jardinsmelanson-demo.example", orchard: "ORC-1003", since: "2025-04-01" },
    { id: "tidaltech",   name: "Tidal Tech Solutions",          city: "Saint John",    prov: "NB", lang: "en", status: "prospect", owner: "sophie",  industry: "Technology",          site: "tidaltech-demo.example",   orchard: "ORC-1061", since: null },
    { id: "beausejour",  name: "Hôtel Beauséjour Plage",        city: "Shediac",       prov: "NB", lang: "fr", status: "retainer", owner: "brianna", industry: "Tourism",             site: "beausejourplage-demo.example", orchard: "ORC-1009", since: "2023-05-01",
      retainer: { monthly: 3200, hours: 25, renews: "2027-04-30", services: ["Advertising", "Social media"] },
      hours: { used: 11, budget: 25 }, ads: { spent: 2210, plan: 2400 } },
    { id: "college",     name: "Collège des Métiers du Sud-Est", city: "Dieppe",       prov: "NB", lang: "bi", status: "prospect", owner: "sophie",  industry: "Education",           site: "cmse-demo.example",        orchard: "ORC-1059", since: null },
    { id: "wellness",    name: "Moncton Wellness Collective",   city: "Moncton",       prov: "NB", lang: "en", status: "active",   owner: "vero",    industry: "Health",              site: "monctonwellness-demo.example", orchard: "ORC-1044", since: "2026-06-01",
      hours: { used: 6, budget: 32 } },
    { id: "lobsterfest", name: "Shediac Lobster Festival",      city: "Shediac",       prov: "NB", lang: "bi", status: "past",     owner: "jules",   industry: "Events and culture",  site: "lobsterfestival-demo.example", orchard: "ORC-1015", since: "2025-05-01" },
    { id: "dieppeauto",  name: "Dieppe Auto Group",             city: "Dieppe",        prov: "NB", lang: "bi", status: "retainer", owner: "brianna", industry: "Automotive",          site: "dieppeauto-demo.example",  orchard: "ORC-1011", since: "2024-07-01",
      retainer: { monthly: 4500, hours: 30, renews: "2027-06-30", services: ["Advertising"] },
      hours: { used: 9, budget: 30 }, ads: { spent: 3280, plan: 4000 } },
    { id: "fundy",       name: "Fundy Trail Outfitters",        city: "Alma",          prov: "NB", lang: "en", status: "prospect", owner: "marc",    industry: "Tourism and retail",  site: "fundytrailoutfitters-demo.example", orchard: "ORC-1052", since: null },
    { id: "cafeacadie",  name: "Café de l'Acadie",              city: "Dieppe",        prov: "NB", lang: "fr", status: "active",   owner: "vero",    industry: "Food and retail",     site: "cafeacadie-demo.example",  orchard: "ORC-1057", since: "2026-12-18",
      hours: { used: 12, budget: 60 } },
    { id: "seoboost",    name: "SEO Boost Pro",                 city: "",              prov: "",   lang: "en", status: "prospect", owner: "marc",    industry: "",                    site: "",                         orchard: null, since: null, spam: true }
  ];

  /* People at those companies. kind: decides | day-to-day | billing */
  const CONTACTS = [
    { id: "p01", company: "cotedazur",   name: "Marie-Claude Thibodeau", title: "Propriétaire",               kind: "decides",    email: "mc@cotedazur-demo.example",       phone: "506 555 0141", lang: "fr", channel: "Text message" },
    { id: "p02", company: "cotedazur",   name: "Olivier Thibodeau",      title: "Gérant",                     kind: "day-to-day", email: "olivier@cotedazur-demo.example",  phone: "506 555 0142", lang: "fr", channel: "Email" },
    { id: "p03", company: "harbourview", name: "Dr. Priya Nair",         title: "Owner and dentist",          kind: "decides",    email: "priya@harbourviewdental-demo.example", phone: "506 555 0177", lang: "en", channel: "Email" },
    { id: "p04", company: "harbourview", name: "Tom Keating",            title: "Office manager",             kind: "day-to-day", email: "tom@harbourviewdental-demo.example", phone: "506 555 0178", lang: "en", channel: "Phone" },
    { id: "p05", company: "acadianseafood", name: "Rémi LeBlanc",        title: "Directeur général",          kind: "decides",    email: "remi@acadianseafood-demo.example", phone: "506 555 0203", lang: "fr", channel: "Email" },
    { id: "p06", company: "acadianseafood", name: "Hannah Myers",        title: "Export sales lead",          kind: "day-to-day", email: "hannah@acadianseafood-demo.example", phone: "506 555 0204", lang: "en", channel: "Email" },
    { id: "p07", company: "riverstone",  name: "Nadia Haddad",           title: "Broker and owner",           kind: "decides",    email: "nadia@riverstonerealty-demo.example", phone: "506 555 0310", lang: "en", channel: "Email" },
    { id: "p08", company: "festivalbaie", name: "Ginette Landry",        title: "Directrice",                 kind: "decides",    email: "ginette@festivaldelabaie-demo.example", phone: "506 555 0422", lang: "fr", channel: "Phone" },
    { id: "p09", company: "maritimecu",  name: "Derek Fraser",           title: "VP Marketing",               kind: "decides",    email: "dfraser@maritimecu-demo.example", phone: "902 555 0150", lang: "en", channel: "Email" },
    { id: "p10", company: "maritimecu",  name: "Alicia Boutilier",       title: "Procurement coordinator",    kind: "billing",    email: "procurement@maritimecu-demo.example", phone: "902 555 0151", lang: "en", channel: "Email" },
    { id: "p11", company: "greenfield",  name: "Scott Greenfield",       title: "Owner",                      kind: "decides",    email: "scott@greenfieldlandscaping-demo.example", phone: "506 555 0266", lang: "en", channel: "Phone" },
    { id: "p12", company: "visionplus",  name: "Dre Chantal Robichaud",  title: "Optométriste et propriétaire", kind: "decides",  email: "chantal@visionplus-demo.example", phone: "506 555 0188", lang: "fr", channel: "Email" },
    { id: "p13", company: "northshore",  name: "Liam O'Neil",            title: "Co-founder",                 kind: "decides",    email: "liam@northshorebrewing-demo.example", phone: "506 555 0391", lang: "en", channel: "Email" },
    { id: "p14", company: "coastalphysio", name: "Sarah MacPhee",        title: "Clinic director",            kind: "decides",    email: "sarah@coastalphysio-demo.example", phone: "902 555 0233", lang: "en", channel: "Email" },
    { id: "p15", company: "jardins",     name: "Paul Melanson",          title: "Propriétaire",               kind: "decides",    email: "paul@jardinsmelanson-demo.example", phone: "506 555 0119", lang: "fr", channel: "Phone" },
    { id: "p16", company: "tidaltech",   name: "Jasmine Chen",           title: "CEO",                        kind: "decides",    email: "jasmine@tidaltech-demo.example", phone: "506 555 0472", lang: "en", channel: "Email" },
    { id: "p17", company: "beausejour",  name: "Luc Arsenault",          title: "Directeur général",          kind: "decides",    email: "luc@beausejourplage-demo.example", phone: "506 555 0133", lang: "fr", channel: "Email" },
    { id: "p18", company: "beausejour",  name: "Sylvie Gauvin",          title: "Responsable marketing",      kind: "day-to-day", email: "sylvie@beausejourplage-demo.example", phone: "506 555 0134", lang: "fr", channel: "Text message" },
    { id: "p19", company: "college",     name: "Daniel Savoie",          title: "Directeur des communications", kind: "decides",  email: "dsavoie@cmse-demo.example",       phone: "506 555 0501", lang: "fr", channel: "Email" },
    { id: "p20", company: "wellness",    name: "Megan Steeves",          title: "Executive director",         kind: "decides",    email: "megan@monctonwellness-demo.example", phone: "506 555 0288", lang: "en", channel: "Email" },
    { id: "p21", company: "lobsterfest", name: "Denise Cormier",         title: "Présidente du comité",       kind: "decides",    email: "denise@lobsterfestival-demo.example", phone: "506 555 0160", lang: "fr", channel: "Phone" },
    { id: "p22", company: "dieppeauto",  name: "Kevin Bourgeois",        title: "General manager",            kind: "decides",    email: "kevin@dieppeauto-demo.example",   phone: "506 555 0122", lang: "en", channel: "Phone" },
    { id: "p23", company: "dieppeauto",  name: "Annick Léger",           title: "Coordonnatrice marketing",   kind: "day-to-day", email: "annick@dieppeauto-demo.example",  phone: "506 555 0123", lang: "fr", channel: "Email" },
    { id: "p24", company: "fundy",       name: "Ben Whitaker",           title: "Owner",                      kind: "decides",    email: "ben@fundytrailoutfitters-demo.example", phone: "506 555 0344", lang: "en", channel: "Email" },
    { id: "p25", company: "cafeacadie",  name: "Josée Cyr",              title: "Propriétaire",               kind: "decides",    email: "josee@cafeacadie-demo.example",   phone: "506 555 0109", lang: "fr", channel: "Text message" },
    { id: "p26", company: "seoboost",    name: "Alex Morgan",            title: "Growth specialist",          kind: "decides",    email: "alex@seoboostpro-demo.example",   phone: "",             lang: "en", channel: "Email" }
  ];

  /* Deals (opportunities). value in CAD. new = new business, existing = growth on an account.
     quote.views counts only real client views; internal team views are flagged and never count. */
  const DEALS = [
    { id: "d01", company: "riverstone", title: "Website and brand refresh", kind: "new", services: ["Website", "Branding"], stage: "inbound", value: 32000, probability: 20, owner: "marc", source: "Website form", lang: "en",
      created: "2027-01-10T09:42:00-04:00", stageChanged: "2027-01-10T09:42:00-04:00", expectedClose: "2027-03-15",
      triage: { fit: "Strong fit", budget: "$15,000 to $50,000", timeline: "Within 1 to 3 months", urgency: "Normal" },
      nextStep: "Review the reply draft and send it", nextDue: "2027-01-12" },
    { id: "d02", company: "northshore", title: "Branding for the new taproom", kind: "new", services: ["Branding", "Website"], stage: "qualified", value: 19500, probability: 35, owner: "marc", source: "Website form", lang: "en",
      created: "2027-01-07T14:05:00-04:00", stageChanged: "2027-01-08T10:20:00-04:00", expectedClose: "2027-03-01",
      triage: { fit: "Strong fit", budget: "$15,000 to $50,000", timeline: "As soon as possible", urgency: "High" },
      nextStep: "Book the discovery call (link sent)", nextDue: "2027-01-14" },
    { id: "d03", company: "tidaltech", title: "Go-to-market strategy and website", kind: "new", services: ["Strategy", "Website"], stage: "discovery", value: 22000, probability: 45, owner: "sophie", source: "Referral", lang: "en",
      created: "2026-12-16T11:00:00-04:00", stageChanged: "2027-01-06T16:30:00-04:00", expectedClose: "2027-02-28",
      meeting: { at: "2027-01-14T10:00:00-04:00", with: "Jasmine Chen", via: "MeetPeach · video" },
      nextStep: "Discovery call Thu 14 Jan, 10:00", nextDue: "2027-01-14" },
    { id: "d04", company: "acadianseafood", title: "Brand identity and export packaging", kind: "new", services: ["Branding", "Graphic design"], stage: "quoted", value: 12800, probability: 60, owner: "marc", source: "Referral", lang: "bi",
      created: "2026-11-24T10:15:00-04:00", stageChanged: "2026-12-17T15:40:00-04:00", expectedClose: "2027-01-31",
      quote: { id: "Q-2026-118", sent: "2026-12-17", expires: "2027-01-31", views: 3, lastView: "2027-01-04T20:12:00-04:00", internalViews: 2, options: 2 },
      nextStep: "Follow up on the quote (viewed 8 days ago, no signature)", nextDue: "2027-01-12" },
    { id: "d05", company: "coastalphysio", title: "Social media launch package", kind: "new", services: ["Social media"], stage: "quoted", value: 7200, probability: 50, owner: "marc", source: "MeetPeach booking", lang: "en",
      created: "2026-12-02T09:00:00-04:00", stageChanged: "2026-12-15T12:00:00-04:00", expectedClose: "2027-01-15",
      quote: { id: "Q-2026-121", sent: "2026-12-15", expires: "2027-01-15", views: 2, lastView: "2026-12-19T08:45:00-04:00", internalViews: 1, options: 1 },
      nextStep: "Quote expires Fri 15 Jan: nudge before it lapses", nextDue: "2027-01-13" },
    { id: "d06", company: "maritimecu", title: "RFP: brand campaign 2027-28", kind: "new", services: ["Advertising", "Strategy", "Video production"], stage: "quoted", value: 64000, probability: 30, owner: "sophie", source: "RFP or tender", lang: "en",
      created: "2026-12-09T13:20:00-04:00", stageChanged: "2027-01-05T09:00:00-04:00", expectedClose: "2027-02-20",
      proposal: { id: "P-2027-004", due: "2027-01-22", decision: "Bid", decidedBy: "sophie", decidedOn: "2026-12-11", sent: null },
      nextStep: "Proposal due Fri 22 Jan (draft 70% done)", nextDue: "2027-01-22" },
    { id: "d07", company: "greenfield", title: "New website with online booking", kind: "new", services: ["Website"], stage: "qualified", value: 9500, probability: 25, owner: "brianna", source: "Email to info@", lang: "en",
      created: "2026-11-18T08:30:00-04:00", stageChanged: "2026-11-20T10:00:00-04:00", expectedClose: "2027-02-15",
      nextStep: "Quiet for 19 days: check in", nextDue: "2027-01-12" },
    { id: "d08", company: "beausejour", title: "Summer video series", kind: "existing", services: ["Video production"], stage: "quoted", value: 14000, probability: 70, owner: "brianna", source: "Existing client", lang: "fr",
      created: "2026-12-08T10:00:00-04:00", stageChanged: "2027-01-08T11:10:00-04:00", expectedClose: "2027-01-29",
      quote: { id: "Q-2027-003", sent: "2027-01-08", expires: "2027-02-07", views: 1, lastView: "2027-01-11T17:05:00-04:00", internalViews: 1, options: 2 },
      nextStep: "Luc opened the quote yesterday. Give it a few days.", nextDue: "2027-01-18" },
    { id: "d09", company: "festivalbaie", title: "Campagne 2027 du festival", kind: "existing", services: ["Advertising", "Social media", "Graphic design"], stage: "discovery", value: 18500, probability: 65, owner: "jules", source: "Existing client", lang: "fr",
      created: "2027-01-05T09:30:00-04:00", stageChanged: "2027-01-07T14:00:00-04:00", expectedClose: "2027-02-10",
      meeting: { at: "2027-01-13T14:00:00-04:00", with: "Ginette Landry", via: "MeetPeach · phone" },
      nextStep: "Planning call Wed 13 Jan, 14:00", nextDue: "2027-01-13" },
    { id: "d10", company: "lobsterfest", title: "Festival campaign 2027", kind: "existing", services: ["Advertising", "Social media"], stage: "qualified", value: 11000, probability: 40, owner: "jules", source: "Existing client", lang: "bi",
      created: "2027-01-06T15:00:00-04:00", stageChanged: "2027-01-06T15:00:00-04:00", expectedClose: "2027-03-01",
      nextStep: "Denise wants a call after the committee meets (Jan 20)", nextDue: "2027-01-21" },
    { id: "d11", company: "harbourview", title: "New website", kind: "new", services: ["Website"], stage: "won", value: 18500, probability: 100, owner: "brianna", source: "Referral", lang: "en",
      created: "2026-11-03T10:00:00-04:00", stageChanged: "2026-12-15T16:20:00-04:00", won: "2026-12-15", expectedClose: "2026-12-15",
      quote: { id: "Q-2026-115", sent: "2026-12-04", expires: "2027-01-03", views: 4, lastView: "2026-12-15T16:18:00-04:00", internalViews: 3, options: 2, signed: "2026-12-15" } },
    { id: "d12", company: "cafeacadie", title: "Brand identity", kind: "new", services: ["Branding"], stage: "won", value: 8900, probability: 100, owner: "marc", source: "Website form", lang: "fr",
      created: "2026-11-26T09:10:00-04:00", stageChanged: "2026-12-18T11:00:00-04:00", won: "2026-12-18", expectedClose: "2026-12-18",
      quote: { id: "Q-2026-119", sent: "2026-12-10", expires: "2027-01-09", views: 2, lastView: "2026-12-18T10:58:00-04:00", internalViews: 1, options: 1, signed: "2026-12-18" } },
    { id: "d13", company: "wellness", title: "Annual report design", kind: "existing", services: ["Graphic design"], stage: "won", value: 4800, probability: 100, owner: "vero", source: "Existing client", lang: "en",
      created: "2026-12-12T13:00:00-04:00", stageChanged: "2027-01-05T10:30:00-04:00", won: "2027-01-05", expectedClose: "2027-01-05",
      quote: { id: "Q-2027-001", sent: "2026-12-19", expires: "2027-01-18", views: 1, lastView: "2027-01-05T10:25:00-04:00", internalViews: 1, options: 1, signed: "2027-01-05" } },
    { id: "d14", company: "fundy", title: "E-commerce website", kind: "new", services: ["Website"], stage: "lost", value: 11000, probability: 0, owner: "marc", source: "Website form", lang: "en",
      created: "2026-10-28T10:00:00-04:00", stageChanged: "2026-12-12T09:00:00-04:00", lost: "2026-12-12", lostReason: "Went with a freelancer at about half the fee", expectedClose: "2026-12-15",
      quote: { id: "Q-2026-112", sent: "2026-11-20", expires: "2026-12-20", views: 3, lastView: "2026-12-10T19:30:00-04:00", internalViews: 2, options: 2 } },
    { id: "d15", company: "college", title: "RFP: recruitment campaign", kind: "new", services: ["Advertising", "Video production"], stage: "lost", value: 40000, probability: 0, owner: "sophie", source: "RFP or tender", lang: "bi",
      created: "2026-12-01T09:00:00-04:00", stageChanged: "2026-12-04T15:00:00-04:00", lost: "2026-12-04", lostReason: "No bid: media budget too small for the production asked",
      proposal: { id: "P-2026-031", due: "2026-12-19", decision: "No bid", decidedBy: "sophie", decidedOn: "2026-12-04", sent: null } },
    { id: "d16", company: "jardins", title: "Refonte du site web", kind: "new", services: ["Website"], stage: "won", value: 9800, probability: 100, owner: "marc", source: "Referral", lang: "fr",
      created: "2025-02-10T09:00:00-04:00", stageChanged: "2025-03-21T10:00:00-04:00", won: "2025-03-21", expectedClose: "2025-03-21" },
    { id: "d17", company: "dieppeauto", title: "Spring sales event (boost)", kind: "existing", services: ["Advertising", "Video production"], stage: "no_answer", value: 6500, probability: 0, owner: "brianna", source: "Existing client", lang: "bi",
      created: "2026-10-05T10:00:00-04:00", stageChanged: "2026-11-30T00:00:00-04:00", expectedClose: "2026-11-30",
      quote: { id: "Q-2026-109", sent: "2026-10-30", expires: "2026-11-29", views: 1, lastView: "2026-11-02T12:00:00-04:00", internalViews: 1, options: 1 } },
    { id: "d18", company: "seoboost", title: "Inbound form submission", kind: "new", services: [], stage: "inbound", value: 0, probability: 0, owner: "marc", source: "Website form", lang: "en",
      created: "2027-01-11T03:14:00-04:00", stageChanged: "2027-01-11T03:14:00-04:00", spam: true,
      triage: { fit: "Skip", budget: "", timeline: "", urgency: "", spamReason: "Generic SEO pitch to us, no business context" } },
    /* Earlier signed work, so the reports have a few months of history. */
    { id: "d19", company: "wellness", title: "Website", kind: "new", services: ["Website"], stage: "won", value: 6200, probability: 100, owner: "marc", source: "Referral", lang: "en",
      created: "2026-06-20T10:00:00-04:00", stageChanged: "2026-08-14T10:00:00-04:00", won: "2026-08-14", expectedClose: "2026-08-14" },
    { id: "d20", company: "dieppeauto", title: "Fall event video", kind: "existing", services: ["Video production"], stage: "won", value: 5400, probability: 100, owner: "brianna", source: "Existing client", lang: "bi",
      created: "2026-08-30T10:00:00-04:00", stageChanged: "2026-09-22T10:00:00-04:00", won: "2026-09-22", expectedClose: "2026-09-22" },
    { id: "d21", company: "beausejour", title: "Fall campaign boost", kind: "existing", services: ["Advertising"], stage: "won", value: 7800, probability: 100, owner: "brianna", source: "Existing client", lang: "fr",
      created: "2026-09-15T10:00:00-04:00", stageChanged: "2026-10-09T10:00:00-04:00", won: "2026-10-09", expectedClose: "2026-10-09" },
    { id: "d22", company: "cotedazur", title: "Holiday campaign", kind: "existing", services: ["Advertising", "Graphic design"], stage: "won", value: 3600, probability: 100, owner: "vero", source: "Existing client", lang: "fr",
      created: "2026-10-20T10:00:00-04:00", stageChanged: "2026-11-12T10:00:00-04:00", won: "2026-11-12", expectedClose: "2026-11-12" },
    { id: "d23", company: "festivalbaie", title: "Campagne 2026 du festival", kind: "existing", services: ["Advertising", "Social media"], stage: "won", value: 16000, probability: 100, owner: "jules", source: "Existing client", lang: "fr",
      created: "2026-01-20T10:00:00-04:00", stageChanged: "2026-03-10T10:00:00-04:00", won: "2026-03-10", expectedClose: "2026-03-10" },
    { id: "d25", company: "cafeacadie", title: "Website to follow the new brand", kind: "existing", services: ["Website"], stage: "qualified", value: 7500, probability: 40, owner: "vero", source: "Existing client", lang: "fr",
      created: "2027-01-08T09:20:00-04:00", stageChanged: "2027-01-08T09:20:00-04:00", expectedClose: "2027-02-26",
      nextStep: "Josée wants a quote once the mood boards are approved", nextDue: "2027-01-20" },
    { id: "d24", company: "lobsterfest", title: "Festival campaign 2026", kind: "existing", services: ["Advertising", "Social media"], stage: "won", value: 9500, probability: 100, owner: "jules", source: "Existing client", lang: "bi",
      created: "2026-02-10T10:00:00-04:00", stageChanged: "2026-04-02T10:00:00-04:00", won: "2026-04-02", expectedClose: "2026-04-02" }
  ];

  /* Activities: the timeline. type: form | email_in | email_draft | email_out | meeting | call | note | quote_sent | quote_viewed | quote_signed | proposal | task | sms | system
     by: a team id, "auto" (an automation), or a contact id. via: the system it came from. */
  const ACTIVITIES = [
    { id: "a001", company: "riverstone", deal: "d01", contact: "p07", type: "form", at: "2027-01-10T09:42:00-04:00", by: "p07", via: "Website form", summary: "Contact form: website and brand refresh", detail: "\"We're a 14-agent brokerage in Fredericton. Our site is from 2019 and our logo doesn't match the signs anymore. Budget $15k to $50k, hoping to start within 1 to 3 months.\"" },
    { id: "a002", company: "riverstone", deal: "d01", type: "system", at: "2027-01-10T09:43:00-04:00", by: "auto", via: "Inbound automation", summary: "Screened, triaged and researched", detail: "Not spam (9/10). Service: Website + Branding. Language: English. Fit: Strong fit. Research brief attached: 14 agents, two offices, active on Instagram, site not mobile friendly." },
    { id: "a003", company: "riverstone", deal: "d01", contact: "p07", type: "email_draft", at: "2027-01-10T09:44:00-04:00", by: "auto", via: "Gmail draft", summary: "Reply draft ready for review", detail: "Subject: Your website and brand, Riverstone Realty. Waiting in the partner's drafts. Nothing sends itself." },
    { id: "a004", company: "northshore", deal: "d02", contact: "p13", type: "form", at: "2027-01-07T14:05:00-04:00", by: "p13", via: "Website form", summary: "Contact form: branding for a new taproom", detail: "\"Opening a taproom in Bathurst in May. Need a name treatment, cans and a simple site. ASAP.\"" },
    { id: "a005", company: "northshore", deal: "d02", contact: "p13", type: "email_out", at: "2027-01-08T10:20:00-04:00", by: "marc", via: "Gmail", summary: "Replied with a booking link", detail: "Sent the reviewed draft with the MeetPeach link. Moved to Qualified." },
    { id: "a006", company: "northshore", deal: "d02", contact: "p13", type: "email_in", at: "2027-01-09T08:12:00-04:00", by: "p13", via: "info@", summary: "\"Thanks, will book early next week\"", detail: "Sorted by the info@ Sorter and attached to the deal." },
    { id: "a007", company: "tidaltech", deal: "d03", contact: "p16", type: "meeting", at: "2027-01-14T10:00:00-04:00", by: "sophie", via: "MeetPeach", summary: "Discovery call booked", detail: "Thu 14 Jan, 10:00 to 10:45, video. Pre-call brief will be generated the morning of." },
    { id: "a008", company: "tidaltech", deal: "d03", contact: "p16", type: "email_in", at: "2027-01-06T16:30:00-04:00", by: "p16", via: "info@", summary: "Referral from Harbourview Dental", detail: "\"Priya at Harbourview recommended you. We're a 30-person SaaS company moving upmarket and our website says 'startup'.\"" },
    { id: "a009", company: "acadianseafood", deal: "d04", contact: "p05", type: "quote_sent", at: "2026-12-17T15:40:00-04:00", by: "marc", via: "Quotes", summary: "Quote Q-2026-118 sent (2 options)", detail: "Branding + packaging, $12,800 or $16,400 with export brochure. Bilingual quote page. Expires Jan 31." },
    { id: "a010", company: "acadianseafood", deal: "d04", contact: "p05", type: "quote_viewed", at: "2027-01-04T20:12:00-04:00", by: "p05", via: "Quotes", summary: "Rémi opened the quote (3rd client view)", detail: "Viewed for 6 minutes, both options. Two internal views are flagged separately and not counted." },
    { id: "a011", company: "acadianseafood", deal: "d04", type: "email_draft", at: "2027-01-12T07:05:00-04:00", by: "auto", via: "Follow-up agent", summary: "Follow-up draft ready: quote viewed, not signed", detail: "Trigger: a real client view 8 days ago and no signature. Draft in French and English, in the partner's drafts." },
    { id: "a012", company: "coastalphysio", deal: "d05", contact: "p14", type: "meeting", at: "2026-12-10T13:00:00-04:00", by: "marc", via: "MeetPeach", summary: "Discovery call", detail: "Sarah wants to launch Instagram and Facebook for the new clinic. Recap and action items from the Peach app." },
    { id: "a013", company: "coastalphysio", deal: "d05", contact: "p14", type: "quote_sent", at: "2026-12-15T12:00:00-04:00", by: "marc", via: "Quotes", summary: "Quote Q-2026-121 sent", detail: "Social media launch package, $7,200. Expires Jan 15." },
    { id: "a014", company: "coastalphysio", deal: "d05", contact: "p14", type: "quote_viewed", at: "2026-12-19T08:45:00-04:00", by: "p14", via: "Quotes", summary: "Sarah opened the quote", detail: "Second client view." },
    { id: "a015", company: "coastalphysio", deal: "d05", type: "email_draft", at: "2027-01-12T07:05:00-04:00", by: "auto", via: "Follow-up agent", summary: "Follow-up draft ready: quote expires in 3 days", detail: "The strongest trigger: a real deadline. Draft offers to extend or adjust scope." },
    { id: "a016", company: "maritimecu", deal: "d06", contact: "p09", type: "proposal", at: "2026-12-11T10:00:00-04:00", by: "sophie", via: "Sales", summary: "Bid decision: Bid", detail: "RFP from Maritime Credit Union, due Jan 22. Fit with Advertising + Video. Logged on the Sales screen." },
    { id: "a017", company: "maritimecu", deal: "d06", contact: "p10", type: "email_in", at: "2027-01-05T09:00:00-04:00", by: "p10", via: "info@", summary: "Answers to our clarification questions", detail: "Budget confirmed at $60k to $70k for year one. Three references required." },
    { id: "a018", company: "maritimecu", deal: "d06", type: "task", at: "2027-01-11T16:00:00-04:00", by: "sophie", via: "Manual", summary: "Proposal draft at 70%", detail: "Case studies chosen. Media plan and pricing left." },
    { id: "a019", company: "greenfield", deal: "d07", contact: "p11", type: "email_in", at: "2026-11-18T08:30:00-04:00", by: "p11", via: "info@", summary: "Email to info@: new website with online booking", detail: "\"Looking to redo our site before spring. Need customers to book a consult online.\"" },
    { id: "a020", company: "greenfield", deal: "d07", contact: "p11", type: "call", at: "2026-11-20T10:00:00-04:00", by: "brianna", via: "Manual", summary: "Intro call with Scott", detail: "Budget around $10k. Wants to see examples. Sent two links after the call." },
    { id: "a021", company: "greenfield", deal: "d07", contact: "p11", type: "email_out", at: "2026-12-24T09:15:00-04:00", by: "brianna", via: "Gmail", summary: "Holiday check-in", detail: "No reply yet." },
    { id: "a022", company: "greenfield", deal: "d07", type: "email_draft", at: "2027-01-12T07:05:00-04:00", by: "auto", via: "Follow-up agent", summary: "Follow-up draft ready: lead quiet 19 days", detail: "Mentions the spring timeline he gave us. Draft in the account lead's mailbox." },
    { id: "a023", company: "beausejour", deal: "d08", contact: "p17", type: "quote_sent", at: "2027-01-08T11:10:00-04:00", by: "brianna", via: "Quotes", summary: "Quote Q-2027-003 sent (2 options)", detail: "Summer video series: 4 or 6 short films. $14,000 / $19,500. French." },
    { id: "a024", company: "beausejour", deal: "d08", contact: "p17", type: "quote_viewed", at: "2027-01-11T17:05:00-04:00", by: "p17", via: "Quotes", summary: "Luc opened the quote", detail: "First client view, 4 minutes. Follow-up agent will wait 7 days." },
    { id: "a025", company: "beausejour", contact: "p18", type: "sms", at: "2027-01-09T15:30:00-04:00", by: "p18", via: "Manual", summary: "Sylvie: February posts approved", detail: "Logged by Brianna from a text message." },
    { id: "a026", company: "festivalbaie", deal: "d09", contact: "p08", type: "call", at: "2027-01-05T09:30:00-04:00", by: "jules", via: "Peach app", summary: "Ginette called about the 2027 edition", detail: "Bigger budget this year, wants video. Recording summarized by the Peach app." },
    { id: "a027", company: "festivalbaie", deal: "d09", contact: "p08", type: "meeting", at: "2027-01-13T14:00:00-04:00", by: "jules", via: "MeetPeach", summary: "Planning call booked", detail: "Wed 13 Jan, 14:00, phone." },
    { id: "a028", company: "lobsterfest", deal: "d10", contact: "p21", type: "call", at: "2027-01-06T15:00:00-04:00", by: "jules", via: "Manual", summary: "Denise: committee meets Jan 20", detail: "They liked 2026. Decision on budget after the committee." },
    { id: "a029", company: "harbourview", deal: "d11", contact: "p03", type: "quote_signed", at: "2026-12-15T16:20:00-04:00", by: "p03", via: "Quotes", summary: "Quote Q-2026-115 signed (option 2)", detail: "Signed PDF filed. Billing item created. Confirmation email sent (the one approved automatic email)." },
    { id: "a030", company: "harbourview", contact: "p04", type: "meeting", at: "2027-01-08T11:00:00-04:00", by: "brianna", via: "Peach app", summary: "Kickoff with Tom", detail: "Content inventory due Jan 22. Recap sent." },
    { id: "a031", company: "cafeacadie", deal: "d12", contact: "p25", type: "quote_signed", at: "2026-12-18T11:00:00-04:00", by: "p25", via: "Quotes", summary: "Quote Q-2026-119 signed", detail: "Brand identity, $8,900." },
    { id: "a032", company: "cafeacadie", contact: "p25", type: "sms", at: "2027-01-11T09:20:00-04:00", by: "p25", via: "Manual", summary: "Josée sent photos of the space", detail: "Logged by Véronique." },
    { id: "a033", company: "wellness", deal: "d13", contact: "p20", type: "quote_signed", at: "2027-01-05T10:30:00-04:00", by: "p20", via: "Quotes", summary: "Quote Q-2027-001 signed", detail: "Annual report design, $4,800. Due Feb 20." },
    { id: "a034", company: "fundy", deal: "d14", contact: "p24", type: "email_in", at: "2026-12-12T09:00:00-04:00", by: "p24", via: "info@", summary: "\"Going another way\"", detail: "Chose a freelancer. Marked Lost with the reason." },
    { id: "a035", company: "college", deal: "d15", type: "proposal", at: "2026-12-04T15:00:00-04:00", by: "sophie", via: "Sales", summary: "Bid decision: No bid", detail: "Media budget too small for the video asked. Polite decline sent." },
    { id: "a036", company: "cotedazur", contact: "p01", type: "meeting", at: "2027-01-06T10:00:00-04:00", by: "vero", via: "Peach app", summary: "Monthly review with Marie-Claude", detail: "January content approved. Valentine's promo starts Feb 1. Recap from the Peach app." },
    { id: "a037", company: "cotedazur", type: "system", at: "2027-01-12T06:00:00-04:00", by: "auto", via: "Orchard", summary: "Ad spend on plan", detail: "$1,860 of $1,900 month to date." },
    { id: "a038", company: "visionplus", contact: "p12", type: "email_in", at: "2026-12-22T14:10:00-04:00", by: "p12", via: "info@", summary: "Chantal: new frames line in February", detail: "Wants a launch post series. Not yet a deal." },
    { id: "a039", company: "visionplus", type: "system", at: "2027-01-12T06:00:00-04:00", by: "auto", via: "Peach Time", summary: "Hours over the retainer: 16.5 of 15", detail: "Budget alert sent to the coordinator and the accounts lead." },
    { id: "a040", company: "visionplus", type: "system", at: "2027-01-12T07:05:00-04:00", by: "auto", via: "Follow-up agent", summary: "Renewal in 47 days", detail: "Retainer renews Feb 28. Renewal conversation suggested; no draft yet." },
    { id: "a041", company: "dieppeauto", contact: "p23", type: "email_out", at: "2027-01-07T11:00:00-04:00", by: "brianna", via: "Gmail", summary: "January media plan sent", detail: "Annick confirmed by reply." },
    { id: "a042", company: "dieppeauto", type: "system", at: "2027-01-12T06:00:00-04:00", by: "auto", via: "Orchard", summary: "Ad spend 18% under plan", detail: "$3,280 of $4,000 month to date. Media plan check emailed to the account." },
    { id: "a043", company: "jardins", contact: "p15", type: "call", at: "2026-09-30T10:00:00-04:00", by: "jules", via: "Manual", summary: "Season wrap-up call", detail: "Happy with the site. Might want a spring campaign. Revisit in January." },
    { id: "a044", company: "lobsterfest", contact: "p21", type: "email_out", at: "2026-08-15T10:00:00-04:00", by: "jules", via: "Manual", summary: "2026 campaign results sent", detail: "Ticket sales up 12% year over year." },
    { id: "a045", company: "seoboost", deal: "d18", contact: "p26", type: "form", at: "2027-01-11T03:14:00-04:00", by: "p26", via: "Website form", summary: "Contact form flagged as spam", detail: "\"I noticed your website and can get you to page one...\" Score 1/10. Kept for the record, hidden from the board." },
    { id: "a046", company: "wellness", contact: "p20", type: "email_in", at: "2027-01-11T13:40:00-04:00", by: "p20", via: "info@", summary: "Megan sent the 2026 figures for the report", detail: "Attached spreadsheet filed in the client folder." },
    { id: "a047", company: "beausejour", type: "system", at: "2027-01-12T06:00:00-04:00", by: "auto", via: "Peach Time", summary: "Hours: 11 of 25 this month", detail: "On track." },
    { id: "a049", company: "cafeacadie", deal: "d25", contact: "p25", type: "sms", at: "2027-01-08T09:15:00-04:00", by: "p25", via: "Manual", summary: "Josée asked what a website would cost", detail: "Logged by Véronique. Started a deal so it isn't forgotten." },
    { id: "a048", company: "harbourview", type: "system", at: "2027-01-12T06:00:00-04:00", by: "auto", via: "Peach Time", summary: "Hours: 22 of 140 on the website project", detail: "Kickoff and discovery logged." }
  ];

  /* The follow-up queue. Every item is a suggestion with a draft a person reviews. Nothing sends itself. */
  const FOLLOWUPS = [
    { id: "f01", deal: "d04", company: "acadianseafood", contact: "p05", trigger: "quote_viewed", detected: "2027-01-12", status: "ready", owner: "marc", lang: "bi",
      why: "Rémi opened the quote 8 days ago (3 real views in total) and has not signed. Internal views are not counted.",
      subject: "Votre soumission Peach / Your Peach quote",
      preview: "Bonjour Rémi, un petit mot pour savoir si la soumission pour l'identité de marque et l'emballage répond à ce que vous aviez en tête. S'il faut ajuster la portée ou l'échéancier, je peux la retravailler sans problème.",
      draftIn: "Marc's Gmail drafts" },
    { id: "f02", deal: "d05", company: "coastalphysio", contact: "p14", trigger: "quote_expiring", detected: "2027-01-12", status: "ready", owner: "marc", lang: "en",
      why: "Still unsigned and the quote expires Friday Jan 15. A real deadline beats a generic check-in.",
      subject: "Quick note on your Peach quote",
      preview: "Hi Sarah, just a quick note. The quote for the social media launch is set to expire this Friday and I didn't want it to slip past on a technicality. If the timing has moved or the scope needs adjusting, I'm happy to rework it.",
      draftIn: "Marc's Gmail drafts" },
    { id: "f03", deal: "d07", company: "greenfield", contact: "p11", trigger: "lead_quiet", detected: "2027-01-12", status: "ready", owner: "brianna", lang: "en",
      why: "Qualified lead with no contact in 19 days (threshold 14). Last touch was our holiday check-in, unanswered.",
      subject: "Spring is closer than it looks",
      preview: "Hi Scott, when we spoke in November you mentioned wanting the new site live before the spring rush. If that's still the plan, we'd want to start by mid-February. Happy to put a quick estimate together whenever you're ready.",
      draftIn: "Brianna's Gmail drafts" },
    { id: "f04", deal: null, company: "visionplus", contact: "p12", trigger: "renewal", detected: "2027-01-12", status: "suggested", owner: "kaitlyn", lang: "fr",
      why: "Retainer renews Feb 28 (47 days). Hours are over budget this month (16.5 of 15), which is a good reason to talk about the plan.",
      subject: null, preview: "No draft yet. Renewals start with a conversation, not an email. Suggested: book 20 minutes with Chantal before Feb 1.", draftIn: null },
    { id: "f05", deal: null, company: "jardins", contact: "p15", trigger: "client_quiet", detected: "2027-01-12", status: "suggested", owner: "jules", lang: "fr",
      why: "Past client, no contact in 104 days. In September Paul said to revisit a spring campaign in January.",
      subject: "Campagne du printemps?", preview: "Bonjour Paul, en septembre vous aviez parlé d'une campagne pour le printemps. Si l'idée tient toujours, c'est le bon moment pour en parler. On pourrait se parler 15 minutes cette semaine ou la prochaine?", draftIn: "Jules's Gmail drafts" },
    { id: "f06", deal: "d08", company: "beausejour", contact: "p17", trigger: "quote_viewed", detected: "2027-01-12", status: "held", owner: "brianna", lang: "fr",
      why: "Luc opened the quote yesterday. Only one view, and the 7-day window has not passed.",
      subject: null, preview: "Held automatically until Jan 18. No draft was written.", draftIn: null, holdUntil: "2027-01-18" },
    { id: "f07", deal: "d17", company: "dieppeauto", contact: "p22", trigger: "no_answer", detected: "2026-11-30", status: "done", owner: "brianna", lang: "bi",
      why: "Spring boost quote expired Nov 29 with one view. Brianna spoke to Kevin by phone: parked until the Q2 budget.",
      subject: null, preview: "Closed as No answer with a note. The retainer continues.", draftIn: null, doneOn: "2026-12-02" }
  ];

  const TASKS = [
    { id: "t01", title: "Review and send the Riverstone reply draft", due: "2027-01-12", owner: "marc", company: "riverstone", deal: "d01", done: false },
    { id: "t02", title: "Nudge Coastal Physio before the quote expires", due: "2027-01-13", owner: "marc", company: "coastalphysio", deal: "d05", done: false },
    { id: "t03", title: "Finish Maritime CU proposal: media plan and pricing", due: "2027-01-19", owner: "sophie", company: "maritimecu", deal: "d06", done: false },
    { id: "t04", title: "Pre-call brief for Tidal Tech discovery", due: "2027-01-14", owner: "sophie", company: "tidaltech", deal: "d03", done: false },
    { id: "t05", title: "Book 20 minutes with Chantal about the renewal", due: "2027-01-20", owner: "kaitlyn", company: "visionplus", deal: null, done: false },
    { id: "t06", title: "Valentine's promo creative to Marie-Claude", due: "2027-01-22", owner: "vero", company: "cotedazur", deal: null, done: false },
    { id: "t07", title: "Call Paul about a spring campaign", due: "2027-01-15", owner: "jules", company: "jardins", deal: null, done: false },
    { id: "t08", title: "Harbourview content inventory follow-up", due: "2027-01-22", owner: "brianna", company: "harbourview", deal: null, done: false },
    { id: "t09", title: "Ask Annick why January spend is under plan", due: "2027-01-13", owner: "brianna", company: "dieppeauto", deal: null, done: false },
    { id: "t10", title: "Send Josée the mood boards", due: "2027-01-14", owner: "vero", company: "cafeacadie", deal: null, done: false },
    { id: "t11", title: "Festival planning call prep", due: "2027-01-13", owner: "jules", company: "festivalbaie", deal: "d09", done: false },
    { id: "t12", title: "Megan's figures into the report draft", due: "2027-01-16", owner: "vero", company: "wellness", deal: null, done: false }
  ];

  /* Books side: open invoices, visible to money roles only. */
  const INVOICES = [
    { id: "INV-2026-402", company: "harbourview", amount: 9250,  issued: "2026-12-16", due: "2027-01-15", status: "open",    label: "Website, deposit 50%" },
    { id: "INV-2026-405", company: "cafeacadie",  amount: 4450,  issued: "2026-12-19", due: "2027-01-18", status: "open",    label: "Brand identity, deposit 50%" },
    { id: "INV-2027-001", company: "cotedazur",   amount: 2400,  issued: "2027-01-01", due: "2027-01-31", status: "open",    label: "Retainer, January" },
    { id: "INV-2027-002", company: "beausejour",  amount: 3200,  issued: "2027-01-01", due: "2027-01-31", status: "open",    label: "Retainer, January" },
    { id: "INV-2027-003", company: "visionplus",  amount: 1800,  issued: "2027-01-01", due: "2027-01-31", status: "open",    label: "Retainer, January" },
    { id: "INV-2027-004", company: "dieppeauto",  amount: 4500,  issued: "2027-01-01", due: "2027-01-31", status: "open",    label: "Retainer, January" },
    { id: "INV-2026-398", company: "dieppeauto",  amount: 4500,  issued: "2026-12-01", due: "2026-12-31", status: "overdue", label: "Retainer, December" },
    { id: "INV-2026-389", company: "festivalbaie", amount: 3100, issued: "2026-11-15", due: "2026-12-15", status: "paid",    label: "Campaign 2026, final" }
  ];

  /* Where the CRM's data comes from. These are the connections that already exist in Peach's estate, plus two new ones. */
  const INTEGRATIONS = [
    { id: "form",     name: "Website form",            state: "live",    feeds: "New inbound deals, screened and triaged by the inbound automation.", last: "2027-01-11T03:14:00-04:00", owner: "Ops" },
    { id: "info",     name: "info@ inbox",             state: "live",    feeds: "Every email to info@ is sorted and attached to the right company and deal. Watch-only today.", last: "2027-01-12T08:50:00-04:00", owner: "Ops" },
    { id: "meet",     name: "MeetPeach",               state: "live",    feeds: "Bookings become meetings on the deal, and move it to Discovery booked.", last: "2027-01-11T16:02:00-04:00", owner: "Ops" },
    { id: "quotes",   name: "Quotes",                  state: "live",    feeds: "Quote sent, viewed (client vs internal), expiring, signed. A signed quote marks the deal Signed.", last: "2027-01-11T17:05:00-04:00", owner: "Partners" },
    { id: "sales",    name: "Sales: proposals and RFPs", state: "live",  feeds: "Bid or no-bid, deadlines and outcomes, shown on the deal.", last: "2027-01-11T16:00:00-04:00", owner: "Partners" },
    { id: "orchard",  name: "Orchard client ids",      state: "live",    feeds: "One client id across Harvest, monday.com, QuickBooks and the ad platforms. The CRM never matches on names.", last: "2027-01-12T06:00:00-04:00", owner: "Partners" },
    { id: "time",     name: "Peach Time",              state: "beta",    feeds: "Hours against each retainer and project budget, on the account page.", last: "2027-01-12T06:00:00-04:00", owner: "Ops" },
    { id: "ads",      name: "Ad spend and media plans", state: "live",   feeds: "Spend against the approved plan, per client, from six platforms.", last: "2027-01-12T06:00:00-04:00", owner: "Ops" },
    { id: "drafts",   name: "Peach Drafts (Gmail)",    state: "live",    feeds: "Every follow-up lands as a draft in your own mailbox, with your signature. It cannot send.", last: "2027-01-12T07:05:00-04:00", owner: "Ops" },
    { id: "app",      name: "Peach app recaps",        state: "beta",    feeds: "Meeting recordings and dictated notes become activities on the account.", last: "2027-01-08T11:40:00-04:00", owner: "Partners" },
    { id: "books",    name: "QuickBooks (books side)", state: "planned", feeds: "Open and overdue invoices on the account page, for money roles only.", last: null, owner: "Partners" },
    { id: "claude",   name: "Claude connector",        state: "planned", feeds: "Ask, log and update from Claude with exactly your own permissions. Same API as the screens.", last: null, owner: "Partners" },
    { id: "monday",   name: "monday.com Leads board",  state: "retire",  feeds: "Imported once, then read-only. The board stays for vacations and project tracking until the review.", last: "2027-01-12T05:00:00-04:00", owner: "Ops" }
  ];

  /* Questions the Ask Claude panel understands in this preview. Answers are computed from the data above. */
  const ASK_EXAMPLES = [
    "Who haven't we talked to in 30 days?",
    "What's open with Hôtel Beauséjour Plage?",
    "Which quotes expire this week?",
    "How is the pipeline this month?",
    "Log a call with Nadia at Riverstone: she wants the quote by Friday",
    "Draft a check-in to Greenfield Landscaping"
  ];

  return { TODAY, TEAM, ROLES, SERVICES, SOURCES, STAGES, COMPANIES, CONTACTS, DEALS, ACTIVITIES, FOLLOWUPS, TASKS, INVOICES, INTEGRATIONS, ASK_EXAMPLES };
})();
