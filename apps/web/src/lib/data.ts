/** Purpose: Threadhaven seed data — sample studio records, labelled as demo data in the UI. */
import type { Measurements, OrderStatus } from "./engine";

export interface Client { id: string; name: string; phone: string; measurements: Measurements; notes: string; }
export interface Fabric { id: string; name: string; color: string; qty: number; unit: string; unitCost: number; widthIn: number; stretchPct: number; reorderAt: number; }
export interface Order { id: string; client: string; garment: string; status: OrderStatus; price: number; deposit: number; due: string; }
export interface PatternItem { id: string; name: string; garment: string; baseSize: string; pieces: number; difficulty: string; }

export const DEFAULT_MEASUREMENTS: Measurements = {
  bust: 38, waist: 30, hip: 41, height: 66, shoulder: 15.5, neck: 13.5,
  armLength: 24, inseam: 30, backLength: 16, thigh: 23,
};
export const SEED_CLIENTS: Client[] = [
  { id: "c1", name: "Amara Osei", phone: "(978) 555-0114", notes: "Gown for June gala; loves a dramatic train.", measurements: { ...DEFAULT_MEASUREMENTS } },
  { id: "c2", name: "Beatriz Lima", phone: "(617) 555-0192", notes: "Tailored suit, sharp shoulder.", measurements: { bust: 34, waist: 27, hip: 37, height: 64, shoulder: 14.5, neck: 12.5, armLength: 23, inseam: 29, backLength: 15.5, thigh: 21 } },
  { id: "c3", name: "Chiamaka Eze", phone: "(603) 555-0147", notes: "Two dresses, Ankara print, bold color.", measurements: { bust: 44, waist: 36, hip: 48, height: 68, shoulder: 16.5, neck: 14.5, armLength: 25, inseam: 32, backLength: 17, thigh: 27 } },
  { id: "c4", name: "Delphine Moreau", phone: "(978) 555-0171", notes: "Silk blouse collection, French seams.", measurements: { bust: 36, waist: 28, hip: 38, height: 65, shoulder: 15, neck: 13, armLength: 23.5, inseam: 30, backLength: 15.75, thigh: 22 } },
];
export const SEED_FABRICS: Fabric[] = [
  { id: "f1", name: "Plum silk charmeuse", color: "#7b2d5b", qty: 14.5, unit: "yd", unitCost: 28, widthIn: 45, stretchPct: 2, reorderAt: 6 },
  { id: "f2", name: "Rose-gold satin", color: "#c97b63", qty: 9, unit: "yd", unitCost: 19.5, widthIn: 58, stretchPct: 4, reorderAt: 5 },
  { id: "f3", name: "Deep plum wool crepe", color: "#4a1e3f", qty: 22, unit: "yd", unitCost: 24, widthIn: 58, stretchPct: 1, reorderAt: 8 },
  { id: "f4", name: "Blush chiffon", color: "#d9a0a8", qty: 3.25, unit: "yd", unitCost: 12, widthIn: 45, stretchPct: 0, reorderAt: 5 },
  { id: "f5", name: "Invisible zippers 22in", color: "#8a5a72", qty: 46, unit: "pc", unitCost: 1.8, widthIn: 0, stretchPct: 0, reorderAt: 20 },
  { id: "f6", name: "Silk thread, plum", color: "#6d2a52", qty: 18, unit: "spool", unitCost: 4.25, widthIn: 0, stretchPct: 0, reorderAt: 8 },
  { id: "f7", name: "Horsehair braid 2in", color: "#b98a9e", qty: 2, unit: "roll", unitCost: 16, widthIn: 0, stretchPct: 0, reorderAt: 3 },
];
export const SEED_ORDERS: Order[] = [
  { id: "TH-1041", client: "Amara Osei", garment: "Plum silk gala gown", status: "sewing", price: 1450, deposit: 725, due: "2027-01-18" },
  { id: "TH-1042", client: "Beatriz Lima", garment: "Tailored plum suit", status: "fitting", price: 980, deposit: 490, due: "2027-01-09" },
  { id: "TH-1043", client: "Chiamaka Eze", garment: "Ankara wrap dress", status: "cutting", price: 640, deposit: 320, due: "2027-01-22" },
  { id: "TH-1044", client: "Delphine Moreau", garment: "Silk blouse, French seams", status: "ready", price: 420, deposit: 210, due: "2027-01-03" },
  { id: "TH-1045", client: "Amara Osei", garment: "Rose-gold cocktail dress", status: "measured", price: 760, deposit: 380, due: "2027-02-02" },
];
export const SEED_PATTERNS: PatternItem[] = [
  { id: "p1", name: "Aurora Gala Gown", garment: "gown", baseSize: "10", pieces: 14, difficulty: "Advanced" },
  { id: "p2", name: "Atelier Tailored Jacket", garment: "jacket", baseSize: "8", pieces: 18, difficulty: "Advanced" },
  { id: "p3", name: "Wrap Dress, Three Lengths", garment: "dress", baseSize: "12", pieces: 9, difficulty: "Intermediate" },
  { id: "p4", name: "Bias Skirt", garment: "skirt", baseSize: "10", pieces: 4, difficulty: "Beginner" },
  { id: "p5", name: "Silk Blouse, French Seam", garment: "blouse", baseSize: "8", pieces: 8, difficulty: "Intermediate" },
  { id: "p6", name: "Two-Piece Suit", garment: "suit", baseSize: "10", pieces: 21, difficulty: "Advanced" },
];
export const SEED_APPOINTMENTS = [
  { id: "a1", client: "Beatriz Lima", startMin: 600, durationMin: 45, kind: "Second fitting" },
  { id: "a2", client: "Amara Osei", startMin: 690, durationMin: 60, kind: "Gown fitting" },
  { id: "a3", client: "New client consult", startMin: 840, durationMin: 30, kind: "Consultation" },
];
