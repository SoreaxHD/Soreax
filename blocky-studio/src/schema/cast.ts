// Data contract for characters (cast.json). Shared by the browser engine and the Node validator.
import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "expected a #rrggbb colour");
export const HAIR_STYLES = ["messy", "sidePart", "bob", "long", "ponytail", "tufts", "bun", "curly", "spikyTop", "bald", "beanie", "rainHat", "aviator"] as const;

const torso = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("plain"), color: hex }).strict(),
  z.object({ kind: z.literal("varsity"), color: hex, strip: hex, trim: hex.optional() }).strict(),
  z.object({ kind: z.literal("stripes"), color: hex, color2: hex, bands: z.number().int().min(2).max(12).optional() }).strict(),
  z.object({ kind: z.literal("plaid"), color: hex, color2: hex }).strict(),
  z.object({ kind: z.literal("coat"), color: hex, trim: hex }).strict(),
  z.object({ kind: z.literal("vest"), color: hex, shirt: hex, tie: hex.optional(), belt: hex.optional(), trim: hex.optional() }).strict(),
]);

export const characterDef = z.object({
  /** a 3D model (FBX with an R15 skeleton) under public/, used instead of the block avatar; the other fields stay
   *  as the fallback look and for colour checks */
  model: z.string().regex(/^[\w./-]+\.fbx$/).optional(),
  /** restyle a model: hide material groups (name contains any of these), recolour materials by exact name
   *  (a textured material is tinted), and add one of the built-in hair styles on top of the head */
  modelStyle: z.object({
    hide: z.array(z.string()).optional(),
    colors: z.record(z.string(), hex).optional(),
    hair: z.object({ style: z.enum(HAIR_STYLES), color: hex, y: z.number().optional(), scale: z.number().optional() }).strict().optional(),
    /** recolour the main fabric (the material whose name contains "Suit") by body part, found from the skin weights */
    parts: z.object({ torso: hex.optional(), upperArms: hex.optional(), forearms: hex.optional(), hands: hex.optional(), legs: hex.optional(), feet: hex.optional() }).strict().optional(),
    /** replace the model's own face with the drawn, animated face (expressions, talking, blinking) in the skin colour */
    face: z.object({ y: z.number().optional(), size: z.number().optional() }).strict().optional(),
  }).strict().optional(),
  /** overall size: 1 = adult, about 0.78 = a younger kid */
  scale: z.number().min(0.4).max(1.5).optional(),
  skin: hex,
  eyes: z.enum(["round", "ovals", "shine", "small"]).optional(),
  accessories: z.array(z.enum(["halo", "blindfold", "katanas"])).optional(),
  hair: z.object({ style: z.enum(HAIR_STYLES), color: hex }).strict(),
  outfit: z.object({
    torso,
    sleeves: z.object({ color: hex, length: z.number().min(0).max(1).optional(), cuff: hex.optional(), lower: hex.optional(), split: z.number().min(0).max(1).optional(), band: hex.optional() }).strict().optional(),
    legs: z.object({ color: hex, length: z.number().min(0).max(1).optional(), shoes: hex.optional(), lower: hex.optional(), split: z.number().min(0).max(1).optional(), band: hex.optional() }).strict(),
  }).strict(),
}).strict();

export const castFile = z.record(z.string().regex(/^[a-z][a-zA-Z0-9_]*$/), characterDef);
export type CharacterDef = z.infer<typeof characterDef>;
export type CastFile = z.infer<typeof castFile>;
