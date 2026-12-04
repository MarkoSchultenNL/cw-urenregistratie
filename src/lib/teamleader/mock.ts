import type { TlCustomFieldDefinition, TlCustomFieldValue, TlMaterial, TlMe, TlProduct, TlProject, TlTask, TlTimeEntry, TlUser } from "./types";

/** Nepdata om de zuil en het beheer te testen zonder Teamleader-koppeling (TEAMLEADER_MOCK=1). */
const users: TlUser[] = [
  { id: "u-1", first_name: "Jan", last_name: "de Vries", email: "jan@example.com", status: "active" },
  { id: "u-2", first_name: "Fatima", last_name: "El Amrani", email: "fatima@example.com", status: "active" },
  { id: "u-3", first_name: "Pieter", last_name: "Bakker", email: "pieter@example.com", status: "active" },
  { id: "u-4", first_name: "Sanne", last_name: "Jansen", email: "sanne@example.com", status: "active" },
  { id: "u-5", first_name: "Mohammed", last_name: "Yilmaz", email: "mo@example.com", status: "active" },
  { id: "u-6", first_name: "Lotte", last_name: "Visser", email: "lotte@example.com", status: "active" },
];

const projects: TlProject[] = [
  { id: "p-1", title: "Verbouwing kantoor Oss", project_key: 101, status: "open" },
  { id: "p-2", title: "Onderhoud machines hal 2", project_key: 102, status: "open" },
  { id: "p-3", title: "Nieuwbouw loods Heesch", project_key: 103, status: "open" },
];

const tasks: TlTask[] = [
  { id: "t-1", title: "Sloopwerk", projectId: "p-1", status: "in_progress", workTypeId: null, assigneeUserIds: ["u-1","u-3"], assigneeTeamIds: [] },
  { id: "t-2", title: "Elektra", projectId: "p-1", status: "to_do", workTypeId: null, assigneeUserIds: ["u-1"], assigneeTeamIds: [] },
  { id: "t-3", title: "Stucwerk", projectId: "p-1", status: "to_do", workTypeId: null, assigneeUserIds: ["u-2"], assigneeTeamIds: [] },
  { id: "t-4", title: "Afwerking", projectId: "p-1", status: "done", workTypeId: null, assigneeUserIds: ["u-1"], assigneeTeamIds: [] },
  { id: "t-5", title: "Inspectie", projectId: "p-2", status: "in_progress", workTypeId: null, assigneeUserIds: ["u-2","u-4"], assigneeTeamIds: [] },
  { id: "t-6", title: "Reparatie", projectId: "p-2", status: "to_do", workTypeId: null, assigneeUserIds: ["u-3"], assigneeTeamIds: [] },
  { id: "t-7", title: "Fundering", projectId: "p-3", status: "in_progress", workTypeId: null, assigneeUserIds: ["u-1","u-5"], assigneeTeamIds: [] },
  { id: "t-8", title: "Staalconstructie", projectId: "p-3", status: "to_do", workTypeId: null, assigneeUserIds: ["u-6"], assigneeTeamIds: [] },
  { id: "t-9", title: "Dakbedekking", projectId: "p-3", status: "to_do", workTypeId: null, assigneeUserIds: [], assigneeTeamIds: [] },
];

const products: TlProduct[] = [
  { id: "a-1", name: "Schroeven 4x40 (doos 200)", code: "SCH-440", unitId: null },
  { id: "a-2", name: "Kit transparant 310ml", code: "KIT-T", unitId: null },
  { id: "a-3", name: "Gipsplaat 2600x1200", code: "GIPS-26", unitId: null },
  { id: "a-4", name: "Kabel 3x2.5 (meter)", code: "KAB-325", unitId: null },
  { id: "a-5", name: "Primer 5L", code: "PRIM-5", unitId: null },
  { id: "a-6", name: "Slijpschijf 125mm", code: "SLIJP-125", unitId: null },
  { id: "a-7", name: "Tape 50mm", code: "TAPE-50", unitId: null },
  { id: "a-8", name: "Kantoorpapier A4", code: "PAP-A4", unitId: null },
  { id: "a-9", name: "Koffiebonen 1kg", code: "KOF-1", unitId: null },
];
// Custom field "Bedrijfsentiteit" (single_select) per artikel
const entity: Record<string, string> = { "a-1": "Coachworkz", "a-2": "Coachworkz", "a-3": "Classic Plaza", "a-4": "Coachworkz", "a-5": "Coachworkz", "a-6": "Coachworkz", "a-7": "Coachworkz", "a-8": "Holding", "a-9": "Holding" };

