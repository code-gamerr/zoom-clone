import { redirect } from "next/navigation";

/** Alias: internal harvest path; Zoom CMS canonical is online-whiteboard. */
export default function Page() {
  redirect("/products/online-whiteboard");
}
