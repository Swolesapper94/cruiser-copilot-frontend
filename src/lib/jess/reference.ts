import { z } from "zod";
import registry from "../../components/explorer/configurationRegistry.json";
const identifier = z.string().regex(/^[a-zA-Z0-9_.-]{1,90}$/);
export const referenceSchema = z.strictObject({
  pack: identifier,
  profile: z.union([identifier, z.literal("")]).optional(),
  options: z.record(identifier, z.string().regex(/^\d{1,3}$/)).optional(),
});
export type ReferenceSelection = z.infer<typeof referenceSchema>;
export const baseReference = {
  pack: registry.platform,
  profile: registry.profiles[0].id,
};
export function selection(
  profileId: string | undefined,
  choices: Record<string, string | undefined>,
  useBase: boolean,
): ReferenceSelection {
  const options = Object.fromEntries(
    Object.entries(choices).flatMap(([k, v]) =>
      k !== "month" && v && /^\d{1,3}$/.test(v) ? [[k, v]] : [],
    ),
  );
  return {
    pack: registry.platform,
    profile: profileId ?? (useBase ? baseReference.profile : ""),
    options,
  };
}
