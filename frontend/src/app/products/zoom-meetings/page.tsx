import { redirect } from "next/navigation";

/** Alias: Zoom CMS slug zoom-meetings → harvested meetings page. */
export default function Page() {
  redirect("/products/meetings");
}
