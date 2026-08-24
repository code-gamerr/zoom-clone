import { redirect } from "next/navigation";

/** Alias: Zoom CMS path is screen-recorder; local catalog uses clips. */
export default function Page() {
  redirect("/products/clips");
}