// Rapportage: geboekte tijd en materiaal, verspreid over de laatste weken
const daysAgo = (n: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toLocaleDateString("en-CA", { timeZone: "Europe/Amsterdam" });
};
const mockTime = (): TlTimeEntry[] =>
  [
    ["p-1", "t-1", "u-1", 0, 240], ["p-1", "t-1", "u-3", 0, 180], ["p-1", "t-1", "u-1", 1, 450], ["p-1", "t-2", "u-1", 2, 300],
    ["p-1", "t-3", "u-2", 2, 480], ["p-1", "t-3", "u-2", 5, 405], ["p-1", "t-2", "u-1", 9, 120], ["p-1", "t-4", "u-1", 20, 240],
    ["p-2", "t-5", "u-2", 1, 90], ["p-2", "t-5", "u-4", 3, 360], ["p-2", "t-6", "u-3", 4, 195],
    ["p-3", "t-7", "u-1", 1, 480], ["p-3", "t-7", "u-5", 1, 480], ["p-3", "t-8", "u-6", 6, 270],
  ].map(([projectId, taskId, userId, ago, min], i) => ({ id: `tt-${i}`, projectId: projectId as string, taskId: taskId as string, userId: userId as string, date: daysAgo(ago as number), seconds: (min as number) * 60, description: "" }));
const mockMaterials = (): (TlMaterial & { projectId: string })[] =>
  [
    ["p-1", "a-1", "Schroeven 4x40 (doos 200)", 2, 12.5, 0], ["p-1", "a-1", "Schroeven 4x40 (doos 200)", 1, 12.5, 2], ["p-1", "a-3", "Gipsplaat 2600x1200", 14, 9.95, 2],
    ["p-1", "a-2", "Kit transparant 310ml", 3, 6.75, 5], ["p-1", "a-4", "Kabel 3x2.5 (meter)", 42.5, 1.85, 9], ["p-1", "a-7", "Tape 50mm", 2, null, 1], ["p-1", "a-5", "Primer 5L", 1, 38, null],
    ["p-2", "a-6", "Slijpschijf 125mm", 6, 3.2, 3], ["p-3", "a-1", "Schroeven 4x40 (doos 200)", 10, 12.5, 1],
  ].map(([projectId, productId, title, quantity, price, ago], i) => ({
    id: `m-${i}`, projectId: projectId as string, productId: productId as string, title: title as string, quantity: quantity as number,
    unitPrice: price as number | null, currency: "EUR", unitId: null, startDate: ago === null ? null : daysAgo(ago as number),
  }));

let counter = 1;
export const mockApi = {
  me: async (): Promise<TlMe> => ({
    id: "u-1",
    accountId: "acc-mock",
    email: "admin@example.com",
    timeZone: "Europe/Amsterdam",
    historicLimitHours: 24,
  }),
  users: async () => users,
  projects: async () => projects,
  tasks: async (projectId: string) => tasks.filter((t) => t.projectId === projectId),
  products: async (_updatedSince?: string) => products,
  productCustomFields: async (id: string): Promise<TlCustomFieldValue[]> => (entity[id] ? [{ definitionId: "cfd-entiteit", value: entity[id] }] : []),
  customFieldDefinitions: async (context: string): Promise<TlCustomFieldDefinition[]> =>
    context === "product"
      ? [{ id: "cfd-entiteit", context: "product", type: "single_select", label: "Bedrijfsentiteit", options: [{ id: "o1", value: "Coachworkz" }, { id: "o2", value: "Classic Plaza" }, { id: "o3", value: "Holding" }] }]
      : [],
  timeTracking: async (projectId: string | null, userId: string | null, from: string, to: string): Promise<TlTimeEntry[]> =>
    mockTime().filter((t) => (!projectId || t.projectId === projectId) && (!userId || t.userId === userId) && t.date >= from && t.date <= to),
  tasksByIds: async (ids: string[]) => Object.fromEntries(tasks.filter((t) => ids.includes(t.id)).map((t) => [t.id, { title: t.title, projectId: t.projectId as string | null }])),
  materials: async (projectId: string): Promise<TlMaterial[]> => mockMaterials().filter((m) => m.projectId === projectId),
  addTime: async (input: unknown) => {
    console.log("[mock] timeTracking.add", JSON.stringify(input));
    return `mock-tt-${counter++}`;
  },
  addMaterial: async (input: unknown) => {
    console.log("[mock] materials.create", JSON.stringify(input));
    return `mock-mat-${counter++}`;
  },
};
