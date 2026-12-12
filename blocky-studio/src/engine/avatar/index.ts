// One way to make a character: the block avatar, or a loaded 3D model when the cast entry names one.
import type { CharacterDef } from "../../schema/cast";
import { Avatar } from "./build";
import { ModelAvatar } from "./model";

export type AnyAvatar = Avatar | ModelAvatar;
export const makeAvatar = (def: CharacterDef, expression = "neutralTalk"): AnyAvatar =>
  def.model ? new ModelAvatar(def) : new Avatar(def, expression);
