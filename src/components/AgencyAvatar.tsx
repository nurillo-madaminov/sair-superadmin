import { agencyPhotoUrl } from "@/data/actions";
import type { AgencyRow } from "@/domain/model";
import { Avatar, cx } from "./ui";

/** The agency's picture, or its initials on its colour when it has none. */
export function AgencyAvatar({ agency, className = "size-11 rounded-2xl text-base" }: { agency: AgencyRow; className?: string }) {
  if (agency.photo) return <img src={agencyPhotoUrl(agency.photo)} alt="" className={cx("flex-none object-cover", className)} />;
  return <Avatar mark={agency.mark || agency.name.slice(0, 2).toUpperCase()} color={agency.color} className={className} />;
}
